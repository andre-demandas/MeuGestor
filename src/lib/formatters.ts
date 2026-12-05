import type { Company, ServiceOrder } from "@/types/database";

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function todayISO(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function sanitizePhoneForWhatsApp(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  return `55${digits}`;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const clean = sanitizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  if (!clean) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${clean}?text=${encoded}`;
}

export function buildMapsUrl(address: string, neighborhood?: string | null, city?: string | null): string {
  const parts = [address, neighborhood, city].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts)}`;
}

export function buildOrderTextForCustomer(order: ServiceOrder, company: Company): string {
  const itemsText = (order.items ?? [])
    .map(
      (item) =>
        `• ${item.quantity}x ${item.equipment_name} (${formatCurrency(item.total_price)})`
    )
    .join("\n");

  const fullAddress = [
    order.delivery_address,
    order.delivery_neighborhood,
    order.delivery_city,
  ]
    .filter(Boolean)
    .join(" - ");

  return [
    `*ORDEM DE SERVIÇO #${order.order_number}*`,
    `*${company.name}*`,
    ``,
    `*Cliente:* ${order.customer?.name ?? "Não informado"}`,
    `*Telefone:* ${order.customer?.phone ?? "-"}`,
    `*Endereço de Entrega:* ${fullAddress}`,
    order.delivery_reference ? `*Referência:* ${order.delivery_reference}` : null,
    ``,
    `*Entrega:* ${formatDateBR(order.delivery_date)} às ${order.delivery_time}`,
    `*Retirada:* ${formatDateBR(order.pickup_date)} às ${order.pickup_time}`,
    ``,
    `*Equipamentos Locados:*`,
    itemsText || "• Nenhum item registrado",
    ``,
    `*Resumo Financeiro:*`,
    `• Valor Total: ${formatCurrency(order.total_amount)}`,
    `• Sinal (${order.deposit_percent}%): ${formatCurrency(order.deposit_amount)} (${order.deposit_payment_method}) - ${order.deposit_paid ? "PAGO" : "PENDENTE"}`,
    `• Saldo Restante: ${formatCurrency(order.balance_amount)} (${order.balance_payment_method}) - ${order.balance_paid ? "PAGO" : "PENDENTE"}`,
    order.notes ? `\n*Observações:* ${order.notes}` : null,
    ``,
    `Obrigado pela preferência!`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildOrderTextForDriver(order: ServiceOrder, company: Company): string {
  const itemsText = (order.items ?? [])
    .map((item) => `• ${item.quantity}x ${item.equipment_name}`)
    .join("\n");

  const fullAddress = [
    order.delivery_address,
    order.delivery_neighborhood,
    order.delivery_city,
  ]
    .filter(Boolean)
    .join(" - ");

  const pendingToCollect =
    (!order.deposit_paid ? Number(order.deposit_amount) : 0) +
    (!order.balance_paid ? Number(order.balance_amount) : 0);

  return [
    `*ROTA / ORDEM DE SERVIÇO #${order.order_number}*`,
    `*${company.name}*`,
    ``,
    `*Parada #${order.delivery_route_order}*`,
    `*Cliente:* ${order.customer?.name ?? "-"}`,
    `*Telefone:* ${order.customer?.phone ?? "-"}`,
    `*Endereço:* ${fullAddress}`,
    order.delivery_reference ? `*Ponto de Referência:* ${order.delivery_reference}` : null,
    `*Maps:* ${buildMapsUrl(order.delivery_address, order.delivery_neighborhood, order.delivery_city)}`,
    ``,
    `*Entrega:* ${formatDateBR(order.delivery_date)} às ${order.delivery_time}`,
    `*Retirada:* ${formatDateBR(order.pickup_date)} às ${order.pickup_time}`,
    ``,
    `*Equipamentos e Quantidades:*`,
    itemsText || "• Nenhum item",
    ``,
    pendingToCollect > 0
      ? `*VALOR A RECEBER NO LOCAL:* ${formatCurrency(pendingToCollect)}`
      : `*PAGAMENTO:* 100% quitado`,
    order.notes ? `\n*Obs:* ${order.notes}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
