do $$
begin
  create type public.internal_conversation_type as enum (
    'direct',
    'private_group',
    'department_channel',
    'public_channel',
    'private_channel',
    'temporary_channel',
    'ticket',
    'project'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_conversation_status as enum ('active', 'archived', 'closed');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_conversation_visibility as enum ('public', 'private', 'department', 'restricted');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_member_role as enum ('owner', 'admin', 'member', 'readonly');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_member_status as enum ('active', 'removed', 'left', 'blocked');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_message_type as enum (
    'text',
    'attachment',
    'image',
    'document',
    'audio',
    'video',
    'system',
    'ticket_share',
    'announcement',
    'automatic'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_message_delivery_status as enum (
    'sending',
    'sent',
    'delivered',
    'read',
    'failed',
    'retrying',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_presence_status as enum ('online', 'away', 'busy', 'do_not_disturb', 'offline');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_notification_status as enum ('unread', 'read', 'deleted');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.internal_notification_priority as enum ('low', 'normal', 'high', 'critical');
exception when duplicate_object then null;
end $$;

create table if not exists public.internal_conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  type public.internal_conversation_type not null,
  name text,
  description text,
  icon_path text,
  created_by uuid not null,
  department_id uuid,
  visibility public.internal_conversation_visibility not null default 'private',
  status public.internal_conversation_status not null default 'active',
  is_official boolean not null default false,
  is_readonly boolean not null default false,
  direct_key text,
  linked_entity_type text,
  linked_entity_id uuid,
  retention_policy jsonb not null default '{"delete_after_days":null,"official_retention":true}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  last_message_id uuid,
  last_message_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint internal_conversations_name_or_direct check (
    type = 'direct' or coalesce(nullif(trim(name), ''), '') <> ''
  )
);

do $$
begin
  alter table public.internal_conversations
    add constraint internal_conversations_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_conversations
    add constraint internal_conversations_created_by_tenant_fkey
    foreign key (created_by, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_conversations
    add constraint internal_conversations_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create unique index if not exists internal_conversations_direct_unique
  on public.internal_conversations(tenant_id, direct_key)
  where type = 'direct' and deleted_at is null;

create table if not exists public.internal_conversation_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  profile_id uuid not null,
  role public.internal_member_role not null default 'member',
  status public.internal_member_status not null default 'active',
  is_muted boolean not null default false,
  archived_at timestamptz,
  last_read_message_id uuid,
  last_read_at timestamptz,
  last_delivered_at timestamptz,
  invited_by uuid,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, conversation_id, profile_id)
);

do $$
begin
  alter table public.internal_conversation_members
    add constraint internal_conversation_members_conversation_tenant_fkey
    foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_conversation_members
    add constraint internal_conversation_members_profile_tenant_fkey
    foreign key (profile_id, tenant_id) references public.profiles(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_conversation_members
    add constraint internal_conversation_members_invited_by_tenant_fkey
    foreign key (invited_by, tenant_id) references public.profiles(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

create table if not exists public.internal_conversation_roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  profile_id uuid not null,
  role public.internal_member_role not null,
  granted_by uuid,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

do $$
begin
  alter table public.internal_conversation_roles
    add constraint internal_conversation_roles_conversation_tenant_fkey
    foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.internal_threads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  root_message_id uuid,
  reply_count integer not null default 0,
  participants jsonb not null default '[]'::jsonb,
  last_reply_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  alter table public.internal_threads
    add constraint internal_threads_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

create table if not exists public.internal_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  author_profile_id uuid,
  content text not null default '',
  message_type public.internal_message_type not null default 'text',
  delivery_status public.internal_message_delivery_status not null default 'sent',
  reply_to_message_id uuid,
  thread_id uuid,
  origin text not null default 'web',
  idempotency_key text,
  is_automatic boolean not null default false,
  is_pinned boolean not null default false,
  is_edited boolean not null default false,
  is_forwarded boolean not null default false,
  sensitive_level text not null default 'internal',
  metadata jsonb not null default '{}'::jsonb,
  search_vector tsvector generated always as (
    to_tsvector('portuguese', coalesce(content, ''))
  ) stored,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid,
  constraint internal_messages_content_size check (char_length(content) <= 8000)
);

do $$
begin
  alter table public.internal_messages
    add constraint internal_messages_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_messages
    add constraint internal_messages_conversation_tenant_fkey
    foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_messages
    add constraint internal_messages_author_tenant_fkey
    foreign key (author_profile_id, tenant_id) references public.profiles(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_messages
    add constraint internal_messages_reply_tenant_fkey
    foreign key (reply_to_message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_messages
    add constraint internal_messages_thread_tenant_fkey
    foreign key (thread_id, tenant_id) references public.internal_threads(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

create unique index if not exists internal_messages_idempotency_unique
  on public.internal_messages(tenant_id, conversation_id, author_profile_id, idempotency_key)
  where idempotency_key is not null;

do $$
begin
  alter table public.internal_threads
    add constraint internal_threads_root_tenant_fkey
    foreign key (root_message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.internal_conversations
    add constraint internal_conversations_last_message_tenant_fkey
    foreign key (last_message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete set null;
exception when duplicate_object then null;
end $$;

create table if not exists public.internal_message_edits (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  message_id uuid not null,
  editor_profile_id uuid not null,
  previous_content text not null,
  new_content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_message_reactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  message_id uuid not null,
  profile_id uuid not null,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique (tenant_id, message_id, profile_id, emoji)
);

create table if not exists public.internal_message_mentions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  message_id uuid not null,
  conversation_id uuid not null,
  mentioned_profile_id uuid,
  mentioned_department_id uuid,
  mention_type text not null check (mention_type in ('user', 'all', 'department', 'managers')),
  created_at timestamptz not null default now(),
  constraint internal_message_mentions_target check (
    (mention_type = 'user' and mentioned_profile_id is not null)
    or (mention_type = 'department' and mentioned_department_id is not null)
    or mention_type in ('all', 'managers')
  )
);

create table if not exists public.internal_message_attachments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  message_id uuid,
  uploaded_by uuid not null,
  file_name text not null,
  sanitized_file_name text not null,
  storage_bucket text not null default 'internal-chat',
  storage_path text not null,
  mime_type text not null,
  extension text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  checksum_sha256 text,
  scan_status text not null default 'pending',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint internal_message_attachments_path_safe check (
    storage_path not like '%..%' and storage_path not like '/%' and storage_path not like '%\\%'
  )
);

create table if not exists public.internal_message_reads (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  profile_id uuid not null,
  last_read_message_id uuid,
  last_read_at timestamptz not null default now(),
  unread_count integer not null default 0,
  primary key (tenant_id, conversation_id, profile_id)
);

create table if not exists public.internal_pinned_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  message_id uuid not null,
  pinned_by uuid not null,
  created_at timestamptz not null default now(),
  unpinned_at timestamptz,
  unique (tenant_id, conversation_id, message_id)
);

create table if not exists public.internal_forwarded_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  source_message_id uuid not null,
  target_message_id uuid not null,
  source_conversation_id uuid not null,
  target_conversation_id uuid not null,
  forwarded_by uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_ticket_shares (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  message_id uuid not null,
  ticket_id uuid not null,
  shared_by uuid not null,
  access_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_ticket_conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  conversation_id uuid not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (tenant_id, ticket_id)
);

create table if not exists public.internal_channel_settings (
  conversation_id uuid primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  department_id uuid,
  auto_join_department boolean not null default false,
  optional_join boolean not null default true,
  managers_only boolean not null default false,
  readonly boolean not null default false,
  announcement_only boolean not null default false,
  require_join_approval boolean not null default false,
  max_pinned_messages integer not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.internal_presence (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  profile_id uuid not null,
  status public.internal_presence_status not null default 'offline',
  manual_status public.internal_presence_status,
  last_seen_at timestamptz not null default now(),
  active_conversation_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, profile_id)
);

create table if not exists public.internal_typing_events (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  profile_id uuid not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (tenant_id, conversation_id, profile_id)
);

create table if not exists public.internal_message_reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  message_id uuid not null,
  reported_by uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.internal_moderation_actions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  report_id uuid,
  message_id uuid,
  conversation_id uuid,
  moderator_profile_id uuid not null,
  action text not null,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  profile_id uuid not null,
  type text not null,
  title text not null,
  body text,
  link text,
  related_entity_type text,
  related_entity_id uuid,
  status public.internal_notification_status not null default 'unread',
  priority public.internal_notification_priority not null default 'normal',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deleted_at timestamptz
);

create table if not exists public.notification_preferences (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  profile_id uuid not null,
  direct_messages boolean not null default true,
  mentions boolean not null default true,
  threads boolean not null default true,
  reactions boolean not null default true,
  channels boolean not null default true,
  tickets boolean not null default true,
  announcements boolean not null default true,
  sound_enabled boolean not null default true,
  desktop_enabled boolean not null default false,
  email_future boolean not null default false,
  push_future boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  do_not_disturb boolean not null default false,
  digest_frequency text not null default 'daily',
  updated_at timestamptz not null default now(),
  primary key (tenant_id, profile_id)
);

-- Tenant-aware foreign keys for child chat tables.
do $$
declare
  stmt text;
begin
  foreach stmt in array array[
    'alter table public.internal_message_edits add constraint internal_message_edits_message_tenant_fkey foreign key (message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete cascade',
    'alter table public.internal_message_reactions add constraint internal_message_reactions_message_tenant_fkey foreign key (message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete cascade',
    'alter table public.internal_message_mentions add constraint internal_message_mentions_message_tenant_fkey foreign key (message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete cascade',
    'alter table public.internal_message_mentions add constraint internal_message_mentions_conversation_tenant_fkey foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade',
    'alter table public.internal_message_attachments add constraint internal_message_attachments_conversation_tenant_fkey foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade',
    'alter table public.internal_message_attachments add constraint internal_message_attachments_message_tenant_fkey foreign key (message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete set null',
    'alter table public.internal_message_reads add constraint internal_message_reads_conversation_tenant_fkey foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade',
    'alter table public.internal_pinned_messages add constraint internal_pinned_messages_message_tenant_fkey foreign key (message_id, tenant_id) references public.internal_messages(id, tenant_id) on delete cascade',
    'alter table public.internal_ticket_shares add constraint internal_ticket_shares_ticket_tenant_fkey foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade',
    'alter table public.internal_ticket_conversations add constraint internal_ticket_conversations_ticket_tenant_fkey foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade',
    'alter table public.internal_channel_settings add constraint internal_channel_settings_conversation_tenant_fkey foreign key (conversation_id, tenant_id) references public.internal_conversations(id, tenant_id) on delete cascade'
  ]
  loop
    begin
      execute stmt;
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

create or replace function app.is_internal_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.internal_conversation_members m
    join public.internal_conversations c on c.id = m.conversation_id and c.tenant_id = m.tenant_id
    where m.conversation_id = target_conversation_id
      and m.tenant_id = app.current_tenant_id()
      and m.profile_id = auth.uid()
      and m.status = 'active'
      and c.status = 'active'
      and c.deleted_at is null
  )
$$;

create or replace function app.can_view_internal_conversation(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.internal_conversations c
    where c.id = target_conversation_id
      and c.tenant_id = app.current_tenant_id()
      and c.deleted_at is null
      and (
        app.is_internal_conversation_member(c.id)
        or (
          c.visibility = 'public'
          and c.status = 'active'
          and app.has_permission('chat.access')
        )
        or (
          c.type = 'department_channel'
          and exists (
            select 1
            from public.department_members dm
            where dm.tenant_id = c.tenant_id
              and dm.department_id = c.department_id
              and dm.user_id = auth.uid()
          )
        )
      )
  )
$$;

create or replace function app.can_send_internal_message(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.internal_conversation_members m
    join public.internal_conversations c on c.id = m.conversation_id and c.tenant_id = m.tenant_id
    where m.conversation_id = target_conversation_id
      and m.tenant_id = app.current_tenant_id()
      and m.profile_id = auth.uid()
      and m.status = 'active'
      and m.role <> 'readonly'
      and c.status = 'active'
      and c.is_readonly = false
      and c.deleted_at is null
      and app.has_permission('chat.send')
  )
$$;

create or replace function app.update_internal_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.internal_conversations
  set last_message_id = new.id,
      last_message_at = new.created_at,
      updated_at = now()
  where id = new.conversation_id
    and tenant_id = new.tenant_id;

  if new.thread_id is not null then
    update public.internal_threads
    set reply_count = reply_count + 1,
        last_reply_at = new.created_at,
        updated_at = now()
    where id = new.thread_id
      and tenant_id = new.tenant_id;
  end if;

  return new;
end;
$$;

drop trigger if exists update_internal_conversation_last_message on public.internal_messages;
create trigger update_internal_conversation_last_message
after insert on public.internal_messages
for each row execute function app.update_internal_conversation_last_message();

create or replace function app.add_department_channel_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.internal_conversation_members (tenant_id, conversation_id, profile_id, role)
  select c.tenant_id, c.id, new.user_id, case when new.is_manager then 'admin'::public.internal_member_role else 'member'::public.internal_member_role end
  from public.internal_conversations c
  join public.internal_channel_settings s on s.conversation_id = c.id and s.tenant_id = c.tenant_id
  where c.tenant_id = new.tenant_id
    and c.department_id = new.department_id
    and c.type = 'department_channel'
    and c.status = 'active'
    and s.auto_join_department = true
  on conflict (tenant_id, conversation_id, profile_id)
  do update set status = 'active', removed_at = null;
  return new;
end;
$$;

drop trigger if exists add_department_channel_member on public.department_members;
create trigger add_department_channel_member
after insert or update on public.department_members
for each row execute function app.add_department_channel_member();

create or replace function app.remove_department_channel_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.internal_conversation_members m
  set status = 'removed',
      removed_at = now()
  from public.internal_conversations c
  join public.internal_channel_settings s on s.conversation_id = c.id and s.tenant_id = c.tenant_id
  where m.tenant_id = old.tenant_id
    and m.profile_id = old.user_id
    and m.conversation_id = c.id
    and c.department_id = old.department_id
    and c.type = 'department_channel'
    and s.auto_join_department = true;
  return old;
end;
$$;

drop trigger if exists remove_department_channel_member on public.department_members;
create trigger remove_department_channel_member
after delete on public.department_members
for each row execute function app.remove_department_channel_member();

drop trigger if exists set_internal_conversations_updated_at on public.internal_conversations;
create trigger set_internal_conversations_updated_at before update on public.internal_conversations
for each row execute function app.set_updated_at();

drop trigger if exists set_internal_threads_updated_at on public.internal_threads;
create trigger set_internal_threads_updated_at before update on public.internal_threads
for each row execute function app.set_updated_at();

drop trigger if exists set_internal_channel_settings_updated_at on public.internal_channel_settings;
create trigger set_internal_channel_settings_updated_at before update on public.internal_channel_settings
for each row execute function app.set_updated_at();

create index if not exists internal_conversations_tenant_recent_idx on public.internal_conversations(tenant_id, status, last_message_at desc nulls last);
create index if not exists internal_conversations_department_idx on public.internal_conversations(tenant_id, department_id, type);
create index if not exists internal_members_profile_idx on public.internal_conversation_members(tenant_id, profile_id, status);
create index if not exists internal_members_conversation_idx on public.internal_conversation_members(tenant_id, conversation_id, status);
create index if not exists internal_messages_conversation_created_idx on public.internal_messages(tenant_id, conversation_id, created_at desc);
create index if not exists internal_messages_search_idx on public.internal_messages using gin (search_vector);
create index if not exists internal_mentions_profile_idx on public.internal_message_mentions(tenant_id, mentioned_profile_id, created_at desc);
create index if not exists internal_attachments_conversation_idx on public.internal_message_attachments(tenant_id, conversation_id, created_at desc);
create index if not exists internal_notifications_profile_idx on public.internal_notifications(tenant_id, profile_id, status, created_at desc);
create index if not exists internal_presence_status_idx on public.internal_presence(tenant_id, status, last_seen_at desc);

alter table public.internal_conversations enable row level security;
alter table public.internal_conversation_members enable row level security;
alter table public.internal_conversation_roles enable row level security;
alter table public.internal_messages enable row level security;
alter table public.internal_message_edits enable row level security;
alter table public.internal_message_reactions enable row level security;
alter table public.internal_message_mentions enable row level security;
alter table public.internal_message_attachments enable row level security;
alter table public.internal_message_reads enable row level security;
alter table public.internal_threads enable row level security;
alter table public.internal_pinned_messages enable row level security;
alter table public.internal_forwarded_messages enable row level security;
alter table public.internal_ticket_shares enable row level security;
alter table public.internal_ticket_conversations enable row level security;
alter table public.internal_channel_settings enable row level security;
alter table public.internal_presence enable row level security;
alter table public.internal_typing_events enable row level security;
alter table public.internal_message_reports enable row level security;
alter table public.internal_moderation_actions enable row level security;
alter table public.internal_notifications enable row level security;
alter table public.notification_preferences enable row level security;

create policy internal_conversations_select_accessible on public.internal_conversations
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(id)
  );

create policy internal_conversations_insert_authorized on public.internal_conversations
  for insert with check (
    tenant_id = app.current_tenant_id()
    and created_by = auth.uid()
    and (
      (type = 'direct' and app.has_permission('chat.create_direct'))
      or (type = 'private_group' and app.has_permission('chat.create_group'))
      or (type in ('department_channel', 'public_channel', 'private_channel', 'temporary_channel') and app.has_permission('chat.create_channel'))
      or (type = 'ticket' and app.has_permission('chat.share_ticket'))
      or app.has_permission('chat.manage_channel')
    )
  );

create policy internal_conversations_update_managers on public.internal_conversations
  for update using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('chat.manage_channel')
      or exists (
        select 1 from public.internal_conversation_members m
        where m.tenant_id = internal_conversations.tenant_id
          and m.conversation_id = internal_conversations.id
          and m.profile_id = auth.uid()
          and m.role in ('owner', 'admin')
          and m.status = 'active'
      )
    )
  )
  with check (tenant_id = app.current_tenant_id());

