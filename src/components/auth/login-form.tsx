"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { signInDemo } from "@/server/actions/demo-auth";
import { loginSchema } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    const parsed = loginSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos.");
      return;
    }

    startTransition(async () => {
      const demoLogin = await signInDemo(parsed.data);
      if (demoLogin.ok) {
        router.replace(searchParams.get("redirectTo") ?? "/app");
        router.refresh();
        return;
      }

      const supabase = createClient();
      const { error: authError } = await supabase.auth
        .signInWithPassword(parsed.data)
        .catch(() => ({ error: new Error("Failed to fetch") }));
      if (authError) {
        setError("E-mail ou senha inválidos.");
        return;
      }
      router.replace(searchParams.get("redirectTo") ?? "/app");
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="w-full max-w-sm space-y-5">
      <div>
        <p className="text-sm font-medium text-primary">Atende SaaS</p>
        <h2 className="mt-2 text-2xl font-semibold">Entrar na plataforma</h2>
      </div>
      <Field label="E-mail" name="email" type="email" autoComplete="email" required />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button className="w-full" disabled={isPending}>
        <LogIn size={18} />
        {isPending ? "Entrando..." : "Entrar"}
      </Button>
      <Link className="block text-sm text-primary" href="/esqueci-minha-senha">
        Esqueci minha senha
      </Link>
    </form>
  );
}
