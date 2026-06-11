import Link from "next/link";
import { notFound } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type PageProps = { params: Promise<{ id: string }> };

export default async function GoalDetailPage({ params }: PageProps) {
  const { id } = await params;
  let goal = { id, name: "Resolver 100 tickets", expected_value: 100, status: "in_progress", calculation_method: "calculated_from_tickets" };
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("performance_goals").select("id,name,expected_value,status,calculation_method").eq("id", id).single();
    if (!data) notFound();
    goal = data;
  }
  return <div className="space-y-4"><Link className="text-sm text-primary hover:underline" href="/app/metas">Voltar</Link><Panel><h1 className="text-2xl font-semibold">{goal.name}</h1><p className="mt-2 text-sm text-muted-foreground">Meta: {goal.expected_value} - {goal.status}</p><p className="mt-2 text-sm">Calculo: {goal.calculation_method}</p></Panel></div>;
}
