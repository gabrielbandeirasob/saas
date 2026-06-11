import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Clock, UserRound } from "lucide-react";
import { CustomerReopenForm, CustomerTicketReplyForm } from "@/components/portal/customer-ticket-forms";
import { Panel } from "@/components/ui/panel";
import { demoTicketMessages, demoTickets } from "@/lib/demo/data";
import { isDemoAuthEnabled } from "@/lib/demo/auth";
import { getPortalSession } from "@/lib/portal/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { ticketPriorityLabels, ticketStatusLabels, type Ticket, type TicketMessage } from "@/lib/tickets/types";

type PageProps = {
  params: Promise<{ tenantSlug: string; protocolo: string }>;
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

function normalizeTicket(row: unknown): Ticket | null {
  if (!row) return null;
  const item = row as Ticket & {
    contacts?: Ticket["contacts"] | Ticket["contacts"][];
    departments?: Ticket["departments"] | Ticket["departments"][];
  };
  return { ...item, contacts: firstRelation(item.contacts), departments: firstRelation(item.departments) };
}

function normalizeMessage(row: unknown): TicketMessage {
  const item = row as TicketMessage & {
    contacts?: TicketMessage["contacts"] | TicketMessage["contacts"][];
    sender?: TicketMessage["sender"] | TicketMessage["sender"][];
  };
  return { ...item, contacts: firstRelation(item.contacts), sender: firstRelation(item.sender) };
}

export default async function CustomerTicketDetailPage({ params }: PageProps) {
  const { tenantSlug, protocolo } = await params;
  const session = await getPortalSession(tenantSlug);
  if (!session) redirect(`/portal/${tenantSlug}/login`);

  let ticket = (demoTickets as Ticket[]).find((item) => item.protocol === protocolo) ?? null;
  let messages = ticket
    ? (demoTicketMessages as TicketMessage[]).filter((message) => message.ticket_id === ticket?.id)
    : [];

  if (!isDemoAuthEnabled()) {
    const admin = createAdminClient();
    const { data: ticketRow } = await admin
      .from("tickets")
      .select("id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, contacts(id, full_name, email, phone), departments(id, name)")
      .eq("tenant_id", session.tenantId)
      .eq("portal_customer_id", session.customerId)
      .eq("protocol", protocolo)
      .is("deleted_at", null)
      .single();

    ticket = normalizeTicket(ticketRow);
    if (ticket) {
      const { data: messageRows } = await admin
        .from("ticket_messages")
        .select("id, tenant_id, ticket_id, contact_id, sender_profile_id, direction, body, is_private, created_at, contacts(full_name, email), sender:profiles!ticket_messages_sender_tenant_fkey(full_name, email)")
        .eq("tenant_id", session.tenantId)
        .eq("ticket_id", ticket.id)
        .eq("is_private", false)
        .is("deleted_at", null)
        .order("created_at");
      messages = (messageRows ?? []).map(normalizeMessage);
    }
  }

  if (!ticket) notFound();

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}/chamados`}>
          Voltar para chamados
        </Link>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <Panel>
              <p className="text-sm font-medium text-primary">{ticket.protocol}</p>
              <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>
              <p className="mt-3 text-sm text-muted-foreground">{ticket.description}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-muted px-2 py-1">{ticketStatusLabels[ticket.status]}</span>
                <span className="rounded-md bg-muted px-2 py-1">{ticketPriorityLabels[ticket.priority]}</span>
                <span className="rounded-md bg-muted px-2 py-1">{ticket.departments?.name ?? "Em triagem"}</span>
              </div>
            </Panel>
            <Panel>
              <h2 className="font-semibold">Mensagens</h2>
              <div className="mt-4 space-y-4">
                {messages.map((message) => (
                  <article key={message.id} className="rounded-md border border-border p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <UserRound size={14} />
                      <span>
                        {message.direction === "inbound"
                          ? message.contacts?.full_name ?? "Cliente"
                          : message.sender?.full_name ?? "Equipe"}
                      </span>
                      <Clock size={14} />
                      <span>{formatDate(message.created_at)}</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm">{message.body}</p>
                  </article>
                ))}
              </div>
            </Panel>
          </div>
          <div className="space-y-4">
            <CustomerTicketReplyForm ticketId={ticket.id} />
            {["resolved", "closed"].includes(ticket.status) ? <CustomerReopenForm ticketId={ticket.id} /> : null}
          </div>
        </div>
      </div>
    </main>
  );
}
