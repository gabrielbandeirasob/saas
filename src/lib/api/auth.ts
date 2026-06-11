import { createAdminClient } from "@/lib/supabase/admin";
import { hashApiKey } from "@/lib/integrations/security";

export type ApiKeyContext = {
  tenantId: string;
  apiKeyId: string;
  scopes: string[];
  requestId: string;
};

export async function authenticateApiKey(request: Request, requiredScope: string): Promise<ApiKeyContext | { error: string; status: number }> {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const authorization = request.headers.get("authorization") ?? "";
  const apiKey = authorization.toLowerCase().startsWith("bearer ") ? authorization.slice(7).trim() : request.headers.get("x-api-key");
  if (!apiKey) return { error: "API key ausente.", status: 401 };

  const supabase = createAdminClient();
  const hash = hashApiKey(apiKey);
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, tenant_id, scopes, status, expires_at")
    .eq("key_hash", hash)
    .maybeSingle();

  if (error || !data || data.status !== "active") return { error: "API key invalida.", status: 401 };
  if (data.expires_at && new Date(data.expires_at) <= new Date()) return { error: "API key expirada.", status: 401 };
  const scopes = (data.scopes ?? []) as string[];
  if (!scopes.includes(requiredScope)) return { error: "Escopo insuficiente.", status: 403 };

  await supabase
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return { tenantId: data.tenant_id, apiKeyId: data.id, scopes, requestId };
}

export async function logApiRequest(input: {
  context?: ApiKeyContext;
  method: string;
  path: string;
  statusCode: number;
  idempotencyKey?: string | null;
  payloadHash?: string | null;
  errorCode?: string | null;
  startedAt: number;
}) {
  if (!input.context) return;
  const supabase = createAdminClient();
  await supabase.from("api_requests").insert({
    tenant_id: input.context.tenantId,
    api_key_id: input.context.apiKeyId,
    request_id: input.context.requestId,
    method: input.method,
    path: input.path,
    status_code: input.statusCode,
    idempotency_key: input.idempotencyKey ?? null,
    payload_hash: input.payloadHash ?? null,
    duration_ms: Date.now() - input.startedAt,
    error_code: input.errorCode ?? null
  });
}
