import Link from "next/link";
import { Activity, Building2, CreditCard, FileClock, HeartPulse, Layers3, Receipt, ShieldCheck } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";

const links = [
  { href: "/admin-saas/tenants", label: "Tenants", icon: Building2 },
  { href: "/admin-saas/planos", label: "Planos", icon: Layers3 },
  { href: "/admin-saas/assinaturas", label: "Assinaturas", icon: CreditCard },
  { href: "/admin-saas/faturas", label: "Faturas", icon: Receipt },
  { href: "/admin-saas/uso", label: "Uso", icon: Activity },
  { href: "/admin-saas/logs", label: "Logs", icon: FileClock },
  { href: "/admin-saas/saude", label: "Saude", icon: HeartPulse },
  { href: "/admin-saas/auditoria", label: "Auditoria", icon: ShieldCheck }
];

export default async function AdminSaasPage() {
  await requireSaasPermission("saas.tenants.view");
  const supabase = await createClient();
  const [{ count: tenants }, { count: subscriptions }, { count: invoices }, { data: health }] = await Promise.all([
    supabase.from("tenants").select("id", { count: "exact", head: true }),
    supabase.from("tenant_subscriptions").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("billing_invoices").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("platform_health_snapshots").select("status, snapshot_at").order("snapshot_at", { ascending: false }).limit(1).maybeSingle()
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Atende SaaS</p>
          <h1 className="text-2xl font-semibold">Administracao SaaS</h1>
        </div>
        <p className="text-sm text-muted-foreground">Area isolada para superadministradores com RLS e permissoes `saas.*`.</p>
      </div>
      <section className="grid gap-4 md:grid-cols-4">
        <Metric label="Tenants" value={tenants ?? 0} />
        <Metric label="Assinaturas" value={subscriptions ?? 0} />
        <Metric label="Faturas" value={invoices ?? 0} />
        <Metric label="Saude" value={health?.status ?? "sem snapshot"} />
      </section>
      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-md border border-border bg-white p-4 transition hover:border-primary">
            <item.icon className="mb-3 text-primary" size={22} />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <Panel className="p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </Panel>
  );
}
