import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-[1fr_480px]">
      <section className="hidden bg-[linear-gradient(135deg,#0f766e,#f59e0b)] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="text-sm font-semibold uppercase tracking-wide">Atende SaaS</div>
        <div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-tight">
            Atendimento, ouvidoria e equipes em uma operação segura.
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/85">
            Fundação multi-tenant com RLS, RBAC e auditoria desde o primeiro dia.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-10">
        <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
