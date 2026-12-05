"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const customerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2, "Informe o nome do cliente."),
  phone: z.string().min(8, "Informe o telefone/WhatsApp."),
  email: z.string().email("E-mail inválido.").optional().or(z.literal("")),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  reference_point: z.string().optional(),
  notes: z.string().optional(),
});

export async function saveCustomerAction(formData: FormData) {
  const { company } = await requireModule("crm");
  const parsed = customerSchema.safeParse({
    id: formData.get("id") ? String(formData.get("id")) : undefined,
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    neighborhood: String(formData.get("neighborhood") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    reference_point: String(formData.get("reference_point") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const payload = {
    company_id: company.id,
    name: parsed.data.name,
    phone: parsed.data.phone,
    email: parsed.data.email || null,
    address: parsed.data.address || null,
    neighborhood: parsed.data.neighborhood || null,
    city: parsed.data.city || null,
    reference_point: parsed.data.reference_point || null,
    notes: parsed.data.notes || null,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("customers")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("company_id", company.id);
    if (error) return { error: "Erro ao atualizar cliente." };
  } else {
    const { error } = await supabase.from("customers").insert(payload);
    if (error) return { error: "Erro ao cadastrar cliente." };
  }

  revalidatePath("/crm");
  revalidatePath("/ordens/nova");
  return { success: true };
}

export async function addCustomerInteractionAction(formData: FormData) {
  const { userId, company } = await requireModule("crm");
  const customerId = String(formData.get("customer_id") ?? "");
  const interactionType = String(formData.get("interaction_type") ?? "contato");
  const notes = String(formData.get("notes") ?? "").trim();

  if (!customerId || notes.length < 2) {
    return { error: "Descreva o atendimento ou observação." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("customer_interactions").insert({
    company_id: company.id,
    customer_id: customerId,
    created_by: userId,
    interaction_type: interactionType,
    notes,
  });

  if (error) return { error: "Erro ao registrar histórico de atendimento." };

  revalidatePath(`/crm/${customerId}`);
  return { success: true };
}
