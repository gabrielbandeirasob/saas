import { AlertTriangle, BarChart3, CheckCircle2, Clock, Inbox, Star, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import { Panel } from "@/components/ui/panel";
import { demoTickets } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import { buildDashboardMetrics, periodBounds, type SlaMetricRow, type SatisfactionRow } from "@/lib/metrics/dashboard";
import type { Ticket } from "@/lib/tickets/types";
import { createClient } from "@/lib/supabase/server";

type DashboardStat = {
  label: string;
  value: number | string;
  icon: typeof Inbox;
  helper?: string;
};

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function normalizeTicket(row: unknown): Ticket {
  const item = row as Ticket & {
    contacts?: Ticket["contacts"] | Ticket["contacts"][];
    departments?: Ticket["departments"] | Ticket["departments"][];
    assignee?: Ticket["assignee"] | Ticket["assignee"][];
    portal_category?: string | null;
  };
  return {
    ...item,
    contacts: firstRelation(item.contacts),
    departments: firstRelation(item.departments),
    assignee: firstRelation(item.assignee)
  };
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const params = (await searchParams) ?? {};
  const days = Number(getParam(params, "days") ?? "30");
  const { start, end, previousStart, previousEnd } = periodBounds(Number.isFinite(days) ? days : 30);

  if (await hasDemoSession()) {
    const metrics = buildDashboardMetrics(demoTickets as Ticket[], [
      {
        ticket_id: demoTickets[0].id,
        target_type: "first_response",
        state: "fulfilled",
        progress_percent: 100,
        consumed_minutes: 45,
        due_at: demoTickets[0].updated_at
      },
      {
        ticket_id: demoTickets[1].id,
        target_type: "resolution",
        state: "at_risk",
        progress_percent: 82,
        consumed_minutes: 180,
        due_at: demoTickets[1].updated_at
      }
    ]);
    return (
      <DashboardContent metrics={metrics} days={days} updatedAt={new Date().toISOString()} />
    );
  }

  const supabase = await createClient();
  const ticketSelect =
    "id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, portal_category, contacts(id, full_name, email, phone), departments(id, name), assignee:profiles!tickets_assigned_to_tenant_fkey(id, full_name, email)";
  const [{ data: ticketRows }, { data: previousRows }, { data: slaRows }, { data: satisfactionRows }] = await Promise.all([
    supabase
      .from("tickets")
      .select(ticketSelect)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .is("deleted_at", null),
    supabase
      .from("tickets")
      .select(ticketSelect)
      .gte("created_at", previousStart.toISOString())
      .lt("created_at", previousEnd.toISOString())
      .is("deleted_at", null),
    supabase
      .from("ticket_sla_instances")
      .select("ticket_id, target_type, state, progress_percent, consumed_minutes, due_at")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString()),
    supabase
      .from("satisfaction_responses")
      .select("rating, solved")
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
  ]);

  const metrics = buildDashboardMetrics(
    (ticketRows ?? []).map(normalizeTicket),
    (slaRows ?? []) as SlaMetricRow[],
    (satisfactionRows ?? []) as SatisfactionRow[],
    (previousRows ?? []).map(normalizeTicket)
  );

  return <DashboardContent metrics={metrics} days={days} updatedAt={new Date().toISOString()} />;
}

function DashboardContent({
  metrics,
  days,
  updatedAt
}: {
  metrics: ReturnType<typeof buildDashboardMetrics>;
  days: number;
  updatedAt: string;
}) {
  const stats: DashboardStat[] = [
    { label: "Total de tickets", value: metrics.totalTickets, icon: Inbox, helper: `${metrics.growthPercent}% vs periodo anterior` },
    { label: "Backlog", value: metrics.backlog, icon: Users, helper: "Tickets nao resolvidos" },
    { label: "SLA cumprido", value: `${metrics.slaFulfilledRate}%`, icon: CheckCircle2, helper: `${metrics.slaBreachedRate}% violado` },
    { label: "Proximos do vencimento", value: metrics.atRiskTickets, icon: AlertTriangle, helper: `${metrics.breachedTickets} vencidos` },
    { label: "1a resposta media", value: `${metrics.avgFirstResponseMinutes} min`, icon: Clock, helper: "Tempo util medio" },
    { label: "Resolucao media", value: `${metrics.avgResolutionMinutes} min`, icon: BarChart3, helper: "Com pausas descontadas" },
    { label: "CSAT", value: `${metrics.csat}%`, icon: Star, helper: `Media ${metrics.avgRating || "sem dados"}` },
    { label: "Taxa de resolucao", value: `${metrics.resolutionRate}%`, icon: TrendingUp, helper: "Resolvidos / elegiveis" }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard operacional e executivo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            SLA, volume, produtividade e satisfacao com filtros de periodo.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Ultima atualizacao: {new Date(updatedAt).toLocaleString("pt-BR")}</p>
        </div>
        <form className="flex flex-wrap gap-2" action="/app/dashboard">
          <select className="h-10 rounded-md border border-border px-3 text-sm" name="days" defaultValue={String(days)}>
            <option value="7">7 dias</option>
            <option value="30">30 dias</option>
            <option value="90">90 dias</option>
            <option value="365">12 meses</option>
          </select>
          <button className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
            Atualizar
          </button>
          <Link className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm" href="/app/relatorios">
            Relatorios
          </Link>
        </form>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Panel key={stat.label} className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="mt-2 text-2xl font-semibold">{stat.value}</p>
              {stat.helper ? <p className="mt-1 text-xs text-muted-foreground">{stat.helper}</p> : null}
            </div>
            <stat.icon className="text-primary" size={24} />
          </Panel>
        ))}
      </div>
      <DashboardCharts
        dailyVolume={metrics.dailyVolume}
        byDepartment={metrics.byDepartment}
        byChannel={metrics.byChannel}
      />
    </div>
  );
}
