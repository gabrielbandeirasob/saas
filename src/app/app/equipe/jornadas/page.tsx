import { WorkScheduleForm } from "@/components/team/team-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function WorkSchedulesPage() {
  let schedules = [{ id: "demo-schedule", name: "Jornada padrao", daily_minutes: 480, weekly_minutes: 2400 }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("work_schedules").select("id,name,daily_minutes,weekly_minutes").is("deleted_at", null).order("name");
    schedules = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Jornadas</h1>
        <Panel>{schedules.map((schedule) => <p key={schedule.id} className="border-b border-border py-2 last:border-0">{schedule.name} - {schedule.daily_minutes / 60}h/dia</p>)}</Panel>
      </div>
      <WorkScheduleForm />
    </div>
  );
}
