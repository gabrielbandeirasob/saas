create extension if not exists pgcrypto;

insert into public.permissions (code, name, resource, action)
values
  ('ombudsman.view', 'Visualizar ouvidoria', 'ombudsman', 'view'),
  ('ombudsman.respond', 'Responder ouvidoria', 'ombudsman', 'respond'),
  ('ombudsman.assign', 'Encaminhar ouvidoria', 'ombudsman', 'assign'),
  ('ombudsman.export', 'Exportar ouvidoria', 'ombudsman', 'export'),
  ('ombudsman.view_identity', 'Visualizar identidade da ouvidoria', 'ombudsman', 'view_identity'),
  ('ombudsman.view_confidential', 'Visualizar ouvidoria sigilosa', 'ombudsman', 'view_confidential'),
  ('ombudsman.manage', 'Gerenciar ouvidoria', 'ombudsman', 'manage'),
  ('portal.manage', 'Gerenciar portais', 'portal', 'manage'),
  ('satisfaction.manage', 'Gerenciar satisfacao', 'satisfaction', 'manage')
on conflict (code) do nothing;

do $$
begin
  alter table public.tickets add column external_secret_hash text;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column external_secret_expires_at timestamptz;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column portal_category text;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column portal_subcategory text;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column customer_urgency text;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column team_unread boolean not null default false;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column customer_unread boolean not null default false;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets add column resolved_confirmed_at timestamptz;
exception when duplicate_column then null;
end $$;

do $$
begin
  create type public.ombudsman_case_type as enum (
    'complaint',
    'report',
    'suggestion',
    'compliment',
    'request',
    'information'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ombudsman_visibility as enum ('identified', 'confidential', 'anonymous');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ombudsman_status as enum (
    'received',
    'triage',
    'analysis',
    'forwarded',
    'waiting_manifestant',
    'waiting_department',
    'answered',
    'concluded',
    'archived',
    'rejected'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.portal_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  allow_guest_tickets boolean not null default true,
  require_email_confirmation boolean not null default false,
  require_phone boolean not null default false,
  require_consent boolean not null default true,
  captcha_enabled boolean not null default false,
  honeypot_enabled boolean not null default true,
  show_agent_name boolean not null default false,
  show_public_deadlines boolean not null default true,
  reopen_days integer not null default 7,
  auto_reopen_on_customer_reply boolean not null default true,
  require_reopen_reason boolean not null default true,
  reopened_status public.ticket_status not null default 'open',
  resolved_confirmation_status public.ticket_status not null default 'closed',
  brand_name text not null default 'Atende SaaS',
  logo_path text,
  favicon_path text,
  primary_color text not null default '#0f766e',
  secondary_color text not null default '#f59e0b',
  background_color text not null default '#f8fafc',
  welcome_text text not null default 'Como podemos ajudar?',
  banner_path text,
  contact_info text,
  footer_text text,
  privacy_policy_url text,
  terms_url text,
  website_url text,
  available_ticket_types jsonb not null default '["solicitacao","reclamacao","duvida"]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_forms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code text not null,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, code)
);

create table if not exists public.portal_form_fields (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  form_id uuid not null references public.portal_forms(id) on delete cascade,
  code text not null,
  label text not null,
  field_type text not null check (field_type in ('text','textarea','email','phone','select','checkbox','file')),
  is_required boolean not null default false,
  options jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (form_id, code)
);

create table if not exists public.portal_customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  password_hash text,
  password_salt text,
  email_confirmed_at timestamptz,
  reset_token_hash text,
  reset_token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, email)
);

do $$
begin
  alter table public.portal_customers
    add constraint portal_customers_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tickets add column portal_customer_id uuid;
exception when duplicate_column then null;
end $$;

do $$
begin
  alter table public.tickets
    add constraint tickets_portal_customer_tenant_fkey
    foreign key (portal_customer_id, tenant_id) references public.portal_customers(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.guest_ticket_access (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  protocol text not null,
  secret_hash text not null,
  expires_at timestamptz not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, ticket_id)
);

do $$
begin
  alter table public.guest_ticket_access
    add constraint guest_ticket_access_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.public_access_attempts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  surface text not null,
  identifier_hash text,
  ip_hash text,
  user_agent_hash text,
  success boolean not null default false,
  blocked boolean not null default false,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  contact_id uuid,
  portal_customer_id uuid,
  ticket_id uuid,
  purpose text not null,
  accepted boolean not null,
  source text not null default 'portal',
  created_at timestamptz not null default now()
);

create table if not exists public.portal_notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid,
  recipient_email text,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);

create table if not exists public.ombudsman_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  allow_anonymous boolean not null default true,
  allow_confidential boolean not null default true,
  require_consent_identified boolean not null default true,
  default_status public.ombudsman_status not null default 'received',
  available_types jsonb not null default '["complaint","report","suggestion","compliment","request","information"]'::jsonb,
  public_notice text not null default 'Manifestacoes anonimas podem limitar o retorno.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ombudsman_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code public.ombudsman_case_type not null,
  label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, code)
);

