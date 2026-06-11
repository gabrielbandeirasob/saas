import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authenticateApiKey, logApiRequest } from "@/lib/api/auth";
import { hashPayload } from "@/lib/integrations/security";
import { createAdminClient } from "@/lib/supabase/admin";

const createTicketSchema = z.object({
  subject: z.string().min(3).max(200),
  description: z.string().max(5000).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  department_id: z.string().uuid().optional(),
  contact_name: z.string().min(2).max(160),
  contact_email: z.string().email().optional()
});

export async function GET(request: Request) {
  const startedAt = Date.now();
  const auth = await authenticateApiKey(request, "tickets:read");
  if ("error" in auth) return apiError("UNAUTHORIZED", auth.error, auth.status);

  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 25), 100);
  const cursor = url.searchParams.get("cursor");
  const supabase = createAdminClient();
  let query = supabase
    .from("tickets")
    .select("id, protocol, subject, status, priority, channel, department_id, assigned_to, created_at, updated_at")
    .eq("tenant_id", auth.tenantId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit + 1);
  if (cursor) query = query.lt("created_at", cursor);

  const { data, error } = await query;
  if (error) {
    await logApiRequest({ context: auth, method: "GET", path: "/api/v1/tickets", statusCode: 500, errorCode: "DATABASE_ERROR", startedAt });
    return apiError("DATABASE_ERROR", "Nao foi possivel consultar tickets.", 500, [], auth.requestId);
  }
  const rows = data ?? [];
  const nextCursor = rows.length > limit ? rows[limit - 1].created_at : null;
  await logApiRequest({ context: auth, method: "GET", path: "/api/v1/tickets", statusCode: 200, startedAt });
  return apiSuccess(rows.slice(0, limit), { request_id: auth.requestId, next_cursor: nextCursor });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const auth = await authenticateApiKey(request, "tickets:write");
  if ("error" in auth) return apiError("UNAUTHORIZED", auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    await logApiRequest({ context: auth, method: "POST", path: "/api/v1/tickets", statusCode: 422, errorCode: "VALIDATION_ERROR", startedAt });
    return apiError("VALIDATION_ERROR", "Dados invalidos.", 422, parsed.error.issues, auth.requestId);
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  const payloadHash = hashPayload(parsed.data);
  const supabase = createAdminClient();
  if (idempotencyKey) {
    const { data: existing } = await supabase
      .from("idempotency_keys")
      .select("payload_hash, response_body, status_code")
      .eq("tenant_id", auth.tenantId)
      .eq("api_key_id", auth.apiKeyId)
      .eq("key", idempotencyKey)
      .maybeSingle();
    if (existing) {
      if (existing.payload_hash !== payloadHash) return apiError("IDEMPOTENCY_CONFLICT", "Payload diferente para a mesma chave.", 409, [], auth.requestId);
      return apiSuccess(existing.response_body, { request_id: auth.requestId, idempotent_replay: true }, existing.status_code ?? 200);
    }
  }

  const protocol = `ATD-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data: contact } = await supabase.from("contacts").insert({
    tenant_id: auth.tenantId,
    full_name: parsed.data.contact_name,
    email: parsed.data.contact_email ?? null
  }).select("id").single();

  const { data: ticket, error } = await supabase.from("tickets").insert({
    tenant_id: auth.tenantId,
    protocol,
    subject: parsed.data.subject,
    description: parsed.data.description ?? null,
    priority: parsed.data.priority,
    channel: "manual",
    contact_id: contact?.id ?? null,
    department_id: parsed.data.department_id ?? null,
    last_message_at: new Date().toISOString()
  }).select("id, protocol, subject, status, priority").single();

  if (error || !ticket) {
    await logApiRequest({ context: auth, method: "POST", path: "/api/v1/tickets", statusCode: 500, payloadHash, errorCode: "DATABASE_ERROR", startedAt });
    return apiError("DATABASE_ERROR", "Nao foi possivel criar ticket.", 500, [], auth.requestId);
  }

  if (idempotencyKey) {
    await supabase.from("idempotency_keys").insert({
      tenant_id: auth.tenantId,
      api_key_id: auth.apiKeyId,
      key: idempotencyKey,
      payload_hash: payloadHash,
      response_body: ticket,
      status_code: 201,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });
  }
  await logApiRequest({ context: auth, method: "POST", path: "/api/v1/tickets", statusCode: 201, idempotencyKey, payloadHash, startedAt });
  return apiSuccess(ticket, { request_id: auth.requestId }, 201);
}
