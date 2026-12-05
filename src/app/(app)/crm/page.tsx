import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CrmManager } from "@/components/CrmManager";
import type { CrmCustomerSummary } from "@/types/database";

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { company } = await requireModule("crm");
  const params = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("v_crm_customers_summary")
    .select("*")
    .order("near_one_year_alert", { ascending: false })
    .order("total_revenue", { ascending: false });

  return (
    <CrmManager
      customers={(data ?? []) as CrmCustomerSummary[]}
      company={company}
      initialFilter={params.filtro}
    />
  );
}
