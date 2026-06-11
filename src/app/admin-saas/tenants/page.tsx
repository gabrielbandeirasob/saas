import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { TenantStatusForm } from "@/components/saas-admin/saas-admin-forms";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";

export default async function SaasTenantsPage() {
  await requireSaasPermission("saas.tenants.view");
  const supabase = await createClient();
  const { data: tenants } = await supabase
    .from("tenants")
    .select("id, name, slug, status, financial_status, created_at, last_seen_at, subscription_plans(name)")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <Header title="Tenants" description="Gestao de empresas, status financeiro, plano e acesso administrativo." />
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="border-b border-border bg-muted/70 text-left">
            <tr>
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Financeiro</th>
              <th className="px-4 py-3">Plano</th>
              <th className="px-4 py-3">Criado</th>
              <th className="px-4 py-3">Acao</th>
            </tr>
          </thead>
          <tbody>
            {(tenants ?? []).map((tenant) => {
              const plan = Array.isArray(tenant.subscription_plans) ? tenant.subscription_plans[0] : tenant.subscription_plans;
              return (
                <tr key={tenant.id} className="border-b border-border align-top last:border-0">
                  <td className="px-4 py-3">
                    <Link className="font-medium text-primary" href={`/admin-saas/tenants/${tenant.id}`}>{tenant.name}</Link>
                    <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                  </td>
                  <td className="px-4 py-3">{tenant.status}</td>
                  <td className="px-4 py-3">{tenant.financial_status}</td>
                  <td className="px-4 py-3">{plan?.name ?? "-"}</td>
                  <td className="px-4 py-3">{new Date(tenant.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className="px-4 py-3"><TenantStatusForm tenantId={tenant.id} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </main>
  );
}

function Header({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6">
      <p className="text-sm font-medium text-primary">Admin SaaS</p>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
