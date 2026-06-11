import Link from "next/link";
import { OmbudsmanCaseForm } from "@/components/portal/ombudsman-case-form";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function NewOmbudsmanCasePage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link className="text-sm text-primary hover:underline" href={`/ouvidoria/${tenantSlug}`}>
          Voltar para ouvidoria
        </Link>
        <OmbudsmanCaseForm tenantSlug={tenantSlug} />
      </div>
    </main>
  );
}
