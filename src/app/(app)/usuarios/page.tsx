import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { UsersAndCompanyManager } from "@/components/UsersAndCompanyManager";
import type { Profile } from "@/types/database";

export default async function UsuariosPage() {
  const { userId, company } = await requireAdmin();
  const supabase = await createClient();

  const { data: users } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  return (
    <UsersAndCompanyManager
      users={(users ?? []) as Profile[]}
      company={company}
      currentUserId={userId}
    />
  );
}
