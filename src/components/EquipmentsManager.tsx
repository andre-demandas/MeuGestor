"use client";

import { useState, useTransition } from "react";
import { Plus, Pencil, Trash2, Package, X } from "lucide-react";
import {
  deleteEquipmentAction,
  saveEquipmentAction,
} from "@/app/actions/equipments";
import { formatCurrency } from "@/lib/formatters";
import { EQUIPMENT_CATEGORIES, type Equipment } from "@/types/database";

export function EquipmentsManager({ equipments }: { equipments: Equipment[] }) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = equipments.filter((eq) => {
    const matchesSearch = eq.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === "ALL" || eq.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  function openNew() {
    setEditing(null);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(eq: Equipment) {
    setEditing(eq);
    setError(null);
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const res = await saveEquipmentAction(formData);
      if (res?.error) {
        setError(res.error);
      } else {
        setModalOpen(false);
      }
    });
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Deseja realmente excluir "${name}"?`)) return;
    startTransition(async () => {
      const res = await deleteEquipmentAction(id);
      if (res?.error) alert(res.error);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Equipamentos e Brinquedos</h1>
          <p className="text-sm text-slate-500">
            Cadastre itens, estoque, preço de locação e custo por uso (para margem de contribuição).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Equipamento
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome (ex: Pula-pula, Jogo de Mesa)..."
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="ALL">Todas as categorias</option>
          {EQUIPMENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Nenhum equipamento encontrado. Clique em &quot;Novo Equipamento&quot; para cadastrar.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Equipamento</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3 text-center">Estoque</th>
                <th className="px-4 py-3 text-right">Valor Locação</th>
                <th className="px-4 py-3 text-right">Custo / Uso</th>
                <th className="px-4 py-3 text-right">Margem Unit.</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((eq) => {
                const margin = Number(eq.rental_price) - Number(eq.unit_cost);
                const marginPct =
                  Number(eq.rental_price) > 0
                    ? Math.round((margin / Number(eq.rental_price)) * 100)
                    : 0;
                return (
                  <tr key={eq.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{eq.name}</div>
                      {eq.description && (
                        <div className="text-xs text-slate-500 truncate max-w-xs">
                          {eq.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{eq.category}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-800">
                      {eq.total_quantity}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(eq.rental_price)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatCurrency(eq.unit_cost)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-medium text-emerald-700">
                        {formatCurrency(margin)}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">({marginPct}%)</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          eq.active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {eq.active ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(eq)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(eq.id, eq.name)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Cadastro / Edição */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                {editing ? "Editar Equipamento" : "Novo Equipamento"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nome do Equipamento *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={editing?.name ?? ""}
                  placeholder="Ex: Cama Elástica 3,66m / Jogo de Mesa com 4 Cadeiras"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Categoria *
                  </label>
                  <select
                    name="category"
                    defaultValue={editing?.category ?? "Brinquedos"}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {EQUIPMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Qtd. em Estoque *
                  </label>
                  <input
                    type="number"
                    name="total_quantity"
                    min={0}
                    required
                    defaultValue={editing?.total_quantity ?? 1}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Valor de Locação (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    name="rental_price"
                    required
                    defaultValue={editing?.rental_price ?? 0}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Custo por Locação (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    name="unit_cost"
                    defaultValue={editing?.unit_cost ?? 0}
                    placeholder="Limpeza, monitor, manutenção..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Observações / Dimensões
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editing?.description ?? ""}
                  placeholder="Ex: Requer tomada 110v/220v, espaço mínimo 4x4m..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Status
                </label>
                <select
                  name="active"
                  defaultValue={editing?.active === false ? "false" : "true"}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="true">Ativo (disponível para locação)</option>
                  <option value="false">Inativo (em manutenção / arquivado)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                >
                  {isPending ? "Salvando..." : "Salvar Equipamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
