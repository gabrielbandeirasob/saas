import type { TicketChannel, TicketPriority, TicketStatus } from "@/lib/tickets/types";

export type SlaTargetType =
  | "first_response"
  | "next_response"
  | "resolution"
  | "customer_return"
  | "internal_analysis"
  | "ombudsman";

export type SlaState =
  | "not_started"
  | "running"
  | "paused"
  | "within_deadline"
  | "at_risk"
  | "breached"
  | "fulfilled"
  | "cancelled"
  | "not_applicable";

export type BusinessInterval = {
  weekday: number;
  startsAt: string;
  endsAt: string;
};

export type CalendarException = {
  date: string;
  isClosed: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
};

export type Holiday = {
  date: string;
  isActive?: boolean;
};

export type BusinessCalendar = {
  timezone: string;
  is24x7?: boolean;
  schedules: BusinessInterval[];
  exceptions?: CalendarException[];
  holidays?: Holiday[];
};

export type SlaPolicyCandidate = {
  id: string;
  name: string;
  priorityOrder: number;
  departmentId?: string | null;
  category?: string | null;
  subcategory?: string | null;
  channel?: TicketChannel | null;
  ticketPriority?: TicketPriority | null;
  ticketType?: string | null;
  tags?: string[];
  nearBreachPercent?: number;
};

export type TicketPolicyContext = {
  departmentId?: string | null;
  category?: string | null;
  subcategory?: string | null;
  channel?: TicketChannel | null;
  priority?: TicketPriority | null;
  ticketType?: string | null;
  tags?: string[];
};

export type SlaInstanceLike = {
  startsAt: Date;
  dueAt: Date;
  durationMinutes: number;
  consumedMinutes?: number;
  pausedAt?: Date | null;
  fulfilledAt?: Date | null;
  breachedAt?: Date | null;
  state?: SlaState;
};

export type TicketLifecycle = {
  createdAt: Date;
  status: TicketStatus;
  firstPublicAgentReplyAt?: Date | null;
  resolvedAt?: Date | null;
  reopenedAt?: Date | null;
  pausedMinutes?: number;
};
