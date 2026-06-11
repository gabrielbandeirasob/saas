import { N8nForm } from "@/components/integrations/integration-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function N8nPage() {
  let integrations = [{ id: "demo-n8n", label: "n8n demo" }];
  let connections: Array<{ id: string; name: string; base_url: string; status: string; events: string[] }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: integrationRows }, { data: connectionRows }] = await Promise.all([
      supabase.from("integrations").select("id, name").eq("kind", "n8n").is("deleted_at", null).order("name"),
      supabase.from("n8n_connections").select("id, name, base_url, status, events").order("created_at", { ascending: false })
    ]);
    integrations = (integrationRows ?? []).map((item) => ({ id: item.id, label: item.name }));
    connections = connectionRows ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <Panel><N8nForm integrations={integrations} /></Panel>
      <Panel className="space-y-3">{connections.map((item) => <div className="rounded-md border border-border p-3 text-sm" key={item.id}><p className="font-medium">{item.name}</p><p className="break-all text-muted-foreground">{item.base_url}</p><p className="mt-1 text-xs text-muted-foreground">{item.status} / {item.events.join(", ")}</p></div>)}{connections.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma conexao n8n.</p> : null}</Panel>
    </div>
  );
}
