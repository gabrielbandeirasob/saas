import { WhatsAppAccountForm } from "@/components/integrations/integration-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoDepartments } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

export default async function WhatsAppIntegrationsPage() {
  let integrations = [{ id: "demo-whatsapp", label: "WhatsApp Cloud demo" }];
  let departments = demoDepartments.map((department) => ({ id: department.id, label: department.name }));
  let accounts: Array<{ id: string; name: string; phone_number: string; provider: string; status: string; chatbot_enabled: boolean }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: integrationRows }, { data: departmentRows }, { data: accountRows }] = await Promise.all([
      supabase.from("integrations").select("id, name").eq("kind", "whatsapp").is("deleted_at", null).order("name"),
      supabase.from("departments").select("id, name").eq("is_active", true).order("name"),
      supabase.from("whatsapp_accounts").select("id, name, phone_number, provider, status, chatbot_enabled").is("deleted_at", null).order("created_at", { ascending: false })
    ]);
    integrations = (integrationRows ?? []).map((item) => ({ id: item.id, label: item.name }));
    departments = (departmentRows ?? []).map((item) => ({ id: item.id, label: item.name }));
    accounts = accountRows ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <Panel><WhatsAppAccountForm departments={departments} integrations={integrations} /></Panel>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Numero</th><th className="px-4 py-3">Telefone</th><th className="px-4 py-3">Provedor</th><th className="px-4 py-3">Chatbot</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>{accounts.map((account) => <tr className="border-b border-border last:border-0" key={account.id}><td className="px-4 py-3 font-medium">{account.name}</td><td className="px-4 py-3">{account.phone_number}</td><td className="px-4 py-3">{account.provider}</td><td className="px-4 py-3">{account.chatbot_enabled ? "ativo" : "inativo"}</td><td className="px-4 py-3">{account.status}</td></tr>)}</tbody>
        </table>
      </Panel>
    </div>
  );
}
