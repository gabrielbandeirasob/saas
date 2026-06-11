"use server";

import { redirect } from "next/navigation";
import {
  customerLoginSchema,
  customerProfileSchema,
  customerRegisterSchema,
  customerReplySchema,
  customerResetSchema,
  externalTicketSchema,
  ombudsmanCaseSchema,
  publicTrackingSchema,
  reopenTicketSchema,
  satisfactionSchema
} from "@/lib/validation/portal";
import { isDemoAuthEnabled } from "@/lib/demo/auth";
import { demoTickets } from "@/lib/demo/data";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createProtocol,
  createPublicToken,
  createSecretCode,
  hashPassword,
  hashToken,
  safeEquals,
  verifyPassword
} from "@/lib/portal/security";
import { clearPortalSession, getPortalSession, setPortalSession } from "@/lib/portal/session";

type PortalActionState = {
  message: string;
  protocol?: string;
  ticketId?: string;
  token?: string;
  secret?: string;
};

async function findTenant(slug: string) {
  if (isDemoAuthEnabled()) {
    return {
      id: "demo-tenant",
      slug,
      status: "active",
      settings: {
        allow_guest_tickets: true,
        require_phone: false,
        require_consent: true,
        reopen_days: 7,
        auto_reopen_on_customer_reply: true,
        reopened_status: "open"
      }
    };
  }

  const admin = createAdminClient();
  const { data: tenant } = await admin
    .from("tenants")
    .select("id, slug, status, portal_settings(*)")
    .eq("slug", slug)
    .single();

  if (!tenant || !["trial", "active"].includes(tenant.status)) {
    return null;
  }

  const settings = Array.isArray(tenant.portal_settings)
    ? tenant.portal_settings[0]
    : tenant.portal_settings;

  return { ...tenant, settings };
}

async function logAttempt(input: {
  tenantId?: string | null;
  surface: string;
  identifier?: string;
  success: boolean;
  blocked?: boolean;
  reason?: string;
}) {
  if (isDemoAuthEnabled()) return;
  const admin = createAdminClient();
  await admin.from("public_access_attempts").insert({
    tenant_id: input.tenantId ?? null,
    surface: input.surface,
    identifier_hash: input.identifier ? hashToken(input.identifier) : null,
    success: input.success,
    blocked: input.blocked ?? false,
    reason: input.reason ?? null
  });
}

async function getOrCreateContact(input: {
  tenantId: string;
  fullName: string;
  email: string;
  phone?: string | null;
}) {
  const admin = createAdminClient();
  const { data: existingContact } = await admin
    .from("contacts")
    .select("id")
    .eq("tenant_id", input.tenantId)
    .eq("email", input.email)
    .maybeSingle();

  if (existingContact?.id) return existingContact.id as string;

  const { data: createdContact, error } = await admin
    .from("contacts")
    .insert({
      tenant_id: input.tenantId,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone || null
    })
    .select("id")
    .single();

  if (error || !createdContact) return null;
  return createdContact.id as string;
}

export async function registerPortalCustomer(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = customerRegisterSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    consent: formData.get("consent") === "on"
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return { message: "Portal indisponivel." };

  if (isDemoAuthEnabled()) {
    await setPortalSession({
      tenantId: "demo-tenant",
      tenantSlug: parsed.data.tenantSlug,
      customerId: "demo-customer",
      email: parsed.data.email
    });
    return { message: "Conta demo criada." };
  }

  const { hash, salt } = hashPassword(parsed.data.password);
  const admin = createAdminClient();
  const { data: customer, error } = await admin
    .from("portal_customers")
    .insert({
      tenant_id: tenant.id,
      full_name: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      password_hash: hash,
      password_salt: salt,
      email_confirmed_at: new Date().toISOString()
    })
    .select("id")
    .single();

  if (error || !customer) {
    return { message: "Nao foi possivel criar a conta." };
  }

  await admin.from("consent_records").insert({
    tenant_id: tenant.id,
    portal_customer_id: customer.id,
    purpose: "portal_customer_registration",
    accepted: true,
    source: "portal"
  });

  await setPortalSession({
    tenantId: tenant.id,
    tenantSlug: parsed.data.tenantSlug,
    customerId: customer.id,
    email: parsed.data.email
  });

  return { message: "Conta criada." };
}

