import { Bot } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function ChatbotPage() {
  let flows: Array<{ id: string; name: string; channel: string | null; is_active: boolean; fallback_message: string | null }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("chatbot_flows").select("id, name, channel, is_active, fallback_message").is("deleted_at", null).order("created_at", { ascending: false });
    flows = data ?? [];
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Chatbot</h1>
        <p className="mt-1 text-sm text-muted-foreground">Estrutura de fluxos, blocos, sessoes e transferencia humana preparada para WhatsApp e webhooks.</p>
      </div>
      <Panel className="space-y-3">
        {flows.map((flow) => <div className="rounded-md border border-border p-3 text-sm" key={flow.id}><div className="flex items-center gap-2"><Bot size={16} className="text-primary" /><p className="font-medium">{flow.name}</p></div><p className="mt-1 text-muted-foreground">{flow.channel ?? "todos canais"} / {flow.is_active ? "ativo" : "inativo"}</p></div>)}
        {flows.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum fluxo criado ainda. A base de blocos e sessoes ja esta disponivel na migration 009.</p> : null}
      </Panel>
    </div>
  );
}
