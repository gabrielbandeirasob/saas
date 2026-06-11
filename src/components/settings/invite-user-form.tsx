"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { inviteUser } from "@/server/actions/invitations";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

type Option = { id: string; name: string };

export function InviteUserForm({
  roles,
  departments
}: {
  roles: Option[];
  departments: Option[];
}) {
  const [state, action, pending] = useActionState(inviteUser, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Convidar colaborador</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="fullName" required />
        <Field label="E-mail" name="email" type="email" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Perfil</span>
          <select name="roleId" className="h-10 w-full rounded-md border border-border px-3">
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Departamento</span>
          <select name="departmentId" className="h-10 w-full rounded-md border border-border px-3">
            <option value="">Tenant inteiro</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Send size={18} />
          Enviar convite
        </Button>
      </form>
    </Panel>
  );
}
