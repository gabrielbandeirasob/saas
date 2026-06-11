"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import {
  buildDirectConversationKey,
  buildMessageIdempotencyKey,
  buildStoragePath,
  extractMentions,
  sanitizeMessageContent,
  validateAttachment
} from "@/lib/chat/engine";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

const createConversationSchema = z.object({
  type: z.enum(["direct", "private_group", "department_channel", "public_channel", "private_channel", "temporary_channel", "ticket", "project"]),
  name: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
  targetProfileId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  ticketId: z.string().uuid().optional(),
  isReadonly: z.boolean().default(false),
  autoJoinDepartment: z.boolean().default(false)
});

const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(8000),
  replyToMessageId: z.string().uuid().optional(),
  threadId: z.string().uuid().optional(),
  clientNonce: z.string().min(8).max(120)
});

const reactionSchema = z.object({
  messageId: z.string().uuid(),
  emoji: z.string().min(1).max(16)
});

const conversationIdSchema = z.object({
  conversationId: z.string().uuid()
});

const ticketShareSchema = z.object({
  conversationId: z.string().uuid(),
  ticketId: z.string().uuid(),
  comment: z.string().max(800).optional(),
  clientNonce: z.string().min(8).max(120)
});

const ticketForwardSchema = z.object({
  conversationId: z.string().uuid(),
  ticketId: z.string().uuid(),
  assigneeId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  comment: z.string().min(3).max(800),
  clientNonce: z.string().min(8).max(120)
});

const attachmentUploadSchema = z.object({
  conversationId: z.string().uuid(),
  caption: z.string().max(800).optional(),
  clientNonce: z.string().min(8).max(120)
});

const notificationPreferencesSchema = z.object({
  directMessages: z.boolean(),
  mentions: z.boolean(),
  threads: z.boolean(),
  reactions: z.boolean(),
  channels: z.boolean(),
  tickets: z.boolean(),
  announcements: z.boolean(),
  soundEnabled: z.boolean(),
  desktopEnabled: z.boolean(),
  doNotDisturb: z.boolean(),
  digestFrequency: z.enum(["never", "daily", "weekly"])
});

