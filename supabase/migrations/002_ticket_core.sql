do $$
begin
  create type public.ticket_status as enum (
    'new',
    'open',
    'pending',
    'resolved',
    'closed'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_priority as enum ('low', 'normal', 'high', 'urgent');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_channel as enum ('manual', 'email', 'portal', 'whatsapp');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_message_direction as enum ('inbound', 'outbound', 'internal');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_timeline_kind as enum (
    'created',
    'message',
    'status_changed',
    'priority_changed',
    'assigned',
    'department_changed',
    'attachment_added'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  document text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists contacts_tenant_email_unique
  on public.contacts(tenant_id, lower(email))
  where email is not null and deleted_at is null;

do $$
begin
  alter table public.contacts
    add constraint contacts_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  protocol text not null,
  subject text not null,
  description text,
  status public.ticket_status not null default 'new',
  priority public.ticket_priority not null default 'normal',
  channel public.ticket_channel not null default 'manual',
  contact_id uuid,
  department_id uuid,
  assigned_to uuid,
  created_by uuid,
  last_message_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, protocol)
);

do $$
begin
  alter table public.tickets
    add constraint tickets_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tickets
    add constraint tickets_contact_tenant_fkey
    foreign key (contact_id, tenant_id) references public.contacts(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tickets
    add constraint tickets_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tickets
    add constraint tickets_assigned_to_tenant_fkey
    foreign key (assigned_to, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tickets
    add constraint tickets_created_by_tenant_fkey
    foreign key (created_by, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  contact_id uuid,
  sender_profile_id uuid,
  direction public.ticket_message_direction not null,
  body text not null,
  is_private boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
begin
  alter table public.ticket_messages
    add constraint ticket_messages_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_messages
    add constraint ticket_messages_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_messages
    add constraint ticket_messages_contact_tenant_fkey
    foreign key (contact_id, tenant_id) references public.contacts(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_messages
    add constraint ticket_messages_sender_tenant_fkey
    foreign key (sender_profile_id, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.ticket_timeline (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  actor_profile_id uuid,
  kind public.ticket_timeline_kind not null,
  body text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

do $$
begin
  alter table public.ticket_timeline
    add constraint ticket_timeline_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_timeline
    add constraint ticket_timeline_actor_tenant_fkey
    foreign key (actor_profile_id, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  message_id uuid,
  uploaded_by uuid,
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

do $$
begin
  alter table public.ticket_attachments
    add constraint ticket_attachments_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_attachments
    add constraint ticket_attachments_message_tenant_fkey
    foreign key (message_id, tenant_id) references public.ticket_messages(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_attachments
    add constraint ticket_attachments_uploaded_by_tenant_fkey
    foreign key (uploaded_by, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

drop trigger if exists set_contacts_updated_at on public.contacts;
create trigger set_contacts_updated_at before update on public.contacts
for each row execute function app.set_updated_at();

drop trigger if exists set_tickets_updated_at on public.tickets;
create trigger set_tickets_updated_at before update on public.tickets
for each row execute function app.set_updated_at();

create index if not exists contacts_tenant_name_idx on public.contacts(tenant_id, full_name);
create index if not exists tickets_tenant_status_idx on public.tickets(tenant_id, status, updated_at desc);
create index if not exists tickets_tenant_department_idx on public.tickets(tenant_id, department_id, status);
create index if not exists tickets_tenant_assigned_idx on public.tickets(tenant_id, assigned_to, status);
create index if not exists tickets_tenant_search_idx on public.tickets
  using gin (to_tsvector('portuguese', coalesce(protocol, '') || ' ' || coalesce(subject, '') || ' ' || coalesce(description, '')));
create index if not exists ticket_messages_ticket_created_idx on public.ticket_messages(tenant_id, ticket_id, created_at);
create index if not exists ticket_timeline_ticket_created_idx on public.ticket_timeline(tenant_id, ticket_id, created_at);
create index if not exists ticket_attachments_ticket_idx on public.ticket_attachments(tenant_id, ticket_id);

alter table public.contacts enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.ticket_timeline enable row level security;
alter table public.ticket_attachments enable row level security;

create policy contacts_select_ticket_users on public.contacts
  for select using (
    tenant_id = app.current_tenant_id()
    and (app.has_permission('tickets.view') or app.has_permission('tickets.create'))
  );

create policy contacts_insert_ticket_creators on public.contacts
  for insert with check (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.create')
  );

create policy contacts_update_ticket_creators on public.contacts
  for update using (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.create')
  )
  with check (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.create')
  );

create policy tickets_select_authorized on public.tickets
  for select using (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.view', department_id)
  );

create policy tickets_insert_authorized on public.tickets
  for insert with check (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.create', department_id)
  );

create policy tickets_update_authorized on public.tickets
  for update using (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.reply', department_id)
  )
  with check (
    tenant_id = app.current_tenant_id()
    and app.has_permission('tickets.reply', department_id)
  );

create policy ticket_messages_select_authorized on public.ticket_messages
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_messages.ticket_id
        and t.tenant_id = ticket_messages.tenant_id
        and app.has_permission('tickets.view', t.department_id)
    )
  );

create policy ticket_messages_insert_authorized on public.ticket_messages
  for insert with check (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_messages.ticket_id
        and t.tenant_id = ticket_messages.tenant_id
        and (
          app.has_permission('tickets.reply', t.department_id)
          or app.has_permission('tickets.create', t.department_id)
        )
    )
  );

create policy ticket_timeline_select_authorized on public.ticket_timeline
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_timeline.ticket_id
        and t.tenant_id = ticket_timeline.tenant_id
        and app.has_permission('tickets.view', t.department_id)
    )
  );

create policy ticket_timeline_insert_authorized on public.ticket_timeline
  for insert with check (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_timeline.ticket_id
        and t.tenant_id = ticket_timeline.tenant_id
        and (
          app.has_permission('tickets.reply', t.department_id)
          or app.has_permission('tickets.create', t.department_id)
        )
    )
  );

create policy ticket_attachments_select_authorized on public.ticket_attachments
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_attachments.ticket_id
        and t.tenant_id = ticket_attachments.tenant_id
        and app.has_permission('tickets.view', t.department_id)
    )
  );

create policy ticket_attachments_insert_authorized on public.ticket_attachments
  for insert with check (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_attachments.ticket_id
        and t.tenant_id = ticket_attachments.tenant_id
        and app.has_permission('tickets.reply', t.department_id)
    )
  );
