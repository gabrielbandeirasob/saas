import { AppShell } from "@/components/app-shell/app-shell";
import { requireAppSession } from "@/lib/auth/session";

export default async function ProtectedAppLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await requireAppSession();
  return <AppShell session={session}>{children}</AppShell>;
}
