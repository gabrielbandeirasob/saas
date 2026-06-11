"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAppSession } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = {
  message: string;
};

const tenantStatusSchema = z.object({
  tenantId: z.string().uuid(),
  status: z.enum(["setup", "trial", "active", "past_due", "restricted", "suspended", "cancelled", "ended"]),
  note: z.string().max(1000).optional()
});

const planSchema = z.object({
  name: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),
  monthlyPrice: z.coerce.number().int().min(0),
  yearlyPrice: z.coerce.number().int().min(0),
  maxUsers: z.coerce.number().int().min(1),
  maxTicketsMonth: z.coerce.number().int().min(0)
});

const impersonationSchema = z.object({
  tenantId: z.string().uuid(),
  targetUserId: z.string().uuid().optional(),
  reason: z.string().min(10).max(500)
});

export async function requireSaasPermission(permission: string) {
  if (await hasDemoSession()) redirect("/app/dashboard");
  await requireAppSession();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("has_saas_permission", {
    permission_code: permission
  });
  if (error || data !== true) redirect("/app/dashboard");
}

export async function updateTenantStatus(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireSaasPermission("saas.tenants.suspend");
  const session = await requireAppSession();
  const parsed = tenantStatusSchema.safeParse({
    tenantId: formData.get("tenantId"),
    status: formData.get("status"),
    note: formData.get("note") || undefined
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };

  const supabase = await createClient();
  await supabase.from("tenants").update({
    status: parsed.data.status,
    financial_status: statusToFinancial(parsed.data.status),
    internal_notes: parsed.data.note || null,
    suspended_at: parsed.data.status === "suspended" ? new Date().toISOString() : null,
    cancelled_at: parsed.data.status === "cancelled" ? new Date().toISOString() : null,
    ended_at: parsed.data.status === "ended" ? new Date().toISOString() : null
  }).eq("id", parsed.data.tenantId);
  await supabase.from("saas_audit_logs").insert({
    actor_profile_id: session.profileId,
    tenant_id: parsed.data.tenantId,
    action: "tenant.status_changed",
    entity_type: "tenant",
    entity_id: parsed.data.tenantId,
    metadata: { status: parsed.data.status, note: parsed.data.note ?? null }
  });
  revalidatePath("/admin-saas/tenants");
  return { message: "Status do tenant atualizado." };
}

export async function createPlan(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireSaasPermission("saas.plans.manage");
  const parsed = planSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    monthlyPrice: formData.get("monthlyPrice"),
    yearlyPrice: formData.get("yearlyPrice"),
    maxUsers: formData.get("maxUsers"),
    maxTicketsMonth: formData.get("maxTicketsMonth")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("subscription_plans").insert({
    code: parsed.data.slug,
    slug: parsed.data.slug,
    name: parsed.data.name,
    monthly_price_cents: parsed.data.monthlyPrice,
    yearly_price_cents: parsed.data.yearlyPrice,
    max_users: parsed.data.maxUsers,
    max_tickets_month: parsed.data.maxTicketsMonth,
    status: "active",
    is_active: true
  });
  if (error) return { message: "Nao foi possivel criar o plano." };
  revalidatePath("/admin-saas/planos");
  return { message: "Plano criado." };
}

export async function startImpersonation(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireSaasPermission("saas.tenants.impersonate");
  const session = await requireAppSession();
  const parsed = impersonationSchema.safeParse({
    tenantId: formData.get("tenantId"),
    targetUserId: formData.get("targetUserId") || undefined,
    reason: formData.get("reason")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Informe um motivo com pelo menos 10 caracteres." };

  const supabase = await createClient();
  await supabase.from("impersonation_sessions").insert({
    admin_user_id: session.profileId,
    tenant_id: parsed.data.tenantId,
    target_user_id: parsed.data.targetUserId ?? null,
    reason: parsed.data.reason
  });
  await supabase.from("saas_audit_logs").insert({
    actor_profile_id: session.profileId,
    tenant_id: parsed.data.tenantId,
    action: "impersonation.started",
    entity_type: "tenant",
    entity_id: parsed.data.tenantId,
    metadata: { reason: parsed.data.reason, targetUserId: parsed.data.targetUserId ?? null }
  });
  revalidatePath("/admin-saas/tenants");
  return { message: "Sessao de impersonacao registrada. O banner e a troca real de contexto ficam bloqueados ate revisao manual." };
}

function statusToFinancial(status: string) {
  if (status === "past_due" || status === "restricted" || status === "suspended" || status === "cancelled") return status;
  if (status === "trial") return "trial";
  return "ok";
}
