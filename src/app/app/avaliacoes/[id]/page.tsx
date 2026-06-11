import Link from "next/link";
import { Panel } from "@/components/ui/panel";

type PageProps = { params: Promise<{ id: string }> };

export default async function PerformanceCycleDetailPage({ params }: PageProps) {
  const { id } = await params;
  return (
    <div className="space-y-4">
      <Link className="text-sm text-primary hover:underline" href="/app/avaliacoes">Voltar</Link>
      <Panel>
        <h1 className="text-2xl font-semibold">Ciclo de avaliacao</h1>
        <p className="mt-2 text-sm text-muted-foreground">ID: {id}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-md bg-muted p-3"><p className="text-sm font-medium">Autoavaliacao</p><p className="text-xs text-muted-foreground">Rascunho</p></div>
          <div className="rounded-md bg-muted p-3"><p className="text-sm font-medium">Gestor</p><p className="text-xs text-muted-foreground">Pendente</p></div>
          <div className="rounded-md bg-muted p-3"><p className="text-sm font-medium">Resultado</p><p className="text-xs text-muted-foreground">Oculto ate liberacao</p></div>
        </div>
      </Panel>
    </div>
  );
}
