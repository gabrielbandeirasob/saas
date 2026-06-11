import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "001_foundation.sql"),
  "utf8"
);

describe("foundation database security", () => {
  it("prevents department-scoped grants from becoming tenant-wide grants", () => {
    expect(migration).toContain(
      "and (ur.department_id is null or ur.department_id = scoped_department_id)"
    );
    expect(migration).not.toContain(
      "ur.department_id is null or scoped_department_id is null"
    );
  });

  it("exposes a public RPC wrapper for server-side permission checks", () => {
    expect(migration).toContain("create or replace function public.has_permission");
    expect(migration).toContain("select app.has_permission(permission_code, scoped_department_id)");
  });

  it("enforces composite tenant foreign keys for cross-tenant safety", () => {
    [
      "user_roles_user_tenant_fkey",
      "user_roles_role_tenant_fkey",
      "user_roles_department_tenant_fkey",
      "department_members_department_tenant_fkey",
      "department_members_user_tenant_fkey",
      "invitations_role_tenant_fkey",
      "invitations_department_tenant_fkey"
    ].forEach((constraint) => {
      expect(migration).toContain(constraint);
    });
  });

  it("requires explicit permissions for administrative writes", () => {
    [
      "app.has_permission('tenant.manage')",
      "app.has_permission('roles.manage')",
      "app.has_permission('users.manage')",
      "app.has_permission('departments.manage')"
    ].forEach((permissionCheck) => {
      expect(migration).toContain(permissionCheck);
    });

    expect(migration).not.toContain("roles_all_own");
    expect(migration).not.toContain("user_roles_all_own");
    expect(migration).not.toContain("departments_all_own");
    expect(migration).not.toContain("department_members_all_own");
  });

  it("keeps subscription plans and platform admin flags protected", () => {
    const profileUpdatePolicy = migration.match(
      /create policy profiles_update_manager[\s\S]*?;\n\ncreate policy permissions_read_authenticated/
    )?.[0];

    expect(migration).toContain("alter table public.subscription_plans enable row level security");
    expect(migration).toContain("subscription_plans_manage_platform_admin");
    expect(profileUpdatePolicy).toBeDefined();
    expect(profileUpdatePolicy).not.toContain("auth.uid()");
  });
});
