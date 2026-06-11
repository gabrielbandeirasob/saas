"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

const calendarSchema = z.object({
  name: z.string().min(2),
  timezone: z.string().min(2),
  is24x7: z.boolean()
});

const holidaySchema = z.object({
  name: z.string().min(2),
  holidayDate: z.string().min(10),
  scope: z.enum(["national", "state", "city", "company", "optional", "special"])
});

const policySchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().or(z.literal("")),
  priorityOrder: z.coerce.number().int().min(1).max(9999),
  calendarId: z.string().uuid().optional().or(z.literal("")),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  channel: z.string().optional().or(z.literal("")),
  ticketPriority: z.string().optional().or(z.literal("")),
  firstResponseMinutes: z.coerce.number().int().min(1),
  resolutionMinutes: z.coerce.number().int().min(1),
  nearBreachPercent: z.coerce.number().int().min(1).max(99)
});

const slaPauseSchema = z.object({
  ticketId: z.string().uuid(),
  instanceId: z.string().uuid(),
  reason: z.string().min(3).max(500)
});

const slaResumeSchema = z.object({
  ticketId: z.string().uuid(),
  instanceId: z.string().uuid()
});

export async function createBusinessCalendar(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = calendarSchema.safeParse({
    name: formData.get("name"),
    timezone: formData.get("timezone") || "America/Sao_Paulo",
    is24x7: formData.get("is24x7") === "on"
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Calendario simulado no modo demo." };

  await requirePermission("sla.manage");
  const supabase = await createClient();
  const { data: calendar, error } = await supabase
    .from("business_calendars")
    .insert({
      tenant_id: session.tenantId,
      name: parsed.data.name,
      timezone: parsed.data.timezone,
      is_24x7: parsed.data.is24x7
    })
    .select("id")
    .single();

  if (error || !calendar) return { message: "Nao foi possivel criar o calendario." };

  if (!parsed.data.is24x7) {
    const schedules = [1, 2, 3, 4, 5].flatMap((weekday) => [
      { tenant_id: session.tenantId, calendar_id: calendar.id, weekday, starts_at: "08:00", ends_at: "12:00", sort_order: 1 },
      { tenant_id: session.tenantId, calendar_id: calendar.id, weekday, starts_at: "13:00", ends_at: "18:00", sort_order: 2 }
    ]);
    schedules.push({ tenant_id: session.tenantId, calendar_id: calendar.id, weekday: 6, starts_at: "08:00", ends_at: "12:00", sort_order: 1 });
    await supabase.from("business_calendar_schedules").insert(schedules);
  }

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "sla.calendar.create",
    entity_type: "business_calendars",
    entity_id: calendar.id,
    new_values: parsed.data
  });

  revalidatePath("/app/sla/calendarios");
  return { message: "Calendario criado." };
}

export async function createHoliday(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = holidaySchema.safeParse({
    name: formData.get("name"),
    holidayDate: formData.get("holidayDate"),
    scope: formData.get("scope") || "company"
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Feriado simulado no modo demo." };

  await requirePermission("sla.manage");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("holidays")
    .insert({
      tenant_id: session.tenantId,
      name: parsed.data.name,
      holiday_date: parsed.data.holidayDate,
      scope: parsed.data.scope
    })
    .select("id")
    .single();

  if (error || !data) return { message: "Nao foi possivel criar o feriado." };

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "sla.holiday.create",
    entity_type: "holidays",
    entity_id: data.id,
    new_values: parsed.data
  });

  revalidatePath("/app/sla/feriados");
  return { message: "Feriado criado." };
}

