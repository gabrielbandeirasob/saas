"use client";

import { useActionState } from "react";
import { Star } from "lucide-react";
import { submitSatisfaction } from "@/server/actions/portal";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export function SatisfactionForm({
  ticketId,
  token
}: {
  ticketId: string;
  token: string;
}) {
  const [state, action, pending] = useActionState(submitSatisfaction, { message: "" });

  return (
    <Panel className="w-full max-w-md">
      <h1 className="text-2xl font-semibold">Pesquisa de satisfacao</h1>
      <form action={action} className="mt-5 space-y-4">
        <input name="ticketId" type="hidden" value={ticketId} />
        <input name="token" type="hidden" value={token} />
        <label className="block space-y-2 text-sm font-medium">
          <span>Nota</span>
          <select name="rating" className="h-10 w-full rounded-md border border-border px-3" defaultValue="5">
            <option value="5">5 - Excelente</option>
            <option value="4">4 - Bom</option>
            <option value="3">3 - Regular</option>
            <option value="2">2 - Ruim</option>
            <option value="1">1 - Muito ruim</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input name="solved" type="checkbox" defaultChecked />
          Meu problema foi resolvido
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Motivo</span>
          <select name="reason" className="h-10 w-full rounded-md border border-border px-3" defaultValue="resolved">
            <option value="resolved">Atendimento resolveu a demanda</option>
            <option value="partial">Resolvido parcialmente</option>
            <option value="slow">Tempo de resposta alto</option>
            <option value="not_resolved">Nao resolveu</option>
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Comentario</span>
          <textarea
            name="comment"
            className="min-h-28 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Star size={18} />
          Enviar avaliacao
        </Button>
      </form>
    </Panel>
  );
}
