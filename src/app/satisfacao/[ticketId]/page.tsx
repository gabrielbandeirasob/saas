import Link from "next/link";
import { SatisfactionForm } from "@/components/portal/satisfaction-form";

type PageProps = {
  params: Promise<{ ticketId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getToken(params: Record<string, string | string[] | undefined>) {
  const value = params.token;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function SatisfactionPage({ params, searchParams }: PageProps) {
  const { ticketId } = await params;
  const token = getToken((await searchParams) ?? {});

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
      <div className="w-full max-w-md space-y-4">
        <Link className="text-sm text-primary hover:underline" href="/">
          Atende SaaS
        </Link>
        <SatisfactionForm ticketId={ticketId} token={token} />
      </div>
    </main>
  );
}
