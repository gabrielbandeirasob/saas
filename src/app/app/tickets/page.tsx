import Link from "next/link";
import { Search } from "lucide-react";
import { CreateTicketForm } from "@/components/tickets/create-ticket-form";
import { Panel } from "@/components/ui/panel";
import { demoDepartments, demoTickets } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import {
  ticketChannelLabels,
  ticketPriorityLabels,
  ticketStatusLabels,
  type Ticket
} from "@/lib/tickets/types";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type TicketSlaSummary = {
  state: string;
  progress: number;
  dueAt: string | null;
};

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function matchesSearch(ticket: Ticket, query: string) {
  const haystack = [
    ticket.protocol,
    ticket.subject,
    ticket.description,
    ticket.contacts?.full_name,
    ticket.contacts?.email,
    ticket.departments?.name
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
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

export default async function TicketsPage({ searchParams }: PageProps) {
  const params = (await searchParams) ?? {};
  const query = getParam(params, "q") ?? "";
  const status = getParam(params, "status") ?? "";
  let tickets: Ticket[] = demoTickets as Ticket[];
  let departments = demoDepartments.map(({ id, name }) => ({ id, name }));
  let slaByTicket = new Map<string, TicketSlaSummary>();

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const ticketQuery = supabase
      .from("tickets")
      .select(
        "id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, contacts(id, full_name, email, phone), departments(id, name), assignee:profiles!tickets_assigned_to_tenant_fkey(id, full_name, email)"
      )
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    if (status) {
      ticketQuery.eq("status", status);
    }

    if (query) {
      const safeQuery = query.replace(/[%,()]/g, " ").trim();
      if (safeQuery) {
        ticketQuery.or(
          `protocol.ilike.%${safeQuery}%,subject.ilike.%${safeQuery}%,description.ilike.%${safeQuery}%`
        );
      }
    }

    const [{ data: ticketRows }, { data: departmentRows }] = await Promise.all([
      ticketQuery,
      supabase.from("departments").select("id, name").eq("is_active", true).order("name")
    ]);

    tickets = (ticketRows ?? []).map(normalizeTicket);
    departments = departmentRows ?? [];
    if (tickets.length > 0) {
      const { data: slaRows } = await supabase
        .from("ticket_sla_instances")
        .select("ticket_id, state, progress_percent, due_at")
        .in("ticket_id", tickets.map((ticket) => ticket.id))
        .in("target_type", ["resolution"]);
      slaByTicket = new Map(
        (slaRows ?? []).map((row) => [
          row.ticket_id,
          { state: row.state, progress: Number(row.progress_percent ?? 0), dueAt: row.due_at }
        ])
      );
    }
  } else {
    if (status) {
      tickets = tickets.filter((ticket) => ticket.status === status);
    }
    if (query) {
      tickets = tickets.filter((ticket) => matchesSearch(ticket, query));
    }
    slaByTicket = new Map(
      tickets.map((ticket, index) => [
        ticket.id,
        {
          state: index === 1 ? "at_risk" : "running",
          progress: index === 1 ? 82 : 35,
          dueAt: ticket.updated_at
        }
      ])
    );
  }

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Inbox de tickets</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Triagem, busca e acompanhamento dos atendimentos em andamento.
            </p>
          </div>
          <form className="flex flex-col gap-2 sm:w-[420px] sm:flex-row" action="/app/tickets">
            <label className="relative block min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 text-muted-foreground" size={16} />
              <input
                className="h-10 w-full rounded-md border border-border pl-9 pr-3 text-sm outline-none focus:border-primary"
                name="q"
                placeholder="Buscar"
                defaultValue={query}
              />
            </label>
            <select
              className="h-10 rounded-md border border-border px-3 text-sm"
              name="status"
              defaultValue={status}
            >
              <option value="">Todos</option>
              {Object.entries(ticketStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </form>
        </div>

        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-border bg-muted/70 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Protocolo</th>
                <th className="px-4 py-3 font-medium">Assunto</th>
                <th className="px-4 py-3 font-medium">Contato</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Prioridade</th>
                <th className="px-4 py-3 font-medium">Canal</th>
                <th className="px-4 py-3 font-medium">SLA</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <Link className="text-primary hover:underline" href={`/app/tickets/${ticket.id}`}>
                      {ticket.protocol}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{ticket.subject}</p>
                    <p className="text-xs text-muted-foreground">{ticket.departments?.name ?? "Sem departamento"}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {ticket.contacts?.full_name ?? "Nao informado"}
                  </td>
                  <td className="px-4 py-3">{ticketStatusLabels[ticket.status]}</td>
                  <td className="px-4 py-3">{ticketPriorityLabels[ticket.priority]}</td>
                  <td className="px-4 py-3">{ticketChannelLabels[ticket.channel]}</td>
                  <td className="px-4 py-3">
                    {slaByTicket.get(ticket.id) ? (
                      <div className="min-w-36">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span>{slaByTicket.get(ticket.id)?.state}</span>
                          <span>{Math.round(slaByTicket.get(ticket.id)?.progress ?? 0)}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.min(slaByTicket.get(ticket.id)?.progress ?? 0, 100)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {slaByTicket.get(ticket.id)?.dueAt
                            ? new Date(slaByTicket.get(ticket.id)!.dueAt!).toLocaleString("pt-BR")
                            : "Sem vencimento"}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Nao aplicavel</span>
                    )}
                  </td>
                </tr>
              ))}
              {tickets.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-muted-foreground" colSpan={7}>
                    Nenhum ticket encontrado.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Panel>
      </div>

      <CreateTicketForm departments={departments} />
    </div>
  );
}
