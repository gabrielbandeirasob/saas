import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerProfileForm } from "@/components/portal/customer-auth-forms";
import { Panel } from "@/components/ui/panel";
import { isDemoAuthEnabled } from "@/lib/demo/auth";
import { getPortalSession } from "@/lib/portal/session";
import { createAdminClient } from "@/lib/supabase/admin";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function CustomerProfilePage({ params }: PageProps) {
  const { tenantSlug } = await params;
  const session = await getPortalSession(tenantSlug);
  if (!session) redirect(`/portal/${tenantSlug}/login`);

  let profile = { full_name: "Cliente Demo", email: session.email, phone: "" };
  if (!isDemoAuthEnabled()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("portal_customers")
      .select("full_name, email, phone")
      .eq("tenant_id", session.tenantId)
      .eq("id", session.customerId)
      .single();
    if (data) profile = data;
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}/chamados`}>
          Voltar para chamados
        </Link>
        <Panel>
          <p className="text-sm text-muted-foreground">E-mail</p>
          <p className="font-medium">{profile.email}</p>
        </Panel>
        <CustomerProfileForm fullName={profile.full_name} phone={profile.phone} />
      </div>
    </main>
  );
}
