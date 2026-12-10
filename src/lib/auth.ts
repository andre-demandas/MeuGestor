import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Company, ModuleKey, Profile } from "@/types/database";

export interface AuthContext {
  userId: string;
  profile: Profile;
  company: Company;
}

export function hasModuleAccess(
  profile: Pick<Profile, "role" | "is_super_admin" | "modules">,
  moduleKey: ModuleKey
): boolean {
  if (profile.role === "admin" || profile.is_super_admin) {
    return true;
  }
  return Array.isArray(profile.modules) && profile.modules.includes(moduleKey);
}

export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("*, company:companies(*)")
    .eq("id", user.id)
    .single();

  if (!profileRow || !profileRow.active) {
    return null;
  }

  const rawCompany = Array.isArray(profileRow.company)
    ? profileRow.company[0]
    : profileRow.company;

  if (!rawCompany || !rawCompany.active) {
    return null;
  }

  const { company: _omit, ...profileFields } = profileRow;
  void _omit;

  return {
    userId: user.id,
    profile: profileFields as Profile,
    company: rawCompany as Company,
  };
});

export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireModule(moduleKey: ModuleKey): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (!hasModuleAccess(ctx.profile, moduleKey)) {
    redirect("/sem-acesso");
  }
  return ctx;
}

export async function requireAdmin(): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (ctx.profile.role !== "admin" && !ctx.profile.is_super_admin) {
    redirect("/sem-acesso");
  }
  return ctx;
}
