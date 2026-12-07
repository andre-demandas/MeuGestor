"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  Truck,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  CalendarCheck2,
  Wallet,
  Route,
} from "lucide-react";
import { loginAction, type ActionState } from "@/app/actions/auth";

const initialState: ActionState = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="min-h-screen bg-[#F8FAFC] grid grid-cols-1 lg:grid-cols-2">
      {/* Coluna Esquerda: Formulário Clean */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold text-slate-900 tracking-tight block leading-none">
                MeuGestor
              </span>
              <span className="text-xs text-slate-500">
                Sistema para Locação de Equipamentos e Festas
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900">Bem-vindo de volta</h1>
              <p className="text-sm text-slate-500 mt-1">
                Entre com seu e-mail e senha para acessar sua empresa.
              </p>
            </div>

            {state.error && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
                {state.error}
              </div>
            )}

            <form action={formAction} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="voce@suaempresa.com.br"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={pending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm shadow-sm shadow-indigo-600/20 transition cursor-pointer"
              >
                {pending ? "Entrando..." : "Entrar no sistema"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-600">
                Ainda não cadastrou sua locadora?{" "}
                <Link
                  href="/cadastro"
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Criar conta da empresa
                </Link>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Acesso protegido com isolamento multi-empresa (RLS)</span>
          </div>
        </div>
      </div>

      {/* Coluna Direita: Painel Institucional Premium */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800 text-white relative overflow-hidden">
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-medium">
            Plataforma SaaS para Locadoras de Festas e Eventos
          </span>
          <h2 className="text-3xl font-bold mt-6 leading-tight max-w-md">
            Organize reservas, rotas de entregas e financeiro em um só lugar.
          </h2>
          <p className="text-indigo-100 text-sm mt-3 max-w-md leading-relaxed">
            Controle disponibilidade de brinquedos e mesas, registre o sinal de 50% e entregue a agenda pronta no celular de cada entregador.
          </p>
        </div>

        <div className="relative z-10 space-y-3 max-w-md">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
            <CalendarCheck2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm">Reservas com Estoque por Data</div>
              <div className="text-xs text-indigo-100 mt-0.5">
                Veja na hora quantos itens estão livres na data da festa e registre o sinal de 50%.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
            <Route className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm">Agenda e Romaneio dos Entregadores</div>
              <div className="text-xs text-indigo-100 mt-0.5">
                Distribua paradas por entregador, gere a carga do caminhão e envie no WhatsApp.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
            <Wallet className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm">CRM + Financeiro Integrados</div>
              <div className="text-xs text-indigo-100 mt-0.5">
                Margem por brinquedo e alertas automáticos de 1 ano para fidelizar clientes.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
