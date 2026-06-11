import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "005_sla_metrics_reports.sql"),
  "utf8"
);

describe("phase 4 SLA metrics reports database security", () => {
  it("creates required tenant-scoped tables with RLS enabled", () => {
    [
      "business_calendars",
      "business_calendar_schedules",
      "business_calendar_exceptions",
      "holidays",
      "sla_policies",
      "sla_policy_conditions",
      "sla_targets",
      "ticket_sla_instances",
      "ticket_sla_events",
      "sla_escalation_rules",
      "sla_escalation_executions",
      "background_jobs",
      "job_attempts",
      "metric_snapshots",
      "report_templates",
      "report_requests",
      "report_files",
      "report_downloads",
      "saved_filters",
      "dashboard_preferences"
    ].forEach((table) => {
      expect(migration).toContain(`create table if not exists public.${table}`);
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    });
  });

  it("adds granular phase 4 permissions", () => {
    [
      "sla.view",
      "sla.manage",
      "sla.override",
      "sla.view_all",
      "dashboard.operational",
      "dashboard.executive",
      "reports.create",
      "reports.view_all_departments",
      "reports.audit",
      "metrics.view_team",
      "metrics.view_individual"
    ].forEach((permission) => {
      expect(migration).toContain(permission);
    });
  });

  it("does not create broad anonymous policies or expose public report files", () => {
    expect(migration).not.toContain("to anon");
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
    expect(migration).toContain("report_files_select_authorized");
    expect(migration).toContain("reports.audit");
  });

  it("uses idempotency and locks for background jobs", () => {
    expect(migration).toContain("idempotency_key text not null unique");
    expect(migration).toContain("locked_at timestamptz");
    expect(migration).toContain("locked_by text");
    expect(migration).toContain("job_attempts");
  });

  it("uses restrict instead of composite set null for tenant foreign keys", () => {
    expect(migration).not.toContain("foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete set null");
  });
});
