import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OrderForm } from "@/components/OrderForm";
import type { Customer, Equipment, Profile } from "@/types/database";

export default async function NovaOrdemPage() {
  await requireModule("orders");
  const supabase = await createClient();

  const [{ data: customers }, { data: equipments }, { data: drivers }] =
    await Promise.all([
      supabase.from("customers").select("*").order("name", { ascending: true }),
      supabase
        .from("equipments")
        .select("*")
        .eq("active", true)
        .order("name", { ascending: true }),
      supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("active", true)
        .order("full_name", { ascending: true }),
    ]);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          href="/ordens"
          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nova Ordem de Serviço</h1>
          <p className="text-sm text-slate-500">
            Ao salvar, os dados alimentam automaticamente as Rotas, o CRM e o Financeiro.
          </p>
        </div>
      </div>

      <OrderForm
        customers={(customers ?? []) as Customer[]}
        equipments={(equipments ?? []) as Equipment[]}
        drivers={(drivers ?? []) as Pick<Profile, "id" | "full_name" | "role">[]}
      />
    </div>
  );
}
