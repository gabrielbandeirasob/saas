import { createHash } from "node:crypto";
import type { NormalizedInboundMessage } from "@/lib/integrations/types";

const autoReplyHeaders = ["auto-submitted", "precedence", "x-autoreply", "x-auto-response-suppress"];
const autoReplyPatterns = [/out of office/i, /fora do escritorio/i, /mailer-daemon/i, /delivery failure/i, /undeliverable/i, /bounce/i];

export function buildIntegrationIdempotencyKey(input: {
  tenantId: string;
  source: string;
  externalId: string;
  payload: unknown;
}) {
  return createHash("sha256")
    .update(`${input.tenantId}:${input.source}:${input.externalId}:${JSON.stringify(input.payload)}`)
    .digest("hex");
}

export function detectEmailAutomation(input: {
  headers: Record<string, string | undefined>;
  subject?: string | null;
  from?: string | null;
}) {
  const normalizedHeaders = Object.fromEntries(
    Object.entries(input.headers).map(([key, value]) => [key.toLowerCase(), value?.toLowerCase() ?? ""])
  );
  const hasAutoHeader = autoReplyHeaders.some((header) => {
    const value = normalizedHeaders[header];
    return value && value !== "no";
  });
  const text = `${input.subject ?? ""} ${input.from ?? ""}`;
  return hasAutoHeader || autoReplyPatterns.some((pattern) => pattern.test(text));
}

export function findTicketReference(input: {
  subject?: string | null;
  headers?: Record<string, string | undefined>;
  body?: string | null;
}) {
  const haystack = [input.subject, input.body, input.headers?.["x-atende-ticket"], input.headers?.["X-Atende-Ticket"]]
    .filter(Boolean)
    .join(" ");
  return haystack.match(/\b(?:ATD|OUV)-\d{8}-[A-Z0-9-]+\b/i)?.[0]?.toUpperCase() ?? null;
}

export function normalizePhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("55")) return `+${digits}`;
  if (digits.length >= 10) return `+55${digits}`;
  return `+${digits}`;
}

export function isWithinWhatsAppCustomerCareWindow(lastInboundAt: Date | null, now = new Date()) {
  if (!lastInboundAt) return false;
  return now.getTime() - lastInboundAt.getTime() <= 24 * 60 * 60 * 1000;
}

export function nextRetryAt(attempt: number, now = new Date()) {
  const minutes = Math.min(2 ** Math.max(attempt, 0), 60);
  return new Date(now.getTime() + minutes * 60 * 1000);
}

export function normalizeInboundForTicket(message: NormalizedInboundMessage) {
  return {
    externalId: message.externalId,
    contactAddress: message.from,
    subject: message.subject || `${message.channel.toUpperCase()} ${message.from}`,
    description: message.body || "Mensagem sem texto.",
    channel: message.channel,
    receivedAt: message.timestamp
  };
}

export function shouldTransferChatbotToHuman(input: { attempts: number; explicitHandoff: boolean; confidence?: number }) {
  if (input.explicitHandoff) return true;
  if (input.attempts >= 3) return true;
  return typeof input.confidence === "number" && input.confidence < 0.35;
}
