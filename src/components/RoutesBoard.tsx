"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Truck,
  MapPin,
  Phone,
  Clock,
  Package,
  Printer,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  Calendar,
  ArrowUpDown,
} from "lucide-react";
import { assignRouteAction, updateOrderStatusAction } from "@/app/actions/orders";
import {
  buildMapsUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateBR,
} from "@/lib/formatters";
import {
  ORDER_STATUS_META,
  type Company,
  type OrderStatus,
  type Profile,
  type ServiceOrder,
} from "@/types/database";

interface RoutesBoardProps {
  date: string;
  mode: "delivery" | "pickup";
  orders: ServiceOrder[];
  drivers: Pick<Profile, "id" | "full_name" | "phone" | "role">[];
  currentProfile: Profile;
  company: Company;
}

export function RoutesBoard({
  date,
  mode,
  orders,
  drivers,
  currentProfile,
  company,
}: RoutesBoardProps) {
  const router = useRouter();
  const [driverFilter, setDriverFilter] = useState<string>(
    currentProfile.role === "driver" ? currentProfile.id : "ALL"
  );
  const [isPending, startTransition] = useTransition();

  const isDriverOnly = currentProfile.role === "driver";

  function navigate(nextDate: string, nextMode: "delivery" | "pickup") {
    router.push(`/rotas?data=${nextDate}&modo=${nextMode}`);
  }

  function shiftDate(days: number) {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + days);
    const next = d.toISOString().slice(0, 10);
    navigate(next, mode);
  }

  const visibleOrders = orders.filter((o) => {
    const assignedId =
      mode === "delivery" ? o.delivery_driver_id : o.pickup_driver_id;
    if (isDriverOnly) return assignedId === currentProfile.id;
    if (driverFilter === "ALL") return true;
    if (driverFilter === "UNASSIGNED") return !assignedId;
    return assignedId === driverFilter;
  });

  // Agrupa ordens por entregador para o Romaneio de Carga Consolidado
  const groupsMap = new Map<
    string,
    {
      driver: Pick<Profile, "id" | "full_name" | "phone"> | null;
      orders: ServiceOrder[];
      consolidatedItems: Map<string, number>;
    }
  >();

  for (const o of visibleOrders) {
    const driverObj = mode === "delivery" ? o.delivery_driver : o.pickup_driver;
    const key = driverObj?.id ?? "__unassigned__";
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        driver: driverObj ?? null,
        orders: [],
        consolidatedItems: new Map(),
      });
    }
    const g = groupsMap.get(key)!;
    g.orders.push(o);
    for (const item of o.items ?? []) {
      const prev = g.consolidatedItems.get(item.equipment_name) ?? 0;
      g.consolidatedItems.set(item.equipment_name, prev + item.quantity);
    }
  }

  const groups = Array.from(groupsMap.values());

  function handleAssign(orderId: string, driverId: string, routeOrder: number) {
    startTransition(async () => {
      const res = await assignRouteAction({
        orderId,
        mode,
        driverId: driverId || null,
        routeOrder,
      });
      if (res?.error) alert(res.error);
    });
  }

  function handleQuickStatus(orderId: string, nextStatus: OrderStatus) {
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, nextStatus);
      if (res?.error) alert(res.error);
    });
  }

  function buildDriverDaySummaryText(
    driverName: string,
    groupOrders: ServiceOrder[],
    consolidated: Map<string, number>
  ) {
    const loadList = Array.from(consolidated.entries())
      .map(([name, qty]) => `• ${qty}x ${name}`)
      .join("\n");

    const stopsText = groupOrders
      .map((o, idx) => {
        const stopNum =
          mode === "delivery" ? o.delivery_route_order : o.pickup_route_order;
        const time = mode === "delivery" ? o.delivery_time : o.pickup_time;
        const itemsStr = (o.items ?? [])
          .map((i) => `${i.quantity}x ${i.equipment_name}`)
          .join(", ");
        const pending =
          (!o.deposit_paid ? Number(o.deposit_amount) : 0) +
          (!o.balance_paid ? Number(o.balance_amount) : 0);

        return [
          `*Parada #${stopNum || idx + 1} — ${time} (OS #${o.order_number})*`,
          `Cliente: ${o.customer?.name ?? "-"} (${o.customer?.phone ?? "-"})`,
          `Endereço: ${o.delivery_address}${o.delivery_neighborhood ? ` - ${o.delivery_neighborhood}` : ""}`,
          o.delivery_reference ? `Ref: ${o.delivery_reference}` : null,
          `Itens: ${itemsStr}`,
          pending > 0 ? `COBRAR NO LOCAL: ${formatCurrency(pending)}` : `Pagamento quitado`,
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n");

    return [
      `*ROTA DE ${mode === "delivery" ? "ENTREGAS" : "RETIRADAS"} — ${formatDateBR(date)}*`,
      `*${company.name}* | Entregador: ${driverName}`,
      ``,
      `*ROMANEIO DE CARGA (TOTAL):*`,
      loadList || "• Sem itens",
      ``,
      `*PARADAS (${groupOrders.length}):*`,
      stopsText,
    ].join("\n");
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isDriverOnly ? "Minhas Rotas do Dia" : "Gestão de Rotas e Entregas"}
          </h1>
          <p className="text-sm text-slate-500">
            Distribua entregas entre entregadores, defina a ordem de paradas e gere o romaneio de carga.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Imprimir Folha de Rota
        </button>
      </div>

      {/* Cabeçalho exclusivo de Impressão */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
        <h1 className="text-xl font-bold uppercase">{company.name}</h1>
        <p className="text-sm">
          Folha de Rota ({mode === "delivery" ? "ENTREGAS" : "RETIRADAS"}) — Data:{" "}
          <strong>{formatDateBR(date)}</strong>
        </p>
      </div>

      {/* Controles de Data, Modo e Filtro de Entregador */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => navigate(date, "delivery")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                mode === "delivery"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Entregas
            </button>
            <button
              type="button"
              onClick={() => navigate(date, "pickup")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                mode === "pickup"
                  ? "bg-purple-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Retiradas
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              ← Anterior
            </button>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={date}
                onChange={(e) => navigate(e.target.value, mode)}
                className="pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              Próximo →
            </button>
          </div>
        </div>

        {!isDriverOnly && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Entregador:</span>
            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">Todos ({orders.length} OS)</option>
              <option value="UNASSIGNED">Sem entregador atribuído</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Lista de Rotas agrupadas por Entregador */}
      {groups.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          <Truck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          Nenhuma {mode === "delivery" ? "entrega" : "retirada"} programada para{" "}
          <strong>{formatDateBR(date)}</strong>.
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => {
            const driverName = group.driver?.full_name ?? "Sem Entregador Atribuído";
            const whatsappRouteMsg = buildDriverDaySummaryText(
              driverName,
              group.orders,
              group.consolidatedItems
            );

            return (
              <section
                key={group.driver?.id ?? "unassigned"}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden print-break-inside-avoid"
              >
                {/* Header do Entregador + Romaneio Consolidado */}
                <div className="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base">{driverName}</h2>
                      <p className="text-xs text-slate-300">
                        {group.orders.length}{" "}
                        {group.orders.length === 1 ? "parada" : "paradas"} em{" "}
                        {formatDateBR(date)}
                      </p>
                    </div>
                  </div>

                  {group.driver && (
                    <a
                      href={buildWhatsAppUrl(group.driver.phone, whatsappRouteMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="no-print inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Enviar Rota Completa no WhatsApp
                    </a>
                  )}
                </div>

                {/* Romaneio de Carga (O que colocar no veículo) */}
                <div className="px-5 py-3 bg-indigo-50/70 border-b border-indigo-100">
                  <div className="text-xs font-bold uppercase text-indigo-900 flex items-center gap-1.5 mb-2">
                    <Package className="w-3.5 h-3.5" />
                    Romaneio de Carga Consolidado (Equipamentos no Veículo):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(group.consolidatedItems.entries()).map(([name, qty]) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-xs font-medium text-slate-800"
                      >
                        <strong className="text-indigo-700">{qty}x</strong> {name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Paradas / OS */}
                <div className="divide-y divide-slate-200">
                  {group.orders.map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status as OrderStatus];
                    const currentOrderNum =
                      mode === "delivery"
                        ? order.delivery_route_order
                        : order.pickup_route_order;
                    const currentDriverId =
                      (mode === "delivery"
                        ? order.delivery_driver_id
                        : order.pickup_driver_id) ?? "";
                    const timeStr =
                      mode === "delivery" ? order.delivery_time : order.pickup_time;
                    const pendingAmount =
                      (!order.deposit_paid ? Number(order.deposit_amount) : 0) +
                      (!order.balance_paid ? Number(order.balance_amount) : 0);

                    return (
                      <div
                        key={order.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                      >
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">
                              Parada #{currentOrderNum}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                              <Clock className="w-3 h-3" /> {timeStr}
                            </span>
                            <Link
                              href={`/ordens/${order.id}`}
                              className="font-bold text-indigo-700 hover:underline text-sm"
                            >
                              OS #{order.order_number}
                            </Link>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium border ${statusMeta.color}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>

                          <div className="text-sm font-semibold text-slate-900">
                            {order.customer?.name}{" "}
                            <span className="font-normal text-slate-500">
                              • {order.customer?.phone}
                            </span>
                          </div>

                          <div className="text-sm text-slate-700 flex items-start gap-1.5">
                            <MapPin className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                            <span>
                              {order.delivery_address}
                              {order.delivery_neighborhood
                                ? ` — ${order.delivery_neighborhood}`
                                : ""}
                              {order.delivery_city ? ` (${order.delivery_city})` : ""}
                              {order.delivery_reference && (
                                <span className="block text-xs text-slate-500">
                                  Ref: {order.delivery_reference}
                                </span>
                              )}
                            </span>
                          </div>

                          {/* Equipamentos desta OS */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(order.items ?? []).map((item) => (
                              <span
                                key={item.id}
                                className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-medium"
                              >
                                {item.quantity}x {item.equipment_name}
                              </span>
                            ))}
                          </div>

                          {pendingAmount > 0 ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                              Receber no local: {formatCurrency(pendingAmount)}
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Pagamento 100% quitado
                            </div>
                          )}
                        </div>

                        {/* Controles de Distribuição + Ações do Entregador */}
                        <div className="flex flex-col gap-2.5 lg:w-72 shrink-0 no-print">
                          {!isDriverOnly && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                              <div className="text-[11px] font-semibold uppercase text-slate-500 flex items-center gap-1">
                                <ArrowUpDown className="w-3 h-3" /> Distribuir Rota
                              </div>
                              <div className="flex gap-2">
                                <select
                                  disabled={isPending}
                                  value={currentDriverId}
                                  onChange={(e) =>
                                    handleAssign(
                                      order.id,
                                      e.target.value,
                                      currentOrderNum
                                    )
                                  }
                                  className="flex-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                >
                                  <option value="">Sem entregador</option>
                                  {drivers.map((d) => (
                                    <option key={d.id} value={d.id}>
                                      {d.full_name}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="number"
                                  min={1}
                                  max={99}
                                  disabled={isPending}
                                  defaultValue={currentOrderNum}
                                  onBlur={(e) => {
                                    const val = Number(e.target.value) || 1;
                                    if (val !== currentOrderNum) {
                                      handleAssign(order.id, currentDriverId, val);
                                    }
                                  }}
                                  title="Ordem da parada"
                                  className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-center font-semibold"
                                />
                              </div>
                            </div>
                          )}

                          {/* Botões Rápidos de Campo */}
                          <div className="grid grid-cols-2 gap-2">
                            <a
                              href={buildMapsUrl(
                                order.delivery_address,
                                order.delivery_neighborhood,
                                order.delivery_city
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                            >
                              <MapPin className="w-3.5 h-3.5 text-rose-500" /> Maps
                            </a>
                            <a
                              href={buildWhatsAppUrl(
                                order.customer?.phone,
                                `Olá ${order.customer?.name}, sou da ${company.name} e estou a caminho para a ${mode === "delivery" ? "entrega" : "retirada"} da OS #${order.order_number}!`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium"
                            >
                              <Phone className="w-3.5 h-3.5" /> Cliente
                            </a>
                          </div>

                          <div className="flex gap-2">
                            {mode === "delivery" &&
                              order.status === "confirmada" && (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickStatus(order.id, "em_rota_entrega")
                                  }
                                  className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Iniciar Entrega
                                </button>
                              )}
                            {mode === "delivery" &&
                              (order.status === "em_rota_entrega" ||
                                order.status === "confirmada") && (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickStatus(order.id, "entregue")
                                  }
                                  className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Marcar Entregue
                                </button>
                              )}
                            {mode === "pickup" &&
                              order.status !== "concluida" && (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickStatus(order.id, "concluida")
                                  }
                                  className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirmar Retirada
                                </button>
                              )}
                            <Link
                              href={`/ordens/${order.id}`}
                              className="inline-flex items-center justify-center px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                              title="Abrir OS completa"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
