import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";

export default async function HomePage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile.role === "driver") {
    redirect("/rotas");
  }
  redirect("/dashboard");
}
