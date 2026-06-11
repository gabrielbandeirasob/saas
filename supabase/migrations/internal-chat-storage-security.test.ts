import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "008_internal_chat_storage_policies.sql"),
  "utf8"
);

describe("internal chat storage policies", () => {
  it("keeps internal chat files tenant and conversation scoped", () => {
    expect(migration).toContain("bucket_id = 'internal-chat'");
    expect(migration).toContain("split_part(name, '/', 1)::uuid = app.current_tenant_id()");
    expect(migration).toContain("app.can_view_internal_conversation(split_part(name, '/', 2)::uuid)");
    expect(migration).toContain("app.can_send_internal_message(split_part(name, '/', 2)::uuid)");
  });

  it("blocks broad public storage access and path traversal", () => {
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
    expect(migration).toContain("name not like '%..%'");
    expect(migration).toContain("name not like '%\\%'");
  });
});