create policy internal_members_select_accessible on public.internal_conversation_members
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_members_insert_authorized on public.internal_conversation_members
  for insert with check (
    tenant_id = app.current_tenant_id()
    and (
      profile_id = auth.uid()
      or app.has_permission('chat.invite')
      or app.has_permission('chat.manage_channel')
    )
  );

create policy internal_members_update_authorized on public.internal_conversation_members
  for update using (
    tenant_id = app.current_tenant_id()
    and (
      profile_id = auth.uid()
      or app.has_permission('chat.remove_member')
      or app.has_permission('chat.manage_channel')
    )
  )
  with check (tenant_id = app.current_tenant_id());

create policy internal_messages_select_members on public.internal_messages
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
    and (
      sensitive_level <> 'ombudsman_confidential'
      or app.has_permission('ombudsman.view_confidential')
    )
  );

create policy internal_messages_insert_members on public.internal_messages
  for insert with check (
    tenant_id = app.current_tenant_id()
    and author_profile_id = auth.uid()
    and app.can_send_internal_message(conversation_id)
  );

create policy internal_messages_update_own_or_moderator on public.internal_messages
  for update using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
    and (
      (author_profile_id = auth.uid() and app.has_permission('chat.edit_own'))
      or app.has_permission('chat.delete_any')
      or app.has_permission('chat.moderate')
    )
  )
  with check (tenant_id = app.current_tenant_id());

