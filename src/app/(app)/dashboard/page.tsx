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
  CalendarDays,
  Sparkles,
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

function addDaysISO(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default async function DashboardPage() {
  const { company } = await requireModule("dashboard");
  const supabase = await createClient();
  const today = todayISO();
  const weekEnd = addDaysISO(today, 6);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [
    { data: deliveriesToday },
    { data: pickupsToday },
    { data: weekOrders },
    { data: monthFinancials },
    { data: anniversaryAlerts },
  ] = await Promise.all([
    supabase
      .from("service_orders")
      .select(
        "id, order_number, delivery_time, delivery_address, delivery_neighborhood, status, total_amount, deposit_paid, customer:customers(name, phone), delivery_driver:profiles!service_orders_delivery_driver_id_fkey(full_name)"
      )
      .eq("delivery_date", today)
      .neq("status", "cancelada")
      .order("delivery_route_order", { ascending: true }),
    supabase
      .from("service_orders")
      .select("id")
      .eq("pickup_date", today)
      .neq("status", "cancelada"),
    supabase
      .from("service_orders")
      .select("id, delivery_date")
      .gte("delivery_date", today)
      .lte("delivery_date", weekEnd)
      .neq("status", "cancelada"),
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

  // Monta os 7 dias para o gráfico de barras
  const weekCounts = Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysISO(today, i);
    const d = new Date(`${iso}T12:00:00`);
    const count = (weekOrders ?? []).filter((o) => o.delivery_date === iso).length;
    return {
      iso,
      label: i === 0 ? "Hoje" : WEEKDAY_SHORT[d.getDay()],
      dayNum: iso.slice(8, 10),
      count,
    };
  });
  const maxWeekCount = Math.max(1, ...weekCounts.map((w) => w.count));

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Pontapé Inicial */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Visão Geral — {company.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Painel operacional de hoje ({formatDateBR(today)}) e reservas dos próximos dias.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/rotas?visao=semana"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 shadow-2xs"
          >
            <Truck className="w-4 h-4 text-indigo-600" />
            Agenda dos Entregadores
          </Link>
          <Link
            href="/ordens/nova"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold shadow-sm shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            Lançar Pedido / Reserva
          </Link>
        </div>
      </div>

      {/* Banner Pontapé Inicial (Fluxo Rápido) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Cliente entrou em contato? Comece lançando o pedido aqui
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              1. Verifique o estoque livre na data • 2. Registre o sinal de 50% • 3. A entrega aparece automaticamente na agenda do entregador.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/equipamentos"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Ver Catálogo
          </Link>
          <Link
            href="/ordens/nova"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Pedido (Reserva)
          </Link>
        </div>
      </div>

      {/* Cards KPI Premium (inspiração FinanceFlow) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-5 shadow-md shadow-indigo-600/15">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100 uppercase tracking-wider">
              Recebido no Mês
            </span>
            <div className="p-2 rounded-xl bg-white/15">
              <CheckCircle2 className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold mt-3">
            {formatCurrency(paidIncome)}
          </div>
          <div className="text-xs text-blue-100 mt-1.5">
            Sinais de 50% e saldos quitados
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-5 shadow-md shadow-emerald-600/15">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-50 uppercase tracking-wider">
              Entregas Hoje
            </span>
            <div className="p-2 rounded-xl bg-white/15">
              <Truck className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold mt-3">
            {deliveriesToday?.length ?? 0}
          </div>
          <div className="text-xs text-emerald-50 mt-1.5">
            Retiradas programadas hoje: <strong>{pickupsToday?.length ?? 0}</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              A Receber (Pendente)
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 mt-3">
            {formatCurrency(pendingIncome)}
          </div>
          <div className="text-xs text-amber-700 font-medium mt-1.5">
            Saldos e sinais pendentes no mês
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Alertas CRM (1 Ano)
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <BellRing className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 mt-3">
            {alerts.length}
          </div>
          <div className="text-xs text-rose-600 font-medium mt-1.5">
            Clientes prontos para fidelizar
          </div>
        </div>
      </div>

      {/* Gráfico Semanal de Reservas + Entregas de Hoje + CRM */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna Esquerda (2/3): Gráfico Semanal + Entregas Hoje */}
        <div className="lg:col-span-2 space-y-6">
          {/* Gráfico de Barras: Próximos 7 dias */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-600" />
                <div>
                  <h2 className="font-semibold text-slate-900 text-sm sm:text-base">
                    Volume de Entregas (Próximos 7 dias)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Clique em qualquer dia para abrir a rota e romaneio
                  </p>
                </div>
              </div>
              <Link
                href="/rotas?visao=semana"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Agenda completa <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36 pt-4">
              {weekCounts.map((day) => {
                const heightPct =
                  day.count > 0 ? Math.max(18, Math.round((day.count / maxWeekCount) * 100)) : 8;
                return (
                  <Link
                    key={day.iso}
                    href={`/rotas?data=${day.iso}`}
                    className="group flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-600">
                      {day.count}
                    </span>
                    <div className="w-full max-w-[38px] bg-slate-100 rounded-t-lg flex items-end h-20 overflow-hidden">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-lg transition-all ${
                          day.count > 0
                            ? "bg-gradient-to-t from-indigo-600 to-blue-500 group-hover:from-indigo-700 group-hover:to-blue-600"
                            : "bg-slate-200"
                        }`}
                      />
                    </div>
                    <div className="text-center leading-tight">
                      <div className="text-[11px] font-semibold text-slate-700">
                        {day.label}
                      </div>
                      <div className="text-[10px] text-slate-400">{day.dayNum}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Entregas de Hoje */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-600" />
                <h2 className="font-semibold text-slate-900">
                  Entregas Programadas para Hoje
                </h2>
              </div>
              <Link
                href="/rotas"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Gerenciar rotas <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!deliveriesToday || deliveriesToday.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhuma entrega programada para hoje.{" "}
                <Link
                  href="/ordens/nova"
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  Lançar primeiro pedido →
                </Link>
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
                      className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/80 transition"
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
        </div>

        {/* Coluna Direita: Alertas de Fidelização (1 Ano) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden h-fit">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-rose-600" />
              <h2 className="font-semibold text-slate-900">Fidelização (1 Ano)</h2>
            </div>
            <Link
              href="/crm?filtro=aniversario"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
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
                        className="font-semibold text-sm text-slate-900 hover:text-indigo-600 block truncate"
                      >
                        {c.name}
                      </Link>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Última: {formatDateBR(c.last_rental_date)} (
                        {c.days_since_last_rental} dias)
                      </div>
                      <div className="text-xs text-emerald-700 font-semibold mt-0.5">
                        Total: {formatCurrency(c.total_revenue)}
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppUrl(c.phone, msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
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
