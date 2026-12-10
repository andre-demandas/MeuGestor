"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Save,
  UserPlus,
  Users,
  CalendarCheck2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { saveServiceOrderAction } from "@/app/actions/orders";
import { getReservedQuantitiesAction } from "@/app/actions/availability";
import { formatCurrency, todayISO } from "@/lib/formatters";
import {
  PAYMENT_METHODS,
  type Customer,
  type Equipment,
  type OrderStatus,
  type Profile,
} from "@/types/database";

interface OrderFormProps {
  customers: Customer[];
  equipments: Equipment[];
  drivers: Pick<Profile, "id" | "full_name" | "role">[];
}

interface DraftItem {
  equipment_id: string;
  equipment_name: string;
  quantity: string;
  unit_price: string;
  unit_cost: number;
}

export function OrderForm({ customers, equipments, drivers }: OrderFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    customers.length > 0 ? "existing" : "new"
  );
  const [customerId, setCustomerId] = useState<string>(customers[0]?.id ?? "");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const initialCustomer = customers[0];
  const [deliveryAddress, setDeliveryAddress] = useState(
    initialCustomer?.address ?? ""
  );
  const [deliveryNeighborhood, setDeliveryNeighborhood] = useState(
    initialCustomer?.neighborhood ?? ""
  );
  const [deliveryCity, setDeliveryCity] = useState(initialCustomer?.city ?? "");
  const [deliveryReference, setDeliveryReference] = useState(
    initialCustomer?.reference_point ?? ""
  );

  const today = todayISO();
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [deliveryTime, setDeliveryTime] = useState("09:00");
  const [pickupDate, setPickupDate] = useState(today);
  const [pickupTime, setPickupTime] = useState("19:00");

  const [reservedMap, setReservedMap] = useState<Record<string, number>>({});
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  const [deliveryDriverId, setDeliveryDriverId] = useState("");
  const [pickupDriverId, setPickupDriverId] = useState("");
  const [status, setStatus] = useState<OrderStatus>("confirmada");

  const [items, setItems] = useState<DraftItem[]>(
    equipments[0]
      ? [
          {
            equipment_id: equipments[0].id,
            equipment_name: equipments[0].name,
            quantity: "1",
            unit_price: String(Number(equipments[0].rental_price)),
            unit_cost: Number(equipments[0].unit_cost),
          },
        ]
      : [
          {
            equipment_id: "",
            equipment_name: "",
            quantity: "1",
            unit_price: "0",
            unit_cost: 0,
          },
        ]
  );

  const [deliveryFee, setDeliveryFee] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [depositPercent, setDepositPercent] = useState("50");
  const [depositMethod, setDepositMethod] = useState<string>("Pix");
  const [depositPaid, setDepositPaid] = useState(true);
  const [balanceMethod, setBalanceMethod] = useState<string>("Pix");
  const [balancePaid, setBalancePaid] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingAvailability(true);
    getReservedQuantitiesAction(deliveryDate, pickupDate)
      .then((res) => {
        if (active) setReservedMap(res);
      })
      .finally(() => {
        if (active) setLoadingAvailability(false);
      });
    return () => {
      active = false;
    };
  }, [deliveryDate, pickupDate]);

  function getAvailableQty(eqId: string): number | null {
    const eq = equipments.find((e) => e.id === eqId);
    if (!eq) return null;
    const alreadyReserved = reservedMap[eqId] ?? 0;
    return Math.max(0, eq.total_quantity - alreadyReserved);
  }

  const deliveryFeeNum = Math.max(0, Number(deliveryFee) || 0);
  const discountNum = Math.max(0, Number(discount) || 0);
  const depositPercentNum = Math.min(100, Math.max(0, Number(depositPercent) || 0));

  const subtotal = items.reduce(
    (acc, i) => acc + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0),
    0
  );
  const totalAmount = Math.max(0, subtotal - discountNum + deliveryFeeNum);
  const depositAmount = Number(((totalAmount * depositPercentNum) / 100).toFixed(2));
  const balanceAmount = Number(Math.max(0, totalAmount - depositAmount).toFixed(2));

  function handleSelectCustomer(id: string) {
    setCustomerId(id);
    const found = customers.find((c) => c.id === id);
    if (found) {
      setDeliveryAddress(found.address ?? "");
      setDeliveryNeighborhood(found.neighborhood ?? "");
      setDeliveryCity(found.city ?? "");
      setDeliveryReference(found.reference_point ?? "");
    }
  }

  function addItemRow() {
    const first = equipments[0];
    setItems((prev) => [
      ...prev,
      {
        equipment_id: first?.id ?? "",
        equipment_name: first?.name ?? "",
        quantity: "1",
        unit_price: String(Number(first?.rental_price ?? 0)),
        unit_cost: Number(first?.unit_cost ?? 0),
      },
    ]);
  }

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function handleSelectEquipment(index: number, eqId: string) {
    const eq = equipments.find((e) => e.id === eqId);
    if (!eq) {
      updateItem(index, { equipment_id: "" });
      return;
    }
    updateItem(index, {
      equipment_id: eq.id,
      equipment_name: eq.name,
      unit_price: String(Number(eq.rental_price)),
      unit_cost: Number(eq.unit_cost),
    });
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await saveServiceOrderAction({
        customer_mode: customerMode,
        customer_id: customerMode === "existing" ? customerId || null : null,
        new_customer_name: newCustomerName,
        new_customer_phone: newCustomerPhone,
        delivery_address: deliveryAddress,
        delivery_neighborhood: deliveryNeighborhood,
        delivery_city: deliveryCity,
        delivery_reference: deliveryReference,
        delivery_date: deliveryDate,
        delivery_time: deliveryTime,
        pickup_date: pickupDate,
        pickup_time: pickupTime,
        delivery_driver_id: deliveryDriverId || null,
        pickup_driver_id: pickupDriverId || deliveryDriverId || null,
        status,
        discount: discountNum,
        delivery_fee: deliveryFeeNum,
        deposit_percent: depositPercentNum,
        deposit_payment_method: depositMethod,
        deposit_paid: depositPaid,
        balance_payment_method: balanceMethod,
        balance_paid: balancePaid,
        notes,
        items: items.map((i) => ({
          equipment_id: i.equipment_id || null,
          equipment_name: i.equipment_name,
          quantity: Math.max(1, Math.floor(Number(i.quantity) || 1)),
          unit_price: Math.max(0, Number(i.unit_price) || 0),
          unit_cost: i.unit_cost,
        })),
      });

      if (res?.error) {
        setError(res.error);
      } else if (res?.orderId) {
        router.push(`/ordens/${res.orderId}`);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 1. Data da Reserva + Entregador (define disponibilidade!) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-indigo-600" />
            <h2 className="font-semibold text-slate-900">
              1. Datas da Reserva e Logística
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {loadingAvailability
              ? "Consultando estoque disponível..."
              : "Disponibilidade de estoque atualizada para estas datas"}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Data Entrega *
            </label>
            <input
              type="date"
              required
              value={deliveryDate}
              onChange={(e) => {
                setDeliveryDate(e.target.value);
                if (e.target.value > pickupDate) setPickupDate(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Horário Entrega *
            </label>
            <input
              type="time"
              required
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Data Retirada *
            </label>
            <input
              type="date"
              required
              min={deliveryDate}
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Horário Retirada *
            </label>
            <input
              type="time"
              required
              value={pickupTime}
              onChange={(e) => setPickupTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Entregador (Entrega)
            </label>
            <select
              value={deliveryDriverId}
              onChange={(e) => setDeliveryDriverId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Definir depois na Agenda/Rota</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Entregador (Retirada)
            </label>
            <select
              value={pickupDriverId}
              onChange={(e) => setPickupDriverId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Mesmo da entrega</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status do Pedido
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="confirmada">Reserva Confirmada</option>
              <option value="rascunho">Orçamento (Rascunho - não bloqueia estoque)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Equipamentos com Estoque Disponível na Data */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-semibold text-slate-900">
              2. Equipamentos / Brinquedos Reservados
            </h2>
            <p className="text-xs text-slate-500">
              Veja abaixo quantas unidades estão livres no período selecionado.
            </p>
          </div>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar Item
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const avail = item.equipment_id ? getAvailableQty(item.equipment_id) : null;
            const eqObj = equipments.find((e) => e.id === item.equipment_id);
            const qtyNum = Number(item.quantity) || 0;
            const overBooked = avail !== null && qtyNum > avail;

            return (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2.5 items-end bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80"
              >
                <div className="col-span-12 sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Equipamento do Catálogo
                  </label>
                  {equipments.length > 0 ? (
                    <select
                      value={item.equipment_id}
                      onChange={(e) => handleSelectEquipment(idx, e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Item avulso (digitar nome)</option>
                      {equipments.map((eq) => {
                        const free = Math.max(
                          0,
                          eq.total_quantity - (reservedMap[eq.id] ?? 0)
                        );
                        return (
                          <option key={eq.id} value={eq.id}>
                            {eq.name} — Livre: {free}/{eq.total_quantity} ({formatCurrency(eq.rental_price)})
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={item.equipment_name}
                      onChange={(e) =>
                        updateItem(idx, { equipment_name: e.target.value })
                      }
                      placeholder="Ex: Pula-pula 3m"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                  )}
                  {equipments.length > 0 && !item.equipment_id && (
                    <input
                      type="text"
                      required
                      value={item.equipment_name}
                      onChange={(e) =>
                        updateItem(idx, { equipment_name: e.target.value })
                      }
                      placeholder="Nome do equipamento avulso"
                      className="mt-1.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  )}
                  {eqObj && avail !== null && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                      {overBooked ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Atenção: apenas {avail} livre(s) de {eqObj.total_quantity} nesta data!
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Disponível na data: {avail} de {eqObj.total_quantity}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Qtd.
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(idx, { quantity: e.target.value })
                    }
                    onBlur={(e) => {
                      const val = Math.max(1, Math.floor(Number(e.target.value) || 1));
                      updateItem(idx, { quantity: String(val) });
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Valor Unit. (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    required
                    value={item.unit_price}
                    onChange={(e) =>
                      updateItem(idx, { unit_price: e.target.value })
                    }
                    onBlur={(e) => {
                      if (e.target.value === "") {
                        updateItem(idx, { unit_price: "0" });
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>

                <div className="col-span-3 sm:col-span-2 text-right">
                  <div className="text-xs text-slate-500 mb-1">Subtotal</div>
                  <div className="py-2 text-sm font-semibold text-slate-900">
                    {formatCurrency((Number(item.quantity) || 0) * (Number(item.unit_price) || 0))}
                  </div>
                </div>

                <div className="col-span-1 flex justify-end">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Remover item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Dados do Cliente e Endereço */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="font-semibold text-slate-900">
            3. Dados do Cliente e Endereço de Entrega
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setCustomerMode("existing")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                customerMode === "existing"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Cliente Cadastrado
            </button>
            <button
              type="button"
              onClick={() => setCustomerMode("new")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                customerMode === "new"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Novo Cliente
            </button>
          </div>
        </div>

        {customerMode === "existing" ? (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Selecione o Cliente *
            </label>
            <select
              value={customerId}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">-- Selecione --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.phone}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome do Cliente *
              </label>
              <input
                type="text"
                required={customerMode === "new"}
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="Ex: Maria da Silva"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Telefone / WhatsApp *
              </label>
              <input
                type="text"
                required={customerMode === "new"}
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="(38) 99999-9999"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Endereço de Entrega (Rua, Número) *
            </label>
            <input
              type="text"
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Rua das Flores, 123"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Bairro
            </label>
            <input
              type="text"
              value={deliveryNeighborhood}
              onChange={(e) => setDeliveryNeighborhood(e.target.value)}
              placeholder="Centro"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Cidade
            </label>
            <input
              type="text"
              value={deliveryCity}
              onChange={(e) => setDeliveryCity(e.target.value)}
              placeholder="Cidade"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ponto de Referência
            </label>
            <input
              type="text"
              value={deliveryReference}
              onChange={(e) => setDeliveryReference(e.target.value)}
              placeholder="Próximo à praça / portão azul"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* 4. Pagamento do Sinal de 50% e Total */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4">
        <h2 className="font-semibold text-slate-900 border-b border-slate-100 pb-3">
          4. Valores, Sinal de Reserva (50%) e Pagamento
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Taxa de Entrega (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              onBlur={(e) => {
                if (e.target.value === "") setDeliveryFee("0");
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Desconto (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              onBlur={(e) => {
                if (e.target.value === "") setDiscount("0");
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Percentual do Sinal (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={depositPercent}
              onChange={(e) => setDepositPercent(e.target.value)}
              onBlur={(e) => {
                const clamped = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                setDepositPercent(String(clamped));
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Sinal da Reserva ({depositPercentNum}%)
              </span>
              <span className="text-lg font-bold text-indigo-700">
                {formatCurrency(depositAmount)}
              </span>
            </div>
            <select
              value={depositMethod}
              onChange={(e) => setDepositMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  Forma do Sinal: {pm}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={depositPaid}
                onChange={(e) => setDepositPaid(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Sinal de {depositPercentNum}% já pago pelo cliente (entra no caixa)
            </label>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Saldo Restante (na entrega)
              </span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrency(balanceAmount)}
              </span>
            </div>
            <select
              value={balanceMethod}
              onChange={(e) => setBalanceMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  Forma do Saldo: {pm}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={balancePaid}
                onChange={(e) => setBalancePaid(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Saldo 100% quitado antecipadamente
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Observações Gerais da Reserva / OS
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Instruções para montagem, contato no local, horários..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Valor Total da Locação</div>
            <div className="text-2xl font-bold text-slate-900">
              {formatCurrency(totalAmount)}
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm shadow-indigo-600/20 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {isPending ? "Registrando Reserva..." : "Confirmar Reserva e Gerar OS"}
          </button>
        </div>
      </div>
    </form>
  );
}
