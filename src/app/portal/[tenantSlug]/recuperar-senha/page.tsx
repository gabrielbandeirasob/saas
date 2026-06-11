import Link from "next/link";
import { CustomerResetForm } from "@/components/portal/customer-auth-forms";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function PortalResetPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}/login`}>
          Voltar ao login
        </Link>
        <CustomerResetForm tenantSlug={tenantSlug} />
      </div>
    </main>
  );
}
