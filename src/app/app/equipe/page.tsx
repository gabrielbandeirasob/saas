import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoProfiles } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

type EmployeeRow = {
  id: string;
  profile_id: string;
  display_name: string | null;
  status: string;
  profiles: { full_name: string | null; email: string } | { full_name: string | null; email: string }[] | null;
  job_titles: { name: string } | { name: string }[] | null;
  departments: { name: string } | { name: string }[] | null;
};

export default async function TeamPage() {
  let employees: EmployeeRow[] = demoProfiles.map((profile) => ({
    id: profile.id,
    profile_id: profile.id,
    display_name: profile.full_name,
    status: profile.status,
    profiles: { full_name: profile.full_name, email: profile.email },
    job_titles: { name: "Administrador" },
    departments: { name: "Atendimento" }
  }));

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("employee_profiles")
      .select("id, profile_id, display_name, status, profiles(full_name,email), job_titles(name), departments(name)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    employees = (data ?? []) as unknown as EmployeeRow[];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Equipe</h1>
          <p className="mt-1 text-sm text-muted-foreground">Colaboradores, cargos, gestores e status operacional.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="rounded-md border border-border px-3 py-2 text-sm" href="/app/equipe/cargos">Cargos</Link>
          <Link className="rounded-md border border-border px-3 py-2 text-sm" href="/app/equipe/jornadas">Jornadas</Link>
          <Link className="rounded-md border border-border px-3 py-2 text-sm" href="/app/dashboard/equipe">Dashboard da equipe</Link>
        </div>
      </div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border bg-muted text-left">
            <tr>
              <th className="px-4 py-3">Colaborador</th>
              <th className="px-4 py-3">Cargo</th>
              <th className="px-4 py-3">Departamento</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => {
              const profile = Array.isArray(employee.profiles) ? employee.profiles[0] : employee.profiles;
              const title = Array.isArray(employee.job_titles) ? employee.job_titles[0] : employee.job_titles;
              const department = Array.isArray(employee.departments) ? employee.departments[0] : employee.departments;
              return (
                <tr key={employee.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link className="font-medium text-primary hover:underline" href={`/app/equipe/${employee.id}`}>
                      {employee.display_name || profile?.full_name || profile?.email}
                    </Link>
                    <p className="text-xs text-muted-foreground">{profile?.email}</p>
                  </td>
                  <td className="px-4 py-3">{title?.name ?? "Sem cargo"}</td>
                  <td className="px-4 py-3">{department?.name ?? "Sem departamento"}</td>
                  <td className="px-4 py-3">{employee.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
