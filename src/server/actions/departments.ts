"use server";

import { revalidatePath } from "next/cache";
import { departmentSchema } from "@/lib/validation/departments";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ActionState = { message: string };

export async function createDepartment(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = departmentSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    description: formData.get("description"),
    isActive: formData.get("isActive") === "on"
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  if (await hasDemoSession()) {
    return { message: "Departamento simulado no modo demo." };
  }

  await requirePermission("departments.manage");

  const supabase = await createClient();
  const { error } = await supabase.from("departments").insert({
    tenant_id: session.tenantId,
    name: parsed.data.name,
    email: parsed.data.email || null,
    description: parsed.data.description || null,
    is_active: parsed.data.isActive
  });

  if (error) {
    return { message: "Não foi possível criar o departamento." };
  }

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "departments.create",
    entity_type: "departments",
    new_values: parsed.data
  });

  revalidatePath("/app/departamentos");
  return { message: "Departamento criado." };
}
