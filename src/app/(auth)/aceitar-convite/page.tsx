import { AcceptInvitationPanel } from "@/components/auth/accept-invitation-panel";

export default async function AcceptInvitationPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <AcceptInvitationPanel token={params.token} />
    </main>
  );
}
