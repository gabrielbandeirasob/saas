import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Mail, UserRound } from "lucide-react";
import { TicketReplyForm } from "@/components/tickets/ticket-reply-form";
import { TicketStatusForm } from "@/components/tickets/ticket-status-form";
import { SlaPauseForm, SlaResumeForm } from "@/components/sla/sla-forms";
import { Panel } from "@/components/ui/panel";
import { demoTicketMessages, demoTickets, demoTicketTimeline } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import {
  ticketChannelLabels,
  ticketPriorityLabels,
  ticketStatusLabels,
  type Ticket,
  type TicketMessage,
  type TicketTimelineItem
} from "@/lib/tickets/types";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{ ticketId: string }>;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function normalizeTicket(row: unknown): Ticket {
  const item = row as Ticket & {
    contacts?: Ticket["contacts"] | Ticket["contacts"][];
    departments?: Ticket["departments"] | Ticket["departments"][];
    assignee?: Ticket["assignee"] | Ticket["assignee"][];
  };

  return {
    ...item,
    contacts: firstRelation(item.contacts),
    departments: firstRelation(item.departments),
    assignee: firstRelation(item.assignee)
  };
}

function normalizeMessage(row: unknown): TicketMessage {
  const item = row as TicketMessage & {
    contacts?: TicketMessage["contacts"] | TicketMessage["contacts"][];
    sender?: TicketMessage["sender"] | TicketMessage["sender"][];
  };

  return {
    ...item,
    contacts: firstRelation(item.contacts),
    sender: firstRelation(item.sender)
  };
}

type TicketSlaInstance = {
  id: string;
  target_type: string;
  state: string;
  due_at: string | null;
  consumed_minutes: number;
  remaining_minutes: number | null;
  progress_percent: number;
  pause_reason: string | null;
  selected_policy_snapshot: { policy_name?: string; duration_minutes?: number; calendar_id?: string };
};

type TicketSlaEvent = {
  id: string;
  instance_id: string;
  event_type: string;
  reason: string | null;
  created_at: string;
};

