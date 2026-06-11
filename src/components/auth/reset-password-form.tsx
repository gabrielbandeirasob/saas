"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function ResetPasswordForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/login`;
      await supabase.auth
        .resetPasswordForEmail(parsed.data.email, { redirectTo })
        .catch(() => null);
      setMessage("Se o e-mail existir, enviaremos as instruções de recuperação.");
    });
  }

  return (
    <form action={handleSubmit} className="w-full max-w-sm space-y-5">
      <div>
        <p className="text-sm font-medium text-primary">Recuperação</p>
        <h1 className="mt-2 text-2xl font-semibold">Redefinir senha</h1>
      </div>
      <Field label="E-mail" name="email" type="email" required />
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button className="w-full" disabled={isPending}>
        <Mail size={18} />
        Enviar instruções
      </Button>
    </form>
  );
}
