"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_MODULES } from "@/types/database";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido."),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres."),
});

const registerSchema = z.object({
  companyName: z.string().min(2, "Informe o nome da empresa."),
  companyPhone: z.string().optional(),
  fullName: z.string().min(2, "Informe seu nome completo."),
  email: z.string().email("E-mail inválido."),
  password: z.string().min(6, "A senha deve ter no mínimo 6 caracteres."),
});

export interface ActionState {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "E-mail ou senha incorretos." };
  }

  // Verifica se o perfil está ativo
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("active, role")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.active) {
      await supabase.auth.signOut();
      return { error: "Seu acesso está desativado. Procure o administrador da empresa." };
    }

    if (profile.role === "driver") {
      redirect("/rotas");
    }
  }

  redirect("/dashboard");
}

export async function registerCompanyAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    companyName: String(formData.get("companyName") ?? "").trim(),
    companyPhone: String(formData.get("companyPhone") ?? "").trim(),
    fullName: String(formData.get("fullName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    return {
      error:
        "Servidor ainda sem chaves do Supabase configuradas (.env.local). Configure NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY.",
    };
  }

  // 1. Cria a empresa
  const { data: company, error: companyErr } = await adminClient
    .from("companies")
    .insert({
      name: parsed.data.companyName,
      phone: parsed.data.companyPhone || null,
      whatsapp: parsed.data.companyPhone || null,
      email: parsed.data.email,
    })
    .select("id")
    .single();

  if (companyErr || !company) {
    console.error("registerCompanyAction companyErr:", companyErr);
    const msg = companyErr?.message?.toLowerCase() ?? "";
    if (msg.includes("row-level security") || companyErr?.code === "42501") {
      return {
        error:
          "Permissão negada no Supabase: verifique se SUPABASE_SERVICE_ROLE_KEY na Vercel é a chave secreta (service_role / Secret key) e não a chave pública (anon).",
      };
    }
    if (msg.includes("invalid api key") || msg.includes("jwt")) {
      return {
        error:
          "Chave SUPABASE_SERVICE_ROLE_KEY inválida na Vercel. Copie novamente a chave service_role / Secret key no Supabase.",
      };
    }
    if (companyErr?.code === "42P01" || companyErr?.code === "PGRST205") {
      return {
        error:
          "Tabela 'companies' não encontrada neste projeto Supabase. Confira se o SQL foi rodado no mesmo projeto das chaves da Vercel.",
      };
    }
    return {
      error: `Não foi possível cadastrar a empresa (${companyErr?.code ?? "erro"}: ${companyErr?.message ?? "tente novamente"}).`,
    };
  }

  // 2. Cria o usuário no Supabase Auth já confirmado
  const { data: createdUser, error: userErr } = await adminClient.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
    },
  });

  if (userErr || !createdUser.user) {
    // Rollback da empresa criada
    await adminClient.from("companies").delete().eq("id", company.id);
    if (userErr?.message?.toLowerCase().includes("already")) {
      return { error: "Já existe uma conta cadastrada com este e-mail." };
    }
    return { error: "Não foi possível criar a conta de administrador." };
  }

  // 3. Cria o perfil vinculado como Admin da empresa com todos os módulos
  const { error: profileErr } = await adminClient.from("profiles").insert({
    id: createdUser.user.id,
    company_id: company.id,
    full_name: parsed.data.fullName,
    email: parsed.data.email,
    phone: parsed.data.companyPhone || null,
    role: "admin",
    modules: ALL_MODULES.map((m) => m.key),
    active: true,
  });

  if (profileErr) {
    await adminClient.auth.admin.deleteUser(createdUser.user.id);
    await adminClient.from("companies").delete().eq("id", company.id);
    return { error: "Erro ao finalizar perfil do administrador." };
  }

  // 4. Faz login automático na sessão do usuário
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
