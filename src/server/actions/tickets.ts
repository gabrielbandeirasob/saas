"use server";

import { revalidatePath } from "next/cache";
import { createHash } from "node:crypto";
import { createTicketSchema, replyTicketSchema, updateTicketStatusSchema } from "@/lib/validation/tickets";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

function createProtocol() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = createHash("sha1")
    .update(`${Date.now()}-${Math.random()}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `ATD-${date}-${suffix}`;
}

export async function createTicket(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = createTicketSchema.safeParse({
    contactName: formData.get("contactName"),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    subject: formData.get("subject"),
    description: formData.get("description"),
    priority: formData.get("priority"),
    channel: formData.get("channel"),
    departmentId: formData.get("departmentId")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (await hasDemoSession()) {
    return { message: "Ticket simulado no modo demo." };
  }

  await requirePermission("tickets.create");

  const supabase = await createClient();
  const contactEmail = parsed.data.contactEmail || null;
  let contactId: string | null = null;

  if (contactEmail) {
    const { data: existingContact } = await supabase
      .from("contacts")
      .select("id")
      .eq("tenant_id", session.tenantId)
      .eq("email", contactEmail)
      .maybeSingle();

    contactId = existingContact?.id ?? null;
  }

  if (!contactId) {
    const { data: createdContact, error: contactError } = await supabase
      .from("contacts")
      .insert({
        tenant_id: session.tenantId,
        full_name: parsed.data.contactName,
        email: contactEmail,
        phone: parsed.data.contactPhone || null
      })
      .select("id")
      .single();

    if (contactError || !createdContact) {
      return { message: "Nao foi possivel registrar o contato." };
    }

    contactId = createdContact.id;
  }

  const protocol = createProtocol();
  const now = new Date().toISOString();
  const { data: ticket, error: ticketError } = await supabase
    .from("tickets")
    .insert({
      tenant_id: session.tenantId,
      protocol,
      subject: parsed.data.subject,
      description: parsed.data.description || null,
      priority: parsed.data.priority,
      channel: parsed.data.channel,
      contact_id: contactId,
      department_id: parsed.data.departmentId || null,
      created_by: session.userId,
      last_message_at: now
    })
    .select("id")
    .single();

  if (ticketError || !ticket) {
    return { message: "Nao foi possivel criar o ticket." };
  }

  if (parsed.data.description) {
    await supabase.from("ticket_messages").insert({
      tenant_id: session.tenantId,
      ticket_id: ticket.id,
      contact_id: contactId,
      direction: "inbound",
      body: parsed.data.description
    });
  }

  await supabase.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    actor_profile_id: session.userId,
    kind: "created",
    body: `Ticket ${protocol} criado.`
  });

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "tickets.create",
    entity_type: "tickets",
    entity_id: ticket.id,
    new_values: { protocol, subject: parsed.data.subject }
  });

  revalidatePath("/app/tickets");
  return { message: `Ticket ${protocol} criado.` };
}

export async function replyTicket(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = replyTicketSchema.safeParse({
    ticketId: formData.get("ticketId"),
    body: formData.get("body"),
    isPrivate: formData.get("isPrivate") === "on"
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (await hasDemoSession()) {
    return { message: "Resposta simulada no modo demo." };
  }

  await requirePermission("tickets.reply");

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("ticket_messages").insert({
    tenant_id: session.tenantId,
    ticket_id: parsed.data.ticketId,
    sender_profile_id: session.userId,
    direction: parsed.data.isPrivate ? "internal" : "outbound",
    body: parsed.data.body,
    is_private: parsed.data.isPrivate
  });

  if (error) {
    return { message: "Nao foi possivel registrar a resposta." };
  }

  await supabase
    .from("tickets")
    .update({ last_message_at: now, status: "open" })
    .eq("id", parsed.data.ticketId)
    .eq("tenant_id", session.tenantId);

  await supabase.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: parsed.data.ticketId,
    actor_profile_id: session.userId,
    kind: "message",
    body: parsed.data.isPrivate ? "Nota interna adicionada." : "Resposta enviada."
  });

  revalidatePath(`/app/tickets/${parsed.data.ticketId}`);
  revalidatePath("/app/tickets");
  return { message: parsed.data.isPrivate ? "Nota interna registrada." : "Resposta registrada." };
}

export async function updateTicketStatus(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = updateTicketStatusSchema.safeParse({
    ticketId: formData.get("ticketId"),
    status: formData.get("status")
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  }

  if (await hasDemoSession()) {
    return { message: "Status simulado no modo demo." };
  }

  await requirePermission("tickets.reply");

  const supabase = await createClient();
  const timestamp =
    parsed.data.status === "resolved" || parsed.data.status === "closed"
      ? new Date().toISOString()
      : null;

  const { error } = await supabase
    .from("tickets")
    .update({
      status: parsed.data.status,
      resolved_at: parsed.data.status === "resolved" ? timestamp : null,
      closed_at: parsed.data.status === "closed" ? timestamp : null
    })
    .eq("id", parsed.data.ticketId)
    .eq("tenant_id", session.tenantId);

  if (error) {
    return { message: "Nao foi possivel atualizar o status." };
  }

  await supabase.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: parsed.data.ticketId,
    actor_profile_id: session.userId,
    kind: "status_changed",
    body: `Status alterado para ${parsed.data.status}.`
  });

  revalidatePath(`/app/tickets/${parsed.data.ticketId}`);
  revalidatePath("/app/tickets");
  return { message: "Status atualizado." };
}
