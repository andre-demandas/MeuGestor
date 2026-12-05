"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth, requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/types/database";

const orderItemSchema = z.object({
  equipment_id: z.string().uuid().nullable().optional(),
  equipment_name: z.string().min(1, "Nome do item obrigatório."),
  quantity: z.coerce.number().int().min(1),
  unit_price: z.coerce.number().min(0),
  unit_cost: z.coerce.number().min(0).default(0),
});

const orderPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  customer_mode: z.enum(["existing", "new"]),
  customer_id: z.string().uuid().optional().nullable(),
  new_customer_name: z.string().optional(),
  new_customer_phone: z.string().optional(),
  delivery_address: z.string().min(3, "Informe o endereço de entrega."),
  delivery_neighborhood: z.string().optional(),
  delivery_city: z.string().optional(),
  delivery_reference: z.string().optional(),
  delivery_date: z.string().min(10, "Informe a data de entrega."),
  delivery_time: z.string().min(4),
  pickup_date: z.string().min(10, "Informe a data de retirada."),
  pickup_time: z.string().min(4),
  delivery_driver_id: z.string().uuid().nullable().optional(),
  pickup_driver_id: z.string().uuid().nullable().optional(),
  status: z
    .enum([
      "rascunho",
      "confirmada",
      "em_rota_entrega",
      "entregue",
      "em_rota_retirada",
      "concluida",
      "cancelada",
    ])
    .default("confirmada"),
  discount: z.coerce.number().min(0).default(0),
  delivery_fee: z.coerce.number().min(0).default(0),
  deposit_percent: z.coerce.number().min(0).max(100).default(50),
  deposit_payment_method: z.string().default("Pix"),
  deposit_paid: z.boolean().default(false),
  balance_payment_method: z.string().default("Pix"),
  balance_paid: z.boolean().default(false),
  notes: z.string().optional(),
  items: z.array(orderItemSchema).min(1, "Adicione pelo menos um equipamento à OS."),
});

export type OrderPayloadInput = z.infer<typeof orderPayloadSchema>;

export async function saveServiceOrderAction(input: OrderPayloadInput) {
  const { userId, company } = await requireModule("orders");
  const parsed = orderPayloadSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados da OS inválidos." };
  }

  const data = parsed.data;
  const supabase = await createClient();

  let customerId = data.customer_id ?? null;

  // Cadastro rápido de cliente direto pela OS
  if (data.customer_mode === "new") {
    if (!data.new_customer_name?.trim() || !data.new_customer_phone?.trim()) {
      return { error: "Informe o nome e o telefone do novo cliente." };
    }
    const { data: createdCustomer, error: custErr } = await supabase
      .from("customers")
      .insert({
        company_id: company.id,
        name: data.new_customer_name.trim(),
        phone: data.new_customer_phone.trim(),
        address: data.delivery_address.trim(),
        neighborhood: data.delivery_neighborhood?.trim() || null,
        city: data.delivery_city?.trim() || null,
        reference_point: data.delivery_reference?.trim() || null,
      })
      .select("id")
      .single();

    if (custErr || !createdCustomer) {
      return { error: "Não foi possível cadastrar o cliente." };
    }
    customerId = createdCustomer.id;
  }

  if (!customerId) {
    return { error: "Selecione um cliente ou cadastre um novo." };
  }

  const subtotal = data.items.reduce(
    (acc, item) => acc + item.quantity * item.unit_price,
    0
  );
  const totalAmount = Math.max(0, subtotal - data.discount + data.delivery_fee);
  const depositAmount = Number(
    ((totalAmount * data.deposit_percent) / 100).toFixed(2)
  );
  const balanceAmount = Number(Math.max(0, totalAmount - depositAmount).toFixed(2));

  const orderRow = {
    company_id: company.id,
    customer_id: customerId,
    delivery_address: data.delivery_address.trim(),
    delivery_neighborhood: data.delivery_neighborhood?.trim() || null,
    delivery_city: data.delivery_city?.trim() || null,
    delivery_reference: data.delivery_reference?.trim() || null,
    delivery_date: data.delivery_date,
    delivery_time: data.delivery_time,
    pickup_date: data.pickup_date,
    pickup_time: data.pickup_time,
    delivery_driver_id: data.delivery_driver_id || null,
    pickup_driver_id: data.pickup_driver_id || data.delivery_driver_id || null,
    status: data.status,
    subtotal,
    discount: data.discount,
    delivery_fee: data.delivery_fee,
    total_amount: totalAmount,
    deposit_percent: data.deposit_percent,
    deposit_amount: depositAmount,
    deposit_payment_method: data.deposit_payment_method,
    deposit_paid: data.deposit_paid,
    deposit_paid_at: data.deposit_paid ? new Date().toISOString() : null,
    balance_amount: balanceAmount,
    balance_payment_method: data.balance_payment_method,
    balance_paid: data.balance_paid,
    balance_paid_at: data.balance_paid ? new Date().toISOString() : null,
    notes: data.notes?.trim() || null,
    created_by: userId,
  };

  let orderId = data.id;

  if (orderId) {
    const { error: updErr } = await supabase
      .from("service_orders")
      .update(orderRow)
      .eq("id", orderId)
      .eq("company_id", company.id);

    if (updErr) return { error: "Erro ao atualizar a Ordem de Serviço." };

    await supabase
      .from("service_order_items")
      .delete()
      .eq("service_order_id", orderId)
      .eq("company_id", company.id);
  } else {
    const { data: created, error: insErr } = await supabase
      .from("service_orders")
      .insert(orderRow)
      .select("id")
      .single();

    if (insErr || !created) {
      return { error: "Erro ao criar a Ordem de Serviço." };
    }
    orderId = created.id;
  }

  const itemsPayload = data.items.map((item) => ({
    company_id: company.id,
    service_order_id: orderId!,
    equipment_id: item.equipment_id || null,
    equipment_name: item.equipment_name.trim(),
    quantity: item.quantity,
    unit_price: item.unit_price,
    unit_cost: item.unit_cost,
  }));

  const { error: itemsErr } = await supabase
    .from("service_order_items")
    .insert(itemsPayload);

  if (itemsErr) {
    return { error: "OS criada, mas houve erro ao salvar os equipamentos." };
  }

  revalidatePath("/ordens");
  revalidatePath(`/ordens/${orderId}`);
  revalidatePath("/rotas");
  revalidatePath("/financeiro");
  revalidatePath("/crm");
  revalidatePath("/dashboard");

  return { success: true, orderId };
}

