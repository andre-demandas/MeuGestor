import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Phone, Calendar, Truck } from "lucide-react";
import { hasModuleAccess, requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buildMapsUrl, formatCurrency, formatDateBR } from "@/lib/formatters";
import { OrderDetailActions } from "@/components/OrderDetailActions";
import {
  ORDER_STATUS_META,
  type OrderStatus,
  type ServiceOrder,
} from "@/types/database";

export default async function OrdemDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile, company } = await requireAuth();
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("service_orders")
    .select(
      `
      *,
      customer:customers(*),
      delivery_driver:profiles!service_orders_delivery_driver_id_fkey(id, full_name, phone),
      pickup_driver:profiles!service_orders_pickup_driver_id_fkey(id, full_name, phone),
      items:service_order_items(*)
    `
    )
    .eq("id", id)
    .single();

  if (!data) {
    notFound();
  }

  const order = data as unknown as ServiceOrder;
  const statusMeta = ORDER_STATUS_META[order.status as OrderStatus];
  const fullAddress = [
    order.delivery_address,
    order.delivery_neighborhood,
    order.delivery_city,
  ]
    .filter(Boolean)
    .join(" — ");

  const pendingTotal =
    (!order.deposit_paid ? Number(order.deposit_amount) : 0) +
    (!order.balance_paid ? Number(order.balance_amount) : 0);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <Link
            href={profile.role === "driver" ? "/rotas" : "/ordens"}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                Ordem de Serviço #{order.order_number}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusMeta.color}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Emitida em {formatDateBR(order.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Ações Interativas (ocultas na impressão) */}
      <OrderDetailActions
        order={order}
        company={company}
        canManageOrders={hasModuleAccess(profile, "orders")}
      />

      {/* Documento Imprimível (A4 / PDF) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 sm:p-8 space-y-6 print:border-0 print:shadow-none print:p-0">
        {/* Cabeçalho Empresa */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-slate-900">
          <div>
            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight">
              {company.name}
            </h2>
            <div className="text-xs text-slate-600 space-y-0.5 mt-1">
              {company.document && <div>CNPJ/CPF: {company.document}</div>}
              {company.phone && <div>Telefone / WhatsApp: {company.phone}</div>}
              {company.address && (
                <div>
                  {company.address}
                  {company.city ? ` - ${company.city}` : ""}
                </div>
              )}
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-xs uppercase font-semibold text-slate-500">
              Ordem de Serviço
            </div>
            <div className="text-2xl font-black text-slate-900">
              #{order.order_number}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              Status: <strong>{statusMeta.label}</strong>
            </div>
          </div>
        </div>

        {/* Dados do Cliente e Datas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-xs font-bold uppercase text-slate-500">
              Dados do Cliente e Local
            </div>
            <div className="font-semibold text-slate-900">
              {order.customer?.name}
            </div>
            <div className="text-sm text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {order.customer?.phone}
            </div>
            <div className="text-sm text-slate-700 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
              <span>{fullAddress}</span>
            </div>
            {order.delivery_reference && (
              <div className="text-xs text-slate-600">
                <strong>Referência:</strong> {order.delivery_reference}
              </div>
            )}
            <a
              href={buildMapsUrl(
                order.delivery_address,
                order.delivery_neighborhood,
                order.delivery_city
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="no-print inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline pt-1"
            >
              Abrir endereço no Google Maps →
            </a>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">
              Datas e Logística
            </div>
            <div className="text-sm text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>
                <strong>Entrega:</strong> {formatDateBR(order.delivery_date)} às{" "}
                {order.delivery_time}
              </span>
            </div>
            <div className="text-sm text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              <span>
                <strong>Retirada:</strong> {formatDateBR(order.pickup_date)} às{" "}
                {order.pickup_time}
              </span>
            </div>
            <div className="text-sm text-slate-800 flex items-center gap-2">
              <Truck className="w-4 h-4 text-slate-500" />
              <span>
                <strong>Entregador:</strong>{" "}
                {order.delivery_driver?.full_name ?? "A definir"} (Parada #
                {order.delivery_route_order})
              </span>
            </div>
            {order.pickup_driver &&
              order.pickup_driver.id !== order.delivery_driver?.id && (
                <div className="text-xs text-slate-600">
                  <strong>Retirada por:</strong> {order.pickup_driver.full_name}
                </div>
              )}
          </div>
        </div>

        {/* Itens / Equipamentos */}
        <div>
          <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">
            Equipamentos / Brinquedos Locados
          </h3>
          <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
              <tr>
                <th className="px-4 py-2.5 text-left">Equipamento</th>
                <th className="px-4 py-2.5 text-center">Qtd.</th>
                <th className="px-4 py-2.5 text-right">Valor Unit.</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(order.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {item.equipment_name}
                  </td>
                  <td className="px-4 py-2.5 text-center font-semibold">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-600">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                    {formatCurrency(item.total_price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-break-inside-avoid">
          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5 text-sm">
            <div className="text-xs font-bold uppercase text-slate-500 mb-1">
              Condições de Pagamento
            </div>
            <div className="flex justify-between">
              <span>
                Sinal ({order.deposit_percent}% — {order.deposit_payment_method}):
              </span>
              <span className="font-semibold">
                {formatCurrency(order.deposit_amount)}{" "}
                <span
                  className={
                    order.deposit_paid ? "text-emerald-700" : "text-amber-700"
                  }
                >
                  ({order.deposit_paid ? "PAGO" : "PENDENTE"})
                </span>
              </span>
            </div>
            <div className="flex justify-between">
              <span>Saldo ({order.balance_payment_method}):</span>
              <span className="font-semibold">
                {formatCurrency(order.balance_amount)}{" "}
                <span
                  className={
                    order.balance_paid ? "text-emerald-700" : "text-amber-700"
                  }
                >
                  ({order.balance_paid ? "PAGO" : "PENDENTE"})
                </span>
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 font-bold">
              <span>Valor pendente a receber:</span>
              <span className={pendingTotal > 0 ? "text-rose-700" : "text-emerald-700"}>
                {formatCurrency(pendingTotal)}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal equipamentos:</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {Number(order.delivery_fee) > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Taxa de entrega:</span>
                <span>{formatCurrency(order.delivery_fee)}</span>
              </div>
            )}
            {Number(order.discount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Desconto:</span>
                <span>- {formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-300 text-lg font-bold text-slate-900">
              <span>TOTAL DA LOCAÇÃO:</span>
              <span>{formatCurrency(order.total_amount)}</span>
            </div>
          </div>
        </div>

        {order.notes && (
          <div className="p-4 rounded-xl border border-slate-200 bg-amber-50/40 text-sm text-slate-700">
            <strong className="text-slate-900">Observações:</strong> {order.notes}
          </div>
        )}

        {/* Assinaturas para Impressão */}
        <div className="grid grid-cols-2 gap-8 pt-10 print-break-inside-avoid">
          <div className="text-center">
            <div className="border-t border-slate-400 pt-2 text-xs text-slate-600">
              Assinatura do Cliente ({order.customer?.name})
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-400 pt-2 text-xs text-slate-600">
              Responsável / Entregador ({company.name})
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
