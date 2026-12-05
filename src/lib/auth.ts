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

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.active) {
    return null;
  }

  const { data: company } = await supabase
    .from("companies")
    .select("*")
    .eq("id", profile.company_id)
    .single();

  if (!company || !company.active) {
    return null;
  }

  return {
    userId: user.id,
    profile: profile as Profile,
    company: company as Company,
  };
}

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
