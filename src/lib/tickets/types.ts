export const ticketStatuses = ["new", "open", "pending", "resolved", "closed"] as const;
export const ticketPriorities = ["low", "normal", "high", "urgent"] as const;
export const ticketChannels = ["manual", "email", "portal", "whatsapp"] as const;

export type TicketStatus = (typeof ticketStatuses)[number];
export type TicketPriority = (typeof ticketPriorities)[number];
export type TicketChannel = (typeof ticketChannels)[number];

export type Contact = {
  id: string;
  tenant_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
};

export type Ticket = {
  id: string;
  tenant_id: string;
  protocol: string;
  subject: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  channel: TicketChannel;
  contact_id: string | null;
  department_id: string | null;
  assigned_to: string | null;
  created_by: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  contacts?: Pick<Contact, "id" | "full_name" | "email" | "phone"> | null;
  departments?: { id: string; name: string } | null;
  assignee?: { id: string; full_name: string | null; email: string } | null;
};

export type TicketMessage = {
  id: string;
  tenant_id: string;
  ticket_id: string;
  contact_id: string | null;
  sender_profile_id: string | null;
  direction: "inbound" | "outbound" | "internal";
  body: string;
  is_private: boolean;
  created_at: string;
  contacts?: Pick<Contact, "full_name" | "email"> | null;
  sender?: { full_name: string | null; email: string } | null;
};

export type TicketTimelineItem = {
  id: string;
  tenant_id: string;
  ticket_id: string;
  actor_profile_id: string | null;
  kind: string;
  body: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export const ticketStatusLabels: Record<TicketStatus, string> = {
  new: "Novo",
  open: "Aberto",
  pending: "Pendente",
  resolved: "Resolvido",
  closed: "Fechado"
};

export const ticketPriorityLabels: Record<TicketPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente"
};

export const ticketChannelLabels: Record<TicketChannel, string> = {
  manual: "Manual",
  email: "E-mail",
  portal: "Portal",
  whatsapp: "WhatsApp"
};
