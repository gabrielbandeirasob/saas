import { Panel } from "@/components/ui/panel";
import { demoRoles } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function RolesPage() {
  let roles = demoRoles;

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("roles")
      .select("id, name, description, is_system")
      .order("name");
    roles = data ?? [];
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Perfis e permissoes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          RBAC preparado para perfis padrao e perfis personalizados por empresa.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <Panel key={role.id}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">{role.name}</h2>
              <span className="rounded bg-muted px-2 py-1 text-xs">
                {role.is_system ? "Padrao" : "Customizado"}
              </span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {role.description ?? "Sem descricao"}
            </p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