export async function createInternalConversation(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = createConversationSchema.safeParse({
    type: formData.get("type"),
    name: formData.get("name") || undefined,
    description: formData.get("description") || undefined,
    targetProfileId: formData.get("targetProfileId") || undefined,
    departmentId: formData.get("departmentId") || undefined,
    ticketId: formData.get("ticketId") || undefined,
    isReadonly: formData.get("isReadonly") === "on",
    autoJoinDepartment: formData.get("autoJoinDepartment") === "on"
  });

  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Conversa demo criada." };

  const permissionByType = {
    direct: "chat.create_direct",
    private_group: "chat.create_group",
    department_channel: "chat.create_channel",
    public_channel: "chat.create_channel",
    private_channel: "chat.create_channel",
    temporary_channel: "chat.create_channel",
    ticket: "chat.share_ticket",
    project: "chat.create_group"
  } as const;
  await requirePermission(permissionByType[parsed.data.type]);

  const supabase = await createClient();
  let directKey: string | null = null;
  let visibility: "public" | "private" | "department" | "restricted" = "private";
  let linkedEntityType: string | null = null;
  let linkedEntityId: string | null = null;

  if (parsed.data.type === "direct") {
    if (!parsed.data.targetProfileId || parsed.data.targetProfileId === session.userId) {
      return { message: "Informe outro colaborador ativo." };
    }
    const { data: target } = await supabase
      .from("profiles")
      .select("id, status")
      .eq("tenant_id", session.tenantId)
      .eq("id", parsed.data.targetProfileId)
      .eq("status", "active")
      .maybeSingle();
    if (!target) return { message: "Colaborador nao encontrado neste tenant." };

    directKey = buildDirectConversationKey(session.userId, parsed.data.targetProfileId);
    const { data: existing } = await supabase
      .from("internal_conversations")
      .select("id")
      .eq("tenant_id", session.tenantId)
      .eq("direct_key", directKey)
      .is("deleted_at", null)
      .maybeSingle();
    if (existing?.id) {
      revalidatePath("/app/chat");
      return { message: "Conversa individual existente reutilizada." };
    }
  }

  if (parsed.data.type === "department_channel") {
    visibility = "department";
    if (!parsed.data.departmentId) return { message: "Informe o departamento." };
  } else if (parsed.data.type === "public_channel") {
    visibility = "public";
  }

  if (parsed.data.type === "ticket") {
    if (!parsed.data.ticketId) return { message: "Informe o ticket." };
    const { data: ticket } = await supabase
      .from("tickets")
      .select("id, department_id")
      .eq("tenant_id", session.tenantId)
      .eq("id", parsed.data.ticketId)
      .maybeSingle();
    if (!ticket) return { message: "Ticket nao encontrado ou sem acesso." };
    linkedEntityType = "ticket";
    linkedEntityId = parsed.data.ticketId;
  }

  const { data: conversation, error } = await supabase
    .from("internal_conversations")
    .insert({
      tenant_id: session.tenantId,
      type: parsed.data.type,
      name: parsed.data.type === "direct" ? null : parsed.data.name,
      description: parsed.data.description || null,
      created_by: session.userId,
      department_id: parsed.data.departmentId || null,
      visibility,
      is_readonly: parsed.data.isReadonly,
      direct_key: directKey,
      linked_entity_type: linkedEntityType,
      linked_entity_id: linkedEntityId
    })
    .select("id")
    .single();

  if (error || !conversation) {
    console.error("[chat] create conversation failed", error);
    return { message: error?.message ?? "Nao foi possivel criar a conversa." };
  }

  const members = [{ tenant_id: session.tenantId, conversation_id: conversation.id, profile_id: session.userId, role: "owner" }];
  if (parsed.data.type === "direct" && parsed.data.targetProfileId) {
    members.push({ tenant_id: session.tenantId, conversation_id: conversation.id, profile_id: parsed.data.targetProfileId, role: "member" });
  }
  await supabase.from("internal_conversation_members").insert(members);

  if (parsed.data.type === "department_channel") {
    await supabase.from("internal_channel_settings").insert({
      tenant_id: session.tenantId,
      conversation_id: conversation.id,
      department_id: parsed.data.departmentId,
      auto_join_department: parsed.data.autoJoinDepartment,
      readonly: parsed.data.isReadonly
    });
  }

  if (parsed.data.type === "ticket" && parsed.data.ticketId) {
    await supabase.from("internal_ticket_conversations").insert({
      tenant_id: session.tenantId,
      ticket_id: parsed.data.ticketId,
      conversation_id: conversation.id,
      created_by: session.userId
    });
  }

  await audit("chat.conversation.create", "internal_conversations", conversation.id, { type: parsed.data.type });
  revalidatePath("/app/chat");
  return { message: "Conversa criada." };
}

