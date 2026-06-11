do $$
begin
  create type public.integration_kind as enum ('email', 'whatsapp', 'chatbot', 'webhook', 'api', 'n8n', 'automation');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.integration_provider as enum (
    'resend',
    'sendgrid',
    'amazon_ses',
    'smtp',
    'imap',
    'gmail_oauth',
    'microsoft_oauth',
    'whatsapp_cloud',
    'evolution_api',
    'custom_webhook',
    'n8n',
    'internal'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.integration_status as enum ('draft', 'active', 'inactive', 'error', 'suspended', 'expired');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.external_message_status as enum ('pending', 'sending', 'sent', 'delivered', 'read', 'failed', 'rejected', 'expired', 'cancelled', 'bounce');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.webhook_delivery_status as enum ('pending', 'sending', 'delivered', 'failed', 'rescheduled', 'cancelled', 'disabled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.integration_job_status as enum ('pending', 'locked', 'running', 'completed', 'failed', 'dead_letter', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.chatbot_session_status as enum ('active', 'waiting_reply', 'transferred', 'closed', 'expired', 'failed');
exception when duplicate_object then null;
end $$;

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  kind public.integration_kind not null,
  provider public.integration_provider not null,
  name text not null,
  status public.integration_status not null default 'draft',
  department_id uuid,
  default_channel text,
  default_category text,
  default_priority public.ticket_priority not null default 'normal',
  external_identifier text,
  capabilities jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  ticket_rules jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, kind, provider, name)
);

do $$
begin
  alter table public.integrations
    add constraint integrations_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.integrations
    add constraint integrations_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

create table if not exists public.integration_credentials (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid not null,
  secret_kind text not null,
  secret_ciphertext text not null,
  secret_hint text,
  status public.integration_status not null default 'active',
  expires_at timestamptz,
  rotated_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
begin
  alter table public.integration_credentials
    add constraint integration_credentials_integration_tenant_fkey
    foreign key (integration_id, tenant_id) references public.integrations(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.integration_capabilities (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid not null,
  capability text not null,
  is_enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (tenant_id, integration_id, capability)
);

create table if not exists public.email_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid not null,
  name text not null,
  email_address text not null,
  sender_name text,
  provider public.integration_provider not null,
  department_id uuid,
  default_category text,
  default_priority public.ticket_priority not null default 'normal',
  signature text,
  status public.integration_status not null default 'draft',
  inbound_config jsonb not null default '{}'::jsonb,
  outbound_config jsonb not null default '{}'::jsonb,
  ticket_rules jsonb not null default '{}'::jsonb,
  business_hours jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.email_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email_account_id uuid not null,
  ticket_id uuid,
  contact_id uuid,
  direction text not null check (direction in ('inbound', 'outbound')),
  provider_message_id text,
  message_id_header text,
  in_reply_to text,
  references_header text,
  from_email text,
  to_emails text[] not null default '{}'::text[],
  subject text,
  body_text text,
  body_html_sanitized text,
  status public.external_message_status not null default 'pending',
  idempotency_key text,
  raw_payload jsonb not null default '{}'::jsonb,
  error_summary text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (tenant_id, email_account_id, idempotency_key)
);

create table if not exists public.email_message_headers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email_message_id uuid not null,
  header_name text not null,
  header_value text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_sync_states (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email_account_id uuid not null,
  cursor_value text,
  last_seen_message_id text,
  locked_at timestamptz,
  locked_by text,
  last_sync_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, email_account_id)
);

create table if not exists public.email_delivery_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email_message_id uuid,
  provider_event_id text,
  event_type text not null,
  raw_status text,
  occurred_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb,
  unique (tenant_id, provider_event_id)
);