export async function loginPortalCustomer(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = customerLoginSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    email: formData.get("email"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return { message: "E-mail ou senha invalidos." };

  if (isDemoAuthEnabled()) {
    await setPortalSession({
      tenantId: "demo-tenant",
      tenantSlug: parsed.data.tenantSlug,
      customerId: "demo-customer",
      email: parsed.data.email
    });
    return { message: "Login demo realizado." };
  }

  const admin = createAdminClient();
  const { data: customer } = await admin
    .from("portal_customers")
    .select("id, email, password_hash, password_salt")
    .eq("tenant_id", tenant.id)
    .eq("email", parsed.data.email)
    .is("deleted_at", null)
    .single();

  const valid =
    customer?.password_hash &&
    customer?.password_salt &&
    verifyPassword(parsed.data.password, customer.password_salt, customer.password_hash);

  await logAttempt({
    tenantId: tenant.id,
    surface: "portal_login",
    identifier: parsed.data.email,
    success: Boolean(valid)
  });

  if (!customer || !valid) {
    return { message: "E-mail ou senha invalidos." };
  }

  await setPortalSession({
    tenantId: tenant.id,
    tenantSlug: parsed.data.tenantSlug,
    customerId: customer.id,
    email: customer.email
  });

  return { message: "Login realizado." };
}

export async function logoutPortalCustomer() {
  await clearPortalSession();
  redirect("/");
}

export async function requestPortalPasswordReset(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = customerResetSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    email: formData.get("email")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  const tenant = await findTenant(parsed.data.tenantSlug);
  await logAttempt({
    tenantId: tenant?.id,
    surface: "portal_password_reset",
    identifier: parsed.data.email,
    success: true
  });

  return { message: "Se o e-mail existir, enviaremos as instrucoes." };
}

export async function updatePortalProfile(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const session = await getPortalSession();
  if (!session) return { message: "Sessao expirada." };

  const parsed = customerProfileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (isDemoAuthEnabled()) {
    return { message: "Perfil demo atualizado." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("portal_customers")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null
    })
    .eq("tenant_id", session.tenantId)
    .eq("id", session.customerId);

  return { message: error ? "Nao foi possivel atualizar o perfil." : "Perfil atualizado." };
}

export async function createExternalTicket(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = externalTicketSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    subject: formData.get("subject"),
    message: formData.get("message"),
    category: formData.get("category"),
    subcategory: formData.get("subcategory"),
    urgency: formData.get("urgency") || "normal",
    consent: formData.get("consent") === "on",
    website: formData.get("website"),
    isOmbudsman: formData.get("isOmbudsman") === "on"
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (parsed.data.website) {
    return { message: "Nao foi possivel registrar a solicitacao." };
  }

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return { message: "Portal indisponivel para este tenant." };

  if (tenant.settings?.require_phone && !parsed.data.phone) {
    return { message: "Telefone obrigatorio para este portal." };
  }

  if (isDemoAuthEnabled()) {
    return {
      message: "Solicitacao registrada no modo demo. Salve o codigo de acompanhamento.",
      protocol: parsed.data.isOmbudsman ? "ATD-20260609-002" : "ATD-20260609-001",
      ticketId: parsed.data.isOmbudsman ? demoTickets[1].id : demoTickets[0].id,
      token: "demo-public-token",
      secret: "DEMO1234"
    };
  }

  const admin = createAdminClient();
  const contactId = await getOrCreateContact({
    tenantId: tenant.id,
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    phone: parsed.data.phone || null
  });

  if (!contactId) return { message: "Nao foi possivel registrar seu contato." };

  const { data: departments } = await admin
    .from("departments")
    .select("id, name")
    .eq("tenant_id", tenant.id)
    .eq("is_active", true)
    .order("name");

  const targetDepartment = parsed.data.isOmbudsman
    ? departments?.find((department) => department.name.toLowerCase().includes("ouvidoria"))
    : departments?.[0];

  const protocol = createProtocol("ATD");
  const token = createPublicToken();
  const secret = createSecretCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const session = await getPortalSession(parsed.data.tenantSlug);

  const { data: ticket, error: ticketError } = await admin
    .from("tickets")
    .insert({
      tenant_id: tenant.id,
      protocol,
      subject: parsed.data.subject,
      description: parsed.data.message,
      status: "new",
      priority: parsed.data.urgency === "high" ? "normal" : parsed.data.urgency,
      channel: "portal",
      contact_id: contactId,
      portal_customer_id: session?.customerId ?? null,
      department_id: targetDepartment?.id ?? null,
      last_message_at: now.toISOString(),
      public_access_token_hash: hashToken(token),
      external_secret_hash: hashToken(secret),
      external_secret_expires_at: expiresAt,
      portal_category: parsed.data.category || null,
      portal_subcategory: parsed.data.subcategory || null,
      customer_urgency: parsed.data.urgency,
      team_unread: true
    })
    .select("id")
    .single();

  if (ticketError || !ticket) {
    return { message: "Nao foi possivel criar o protocolo." };
  }

  await admin.from("guest_ticket_access").insert({
    tenant_id: tenant.id,
    ticket_id: ticket.id,
    protocol,
    secret_hash: hashToken(secret),
    expires_at: expiresAt
  });

  await admin.from("ticket_messages").insert({
    tenant_id: tenant.id,
    ticket_id: ticket.id,
    contact_id: contactId,
    direction: "inbound",
    body: parsed.data.message
  });

  await admin.from("ticket_timeline").insert({
    tenant_id: tenant.id,
    ticket_id: ticket.id,
    kind: "created",
    body: parsed.data.isOmbudsman
      ? "Manifestacao registrada pelo portal de ouvidoria."
      : "Solicitacao registrada pelo portal do cliente."
  });

  await admin.from("consent_records").insert({
    tenant_id: tenant.id,
    contact_id: contactId,
    ticket_id: ticket.id,
    purpose: "external_ticket",
    accepted: parsed.data.consent,
    source: parsed.data.isOmbudsman ? "ombudsman" : "portal"
  });

  await admin.from("portal_notifications").insert({
    tenant_id: tenant.id,
    ticket_id: ticket.id,
    recipient_email: parsed.data.email,
    kind: "ticket_created",
    payload: { protocol }
  });

  await admin.from("audit_logs").insert({
    tenant_id: tenant.id,
    action: "portal.ticket.create",
    entity_type: "tickets",
    entity_id: ticket.id,
    new_values: { protocol, channel: "portal" }
  });

  return {
    message: "Solicitacao registrada. Salve o codigo de acompanhamento, ele nao sera exibido novamente.",
    protocol,
    ticketId: ticket.id,
    token,
    secret
  };
}

export async function replyCustomerTicket(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const session = await getPortalSession();
  if (!session) return { message: "Sessao expirada." };

  const parsed = customerReplySchema.safeParse({
    ticketId: formData.get("ticketId"),
    body: formData.get("body")
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (isDemoAuthEnabled()) return { message: "Resposta demo registrada." };

  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("tickets")
    .select("id, tenant_id, portal_customer_id, status")
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.ticketId)
    .eq("portal_customer_id", session.customerId)
    .single();

  if (!ticket || ["closed"].includes(ticket.status)) {
    return { message: "Nao foi possivel responder este chamado." };
  }

  await admin.from("ticket_messages").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    direction: "inbound",
    body: parsed.data.body
  });

  await admin
    .from("tickets")
    .update({ team_unread: true, last_message_at: new Date().toISOString(), status: "open" })
    .eq("id", ticket.id)
    .eq("tenant_id", session.tenantId);

  await admin.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    kind: "message",
    body: "Cliente respondeu pelo portal."
  });

  await admin.from("portal_notifications").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    kind: "customer_reply",
    payload: {}
  });

  return { message: "Resposta enviada." };
}

