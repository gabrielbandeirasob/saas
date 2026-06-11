import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.")
});

export const resetPasswordSchema = z.object({
  email: z.string().email("Informe um e-mail válido.")
});

export const inviteSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  fullName: z.string().min(2, "Informe o nome."),
  roleId: z.string().uuid("Selecione um perfil válido."),
  departmentId: z.string().uuid().optional().or(z.literal(""))
});