export async function sendInternalMessage(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = sendMessageSchema.safeParse({
    conversationId: formData.get("conversationId"),
    content: formData.get("content"),
    replyToMessageId: formData.get("replyToMessageId") || undefined,
    threadId: formData.get("threadId") || undefined,
    clientNonce: formData.get("clientNonce")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Mensagem demo enviada." };

  await requirePermission("chat.send");
  const content = sanitizeMessageContent(parsed.data.content);
  if (!content) return { message: "Mensagem vazia." };

  const supabase = await createClient();
  const { data: member } = await supabase
    .from("internal_conversation_members")
    .select("id")
    .eq("tenant_id", session.tenantId)
    .eq("conversation_id", parsed.data.conversationId)
    .eq("profile_id", session.userId)
    .eq("status", "active")
    .maybeSingle();
  if (!member) return { message: "Voce nao participa desta conversa." };

  const idempotencyKey = buildMessageIdempotencyKey({
    tenantId: session.tenantId,
    conversationId: parsed.data.conversationId,
    authorId: session.userId,
    clientNonce: parsed.data.clientNonce,
    content
  });
  const { data: message, error } = await supabase
    .from("internal_messages")
    .insert({
      tenant_id: session.tenantId,
      conversation_id: parsed.data.conversationId,
      author_profile_id: session.userId,
      content,
      reply_to_message_id: parsed.data.replyToMessageId || null,
      thread_id: parsed.data.threadId || null,
      idempotency_key: idempotencyKey
    })
    .select("id")
    .single();
  if (error || !message) {
    console.error("[chat] send message failed", error);
    return { message: error?.message ?? "Nao foi possivel enviar a mensagem." };
  }

  const mentions = extractMentions(content);
  if (mentions.length > 0) {
    if (mentions.some((mention) => mention.type === "all")) await requirePermission("chat.mention_all");
    await supabase.from("internal_message_mentions").insert(
      mentions.map((mention) => ({
        tenant_id: session.tenantId,
        message_id: message.id,
        conversation_id: parsed.data.conversationId,
        mention_type: mention.type === "managers" ? "managers" : mention.type,
        mentioned_profile_id: null,
        mentioned_department_id: null
      }))
    );
  }

  revalidatePath("/app/chat");
  return { message: "Mensagem enviada." };
}

export async function uploadInternalAttachment(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = attachmentUploadSchema.safeParse({
    conversationId: formData.get("conversationId"),
    caption: formData.get("caption") || undefined,
    clientNonce: formData.get("clientNonce")
  });
  const file = formData.get("file");
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (!(file instanceof File) || file.size === 0) return { message: "Selecione um arquivo." };
  if (await hasDemoSession()) return { message: "Anexo demo validado." };

  await requirePermission("chat.send");
  const validation = validateAttachment({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size
  });
  if (!validation.valid) return { message: validation.message };

  const supabase = await createClient();
  const { data: member } = await supabase
    .from("internal_conversation_members")
    .select("id")
    .eq("tenant_id", session.tenantId)
    .eq("conversation_id", parsed.data.conversationId)
    .eq("profile_id", session.userId)
    .eq("status", "active")
    .maybeSingle();
  if (!member) return { message: "Voce nao participa desta conversa." };

  const attachmentId = randomUUID();
  const storagePath = buildStoragePath({
    tenantId: session.tenantId,
    conversationId: parsed.data.conversationId,
    attachmentId,
    fileName: validation.sanitizedFileName
  });
  const content = sanitizeMessageContent(parsed.data.caption || `Anexo: ${validation.sanitizedFileName}`);
  const messageType = file.type.startsWith("image/")
    ? "image"
    : file.type.startsWith("audio/")
      ? "audio"
      : file.type.startsWith("video/")
        ? "video"
        : "document";

  const { error: uploadError } = await supabase.storage
    .from("internal-chat")
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false
    });
  if (uploadError) return { message: "Nao foi possivel enviar o arquivo privado." };

  const { data: message, error: messageError } = await supabase
    .from("internal_messages")
    .insert({
      tenant_id: session.tenantId,
      conversation_id: parsed.data.conversationId,
      author_profile_id: session.userId,
      content,
      message_type: messageType,
      metadata: { attachment_id: attachmentId },
      idempotency_key: buildMessageIdempotencyKey({
        tenantId: session.tenantId,
        conversationId: parsed.data.conversationId,
        authorId: session.userId,
        clientNonce: parsed.data.clientNonce,
        content
      })
    })
    .select("id")
    .single();

  if (messageError || !message) {
    await supabase.storage.from("internal-chat").remove([storagePath]);
    return { message: "Arquivo enviado, mas a mensagem nao foi registrada." };
  }

  const { error: metadataError } = await supabase.from("internal_message_attachments").insert({
    id: attachmentId,
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    message_id: message.id,
    uploaded_by: session.userId,
    file_name: file.name,
    sanitized_file_name: validation.sanitizedFileName,
    storage_path: storagePath,
    mime_type: file.type,
    extension: validation.extension,
    size_bytes: file.size
  });

  if (metadataError) {
    await supabase.storage.from("internal-chat").remove([storagePath]);
    return { message: "Nao foi possivel registrar os metadados do anexo." };
  }

  await audit("chat.attachment.upload", "internal_message_attachments", attachmentId, {
    conversationId: parsed.data.conversationId,
    mimeType: file.type,
    sizeBytes: file.size
  });
  revalidatePath("/app/chat");
  return { message: "Anexo privado enviado." };
}

