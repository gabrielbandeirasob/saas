import Link from "next/link";
import { CustomerLoginForm } from "@/components/portal/customer-auth-forms";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function PortalLoginPage({ params }: PageProps) {
  const { tenantSlug } = await params;

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <Link className="text-sm text-primary hover:underline" href={`/portal/${tenantSlug}`}>
          Voltar ao portal
        </Link>
        <CustomerLoginForm tenantSlug={tenantSlug} />
        <div className="flex flex-wrap gap-4 text-sm">
          <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/cadastro`}>
            Criar conta
          </Link>
          <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/recuperar-senha`}>
            Esqueci minha senha
          </Link>
          <Link className="text-primary hover:underline" href={`/portal/${tenantSlug}/chamados`}>
            Meus chamados
          </Link>
        </div>
      </div>
    </main>
  );
}
