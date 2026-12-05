import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/formatters";
import { ReportsView } from "@/components/ReportsView";
import type {
  CrmCustomerSummary,
  EquipmentFinancialSummary,
  FinancialTransaction,
} from "@/types/database";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ inicio?: string; fim?: string }>;
}) {
  const { company } = await requireModule("reports");
  const params = await searchParams;
  const today = todayISO();
  const startDate =
    params.inicio && /^\d{4}-\d{2}-\d{2}$/.test(params.inicio)
      ? params.inicio
      : `${today.slice(0, 7)}-01`;
  const endDate =
    params.fim && /^\d{4}-\d{2}-\d{2}$/.test(params.fim) ? params.fim : today;

  const supabase = await createClient();

  const [{ data: transactions }, { data: equipmentSummary }, { data: topCustomers }] =
    await Promise.all([
      supabase
        .from("financial_transactions")
        .select("*")
        .gte("due_date", startDate)
        .lte("due_date", endDate)
        .order("due_date", { ascending: false }),
      supabase
        .from("v_equipment_financial_summary")
        .select("*")
        .order("total_revenue", { ascending: false }),
      supabase
        .from("v_crm_customers_summary")
        .select("*")
        .order("total_revenue", { ascending: false })
        .limit(20),
    ]);

  return (
    <ReportsView
      company={company}
      startDate={startDate}
      endDate={endDate}
      transactions={(transactions ?? []) as FinancialTransaction[]}
      equipmentSummary={(equipmentSummary ?? []) as EquipmentFinancialSummary[]}
      topCustomers={(topCustomers ?? []) as CrmCustomerSummary[]}
    />
  );
}
