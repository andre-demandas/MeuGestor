import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, BellRing } from "lucide-react";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateBR,
} from "@/lib/formatters";
import { CustomerInteractionsPanel } from "@/components/CustomerInteractionsPanel";
import {
  ORDER_STATUS_META,
  type CrmCustomerSummary,
  type OrderStatus,
} from "@/types/database";

export default async function CrmDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireModule("crm");
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: orders }, { data: interactions }] =
    await Promise.all([
      supabase
        .from("v_crm_customers_summary")
        .select("*")
        .eq("id", id)
        .single(),
      supabase
        .from("service_orders")
        .select("id, order_number, delivery_date, total_amount, status")
        .eq("customer_id", id)
        .order("delivery_date", { ascending: false }),
      supabase
        .from("customer_interactions")
        .select("id, interaction_type, notes, created_at")
        .eq("customer_id", id)
        .order("created_at", { ascending: false }),
    ]);

  if (!customer) notFound();
  const c = customer as CrmCustomerSummary;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/crm"
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{c.name}</h1>
              {c.near_one_year_alert && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                  <BellRing className="w-3.5 h-3.5" /> Próximo de 1 ano
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500">
              {c.phone} {c.address ? `• ${c.address}` : ""}
            </p>
          </div>
        </div>
        <a
          href={buildWhatsAppUrl(
            c.phone,
            `Olá ${c.name}, tudo bem? Aqui é da ${company.name}!`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
        >
          <MessageCircle className="w-4 h-4" />
          Chamar no WhatsApp
        </a>
      </div>

      {/* KPIs do Cliente */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total de Locações</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {c.total_orders}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Faturamento Acumulado</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatCurrency(c.total_revenue)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Margem de Contribuição</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatCurrency(c.contribution_margin)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Última Locação</div>
          <div className="text-lg font-bold text-slate-900 mt-1">
            {formatDateBR(c.last_rental_date)}
          </div>
          {c.days_since_last_rental !== null && (
            <div className="text-xs text-slate-500">
              há {c.days_since_last_rental} dias
            </div>
          )}
        </div>
      </div>

      {/* Ordens de Serviço do Cliente */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-slate-900">
          Ordens de Serviço Vinculadas
        </div>
        {!orders || orders.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Nenhuma OS registrada para este cliente.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {orders.map((o) => {
              const meta = ORDER_STATUS_META[o.status as OrderStatus];
              return (
                <Link
                  key={o.id}
                  href={`/ordens/${o.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50"
                >
                  <div>
                    <span className="font-semibold text-indigo-700">
                      OS #{o.order_number}
                    </span>
                    <span className="text-xs text-slate-500 ml-3">
                      Entrega: {formatDateBR(o.delivery_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-900 text-sm">
                      {formatCurrency(o.total_amount)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium border ${meta.color}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <CustomerInteractionsPanel
        customerId={c.id}
        interactions={interactions ?? []}
      />
    </div>
  );
}
