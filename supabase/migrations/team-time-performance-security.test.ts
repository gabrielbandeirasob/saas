import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "006_team_time_performance.sql"),
  "utf8"
);

describe("phase 5 team time performance database security", () => {
  it("creates required tables with RLS enabled", () => {
    [
      "job_titles",
      "employee_profiles",
      "employee_managers",
      "work_schedules",
      "work_schedule_days",
      "employee_schedule_assignments",
      "time_clock_entries",
      "time_clock_adjustment_requests",
      "time_clock_adjustment_events",
      "time_clock_periods",
      "time_clock_daily_summaries",
      "employee_absences",
      "operational_statuses",
      "performance_goals",
      "goal_assignments",
      "goal_progress",
      "performance_cycles",
      "performance_competencies",
      "performance_scale_options",
      "performance_reviews",
      "performance_review_participants",
      "performance_review_answers",
      "development_plans",
      "development_plan_actions",
      "ranking_settings",
      "ranking_snapshots"
    ].forEach((table) => {
      expect(migration).toContain(`create table if not exists public.${table}`);
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    });
  });

  it("adds granular permissions", () => {
    [
      "team.view",
      "team.manage",
      "team.view_sensitive",
      "team.view_subordinates",
      "time_clock.use",
      "time_clock.view_own",
      "time_clock.view_team",
      "time_clock.manage",
      "time_clock.adjust",
      "time_clock.approve",
      "time_clock.close_period",
      "goals.view_own",
      "goals.view_team",
      "goals.manage",
      "performance.view_own",
      "performance.view_team",
      "performance.manage",
      "performance.evaluate",
      "performance.release",
      "ranking.view",
      "ranking.manage"
    ].forEach((permission) => expect(migration).toContain(permission));
  });

  it("blocks broad public access and self approval", () => {
    expect(migration).not.toContain("to anon");
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
    expect(migration).toContain("decided_by is null or decided_by <> requested_by");
    expect(migration).toContain("employee cannot manage themselves");
  });

  it("contains sequence validation and idempotency for time clock entries", () => {
    expect(migration).toContain("validate_clock_entry_sequence");
    expect(migration).toContain("idempotency_key text not null");
    expect(migration).toContain("unique (tenant_id, employee_profile_id, idempotency_key)");
  });

  it("keeps unreleased performance results protected", () => {
    expect(migration).toContain("result_released");
    expect(migration).toContain("reviews_select_authorized");
    expect(migration).toContain("performance.release");
  });
});
