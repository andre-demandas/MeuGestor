"use client";

import { useState, useTransition } from "react";
import { MessageSquarePlus } from "lucide-react";
import { addCustomerInteractionAction } from "@/app/actions/crm";
import { formatDateBR } from "@/lib/formatters";

interface Interaction {
  id: string;
  interaction_type: string;
  notes: string;
  created_at: string;
}

const TYPE_LABELS: Record<string, string> = {
  contato: "Contato",
  whatsapp: "WhatsApp",
  orcamento: "Orçamento",
  pos_venda: "Pós-venda",
  fidelizacao: "Fidelização (1 Ano)",
  observacao: "Observação",
};

export function CustomerInteractionsPanel({
  customerId,
  interactions,
}: {
  customerId: string;
  interactions: Interaction[];
}) {
  const [notes, setNotes] = useState("");
  const [type, setType] = useState("contato");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("customer_id", customerId);
    formData.set("interaction_type", type);
    formData.set("notes", notes);

    startTransition(async () => {
      const res = await addCustomerInteractionAction(formData);
      if (res?.error) alert(res.error);
      else setNotes("");
    });
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <h2 className="font-semibold text-slate-900">Histórico de Atendimento</h2>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {Object.entries(TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Registrar contato, orçamento ou ação de fidelização..."
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Registrar
          </button>
        </div>
      </form>

      {interactions.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum atendimento registrado ainda.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {interactions.map((item) => (
            <div key={item.id} className="py-3 flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium mb-1">
                  {TYPE_LABELS[item.interaction_type] ?? item.interaction_type}
                </span>
                <p className="text-sm text-slate-800">{item.notes}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {formatDateBR(item.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
