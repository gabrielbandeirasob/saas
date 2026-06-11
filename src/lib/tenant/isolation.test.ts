import { describe, expect, it } from "vitest";
import { assertSameTenant } from "./isolation";

describe("assertSameTenant", () => {
  it("returns records from the expected tenant", () => {
    const record = { tenant_id: "tenant-a", id: "row-1" };
    expect(assertSameTenant("tenant-a", record)).toEqual(record);
  });

  it("blocks cross-tenant records", () => {
    expect(() => assertSameTenant("tenant-a", { tenant_id: "tenant-b" })).toThrow(
      "Cross-tenant access denied."
    );
  });
});