export default async function TicketDetailPage({ params }: PageProps) {
  const { ticketId } = await params;
  let ticket = (demoTickets as Ticket[]).find((item) => item.id === ticketId) ?? null;
  let messages = (demoTicketMessages as TicketMessage[]).filter((item) => item.ticket_id === ticketId);
  let timeline = (demoTicketTimeline as TicketTimelineItem[]).filter((item) => item.ticket_id === ticketId);
  let slaInstances: TicketSlaInstance[] = ticket
    ? [
        {
          id: "demo-sla-first-response",
          target_type: "first_response",
          state: "fulfilled",
          due_at: ticket.updated_at,
          consumed_minutes: 45,
          remaining_minutes: 0,
          progress_percent: 100,
          pause_reason: null,
          selected_policy_snapshot: { policy_name: "Padrao atendimento", duration_minutes: 60 }
        },
        {
          id: "demo-sla-resolution",
          target_type: "resolution",
          state: ticket.status === "pending" ? "at_risk" : "running",
          due_at: ticket.updated_at,
          consumed_minutes: 180,
          remaining_minutes: 60,
          progress_percent: 75,
          pause_reason: ticket.status === "pending" ? "Aguardando retorno" : null,
          selected_policy_snapshot: { policy_name: "Padrao atendimento", duration_minutes: 240 }
        }
      ]
    : [];
  let slaEvents: TicketSlaEvent[] = [];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: ticketRow }, { data: messageRows }, { data: timelineRows }, { data: slaRows }, { data: eventRows }] = await Promise.all([
      supabase
        .from("tickets")
        .select(
          "id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, contacts(id, full_name, email, phone), departments(id, name), assignee:profiles!tickets_assigned_to_tenant_fkey(id, full_name, email)"
        )
        .eq("id", ticketId)
        .is("deleted_at", null)
        .single(),
      supabase
        .from("ticket_messages")
        .select(
          "id, tenant_id, ticket_id, contact_id, sender_profile_id, direction, body, is_private, created_at, contacts(full_name, email), sender:profiles!ticket_messages_sender_tenant_fkey(full_name, email)"
        )
        .eq("ticket_id", ticketId)
        .is("deleted_at", null)
        .order("created_at"),
      supabase
        .from("ticket_timeline")
        .select("id, tenant_id, ticket_id, actor_profile_id, kind, body, metadata, created_at")
        .eq("ticket_id", ticketId)
        .order("created_at"),
      supabase
        .from("ticket_sla_instances")
        .select("id, target_type, state, due_at, consumed_minutes, remaining_minutes, progress_percent, pause_reason, selected_policy_snapshot")
        .eq("ticket_id", ticketId)
        .order("target_type"),
      supabase
        .from("ticket_sla_events")
        .select("id, instance_id, event_type, reason, created_at")
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: false })
    ]);

    ticket = ticketRow ? normalizeTicket(ticketRow) : null;
    messages = (messageRows ?? []).map(normalizeMessage);
    timeline = (timelineRows ?? []) as TicketTimelineItem[];
    slaInstances = (slaRows ?? []) as TicketSlaInstance[];
    slaEvents = (eventRows ?? []) as TicketSlaEvent[];
  }

  if (!ticket) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link className="inline-flex items-center gap-2 text-sm text-primary" href="/app/tickets">
        <ArrowLeft size={16} />
        Voltar para inbox
      </Link>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Panel>
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-medium text-primary">{ticket.protocol}</p>
                <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {ticket.description ?? "Sem descricao inicial."}
                </p>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2 md:min-w-64 md:grid-cols-1">
                <span className="rounded-md bg-muted px-3 py-2">{ticketStatusLabels[ticket.status]}</span>
                <span className="rounded-md bg-muted px-3 py-2">{ticketPriorityLabels[ticket.priority]}</span>
              </div>
            </div>
          </Panel>

          <Panel>
            <h2 className="font-semibold">Mensagens</h2>
            <div className="mt-4 space-y-4">
              {messages.map((message) => {
                const author =
                  message.direction === "inbound"
                    ? message.contacts?.full_name ?? "Contato"
                    : message.sender?.full_name ?? "Equipe";

                return (
                  <article key={message.id} className="rounded-md border border-border p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <UserRound size={14} />
                      <span>{author}</span>
                      <span>-</span>
                      <span>{formatDate(message.created_at)}</span>
                      {message.is_private ? <span className="rounded bg-muted px-2 py-0.5">Interna</span> : null}
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm">{message.body}</p>
                  </article>
                );
              })}
              {messages.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ainda nao ha mensagens neste ticket.</p>
              ) : null}
            </div>
          </Panel>

          <Panel>
            <h2 className="font-semibold">Timeline</h2>
            <div className="mt-4 space-y-3">
              {timeline.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <Clock className="mt-0.5 shrink-0 text-primary" size={16} />
                  <div>
                    <p>{item.body}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(item.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <h2 className="font-semibold">Resumo</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Contato</dt>
                <dd>{ticket.contacts?.full_name ?? "Nao informado"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">E-mail</dt>
                <dd className="flex items-center gap-2">
                  <Mail size={14} />
                  {ticket.contacts?.email ?? "Nao informado"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Departamento</dt>
                <dd>{ticket.departments?.name ?? "Sem departamento"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Canal</dt>
                <dd>{ticketChannelLabels[ticket.channel]}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Criado em</dt>
                <dd>{formatDate(ticket.created_at)}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-border pt-4">
              <TicketStatusForm ticketId={ticket.id} status={ticket.status} />
            </div>
          </Panel>
          <Panel>
            <h2 className="font-semibold">SLA</h2>
            <div className="mt-4 space-y-4">
              {slaInstances.map((instance) => {
                const events = slaEvents.filter((event) => event.instance_id === instance.id);
                return (
                  <article key={instance.id} className="rounded-md border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{instance.target_type}</p>
                        <p className="text-xs text-muted-foreground">
                          {instance.selected_policy_snapshot?.policy_name ?? "Politica nao informada"}
                        </p>
                      </div>
                      <span className="rounded-md bg-muted px-2 py-1 text-xs">{instance.state}</span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-label={`SLA ${instance.progress_percent}% consumido`}>
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${Math.min(Number(instance.progress_percent), 100)}%` }}
                      />
                    </div>
                    <dl className="mt-3 grid gap-2 text-xs text-muted-foreground">
                      <div>
                        <dt>Vencimento</dt>
                        <dd>{instance.due_at ? formatDate(instance.due_at) : "Nao calculado"}</dd>
                      </div>
                      <div>
                        <dt>Consumido / restante</dt>
                        <dd>{instance.consumed_minutes} min / {instance.remaining_minutes ?? "-"} min</dd>
                      </div>
                      {instance.pause_reason ? (
                        <div>
                          <dt>Motivo da pausa</dt>
                          <dd>{instance.pause_reason}</dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="mt-3 space-y-2">
                      {instance.state === "paused" ? (
                        <SlaResumeForm ticketId={ticket.id} instanceId={instance.id} />
                      ) : (
                        <SlaPauseForm ticketId={ticket.id} instanceId={instance.id} />
                      )}
                    </div>
                    {events.length ? (
                      <div className="mt-3 border-t border-border pt-3">
                        <p className="text-xs font-medium">Eventos recentes</p>
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {events.slice(0, 3).map((event) => (
                            <li key={event.id}>{event.event_type} - {formatDate(event.created_at)}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </article>
                );
              })}
              {slaInstances.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sem SLA aplicavel para este ticket.</p>
              ) : null}
            </div>
          </Panel>
          <TicketReplyForm ticketId={ticket.id} />
        </div>
      </div>
    </div>
  );
}
