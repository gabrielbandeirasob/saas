import { notFound } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { ImpersonationForm, TenantStatusForm } from "@/components/saas-admin/saas-admin-forms";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";

export default async function SaasTenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSaasPermission("saas.tenants.view");
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: tenant }, { data: usage }, { data: limits }, { data: invoices }, { data: domains }, { data: integrations }] = await Promise.all([
    supabase.from("tenants").select("id, name, slug, status, financial_status, internal_notes, created_at, last_seen_at, tenant_subscriptions(status, billing_cycle, amount_cents, currency, current_period_ends_at, subscription_plans(name))").eq("id", id).single(),
    supabase.from("tenant_usage_counters").select("metric, used_value, updated_at").eq("tenant_id", id).order("metric"),
    supabase.from("tenant_limits").select("metric, allowed_value, source").eq("tenant_id", id).order("metric"),
    supabase.from("billing_invoices").select("invoice_number, status, net_amount_cents, currency, due_at").eq("tenant_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("tenant_domains").select("domain, domain_type, status, is_primary").eq("tenant_id", id).is("deleted_at", null),
    supabase.from("integrations").select("name, kind, provider, status").eq("tenant_id", id).is("deleted_at", null).limit(8)
  ]);
  if (!tenant) notFound();
  const subscription = Array.isArray(tenant.tenant_subscriptions)
    ? tenant.tenant_subscriptions[0]
    : tenant.tenant_subscriptions;
  const subscriptionPlan = Array.isArray(subscription?.subscription_plans)
    ? subscription?.subscription_plans[0]
    : subscription?.subscription_plans;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6">
        <p className="text-sm font-medium text-primary">Tenant</p>
        <h1 className="text-2xl font-semibold">{tenant.name}</h1>
        <p className="text-sm text-muted-foreground">{tenant.slug} · {tenant.status} · {tenant.financial_status}</p>
      </div>
      <section className="grid gap-4 lg:grid-cols-3">
        <Panel className="p-4 lg:col-span-2">
          <h2 className="font-semibold">Assinatura</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
            <Info label="Plano" value={subscriptionPlan?.name ?? "-"} />
            <Info label="Status" value={subscription?.status ?? "-"} />
            <Info label="Ciclo" value={subscription?.billing_cycle ?? "-"} />
            <Info label="Valor" value={formatMoney(subscription?.amount_cents, subscription?.currency)} />
          </dl>
        </Panel>
        <Panel className="p-4">
          <h2 className="font-semibold">Status e suporte</h2>
          <div className="mt-4 space-y-5">
            <TenantStatusForm tenantId={tenant.id} />
            <ImpersonationForm tenantId={tenant.id} />
          </div>
        </Panel>
      </section>
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <ListPanel title="Uso" rows={(usage ?? []).map((item) => [item.metric, String(item.used_value)])} />
        <ListPanel title="Limites" rows={(limits ?? []).map((item) => [item.metric, `${item.allowed_value ?? "sem limite"} (${item.source})`])} />
        <ListPanel title="Dominios" rows={(domains ?? []).map((item) => [item.domain, `${item.domain_type} · ${item.status}`])} />
        <ListPanel title="Integracoes" rows={(integrations ?? []).map((item) => [item.name, `${item.kind} · ${item.provider} · ${item.status}`])} />
        <ListPanel title="Faturas recentes" rows={(invoices ?? []).map((item) => [item.invoice_number, `${item.status} · ${formatMoney(item.net_amount_cents, item.currency)}`])} />
      </section>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function ListPanel({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <Panel className="p-4">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3 divide-y divide-border text-sm">
        {rows.length ? rows.map(([left, right]) => (
          <div key={`${left}-${right}`} className="flex justify-between gap-4 py-2">
            <span className="font-medium">{left}</span>
            <span className="text-right text-muted-foreground">{right}</span>
          </div>
        )) : <p className="py-2 text-muted-foreground">Sem registros.</p>}
      </div>
    </Panel>
  );
}

function formatMoney(value?: number | null, currency = "BRL") {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}
