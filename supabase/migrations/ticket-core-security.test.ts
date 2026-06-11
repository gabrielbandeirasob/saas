import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "002_ticket_core.sql"),
  "utf8"
);

describe("ticket core database security", () => {
  it("enables RLS on all ticket-core tenant tables", () => {
    [
      "contacts",
      "tickets",
      "ticket_messages",
      "ticket_timeline",
      "ticket_attachments"
    ].forEach((table) => {
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    });
  });

  it("uses composite tenant foreign keys for ticket relationships", () => {
    [
      "tickets_contact_tenant_fkey",
      "tickets_department_tenant_fkey",
      "ticket_messages_ticket_tenant_fkey",
      "ticket_timeline_ticket_tenant_fkey",
      "ticket_attachments_ticket_tenant_fkey"
    ].forEach((constraint) => {
      expect(migration).toContain(constraint);
    });
  });

  it("gates ticket reads and writes by ticket permissions", () => {
    expect(migration).toContain("app.has_permission('tickets.view', department_id)");
    expect(migration).toContain("app.has_permission('tickets.create', department_id)");
    expect(migration).toContain("app.has_permission('tickets.reply', department_id)");
  });

  it("does not create broad all-own ticket policies", () => {
    expect(migration).not.toContain("tickets_all_own");
    expect(migration).not.toContain("using (tenant_id = app.current_tenant_id())");
  });
});
