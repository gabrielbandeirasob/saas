import { WebhookForm } from "@/components/integrations/integration-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function WebhooksPage() {
  let webhooks: Array<{ id: string; name: string; target_url: string; status: string; event_types: string[] }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("outgoing_webhooks").select("id, name, target_url, status, event_types").is("deleted_at", null).order("created_at", { ascending: false });
    webhooks = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <Panel><WebhookForm /></Panel>
      <Panel className="space-y-3">{webhooks.map((webhook) => <div className="rounded-md border border-border p-3 text-sm" key={webhook.id}><p className="font-medium">{webhook.name}</p><p className="break-all text-muted-foreground">{webhook.target_url}</p><p className="mt-1 text-xs text-muted-foreground">{webhook.status} / {webhook.event_types.join(", ")}</p></div>)}{webhooks.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum webhook cadastrado.</p> : null}</Panel>
    </div>
  );
}
