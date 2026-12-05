"use client";

import { useState, useTransition } from "react";
import { UserPlus, Shield, Building2, Check, X } from "lucide-react";
import {
  createCompanyUserAction,
  updateCompanySettingsAction,
  updateCompanyUserAction,
} from "@/app/actions/users";
import {
  ALL_MODULES,
  type Company,
  type ModuleKey,
  type Profile,
  type UserRole,
} from "@/types/database";

interface Props {
  users: Profile[];
  company: Company;
  currentUserId: string;
}

export function UsersAndCompanyManager({
  users,
  company,
  currentUserId,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>("member");
  const [editModules, setEditModules] = useState<ModuleKey[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [editPhone, setEditPhone] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("driver");
  const [error, setError] = useState<string | null>(null);
  const [companyMsg, setCompanyMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openEditPermissions(u: Profile) {
    setEditingUser(u);
    setEditRole(u.role);
    setEditModules(u.modules ?? []);
    setEditActive(u.active);
    setEditPhone(u.phone ?? "");
    setError(null);
  }

  function toggleEditModule(key: ModuleKey) {
    setEditModules((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
  }

  function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const res = await createCompanyUserAction(formData);
      if (res?.error) setError(res.error);
      else setModalOpen(false);
    });
  }

  function handleSavePermissions(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    startTransition(async () => {
      const res = await updateCompanyUserAction({
        id: editingUser.id,
        role: editRole,
        modules: editModules,
        active: editActive,
        phone: editPhone || null,
      });
      if (res?.error) setError(res.error);
      else setEditingUser(null);
    });
  }

  function handleSaveCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setCompanyMsg(null);
    startTransition(async () => {
      const res = await updateCompanySettingsAction(formData);
      if (res?.error) setCompanyMsg(res.error);
      else setCompanyMsg("Dados da empresa atualizados com sucesso!");
    });
  }

  return (
    <div className="space-y-8">
      {/* Gestão de Usuários e Permissões */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Equipe, Permissões e Empresa
            </h1>
            <p className="text-sm text-slate-500">
              Crie contas para funcionários e entregadores, defina outros administradores e libere módulos individualmente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Novo Usuário / Entregador
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Usuário</th>
                <th className="px-4 py-3">Perfil</th>
                <th className="px-4 py-3">Módulos Liberados</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">
                      {u.full_name}{" "}
                      {u.id === currentUserId && (
                        <span className="text-xs font-normal text-indigo-600">
                          (você)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {u.email} {u.phone ? `• ${u.phone}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === "admin"
                          ? "bg-indigo-100 text-indigo-800"
                          : u.role === "driver"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {u.role === "admin"
                        ? "Administrador"
                        : u.role === "driver"
                          ? "Entregador"
                          : "Colaborador"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.role === "admin" ? (
                      <span className="text-xs font-medium text-indigo-700">
                        Acesso total a todos os módulos
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {(u.modules ?? []).map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]"
                          >
                            {ALL_MODULES.find((mod) => mod.key === m)?.label ?? m}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        u.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.active ? "Ativo" : "Desativado"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditPermissions(u)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-indigo-600" />
                      Permissões
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dados da Empresa (usados nas OS e PDFs) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-3xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Building2 className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="font-semibold text-slate-900">Dados da Empresa</h2>
            <p className="text-xs text-slate-500">
              Essas informações aparecem no cabeçalho das Ordens de Serviço e Relatórios impressos.
            </p>
          </div>
        </div>

        {companyMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4" /> {companyMsg}
          </div>
        )}

        <form onSubmit={handleSaveCompany} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome da Empresa *
              </label>
              <input
                type="text"
                name="name"
                required
                defaultValue={company.name}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                CNPJ / CPF
              </label>
              <input
                type="text"
                name="document"
                defaultValue={company.document ?? ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Telefone
              </label>
              <input
                type="text"
                name="phone"
                defaultValue={company.phone ?? ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                WhatsApp Comercial
              </label>
              <input
                type="text"
                name="whatsapp"
                defaultValue={company.whatsapp ?? ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Endereço
              </label>
              <input
                type="text"
                name="address"
                defaultValue={company.address ?? ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Cidade / UF
              </label>
              <input
                type="text"
                name="city"
                defaultValue={company.city ?? ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
            >
              {isPending ? "Salvando..." : "Salvar Dados da Empresa"}
            </button>
          </div>
        </form>
      </div>

      {/* Modal Criar Usuário */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Cadastrar Novo Usuário / Entregador
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="p-6 space-y-3.5">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    WhatsApp / Telefone
                  </label>
                  <input
                    type="text"
                    name="phone"
                    placeholder="(38) 99999-9999"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    E-mail de Login *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Senha Inicial *
                  </label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Perfil de Acesso *
                </label>
                <select
                  name="role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="driver">Entregador (foco em Rotas e OS)</option>
                  <option value="member">Colaborador (módulos personalizados)</option>
                  <option value="admin">Administrador (acesso total)</option>
                </select>
              </div>

              {newRole !== "admin" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Módulos Liberados para este Usuário
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_MODULES.filter((m) => m.key !== "users").map((m) => (
                      <label
                        key={m.key}
                        className="flex items-start gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          name="modules"
                          value={m.key}
                          defaultChecked={
                            newRole === "driver"
                              ? m.key === "routes"
                              : ["dashboard", "routes", "orders"].includes(m.key)
                          }
                          className="mt-0.5 rounded border-slate-300 text-indigo-600"
                        />
                        <span>
                          <strong className="block text-slate-800">{m.label}</strong>
                          <span className="text-slate-500">{m.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                >
                  {isPending ? "Criando conta..." : "Criar Usuário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Permissões */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Permissões — {editingUser.full_name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePermissions} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Perfil
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="admin">Administrador</option>
                    <option value="member">Colaborador</option>
                    <option value="driver">Entregador</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {editRole !== "admin" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Módulos Liberados
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_MODULES.filter((m) => m.key !== "users").map((m) => (
                      <label
                        key={m.key}
                        className="flex items-start gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={editModules.includes(m.key)}
                          onChange={() => toggleEditModule(m.key)}
                          className="mt-0.5 rounded border-slate-300 text-indigo-600"
                        />
                        <span>
                          <strong className="block text-slate-800">{m.label}</strong>
                          <span className="text-slate-500">{m.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Usuário ativo (pode acessar o sistema)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                >
                  {isPending ? "Salvando..." : "Salvar Permissões"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
