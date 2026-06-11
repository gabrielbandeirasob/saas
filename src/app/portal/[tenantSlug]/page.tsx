import Link from "next/link";
import { ExternalTicketForm } from "@/components/portal/external-ticket-form";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function CustomerPortalPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto grid min-h-screen max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_420px] lg:items-center">
        <div>
          <p className="text-sm font-semibold text-primary">Atende SaaS</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold sm:text-5xl">
            Portal do cliente
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Abra uma solicitacao, receba um protocolo e acompanhe o andamento do atendimento.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/login`}>
              Entrar
            </Link>
            <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/cadastro`}>
              Criar conta
            </Link>
            <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/chamados`}>
              Meus chamados
            </Link>
            <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/acompanhar`}>
              Acompanhar protocolo
            </Link>
            <Link className="text-primary hover:underline" href={`/ouvidoria/${tenantSlug}`}>
              Portal de ouvidoria
            </Link>
          </div>
        </div>
        <ExternalTicketForm tenantSlug={tenantSlug} />
      </section>
    </main>
  );
}
