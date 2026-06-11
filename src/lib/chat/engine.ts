import { createHash } from "node:crypto";
import type { AttachmentCandidate, Mention, RealtimeEvent } from "@/lib/chat/types";

const allowedMimeTypes = new Map([
  ["image/png", [".png"]],
  ["image/jpeg", [".jpg", ".jpeg"]],
  ["image/webp", [".webp"]],
  ["application/pdf", [".pdf"]],
  ["text/plain", [".txt"]],
  ["audio/mpeg", [".mp3"]],
  ["audio/webm", [".webm"]],
  ["video/mp4", [".mp4"]]
]);

const executableExtensions = new Set([
  ".bat",
  ".cmd",
  ".com",
  ".exe",
  ".html",
  ".js",
  ".msi",
  ".ps1",
  ".scr",
  ".sh",
  ".svg",
  ".vbs"
]);

export function buildDirectConversationKey(profileA: string, profileB: string) {
  return [profileA, profileB].sort().join(":");
}

export function buildMessageIdempotencyKey({
  tenantId,
  conversationId,
  authorId,
  clientNonce,
  content
}: {
  tenantId: string;
  conversationId: string;
  authorId: string;
  clientNonce: string;
  content: string;
}) {
  return createHash("sha256")
    .update(`${tenantId}:${conversationId}:${authorId}:${clientNonce}:${content}`)
    .digest("hex");
}

export function sanitizeMessageContent(value: string) {
  return value
    .replace(/\u0000/g, "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+\n/g, "\n")
    .trim()
    .slice(0, 8000);
}

export function extractMentions(content: string): Mention[] {
  const mentions = new Map<string, Mention>();
  const pattern = /@([\p{L}\p{N}._-]{2,64}|todos|gestores)/giu;
  for (const match of content.matchAll(pattern)) {
    const raw = match[0].toLowerCase();
    const value = match[1]?.toLowerCase();
    if (!value) continue;
    if (value === "todos") mentions.set("@todos", { type: "all", token: "@todos" });
    else if (value === "gestores") mentions.set("@gestores", { type: "managers", token: "@gestores" });
    else if (value.startsWith("dept-")) mentions.set(raw, { type: "department", token: raw });
    else mentions.set(raw, { type: "user", token: raw });
  }
  return [...mentions.values()];
}

export function validateAttachment(candidate: AttachmentCandidate) {
  const sanitizedFileName = sanitizeFileName(candidate.fileName);
  const extension = getExtension(sanitizedFileName);
  const allowedExtensions = allowedMimeTypes.get(candidate.mimeType);

  if (!sanitizedFileName || sanitizedFileName.includes("..") || sanitizedFileName.includes("/") || sanitizedFileName.includes("\\")) {
    return { valid: false as const, message: "Nome de arquivo invalido." };
  }
  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    return { valid: false as const, message: "Tipo de arquivo nao permitido." };
  }
  if (executableExtensions.has(extension)) {
    return { valid: false as const, message: "Arquivos executaveis nao sao permitidos." };
  }
  if (candidate.sizeBytes <= 0 || candidate.sizeBytes > 50 * 1024 * 1024) {
    return { valid: false as const, message: "Arquivo excede o limite de 50 MB." };
  }

  return { valid: true as const, sanitizedFileName, extension };
}

export function sanitizeFileName(fileName: string) {
  return fileName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .toLowerCase();
}

export function buildStoragePath({
  tenantId,
  conversationId,
  attachmentId,
  fileName
}: {
  tenantId: string;
  conversationId: string;
  attachmentId: string;
  fileName: string;
}) {
  const safeFileName = sanitizeFileName(fileName);
  if (!safeFileName || safeFileName.includes("..")) {
    throw new Error("Invalid storage path");
  }
  return `${tenantId}/${conversationId}/${attachmentId}/${safeFileName}`;
}

export function dedupeRealtimeEvents<T extends RealtimeEvent>(events: T[]) {
  const seen = new Set<string>();
  return events.filter((event) => {
    const key = `${event.conversationId}:${event.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getUnreadCount(lastReadAt: Date | null, messages: Array<{ createdAt: Date; authorId: string | null }>, currentUserId: string) {
  return messages.filter((message) => {
    if (message.authorId === currentUserId) return false;
    if (!lastReadAt) return true;
    return message.createdAt > lastReadAt;
  }).length;
}

function getExtension(fileName: string) {
  const dotIndex = fileName.lastIndexOf(".");
  return dotIndex >= 0 ? fileName.slice(dotIndex).toLowerCase() : "";
}