export async function createSlaPolicy(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = policySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    priorityOrder: formData.get("priorityOrder"),
    calendarId: formData.get("calendarId"),
    departmentId: formData.get("departmentId"),
    channel: formData.get("channel"),
    ticketPriority: formData.get("ticketPriority"),
    firstResponseMinutes: formData.get("firstResponseMinutes"),
    resolutionMinutes: formData.get("resolutionMinutes"),
    nearBreachPercent: formData.get("nearBreachPercent") || 80
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Politica simulada no modo demo." };

  await requirePermission("sla.manage");
  const supabase = await createClient();
  const { data: policy, error } = await supabase
    .from("sla_policies")
    .insert({
      tenant_id: session.tenantId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      priority_order: parsed.data.priorityOrder,
      calendar_id: parsed.data.calendarId || null,
      department_id: parsed.data.departmentId || null,
      channel: parsed.data.channel || null,
      ticket_priority: parsed.data.ticketPriority || null,
      near_breach_percent: parsed.data.nearBreachPercent
    })
    .select("id")
    .single();

  if (error || !policy) return { message: "Nao foi possivel criar a politica." };

  await supabase.from("sla_targets").insert([
    {
      tenant_id: session.tenantId,
      policy_id: policy.id,
      target_type: "first_response",
      duration_minutes: parsed.data.firstResponseMinutes,
      warning_percent: parsed.data.nearBreachPercent
    },
    {
      tenant_id: session.tenantId,
      policy_id: policy.id,
      target_type: "resolution",
      duration_minutes: parsed.data.resolutionMinutes,
      warning_percent: parsed.data.nearBreachPercent
    }
  ]);

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "sla.policy.create",
    entity_type: "sla_policies",
    entity_id: policy.id,
    new_values: parsed.data
  });

  revalidatePath("/app/sla/politicas");
  return { message: "Politica criada." };
}

export async function pauseSlaInstance(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = slaPauseSchema.safeParse({
    ticketId: formData.get("ticketId"),
    instanceId: formData.get("instanceId"),
    reason: formData.get("reason")
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "SLA pausado no modo demo." };

  await requirePermission("sla.override");
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("ticket_sla_instances")
    .update({ state: "paused", pause_reason: parsed.data.reason, paused_at: now })
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.instanceId)
    .eq("ticket_id", parsed.data.ticketId);

  if (error) return { message: "Nao foi possivel pausar o SLA." };

  await Promise.all([
    supabase.from("ticket_sla_events").insert({
      tenant_id: session.tenantId,
      instance_id: parsed.data.instanceId,
      ticket_id: parsed.data.ticketId,
      event_type: "paused",
      actor_profile_id: session.userId,
      reason: parsed.data.reason
    }),
    supabase.from("ticket_timeline").insert({
      tenant_id: session.tenantId,
      ticket_id: parsed.data.ticketId,
      actor_profile_id: session.userId,
      kind: "sla_paused",
      body: `SLA pausado: ${parsed.data.reason}`
    }),
    supabase.from("audit_logs").insert({
      tenant_id: session.tenantId,
      actor_id: session.userId,
      action: "sla.pause",
      entity_type: "ticket_sla_instances",
      entity_id: parsed.data.instanceId,
      new_values: { reason: parsed.data.reason }
    })
  ]);

  revalidatePath(`/app/tickets/${parsed.data.ticketId}`);
  return { message: "SLA pausado." };
}

export async function resumeSlaInstance(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = slaResumeSchema.safeParse({
    ticketId: formData.get("ticketId"),
    instanceId: formData.get("instanceId")
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "SLA retomado no modo demo." };

  await requirePermission("sla.override");
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("ticket_sla_instances")
    .update({ state: "running", resumed_at: now, paused_at: null, pause_reason: null })
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.instanceId)
    .eq("ticket_id", parsed.data.ticketId);

  if (error) return { message: "Nao foi possivel retomar o SLA." };

  await Promise.all([
    supabase.from("ticket_sla_events").insert({
      tenant_id: session.tenantId,
      instance_id: parsed.data.instanceId,
      ticket_id: parsed.data.ticketId,
      event_type: "resumed",
      actor_profile_id: session.userId
    }),
    supabase.from("ticket_timeline").insert({
      tenant_id: session.tenantId,
      ticket_id: parsed.data.ticketId,
      actor_profile_id: session.userId,
      kind: "sla_resumed",
      body: "SLA retomado."
    }),
    supabase.from("audit_logs").insert({
      tenant_id: session.tenantId,
      actor_id: session.userId,
      action: "sla.resume",
      entity_type: "ticket_sla_instances",
      entity_id: parsed.data.instanceId
    })
  ]);

  revalidatePath(`/app/tickets/${parsed.data.ticketId}`);
  return { message: "SLA retomado." };
}
