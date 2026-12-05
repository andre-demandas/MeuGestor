import { requireModule } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EquipmentsManager } from "@/components/EquipmentsManager";
import type { Equipment } from "@/types/database";

export default async function EquipamentosPage() {
  await requireModule("equipments");
  const supabase = await createClient();

  const { data } = await supabase
    .from("equipments")
    .select("*")
    .order("name", { ascending: true });

  return <EquipmentsManager equipments={(data ?? []) as Equipment[]} />;
}
