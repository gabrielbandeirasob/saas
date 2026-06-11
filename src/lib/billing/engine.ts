import type { BillingCycle } from "@/lib/billing/types";

export type PlanPrice = {
  monthly_price_cents: number;
  yearly_price_cents: number;
  currency: string;
};

export type Coupon = {
  code: string;
  discount_type: "percent" | "fixed";
  percent_off: number | null;
  amount_off_cents: number | null;
  currency: string;
  valid_until: string | null;
  valid_plan_ids: string[] | null;
  valid_cycles: string[] | null;
  status: string;
};

export type LimitCheck = {
  metric: string;
  allowed: number | null;
  used: number;
};

export function calculatePlanAmount(plan: PlanPrice, cycle: BillingCycle) {
  return cycle === "yearly" ? plan.yearly_price_cents : plan.monthly_price_cents;
}

export function applyCoupon({
  amountCents,
  currency,
  cycle,
  planId,
  coupon
}: {
  amountCents: number;
  currency: string;
  cycle: BillingCycle;
  planId: string;
  coupon?: Coupon | null;
}) {
  if (!coupon || coupon.status !== "active") return { discountCents: 0, finalAmountCents: amountCents, accepted: false };
  if (coupon.valid_until && new Date(coupon.valid_until).getTime() < Date.now()) {
    return { discountCents: 0, finalAmountCents: amountCents, accepted: false };
  }
  if (coupon.currency !== currency) return { discountCents: 0, finalAmountCents: amountCents, accepted: false };
  if (coupon.valid_plan_ids?.length && !coupon.valid_plan_ids.includes(planId)) {
    return { discountCents: 0, finalAmountCents: amountCents, accepted: false };
  }
  if (coupon.valid_cycles?.length && !coupon.valid_cycles.includes(cycle)) {
    return { discountCents: 0, finalAmountCents: amountCents, accepted: false };
  }

  const discountCents = coupon.discount_type === "percent"
    ? Math.round(amountCents * ((coupon.percent_off ?? 0) / 100))
    : coupon.amount_off_cents ?? 0;
  const cappedDiscount = Math.min(Math.max(discountCents, 0), amountCents);
  return {
    discountCents: cappedDiscount,
    finalAmountCents: amountCents - cappedDiscount,
    accepted: true
  };
}

export function findDowngradeBlockers(checks: LimitCheck[]) {
  return checks
    .filter((check) => check.allowed !== null && check.used > check.allowed)
    .map((check) => ({
      metric: check.metric,
      allowed: check.allowed,
      used: check.used,
      excess: check.used - (check.allowed ?? 0)
    }));
}

export function usagePercentage(used: number, allowed: number | null) {
  if (!allowed || allowed <= 0) return 0;
  return Math.min(100, Math.round((used / allowed) * 100));
}

export function normalizeDomain(rawDomain: string) {
  return rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
}

export function validateTenantDomain(rawDomain: string) {
  const domain = normalizeDomain(rawDomain);
  if (!/^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/.test(domain)) {
    return { valid: false as const, message: "Dominio invalido." };
  }
  if (domain.includes("..") || domain.endsWith(".localhost") || domain.endsWith(".local")) {
    return { valid: false as const, message: "Dominio bloqueado." };
  }
  return { valid: true as const, domain };
}

export function expectedDomainRecord(domain: string, token: string) {
  return {
    type: "TXT",
    host: `_atende.${domain}`,
    value: `atende-verification=${token}`
  };
}

export function graceStatus(failedAt: Date, now = new Date(), restrictDays = 3, suspendDays = 7) {
  const days = Math.floor((now.getTime() - failedAt.getTime()) / 86_400_000);
  if (days >= suspendDays) return "suspended";
  if (days >= restrictDays) return "restricted";
  if (days >= 1) return "past_due";
  return "notice";
}
