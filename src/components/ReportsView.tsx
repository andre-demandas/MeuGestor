"use client";

import Link from "next/link";
import { Printer, Truck } from "lucide-react";
import { formatCurrency, formatDateBR } from "@/lib/formatters";
import type {
  Company,
  CrmCustomerSummary,
  EquipmentFinancialSummary,
  FinancialTransaction,
} from "@/types/database";

interface Props {
  company: Company;
  startDate: string;
  endDate: string;
  transactions: FinancialTransaction[];
  equipmentSummary: EquipmentFinancialSummary[];
  topCustomers: CrmCustomerSummary[];
}

export function ReportsView({
  company,
  startDate,
  endDate,
  transactions,
  equipmentSummary,
  topCustomers,
}: Props) {
  const incomePaid = transactions
    .filter((t) => t.type === "income" && t.status === "paid")
    .reduce((a, b) => a + Number(b.amount), 0);

  const incomePending = transactions
    .filter((t) => t.type === "income" && t.status === "pending")
    .reduce((a, b) => a + Number(b.amount), 0);

  const expensesPaid = transactions
    .filter((t) => t.type === "expense" && t.status === "paid")
    .reduce((a, b) => a + Number(b.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Relatórios Gerenciais e Impressão
          </h1>
          <p className="text-sm text-slate-500">
            Gere relatórios em PDF ou imprima diretamente em A4.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/rotas"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <Truck className="w-4 h-4 text-indigo-600" />
            Imprimir Folha de Rota
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {/* Filtro de Período */}
      <form className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3 no-print">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Data Inicial
          </label>
          <input
            type="date"
            name="inicio"
            defaultValue={startDate}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Data Final
          </label>
          <input
            type="date"
            name="fim"
            defaultValue={endDate}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          Atualizar Período
        </button>
      </form>

      {/* Corpo do Relatório Imprimível */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8 print:border-0 print:p-0">
        <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold uppercase text-slate-900">
              {company.name}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Relatório Gerencial — Período: {formatDateBR(startDate)} até{" "}
              {formatDateBR(endDate)}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            Gerado pelo MeuGestor
          </div>
        </div>

        {/* 1. Resumo Financeiro */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase text-slate-700">
            1. Resumo Financeiro do Período
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-800">Entradas Recebidas</div>
              <div className="text-lg font-bold text-emerald-900 mt-1">
                {formatCurrency(incomePaid)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs text-amber-800">Pendente a Receber</div>
              <div className="text-lg font-bold text-amber-900 mt-1">
                {formatCurrency(incomePending)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-xs text-rose-800">Saídas Pagas</div>
              <div className="text-lg font-bold text-rose-900 mt-1">
                {formatCurrency(expensesPaid)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300">
              <div className="text-xs text-slate-700">Saldo Líquido</div>
              <div className="text-lg font-bold text-slate-900 mt-1">
                {formatCurrency(incomePaid - expensesPaid)}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Faturamento e Margem por Equipamento */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase text-slate-700">
            2. Faturamento e Margem de Contribuição por Equipamento / Brinquedo
          </h3>
          <table className="w-full text-xs sm:text-sm border border-slate-200">
            <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
              <tr>
                <th className="px-3 py-2 text-left">Equipamento</th>
                <th className="px-3 py-2 text-center">Locações</th>
                <th className="px-3 py-2 text-right">Faturamento</th>
                <th className="px-3 py-2 text-right">Custos</th>
                <th className="px-3 py-2 text-right">Margem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {equipmentSummary.map((item) => (
                <tr key={item.equipment_id}>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {item.name}
                  </td>
                  <td className="px-3 py-2 text-center">{item.times_rented}</td>
                  <td className="px-3 py-2 text-right">
                    {formatCurrency(item.total_revenue)}
                  </td>
                  <td className="px-3 py-2 text-right text-rose-700">
                    {formatCurrency(item.total_cost)}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                    {formatCurrency(item.contribution_margin)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* 3. Top Clientes (CRM) */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="text-sm font-bold uppercase text-slate-700">
            3. Principais Clientes (Faturamento e Margem)
          </h3>
          <table className="w-full text-xs sm:text-sm border border-slate-200">
            <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
              <tr>
                <th className="px-3 py-2 text-left">Cliente</th>
                <th className="px-3 py-2 text-center">Locações</th>
                <th className="px-3 py-2">Última Locação</th>
                <th className="px-3 py-2 text-right">Faturamento</th>
                <th className="px-3 py-2 text-right">Margem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {topCustomers.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {c.name}
                  </td>
                  <td className="px-3 py-2 text-center">{c.total_orders}</td>
                  <td className="px-3 py-2">{formatDateBR(c.last_rental_date)}</td>
                  <td className="px-3 py-2 text-right">
                    {formatCurrency(c.total_revenue)}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                    {formatCurrency(c.contribution_margin)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
