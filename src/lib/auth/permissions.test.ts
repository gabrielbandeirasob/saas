import { describe, expect, it } from "vitest";
import { hasPermission, type RoleGrant } from "./permissions";

describe("hasPermission", () => {
  it("allows tenant-wide grants", () => {
    const grants: RoleGrant[] = [{ permissions: ["departments.manage"] }];
    expect(hasPermission(grants, "departments.manage", "dep-1")).toBe(true);
  });

  it("keeps department-scoped grants isolated", () => {
    const grants: RoleGrant[] = [
      { permissions: ["tickets.view"], departmentId: "dep-1" }
    ];
    expect(hasPermission(grants, "tickets.view", "dep-2")).toBe(false);
  });
});
