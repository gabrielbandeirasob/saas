import Link from "next/link";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function OmbudsmanPortalPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-8 px-4 py-8">
        <div>
          <p className="text-sm font-semibold text-primary">Ouvidoria</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold sm:text-5xl">
            Canal seguro para manifestacoes
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Registre reclamacoes, elogios, denuncias ou solicitacoes sensiveis para tratamento prioritario.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 font-medium text-primary-foreground"
              href={`/ouvidoria/${tenantSlug}/nova`}
            >
              Registrar manifestacao
            </Link>
            <Link
              className="inline-flex h-10 items-center rounded-md border border-border px-4 font-medium"
              href={`/ouvidoria/${tenantSlug}/acompanhar`}
            >
              Acompanhar manifestacao
            </Link>
            <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}`}>
              Voltar ao portal do cliente
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
