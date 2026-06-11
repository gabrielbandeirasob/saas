import { JobTitleForm } from "@/components/team/team-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoDepartments } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

export default async function JobTitlesPage() {
  let departments = demoDepartments.map(({ id, name }) => ({ id, name }));
  let titles = [{ id: "demo-title", name: "Atendente", hierarchy_level: 1, is_active: true }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: titleRows }, { data: departmentRows }] = await Promise.all([
      supabase.from("job_titles").select("id,name,hierarchy_level,is_active").is("deleted_at", null).order("hierarchy_level"),
      supabase.from("departments").select("id,name").eq("is_active", true).order("name")
    ]);
    titles = titleRows ?? [];
    departments = departmentRows ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Cargos</h1>
        <Panel>{titles.map((title) => <p key={title.id} className="border-b border-border py-2 last:border-0">{title.hierarchy_level} - {title.name}</p>)}</Panel>
      </div>
      <JobTitleForm departments={departments} />
    </div>
  );
}
