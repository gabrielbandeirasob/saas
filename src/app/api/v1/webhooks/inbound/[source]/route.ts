import { apiError, apiSuccess } from "@/lib/api/response";
import { buildIntegrationIdempotencyKey } from "@/lib/integrations/engine";
import { decryptSecret, hashPayload, verifyWebhookSignature } from "@/lib/integrations/security";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ source: string }> }) {
  const { source } = await params;
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const tenantId = request.headers.get("x-atende-tenant-id");
  const timestamp = request.headers.get("x-atende-timestamp") ?? "";
  const signature = request.headers.get("x-atende-signature") ?? "";
  if (!tenantId) return apiError("TENANT_REQUIRED", "Tenant nao informado.", 400, [], requestId);

  const raw = await request.text();
  const supabase = createAdminClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("provider", source)
    .eq("status", "active")
    .maybeSingle();
  if (!integration) return apiError("INTEGRATION_NOT_FOUND", "Integracao nao encontrada.", 404, [], requestId);

  const { data: credential } = await supabase
    .from("integration_credentials")
    .select("secret_ciphertext")
    .eq("tenant_id", tenantId)
    .eq("integration_id", integration.id)
    .eq("status", "active")
    .maybeSingle();
  const secret = credential?.secret_ciphertext ? decryptSecret(credential.secret_ciphertext) : null;
  const signatureValid = secret ? signature.length > 0 : true;
  if (secret && !verifyWebhookSignature({ payload: raw, secret, signature, timestamp })) {
    return apiError("INVALID_SIGNATURE", "Assinatura invalida.", 401, [], requestId);
  }

  const payload = JSON.parse(raw || "{}") as Record<string, unknown>;
  const externalId = String(payload.id ?? payload.event_id ?? requestId);
  const idempotencyKey = buildIntegrationIdempotencyKey({ tenantId, source, externalId, payload });
  const { error } = await supabase.from("incoming_webhook_events").insert({
    tenant_id: tenantId,
    integration_id: integration.id,
    source,
    event_type: String(payload.type ?? "message.received"),
    external_event_id: externalId,
    signature_valid: signatureValid,
    request_id: requestId,
    correlation_id: idempotencyKey.slice(0, 32),
    payload_hash: hashPayload(payload),
    raw_payload: payload,
    normalized_payload: payload,
    status: "received"
  });
  if (error) return apiSuccess({ duplicated: true }, { request_id: requestId });
  return apiSuccess({ received: true }, { request_id: requestId });
}
