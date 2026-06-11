import { describe, expect, it } from "vitest";
import { applyCoupon, calculatePlanAmount, findDowngradeBlockers, graceStatus, validateTenantDomain } from "./engine";

describe("billing engine", () => {
  it("calculates prices only from server-side plan values", () => {
    expect(calculatePlanAmount({ monthly_price_cents: 9900, yearly_price_cents: 99000, currency: "BRL" }, "monthly")).toBe(9900);
    expect(calculatePlanAmount({ monthly_price_cents: 9900, yearly_price_cents: 99000, currency: "BRL" }, "yearly")).toBe(99000);
  });

  it("validates coupons by plan, cycle, currency and status", () => {
    const result = applyCoupon({
      amountCents: 10000,
      currency: "BRL",
      cycle: "monthly",
      planId: "plan-1",
      coupon: {
        code: "TESTE10",
        discount_type: "percent",
        percent_off: 10,
        amount_off_cents: null,
        currency: "BRL",
        valid_until: null,
        valid_plan_ids: ["plan-1"],
        valid_cycles: ["monthly"],
        status: "active"
      }
    });
    expect(result).toEqual({ accepted: true, discountCents: 1000, finalAmountCents: 9000 });
  });

  it("detects downgrade blockers without deleting data", () => {
    expect(findDowngradeBlockers([
      { metric: "users_active", used: 8, allowed: 5 },
      { metric: "domains", used: 1, allowed: 2 }
    ])).toEqual([{ metric: "users_active", used: 8, allowed: 5, excess: 3 }]);
  });

  it("normalizes and blocks unsafe tenant domains", () => {
    expect(validateTenantDomain("https://Portal.Exemplo.com.br/path")).toEqual({ valid: true, domain: "portal.exemplo.com.br" });
    expect(validateTenantDomain("localhost")).toEqual({ valid: false, message: "Dominio invalido." });
  });

  it("applies configurable grace period states", () => {
    const failedAt = new Date("2026-06-01T00:00:00Z");
    expect(graceStatus(failedAt, new Date("2026-06-02T00:00:00Z"))).toBe("past_due");
    expect(graceStatus(failedAt, new Date("2026-06-04T00:00:00Z"))).toBe("restricted");
    expect(graceStatus(failedAt, new Date("2026-06-08T00:00:00Z"))).toBe("suspended");
  });
});
