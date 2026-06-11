import { z } from "zod";
import { ticketChannels, ticketPriorities, ticketStatuses } from "@/lib/tickets/types";

export const createTicketSchema = z.object({
  contactName: z.string().min(2, "Informe o nome do contato."),
  contactEmail: z.string().email("Informe um e-mail valido.").optional().or(z.literal("")),
  contactPhone: z.string().max(30).optional().or(z.literal("")),
  subject: z.string().min(3, "Informe o assunto."),
  description: z.string().max(4000).optional().or(z.literal("")),
  priority: z.enum(ticketPriorities),
  channel: z.enum(ticketChannels),
  departmentId: z.string().uuid().optional().or(z.literal(""))
});

export const replyTicketSchema = z.object({
  ticketId: z.string().uuid("Ticket invalido."),
  body: z.string().min(2, "Informe uma mensagem.").max(4000),
  isPrivate: z.boolean().default(false)
});

export const updateTicketStatusSchema = z.object({
  ticketId: z.string().uuid("Ticket invalido."),
  status: z.enum(ticketStatuses)
});
