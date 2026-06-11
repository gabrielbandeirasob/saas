import Link from "next/link";

type PageProps = {
  params: Promise<{ tenantSlug: string; protocolo: string }>;
};

export default async function OmbudsmanCaseShortcutPage({ params }: PageProps) {
  const { tenantSlug, protocolo } = await params;

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-2xl">
        <Link className="text-sm text-primary hover:underline" href={`/ouvidoria/${tenantSlug}/acompanhar?protocol=${encodeURIComponent(protocolo)}`}>
          Acompanhar com codigo
        </Link>
      </div>
    </main>
  );
}
