import Link from "next/link";
import { AtSign, Bell, Hash, Lock, MessageCircle, Paperclip, Pin, Search, ShieldCheck, Users } from "lucide-react";
import { ChatRealtimeStatus } from "@/components/chat/chat-realtime-status";
import {
  AttachmentUploadForm,
  ConversationActions,
  MessageComposer,
  MessageQuickActions,
  NewConversationForm,
  NotificationPreferencesForm,
  TicketChatForms
} from "@/components/chat/chat-forms";
import { Panel } from "@/components/ui/panel";
import { requireAppSession } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoDepartments, demoProfiles, demoTickets } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type ConversationRow = {
  id: string;
  type: string;
  name: string | null;
  description: string | null;
  visibility: string;
  is_official: boolean;
  is_readonly: boolean;
  last_message_at: string | null;
  department_id: string | null;
  departments?: { name: string | null } | { name: string | null }[] | null;
  internal_messages?: { content: string | null; created_at: string; author_profile_id: string | null }[] | null;
  internal_conversation_members?: { profile_id: string; role: string; profiles?: { full_name: string | null; email: string | null } | null }[] | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  author_profile_id: string | null;
  content: string;
  message_type: string;
  delivery_status: string;
  is_pinned: boolean;
  is_edited: boolean;
  is_forwarded: boolean;
  reply_to_message_id: string | null;
  created_at: string;
  deleted_at: string | null;
  author?: { full_name: string | null; email: string | null } | { full_name: string | null; email: string | null }[] | null;
  internal_message_reactions?: { emoji: string; profile_id: string }[] | null;
};

type TicketShareRow = {
  id: string;
  ticket_id: string;
  message_id: string;
  tickets?: {
    protocol: string;
    subject: string;
    status: string;
    priority: string;
    department_id: string | null;
    departments?: { name: string | null } | { name: string | null }[] | null;
    assignee?: { full_name: string | null; email: string | null } | { full_name: string | null; email: string | null }[] | null;
  } | null;
};

type AttachmentRow = {
  id: string;
  file_name: string;
  sanitized_file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
};

type NotificationPreferencesRow = {
  direct_messages: boolean;
  mentions: boolean;
  threads: boolean;
  reactions: boolean;
  channels: boolean;
  tickets: boolean;
  announcements: boolean;
  sound_enabled: boolean;
  desktop_enabled: boolean;
  do_not_disturb: boolean;
  digest_frequency: string;
};

