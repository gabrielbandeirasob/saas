import Link from "next/link";
import { Panel } from "@/components/ui/panel";

export default function Page() {
  return (
    <Panel className="p-6">
      <h1 className="text-2xl font-semibold">Pagamento nao concluido</h1>
      <p className="mt-2 text-sm text-muted-foreground">O gateway retornou falha ou cancelamento. Nenhum dado foi apagado.</p>
      <Link className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/app/assinatura/planos">Tentar novamente</Link>
    </Panel>
  );
}
