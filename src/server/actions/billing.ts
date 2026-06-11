"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { applyCoupon, calculatePlanAmount, expectedDomainRecord, validateTenantDomain } from "@/lib/billing/engine";
import { createBillingProvider } from "@/lib/billing/providers";
import { makeBillingIdempotencyKey, makeInvoiceNumber } from "@/lib/billing/security";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = {
  message: string;
};

const checkoutSchema = z.object({
  planId: z.string().uuid(),
  cycle: z.enum(["monthly", "yearly"]),
  couponCode: z.string().trim().max(64).optional(),
  acceptedTerms: z.literal("on")
});

const domainSchema = z.object({
  domain: z.string().min(4).max(255),
  domainType: z.enum(["portal", "ombudsman", "login", "app"]).default("portal")
});

export async function startCheckout(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = checkoutSchema.safeParse({
    planId: formData.get("planId"),
    cycle: formData.get("cycle"),
    couponCode: formData.get("couponCode") || undefined,
    acceptedTerms: formData.get("acceptedTerms")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Checkout demo iniciado." };
  await requirePermission("billing.checkout");

  const supabase = await createClient();
  const { data: plan } = await supabase
    .from("subscription_plans")
    .select("id, name, monthly_price_cents, yearly_price_cents, currency, status")
    .eq("id", parsed.data.planId)
    .eq("status", "active")
    .is("deleted_at", null)
    .single();
  if (!plan) return { message: "Plano indisponivel." };

  const amountCents = calculatePlanAmount(plan, parsed.data.cycle);
  const couponCode = parsed.data.couponCode?.toUpperCase();
  const { data: coupon } = couponCode
    ? await supabase
      .from("billing_coupons")
      .select("id, code, discount_type, percent_off, amount_off_cents, currency, valid_until, valid_plan_ids, valid_cycles, status")
      .eq("code", couponCode)
      .single()
    : { data: null };
  const discount = applyCoupon({
    amountCents,
    currency: plan.currency,
    cycle: parsed.data.cycle,
    planId: parsed.data.planId,
    coupon
  });
  if (couponCode && !discount.accepted) return { message: "Cupom invalido para este plano ou ciclo." };

  const idempotencyKey = makeBillingIdempotencyKey(session.tenantId, parsed.data.planId, parsed.data.cycle, couponCode ?? "no-coupon");
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const provider = createBillingProvider();
  const result = await provider.createCheckout({
    tenantId: session.tenantId,
    planId: parsed.data.planId,
    cycle: parsed.data.cycle,
    couponCode,
    amountCents: discount.finalAmountCents,
    currency: plan.currency,
    description: `Assinatura ${plan.name} (${parsed.data.cycle})`,
    successUrl: `${baseUrl}/app/assinatura/sucesso`,
    pendingUrl: `${baseUrl}/app/assinatura/pendente`,
    failureUrl: `${baseUrl}/app/assinatura/falha`,
    idempotencyKey
  });
  if (!result.ok || !result.checkoutUrl) return { message: result.error ?? "Nao foi possivel iniciar checkout." };

  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setMonth(periodEnd.getMonth() + (parsed.data.cycle === "yearly" ? 12 : 1));

  const { data: subscription } = await supabase
    .from("tenant_subscriptions")
    .upsert({
      tenant_id: session.tenantId,
      plan_id: parsed.data.planId,
      status: "pending",
      gateway: provider.gateway,
      external_id: result.externalId,
      billing_cycle: parsed.data.cycle,
      current_period_ends_at: periodEnd.toISOString(),
      next_billing_at: periodEnd.toISOString(),
      amount_cents: discount.finalAmountCents,
      currency: plan.currency,
      discount_cents: discount.discountCents,
      coupon_code: couponCode,
      billing_status: "pending",
      metadata: { checkoutUrl: result.checkoutUrl, idempotencyKey }
    }, { onConflict: "tenant_id" })
    .select("id")
    .single();

  if (coupon && subscription) {
    await supabase.from("billing_coupon_redemptions").insert({
      tenant_id: session.tenantId,
      coupon_id: coupon.id,
      subscription_id: subscription.id,
      idempotency_key: makeBillingIdempotencyKey("coupon", session.tenantId, coupon.code, subscription.id)
    });
  }

  await supabase.from("billing_invoices").insert({
    invoice_number: makeInvoiceNumber(),
    tenant_id: session.tenantId,
    subscription_id: subscription?.id,
    period_start: periodStart.toISOString(),
    period_end: periodEnd.toISOString(),
    gross_amount_cents: amountCents,
    discount_amount_cents: discount.discountCents,
    net_amount_cents: discount.finalAmountCents,
    currency: plan.currency,
    due_at: periodStart.toISOString(),
    status: "pending",
    external_url: result.checkoutUrl,
    external_id: result.externalId,
    metadata: { idempotencyKey }
  });

  redirect(result.checkoutUrl);
}

export async function cancelSubscription(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const reason = String(formData.get("reason") ?? "").trim();
  if (await hasDemoSession()) return { message: "Cancelamento demo agendado." };
  await requirePermission("billing.cancel");

  const supabase = await createClient();
  const { data: subscription } = await supabase
    .from("tenant_subscriptions")
    .select("id, external_id, gateway")
    .eq("tenant_id", session.tenantId)
    .is("deleted_at", null)
    .single();
  if (!subscription) return { message: "Assinatura nao encontrada." };

  if (subscription.external_id) {
    const result = await createBillingProvider(subscription.gateway ?? undefined).cancelSubscription(subscription.external_id);
    if (!result.ok) return { message: result.error ?? "Gateway recusou cancelamento." };
  }

  await supabase
    .from("tenant_subscriptions")
    .update({
      cancel_at_period_end: true,
      cancellation_reason: reason || null,
      billing_status: "cancelled"
    })
    .eq("id", subscription.id);

  revalidatePath("/app/assinatura");
  return { message: "Cancelamento agendado para o fim do periodo." };
}

export async function createTenantDomain(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = domainSchema.safeParse({
    domain: formData.get("domain"),
    domainType: formData.get("domainType") || "portal"
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Dominio demo criado." };
  await requirePermission("domains.manage");

  const domain = validateTenantDomain(parsed.data.domain);
  if (!domain.valid) return { message: domain.message };
  const verificationToken = crypto.randomUUID().replaceAll("-", "");
  const expected = expectedDomainRecord(domain.domain, verificationToken);

  const supabase = await createClient();
  const { error } = await supabase.from("tenant_domains").insert({
    tenant_id: session.tenantId,
    domain: domain.domain,
    kind: "custom",
    domain_type: parsed.data.domainType,
    status: "pending",
    verification_token: verificationToken,
    expected_record: `${expected.type} ${expected.host} ${expected.value}`
  });
  if (error) return { message: "Dominio ja esta em uso ou nao pode ser cadastrado." };
  revalidatePath("/app/configuracoes/dominio");
  return { message: `Dominio criado. Configure: ${expected.type} ${expected.host} = ${expected.value}` };
}
