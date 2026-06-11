export type IntegrationKind = "email" | "whatsapp" | "chatbot" | "webhook" | "api" | "n8n" | "automation";

export type IntegrationProvider =
  | "resend"
  | "sendgrid"
  | "amazon_ses"
  | "smtp"
  | "imap"
  | "gmail_oauth"
  | "microsoft_oauth"
  | "whatsapp_cloud"
  | "evolution_api"
  | "custom_webhook"
  | "n8n"
  | "internal";

export type ExternalMessageStatus =
  | "pending"
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "rejected"
  | "expired"
  | "cancelled"
  | "bounce";

export type ProviderResult = {
  ok: boolean;
  externalId?: string;
  status?: ExternalMessageStatus;
  error?: string;
  raw?: unknown;
};

export type EmailPayload = {
  to: string[];
  from: string;
  subject: string;
  text: string;
  html?: string;
  replyToMessageId?: string;
  attachments?: Array<{ fileName: string; storagePath: string; mimeType: string }>;
};

export type WhatsAppPayload = {
  to: string;
  type: "text" | "image" | "audio" | "video" | "document" | "template";
  text?: string;
  mediaUrl?: string;
  templateName?: string;
  templateLanguage?: string;
  templateParameters?: string[];
};

export type NormalizedInboundMessage = {
  provider: IntegrationProvider;
  externalId: string;
  channel: "email" | "whatsapp" | "webhook";
  from: string;
  to: string;
  subject?: string;
  body?: string;
  timestamp: string;
  raw: unknown;
};

export interface EmailProvider {
  provider: IntegrationProvider;
  capabilities: string[];
  send(payload: EmailPayload): Promise<ProviderResult>;
  normalizeInbound(payload: unknown): NormalizedInboundMessage;
  testConnection(): Promise<ProviderResult>;
}

export interface WhatsAppProvider {
  provider: IntegrationProvider;
  capabilities: string[];
  send(payload: WhatsAppPayload): Promise<ProviderResult>;
  normalizeInbound(payload: unknown): NormalizedInboundMessage;
  verifyWebhook(payload: string, signature: string, secret: string): boolean;
  testConnection(): Promise<ProviderResult>;
}

export interface ChatbotProvider {
  evaluate(input: {
    flow: unknown;
    session: unknown;
    message: NormalizedInboundMessage;
  }): Promise<{ nextBlockId?: string; response?: string; transferToHuman?: boolean; variables?: Record<string, unknown> }>;
}

export interface WebhookProvider {
  sign(payload: string, secret: string, timestamp: string): string;
  verify(payload: string, signature: string, secret: string, timestamp: string): boolean;
}

export interface AutomationProvider {
  trigger(event: string, payload: unknown): Promise<ProviderResult>;
}
