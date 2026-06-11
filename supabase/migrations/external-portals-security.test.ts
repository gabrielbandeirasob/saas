import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "003_external_portals.sql"),
  "utf8"
);

describe("external portals database security", () => {
  it("stores public access tokens only as hashes", () => {
    expect(migration).toContain("public_access_token_hash");
    expect(migration).not.toContain("public_access_token text");
  });

  it("enables RLS for satisfaction responses", () => {
    expect(migration).toContain("alter table public.ticket_satisfaction enable row level security");
    expect(migration).toContain("ticket_satisfaction_ticket_tenant_fkey");
    expect(migration).toContain("ticket_satisfaction_contact_tenant_fkey");
  });

  it("does not add broad anonymous table policies", () => {
    expect(migration).not.toContain("to anon");
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
  });
});