export async function toggleMessageReaction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = reactionSchema.safeParse({
    messageId: formData.get("messageId"),
    emoji: formData.get("emoji")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Reacao demo atualizada." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("internal_message_reactions")
    .select("id")
    .eq("tenant_id", session.tenantId)
    .eq("message_id", parsed.data.messageId)
    .eq("profile_id", session.userId)
    .eq("emoji", parsed.data.emoji)
    .maybeSingle();

  if (existing?.id) {
    await supabase.from("internal_message_reactions").delete().eq("id", existing.id).eq("tenant_id", session.tenantId);
  } else {
    await supabase.from("internal_message_reactions").insert({
      tenant_id: session.tenantId,
      message_id: parsed.data.messageId,
      profile_id: session.userId,
      emoji: parsed.data.emoji
    });
  }
  revalidatePath("/app/chat");
  return { message: "Reacao atualizada." };
}

export async function pinInternalMessage(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = z.object({ conversationId: z.string().uuid(), messageId: z.string().uuid() }).safeParse({
    conversationId: formData.get("conversationId"),
    messageId: formData.get("messageId")
  });
  if (!parsed.success) return { message: "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Mensagem demo fixada." };
  await requirePermission("chat.pin");
  const supabase = await createClient();
  await supabase.from("internal_pinned_messages").insert({
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    message_id: parsed.data.messageId,
    pinned_by: session.userId
  });
  await supabase.from("internal_messages").update({ is_pinned: true }).eq("tenant_id", session.tenantId).eq("id", parsed.data.messageId);
  await audit("chat.message.pin", "internal_messages", parsed.data.messageId, { conversationId: parsed.data.conversationId });
  revalidatePath("/app/chat");
  return { message: "Mensagem fixada." };
}

export async function markConversationRead(formData: FormData): Promise<void> {
  const session = await requireAppSession();
  const parsed = conversationIdSchema.safeParse({ conversationId: formData.get("conversationId") });
  if (!parsed.success || (await hasDemoSession())) return;
  const supabase = await createClient();
  const { data: lastMessage } = await supabase
    .from("internal_messages")
    .select("id")
    .eq("tenant_id", session.tenantId)
    .eq("conversation_id", parsed.data.conversationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  await supabase.from("internal_message_reads").upsert({
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    profile_id: session.userId,
    last_read_message_id: lastMessage?.id ?? null,
    last_read_at: new Date().toISOString(),
    unread_count: 0
  });
  revalidatePath("/app/chat");
}

export async function archiveConversation(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = conversationIdSchema.safeParse({ conversationId: formData.get("conversationId") });
  if (!parsed.success) return { message: "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Conversa demo arquivada." };
  const supabase = await createClient();
  await supabase
    .from("internal_conversation_members")
    .update({ archived_at: new Date().toISOString() })
    .eq("tenant_id", session.tenantId)
    .eq("conversation_id", parsed.data.conversationId)
    .eq("profile_id", session.userId);
  revalidatePath("/app/chat");
  return { message: "Conversa arquivada para voce." };
}

export async function shareTicketInChat(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = ticketShareSchema.safeParse({
    conversationId: formData.get("conversationId"),
    ticketId: formData.get("ticketId"),
    comment: formData.get("comment") || undefined,
    clientNonce: formData.get("clientNonce")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Ticket demo compartilhado." };
  await requirePermission("chat.share_ticket");

  const supabase = await createClient();
  const { data: ticket } = await supabase
    .from("tickets")
    .select("id, protocol, subject, department_id, status, priority")
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.ticketId)
    .maybeSingle();
  if (!ticket) return { message: "Ticket nao encontrado ou sem acesso." };

  const content = sanitizeMessageContent(parsed.data.comment || `Ticket ${ticket.protocol} compartilhado.`);
  const { data: message, error } = await supabase.from("internal_messages").insert({
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    author_profile_id: session.userId,
    content,
    message_type: "ticket_share",
    metadata: { ticket_id: ticket.id },
    idempotency_key: buildMessageIdempotencyKey({
      tenantId: session.tenantId,
      conversationId: parsed.data.conversationId,
      authorId: session.userId,
      clientNonce: parsed.data.clientNonce,
      content
    })
  }).select("id").single();
  if (error || !message) return { message: "Nao foi possivel compartilhar o ticket." };

  await supabase.from("internal_ticket_shares").insert({
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    message_id: message.id,
    ticket_id: ticket.id,
    shared_by: session.userId,
    access_snapshot: { department_id: ticket.department_id, status: ticket.status, priority: ticket.priority }
  });
  await audit("chat.ticket.share", "tickets", ticket.id, { conversationId: parsed.data.conversationId });
  revalidatePath("/app/chat");
  return { message: "Ticket compartilhado." };
}

export async function forwardTicketFromChat(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = ticketForwardSchema.safeParse({
    conversationId: formData.get("conversationId"),
    ticketId: formData.get("ticketId"),
    assigneeId: formData.get("assigneeId") || undefined,
    departmentId: formData.get("departmentId") || undefined,
    comment: formData.get("comment"),
    clientNonce: formData.get("clientNonce")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Encaminhamento demo registrado." };
  await requirePermission("chat.forward_ticket");
  await requirePermission("tickets.reply");

  const supabase = await createClient();
  const { data: ticket } = await supabase
    .from("tickets")
    .select("id, protocol, department_id")
    .eq("tenant_id", session.tenantId)
    .eq("id", parsed.data.ticketId)
    .maybeSingle();
  if (!ticket) return { message: "Ticket nao encontrado ou sem acesso." };

  const updatePayload: Record<string, string | null> = {};
  if (parsed.data.assigneeId) updatePayload.assigned_to = parsed.data.assigneeId;
  if (parsed.data.departmentId) updatePayload.department_id = parsed.data.departmentId;
  if (Object.keys(updatePayload).length === 0) return { message: "Informe responsavel ou departamento." };

  await supabase.from("tickets").update(updatePayload).eq("tenant_id", session.tenantId).eq("id", ticket.id);
  await supabase.from("ticket_timeline").insert({
    tenant_id: session.tenantId,
    ticket_id: ticket.id,
    actor_profile_id: session.userId,
    kind: "assigned",
    body: `Ticket encaminhado pelo chat. ${parsed.data.comment}`
  });

  const content = sanitizeMessageContent(`Encaminhei o ticket ${ticket.protocol}: ${parsed.data.comment}`);
  await supabase.from("internal_messages").insert({
    tenant_id: session.tenantId,
    conversation_id: parsed.data.conversationId,
    author_profile_id: session.userId,
    content,
    message_type: "ticket_share",
    metadata: { ticket_id: ticket.id, forwarded: true },
    idempotency_key: buildMessageIdempotencyKey({
      tenantId: session.tenantId,
      conversationId: parsed.data.conversationId,
      authorId: session.userId,
      clientNonce: parsed.data.clientNonce,
      content
    })
  });
  await audit("chat.ticket.forward", "tickets", ticket.id, updatePayload);
  revalidatePath("/app/chat");
  revalidatePath(`/app/tickets/${ticket.id}`);
  return { message: "Ticket encaminhado e atualizado." };
}

export async function updateNotificationPreferences(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = notificationPreferencesSchema.safeParse({
    directMessages: formData.get("directMessages") === "on",
    mentions: formData.get("mentions") === "on",
    threads: formData.get("threads") === "on",
    reactions: formData.get("reactions") === "on",
    channels: formData.get("channels") === "on",
    tickets: formData.get("tickets") === "on",
    announcements: formData.get("announcements") === "on",
    soundEnabled: formData.get("soundEnabled") === "on",
    desktopEnabled: formData.get("desktopEnabled") === "on",
    doNotDisturb: formData.get("doNotDisturb") === "on",
    digestFrequency: formData.get("digestFrequency")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Preferencias demo atualizadas." };

  const supabase = await createClient();
  await supabase.from("notification_preferences").upsert({
    tenant_id: session.tenantId,
    profile_id: session.userId,
    direct_messages: parsed.data.directMessages,
    mentions: parsed.data.mentions,
    threads: parsed.data.threads,
    reactions: parsed.data.reactions,
    channels: parsed.data.channels,
    tickets: parsed.data.tickets,
    announcements: parsed.data.announcements,
    sound_enabled: parsed.data.soundEnabled,
    desktop_enabled: parsed.data.desktopEnabled,
    do_not_disturb: parsed.data.doNotDisturb,
    digest_frequency: parsed.data.digestFrequency,
    updated_at: new Date().toISOString()
  });
  revalidatePath("/app/chat");
  return { message: "Preferencias atualizadas." };
}

async function audit(action: string, entityType: string, entityId: string, newValues: Record<string, unknown>) {
  const session = await requireAppSession();
  if (await hasDemoSession()) return;
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    new_values: newValues
  });
}
