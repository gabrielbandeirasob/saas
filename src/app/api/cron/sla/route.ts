import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const workerId = `sla-worker-${Math.random().toString(16).slice(2)}`;

function isAuthorized(request: NextRequest) {
  const configured = process.env.CRON_SECRET;
  if (!configured) return process.env.NODE_ENV !== "production";
  return request.headers.get("authorization") === `Bearer ${configured}`;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: jobs } = await admin
    .from("background_jobs")
    .select("id, tenant_id, attempts_count, max_attempts")
    .eq("job_type", "sla_check")
    .in("status", ["pending", "failed"])
    .lte("scheduled_at", now)
    .or(`locked_at.is.null,locked_at.lt.${new Date(Date.now() - 15 * 60 * 1000).toISOString()}`)
    .order("scheduled_at")
    .limit(50);

  let processed = 0;
  let breached = 0;
  let atRisk = 0;

  for (const job of jobs ?? []) {
    const attemptNumber = (job.attempts_count ?? 0) + 1;
    const { data: locked } = await admin
      .from("background_jobs")
      .update({
        status: "processing",
        locked_at: new Date().toISOString(),
        locked_by: workerId,
        attempts_count: attemptNumber,
        started_at: new Date().toISOString()
      })
      .eq("id", job.id)
      .in("status", ["pending", "failed"])
      .select("id, tenant_id")
      .single();

    if (!locked) continue;

    const { data: attempt } = await admin
      .from("job_attempts")
      .insert({
        tenant_id: locked.tenant_id,
        job_id: locked.id,
        attempt_number: attemptNumber,
        status: "processing"
      })
      .select("id")
      .single();

    try {
      const { data: instances } = await admin
        .from("ticket_sla_instances")
        .select("id, tenant_id, ticket_id, due_at, duration_minutes, starts_at, state, target_type, progress_percent")
        .eq("tenant_id", locked.tenant_id)
        .in("state", ["running", "at_risk"])
        .not("due_at", "is", null)
        .limit(500);

      for (const instance of instances ?? []) {
        if (!instance.due_at || !instance.duration_minutes || !instance.starts_at) continue;
        const totalMs = new Date(instance.due_at).getTime() - new Date(instance.starts_at).getTime();
        const elapsedMs = Date.now() - new Date(instance.starts_at).getTime();
        const progress = totalMs <= 0 ? 100 : Math.min(Math.max((elapsedMs / totalMs) * 100, 0), 100);
        const nextState = Date.now() >= new Date(instance.due_at).getTime() ? "breached" : progress >= 80 ? "at_risk" : "running";

        if (nextState !== instance.state || Math.round(progress) !== Math.round(instance.progress_percent ?? 0)) {
          await admin
            .from("ticket_sla_instances")
            .update({
              state: nextState,
              progress_percent: progress,
              remaining_minutes: Math.max(Math.ceil((new Date(instance.due_at).getTime() - Date.now()) / 60_000), 0),
              breached_at: nextState === "breached" ? new Date().toISOString() : null,
              last_checked_at: new Date().toISOString()
            })
            .eq("id", instance.id)
            .eq("tenant_id", instance.tenant_id);

          if (nextState === "breached" || nextState === "at_risk") {
            await admin.from("ticket_sla_events").insert({
              tenant_id: instance.tenant_id,
              instance_id: instance.id,
              ticket_id: instance.ticket_id,
              event_type: nextState === "breached" ? "breached" : "recalculated",
              metadata: { progress_percent: progress, worker: workerId }
            });
          }
        }

        breached += nextState === "breached" ? 1 : 0;
        atRisk += nextState === "at_risk" ? 1 : 0;
      }

      await admin
        .from("background_jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          locked_at: null,
          locked_by: null
        })
        .eq("id", locked.id);
      if (attempt) {
        await admin
          .from("job_attempts")
          .update({ status: "completed", finished_at: new Date().toISOString(), metadata: { breached, atRisk } })
          .eq("id", attempt.id);
      }
      processed += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      const exhausted = attemptNumber >= (job.max_attempts ?? 3);
      await admin
        .from("background_jobs")
        .update({
          status: exhausted ? "failed" : "pending",
          last_error: message,
          locked_at: null,
          locked_by: null,
          scheduled_at: new Date(Date.now() + 5 * 60 * 1000).toISOString()
        })
        .eq("id", locked.id);
      if (attempt) {
        await admin
          .from("job_attempts")
          .update({ status: "failed", error_message: message, finished_at: new Date().toISOString() })
          .eq("id", attempt.id);
      }
    }
  }

  return NextResponse.json({ processed, breached, atRisk, workerId });
}
