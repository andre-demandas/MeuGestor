"use server";

import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Retorna a quantidade já reservada de cada equipamento (por equipment_id)
 * para qualquer OS ativa cujo período [delivery_date, pickup_date] se sobreponha
 * ao período solicitado [startDate, endDate].
 */
export async function getReservedQuantitiesAction(
  startDate: string,
  endDate: string
): Promise<Record<string, number>> {
  const { company } = await requireAuth();
  if (!startDate || !endDate) return {};

  const supabase = await createClient();
  const effectiveEnd = endDate >= startDate ? endDate : startDate;

  const { data: overlappingOrders } = await supabase
    .from("service_orders")
    .select(
      `
      id,
      items:service_order_items(equipment_id, quantity)
    `
    )
    .eq("company_id", company.id)
    .not("status", "in", '("cancelada","rascunho")')
    .lte("delivery_date", effectiveEnd)
    .gte("pickup_date", startDate);

  const reserved: Record<string, number> = {};
  for (const order of overlappingOrders ?? []) {
    const items = Array.isArray(order.items) ? order.items : [];
    for (const item of items) {
      if (item.equipment_id) {
        reserved[item.equipment_id] =
          (reserved[item.equipment_id] ?? 0) + Number(item.quantity ?? 0);
      }
    }
  }

  return reserved;
}