function getParam(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function relationOne<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function conversationTitle(conversation: ConversationRow, currentUserId: string) {
  if (conversation.name) return conversation.name;
  if (conversation.type === "direct") {
    const otherMember = (conversation.internal_conversation_members ?? []).find((member) => member.profile_id !== currentUserId);
    const profile = relationOne(otherMember?.profiles);
    return profile?.full_name ?? profile?.email ?? "Conversa individual";
  }
  return "Conversa interna";
}

function conversationIcon(type: string) {
  if (type === "direct") return MessageCircle;
  if (type === "department_channel" || type === "public_channel") return Hash;
  if (type === "private_group") return Users;
  return Lock;
}

const demoConversations: ConversationRow[] = [
  {
    id: "demo-chat-1",
    type: "department_channel",
    name: "Atendimento",
    description: "Canal automatico do departamento de atendimento.",
    visibility: "department",
    is_official: true,
    is_readonly: false,
    last_message_at: "2026-06-10T12:00:00.000Z",
    department_id: demoDepartments[0].id,
    departments: { name: "Atendimento" },
    internal_messages: [{ content: "Ticket ATD-20260609-001 em acompanhamento.", created_at: "2026-06-10T12:00:00.000Z", author_profile_id: "demo-user" }],
    internal_conversation_members: [{ profile_id: "demo-user", role: "owner", profiles: { full_name: "Admin Demo", email: "admin@demo.local" } }]
  },
  {
    id: "demo-chat-2",
    type: "private_group",
    name: "Escalonamentos",
    description: "Grupo privado para decisoes sensiveis.",
    visibility: "private",
    is_official: false,
    is_readonly: false,
    last_message_at: "2026-06-10T11:30:00.000Z",
    department_id: null,
    internal_messages: [{ content: "@gestores revisar prioridade do caso de ouvidoria.", created_at: "2026-06-10T11:30:00.000Z", author_profile_id: "demo-user" }],
    internal_conversation_members: [{ profile_id: "demo-user", role: "owner", profiles: { full_name: "Admin Demo", email: "admin@demo.local" } }]
  }
];

const demoMessages: MessageRow[] = [
  {
    id: "demo-message-1",
    conversation_id: "demo-chat-1",
    author_profile_id: "demo-user",
    content: "Bom dia. Vamos acompanhar os tickets com SLA em risco.",
    message_type: "text",
    delivery_status: "read",
    is_pinned: true,
    is_edited: false,
    is_forwarded: false,
    reply_to_message_id: null,
    created_at: "2026-06-10T11:58:00.000Z",
    deleted_at: null,
    author: { full_name: "Admin Demo", email: "admin@demo.local" },
    internal_message_reactions: [{ emoji: "like", profile_id: "demo-user" }]
  },
  {
    id: "demo-message-2",
    conversation_id: "demo-chat-1",
    author_profile_id: "demo-user",
    content: "Ticket ATD-20260609-001 compartilhado.",
    message_type: "ticket_share",
    delivery_status: "sent",
    is_pinned: false,
    is_edited: false,
    is_forwarded: false,
    reply_to_message_id: "demo-message-1",
    created_at: "2026-06-10T12:00:00.000Z",
    deleted_at: null,
    author: { full_name: "Admin Demo", email: "admin@demo.local" },
    internal_message_reactions: []
  }
];

export default async function ChatPage({ searchParams }: PageProps) {
  const session = await requireAppSession();
  const params = (await searchParams) ?? {};
  const selectedConversationId = getParam(params, "conversation") ?? null;
  const search = getParam(params, "q") ?? "";

  let conversations = demoConversations;
  let messages = demoMessages;
  let profiles = demoProfiles.map((profile) => ({ id: profile.id, label: profile.full_name ?? profile.email }));
  let departments = demoDepartments.map((department) => ({ id: department.id, label: department.name }));
  let tickets = demoTickets.map((ticket) => ({ id: ticket.id, label: `${ticket.protocol} - ${ticket.subject}` }));
  let ticketShares: TicketShareRow[] = [];
  let attachments: AttachmentRow[] = [
    {
      id: "demo-attachment-1",
      file_name: "roteiro-atendimento.pdf",
      sanitized_file_name: "roteiro-atendimento.pdf",
      mime_type: "application/pdf",
      size_bytes: 240000,
      storage_path: "demo-tenant/demo-chat-1/demo-attachment-1/roteiro-atendimento.pdf",
      created_at: "2026-06-10T12:05:00.000Z"
    }
  ];
  let notificationPreferences: NotificationPreferencesRow | null = null;
  let notificationsCount = 2;

  if (!(await hasDemoSession())) {
    conversations = [];
    messages = [];
    attachments = [];
    notificationsCount = 0;

    const supabase = await createClient();
    const { data: conversationRows, error: conversationError } = await supabase
      .from("internal_conversations")
      .select(
        "id, type, name, description, visibility, is_official, is_readonly, last_message_at, department_id, departments(name), internal_conversation_members(profile_id, role, profiles!internal_conversation_members_profile_tenant_fkey(full_name, email)), internal_messages!internal_messages_conversation_tenant_fkey(content, created_at, author_profile_id)"
      )
      .is("deleted_at", null)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(50);
    if (conversationError) {
      console.error("[chat] conversations query failed", conversationError);
    }
    conversations = (conversationRows ?? []) as unknown as ConversationRow[];

    const activeConversationId = selectedConversationId ?? conversations[0]?.id ?? null;
    if (activeConversationId) {
      const [{ data: messageRows }, { data: shareRows }, { data: attachmentRows }] = await Promise.all([
        supabase
          .from("internal_messages")
          .select("id, conversation_id, author_profile_id, content, message_type, delivery_status, is_pinned, is_edited, is_forwarded, reply_to_message_id, created_at, deleted_at, author:profiles!internal_messages_author_tenant_fkey(full_name, email), internal_message_reactions(emoji, profile_id)")
          .eq("conversation_id", activeConversationId)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(40),
        supabase
          .from("internal_ticket_shares")
          .select("id, ticket_id, message_id, tickets(protocol, subject, status, priority, department_id, departments(name), assignee:profiles!tickets_assigned_to_tenant_fkey(full_name, email))")
          .eq("conversation_id", activeConversationId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("internal_message_attachments")
          .select("id, file_name, sanitized_file_name, mime_type, size_bytes, storage_path, created_at")
          .eq("conversation_id", activeConversationId)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(20)
      ]);
      messages = ((messageRows ?? []) as unknown as MessageRow[]).reverse();
      ticketShares = (shareRows ?? []) as unknown as TicketShareRow[];
      attachments = (attachmentRows ?? []) as AttachmentRow[];
    }

    const [{ data: profileRows }, { data: departmentRows }, { data: ticketRows }, { data: preferenceRow }, { count }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email").eq("tenant_id", session.tenantId).eq("status", "active").order("full_name"),
      supabase.from("departments").select("id, name").eq("tenant_id", session.tenantId).eq("is_active", true).order("name"),
      supabase.from("tickets").select("id, protocol, subject").eq("tenant_id", session.tenantId).is("deleted_at", null).order("updated_at", { ascending: false }).limit(50),
      supabase.from("notification_preferences").select("direct_messages, mentions, threads, reactions, channels, tickets, announcements, sound_enabled, desktop_enabled, do_not_disturb, digest_frequency").eq("tenant_id", session.tenantId).eq("profile_id", session.userId).maybeSingle(),
      supabase.from("internal_notifications").select("id", { count: "exact", head: true }).eq("tenant_id", session.tenantId).eq("profile_id", session.userId).eq("status", "unread")
    ]);
    profiles = (profileRows ?? []).map((profile) => ({ id: profile.id, label: profile.full_name ?? profile.email ?? "Sem nome" }));
    departments = (departmentRows ?? []).map((department) => ({ id: department.id, label: department.name }));
    tickets = (ticketRows ?? []).map((ticket) => ({ id: ticket.id, label: `${ticket.protocol} - ${ticket.subject}` }));
    notificationPreferences = preferenceRow as NotificationPreferencesRow | null;
    notificationsCount = count ?? 0;
  }

  const filteredConversations = search
    ? conversations.filter((conversation) =>
        [conversationTitle(conversation, session.userId), conversation.description, relationOne(conversation.departments)?.name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : conversations;
  const activeConversation = conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0] ?? null;
  const activeConversationId = activeConversation?.id ?? null;
  const activeTitle = activeConversation ? conversationTitle(activeConversation, session.userId) : "Chat interno";
  const members = activeConversation?.internal_conversation_members ?? [];
  const pinnedMessages = messages.filter((message) => message.is_pinned);

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Chat interno</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Conversas, canais, tickets compartilhados e notificacoes internas com isolamento por tenant.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ChatRealtimeStatus tenantId={session.tenantId} conversationId={activeConversationId} />
          <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
            <Bell size={14} />
            {notificationsCount} nao lidas
          </span>
        </div>
      </div>

      <div className="grid min-h-[calc(100vh-190px)] gap-4 xl:grid-cols-[300px_minmax(0,1fr)_330px]">
        <Panel className="min-h-0 p-0">
          <div className="border-b border-border p-3">
            <form action="/app/chat" className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 text-muted-foreground" size={16} />
              <input
                className="h-10 w-full rounded-md border border-border pl-9 pr-3 text-sm outline-none focus:border-primary"
                name="q"
                placeholder="Buscar conversas"
                defaultValue={search}
              />
            </form>
          </div>
          <div className="max-h-[360px] overflow-y-auto xl:max-h-[calc(100vh-280px)]">
            {filteredConversations.map((conversation) => {
              const Icon = conversationIcon(conversation.type);
              const title = conversationTitle(conversation, session.userId);
              const department = relationOne(conversation.departments);
              const isActive = conversation.id === activeConversationId;
              return (
                <Link
                  className={`block border-b border-border px-3 py-3 transition hover:bg-muted ${isActive ? "bg-muted" : ""}`}
                  href={`/app/chat?conversation=${conversation.id}`}
                  key={conversation.id}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{title}</p>
                        {conversation.is_official ? <ShieldCheck size={14} className="shrink-0 text-primary" /> : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {conversation.description ?? department?.name ?? conversation.visibility}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleString("pt-BR") : "Sem mensagens"}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">Nenhuma conversa encontrada.</div>
            ) : null}
          </div>
        </Panel>

        <Panel className="flex min-h-[560px] min-w-0 flex-col p-0">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{activeTitle}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {members.length} participantes {activeConversation?.is_readonly ? " - somente leitura" : ""}
              </p>
            </div>
            <ConversationActions conversationId={activeConversationId} />
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((message) => {
              const author = relationOne(message.author);
              const reactions = message.internal_message_reactions ?? [];
              const share = ticketShares.find((ticketShare) => ticketShare.message_id === message.id);
              const sharedTicket = share?.tickets;
              return (
                <article className="rounded-md border border-border bg-muted/30 p-3" key={message.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{author?.full_name ?? author?.email ?? "Sistema"}</p>
                      <p className="text-xs text-muted-foreground">{new Date(message.created_at).toLocaleString("pt-BR")}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {message.is_pinned ? <Pin size={14} /> : null}
                      {message.reply_to_message_id ? <AtSign size={14} /> : null}
                      <span>{message.delivery_status}</span>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6">
                    {message.deleted_at ? "Mensagem removida." : message.content}
                  </p>
                  {sharedTicket ? (
                    <div className="mt-3 rounded-md border border-border bg-white p-3 text-sm">
                      <p className="font-medium">{sharedTicket.protocol} - {sharedTicket.subject}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {sharedTicket.status} / {sharedTicket.priority} / {relationOne(sharedTicket.departments)?.name ?? "Sem departamento"}
                      </p>
                      <Link className="mt-2 inline-flex text-xs font-medium text-primary hover:underline" href={`/app/tickets/${share.ticket_id}`}>
                        Abrir ticket
                      </Link>
                    </div>
                  ) : null}
                  {reactions.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {Object.entries(
                        reactions.reduce<Record<string, number>>((accumulator, reaction) => {
                          accumulator[reaction.emoji] = (accumulator[reaction.emoji] ?? 0) + 1;
                          return accumulator;
                        }, {})
                      ).map(([emoji, count]) => (
                        <span className="rounded-md border border-border bg-white px-2 py-1" key={emoji}>
                          {emoji} {count}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-3">
                    <MessageQuickActions conversationId={message.conversation_id} messageId={message.id} />
                  </div>
                </article>
              );
            })}
            {messages.length === 0 ? (
              <div className="flex h-full min-h-64 items-center justify-center rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nenhuma mensagem ainda. Inicie a conversa ou compartilhe um ticket.
              </div>
            ) : null}
          </div>
          <div className="border-t border-border p-4">
            <MessageComposer conversationId={activeConversationId} />
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <NewConversationForm departments={departments} profiles={profiles.filter((profile) => profile.id !== session.userId)} />
          </Panel>

          <Panel className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Detalhes</h2>
              <p className="mt-1 text-sm text-muted-foreground">{activeConversation?.description ?? "Selecione uma conversa."}</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase text-muted-foreground">Participantes</p>
              {members.map((member) => {
                const profile = relationOne(member.profiles);
                return (
                  <div className="flex items-center justify-between gap-2 text-sm" key={`${member.profile_id}-${member.role}`}>
                    <span className="truncate">{profile?.full_name ?? profile?.email ?? member.profile_id}</span>
                    <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">{member.role}</span>
                  </div>
                );
              })}
              {members.length === 0 ? <p className="text-sm text-muted-foreground">Sem participantes visiveis.</p> : null}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase text-muted-foreground">Fixadas</p>
              {pinnedMessages.map((message) => (
                <p className="rounded-md border border-border p-2 text-xs text-muted-foreground" key={message.id}>
                  {message.content}
                </p>
              ))}
              {pinnedMessages.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma mensagem fixada.</p> : null}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase text-muted-foreground">Arquivos</p>
              {attachments.map((attachment) => (
                <div className="rounded-md border border-border p-2 text-xs text-muted-foreground" key={attachment.id}>
                  <div className="flex items-center gap-2">
                    <Paperclip size={14} />
                    <span className="truncate">{attachment.file_name}</span>
                  </div>
                  <p className="mt-1">{attachment.mime_type} / {Math.ceil(attachment.size_bytes / 1024)} KB</p>
                </div>
              ))}
              {attachments.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum anexo enviado.</p> : null}
            </div>
          </Panel>

          <Panel>
            <AttachmentUploadForm conversationId={activeConversationId} />
          </Panel>

          <Panel>
            <TicketChatForms conversationId={activeConversationId} departments={departments} profiles={profiles} tickets={tickets} />
          </Panel>

          <Panel>
            <NotificationPreferencesForm preferences={notificationPreferences} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