create table if not exists public.whatsapp_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid not null,
  name text not null,
  phone_number text not null,
  provider public.integration_provider not null,
  status public.integration_status not null default 'draft',
  department_id uuid,
  default_category text,
  default_priority public.ticket_priority not null default 'normal',
  external_identifier text,
  webhook_path text,
  chatbot_enabled boolean not null default false,
  template_settings jsonb not null default '{}'::jsonb,
  business_hours jsonb not null default '{}'::jsonb,
  last_connected_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, provider, phone_number)
);

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  whatsapp_account_id uuid not null,
  ticket_id uuid,
  contact_id uuid,
  direction text not null check (direction in ('inbound', 'outbound')),
  message_type text not null,
  provider_message_id text,
  provider_conversation_id text,
  phone_from text,
  phone_to text,
  body text,
  media_path text,
  status public.external_message_status not null default 'pending',
  raw_status text,
  idempotency_key text,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (tenant_id, whatsapp_account_id, idempotency_key)
);

create table if not exists public.whatsapp_message_statuses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  whatsapp_message_id uuid,
  provider_message_id text,
  status public.external_message_status not null,
  raw_status text,
  occurred_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
);

create table if not exists public.whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  whatsapp_account_id uuid not null,
  provider_template_id text,
  name text not null,
  language text not null default 'pt_BR',
  status text not null default 'draft',
  category text,
  components jsonb not null default '[]'::jsonb,
  variables jsonb not null default '[]'::jsonb,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, whatsapp_account_id, name, language)
);

create table if not exists public.chatbot_flows (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  channel text,
  department_id uuid,
  is_active boolean not null default false,
  start_block_id uuid,
  fallback_message text,
  handoff_message text,
  settings jsonb not null default '{}'::jsonb,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, name)
);

create table if not exists public.chatbot_flow_versions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  flow_id uuid not null,
  version_number integer not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  snapshot jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, flow_id, version_number)
);

create table if not exists public.chatbot_blocks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  flow_id uuid not null,
  block_type text not null,
  label text not null,
  config jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.chatbot_connections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  flow_id uuid not null,
  from_block_id uuid not null,
  to_block_id uuid not null,
  condition jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.chatbot_sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contact_id uuid,
  channel text not null,
  whatsapp_account_id uuid,
  flow_id uuid,
  current_block_id uuid,
  variables jsonb not null default '{}'::jsonb,
  status public.chatbot_session_status not null default 'active',
  close_reason text,
  ticket_id uuid,
  assigned_to uuid,
  transferred_to_human boolean not null default false,
  started_at timestamptz not null default now(),
  last_interaction_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.chatbot_session_variables (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  session_id uuid not null,
  key text not null,
  value jsonb not null,
  is_sensitive boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, session_id, key)
);

create table if not exists public.chatbot_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  session_id uuid not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.incoming_webhook_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid,
  source text not null,
  event_type text not null,
  external_event_id text,
  signature_valid boolean not null default false,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  status text not null default 'received' check (status in ('received', 'processing', 'processed', 'failed', 'ignored')),
  attempt_count integer not null default 0,
  request_id text not null,
  correlation_id text not null,
  payload_hash text not null,
  raw_payload jsonb not null default '{}'::jsonb,
  normalized_payload jsonb not null default '{}'::jsonb,
  error_summary text,
  unique (tenant_id, source, external_event_id)
);

create table if not exists public.outgoing_webhooks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  target_url text not null,
  event_types text[] not null default '{}'::text[],
  secret_hint text,
  secret_ciphertext text,
  status public.integration_status not null default 'draft',
  max_attempts integer not null default 8,
  timeout_seconds integer not null default 10,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  disabled_at timestamptz,
  deleted_at timestamptz
);