export async function reopenCustomerTicket(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const session = await getPortalSession();
  if (!session) return { message: "Sessao expirada." };

  const parsed = reopenTicketSchema.safeParse({
    ticketId: formData.get("ticketId"),
    reason: formData.get("reason")
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (isDemoAuthEnabled()) return { message: "Reabertura demo solicitada." };

  const admin = createAdminClient();
  const { data: ticket } = await admin
    .from("tickets")
    .select("id, tenant_id, portal_customer_id, status, closed_at")
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.ticketId)
    .eq("portal_customer_id", session.customerId)
    .single();

  if (!ticket || !["resolved", "closed"].includes(ticket.status)) {
    return { message: "Este chamado nao pode ser reaberto." };
  }

  await admin
    .from("tickets")
    .update({ status: "open", team_unread: true })
    .eq("id", ticket.id)
    .eq("tenant_id", session.tenantId);

  await admin.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    kind: "status_changed",
    body: `Cliente solicitou reabertura: ${parsed.data.reason}`
  });

  return { message: "Reabertura solicitada." };
}

export async function createOmbudsmanCase(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = ombudsmanCaseSchema.safeParse({
    tenantSlug: formData.get("tenantSlug"),
    type: formData.get("type"),
    visibility: formData.get("visibility"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    document: formData.get("document"),
    subject: formData.get("subject"),
    content: formData.get("content"),
    consent: formData.get("consent") === "on",
    website: formData.get("website")
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (parsed.data.website) return { message: "Nao foi possivel registrar a manifestacao." };

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return { message: "Ouvidoria indisponivel." };

  if (isDemoAuthEnabled()) {
    return {
      message: "Manifestacao demo registrada. Salve o codigo de acompanhamento.",
      protocol: "OUV-20260610-DEMO",
      secret: "OUVDEMO"
    };
  }

  const admin = createAdminClient();
  const protocol = createProtocol("OUV");
  const secret = createSecretCode();
  const identitySecret = parsed.data.visibility === "confidential" ? createPublicToken() : null;
  const { data: created, error } = await admin
    .from("ombudsman_cases")
    .insert({
      tenant_id: tenant.id,
      protocol,
      type: parsed.data.type,
      visibility: parsed.data.visibility,
      subject: parsed.data.subject,
      content: parsed.data.content,
      manifestant_name: parsed.data.visibility === "anonymous" ? null : parsed.data.fullName || null,
      manifestant_email: parsed.data.visibility === "anonymous" ? null : parsed.data.email || null,
      manifestant_phone: parsed.data.visibility === "anonymous" ? null : parsed.data.phone || null,
      manifestant_document: parsed.data.visibility === "anonymous" ? null : parsed.data.document || null,
      identity_secret_hash: identitySecret ? hashToken(identitySecret) : null,
      public_secret_hash: hashToken(secret)
    })
    .select("id")
    .single();

  if (error || !created) return { message: "Nao foi possivel registrar a manifestacao." };

  await admin.from("ombudsman_messages").insert({
    tenant_id: tenant.id,
    case_id: created.id,
    author_kind: "manifestant",
    body: parsed.data.content
  });

  await admin.from("consent_records").insert({
    tenant_id: tenant.id,
    purpose: `ombudsman_${parsed.data.visibility}`,
    accepted: parsed.data.visibility === "anonymous" ? true : parsed.data.consent,
    source: "ombudsman"
  });

  await admin.from("ombudsman_access_logs").insert({
    tenant_id: tenant.id,
    case_id: created.id,
    action: "case_created"
  });

  return {
    message: "Manifestacao registrada. Salve o codigo de acompanhamento.",
    protocol,
    secret
  };
}

export async function submitSatisfaction(
  _state: PortalActionState,
  formData: FormData
): Promise<PortalActionState> {
  const parsed = satisfactionSchema.safeParse({
    ticketId: formData.get("ticketId"),
    token: formData.get("token"),
    rating: formData.get("rating"),
    solved: formData.get("solved") === "on",
    reason: formData.get("reason"),
    comment: formData.get("comment")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (isDemoAuthEnabled()) {
    return { message: "Obrigado pela avaliacao no modo demo." };
  }

  const admin = createAdminClient();
  const tokenHash = hashToken(parsed.data.token);
  const { data: invitation } = await admin
    .from("satisfaction_invitations")
    .select("id, tenant_id, ticket_id, contact_id, assigned_to, department_id, channel, token_hash, expires_at, responded_at")
    .eq("ticket_id", parsed.data.ticketId)
    .single();

  if (
    !invitation ||
    invitation.responded_at ||
    new Date(invitation.expires_at).getTime() < Date.now() ||
    !safeEquals(invitation.token_hash, tokenHash)
  ) {
    return { message: "Link de avaliacao invalido ou expirado." };
  }

  const { error } = await admin.from("satisfaction_responses").insert({
    tenant_id: invitation.tenant_id,
    invitation_id: invitation.id,
    ticket_id: invitation.ticket_id,
    contact_id: invitation.contact_id,
    assigned_to: invitation.assigned_to,
    department_id: invitation.department_id,
    channel: invitation.channel,
    rating: parsed.data.rating,
    solved: parsed.data.solved,
    reason: parsed.data.reason || null,
    comment: parsed.data.comment || null
  });

  if (error) return { message: "Nao foi possivel registrar a avaliacao." };

  await admin
    .from("satisfaction_invitations")
    .update({ responded_at: new Date().toISOString() })
    .eq("id", invitation.id);

  await admin.from("audit_logs").insert({
    tenant_id: invitation.tenant_id,
    action: "satisfaction.response",
    entity_type: "satisfaction_responses",
    new_values: { ticketId: invitation.ticket_id, rating: parsed.data.rating }
  });

  return { message: "Obrigado pela avaliacao." };
}

export async function trackTicketByProtocol(input: {
  tenantSlug: string;
  protocol: string;
  secret: string;
}) {
  const parsed = publicTrackingSchema.safeParse(input);
  if (!parsed.success) return null;

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return null;

  if (isDemoAuthEnabled()) {
    if (parsed.data.secret !== "DEMO1234") return null;
    return demoTickets.find((ticket) => ticket.protocol === parsed.data.protocol) ?? null;
  }

  const admin = createAdminClient();
  const { data: access } = await admin
    .from("guest_ticket_access")
    .select("id, tenant_id, ticket_id, secret_hash, expires_at, failed_attempts, locked_until")
    .eq("tenant_id", tenant.id)
    .eq("protocol", parsed.data.protocol)
    .single();

  const invalid =
    !access ||
    (access.locked_until && new Date(access.locked_until).getTime() > Date.now()) ||
    new Date(access.expires_at).getTime() < Date.now() ||
    !safeEquals(access.secret_hash, hashToken(parsed.data.secret));

  await logAttempt({
    tenantId: tenant.id,
    surface: "ticket_tracking",
    identifier: parsed.data.protocol,
    success: !invalid,
    blocked: Boolean(access?.locked_until && new Date(access.locked_until).getTime() > Date.now()),
    reason: invalid ? "invalid_credentials" : undefined
  });

  if (invalid) {
    if (access) {
      const failed = (access.failed_attempts ?? 0) + 1;
      await admin
        .from("guest_ticket_access")
        .update({
          failed_attempts: failed,
          locked_until: failed >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null
        })
        .eq("id", access.id);
    }
    return null;
  }

  const { data: ticket } = await admin
    .from("tickets")
    .select("id, tenant_id, protocol, subject, description, status, priority, channel, contact_id, department_id, assigned_to, created_by, last_message_at, created_at, updated_at, contacts(id, full_name, email, phone), departments(id, name)")
    .eq("tenant_id", tenant.id)
    .eq("id", access.ticket_id)
    .single();

  return ticket;
}

export async function trackOmbudsmanCaseByProtocol(input: {
  tenantSlug: string;
  protocol: string;
  secret: string;
}) {
  const parsed = publicTrackingSchema.safeParse(input);
  if (!parsed.success) return null;

  const tenant = await findTenant(parsed.data.tenantSlug);
  if (!tenant) return null;

  if (isDemoAuthEnabled()) {
    if (parsed.data.secret !== "OUVDEMO") return null;
    if (parsed.data.protocol !== "OUV-20260610-DEMO") return null;
    return {
      id: "demo-ombudsman-case",
      protocol: "OUV-20260610-DEMO",
      type: "complaint",
      visibility: "confidential",
      status: "received",
      subject: "Manifestacao demo",
      content: "Registro demo de ouvidoria.",
      created_at: "2026-06-10T12:00:00.000Z",
      updated_at: "2026-06-10T12:00:00.000Z"
    };
  }

  const admin = createAdminClient();
  const { data: ombudsmanCase } = await admin
    .from("ombudsman_cases")
    .select("id, tenant_id, protocol, type, visibility, status, subject, content, public_secret_hash, created_at, updated_at")
    .eq("tenant_id", tenant.id)
    .eq("protocol", parsed.data.protocol)
    .is("deleted_at", null)
    .single();

  const valid =
    ombudsmanCase?.public_secret_hash &&
    safeEquals(ombudsmanCase.public_secret_hash, hashToken(parsed.data.secret));

  await logAttempt({
    tenantId: tenant.id,
    surface: "ombudsman_tracking",
    identifier: parsed.data.protocol,
    success: Boolean(valid)
  });

  if (!ombudsmanCase || !valid) return null;

  await admin.from("ombudsman_access_logs").insert({
    tenant_id: tenant.id,
    case_id: ombudsmanCase.id,
    action: "public_tracking"
  });

  return {
    id: ombudsmanCase.id,
    protocol: ombudsmanCase.protocol,
    type: ombudsmanCase.type,
    visibility: ombudsmanCase.visibility,
    status: ombudsmanCase.status,
    subject: ombudsmanCase.subject,
    content: ombudsmanCase.content,
    created_at: ombudsmanCase.created_at,
    updated_at: ombudsmanCase.updated_at
  };
}
