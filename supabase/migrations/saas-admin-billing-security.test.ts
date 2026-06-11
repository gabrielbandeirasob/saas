import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/010_saas_admin_billing_domains.sql", "utf8");

describe("phase 8 SaaS admin, billing and domains migration", () => {
  it("keeps new financial and SaaS tables under RLS", () => {
    [
      "billing_invoices",
      "billing_payments",
      "billing_webhook_events",
      "tenant_usage_counters",
      "tenant_limits",
      "impersonation_sessions",
      "saas_audit_logs"
    ].forEach((table) => {
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    });
  });

  it("uses SaaS permissions instead of platform-admin-only menu hiding", () => {
    expect(migration).toContain("create or replace function app.has_saas_permission");
    expect(migration).toContain("saas.tenants.impersonate");
    expect(migration).toContain("saas.billing.manage");
    expect(migration).toContain("saas.audit.view");
  });

  it("adds financial idempotency and duplicate prevention", () => {
    expect(migration).toContain("idempotency_key text not null unique");
    expect(migration).toContain("unique (gateway, external_event_id)");
    expect(migration).toContain("tenant_subscriptions_one_active_idx");
    expect(migration).toContain("tenant_domains_primary_unique");
  });

  it("does not expose broad RLS policies or frontend service role patterns", () => {
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
    expect(migration).not.toMatch(/service_role/i);
  });
});