create table if not exists public.outgoing_webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  webhook_id uuid not null,
  event_type text not null,
  entity_type text,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  signature text,
  status public.webhook_delivery_status not null default 'pending',
  attempt_count integer not null default 0,
  next_attempt_at timestamptz,
  delivered_at timestamptz,
  http_status integer,
  response_body_preview text,
  error_summary text,
  request_id text not null,
  correlation_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  public_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}'::text[],
  status public.integration_status not null default 'active',
  expires_at timestamptz,
  last_used_at timestamptz,
  last_used_ip inet,
  allowed_ips inet[] not null default '{}'::inet[],
  rate_limit_per_minute integer not null default 60,
  created_by uuid,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoke_reason text,
  unique (tenant_id, public_prefix)
);

create table if not exists public.api_key_scopes (
  id uuid primary key default gen_random_uuid(),
  scope text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.api_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  api_key_id uuid,
  request_id text not null,
  method text not null,
  path text not null,
  status_code integer,
  ip_address inet,
  user_agent text,
  idempotency_key text,
  payload_hash text,
  duration_ms integer,
  error_code text,
  created_at timestamptz not null default now()
);

create table if not exists public.idempotency_keys (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  api_key_id uuid,
  key text not null,
  payload_hash text not null,
  response_body jsonb,
  status_code integer,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (tenant_id, api_key_id, key)
);

create table if not exists public.integration_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid,
  provider public.integration_provider,
  event_type text not null,
  direction text not null check (direction in ('inbound', 'outbound', 'internal')),
  status text not null,
  duration_ms integer,
  attempts integer not null default 0,
  http_status integer,
  external_identifier text,
  error_summary text,
  request_id text not null,
  correlation_id text not null,
  payload_preview jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.integration_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  job_type text not null,
  status public.integration_job_status not null default 'pending',
  priority integer not null default 100,
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  completed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (tenant_id, job_type, idempotency_key)
);

create table if not exists public.dead_letter_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  original_job_id uuid,
  job_type text not null,
  payload jsonb not null default '{}'::jsonb,
  error_summary text not null,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  reprocessed_at timestamptz
);

