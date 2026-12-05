"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Truck,
  ClipboardList,
  Package,
  Users,
  Wallet,
  Printer,
  Settings,
  LogOut,
  Menu,
  X,
  Building2,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { Company, ModuleKey, Profile } from "@/types/database";

interface NavItem {
  key: ModuleKey;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "routes", href: "/rotas", label: "Rotas e Entregas", icon: Truck },
  { key: "orders", href: "/ordens", label: "Ordens de Serviço", icon: ClipboardList },
  { key: "equipments", href: "/equipamentos", label: "Equipamentos", icon: Package },
  { key: "crm", href: "/crm", label: "Clientes (CRM)", icon: Users },
  { key: "finance", href: "/financeiro", label: "Financeiro", icon: Wallet },
  { key: "reports", href: "/relatorios", label: "Relatórios / PDF", icon: Printer },
  { key: "users", href: "/usuarios", label: "Equipe e Empresa", icon: Settings },
];

const ROLE_LABELS: Record<Profile["role"], string> = {
  admin: "Administrador",
  member: "Colaborador",
  driver: "Entregador",
};

interface AppShellProps {
  profile: Profile;
  company: Company;
  children: React.ReactNode;
}

export function AppShell({ profile, company, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const allowedNav = NAV_ITEMS.filter(
    (item) =>
      profile.role === "admin" ||
      profile.is_super_admin ||
      profile.modules?.includes(item.key)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white leading-tight">MeuGestor</div>
            <div className="text-xs text-slate-400 truncate max-w-[155px] flex items-center gap-1 mt-0.5">
              <Building2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{company.name}</span>
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {allowedNav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-2">
          <div className="text-sm font-medium text-white truncate">{profile.full_name}</div>
          <div className="text-xs text-slate-400 flex items-center justify-between mt-0.5">
            <span>{ROLE_LABELS[profile.role]}</span>
            {profile.is_super_admin && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold">
                SUPER
              </span>
            )}
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-600/90 text-slate-200 hover:text-white text-xs font-medium transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da conta
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Drawer Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Topbar Mobile */}
        <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between no-print">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="font-semibold text-slate-900 text-sm truncate max-w-[200px]">
            {company.name}
          </div>
          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center">
            {profile.full_name.slice(0, 2).toUpperCase()}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
