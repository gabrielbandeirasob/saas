import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "007_internal_chat_notifications.sql"),
  "utf8"
);

const requiredTables = [
  "internal_conversations",
  "internal_conversation_members",
  "internal_conversation_roles",
  "internal_messages",
  "internal_message_edits",
  "internal_message_reactions",
  "internal_message_mentions",
  "internal_message_attachments",
  "internal_message_reads",
  "internal_threads",
  "internal_pinned_messages",
  "internal_forwarded_messages",
  "internal_ticket_shares",
  "internal_ticket_conversations",
  "internal_channel_settings",
  "internal_presence",
  "internal_typing_events",
  "internal_message_reports",
  "internal_moderation_actions",
  "internal_notifications",
  "notification_preferences"
];

describe("internal chat migration security", () => {
  it("creates all required phase 6 tables with RLS enabled", () => {
    for (const table of requiredTables) {
      expect(migration).toContain(`create table if not exists public.${table}`);
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    }
  });

  it("uses membership helpers instead of broad tenant-only message access", () => {
    expect(migration).toContain("app.is_internal_conversation_member");
    expect(migration).toContain("app.can_view_internal_conversation");
    expect(migration).toContain("app.can_send_internal_message");
    expect(migration).toContain("app.can_view_internal_conversation(conversation_id)");
    expect(migration).not.toMatch(/internal_messages[\s\S]*for select using \(\s*tenant_id = app\.current_tenant_id\(\)\s*\)/);
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
  });

  it("prevents direct duplicates, duplicate sends and duplicate reactions", () => {
    expect(migration).toContain("internal_conversations_direct_unique");
    expect(migration).toContain("internal_messages_idempotency_unique");
    expect(migration).toContain("unique (tenant_id, message_id, profile_id, emoji)");
  });

  it("protects attachments, private channels, ticket shares and ombudsman data", () => {
    expect(migration).toContain("public = false");
    expect(migration).toContain("internal_message_attachments_path_safe");
    expect(migration).toContain("app.has_permission('tickets.view', t.department_id)");
    expect(migration).toContain("sensitive_level <> 'ombudsman_confidential'");
    expect(migration).toContain("app.has_permission('ombudsman.view_confidential')");
  });

  it("models efficient read markers and realtime-safe event support", () => {
    expect(migration).toContain("last_read_message_id");
    expect(migration).toContain("unread_count integer not null default 0");
    expect(migration).toContain("internal_typing_events");
    expect(migration).toContain("expires_at timestamptz not null");
    expect(migration).toContain("internal_messages_search_idx");
  });
});
