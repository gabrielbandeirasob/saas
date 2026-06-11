"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { inviteSchema } from "@/lib/validation/auth";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type ActionState = { message: string };

export async function inviteUser(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAppSession();
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  if (await hasDemoSession()) {
    return { message: "Convite simulado no modo demo." };
  }

  await requirePermission("users.manage");

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresInDays = Number(process.env.INVITATION_EXPIRY_DAYS ?? 7);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
  const supabase = await createClient();

  const { error } = await supabase.from("invitations").insert({
    tenant_id: session.tenantId,
    email: parsed.data.email,
    full_name: parsed.data.fullName,
    role_id: parsed.data.roleId,
    department_id: parsed.data.departmentId || null,
    token_hash: tokenHash,
    invited_by: session.userId,
    expires_at: expiresAt.toISOString()
  });

  if (error) {
    return { message: "Não foi possível criar o convite." };
  }

  await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_id: session.userId,
    action: "users.invite",
    entity_type: "invitations",
    new_values: { email: parsed.data.email, roleId: parsed.data.roleId }
  });

  revalidatePath("/app/configuracoes/usuarios");
  const devLink =
    process.env.APP_ENV === "development" ? ` Link local: /aceitar-convite?token=${token}` : "";

  return { message: `Convite registrado.${devLink}` };
}

export async function acceptInvitation(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  if (token.length < 32 || password.length < 8) {
    return { message: "Convite ou senha inválidos." };
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const admin = createAdminClient();
  let invitation = null;
  let invitationError: Error | null = null;

  try {
    const result = await admin
      .from("invitations")
      .select("id, tenant_id, email, full_name, role_id, department_id, status, expires_at")
      .eq("token_hash", tokenHash)
      .single();
    invitation = result.data;
    invitationError = result.error;
  } catch {
    invitationError = new Error("Supabase unavailable");
  }

  if (invitationError || !invitation || invitation.status !== "pending") {
    return { message: "Convite não encontrado ou já utilizado." };
  }

  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    await admin.from("invitations").update({ status: "expired" }).eq("id", invitation.id);
    return { message: "Convite expirado." };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: invitation.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: invitation.full_name }
  });

  if (createError || !created.user) {
    return { message: "Não foi possível criar o usuário." };
  }

  const userId = created.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    tenant_id: invitation.tenant_id,
    email: invitation.email,
    full_name: invitation.full_name,
    status: "active"
  });

  if (profileError) {
    return { message: "Usuário criado, mas o perfil não pôde ser vinculado." };
  }

  await admin.from("user_roles").insert({
    tenant_id: invitation.tenant_id,
    user_id: userId,
    role_id: invitation.role_id,
    department_id: invitation.department_id
  });

  await admin
    .from("invitations")
    .update({ status: "accepted", accepted_by: userId, accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  await admin.from("audit_logs").insert({
    tenant_id: invitation.tenant_id,
    actor_id: userId,
    action: "users.accept_invitation",
    entity_type: "invitations",
    entity_id: invitation.id
  });

  return { message: "Convite aceito. Você já pode entrar na plataforma." };
}
