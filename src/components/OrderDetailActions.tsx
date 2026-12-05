"use client";

import { useState, useTransition } from "react";
import {
  Printer,
  Copy,
  Check,
  MessageCircle,
  Truck,
  CheckCircle2,
  CircleDollarSign,
} from "lucide-react";
import {
  toggleOrderPaymentAction,
  updateOrderStatusAction,
} from "@/app/actions/orders";
import {
  buildOrderTextForCustomer,
  buildOrderTextForDriver,
  buildWhatsAppUrl,
} from "@/lib/formatters";
import {
  ORDER_STATUS_META,
  type Company,
  type OrderStatus,
  type ServiceOrder,
} from "@/types/database";

interface Props {
  order: ServiceOrder;
  company: Company;
  canManageOrders: boolean;
}

export function OrderDetailActions({ order, company, canManageOrders }: Props) {
  const [copiedType, setCopiedType] = useState<"customer" | "driver" | null>(null);
  const [isPending, startTransition] = useTransition();

  const customerText = buildOrderTextForCustomer(order, company);
  const driverText = buildOrderTextForDriver(order, company);

  async function handleCopy(type: "customer" | "driver") {
    const text = type === "customer" ? customerText : driverText;
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  }

  function handleStatusChange(newStatus: OrderStatus) {
    startTransition(async () => {
      const res = await updateOrderStatusAction(order.id, newStatus);
      if (res?.error) alert(res.error);
    });
  }

  function handleTogglePayment(field: "deposit_paid" | "balance_paid", next: boolean) {
    startTransition(async () => {
      const res = await toggleOrderPaymentAction(order.id, field, next);
      if (res?.error) alert(res.error);
    });
  }

  return (
    <div className="space-y-4 no-print">
      {/* Barra Principal de Ações: PDF, Texto e WhatsApp */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Imprimir / Salvar PDF
        </button>

        <a
          href={buildWhatsAppUrl(order.customer?.phone, customerText)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp Cliente
        </a>

        <a
          href={buildWhatsAppUrl(order.delivery_driver?.phone, driverText)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          <Truck className="w-4 h-4" />
          WhatsApp Entregador
        </a>

        <button
          type="button"
          onClick={() => handleCopy("customer")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
        >
          {copiedType === "customer" ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" /> Copiado (Cliente)
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" /> Copiar Texto (Cliente)
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleCopy("driver")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
        >
          {copiedType === "driver" ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" /> Copiado (Entregador)
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" /> Copiar Texto (Rota)
            </>
          )}
        </button>
      </div>

      {/* Controles Rápidos de Status e Pagamentos */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase text-slate-500 mr-1">
            Status da OS:
          </span>
          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => {
            const active = order.status === st;
            return (
              <button
                key={st}
                type="button"
                disabled={isPending || active}
                onClick={() => handleStatusChange(st)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  active
                    ? `${ORDER_STATUS_META[st].color} ring-2 ring-indigo-500/40`
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {ORDER_STATUS_META[st].label}
              </button>
            );
          })}
        </div>

        {canManageOrders && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleTogglePayment("deposit_paid", !order.deposit_paid)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                order.deposit_paid
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
              }`}
            >
              {order.deposit_paid ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <CircleDollarSign className="w-3.5 h-3.5" />
              )}
              {order.deposit_paid ? "Sinal Pago" : "Marcar Sinal como Pago"}
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() => handleTogglePayment("balance_paid", !order.balance_paid)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                order.balance_paid
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
              }`}
            >
              {order.balance_paid ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <CircleDollarSign className="w-3.5 h-3.5" />
              )}
              {order.balance_paid ? "Saldo Quitado" : "Marcar Saldo como Pago"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
