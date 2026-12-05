"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  BellRing,
  MessageCircle,
  Users,
  X,
  Eye,
  Pencil,
} from "lucide-react";
import { saveCustomerAction } from "@/app/actions/crm";
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateBR,
} from "@/lib/formatters";
import type { Company, CrmCustomerSummary } from "@/types/database";

export function CrmManager({
  customers,
  company,
  initialFilter,
}: {
  customers: CrmCustomerSummary[];
  company: Company;
  initialFilter?: string;
}) {
  const [search, setSearch] = useState("");
  const [onlyAlerts, setOnlyAlerts] = useState(initialFilter === "aniversario");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CrmCustomerSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const alertCount = customers.filter((c) => c.near_one_year_alert).length;

  const filtered = customers.filter((c) => {
    if (onlyAlerts && !c.near_one_year_alert) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.neighborhood ?? "").toLowerCase().includes(q)
    );
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const res = await saveCustomerAction(formData);
      if (res?.error) setError(res.error);
      else setModalOpen(false);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clientes (CRM)</h1>
          <p className="text-sm text-slate-500">
            Histórico de locações, faturamento, margem de contribuição e alertas de 1 ano para fidelização.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Cliente
        </button>
      </div>

      {/* Filtros + Alerta 1 ano */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, telefone ou bairro..."
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
        <button
          type="button"
          onClick={() => setOnlyAlerts((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium cursor-pointer transition ${
            onlyAlerts
              ? "bg-rose-600 border-rose-600 text-white"
              : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
          }`}
        >
          <BellRing className="w-4 h-4" />
          Alertas de 1 Ano ({alertCount})
        </button>
      </div>

      {/* Tabela CRM */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Nenhum cliente encontrado para os filtros aplicados.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3 text-center">Locações</th>
                <th className="px-4 py-3">Última Locação</th>
                <th className="px-4 py-3">Equipamentos Alugados</th>
                <th className="px-4 py-3 text-right">Faturamento</th>
                <th className="px-4 py-3 text-right">Margem Contrib.</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const fidelizacaoMsg = `Olá ${c.name}! Tudo bem? Aqui é da ${company.name}. Vimos que está chegando a época da sua festa novamente (quase 1 ano da última locação)! Quer garantir a reserva dos brinquedos e equipamentos deste ano?`;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/crm/${c.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {c.name}
                        </Link>
                        {c.near_one_year_alert && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-semibold">
                            <BellRing className="w-3 h-3" /> ~1 ano
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-800">
                      {c.total_orders}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.last_rental_date ? (
                        <>
                          <div>{formatDateBR(c.last_rental_date)}</div>
                          <div className="text-slate-400">
                            há {c.days_since_last_rental} dias
                          </div>
                        </>
                      ) : (
                        <span className="text-slate-400">Sem locações</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(c.rented_equipments ?? []).slice(0, 3).map((eq) => (
                          <span
                            key={eq}
                            className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]"
                          >
                            {eq}
                          </span>
                        ))}
                        {(c.rented_equipments?.length ?? 0) > 3 && (
                          <span className="text-[11px] text-slate-400">
                            +{c.rented_equipments.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(c.total_revenue)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {formatCurrency(c.contribution_margin)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={buildWhatsAppUrl(c.phone, fidelizacaoMsg)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          title="Enviar mensagem de fidelização no WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(c);
                            setError(null);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                          title="Editar dados"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <Link
                          href={`/crm/${c.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Histórico e OS"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Novo / Editar Cliente */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                {editing ? "Editar Cliente" : "Novo Cliente"}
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
              {editing && <input type="hidden" name="id" value={editing.id} />}
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nome *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    defaultValue={editing?.name ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    name="phone"
                    required
                    defaultValue={editing?.phone ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  name="email"
                  defaultValue={editing?.email ?? ""}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Endereço
                  </label>
                  <input
                    type="text"
                    name="address"
                    defaultValue={editing?.address ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Bairro
                  </label>
                  <input
                    type="text"
                    name="neighborhood"
                    defaultValue={editing?.neighborhood ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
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
                    name="city"
                    defaultValue={editing?.city ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Ponto de Referência
                  </label>
                  <input
                    type="text"
                    name="reference_point"
                    defaultValue={editing?.reference_point ?? ""}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Observações
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editing?.notes ?? ""}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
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
                  {isPending ? "Salvando..." : "Salvar Cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
