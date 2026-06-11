"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

const jobTitleSchema = z.object({
  name: z.string().min(2),
  hierarchyLevel: z.coerce.number().int().min(1).max(99),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal(""))
});

const workScheduleSchema = z.object({
  name: z.string().min(2),
  dailyMinutes: z.coerce.number().int().min(0),
  weeklyMinutes: z.coerce.number().int().min(0),
  expectedStart: z.string().min(4),
  expectedEnd: z.string().min(4),
  breakMinutes: z.coerce.number().int().min(0)
});

const goalSchema = z.object({
  name: z.string().min(2),
  goalType: z.enum(["individual", "team", "department", "job_title", "global"]),
  indicator: z.string().min(2),
  expectedValue: z.coerce.number(),
  minimumValue: z.coerce.number().optional(),
  excellenceValue: z.coerce.number().optional(),
  unit: z.string().min(1),
  startsOn: z.string().min(10),
  endsOn: z.string().min(10),
  calculationMethod: z.string().min(2)
});

const cycleSchema = z.object({
  name: z.string().min(2),
  startsOn: z.string().min(10),
  endsOn: z.string().min(10),
  periodStart: z.string().min(10),
  periodEnd: z.string().min(10)
});

export async function createJobTitle(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = jobTitleSchema.safeParse({
    name: formData.get("name"),
    hierarchyLevel: formData.get("hierarchyLevel"),
    departmentId: formData.get("departmentId"),
    description: formData.get("description")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Cargo simulado no modo demo." };

  await requirePermission("team.manage");
  const supabase = await createClient();
  const { data, error } = await supabase.from("job_titles").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    hierarchy_level: parsed.data.hierarchyLevel,
    department_id: parsed.data.departmentId || null,
    description: parsed.data.description || null
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar o cargo." };

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "team.job_title.create",
    entity_type: "job_titles",
    entity_id: data.id,
    new_values: parsed.data
  });
  revalidatePath("/app/equipe/cargos");
  return { message: "Cargo criado." };
}

export async function createWorkSchedule(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = workScheduleSchema.safeParse({
    name: formData.get("name"),
    dailyMinutes: formData.get("dailyMinutes"),
    weeklyMinutes: formData.get("weeklyMinutes"),
    expectedStart: formData.get("expectedStart"),
    expectedEnd: formData.get("expectedEnd"),
    breakMinutes: formData.get("breakMinutes")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Jornada simulada no modo demo." };

  await requirePermission("time_clock.manage");
  const supabase = await createClient();
  const { data, error } = await supabase.from("work_schedules").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    daily_minutes: parsed.data.dailyMinutes,
    weekly_minutes: parsed.data.weeklyMinutes
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar a jornada." };

  await supabase.from("work_schedule_days").insert([1, 2, 3, 4, 5].map((weekday) => ({
    tenant_id: session.tenantId,
    schedule_id: data.id,
    weekday,
    expected_start: parsed.data.expectedStart,
    expected_end: parsed.data.expectedEnd,
    break_minutes: parsed.data.breakMinutes,
    expected_minutes: parsed.data.dailyMinutes
  })));

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "team.work_schedule.create",
    entity_type: "work_schedules",
    entity_id: data.id,
    new_values: parsed.data
  });
  revalidatePath("/app/equipe/jornadas");
  return { message: "Jornada criada." };
}

export async function createGoal(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = goalSchema.safeParse({
    name: formData.get("name"),
    goalType: formData.get("goalType"),
    indicator: formData.get("indicator"),
    expectedValue: formData.get("expectedValue"),
    minimumValue: formData.get("minimumValue") || undefined,
    excellenceValue: formData.get("excellenceValue") || undefined,
    unit: formData.get("unit") || "count",
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    calculationMethod: formData.get("calculationMethod")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Meta simulada no modo demo." };

  await requirePermission("goals.manage");
  const supabase = await createClient();
  const { data, error } = await supabase.from("performance_goals").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    goal_type: parsed.data.goalType,
    indicator: parsed.data.indicator,
    expected_value: parsed.data.expectedValue,
    minimum_value: parsed.data.minimumValue ?? null,
    excellence_value: parsed.data.excellenceValue ?? null,
    unit: parsed.data.unit,
    starts_on: parsed.data.startsOn,
    ends_on: parsed.data.endsOn,
    owner_profile_id: session.userId,
    calculation_method: parsed.data.calculationMethod
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar a meta." };

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "goals.create",
    entity_type: "performance_goals",
    entity_id: data.id,
    new_values: parsed.data
  });
  revalidatePath("/app/metas");
  return { message: "Meta criada." };
}

export async function createPerformanceCycle(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = cycleSchema.safeParse({
    name: formData.get("name"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    periodStart: formData.get("periodStart"),
    periodEnd: formData.get("periodEnd")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Ciclo simulado no modo demo." };

  await requirePermission("performance.manage");
  const supabase = await createClient();
  const { data, error } = await supabase.from("performance_cycles").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    starts_on: parsed.data.startsOn,
    ends_on: parsed.data.endsOn,
    period_start: parsed.data.periodStart,
    period_end: parsed.data.periodEnd,
    status: "planned"
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar o ciclo." };

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "performance.cycle.create",
    entity_type: "performance_cycles",
    entity_id: data.id,
    new_values: parsed.data
  });
  revalidatePath("/app/avaliacoes");
  return { message: "Ciclo criado." };
}
