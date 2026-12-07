import { requireAuth, hasModuleAccess } from "@/lib/auth";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/formatters";
import { RoutesBoard } from "@/components/RoutesBoard";
import type { Profile, ServiceOrder } from "@/types/database";

function addDaysISO(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function RotasPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string; modo?: string; visao?: string }>;
}) {
  const { profile, company } = await requireAuth();
  if (!hasModuleAccess(profile, "routes") && profile.role !== "driver") {
    redirect("/sem-acesso");
  }

  const params = await searchParams;
  const date =
    params.data && /^\d{4}-\d{2}-\d{2}$/.test(params.data)
      ? params.data
      : todayISO();
  const mode: "delivery" | "pickup" =
    params.modo === "pickup" ? "pickup" : "delivery";
  const viewMode: "dia" | "semana" =
    params.visao === "semana" || (!params.visao && profile.role === "driver")
      ? "semana"
      : "dia";

  const supabase = await createClient();
  const dateColumn = mode === "delivery" ? "delivery_date" : "pickup_date";
  const orderColumn =
    mode === "delivery" ? "delivery_route_order" : "pickup_route_order";

  let ordersQuery = supabase
    .from("service_orders")
    .select(
      `
      *,
      customer:customers(*),
      delivery_driver:profiles!service_orders_delivery_driver_id_fkey(id, full_name, phone),
      pickup_driver:profiles!service_orders_pickup_driver_id_fkey(id, full_name, phone),
      items:service_order_items(*)
    `
    )
    .neq("status", "cancelada")
    .neq("status", "rascunho");

  if (viewMode === "semana") {
    const endDate = addDaysISO(date, 6);
    ordersQuery = ordersQuery
      .gte(dateColumn, date)
      .lte(dateColumn, endDate)
      .order(dateColumn, { ascending: true })
      .order(orderColumn, { ascending: true });
  } else {
    ordersQuery = ordersQuery
      .eq(dateColumn, date)
      .order(orderColumn, { ascending: true });
  }

  const [{ data: orders }, { data: drivers }] = await Promise.all([
    ordersQuery,
    supabase
      .from("profiles")
      .select("id, full_name, phone, role")
      .eq("active", true)
      .order("full_name", { ascending: true }),
  ]);

  return (
    <RoutesBoard
      date={date}
      mode={mode}
      viewMode={viewMode}
      orders={(orders ?? []) as unknown as ServiceOrder[]}
      drivers={
        (drivers ?? []) as Pick<Profile, "id" | "full_name" | "phone" | "role">[]
      }
      currentProfile={profile}
      company={company}
    />
  );
}