create table if not exists public.n8n_connections (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  integration_id uuid,
  name text not null,
  base_url text not null,
  webhook_base_url text,
  status public.integration_status not null default 'draft',
  events text[] not null default '{}'::text[],
  last_test_at timestamptz,
  last_error text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.automation_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  n8n_connection_id uuid,
  event_type text not null,
  entity_type text,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  correlation_id text not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

do $$
declare
  stmt text;
begin
  foreach stmt in array array[
    'alter table public.email_accounts add constraint email_accounts_id_tenant_unique unique (id, tenant_id)',
    'alter table public.email_messages add constraint email_messages_id_tenant_unique unique (id, tenant_id)',
    'alter table public.whatsapp_accounts add constraint whatsapp_accounts_id_tenant_unique unique (id, tenant_id)',
    'alter table public.whatsapp_messages add constraint whatsapp_messages_id_tenant_unique unique (id, tenant_id)',
    'alter table public.chatbot_flows add constraint chatbot_flows_id_tenant_unique unique (id, tenant_id)',
    'alter table public.chatbot_blocks add constraint chatbot_blocks_id_tenant_unique unique (id, tenant_id)',
    'alter table public.chatbot_sessions add constraint chatbot_sessions_id_tenant_unique unique (id, tenant_id)',
    'alter table public.outgoing_webhooks add constraint outgoing_webhooks_id_tenant_unique unique (id, tenant_id)',
    'alter table public.n8n_connections add constraint n8n_connections_id_tenant_unique unique (id, tenant_id)'
  ]
  loop
    begin
      execute stmt;
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Tenant-aware foreign keys.
do $$
declare
  stmt text;
begin
  foreach stmt in array array[
    'alter table public.integration_capabilities add constraint integration_capabilities_integration_tenant_fkey foreign key (integration_id, tenant_id) references public.integrations(id, tenant_id) on delete cascade',
    'alter table public.email_accounts add constraint email_accounts_integration_tenant_fkey foreign key (integration_id, tenant_id) references public.integrations(id, tenant_id) on delete cascade',
    'alter table public.email_accounts add constraint email_accounts_department_tenant_fkey foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete set null',
    'alter table public.email_messages add constraint email_messages_ticket_tenant_fkey foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete set null',
    'alter table public.email_message_headers add constraint email_headers_message_tenant_fkey foreign key (email_message_id, tenant_id) references public.email_messages(id, tenant_id) on delete cascade',
    'alter table public.whatsapp_accounts add constraint whatsapp_accounts_integration_tenant_fkey foreign key (integration_id, tenant_id) references public.integrations(id, tenant_id) on delete cascade',
    'alter table public.whatsapp_messages add constraint whatsapp_messages_ticket_tenant_fkey foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete set null',
    'alter table public.chatbot_flow_versions add constraint chatbot_versions_flow_tenant_fkey foreign key (flow_id, tenant_id) references public.chatbot_flows(id, tenant_id) on delete cascade',
    'alter table public.chatbot_blocks add constraint chatbot_blocks_flow_tenant_fkey foreign key (flow_id, tenant_id) references public.chatbot_flows(id, tenant_id) on delete cascade',
    'alter table public.chatbot_sessions add constraint chatbot_sessions_ticket_tenant_fkey foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete set null',
    'alter table public.outgoing_webhook_deliveries add constraint webhook_deliveries_webhook_tenant_fkey foreign key (webhook_id, tenant_id) references public.outgoing_webhooks(id, tenant_id) on delete cascade'
  ]
  loop
    begin
      execute stmt;
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

drop trigger if exists set_integrations_updated_at on public.integrations;
create trigger set_integrations_updated_at before update on public.integrations
for each row execute function app.set_updated_at();

drop trigger if exists set_email_accounts_updated_at on public.email_accounts;
create trigger set_email_accounts_updated_at before update on public.email_accounts
for each row execute function app.set_updated_at();

drop trigger if exists set_whatsapp_accounts_updated_at on public.whatsapp_accounts;
create trigger set_whatsapp_accounts_updated_at before update on public.whatsapp_accounts
for each row execute function app.set_updated_at();

create index if not exists integrations_tenant_kind_idx on public.integrations(tenant_id, kind, status);
create unique index if not exists email_accounts_tenant_email_unique
  on public.email_accounts(tenant_id, lower(email_address))
  where deleted_at is null;
create index if not exists email_messages_thread_idx on public.email_messages(tenant_id, email_account_id, message_id_header, in_reply_to);
create index if not exists whatsapp_messages_external_idx on public.whatsapp_messages(tenant_id, whatsapp_account_id, provider_message_id);
create index if not exists incoming_webhooks_processing_idx on public.incoming_webhook_events(tenant_id, source, status, received_at desc);
create index if not exists outgoing_webhook_deliveries_retry_idx on public.outgoing_webhook_deliveries(tenant_id, status, next_attempt_at);
create index if not exists api_requests_tenant_created_idx on public.api_requests(tenant_id, created_at desc);
create index if not exists integration_logs_tenant_created_idx on public.integration_logs(tenant_id, created_at desc);
create index if not exists integration_jobs_ready_idx on public.integration_jobs(tenant_id, status, run_after, priority);

alter table public.integrations enable row level security;
alter table public.integration_credentials enable row level security;
alter table public.integration_capabilities enable row level security;
alter table public.email_accounts enable row level security;
alter table public.email_messages enable row level security;
alter table public.email_message_headers enable row level security;
alter table public.email_sync_states enable row level security;
alter table public.email_delivery_events enable row level security;
alter table public.whatsapp_accounts enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.whatsapp_message_statuses enable row level security;
alter table public.whatsapp_templates enable row level security;
alter table public.chatbot_flows enable row level security;
alter table public.chatbot_flow_versions enable row level security;
alter table public.chatbot_blocks enable row level security;
alter table public.chatbot_connections enable row level security;
alter table public.chatbot_sessions enable row level security;
alter table public.chatbot_session_variables enable row level security;
alter table public.chatbot_events enable row level security;
alter table public.incoming_webhook_events enable row level security;
alter table public.outgoing_webhooks enable row level security;
alter table public.outgoing_webhook_deliveries enable row level security;
alter table public.api_keys enable row level security;
alter table public.api_key_scopes enable row level security;
alter table public.api_requests enable row level security;
alter table public.idempotency_keys enable row level security;
alter table public.integration_logs enable row level security;
alter table public.integration_jobs enable row level security;
alter table public.dead_letter_jobs enable row level security;
alter table public.n8n_connections enable row level security;
alter table public.automation_events enable row level security;

create policy integrations_select_own on public.integrations
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy integrations_manage_own on public.integrations
  using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'));

create policy integration_credentials_write_only_managers on public.integration_credentials
  for insert with check (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'));
create policy integration_credentials_update_managers on public.integration_credentials
  for update using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'));

create policy integration_related_select_own on public.integration_capabilities
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy integration_related_manage_own on public.integration_capabilities
  using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('integrations.manage'));

create policy email_accounts_select_own on public.email_accounts
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy email_accounts_manage_own on public.email_accounts
  using (tenant_id = app.current_tenant_id() and app.has_permission('email.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('email.manage'));

create policy whatsapp_accounts_select_own on public.whatsapp_accounts
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy whatsapp_accounts_manage_own on public.whatsapp_accounts
  using (tenant_id = app.current_tenant_id() and app.has_permission('whatsapp.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('whatsapp.manage'));

create policy chatbot_manage_own on public.chatbot_flows
  using (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'));

create policy chatbot_children_manage_own on public.chatbot_flow_versions
  using (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'));
create policy chatbot_blocks_manage_own on public.chatbot_blocks
  using (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'));
create policy chatbot_connections_manage_own on public.chatbot_connections
  using (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('chatbot.manage'));

create policy logs_select_authorized on public.integration_logs
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));
create policy api_requests_select_authorized on public.api_requests
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));

create policy outgoing_webhooks_select_own on public.outgoing_webhooks
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy outgoing_webhooks_manage_own on public.outgoing_webhooks
  using (tenant_id = app.current_tenant_id() and app.has_permission('webhooks.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('webhooks.manage'));
create policy outgoing_deliveries_select_own on public.outgoing_webhook_deliveries
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));

create policy api_keys_select_masked_managers on public.api_keys
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('api_keys.manage'));
create policy api_keys_manage_own on public.api_keys
  using (tenant_id = app.current_tenant_id() and app.has_permission('api_keys.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('api_keys.manage'));
create policy api_key_scopes_read on public.api_key_scopes
  for select to authenticated using (scope is not null);

create policy integration_jobs_select_authorized on public.integration_jobs
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));
create policy dead_letter_select_authorized on public.dead_letter_jobs
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));

create policy n8n_select_own on public.n8n_connections
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view'));
create policy n8n_manage_own on public.n8n_connections
  using (tenant_id = app.current_tenant_id() and app.has_permission('n8n.manage'))
  with check (tenant_id = app.current_tenant_id() and app.has_permission('n8n.manage'));
create policy automation_events_select_own on public.automation_events
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('integrations.view_logs'));

insert into public.api_key_scopes (scope, description)
values
  ('tickets:read', 'Ler tickets'),
  ('tickets:write', 'Criar e atualizar tickets'),
  ('contacts:read', 'Ler contatos'),
  ('contacts:write', 'Criar e atualizar contatos'),
  ('messages:read', 'Ler mensagens'),
  ('messages:write', 'Criar mensagens'),
  ('departments:read', 'Ler departamentos'),
  ('reports:read', 'Ler relatorios'),
  ('webhooks:manage', 'Gerenciar webhooks'),
  ('integrations:read', 'Ler integracoes')
on conflict do nothing;
