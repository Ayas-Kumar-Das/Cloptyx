import { InviteAcceptance } from "@/components/auth/AccountFlow";

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ invitation?: string; code?: string }> }) {
  const params = await searchParams;
  return <InviteAcceptance invitationId={params.invitation ?? ""} initialCode={params.code ?? ""} />;
}
