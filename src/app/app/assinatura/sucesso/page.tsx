import Link from "next/link";
import { Panel } from "@/components/ui/panel";

export default function Page() {
  return <Status title="Pagamento aprovado" description="Recebemos a confirmacao do gateway. A assinatura sera conciliada pelo webhook financeiro." />;
}

function Status({ title, description }: { title: string; description: string }) {
  return <Panel className="p-6"><h1 className="text-2xl font-semibold">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{description}</p><Link className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/app/assinatura">Voltar</Link></Panel>;
}
