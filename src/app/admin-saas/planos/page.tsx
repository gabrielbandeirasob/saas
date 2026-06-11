import { Panel } from "@/components/ui/panel";
import { PlanForm } from "@/components/saas-admin/saas-admin-forms";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";

export default async function SaasPlansPage() {
  await requireSaasPermission("saas.plans.view");
  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("subscription_plans")
    .select("id, name, slug, status, monthly_price_cents, yearly_price_cents, currency, max_users, max_tickets_month, is_public")
    .is("deleted_at", null)
    .order("display_order");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <Header title="Planos" description="Planos comerciais, precos e limites calculados no servidor." />
      <section className="grid gap-4 lg:grid-cols-[1fr_420px]">
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-border bg-muted/70 text-left">
              <tr><th className="px-4 py-3">Plano</th><th className="px-4 py-3">Mensal</th><th className="px-4 py-3">Anual</th><th className="px-4 py-3">Usuarios</th><th className="px-4 py-3">Tickets/mes</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody>
              {(plans ?? []).map((plan) => (
                <tr key={plan.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3"><span className="font-medium">{plan.name}</span><p className="text-xs text-muted-foreground">{plan.slug}</p></td>
                  <td className="px-4 py-3">{money(plan.monthly_price_cents, plan.currency)}</td>
                  <td className="px-4 py-3">{money(plan.yearly_price_cents, plan.currency)}</td>
                  <td className="px-4 py-3">{plan.max_users}</td>
                  <td className="px-4 py-3">{plan.max_tickets_month}</td>
                  <td className="px-4 py-3">{plan.status}{plan.is_public ? "" : " · interno"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel className="p-4">
          <h2 className="font-semibold">Novo plano</h2>
          <div className="mt-4"><PlanForm /></div>
        </Panel>
      </section>
    </main>
  );
}

function Header({ title, description }: { title: string; description: string }) {
  return <div className="mb-6"><p className="text-sm font-medium text-primary">Admin SaaS</p><h1 className="text-2xl font-semibold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>;
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}
