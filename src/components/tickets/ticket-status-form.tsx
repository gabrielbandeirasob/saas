"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { updateTicketStatus } from "@/server/actions/tickets";
import { ticketStatusLabels, ticketStatuses, type TicketStatus } from "@/lib/tickets/types";
import { Button } from "@/components/ui/button";

export function TicketStatusForm({
  ticketId,
  status
}: {
  ticketId: string;
  status: TicketStatus;
}) {
  const [state, action, pending] = useActionState(updateTicketStatus, { message: "" });

  return (
    <form action={action} className="space-y-3">
      <input name="ticketId" type="hidden" value={ticketId} />
      <label className="block space-y-2 text-sm font-medium">
        <span>Status</span>
        <select name="status" defaultValue={status} className="h-10 w-full rounded-md border border-border px-3">
          {ticketStatuses.map((item) => (
            <option key={item} value={item}>
              {ticketStatusLabels[item]}
            </option>
          ))}
        </select>
      </label>
      {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
      <Button disabled={pending} className="w-full">
        <CheckCircle2 size={18} />
        Atualizar status
      </Button>
    </form>
  );
}
