import { Panel } from "@/components/ui/panel";
import { CheckoutForm } from "@/components/billing/billing-forms";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function PlansPage() {
  await requirePermission("billing.checkout");
  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("subscription_plans")
    .select("id, name, slug, description, monthly_price_cents, yearly_price_cents, currency, max_users, max_tickets_month, max_storage_mb, max_domains")
    .eq("is_public", true)
    .eq("status", "active")
    .is("deleted_at", null)
    .order("display_order");

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-medium text-primary">Assinatura</p>
        <h1 className="text-2xl font-semibold">Planos</h1>
      </div>
      <section className="grid gap-4 lg:grid-cols-3">
        {(plans ?? []).map((plan) => (
          <Panel key={plan.id} className="flex flex-col p-4">
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <p className="mt-1 min-h-10 text-sm text-muted-foreground">{plan.description}</p>
            <div className="mt-4">
              <p className="text-2xl font-semibold">{money(plan.monthly_price_cents, plan.currency)}<span className="text-sm font-normal text-muted-foreground">/mes</span></p>
              <p className="text-sm text-muted-foreground">{money(plan.yearly_price_cents, plan.currency)}/ano</p>
            </div>
            <ul className="my-4 space-y-2 text-sm text-muted-foreground">
              <li>{plan.max_users} usuarios</li>
              <li>{plan.max_tickets_month} tickets por mes</li>
              <li>{plan.max_storage_mb} MB storage</li>
              <li>{plan.max_domains} dominios</li>
            </ul>
            <div className="mt-auto"><CheckoutForm planId={plan.id} /></div>
          </Panel>
        ))}
      </section>
    </div>
  );
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}
