import Link from "next/link";
import { notFound } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoProfiles } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

type PageProps = { params: Promise<{ id: string }> };

export default async function EmployeeDetailPage({ params }: PageProps) {
  const { id } = await params;
  let employee: {
    id: string;
    display_name: string | null;
    status: string;
    work_regime: string;
    timezone: string;
    profiles?: { full_name: string | null; email: string } | { full_name: string | null; email: string }[] | null;
    job_titles?: { name: string } | { name: string }[] | null;
  } | null = null;

  if (await hasDemoSession()) {
    const profile = demoProfiles.find((item) => item.id === id) ?? demoProfiles[0];
    employee = { id: profile.id, display_name: profile.full_name, status: "active", work_regime: "hybrid", timezone: "America/Sao_Paulo", profiles: { full_name: profile.full_name, email: profile.email }, job_titles: { name: "Administrador" } };
  } else {
    const supabase = await createClient();
    const { data } = await supabase.from("employee_profiles").select("id,display_name,status,work_regime,timezone,profiles(full_name,email),job_titles(name)").eq("id", id).single();
    employee = data as typeof employee;
  }
  if (!employee) notFound();
  const profile = Array.isArray(employee.profiles) ? employee.profiles[0] : employee.profiles;
  const title = Array.isArray(employee.job_titles) ? employee.job_titles[0] : employee.job_titles;
  return (
    <div className="space-y-4">
      <Link className="text-sm text-primary hover:underline" href="/app/equipe">Voltar</Link>
      <Panel>
        <h1 className="text-2xl font-semibold">{employee.display_name || profile?.full_name || profile?.email}</h1>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">E-mail</dt><dd>{profile?.email}</dd></div>
          <div><dt className="text-muted-foreground">Cargo</dt><dd>{title?.name ?? "Sem cargo"}</dd></div>
          <div><dt className="text-muted-foreground">Status</dt><dd>{employee.status}</dd></div>
          <div><dt className="text-muted-foreground">Regime</dt><dd>{employee.work_regime}</dd></div>
          <div><dt className="text-muted-foreground">Fuso</dt><dd>{employee.timezone}</dd></div>
        </dl>
      </Panel>
    </div>
  );
}
