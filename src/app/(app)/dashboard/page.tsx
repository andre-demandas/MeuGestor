import Link from "next/link";
import {
  Truck,
  ClipboardList,
  Wallet,
  BellRing,
  ArrowRight,
  Clock,
  CheckCircle2,
  Plus,
  MessageCircle,
} from "lucide-react";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateBR,
  todayISO,
} from "@/lib/formatters";
import {
  ORDER_STATUS_META,
  type CrmCustomerSummary,
  type OrderStatus,
} from "@/types/database";

export default async function DashboardPage() {
  const { company } = await requireModule("dashboard");
  const supabase = await createClient();
  const today = todayISO();
  const monthStart = `${today.slice(0, 7)}-01`;

  const [
    { data: deliveriesToday },
    { data: pickupsToday },
    { data: monthFinancials },
    { data: anniversaryAlerts },
  ] = await Promise.all([
    supabase
      .from("service_orders")
      .select(
        "id, order_number, delivery_time, delivery_address, delivery_neighborhood, status, total_amount, customer:customers(name, phone), delivery_driver:profiles!service_orders_delivery_driver_id_fkey(full_name)"
      )
      .eq("delivery_date", today)
      .neq("status", "cancelada")
      .order("delivery_route_order", { ascending: true }),
    supabase
      .from("service_orders")
      .select(
        "id, order_number, pickup_time, delivery_address, delivery_neighborhood, status, customer:customers(name), pickup_driver:profiles!service_orders_pickup_driver_id_fkey(full_name)"
      )
      .eq("pickup_date", today)
      .neq("status", "cancelada")
      .order("pickup_route_order", { ascending: true }),
    supabase
      .from("financial_transactions")
      .select("type, status, amount")
      .gte("due_date", monthStart),
    supabase
      .from("v_crm_customers_summary")
      .select("*")
      .eq("near_one_year_alert", true)
      .order("days_since_last_rental", { ascending: false })
      .limit(5),
  ]);

  const paidIncome = (monthFinancials ?? [])
    .filter((t) => t.type === "income" && t.status === "paid")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const pendingIncome = (monthFinancials ?? [])
    .filter((t) => t.type === "income" && t.status === "pending")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const alerts = (anniversaryAlerts ?? []) as CrmCustomerSummary[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Visão Geral — {company.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Resumo operacional de hoje ({formatDateBR(today)}) e indicadores do mês.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/rotas"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <Truck className="w-4 h-4 text-indigo-600" />
            Painel de Rotas
          </Link>
          <Link
            href="/ordens/nova"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Nova OS
          </Link>
        </div>
      </div>

      {/* Cards KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Entregas Hoje</span>
            <Truck className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">
            {deliveriesToday?.length ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Retiradas hoje: <strong>{pickupsToday?.length ?? 0}</strong>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Recebido no Mês</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatCurrency(paidIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Sinais e saldos quitados</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>A Receber (Pendente)</span>
            <Wallet className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">
            {formatCurrency(pendingIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Valores pendentes de OS do mês</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Alertas CRM (1 Ano)</span>
            <BellRing className="w-5 h-5 text-rose-600" />
          </div>
          <div className="text-3xl font-bold text-rose-600 mt-2">{alerts.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            Clientes próximos de completar 1 ano
          </div>
        </div>
      </div>

      {/* Entregas do Dia + Alertas 1 Ano */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-indigo-600" />
              <h2 className="font-semibold text-slate-900">Entregas Programadas para Hoje</h2>
            </div>
            <Link
              href="/rotas"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Gerenciar rotas <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!deliveriesToday || deliveriesToday.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhuma entrega programada para hoje.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {deliveriesToday.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status as OrderStatus];
                const customer = Array.isArray(order.customer)
                  ? order.customer[0]
                  : order.customer;
                const driver = Array.isArray(order.delivery_driver)
                  ? order.delivery_driver[0]
                  : order.delivery_driver;
                return (
                  <Link
                    key={order.id}
                    href={`/ordens/${order.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-sm">
                          OS #{order.order_number}
                        </span>
                        <span className="text-sm text-slate-700 truncate">
                          {customer?.name}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {order.delivery_address}
                        {order.delivery_neighborhood
                          ? ` — ${order.delivery_neighborhood}`
                          : ""}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {order.delivery_time}
                        </span>
                        <span>
                          Entregador:{" "}
                          <strong className="text-slate-700">
                            {driver?.full_name ?? "Não atribuído"}
                          </strong>
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border ${statusMeta.color}`}
                    >
                      {statusMeta.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Alertas de Fidelização (1 Ano) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-rose-600" />
              <h2 className="font-semibold text-slate-900">Fidelização (1 Ano)</h2>
            </div>
            <Link
              href="/crm?filtro=aniversario"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Ver todos
            </Link>
          </div>

          {alerts.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Nenhum cliente próximo de completar 1 ano desde a última locação.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {alerts.map((c) => {
                const msg = `Olá ${c.name}! Tudo bem? Faz quase 1 ano desde a última festa que fizemos juntos pela ${company.name}. Estamos com novidades em brinquedos e equipamentos — gostaria de reservar sua data deste ano?`;
                return (
                  <div key={c.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/crm/${c.id}`}
                        className="font-medium text-sm text-slate-900 hover:text-indigo-600 block truncate"
                      >
                        {c.name}
                      </Link>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Última locação: {formatDateBR(c.last_rental_date)} (
                        {c.days_since_last_rental} dias)
                      </div>
                      <div className="text-xs text-emerald-700 font-medium mt-0.5">
                        Total gasto: {formatCurrency(c.total_revenue)}
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppUrl(c.phone, msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
