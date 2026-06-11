"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createEmailProvider, createWhatsAppProvider } from "@/lib/integrations/providers";
import { encryptSecret, generateApiKey, maskPayload, maskSecret, validateExternalUrl } from "@/lib/integrations/security";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

const integrationSchema = z.object({
  kind: z.enum(["email", "whatsapp", "chatbot", "webhook", "api", "n8n", "automation"]),
  provider: z.enum(["resend", "sendgrid", "amazon_ses", "smtp", "imap", "gmail_oauth", "microsoft_oauth", "whatsapp_cloud", "evolution_api", "custom_webhook", "n8n", "internal"]),
  name: z.string().min(2).max(120),
  departmentId: z.string().uuid().optional(),
  secret: z.string().max(4000).optional()
});

const emailAccountSchema = z.object({
  integrationId: z.string().uuid(),
  name: z.string().min(2).max(120),
  emailAddress: z.string().email(),
  senderName: z.string().max(120).optional(),
  provider: z.enum(["resend", "sendgrid", "amazon_ses", "smtp", "imap", "gmail_oauth", "microsoft_oauth"]),
  departmentId: z.string().uuid().optional(),
  defaultPriority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  signature: z.string().max(2000).optional()
});

const whatsappAccountSchema = z.object({
  integrationId: z.string().uuid(),
  name: z.string().min(2).max(120),
  phoneNumber: z.string().min(8).max(32),
  provider: z.enum(["whatsapp_cloud", "evolution_api"]),
  departmentId: z.string().uuid().optional(),
  externalIdentifier: z.string().max(120).optional(),
  chatbotEnabled: z.boolean().default(false)
});

const outgoingWebhookSchema = z.object({
  name: z.string().min(2).max(120),
  targetUrl: z.string().url(),
  eventTypes: z.string().min(3),
  secret: z.string().min(12).max(4000)
});

const apiKeySchema = z.object({
  name: z.string().min(2).max(120),
  scopes: z.string().min(3),
  rateLimitPerMinute: z.coerce.number().int().min(1).max(1000).default(60)
});

const n8nSchema = z.object({
  integrationId: z.string().uuid().optional(),
  name: z.string().min(2).max(120),
  baseUrl: z.string().url(),
  webhookBaseUrl: z.string().url().optional(),
  events: z.string().optional(),
  secret: z.string().max(4000).optional()
});

