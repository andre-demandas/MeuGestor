import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FinanceManager } from "@/components/FinanceManager";
import type {
  EquipmentFinancialSummary,
  FinancialTransaction,
} from "@/types/database";

export default async function FinanceiroPage() {
  await requireModule("finance");
  const supabase = await createClient();

  const [{ data: transactions }, { data: equipmentSummary }] = await Promise.all([
    supabase
      .from("financial_transactions")
      .select("*")
      .order("due_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("v_equipment_financial_summary")
      .select("*")
      .order("total_revenue", { ascending: false }),
  ]);

  return (
    <FinanceManager
      transactions={(transactions ?? []) as FinancialTransaction[]}
      equipmentSummary={(equipmentSummary ?? []) as EquipmentFinancialSummary[]}
    />
  );
}