create policy internal_message_child_select_members on public.internal_message_edits
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1 from public.internal_messages m
      where m.id = message_id and m.tenant_id = internal_message_edits.tenant_id
        and app.can_view_internal_conversation(m.conversation_id)
    )
  );

create policy internal_message_reactions_select_members on public.internal_message_reactions
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1 from public.internal_messages m
      where m.id = message_id and m.tenant_id = internal_message_reactions.tenant_id
        and app.can_view_internal_conversation(m.conversation_id)
    )
  );

create policy internal_message_reactions_manage_self on public.internal_message_reactions
  using (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and exists (
      select 1 from public.internal_messages m
      where m.id = message_id and m.tenant_id = internal_message_reactions.tenant_id
        and app.can_view_internal_conversation(m.conversation_id)
    )
  )
  with check (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and exists (
      select 1 from public.internal_messages m
      where m.id = message_id and m.tenant_id = internal_message_reactions.tenant_id
        and app.can_view_internal_conversation(m.conversation_id)
    )
  );

create policy internal_mentions_select_members on public.internal_message_mentions
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_attachments_select_members on public.internal_message_attachments
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_attachments_insert_members on public.internal_message_attachments
  for insert with check (
    tenant_id = app.current_tenant_id()
    and uploaded_by = auth.uid()
    and app.can_send_internal_message(conversation_id)
  );

