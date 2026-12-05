"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Clock,
  CheckCircle2,
  Trash2,
  X,
  BarChart3,
} from "lucide-react";
import {
  createTransactionAction,
  deleteTransactionAction,
  markTransactionPaidAction,
} from "@/app/actions/finance";
import { formatCurrency, formatDateBR, todayISO } from "@/lib/formatters";
import {
  PAYMENT_METHODS,
  type EquipmentFinancialSummary,
  type FinancialTransaction,
} from "@/types/database";

interface Props {
  transactions: FinancialTransaction[];
  equipmentSummary: EquipmentFinancialSummary[];
}

export function FinanceManager({ transactions, equipmentSummary }: Props) {
  const [tab, setTab] = useState<"fluxo" | "equipamentos">("fluxo");
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const receivedIncome = transactions
    .filter((t) => t.type === "income" && t.status === "paid")
    .reduce((a, b) => a + Number(b.amount), 0);

  const depositsPaid = transactions
    .filter((t) => t.category === "sinal_os" && t.status === "paid")
    .reduce((a, b) => a + Number(b.amount), 0);

  const pendingIncome = transactions
    .filter((t) => t.type === "income" && t.status === "pending")
    .reduce((a, b) => a + Number(b.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense" && t.status === "paid")
    .reduce((a, b) => a + Number(b.amount), 0);

  const netBalance = receivedIncome - totalExpenses;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const res = await createTransactionAction(formData);
      if (res?.error) setError(res.error);
      else setModalOpen(false);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestão Financeira</h1>
          <p className="text-sm text-slate-500">
            Integrado automaticamente às Ordens de Serviço + análise de faturamento e margem por brinquedo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Lançamento
        </button>
      </div>

      {/* KPIs Financeiros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>Recebido</span>
            <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1.5">
            {formatCurrency(receivedIncome)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Sinais Pagos (OS)</div>
          <div className="text-xl font-bold text-indigo-700 mt-1.5">
            {formatCurrency(depositsPaid)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>Pendente a Receber</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-700 mt-1.5">
            {formatCurrency(pendingIncome)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>Saídas Pagas</span>
            <ArrowDownCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-bold text-rose-700 mt-1.5">
            {formatCurrency(totalExpenses)}
          </div>
        </div>
        <div className="bg-slate-900 text-white rounded-xl p-4">
          <div className="text-xs text-slate-300">Saldo Líquido</div>
          <div className="text-xl font-bold mt-1.5">
            {formatCurrency(netBalance)}
          </div>
        </div>
      </div>

      {/* Abas */}
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("fluxo")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
            tab === "fluxo"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Fluxo de Caixa (Entradas e Saídas)
        </button>
        <button
          type="button"
          onClick={() => setTab("equipamentos")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer ${
            tab === "equipamentos"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Faturamento e Margem por Equipamento
        </button>
      </div>

      {tab === "fluxo" ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Categoria / Forma</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {formatDateBR(t.due_date)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{t.description}</div>
                    {t.service_order_id && (
                      <Link
                        href={`/ordens/${t.service_order_id}`}
                        className="text-xs text-indigo-600 hover:underline"
                      >
                        Ver Ordem de Serviço vinculada →
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{t.category}</div>
                    <div className="text-slate-400">{t.payment_method}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        t.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {t.status === "paid" ? "Pago" : "Pendente"}
                    </span>
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                      t.type === "income" ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {t.type === "income" ? "+ " : "- "}
                    {formatCurrency(t.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {t.status === "pending" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await markTransactionPaidAction(t.id);
                            })
                          }
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                          title="Confirmar pagamento"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      {!t.auto_key && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            if (!confirm("Excluir lançamento?")) return;
                            startTransition(async () => {
                              await deleteTransactionAction(t.id);
                            });
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Equipamento / Brinquedo</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3 text-center">Nº OS</th>
                <th className="px-4 py-3 text-center">Qtd. Locada</th>
                <th className="px-4 py-3 text-right">Faturamento</th>
                <th className="px-4 py-3 text-right">Custos</th>
                <th className="px-4 py-3 text-right">Margem Contribuição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipmentSummary.map((item) => {
                const pct =
                  Number(item.total_revenue) > 0
                    ? Math.round(
                        (Number(item.contribution_margin) /
                          Number(item.total_revenue)) *
                          100
                      )
                    : 0;
                return (
                  <tr key={item.equipment_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.category}</td>
                    <td className="px-4 py-3 text-center font-medium">
                      {item.times_rented}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {item.total_units_rented}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(item.total_revenue)}
                    </td>
                    <td className="px-4 py-3 text-right text-rose-700">
                      {formatCurrency(item.total_cost)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(item.contribution_margin)}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">({pct}%)</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Novo Lançamento */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Novo Lançamento Financeiro
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Tipo *
                  </label>
                  <select
                    name="type"
                    defaultValue="expense"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="expense">Saída / Despesa</option>
                    <option value="income">Entrada Extra</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Categoria *
                  </label>
                  <select
                    name="category"
                    defaultValue="combustivel"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="combustivel">Combustível / Rota</option>
                    <option value="manutencao">Manutenção de Brinquedos</option>
                    <option value="limpeza">Higienização / Limpeza</option>
                    <option value="equipe">Equipe / Diárias</option>
                    <option value="locacao_extra">Receita Extra</option>
                    <option value="outros">Outros</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Descrição *
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder="Ex: Abastecimento caminhão / Conserto lona"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    name="amount"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Data *
                  </label>
                  <input
                    type="date"
                    name="due_date"
                    required
                    defaultValue={todayISO()}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Forma de Pagamento
                  </label>
                  <select
                    name="payment_method"
                    defaultValue="Pix"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue="paid"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="paid">Pago / Recebido</option>
                    <option value="pending">Pendente</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                >
                  {isPending ? "Salvando..." : "Registrar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
