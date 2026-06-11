"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { createOmbudsmanCase } from "@/server/actions/portal";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function OmbudsmanCaseForm({ tenantSlug }: { tenantSlug: string }) {
  const [state, action, pending] = useActionState(createOmbudsmanCase, { message: "" });

  return (
    <Panel className="w-full">
      <h2 className="text-lg font-semibold">Registrar manifestacao</h2>
      <form action={action} className="mt-5 space-y-4">
        <input name="tenantSlug" type="hidden" value={tenantSlug} />
        <label className="block space-y-2 text-sm font-medium">
          <span>Tipo</span>
          <select
            name="type"
            className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-primary"
            defaultValue="complaint"
          >
            <option value="complaint">Reclamacao</option>
            <option value="report">Denuncia</option>
            <option value="suggestion">Sugestao</option>
            <option value="compliment">Elogio</option>
            <option value="request">Solicitacao</option>
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Identificacao</span>
          <select
            name="visibility"
            className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-primary"
            defaultValue="identified"
          >
            <option value="identified">Identificada</option>
            <option value="confidential">Sigilosa</option>
            <option value="anonymous">Anonima</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome" name="fullName" />
          <Field label="E-mail" name="email" type="email" />
          <Field label="Telefone" name="phone" />
          <Field label="Documento" name="document" />
        </div>
        <Field label="Assunto" name="subject" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Relato</span>
          <textarea
            name="content"
            required
            className="min-h-40 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        <label className="hidden">
          <span>Website</span>
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input name="consent" type="checkbox" className="mt-1" />
          Autorizo o tratamento dos dados informados quando a manifestacao nao for anonima.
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
          <ShieldCheck size={18} />
          Registrar
        </Button>
      </form>
    </Panel>
  );
}
