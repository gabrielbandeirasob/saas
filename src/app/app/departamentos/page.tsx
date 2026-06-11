import { DepartmentForm } from "@/components/departments/department-form";
import { Panel } from "@/components/ui/panel";
import { demoDepartments } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DepartmentsPage() {
  let departments = demoDepartments;

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("departments")
      .select("id, name, description, email, is_active, created_at")
      .order("name");
    departments = data ?? [];
  }

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Departamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie areas, e-mails de entrada e status operacional.
          </p>
        </div>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="border-b border-border bg-muted/70 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Descricao</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{department.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {department.email ?? "Nao configurado"}
                  </td>
                  <td className="px-4 py-3">
                    {department.is_active ? "Ativo" : "Inativo"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {department.description ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <DepartmentForm />
    </div>
  );
}
