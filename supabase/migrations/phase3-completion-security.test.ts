import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "004_phase3_completion.sql"),
  "utf8"
);

describe("phase 3 completion database security", () => {
  it("creates the required tenant-scoped portal, ombudsman and satisfaction tables", () => {
    [
      "portal_settings",
      "portal_forms",
      "portal_customers",
      "guest_ticket_access",
      "public_access_attempts",
      "consent_records",
      "ombudsman_cases",
      "ombudsman_messages",
      "ombudsman_access_logs",
      "satisfaction_surveys",
      "satisfaction_invitations",
      "satisfaction_responses",
      "satisfaction_answers"
    ].forEach((table) => {
      expect(migration).toContain(`create table if not exists public.${table}`);
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    });
  });

  it("stores public tracking secrets only as hashes", () => {
    expect(migration).toContain("external_secret_hash");
    expect(migration).toContain("secret_hash text not null");
    expect(migration).toContain("public_secret_hash text not null");
    expect(migration).toContain("token_hash text not null");
    expect(migration).not.toContain("external_secret text");
    expect(migration).not.toContain("public_secret text");
  });

  it("keeps public access mediated by server actions instead of broad anon policies", () => {
    expect(migration).not.toContain("to anon");
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
  });

  it("adds granular ombudsman and portal permissions", () => {
    [
      "ombudsman.view",
      "ombudsman.respond",
      "ombudsman.assign",
      "ombudsman.export",
      "ombudsman.view_identity",
      "ombudsman.view_confidential",
      "ombudsman.manage",
      "portal.manage",
      "satisfaction.manage"
    ].forEach((permission) => {
      expect(migration).toContain(permission);
    });
  });

  it("protects sensitive ombudsman identity access with dedicated permissions", () => {
    expect(migration).toContain("app.has_permission('ombudsman.view_identity'");
    expect(migration).toContain("app.has_permission('ombudsman.view_confidential'");
    expect(migration).toContain("ombudsman_access_logs");
  });
});
