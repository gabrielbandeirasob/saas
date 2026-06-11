import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { CancelSubscriptionForm } from "@/components/billing/billing-forms";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function SubscriptionPage() {
  const session = await requireAppSession();
  await requirePermission("billing.view");
  const supabase = await createClient();
  const [{ data: subscription }, { data: usage }, { data: limits }] = await Promise.all([
    supabase.from("tenant_subscriptions").select("status, billing_cycle, amount_cents, currency, current_period_ends_at, cancel_at_period_end, subscription_plans(name)").eq("tenant_id", session.tenantId).is("deleted_at", null).maybeSingle(),
    supabase.from("tenant_usage_counters").select("metric, used_value").eq("tenant_id", session.tenantId).limit(8),
    supabase.from("tenant_limits").select("metric, allowed_value").eq("tenant_id", session.tenantId).limit(8)
  ]);
  const plan = Array.isArray(subscription?.subscription_plans) ? subscription?.subscription_plans[0] : subscription?.subscription_plans;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-primary">Assinatura</p>
        <h1 className="text-2xl font-semibold">Plano e cobranca</h1>
      </div>
      <section className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-4 lg:col-span-2">
          <h2 className="font-semibold">Plano atual</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
            <Info label="Plano" value={plan?.name ?? "Sem plano"} />
            <Info label="Status" value={subscription?.status ?? "-"} />
            <Info label="Ciclo" value={subscription?.billing_cycle ?? "-"} />
            <Info label="Proximo vencimento" value={date(subscription?.current_period_ends_at)} />
            <Info label="Valor" value={money(subscription?.amount_cents, subscription?.currency)} />
            <Info label="Cancelamento agendado" value={subscription?.cancel_at_period_end ? "sim" : "nao"} />
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/app/assinatura/planos">Ver planos</Link>
            <Link className="rounded-md border border-border px-4 py-2 text-sm font-medium" href="/app/assinatura/faturas">Faturas</Link>
          </div>
        </Panel>
        <Panel className="p-4">
          <h2 className="font-semibold">Cancelamento</h2>
          <div className="mt-4"><CancelSubscriptionForm /></div>
        </Panel>
      </section>
      <Panel className="p-4">
        <h2 className="font-semibold">Uso e limites</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(usage ?? []).map((item) => {
            const limit = limits?.find((limitItem) => limitItem.metric === item.metric);
            const allowed = Number(limit?.allowed_value ?? 0);
            const used = Number(item.used_value ?? 0);
            const percent = allowed > 0 ? Math.min(100, Math.round((used / allowed) * 100)) : 0;
            return (
              <div key={item.metric} className="rounded-md border border-border p-3">
                <div className="flex justify-between text-sm"><span className="font-medium">{item.metric}</span><span>{used}/{allowed || "sem limite"}</span></div>
                <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${percent}%` }} /></div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>;
}

function money(value?: number | null, currency = "BRL") {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}

function date(value?: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
