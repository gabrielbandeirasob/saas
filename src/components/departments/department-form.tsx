"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { createDepartment } from "@/server/actions/departments";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function DepartmentForm() {
  const [state, action, pending] = useActionState(createDepartment, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Novo departamento</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="name" required />
        <Field label="E-mail de entrada" name="email" type="email" />
        <label className="block space-y-2 text-sm font-medium">
          <span>Descrição</span>
          <textarea
            name="description"
            className="min-h-28 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input name="isActive" type="checkbox" defaultChecked />
          Ativo
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Plus size={18} />
          Criar departamento
        </Button>
      </form>
    </Panel>
  );
}