export async function createIntegration(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = integrationSchema.safeParse({
    kind: formData.get("kind"),
    provider: formData.get("provider"),
    name: formData.get("name"),
    departmentId: formData.get("departmentId") || undefined,
    secret: formData.get("secret") || undefined
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Integracao demo criada." };
  await requirePermission("integrations.manage");

  const supabase = await createClient();
  const { data, error } = await supabase.from("integrations").insert({
    tenant_id: session.tenantId,
    kind: parsed.data.kind,
    provider: parsed.data.provider,
    name: parsed.data.name,
    department_id: parsed.data.departmentId || null,
    capabilities: providerCapabilities(parsed.data.provider),
    created_by: session.userId,
    updated_by: session.userId,
    status: parsed.data.secret ? "active" : "draft"
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar a integracao." };

  if (parsed.data.secret) {
    await supabase.from("integration_credentials").insert({
      tenant_id: session.tenantId,
      integration_id: data.id,
      secret_kind: "api_token",
      secret_ciphertext: encryptSecret(parsed.data.secret),
      secret_hint: maskSecret(parsed.data.secret),
      created_by: session.userId,
      updated_by: session.userId
    });
  }
  await audit("integrations.create", "integrations", data.id, { kind: parsed.data.kind, provider: parsed.data.provider });
  revalidatePath("/app/configuracoes/integracoes");
  return { message: "Integracao criada." };
}

export async function createEmailAccount(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = emailAccountSchema.safeParse({
    integrationId: formData.get("integrationId"),
    name: formData.get("name"),
    emailAddress: formData.get("emailAddress"),
    senderName: formData.get("senderName") || undefined,
    provider: formData.get("provider"),
    departmentId: formData.get("departmentId") || undefined,
    defaultPriority: formData.get("defaultPriority") || "normal",
    signature: formData.get("signature") || undefined
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Conta de e-mail demo criada." };
  await requirePermission("email.manage");
  const supabase = await createClient();
  const { error } = await supabase.from("email_accounts").insert({
    tenant_id: session.tenantId,
    integration_id: parsed.data.integrationId,
    name: parsed.data.name,
    email_address: parsed.data.emailAddress,
    sender_name: parsed.data.senderName || null,
    provider: parsed.data.provider,
    department_id: parsed.data.departmentId || null,
    default_priority: parsed.data.defaultPriority,
    signature: parsed.data.signature || null,
    status: "active"
  });
  if (error) return { message: "Nao foi possivel criar a conta de e-mail." };
  revalidatePath("/app/configuracoes/integracoes/email");
  return { message: "Conta de e-mail criada." };
}

export async function createWhatsAppAccount(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = whatsappAccountSchema.safeParse({
    integrationId: formData.get("integrationId"),
    name: formData.get("name"),
    phoneNumber: formData.get("phoneNumber"),
    provider: formData.get("provider"),
    departmentId: formData.get("departmentId") || undefined,
    externalIdentifier: formData.get("externalIdentifier") || undefined,
    chatbotEnabled: formData.get("chatbotEnabled") === "on"
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Numero WhatsApp demo criado." };
  await requirePermission("whatsapp.manage");
  const supabase = await createClient();
  const { error } = await supabase.from("whatsapp_accounts").insert({
    tenant_id: session.tenantId,
    integration_id: parsed.data.integrationId,
    name: parsed.data.name,
    phone_number: parsed.data.phoneNumber,
    provider: parsed.data.provider,
    department_id: parsed.data.departmentId || null,
    external_identifier: parsed.data.externalIdentifier || null,
    chatbot_enabled: parsed.data.chatbotEnabled,
    status: "active"
  });
  if (error) return { message: "Nao foi possivel criar o numero." };
  revalidatePath("/app/configuracoes/integracoes/whatsapp");
  return { message: "Numero WhatsApp criado." };
}

export async function createOutgoingWebhook(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = outgoingWebhookSchema.safeParse({
    name: formData.get("name"),
    targetUrl: formData.get("targetUrl"),
    eventTypes: formData.get("eventTypes"),
    secret: formData.get("secret")
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Webhook demo criado." };
  await requirePermission("webhooks.manage");
  const url = validateExternalUrl(parsed.data.targetUrl);
  if (!url.valid) return { message: url.message };

  const supabase = await createClient();
  const { error } = await supabase.from("outgoing_webhooks").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    target_url: url.normalizedUrl,
    event_types: parsed.data.eventTypes.split(",").map((item) => item.trim()).filter(Boolean),
    secret_ciphertext: encryptSecret(parsed.data.secret),
    secret_hint: maskSecret(parsed.data.secret),
    status: "active",
    created_by: session.userId
  });
  if (error) return { message: "Nao foi possivel criar webhook." };
  revalidatePath("/app/configuracoes/integracoes/webhooks");
  return { message: "Webhook criado." };
}

export async function createApiKey(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = apiKeySchema.safeParse({
    name: formData.get("name"),
    scopes: formData.get("scopes"),
    rateLimitPerMinute: formData.get("rateLimitPerMinute") || 60
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Chave demo: ats_demo_key_visivel_uma_vez" };
  await requirePermission("api_keys.manage");
  const apiKey = generateApiKey();
  const supabase = await createClient();
  const { error } = await supabase.from("api_keys").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    public_prefix: apiKey.prefix,
    key_hash: apiKey.hash,
    scopes: parsed.data.scopes.split(",").map((scope) => scope.trim()).filter(Boolean),
    rate_limit_per_minute: parsed.data.rateLimitPerMinute,
    created_by: session.userId
  });
  if (error) return { message: "Nao foi possivel criar a API key." };
  await audit("api_keys.create", "api_keys", "00000000-0000-0000-0000-000000000000", { name: parsed.data.name, prefix: apiKey.prefix });
  revalidatePath("/app/configuracoes/integracoes/api");
  return { message: `Chave criada. Copie agora: ${apiKey.raw}` };
}

export async function createN8nConnection(_state: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = n8nSchema.safeParse({
    integrationId: formData.get("integrationId") || undefined,
    name: formData.get("name"),
    baseUrl: formData.get("baseUrl"),
    webhookBaseUrl: formData.get("webhookBaseUrl") || undefined,
    events: formData.get("events") || undefined,
    secret: formData.get("secret") || undefined
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Dados invalidos." };
  if (await hasDemoSession()) return { message: "Conexao n8n demo criada." };
  await requirePermission("n8n.manage");
  const baseUrl = validateExternalUrl(parsed.data.baseUrl);
  if (!baseUrl.valid) return { message: baseUrl.message };
  const webhookBaseUrl = parsed.data.webhookBaseUrl ? validateExternalUrl(parsed.data.webhookBaseUrl) : null;
  if (webhookBaseUrl && !webhookBaseUrl.valid) return { message: webhookBaseUrl.message };
  if (parsed.data.secret && !parsed.data.integrationId) {
    return { message: "Selecione uma integracao para salvar o segredo do n8n." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("n8n_connections").insert({
    tenant_id: session.tenantId,
    integration_id: parsed.data.integrationId || null,
    name: parsed.data.name,
    base_url: baseUrl.normalizedUrl,
    webhook_base_url: webhookBaseUrl?.normalizedUrl ?? null,
    events: (parsed.data.events ?? "").split(",").map((event) => event.trim()).filter(Boolean),
    status: "active",
    created_by: session.userId
  }).select("id").single();
  if (error || !data) return { message: "Nao foi possivel criar conexao n8n." };
  if (parsed.data.secret) {
    await supabase.from("integration_credentials").insert({
      tenant_id: session.tenantId,
      integration_id: parsed.data.integrationId,
      secret_kind: "n8n_api_key",
      secret_ciphertext: encryptSecret(parsed.data.secret),
      secret_hint: maskSecret(parsed.data.secret),
      created_by: session.userId,
      updated_by: session.userId
    });
  }
  revalidatePath("/app/configuracoes/integracoes/n8n");
  return { message: "Conexao n8n criada." };
}

export async function testIntegration(_state: ActionState, formData: FormData): Promise<ActionState> {
  const provider = String(formData.get("provider") ?? "internal");
  if (await hasDemoSession()) return { message: "Teste demo concluido com sucesso." };
  await requirePermission("integrations.test");
  const result = provider.startsWith("whatsapp")
    ? await createWhatsAppProvider(provider === "evolution_api" ? "evolution_api" : "whatsapp_cloud").testConnection()
    : await createEmailProvider(provider as never).testConnection();
  return { message: result.ok ? "Conexao validada." : result.error ?? "Falha no teste." };
}

function providerCapabilities(provider: string) {
  const capabilitiesByProvider: Record<string, string[]> = {
    resend: ["send", "webhook", "delivery_status"],
    sendgrid: ["send", "webhook", "delivery_status", "templates"],
    amazon_ses: ["send", "delivery_status"],
    smtp: ["send"],
    imap: ["receive", "sync"],
    gmail_oauth: ["send", "receive", "oauth", "sync"],
    microsoft_oauth: ["send", "receive", "oauth", "sync"],
    whatsapp_cloud: ["send", "receive", "templates", "status", "webhook"],
    evolution_api: ["send", "receive", "qr_code", "webhook"],
    custom_webhook: ["incoming", "outgoing", "hmac"],
    n8n: ["automation", "webhook"],
    internal: ["test"]
  };
  return { list: capabilitiesByProvider[provider] ?? [] };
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
    new_values: maskPayload(newValues)
  });
}
