import Link from "next/link";
import { Panel } from "@/components/ui/panel";

const settings = [
  { href: "/app/configuracoes/usuarios", label: "Usuarios" },
  { href: "/app/configuracoes/perfis", label: "Perfis" },
  { href: "/app/departamentos", label: "Departamentos" },
  { href: "/app/configuracoes/portal-cliente", label: "Portal do cliente" },
  { href: "/app/configuracoes/ouvidoria", label: "Ouvidoria" },
  { href: "/app/configuracoes/satisfacao", label: "Satisfacao" },
  { href: "/app/configuracoes/personalizacao", label: "Personalizacao" }
];

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Configuracoes</h1>
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
        {settings.map((setting) => (
          <Link key={setting.href} href={setting.href}>
            <Panel className="transition hover:border-primary">
              <h2 className="font-semibold">{setting.label}</h2>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}