create table if not exists public.ombudsman_cases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  protocol text not null,
  type public.ombudsman_case_type not null,
  visibility public.ombudsman_visibility not null,
  status public.ombudsman_status not null default 'received',
  subject text not null,
  content text not null,
  manifestant_name text,
  manifestant_email text,
  manifestant_phone text,
  manifestant_document text,
  identity_secret_hash text,
  public_secret_hash text not null,
  linked_ticket_id uuid,
  department_id uuid,
  assigned_to uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  deleted_at timestamptz,
  unique (tenant_id, protocol)
);

do $$
begin
  alter table public.ombudsman_cases
    add constraint ombudsman_cases_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ombudsman_cases
    add constraint ombudsman_cases_ticket_tenant_fkey
    foreign key (linked_ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.ombudsman_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  case_id uuid not null,
  author_profile_id uuid,
  author_kind text not null check (author_kind in ('manifestant','ombudsman','internal','system')),
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
begin
  alter table public.ombudsman_messages
    add constraint ombudsman_messages_case_tenant_fkey
    foreign key (case_id, tenant_id) references public.ombudsman_cases(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.ombudsman_attachments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  case_id uuid not null,
  message_id uuid,
  uploaded_by_profile_id uuid,
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  is_public_to_manifestant boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
begin
  alter table public.ombudsman_attachments
    add constraint ombudsman_attachments_case_tenant_fkey
    foreign key (case_id, tenant_id) references public.ombudsman_cases(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.ombudsman_access_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  case_id uuid not null,
  actor_profile_id uuid,
  action text not null,
  reason text,
  created_at timestamptz not null default now()
);

do $$
begin
  alter table public.ombudsman_access_logs
    add constraint ombudsman_access_logs_case_tenant_fkey
    foreign key (case_id, tenant_id) references public.ombudsman_cases(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.satisfaction_surveys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  send_after_status public.ticket_status not null default 'resolved',
  response_deadline_days integer not null default 7,
  thank_you_text text not null default 'Obrigado pela avaliacao.',
  allow_comment boolean not null default true,
  allow_anonymous_response boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.satisfaction_questions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  survey_id uuid not null references public.satisfaction_surveys(id) on delete cascade,
  code text not null,
  label text not null,
  question_type text not null check (question_type in ('rating','boolean','text','select')),
  is_required boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (survey_id, code)
);

create table if not exists public.satisfaction_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  survey_id uuid not null references public.satisfaction_surveys(id) on delete cascade,
  ticket_id uuid not null,
  contact_id uuid,
  assigned_to uuid,
  department_id uuid,
  channel public.ticket_channel,
  token_hash text not null unique,
  sent_at timestamptz,
  expires_at timestamptz not null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (ticket_id)
);

do $$
begin
  alter table public.satisfaction_invitations
    add constraint satisfaction_invitations_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.satisfaction_responses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  invitation_id uuid not null references public.satisfaction_invitations(id) on delete cascade,
  ticket_id uuid not null,
  contact_id uuid,
  assigned_to uuid,
  department_id uuid,
  channel public.ticket_channel,
  rating integer not null check (rating between 1 and 5),
  solved boolean,
  reason text,
  comment text,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now(),
  unique (invitation_id)
);

create table if not exists public.satisfaction_answers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  response_id uuid not null references public.satisfaction_responses(id) on delete cascade,
  question_id uuid references public.satisfaction_questions(id) on delete set null,
  answer_text text,
  answer_number numeric,
  answer_boolean boolean,
  created_at timestamptz not null default now()
);

drop trigger if exists set_portal_settings_updated_at on public.portal_settings;
create trigger set_portal_settings_updated_at before update on public.portal_settings
for each row execute function app.set_updated_at();

drop trigger if exists set_portal_customers_updated_at on public.portal_customers;
create trigger set_portal_customers_updated_at before update on public.portal_customers
for each row execute function app.set_updated_at();

drop trigger if exists set_ombudsman_cases_updated_at on public.ombudsman_cases;
create trigger set_ombudsman_cases_updated_at before update on public.ombudsman_cases
for each row execute function app.set_updated_at();

create index if not exists portal_customers_tenant_email_idx on public.portal_customers(tenant_id, email);
create index if not exists public_access_attempts_tenant_surface_idx on public.public_access_attempts(tenant_id, surface, created_at desc);
create index if not exists guest_ticket_access_protocol_idx on public.guest_ticket_access(tenant_id, protocol);
create index if not exists ombudsman_cases_tenant_status_idx on public.ombudsman_cases(tenant_id, status, created_at desc);
create index if not exists ombudsman_messages_case_idx on public.ombudsman_messages(tenant_id, case_id, created_at);
create index if not exists satisfaction_responses_tenant_created_idx on public.satisfaction_responses(tenant_id, created_at desc);

