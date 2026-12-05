"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EQUIPMENT_CATEGORIES } from "@/types/database";

const equipmentSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2, "Informe o nome do equipamento."),
  category: z.enum(EQUIPMENT_CATEGORIES as [string, ...string[]]),
  description: z.string().optional(),
  total_quantity: z.coerce.number().int().min(0, "Quantidade inválida."),
  rental_price: z.coerce.number().min(0, "Valor de locação inválido."),
  unit_cost: z.coerce.number().min(0, "Custo operacional inválido."),
  active: z.boolean().default(true),
});

export async function saveEquipmentAction(formData: FormData) {
  const { company } = await requireModule("equipments");

  const parsed = equipmentSchema.safeParse({
    id: formData.get("id") ? String(formData.get("id")) : undefined,
    name: String(formData.get("name") ?? "").trim(),
    category: String(formData.get("category") ?? "Brinquedos"),
    description: String(formData.get("description") ?? "").trim(),
    total_quantity: formData.get("total_quantity") ?? 1,
    rental_price: formData.get("rental_price") ?? 0,
    unit_cost: formData.get("unit_cost") ?? 0,
    active: formData.get("active") !== "false",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const payload = {
    company_id: company.id,
    name: parsed.data.name,
    category: parsed.data.category,
    description: parsed.data.description || null,
    total_quantity: parsed.data.total_quantity,
    rental_price: parsed.data.rental_price,
    unit_cost: parsed.data.unit_cost,
    active: parsed.data.active,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("equipments")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("company_id", company.id);

    if (error) return { error: "Erro ao atualizar equipamento." };
  } else {
    const { error } = await supabase.from("equipments").insert(payload);
    if (error) return { error: "Erro ao cadastrar equipamento." };
  }

  revalidatePath("/equipamentos");
  revalidatePath("/ordens/nova");
  return { success: true };
}

export async function deleteEquipmentAction(id: string) {
  const { company } = await requireModule("equipments");
  const supabase = await createClient();
  const { error } = await supabase
    .from("equipments")
    .delete()
    .eq("id", id)
    .eq("company_id", company.id);

  if (error) {
    return { error: "Não foi possível excluir o equipamento." };
  }

  revalidatePath("/equipamentos");
  return { success: true };
}
