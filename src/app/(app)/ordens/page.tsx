import Link from "next/link";
import { Plus, ClipboardList, Eye } from "lucide-react";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDateBR } from "@/lib/formatters";
import { ORDER_STATUS_META, type OrderStatus } from "@/types/database";

export default async function OrdensPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireModule("orders");
  const params = await searchParams;
  const statusFilter = params.status ?? "ALL";
  const query = (params.q ?? "").trim().toLowerCase();

  const supabase = await createClient();
  let dbQuery = supabase
    .from("service_orders")
    .select(
      `
      id, order_number, delivery_date, delivery_time, pickup_date, status,
      total_amount, deposit_amount, deposit_paid, balance_amount, balance_paid,
      customer:customers(name, phone),
      delivery_driver:profiles!service_orders_delivery_driver_id_fkey(full_name)
    `
    )
    .order("delivery_date", { ascending: false })
    .order("order_number", { ascending: false })
    .limit(150);

  if (statusFilter !== "ALL") {
    dbQuery = dbQuery.eq("status", statusFilter);
  }

  const { data } = await dbQuery;

  const orders = (data ?? []).filter((o) => {
    if (!query) return true;
    const customer = Array.isArray(o.customer) ? o.customer[0] : o.customer;
    return (
      String(o.order_number).includes(query) ||
      (customer?.name ?? "").toLowerCase().includes(query) ||
      (customer?.phone ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ordens de Serviço</h1>
          <p className="text-sm text-slate-500">
            Controle completo de locações, sinais de 50%, PDF e envio via WhatsApp.
          </p>
        </div>
        <Link
          href="/ordens/nova"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Nova Ordem de Serviço
        </Link>
      </div>

      {/* Filtros */}
      <form className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Buscar por nº da OS, nome ou telefone do cliente..."
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
        <select
          name="status"
          defaultValue={statusFilter}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="ALL">Todos os status</option>
          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium cursor-pointer"
        >
          Filtrar
        </button>
      </form>

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
        {orders.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Nenhuma Ordem de Serviço encontrada.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">OS</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Entrega / Retirada</th>
                <th className="px-4 py-3">Entregador</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Pagamento</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => {
                const customer = Array.isArray(o.customer)
                  ? o.customer[0]
                  : o.customer;
                const driver = Array.isArray(o.delivery_driver)
                  ? o.delivery_driver[0]
                  : o.delivery_driver;
                const meta = ORDER_STATUS_META[o.status as OrderStatus];
                return (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      #{o.order_number}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{customer?.name}</div>
                      <div className="text-xs text-slate-500">{customer?.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>
                        <strong>Ent:</strong> {formatDateBR(o.delivery_date)} ({o.delivery_time})
                      </div>
                      <div>
                        <strong>Ret:</strong> {formatDateBR(o.pickup_date)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {driver?.full_name ?? (
                        <span className="text-amber-600 text-xs font-medium">
                          Sem entregador
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(o.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-center text-xs">
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          className={
                            o.deposit_paid
                              ? "text-emerald-700 font-medium"
                              : "text-amber-700"
                          }
                        >
                          Sinal: {o.deposit_paid ? "Pago" : "Pendente"}
                        </span>
                        <span
                          className={
                            o.balance_paid
                              ? "text-emerald-700 font-medium"
                              : "text-slate-500"
                          }
                        >
                          Saldo: {o.balance_paid ? "Pago" : "Pendente"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.color}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/ordens/${o.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" /> Abrir
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
