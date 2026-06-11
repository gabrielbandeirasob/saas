import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalTicketForm } from "@/components/portal/external-ticket-form";
import { getPortalSession } from "@/lib/portal/session";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function NewCustomerTicketPage({ params }: PageProps) {
  const { tenantSlug } = await params;
  const session = await getPortalSession(tenantSlug);
  if (!session) redirect(`/portal/${tenantSlug}/login`);

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}/chamados`}>
          Voltar para chamados
        </Link>
        <ExternalTicketForm tenantSlug={tenantSlug} />
      </div>
    </main>
  );
}
