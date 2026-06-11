import { ApiKeyForm } from "@/components/integrations/integration-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function ApiIntegrationsPage() {
  let keys: Array<{ id: string; name: string; public_prefix: string; scopes: string[]; status: string; last_used_at: string | null }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("api_keys").select("id, name, public_prefix, scopes, status, last_used_at").order("created_at", { ascending: false });
    keys = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <Panel><ApiKeyForm /></Panel>
      <Panel className="space-y-3">
        <p className="text-sm text-muted-foreground">OpenAPI: <a className="text-primary hover:underline" href="/api/v1/openapi">/api/v1/openapi</a></p>
        {keys.map((key) => <div className="rounded-md border border-border p-3 text-sm" key={key.id}><p className="font-medium">{key.name}</p><p className="text-muted-foreground">{key.public_prefix}... / {key.status}</p><p className="mt-1 text-xs text-muted-foreground">{key.scopes.join(", ")}</p></div>)}
        {keys.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma API key cadastrada.</p> : null}
      </Panel>
    </div>
  );
}
