import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "supabase", "migrations", "009_integrations_automation_api.sql"),
  "utf8"
);

const requiredTables = [
  "integrations",
  "integration_credentials",
  "email_accounts",
  "email_messages",
  "whatsapp_accounts",
  "whatsapp_messages",
  "chatbot_flows",
  "chatbot_sessions",
  "incoming_webhook_events",
  "outgoing_webhooks",
  "outgoing_webhook_deliveries",
  "api_keys",
  "api_requests",
  "idempotency_keys",
  "integration_logs",
  "integration_jobs",
  "dead_letter_jobs",
  "n8n_connections",
  "automation_events"
];

describe("phase 7 integrations migration", () => {
  it("creates required tables with RLS", () => {
    for (const table of requiredTables) {
      expect(migration).toContain(`create table if not exists public.${table}`);
      expect(migration).toContain(`alter table public.${table} enable row level security`);
    }
  });

  it("does not expose credentials through a direct select policy", () => {
    expect(migration).toContain("integration_credentials_write_only_managers");
    expect(migration).not.toMatch(/create policy .* on public\.integration_credentials\s+for select/i);
    expect(migration).not.toContain("using (true)");
    expect(migration).not.toContain("with check (true)");
  });

  it("models idempotency, retry, api scopes and webhook delivery", () => {
    expect(migration).toContain("unique (tenant_id, email_account_id, idempotency_key)");
    expect(migration).toContain("unique (tenant_id, whatsapp_account_id, idempotency_key)");
    expect(migration).toContain("primary key (tenant_id, api_key_id, key)");
    expect(migration).toContain("max_attempts integer not null default 5");
    expect(migration).toContain("tickets:read");
  });

  it("keeps tenant-scoped policies for logs and api keys", () => {
    expect(migration).toContain("tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs')");
    expect(migration).toContain("tenant_id = app.current_tenant_id() and app.has_permission('api_keys.manage')");
  });
});
