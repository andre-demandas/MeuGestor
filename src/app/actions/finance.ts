"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const txSchema = z.object({
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  description: z.string().min(2, "Informe a descrição."),
  amount: z.coerce.number().positive("Informe um valor maior que zero."),
  payment_method: z.string().min(1),
  status: z.enum(["paid", "pending"]),
  due_date: z.string().min(10),
});

export async function createTransactionAction(formData: FormData) {
  const { userId, company } = await requireModule("finance");
  const parsed = txSchema.safeParse({
    type: String(formData.get("type") ?? "expense"),
    category: String(formData.get("category") ?? "outros"),
    description: String(formData.get("description") ?? "").trim(),
    amount: formData.get("amount"),
    payment_method: String(formData.get("payment_method") ?? "Pix"),
    status: String(formData.get("status") ?? "paid"),
    due_date: String(formData.get("due_date") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("financial_transactions").insert({
    company_id: company.id,
    type: parsed.data.type,
    category: parsed.data.category,
    description: parsed.data.description,
    amount: parsed.data.amount,
    payment_method: parsed.data.payment_method,
    status: parsed.data.status,
    due_date: parsed.data.due_date,
    paid_at: parsed.data.status === "paid" ? new Date().toISOString() : null,
    created_by: userId,
  });

  if (error) return { error: "Erro ao registrar lançamento financeiro." };

  revalidatePath("/financeiro");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function markTransactionPaidAction(id: string) {
  const { company } = await requireModule("finance");
  const supabase = await createClient();
  const { error } = await supabase
    .from("financial_transactions")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id)
    .eq("company_id", company.id);

  if (error) return { error: "Erro ao dar baixa no lançamento." };

  revalidatePath("/financeiro");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTransactionAction(id: string) {
  const { company } = await requireModule("finance");
  const supabase = await createClient();
  const { error } = await supabase
    .from("financial_transactions")
    .delete()
    .eq("id", id)
    .eq("company_id", company.id)
    .is("auto_key", null);

  if (error) return { error: "Lançamentos automáticos de OS devem ser alterados pela própria OS." };

  revalidatePath("/financeiro");
  return { success: true };
}
