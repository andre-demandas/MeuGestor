"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Truck, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { loginAction, type ActionState } from "@/app/actions/auth";

const initialState: ActionState = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 mb-4">
            <Truck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">MeuGestor</h1>
          <p className="text-slate-400 text-sm mt-1">
            Gestão de Locações, Rotas de Entrega, OS, CRM e Financeiro
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900">Entrar no sistema</h2>
            <p className="text-sm text-slate-500 mt-1">
              Acesso restrito a empresas e colaboradores autorizados.
            </p>
          </div>

          {state.error && (
            <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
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
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium py-2.5 px-4 text-sm transition cursor-pointer"
            >
              {pending ? "Entrando..." : "Entrar"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Ainda não tem conta para sua empresa?{" "}
              <Link
                href="/cadastro"
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Cadastrar empresa
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Ambiente seguro com isolamento multi-empresa (RLS)</span>
        </div>
      </div>
    </div>
  );
}
