import { requireAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, company } = await requireAuth();

  return (
    <AppShell profile={profile} company={company}>
      {children}
    </AppShell>
  );
}
