import { LogOut } from "lucide-react";
import { logout } from "@/server/actions/auth";
import type { AppSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { NavLink, type AppNavItem } from "@/components/app-shell/nav-link";

const navItems: AppNavItem[] = [
  { href: "/app/dashboard", label: "Dashboard", icon: "gauge" },
  { href: "/app/tickets", label: "Tickets", icon: "inbox" },
  { href: "/app/chat", label: "Chat", icon: "message" },
  { href: "/app/equipe", label: "Equipe", icon: "userCheck" },
  { href: "/app/ponto", label: "Ponto", icon: "clipboard" },
  { href: "/app/metas", label: "Metas", icon: "goal" },
  { href: "/app/avaliacoes", label: "Avaliacoes", icon: "star" },
  { href: "/app/sla", label: "SLA", icon: "timer" },
  { href: "/app/relatorios", label: "Relatorios", icon: "fileChart" },
  { href: "/app/assinatura", label: "Assinatura", icon: "creditCard" },
  { href: "/app/departamentos", label: "Departamentos", icon: "building" },
  { href: "/app/configuracoes/integracoes", label: "Integracoes", icon: "plug" },
  { href: "/app/configuracoes/dominio", label: "Dominio", icon: "building" },
  { href: "/app/configuracoes/marca", label: "Marca", icon: "paintbrush" },
  { href: "/app/configuracoes/usuarios", label: "Usuarios", icon: "users" },
  { href: "/app/configuracoes/perfis", label: "Perfis", icon: "key" },
  { href: "/app/configuracoes", label: "Configuracoes", icon: "settings" }
];

export function AppShell({
  session,
  children
}: {
  session: AppSession;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-border bg-white lg:block">
        <div className="border-b border-border p-5">
          <p className="text-sm font-semibold text-primary">Atende SaaS</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">{session.tenantName}</p>
        </div>
        <nav className="space-y-1 p-3" aria-label="Navegacao principal">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-white px-4 lg:px-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{session.fullName ?? session.email}</p>
            <p className="truncate text-xs text-muted-foreground">{session.tenantSlug}</p>
          </div>
          <div className="flex items-center gap-2">
            <form action={logout}>
              <Button className="h-9 bg-muted px-3 text-foreground sm:px-4">
                <LogOut size={16} />
                <span className="hidden sm:inline">Sair</span>
              </Button>
            </form>
          </div>
        </header>
        <nav
          className="flex gap-1 overflow-x-auto border-b border-border bg-white px-3 py-2 lg:hidden"
          aria-label="Navegacao principal"
        >
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
