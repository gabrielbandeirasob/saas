import Link from "next/link";
import { Search } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { ticketPriorityLabels, ticketStatusLabels, type Ticket } from "@/lib/tickets/types";
import { trackTicketByProtocol } from "@/server/actions/portal";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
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
  return {
    ...item,
    contacts: firstRelation(item.contacts),
    departments: firstRelation(item.departments)
  };
}

async function findTicket(tenantSlug: string, protocol?: string, secret?: string) {
  if (!protocol || !secret) {
    return null;
  }

  return normalizeTicket(await trackTicketByProtocol({ tenantSlug, protocol, secret }));
}

export default async function TrackTicketPage({ params, searchParams }: PageProps) {
  const { tenantSlug } = await params;
  const query = (await searchParams) ?? {};
  const protocol = getParam(query, "protocol") ?? "";
  const secret = getParam(query, "secret") ?? "";
  const ticket = await findTicket(tenantSlug, protocol, secret);

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}`}>
            Voltar ao portal
          </Link>
          <h1 className="mt-3 text-3xl font-semibold">Acompanhar protocolo</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Informe o protocolo e o codigo recebido na abertura.
          </p>
        </div>

        <Panel>
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto]" action={`/portal/${tenantSlug}/acompanhar`}>
            <input
              className="h-10 rounded-md border border-border px-3 text-sm outline-none focus:border-primary"
              name="protocol"
              placeholder="Protocolo"
              defaultValue={protocol}
            />
            <input
              className="h-10 rounded-md border border-border px-3 text-sm outline-none focus:border-primary"
              name="secret"
              placeholder="Codigo"
              defaultValue={secret}
            />
            <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              <Search size={16} />
              Buscar
            </button>
          </form>
        </Panel>

        {protocol || secret ? (
          ticket ? (
            <Panel>
              <p className="text-sm font-medium text-primary">{ticket.protocol}</p>
              <h2 className="mt-2 text-xl font-semibold">{ticket.subject}</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>{ticketStatusLabels[ticket.status]}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Prioridade</dt>
                  <dd>{ticketPriorityLabels[ticket.priority]}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Departamento</dt>
                  <dd>{ticket.departments?.name ?? "Em triagem"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Contato</dt>
                  <dd>{ticket.contacts?.full_name ?? "Nao informado"}</dd>
                </div>
              </dl>
            </Panel>
          ) : (
            <Panel>
              <p className="text-sm text-muted-foreground">
                Nao encontramos um protocolo com esses dados.
              </p>
            </Panel>
          )
        ) : null}
      </div>
    </main>
  );
}
