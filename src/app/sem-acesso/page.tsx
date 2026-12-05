import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function SemAcessoPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Módulo não liberado</h1>
        <p className="text-sm text-slate-600 mt-2">
          Seu perfil não possui permissão para acessar este módulo. Solicite a liberação ao
          administrador da sua empresa.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/rotas"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Ir para Rotas
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
