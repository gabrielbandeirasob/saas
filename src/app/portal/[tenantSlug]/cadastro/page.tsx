import Link from "next/link";
import { CustomerRegisterForm } from "@/components/portal/customer-auth-forms";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function PortalRegisterPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}/login`}>
          Ja tenho conta
        </Link>
        <CustomerRegisterForm tenantSlug={tenantSlug} />
      </div>
    </main>
  );
}
