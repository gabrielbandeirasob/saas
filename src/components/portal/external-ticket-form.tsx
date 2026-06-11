"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { createExternalTicket } from "@/server/actions/portal";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function ExternalTicketForm({
  tenantSlug,
  isOmbudsman = false
}: {
  tenantSlug: string;
  isOmbudsman?: boolean;
}) {
  const [state, action, pending] = useActionState(createExternalTicket, { message: "" });

  return (
    <Panel className="w-full">
      <h2 className="text-lg font-semibold">
        {isOmbudsman ? "Registrar manifestacao" : "Abrir solicitacao"}
      </h2>
      <form action={action} className="mt-5 space-y-4">
        <input name="tenantSlug" type="hidden" value={tenantSlug} />
        {isOmbudsman ? <input name="isOmbudsman" type="hidden" value="on" /> : null}
        <Field label="Nome" name="fullName" required />
        <Field label="E-mail" name="email" type="email" required />
        <Field label="Telefone" name="phone" />
        <Field label="Assunto" name="subject" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            <span>Categoria</span>
            <select
              name="category"
              className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-primary"
              defaultValue="solicitacao"
            >
              <option value="solicitacao">Solicitacao</option>
              <option value="financeiro">Financeiro</option>
              <option value="suporte">Suporte</option>
              <option value="cadastro">Cadastro</option>
            </select>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Prioridade</span>
            <select
              name="urgency"
              className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-primary"
              defaultValue="normal"
            >
              <option value="low">Baixa</option>
              <option value="normal">Normal</option>
              <option value="high">Alta</option>
            </select>
          </label>
        </div>
        <Field label="Subcategoria" name="subcategory" />
        <label className="block space-y-2 text-sm font-medium">
          <span>{isOmbudsman ? "Manifestacao" : "Mensagem"}</span>
          <textarea
            name="message"
            required
            className="min-h-36 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        <label className="hidden">
          <span>Website</span>
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input name="consent" type="checkbox" required className="mt-1" />
          Autorizo o uso dos dados informados para abertura e acompanhamento desta solicitacao.
        </label>
        {state.message ? (
          <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            <p>{state.message}</p>
            {state.protocol ? <p className="mt-1 font-medium text-foreground">Protocolo: {state.protocol}</p> : null}
            {state.secret ? (
              <p className="mt-1 font-medium text-foreground">Codigo de acompanhamento: {state.secret}</p>
            ) : null}
          </div>
        ) : null}
        <Button disabled={pending} className="w-full">
          <Send size={18} />
          {pending ? "Enviando..." : "Enviar"}
        </Button>
      </form>
    </Panel>
  );
}