export async function updateOrderStatusAction(orderId: string, status: OrderStatus) {
  const { company } = await requireAuth();
  const supabase = await createClient();

  const { error } = await supabase
    .from("service_orders")
    .update({ status })
    .eq("id", orderId)
    .eq("company_id", company.id);

  if (error) {
    return { error: "Sem permissão ou erro ao atualizar status." };
  }

  revalidatePath("/ordens");
  revalidatePath(`/ordens/${orderId}`);
  revalidatePath("/rotas");
  revalidatePath("/dashboard");
  revalidatePath("/financeiro");
  return { success: true };
}

export async function toggleOrderPaymentAction(
  orderId: string,
  field: "deposit_paid" | "balance_paid",
  value: boolean
) {
  const { company } = await requireModule("orders");
  const supabase = await createClient();

  const updateData =
    field === "deposit_paid"
      ? { deposit_paid: value, deposit_paid_at: value ? new Date().toISOString() : null }
      : { balance_paid: value, balance_paid_at: value ? new Date().toISOString() : null };

  const { error } = await supabase
    .from("service_orders")
    .update(updateData)
    .eq("id", orderId)
    .eq("company_id", company.id);

  if (error) {
    return { error: "Erro ao atualizar pagamento." };
  }

  revalidatePath(`/ordens/${orderId}`);
  revalidatePath("/ordens");
  revalidatePath("/financeiro");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function assignRouteAction(input: {
  orderId: string;
  mode: "delivery" | "pickup";
  driverId: string | null;
  routeOrder: number;
}) {
  const { company } = await requireModule("routes");
  const supabase = await createClient();

  const updateData =
    input.mode === "delivery"
      ? {
          delivery_driver_id: input.driverId || null,
          delivery_route_order: Math.max(1, input.routeOrder),
        }
      : {
          pickup_driver_id: input.driverId || null,
          pickup_route_order: Math.max(1, input.routeOrder),
        };

  const { error } = await supabase
    .from("service_orders")
    .update(updateData)
    .eq("id", input.orderId)
    .eq("company_id", company.id);

  if (error) {
    return { error: "Erro ao atualizar rota do entregador." };
  }

  revalidatePath("/rotas");
  revalidatePath("/ordens");
  revalidatePath(`/ordens/${input.orderId}`);
  revalidatePath("/dashboard");
  return { success: true };
}
