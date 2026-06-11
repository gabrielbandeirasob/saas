import type { Ticket } from "@/lib/tickets/types";

export type SlaMetricRow = {
  ticket_id: string;
  target_type: string;
  state: string;
  progress_percent: number;
  consumed_minutes: number;
  due_at: string | null;
};

export type SatisfactionRow = {
  rating: number;
  solved: boolean | null;
};

export function periodBounds(days = 30, now = new Date()) {
  const end = new Date(now);
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  const previousStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, end, previousStart, previousEnd: start };
}

function percent(numerator: number, denominator: number) {
  return denominator === 0 ? 0 : Math.round((numerator / denominator) * 1000) / 10;
}

function average(values: number[]) {
  return values.length === 0 ? 0 : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function countBy<T extends string | null | undefined>(values: T[]) {
  return values.reduce<Record<string, number>>((acc, value) => {
    const key = value || "Nao informado";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
}

export function buildDashboardMetrics(
  tickets: Ticket[],
  slaRows: SlaMetricRow[],
  satisfactionRows: SatisfactionRow[] = [],
  previousTickets: Ticket[] = []
) {
  const resolved = tickets.filter((ticket) => ["resolved", "closed"].includes(ticket.status));
  const backlog = tickets.filter((ticket) => !["resolved", "closed"].includes(ticket.status));
  const breachedTicketIds = new Set(slaRows.filter((row) => row.state === "breached").map((row) => row.ticket_id));
  const atRiskTicketIds = new Set(slaRows.filter((row) => row.state === "at_risk").map((row) => row.ticket_id));
  const fulfilled = slaRows.filter((row) => row.state === "fulfilled");
  const breached = slaRows.filter((row) => row.state === "breached");
  const firstResponseMinutes = slaRows
    .filter((row) => row.target_type === "first_response" && row.state === "fulfilled")
    .map((row) => row.consumed_minutes);
  const resolutionMinutes = slaRows
    .filter((row) => row.target_type === "resolution" && row.state === "fulfilled")
    .map((row) => row.consumed_minutes);
  const positiveRatings = satisfactionRows.filter((row) => row.rating >= 4).length;
  const currentTotal = tickets.length;
  const previousTotal = previousTickets.length;

  return {
    totalTickets: currentTotal,
    growthPercent: previousTotal === 0 ? (currentTotal > 0 ? 100 : 0) : percent(currentTotal - previousTotal, previousTotal),
    backlog: backlog.length,
    resolutionRate: percent(resolved.length, tickets.length),
    reopenedRate: 0,
    slaFulfilledRate: percent(fulfilled.length, fulfilled.length + breached.length),
    slaBreachedRate: percent(breached.length, fulfilled.length + breached.length),
    breachedTickets: breachedTicketIds.size,
    atRiskTickets: atRiskTicketIds.size,
    avgFirstResponseMinutes: average(firstResponseMinutes),
    avgResolutionMinutes: average(resolutionMinutes),
    avgRating:
      satisfactionRows.length === 0
        ? 0
        : Math.round((satisfactionRows.reduce((sum, row) => sum + row.rating, 0) / satisfactionRows.length) * 10) / 10,
    csat: percent(positiveRatings, satisfactionRows.length),
    unassignedTickets: tickets.filter((ticket) => !ticket.assigned_to).length,
    byStatus: countBy(tickets.map((ticket) => ticket.status)),
    byPriority: countBy(tickets.map((ticket) => ticket.priority)),
    byChannel: countBy(tickets.map((ticket) => ticket.channel)),
    byDepartment: countBy(tickets.map((ticket) => ticket.departments?.name)),
    byAssignee: countBy(tickets.map((ticket) => ticket.assignee?.full_name ?? ticket.assignee?.email)),
    byCategory: countBy(tickets.map((ticket) => (ticket as Ticket & { portal_category?: string | null }).portal_category)),
    dailyVolume: countBy(tickets.map((ticket) => ticket.created_at.slice(0, 10)))
  };
}

export type DashboardMetrics = ReturnType<typeof buildDashboardMetrics>;
