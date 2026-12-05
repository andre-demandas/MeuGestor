import { requireAuth, hasModuleAccess } from "@/lib/auth";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/formatters";
import { RoutesBoard } from "@/components/RoutesBoard";
import type { Profile, ServiceOrder } from "@/types/database";

export default async function RotasPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string; modo?: string }>;
}) {
  const { profile, company } = await requireAuth();
  if (!hasModuleAccess(profile, "routes") && profile.role !== "driver") {
    redirect("/sem-acesso");
  }

  const params = await searchParams;
  const date = params.data && /^\d{4}-\d{2}-\d{2}$/.test(params.data)
    ? params.data
    : todayISO();
  const mode: "delivery" | "pickup" =
    params.modo === "pickup" ? "pickup" : "delivery";

  const supabase = await createClient();
  const dateColumn = mode === "delivery" ? "delivery_date" : "pickup_date";
  const orderColumn =
    mode === "delivery" ? "delivery_route_order" : "pickup_route_order";

  const [{ data: orders }, { data: drivers }] = await Promise.all([
    supabase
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
      .eq(dateColumn, date)
      .neq("status", "cancelada")
      .order(orderColumn, { ascending: true }),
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
      orders={(orders ?? []) as unknown as ServiceOrder[]}
      drivers={
        (drivers ?? []) as Pick<Profile, "id" | "full_name" | "phone" | "role">[]
      }
      currentProfile={profile}
      company={company}
    />
  );
}
