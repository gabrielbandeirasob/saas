import { z } from "zod";

export const departmentSchema = z.object({
  name: z.string().min(2, "Informe o nome do departamento."),
  description: z.string().max(500).optional(),
  email: z.string().email("Informe um e-mail válido.").optional().or(z.literal("")),
  isActive: z.boolean().default(true)
});
