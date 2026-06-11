import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, Plus } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { demoTickets } from "@/lib/demo/data";
import { isDemoAuthEnabled } from "@/lib/demo/auth";
import { getPortalSession } from "@/lib/portal/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { ticketPriorityLabels, ticketStatusLabels, type Ticket } from "@/lib/tickets/types";
import { logoutPortalCustomer } from "@/server/actions/portal";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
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
  };
  return { ...item, contacts: firstRelation(item.contacts), departments: firstRelation(item.departments) };
}

export default async function CustomerTicketsPage({ params }: PageProps) {
  const { tenantSlug } = await params;
  const session = await getPortalSession(tenantSlug);
  if (!session) redirect(`/portal/${tenantSlug}/login`);

  let tickets = demoTickets as Ticket[];
  if (!isDemoAuthEnabled()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("tickets")
      .select("id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, contacts(id, full_name, email, phone), departments(id, name)")
      .eq("tenant_id", session.tenantId)
      .eq("portal_customer_id", session.customerId)
      .is("deleted_at", null)
      .order("last_message_at", { ascending: false });
    tickets = (data ?? []).map(normalizeTicket);
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{session.email}</p>
            <h1 className="text-3xl font-semibold">Meus chamados</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              href={`/portal/${tenantSlug}/chamados/novo`}
            >
              <Plus size={16} />
              Novo
            </Link>
            <Link className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm" href={`/portal/${tenantSlug}/perfil`}>
              Perfil
            </Link>
            <form action={logoutPortalCustomer}>
              <button className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm">
                <LogOut size={16} />
                Sair
              </button>
            </form>
          </div>
        </header>

        <div className="grid gap-4">
          {tickets.map((ticket) => (
            <Link key={ticket.id} href={`/portal/${tenantSlug}/chamados/${ticket.protocol}`}>
              <Panel className="transition hover:border-primary">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-primary">{ticket.protocol}</p>
                    <h2 className="mt-1 font-semibold">{ticket.subject}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{ticket.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md bg-muted px-2 py-1">{ticketStatusLabels[ticket.status]}</span>
                    <span className="rounded-md bg-muted px-2 py-1">{ticketPriorityLabels[ticket.priority]}</span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{formatDate(ticket.last_message_at ?? ticket.created_at)}</p>
              </Panel>
            </Link>
          ))}
          {tickets.length === 0 ? (
            <Panel>
              <p className="text-sm text-muted-foreground">Nenhum chamado encontrado.</p>
            </Panel>
          ) : null}
        </div>
      </div>
    </main>
  );
}