alter table public.portal_settings enable row level security;
alter table public.portal_forms enable row level security;
alter table public.portal_form_fields enable row level security;
alter table public.portal_customers enable row level security;
alter table public.guest_ticket_access enable row level security;
alter table public.public_access_attempts enable row level security;
alter table public.consent_records enable row level security;
alter table public.portal_notifications enable row level security;
alter table public.ombudsman_settings enable row level security;
alter table public.ombudsman_types enable row level security;
alter table public.ombudsman_cases enable row level security;
alter table public.ombudsman_messages enable row level security;
alter table public.ombudsman_attachments enable row level security;
alter table public.ombudsman_access_logs enable row level security;
alter table public.satisfaction_surveys enable row level security;
alter table public.satisfaction_questions enable row level security;
alter table public.satisfaction_invitations enable row level security;
alter table public.satisfaction_responses enable row level security;
alter table public.satisfaction_answers enable row level security;

create policy portal_settings_select_own on public.portal_settings
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy portal_settings_manage on public.portal_settings
  using ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin());

create policy portal_forms_select_own on public.portal_forms
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy portal_forms_manage on public.portal_forms
  using ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin());

create policy portal_form_fields_select_own on public.portal_form_fields
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy portal_form_fields_manage on public.portal_form_fields
  using ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('portal.manage')) or app.is_platform_admin());

create policy portal_customers_internal_manage on public.portal_customers
  using ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin());

create policy guest_ticket_access_internal_select on public.guest_ticket_access
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin());

create policy public_access_attempts_internal_select on public.public_access_attempts
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('audit.view')) or app.is_platform_admin());

create policy consent_records_internal_select on public.consent_records
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin());

create policy portal_notifications_internal_select on public.portal_notifications
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin());

create policy ombudsman_settings_select_own on public.ombudsman_settings
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy ombudsman_settings_manage on public.ombudsman_settings
  using ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin());

create policy ombudsman_types_select_own on public.ombudsman_types
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy ombudsman_types_manage on public.ombudsman_types
  using ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin());

create policy ombudsman_cases_select_authorized on public.ombudsman_cases
  for select using (
     tenant_id = app.current_tenant_id()
     and app.has_permission('ombudsman.view')
     and (visibility <> 'confidential' or app.has_permission('ombudsman.view_confidential'))
     and (
       visibility = 'anonymous'
       or (manifestant_name is null and manifestant_email is null and manifestant_phone is null and manifestant_document is null)
       or app.has_permission('ombudsman.view_identity')
     )
   );
create policy ombudsman_cases_manage_authorized on public.ombudsman_cases
  using ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.manage')) or app.is_platform_admin());

create policy ombudsman_messages_select_authorized on public.ombudsman_messages
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1 from public.ombudsman_cases c
      where c.id = ombudsman_messages.case_id
        and c.tenant_id = ombudsman_messages.tenant_id
        and app.has_permission('ombudsman.view')
        and (not ombudsman_messages.is_internal or app.has_permission('ombudsman.respond'))
        and (c.visibility <> 'confidential' or app.has_permission('ombudsman.view_confidential'))
    )
  );
create policy ombudsman_messages_insert_authorized on public.ombudsman_messages
  for insert with check (tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.respond'));

create policy ombudsman_attachments_select_authorized on public.ombudsman_attachments
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.view'));
create policy ombudsman_attachments_insert_authorized on public.ombudsman_attachments
  for insert with check (tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.respond'));

create policy ombudsman_access_logs_select_authorized on public.ombudsman_access_logs
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('audit.view'));
create policy ombudsman_access_logs_insert_authorized on public.ombudsman_access_logs
  for insert with check (tenant_id = app.current_tenant_id() and app.has_permission('ombudsman.view'));

create policy satisfaction_surveys_select_own on public.satisfaction_surveys
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy satisfaction_surveys_manage on public.satisfaction_surveys
  using ((tenant_id = app.current_tenant_id() and app.has_permission('satisfaction.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('satisfaction.manage')) or app.is_platform_admin());

create policy satisfaction_questions_select_own on public.satisfaction_questions
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy satisfaction_questions_manage on public.satisfaction_questions
  using ((tenant_id = app.current_tenant_id() and app.has_permission('satisfaction.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('satisfaction.manage')) or app.is_platform_admin());

create policy satisfaction_invitations_select_own on public.satisfaction_invitations
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('tickets.view')) or app.is_platform_admin());

create policy satisfaction_responses_select_own on public.satisfaction_responses
  for select using ((tenant_id = app.current_tenant_id() and (app.has_permission('reports.view') or app.has_permission('satisfaction.manage'))) or app.is_platform_admin());

create policy satisfaction_answers_select_own on public.satisfaction_answers
  for select using ((tenant_id = app.current_tenant_id() and (app.has_permission('reports.view') or app.has_permission('satisfaction.manage'))) or app.is_platform_admin());
