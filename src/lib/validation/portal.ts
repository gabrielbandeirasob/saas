import { z } from "zod";

export const externalTicketSchema = z.object({
  tenantSlug: z.string().min(2),
  fullName: z.string().min(2, "Informe seu nome."),
  email: z.string().email("Informe um e-mail valido."),
  phone: z.string().max(30).optional().or(z.literal("")),
  subject: z.string().min(3, "Informe o assunto."),
  message: z.string().min(10, "Descreva a solicitacao com mais detalhes.").max(4000),
  category: z.string().max(80).optional().or(z.literal("")),
  subcategory: z.string().max(80).optional().or(z.literal("")),
  urgency: z.enum(["low", "normal", "high"]).default("normal"),
  consent: z.boolean(),
  website: z.string().max(0).optional().or(z.literal("")),
  isOmbudsman: z.boolean().default(false)
}).refine((data) => data.consent, {
  message: "Aceite o consentimento para continuar.",
  path: ["consent"]
});

export const publicTrackingSchema = z.object({
  tenantSlug: z.string().min(2),
  protocol: z.string().min(6, "Informe o protocolo."),
  secret: z.string().min(6, "Informe o codigo de acompanhamento.")
});

export const satisfactionSchema = z.object({
  ticketId: z.string().uuid("Ticket invalido."),
  token: z.string().min(16, "Token invalido."),
  rating: z.coerce.number().int().min(1).max(5),
  solved: z.boolean().default(true),
  reason: z.string().max(200).optional().or(z.literal("")),
  comment: z.string().max(1000).optional().or(z.literal(""))
});

export const customerRegisterSchema = z.object({
  tenantSlug: z.string().min(2),
  fullName: z.string().min(2, "Informe seu nome."),
  email: z.string().email("Informe um e-mail valido."),
  phone: z.string().max(30).optional().or(z.literal("")),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
  consent: z.boolean()
}).refine((data) => data.consent, {
  message: "Aceite os termos para criar sua conta.",
  path: ["consent"]
});

export const customerLoginSchema = z.object({
  tenantSlug: z.string().min(2),
  email: z.string().email("Informe um e-mail valido."),
  password: z.string().min(8, "Informe sua senha.")
});

export const customerResetSchema = z.object({
  tenantSlug: z.string().min(2),
  email: z.string().email("Informe um e-mail valido.")
});

export const customerProfileSchema = z.object({
  fullName: z.string().min(2, "Informe seu nome."),
  phone: z.string().max(30).optional().or(z.literal(""))
});

export const customerReplySchema = z.object({
  ticketId: z.string().uuid("Ticket invalido."),
  body: z.string().min(2, "Informe uma mensagem.").max(4000)
});

export const reopenTicketSchema = z.object({
  ticketId: z.string().uuid("Ticket invalido."),
  reason: z.string().min(5, "Informe a justificativa.").max(1000)
});

export const ombudsmanCaseSchema = z.object({
  tenantSlug: z.string().min(2),
  type: z.enum(["complaint", "report", "suggestion", "compliment", "request", "information"]),
  visibility: z.enum(["identified", "confidential", "anonymous"]),
  fullName: z.string().max(120).optional().or(z.literal("")),
  email: z.string().email("Informe um e-mail valido.").optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  document: z.string().max(40).optional().or(z.literal("")),
  subject: z.string().min(3, "Informe o assunto."),
  content: z.string().min(10, "Descreva a manifestacao com mais detalhes.").max(4000),
  consent: z.boolean(),
  website: z.string().max(0).optional().or(z.literal(""))
}).superRefine((data, ctx) => {
  if (data.visibility !== "anonymous" && !data.email) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Informe o e-mail para manifestacoes identificadas ou sigilosas.",
      path: ["email"]
    });
  }
  if (data.visibility !== "anonymous" && !data.consent) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Aceite o consentimento para continuar.",
      path: ["consent"]
    });
  }
});
