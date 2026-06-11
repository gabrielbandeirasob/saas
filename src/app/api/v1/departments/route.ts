import { authenticateApiKey, logApiRequest } from "@/lib/api/auth";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const startedAt = Date.now();
  const auth = await authenticateApiKey(request, "departments:read");
  if ("error" in auth) return apiError("UNAUTHORIZED", auth.error, auth.status);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("departments")
    .select("id, name, description, email, is_active")
    .eq("tenant_id", auth.tenantId)
    .eq("is_active", true)
    .order("name");
  if (error) {
    await logApiRequest({ context: auth, method: "GET", path: "/api/v1/departments", statusCode: 500, errorCode: "DATABASE_ERROR", startedAt });
    return apiError("DATABASE_ERROR", "Nao foi possivel consultar departamentos.", 500, [], auth.requestId);
  }
  await logApiRequest({ context: auth, method: "GET", path: "/api/v1/departments", statusCode: 200, startedAt });
  return apiSuccess(data ?? [], { request_id: auth.requestId });
}
