import Link from "next/link";
import { Search } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { trackOmbudsmanCaseByProtocol } from "@/server/actions/portal";

type PageProps = {
  params: Promise<{ tenantSlug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function TrackOmbudsmanCasePage({ params, searchParams }: PageProps) {
  const { tenantSlug } = await params;
  const query = (await searchParams) ?? {};
  const protocol = getParam(query, "protocol") ?? "";
  const secret = getParam(query, "secret") ?? "";
  const ombudsmanCase = protocol && secret
    ? await trackOmbudsmanCaseByProtocol({ tenantSlug, protocol, secret })
    : null;

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <Link className="text-sm text-primary hover:underline" href={`/ouvidoria/${tenantSlug}`}>
            Voltar para ouvidoria
          </Link>
          <h1 className="mt-3 text-3xl font-semibold">Acompanhar manifestacao</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use o protocolo e o codigo recebido no registro.
          </p>
        </div>
        <Panel>
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto]" action={`/ouvidoria/${tenantSlug}/acompanhar`}>
            <input
              className="h-10 rounded-md border border-border px-3 text-sm outline-none focus:border-primary"
              name="protocol"
              placeholder="Protocolo"
              defaultValue={protocol}
            />
            <input
              className="h-10 rounded-md border border-border px-3 text-sm outline-none focus:border-primary"
              name="secret"
              placeholder="Codigo"
              defaultValue={secret}
            />
            <button className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              <Search size={16} />
              Buscar
            </button>
          </form>
        </Panel>
        {protocol || secret ? (
          ombudsmanCase ? (
            <Panel>
              <p className="text-sm font-medium text-primary">{ombudsmanCase.protocol}</p>
              <h2 className="mt-2 text-xl font-semibold">{ombudsmanCase.subject}</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>{ombudsmanCase.status}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Tipo</dt>
                  <dd>{ombudsmanCase.type}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Identificacao</dt>
                  <dd>{ombudsmanCase.visibility}</dd>
                </div>
              </dl>
            </Panel>
          ) : (
            <Panel>
              <p className="text-sm text-muted-foreground">
                Nao encontramos uma manifestacao com esses dados.
              </p>
            </Panel>
          )
        ) : null}
      </div>
    </main>
  );
}
