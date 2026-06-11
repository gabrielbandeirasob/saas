import Link from "next/link";
import { Activity, Bot, KeyRound, Mail, Radio, Workflow } from "lucide-react";
import { IntegrationForm } from "@/components/integrations/integration-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoDepartments } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

const cards = [
  { href: "/app/configuracoes/integracoes/email", label: "E-mail", icon: Mail },
  { href: "/app/configuracoes/integracoes/whatsapp", label: "WhatsApp", icon: Radio },
  { href: "/app/configuracoes/integracoes/chatbot", label: "Chatbot", icon: Bot },
  { href: "/app/configuracoes/integracoes/webhooks", label: "Webhooks", icon: Workflow },
  { href: "/app/configuracoes/integracoes/api", label: "API", icon: KeyRound },
  { href: "/app/configuracoes/integracoes/n8n", label: "n8n", icon: Workflow },
  { href: "/app/configuracoes/integracoes/logs", label: "Logs", icon: Activity }
];

export default async function IntegrationsPage() {
  let departments = demoDepartments.map((department) => ({ id: department.id, label: department.name }));
  let integrations: Array<{ id: string; kind: string; provider: string; name: string; status: string; last_error: string | null }> = [];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: departmentRows }, { data: integrationRows }] = await Promise.all([
      supabase.from("departments").select("id, name").eq("is_active", true).order("name"),
      supabase.from("integrations").select("id, kind, provider, name, status, last_error").is("deleted_at", null).order("created_at", { ascending: false })
    ]);
    departments = (departmentRows ?? []).map((department) => ({ id: department.id, label: department.name }));
    integrations = integrationRows ?? [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Integracoes</h1>
        <p className="mt-1 text-sm text-muted-foreground">E-mail, WhatsApp, chatbot, webhooks, API publica e n8n.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link className="rounded-md border border-border bg-white p-4 text-sm transition hover:bg-muted" href={card.href} key={card.href}>
            <card.icon className="mb-3 text-primary" size={20} />
            <span className="font-medium">{card.label}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <Panel><IntegrationForm departments={departments} /></Panel>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Provedor</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Erro</th></tr></thead>
            <tbody>
              {integrations.map((integration) => (
                <tr className="border-b border-border last:border-0" key={integration.id}>
                  <td className="px-4 py-3 font-medium">{integration.name}</td>
                  <td className="px-4 py-3">{integration.kind}</td>
                  <td className="px-4 py-3">{integration.provider}</td>
                  <td className="px-4 py-3">{integration.status}</td>
                  <td className="px-4 py-3 text-muted-foreground">{integration.last_error ?? "-"}</td>
                </tr>
              ))}
              {integrations.length === 0 ? <tr><td className="px-4 py-6 text-center text-muted-foreground" colSpan={5}>Nenhuma integracao cadastrada.</td></tr> : null}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}
