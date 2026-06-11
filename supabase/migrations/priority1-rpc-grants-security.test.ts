import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync("supabase/migrations/011_priority1_rpc_grants.sql", "utf8");

describe("priority 1 RPC grants", () => {
  it("exposes permission RPCs through explicit authenticated grants", () => {
    expect(migration).toContain("grant usage on schema app to authenticated");
    expect(migration).toContain("grant execute on function public.has_permission(text, uuid) to authenticated");
    expect(migration).toContain("grant execute on function public.has_saas_permission(text) to authenticated");
  });

  it("keeps permission wrappers as security definer functions without broad RLS policies", () => {
    expect(migration).toContain("create or replace function public.has_permission");
    expect(migration).toContain("create or replace function public.has_saas_permission");
    expect(migration).toContain("security definer");
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
  });
});
