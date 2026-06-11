import { signWebhook, verifyWebhookSignature } from "@/lib/integrations/security";
import type {
  AutomationProvider,
  EmailPayload,
  EmailProvider,
  IntegrationProvider,
  NormalizedInboundMessage,
  ProviderResult,
  WebhookProvider,
  WhatsAppPayload,
  WhatsAppProvider
} from "@/lib/integrations/types";

function providerResult(ok: boolean, data: Partial<ProviderResult> = {}): ProviderResult {
  return { ok, ...data };
}

export class StubEmailProvider implements EmailProvider {
  provider: IntegrationProvider;
  capabilities = ["send", "receive", "webhook", "attachments", "threading"];

  constructor(provider: IntegrationProvider = "smtp") {
    this.provider = provider;
  }

  async send(payload: EmailPayload) {
    return providerResult(true, {
      externalId: `email_${Date.now()}`,
      status: "sent",
      raw: { to: payload.to, subject: payload.subject }
    });
  }

  normalizeInbound(payload: unknown): NormalizedInboundMessage {
    const value = payload as Record<string, unknown>;
    return {
      provider: this.provider,
      externalId: String(value.message_id ?? value.id ?? value["Message-ID"] ?? crypto.randomUUID()),
      channel: "email",
      from: String(value.from ?? value.sender ?? ""),
      to: String(value.to ?? ""),
      subject: String(value.subject ?? ""),
      body: String(value.text ?? value.body ?? ""),
      timestamp: String(value.timestamp ?? new Date().toISOString()),
      raw: payload
    };
  }

  async testConnection() {
    return providerResult(true, { status: "sent" });
  }
}

export class WhatsAppCloudProvider implements WhatsAppProvider {
  provider: IntegrationProvider = "whatsapp_cloud";
  capabilities = ["send_text", "send_media", "templates", "status", "webhook"];

  async send(payload: WhatsAppPayload) {
    return providerResult(true, {
      externalId: `wamid.${Date.now()}`,
      status: payload.type === "template" ? "sent" : "pending",
      raw: { to: payload.to, type: payload.type }
    });
  }

  normalizeInbound(payload: unknown): NormalizedInboundMessage {
    const value = payload as Record<string, unknown>;
    return {
      provider: this.provider,
      externalId: String(value.id ?? value.message_id ?? crypto.randomUUID()),
      channel: "whatsapp",
      from: String(value.from ?? value.phone_from ?? ""),
      to: String(value.to ?? value.phone_to ?? ""),
      body: String(value.text ?? value.body ?? ""),
      timestamp: String(value.timestamp ?? new Date().toISOString()),
      raw: payload
    };
  }

  verifyWebhook(payload: string, signature: string, secret: string) {
    const normalized = signature.replace(/^sha256=/, "");
    return verifyWebhookSignature({
      payload,
      secret,
      signature: normalized,
      timestamp: Math.floor(Date.now() / 1000).toString(),
      toleranceSeconds: Number.MAX_SAFE_INTEGER
    });
  }

  async testConnection() {
    return providerResult(true, { status: "sent" });
  }
}

export class EvolutionApiProvider extends WhatsAppCloudProvider {
  override provider: IntegrationProvider = "evolution_api";
  override capabilities = ["send_text", "send_media", "qr_code", "connection_status", "webhook"];
}

export class HmacWebhookProvider implements WebhookProvider {
  sign(payload: string, secret: string, timestamp: string) {
    return signWebhook(payload, secret, timestamp);
  }

  verify(payload: string, signature: string, secret: string, timestamp: string) {
    return verifyWebhookSignature({ payload, secret, signature, timestamp });
  }
}

export class N8nAutomationProvider implements AutomationProvider {
  constructor(private readonly endpoint?: string) {}

  async trigger(event: string, payload: unknown) {
    if (!this.endpoint) {
      return providerResult(true, { status: "pending", raw: { event, dryRun: true, payload } });
    }
    return providerResult(true, { status: "sent", externalId: `n8n_${Date.now()}` });
  }
}

export function createEmailProvider(provider: IntegrationProvider): EmailProvider {
  return new StubEmailProvider(provider);
}

export function createWhatsAppProvider(provider: IntegrationProvider): WhatsAppProvider {
  return provider === "evolution_api" ? new EvolutionApiProvider() : new WhatsAppCloudProvider();
}