create policy internal_reads_manage_self on public.internal_message_reads
  using (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and app.can_view_internal_conversation(conversation_id)
  )
  with check (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_threads_select_members on public.internal_threads
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_pins_select_members on public.internal_pinned_messages
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_pins_manage_authorized on public.internal_pinned_messages
  using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
    and app.has_permission('chat.pin')
  )
  with check (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
    and pinned_by = auth.uid()
    and app.has_permission('chat.pin')
  );

create policy internal_ticket_links_select_members on public.internal_ticket_shares
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.tenant_id = internal_ticket_shares.tenant_id
        and app.has_permission('tickets.view', t.department_id)
    )
  );

create policy internal_ticket_links_insert_authorized on public.internal_ticket_shares
  for insert with check (
    tenant_id = app.current_tenant_id()
    and shared_by = auth.uid()
    and app.can_send_internal_message(conversation_id)
    and app.has_permission('chat.share_ticket')
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.tenant_id = internal_ticket_shares.tenant_id
        and app.has_permission('tickets.view', t.department_id)
    )
  );

create policy internal_ticket_conversations_select_authorized on public.internal_ticket_conversations
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_channel_settings_select_accessible on public.internal_channel_settings
  for select using (
    tenant_id = app.current_tenant_id()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_presence_select_authorized on public.internal_presence
  for select using (
    tenant_id = app.current_tenant_id()
    and (profile_id = auth.uid() or app.has_permission('chat.view_presence'))
  );

create policy internal_presence_manage_self on public.internal_presence
  using (tenant_id = app.current_tenant_id() and profile_id = auth.uid())
  with check (tenant_id = app.current_tenant_id() and profile_id = auth.uid());

create policy internal_typing_manage_member on public.internal_typing_events
  using (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and app.can_view_internal_conversation(conversation_id)
  )
  with check (
    tenant_id = app.current_tenant_id()
    and profile_id = auth.uid()
    and app.can_view_internal_conversation(conversation_id)
  );

create policy internal_reports_select_moderators on public.internal_message_reports
  for select using (
    tenant_id = app.current_tenant_id()
    and app.has_permission('chat.view_reports')
  );

create policy internal_reports_insert_members on public.internal_message_reports
  for insert with check (
    tenant_id = app.current_tenant_id()
    and reported_by = auth.uid()
    and exists (
      select 1 from public.internal_messages m
      where m.id = message_id and m.tenant_id = internal_message_reports.tenant_id
        and app.can_view_internal_conversation(m.conversation_id)
    )
  );

create policy internal_moderation_select_authorized on public.internal_moderation_actions
  for select using (
    tenant_id = app.current_tenant_id()
    and (app.has_permission('chat.moderate') or app.has_permission('chat.audit'))
  );

create policy internal_moderation_insert_authorized on public.internal_moderation_actions
  for insert with check (
    tenant_id = app.current_tenant_id()
    and moderator_profile_id = auth.uid()
    and app.has_permission('chat.moderate')
  );

create policy internal_notifications_manage_self on public.internal_notifications
  using (tenant_id = app.current_tenant_id() and profile_id = auth.uid())
  with check (tenant_id = app.current_tenant_id() and profile_id = auth.uid());

create policy notification_preferences_manage_self on public.notification_preferences
  using (tenant_id = app.current_tenant_id() and profile_id = auth.uid())
  with check (tenant_id = app.current_tenant_id() and profile_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'internal-chat',
  'internal-chat',
  false,
  52428800,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
    'text/plain',
    'audio/mpeg',
    'audio/webm',
    'video/mp4'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
