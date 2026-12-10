"use client";

import { useEffect, useState } from "react";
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
  Plus,
  CalendarClock,
  Loader2,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { Company, ModuleKey, Profile } from "@/types/database";

interface NavItem {
  key: ModuleKey;
  href: string;
  label: string;
  group: "operacao" | "gestao";
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    href: "/dashboard",
    label: "Visão Geral",
    group: "operacao",
    icon: LayoutDashboard,
  },
  {
    key: "routes",
    href: "/rotas",
    label: "Agenda & Rotas",
    group: "operacao",
    icon: Truck,
  },
  {
    key: "orders",
    href: "/ordens",
    label: "Reservas e OS",
    group: "operacao",
    icon: ClipboardList,
  },
  {
    key: "equipments",
    href: "/equipamentos",
    label: "Equipamentos",
    group: "operacao",
    icon: Package,
  },
  {
    key: "crm",
    href: "/crm",
    label: "Clientes (CRM)",
    group: "gestao",
    icon: Users,
  },
  {
    key: "finance",
    href: "/financeiro",
    label: "Financeiro",
    group: "gestao",
    icon: Wallet,
  },
  {
    key: "reports",
    href: "/relatorios",
    label: "Relatórios / PDF",
    group: "gestao",
    icon: Printer,
  },
  {
    key: "users",
    href: "/usuarios",
    label: "Equipe e Empresa",
    group: "gestao",
    icon: Settings,
  },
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
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  function startNav(targetHref: string) {
    const targetPath = targetHref.split("?")[0];
    if (targetPath !== pathname) {
      setNavigatingTo(targetPath);
    }
    setMobileOpen(false);
  }

  const hasAccess = (key: ModuleKey) =>
    profile.role === "admin" ||
    profile.is_super_admin ||
    profile.modules?.includes(key);

  const operacaoNav = NAV_ITEMS.filter(
    (item) => item.group === "operacao" && hasAccess(item.key)
  );
  const gestaoNav = NAV_ITEMS.filter(
    (item) => item.group === "gestao" && hasAccess(item.key)
  );

  const canCreateOrder = hasAccess("orders");

  const renderNavList = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      const active =
        pathname === item.href ||
        (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
      const isPendingTarget = navigatingTo === item.href;

      return (
        <Link
          key={item.key}
          href={item.href}
          onClick={() => startNav(item.href)}
          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
            active || isPendingTarget
              ? "bg-indigo-50 text-indigo-700 font-semibold shadow-2xs"
              : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium"
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Icon
              className={`w-4 h-4 shrink-0 ${
                active || isPendingTarget ? "text-indigo-600" : "text-slate-400"
              }`}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {isPendingTarget && (
            <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin shrink-0" />
          )}
        </Link>
      );
    });

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 text-slate-700">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <Link
          href="/dashboard"
          onClick={() => startNav("/dashboard")}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 tracking-tight leading-tight">
              MeuGestor
            </div>
            <div className="text-[11px] text-slate-500 truncate max-w-[150px] flex items-center gap-1 mt-0.5">
              <Building2 className="w-3 h-3 shrink-0 text-indigo-500" />
              <span className="truncate">{company.name}</span>
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {operacaoNav.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Operação & Reservas
            </div>
            <div className="space-y-1">{renderNavList(operacaoNav)}</div>
          </div>
        )}

        {gestaoNav.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gestão & Financeiro
            </div>
            <div className="space-y-1">{renderNavList(gestaoNav)}</div>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-semibold text-xs flex items-center justify-center shrink-0">
            {profile.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {profile.full_name}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <span>{ROLE_LABELS[profile.role]}</span>
              {profile.is_super_admin && (
                <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 text-[10px] font-semibold">
                  SUPER
                </span>
              )}
            </div>
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 text-xs font-medium transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair do sistema
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Barra de progresso instantânea no topo durante transição de rota */}
      {navigatingTo && (
        <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-indigo-100 overflow-hidden no-print">
          <div className="h-full w-2/3 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 animate-pulse rounded-r-full" />
        </div>
      )}

      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Drawer Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Topbar Premium */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-700 hover:bg-slate-100"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 bg-slate-100/80 px-3 py-1.5 rounded-full border border-slate-200/70">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-medium text-slate-700 truncate max-w-[240px]">
                {company.name}
              </span>
            </div>
            <div className="sm:hidden font-semibold text-slate-900 text-sm truncate">
              {company.name}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {hasAccess("routes") && (
              <Link
                href="/rotas?modo=delivery&visao=semana"
                onClick={() => startNav("/rotas")}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
              >
                {navigatingTo === "/rotas" ? (
                  <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                ) : (
                  <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
                )}
                Agenda da Semana
              </Link>
            )}
            {canCreateOrder && (
              <Link
                href="/ordens/nova"
                onClick={() => startNav("/ordens/nova")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-600/20 transition"
              >
                {navigatingTo === "/ordens/nova" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Nova Reserva / OS</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
