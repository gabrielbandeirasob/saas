import { AdjustmentDecisionForm, AdjustmentRequestForm } from "@/components/time-clock/time-clock-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdjustmentsPage() {
  let requests = [{ id: "demo-adjustment", requested_entry_type: "clock_in", requested_local_date: new Date().toISOString().slice(0, 10), status: "pending", justification: "Atividade externa" }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("time_clock_adjustment_requests").select("id,requested_entry_type,requested_local_date,status,justification").order("created_at", { ascending: false }).limit(30);
    requests = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Ajustes de ponto</h1>
        <Panel className="space-y-3">
          {requests.map((request) => (
            <article key={request.id} className="rounded-md border border-border p-3">
              <p className="font-medium">{request.requested_entry_type} - {request.requested_local_date}</p>
              <p className="text-sm text-muted-foreground">{request.justification}</p>
              <p className="mt-1 text-xs text-muted-foreground">{request.status}</p>
              {request.status === "pending" ? <div className="mt-3"><AdjustmentDecisionForm requestId={request.id} /></div> : null}
            </article>
          ))}
        </Panel>
      </div>
      <AdjustmentRequestForm />
    </div>
  );
}
