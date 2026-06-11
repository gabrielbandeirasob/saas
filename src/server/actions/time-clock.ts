"use server";

import { revalidatePath } from "next/cache";
import { createHash } from "node:crypto";
import { z } from "zod";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";
import { nextClockEntryType, validateClockSequence } from "@/lib/time-clock/engine";
import type { ClockEntry, ClockEntryType } from "@/lib/time-clock/types";

type ActionState = { message: string };

const adjustmentSchema = z.object({
  requestedEntryType: z.enum(["clock_in", "break_start", "break_end", "clock_out", "extra_in", "extra_out"]),
  requestedAt: z.string().min(16),
  justification: z.string().min(10)
});

const decisionSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().min(3)
});

async function getEmployeeProfile() {
  const session = await requireAppSession();
  if (await hasDemoSession()) {
    return { session, employeeId: "demo-employee" };
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("employee_profiles")
    .select("id")
    .eq("tenant_id", session.tenantId)
    .eq("profile_id", session.userId)
    .maybeSingle();
  return { session, employeeId: data?.id as string | undefined };
}

export async function registerClockEntry(): Promise<ActionState> {
  const { session, employeeId } = await getEmployeeProfile();
  if (!employeeId) return { message: "Perfil de colaborador nao encontrado." };
  if (await hasDemoSession()) return { message: "Ponto demo registrado." };

  await requirePermission("time_clock.use");
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data: rows } = await supabase
    .from("time_clock_entries")
    .select("entry_type, occurred_at")
    .eq("tenant_id", session.tenantId)
    .eq("employee_profile_id", employeeId)
    .eq("local_date", today)
    .eq("status", "valid")
    .order("occurred_at");
  const entries: ClockEntry[] = (rows ?? []).map((row) => ({
    entryType: row.entry_type as ClockEntryType,
    occurredAt: new Date(row.occurred_at)
  }));
  const nextType = nextClockEntryType(entries);
  const now = new Date();
  const validation = validateClockSequence(entries, nextType, now);
  if (!validation.valid) return { message: validation.message };

  const idempotencyKey = createHash("sha256")
    .update(`${session.tenantId}:${employeeId}:${nextType}:${Math.floor(now.getTime() / 30_000)}`)
    .digest("hex");
  const { error } = await supabase.from("time_clock_entries").insert({
    tenant_id: session.tenantId,
    employee_profile_id: employeeId,
    entry_type: nextType,
    occurred_at: now.toISOString(),
    local_date: today,
    local_time: now.toTimeString().slice(0, 8),
    timezone: "America/Sao_Paulo",
    origin: "web",
    created_by: session.userId,
    idempotency_key: idempotencyKey
  });
  if (error) return { message: "Nao foi possivel registrar o ponto." };

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "time_clock.entry.create",
    entity_type: "time_clock_entries",
    new_values: { entryType: nextType }
  });
  revalidatePath("/app/ponto");
  return { message: "Ponto registrado." };
}

export async function requestClockAdjustment(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { session, employeeId } = await getEmployeeProfile();
  if (!employeeId) return { message: "Perfil de colaborador nao encontrado." };
  const parsed = adjustmentSchema.safeParse({
    requestedEntryType: formData.get("requestedEntryType"),
    requestedAt: formData.get("requestedAt"),
    justification: formData.get("justification")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Ajuste demo solicitado." };

  await requirePermission("time_clock.adjust");
  const requestedAt = new Date(parsed.data.requestedAt);
  const supabase = await createClient();
  const { data, error } = await supabase.from("time_clock_adjustment_requests").insert({
    tenant_id: session.tenantId,
    employee_profile_id: employeeId,
    requested_entry_type: parsed.data.requestedEntryType,
    requested_at: requestedAt.toISOString(),
    requested_local_date: requestedAt.toISOString().slice(0, 10),
    requested_local_time: requestedAt.toTimeString().slice(0, 8),
    timezone: "America/Sao_Paulo",
    justification: parsed.data.justification,
    requested_by: session.userId
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel solicitar o ajuste." };

  await supabase.from("time_clock_adjustment_events").insert({
    tenant_id: session.tenantId,
    request_id: data.id,
    actor_profile_id: session.userId,
    event_type: "created"
  });
  revalidatePath("/app/ponto/ajustes");
  return { message: "Ajuste solicitado." };
}

export async function decideClockAdjustment(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = decisionSchema.safeParse({
    requestId: formData.get("requestId"),
    decision: formData.get("decision"),
    reason: formData.get("reason")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Decisao demo registrada." };

  await requirePermission("time_clock.approve");
  const supabase = await createClient();
  const { data: request } = await supabase
    .from("time_clock_adjustment_requests")
    .select("id, employee_profile_id, requested_by, requested_entry_type, requested_at, requested_local_date, requested_local_time, timezone")
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.requestId)
    .single();
  if (!request || request.requested_by === session.userId) return { message: "Nao e permitido aprovar o proprio ajuste." };

  await supabase.from("time_clock_adjustment_requests").update({
    status: parsed.data.decision,
    decided_by: session.userId,
    decision_reason: parsed.data.reason,
    decided_at: new Date().toISOString()
  }).eq("tenant_id", session.tenantId).eq("id", parsed.data.requestId);

  if (parsed.data.decision === "approved") {
    await supabase.from("time_clock_entries").insert({
      tenant_id: session.tenantId,
      employee_profile_id: request.employee_profile_id,
      entry_type: request.requested_entry_type,
      occurred_at: request.requested_at,
      local_date: request.requested_local_date,
      local_time: request.requested_local_time,
      timezone: request.timezone,
      origin: "approved_adjustment",
      created_by: session.userId,
      idempotency_key: `adjustment-${request.id}`
    });
  }

  await supabase.from("time_clock_adjustment_events").insert({
    tenant_id: session.tenantId,
    request_id: request.id,
    actor_profile_id: session.userId,
    event_type: parsed.data.decision,
    comment: parsed.data.reason
  });
  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: `time_clock.adjustment.${parsed.data.decision}`,
    entity_type: "time_clock_adjustment_requests",
    entity_id: request.id,
    new_values: { reason: parsed.data.reason }
  });
  revalidatePath("/app/ponto/ajustes");
  return { message: parsed.data.decision === "approved" ? "Ajuste aprovado." : "Ajuste rejeitado." };
}
