"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_MODULES, type ModuleKey } from "@/types/database";

const VALID_MODULE_KEYS = new Set<string>(ALL_MODULES.map((m) => m.key));

const createUserSchema = z.object({
  full_name: z.string().min(2, "Informe o nome do colaborador."),
  email: z.string().email("E-mail inválido."),
  phone: z.string().optional(),
  password: z.string().min(6, "A senha inicial deve ter no mínimo 6 caracteres."),
  role: z.enum(["admin", "member", "driver"]),
  modules: z.array(z.string()),
});

export async function createCompanyUserAction(formData: FormData) {
  const { company } = await requireAdmin();

  const rawModules = formData.getAll("modules").map(String);
  const parsed = createUserSchema.safeParse({
    full_name: String(formData.get("full_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    phone: String(formData.get("phone") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    role: String(formData.get("role") ?? "member"),
    modules: rawModules,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const sanitizedModules =
    parsed.data.role === "admin"
      ? ALL_MODULES.map((m) => m.key)
      : (parsed.data.modules.filter((m) => VALID_MODULE_KEYS.has(m)) as ModuleKey[]);

  const adminClient = createAdminClient();

  const { data: created, error: authErr } = await adminClient.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
    },
  });

  if (authErr || !created.user) {
    if (authErr?.message?.toLowerCase().includes("already")) {
      return { error: "Já existe um usuário cadastrado com este e-mail." };
    }
    return { error: "Não foi possível criar a conta do usuário." };
  }

  const { error: profileErr } = await adminClient.from("profiles").insert({
    id: created.user.id,
    company_id: company.id,
    full_name: parsed.data.full_name,
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    role: parsed.data.role,
    modules: sanitizedModules.length > 0 ? sanitizedModules : ["routes"],
    active: true,
  });

  if (profileErr) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    return { error: "Erro ao vincular usuário à empresa." };
  }

  revalidatePath("/usuarios");
  revalidatePath("/rotas");
  revalidatePath("/ordens/nova");
  return { success: true };
}

export async function updateCompanyUserAction(input: {
  id: string;
  role: "admin" | "member" | "driver";
  modules: ModuleKey[];
  active: boolean;
  phone?: string | null;
}) {
  const { userId, company } = await requireAdmin();

  if (input.id === userId && !input.active) {
    return { error: "Você não pode desativar o seu próprio usuário administrador." };
  }

  const sanitizedModules =
    input.role === "admin"
      ? ALL_MODULES.map((m) => m.key)
      : input.modules.filter((m) => VALID_MODULE_KEYS.has(m));

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      role: input.role,
      modules: sanitizedModules,
      active: input.active,
      phone: input.phone ?? null,
    })
    .eq("id", input.id)
    .eq("company_id", company.id);

  if (error) return { error: "Erro ao atualizar permissões do usuário." };

  revalidatePath("/usuarios");
  revalidatePath("/rotas");
  return { success: true };
}

export async function updateCompanySettingsAction(formData: FormData) {
  const { company } = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) {
    return { error: "Informe o nome da empresa." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("companies")
    .update({
      name,
      document: String(formData.get("document") ?? "").trim() || null,
      phone: String(formData.get("phone") ?? "").trim() || null,
      whatsapp: String(formData.get("whatsapp") ?? "").trim() || null,
      address: String(formData.get("address") ?? "").trim() || null,
      city: String(formData.get("city") ?? "").trim() || null,
      state: String(formData.get("state") ?? "").trim() || null,
    })
    .eq("id", company.id);

  if (error) return { error: "Erro ao atualizar dados da empresa." };

  revalidatePath("/usuarios");
  revalidatePath("/dashboard");
  return { success: true };
}
