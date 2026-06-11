import { Panel } from "@/components/ui/panel";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function BrandingPage() {
  const session = await requireAppSession();
  await requirePermission("branding.manage");
  const supabase = await createClient();
  const [{ data: settings }, { data: overrides }] = await Promise.all([
    supabase.from("tenant_settings").select("platform_name, logo_path, favicon_path, primary_color, secondary_color").eq("tenant_id", session.tenantId).single(),
    supabase.from("tenant_feature_overrides").select("feature_code, enabled, reason").eq("tenant_id", session.tenantId)
  ]);
  const whiteLabel = overrides?.find((item) => item.feature_code === "white_label");

  return (
    <div>
      <div className="mb-6"><p className="text-sm font-medium text-primary">Configuracoes</p><h1 className="text-2xl font-semibold">Marca e white-label</h1></div>
      <Panel className="p-4">
        <dl className="grid gap-4 md:grid-cols-2 text-sm">
          <Info label="Nome da plataforma" value={settings?.platform_name ?? "Atende SaaS"} />
          <Info label="Logo" value={settings?.logo_path ?? "-"} />
          <Info label="Favicon" value={settings?.favicon_path ?? "-"} />
          <Info label="Cor primaria" value={settings?.primary_color ?? "-"} />
          <Info label="Cor secundaria" value={settings?.secondary_color ?? "-"} />
          <Info label="White-label" value={whiteLabel?.enabled ? "habilitado por override" : "controlado pelo plano"} />
        </dl>
      </Panel>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>;
}
