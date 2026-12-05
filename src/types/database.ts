export type ModuleKey =
  | "dashboard"
  | "orders"
  | "routes"
  | "equipments"
  | "crm"
  | "finance"
  | "reports"
  | "users";

export type UserRole = "admin" | "member" | "driver";

export type OrderStatus =
  | "rascunho"
  | "confirmada"
  | "em_rota_entrega"
  | "entregue"
  | "em_rota_retirada"
  | "concluida"
  | "cancelada";

export type EquipmentCategory =
  | "Brinquedos"
  | "Infláveis"
  | "Mesas e Cadeiras"
  | "Decoração"
  | "Som e Iluminação"
  | "Outros";

export const ALL_MODULES: {
  key: ModuleKey;
  label: string;
  description: string;
}[] = [
  { key: "dashboard", label: "Dashboard", description: "Visão geral e indicadores do dia" },
  { key: "routes", label: "Rotas e Entregas", description: "Distribuição de entregas, romaneio e mapa" },
  { key: "orders", label: "Ordens de Serviço", description: "Criar, editar, imprimir e enviar OS" },
  { key: "equipments", label: "Equipamentos", description: "Brinquedos, mesas, cadeiras e custos" },
  { key: "crm", label: "Clientes (CRM)", description: "Histórico, fidelização e alertas de 1 ano" },
  { key: "finance", label: "Financeiro", description: "Entradas, saídas, sinais e margem" },
  { key: "reports", label: "Relatórios e Impressões", description: "Relatórios gerenciais e PDFs" },
  { key: "users", label: "Usuários e Empresa", description: "Criar funcionários, admins e permissões" },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; dot: string }
> = {
  rascunho: {
    label: "Rascunho",
    color: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
  },
  confirmada: {
    label: "Confirmada",
    color: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  em_rota_entrega: {
    label: "Em Rota (Entrega)",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  entregue: {
    label: "Entregue no Local",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
  },
  em_rota_retirada: {
    label: "Em Rota (Retirada)",
    color: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-500",
  },
  concluida: {
    label: "Concluída",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  cancelada: {
    label: "Cancelada",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};

export const PAYMENT_METHODS = [
  "Pix",
  "Dinheiro",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Transferência",
] as const;

export const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
  "Brinquedos",
  "Infláveis",
  "Mesas e Cadeiras",
  "Decoração",
  "Som e Iluminação",
  "Outros",
];

export interface Company {
  id: string;
  name: string;
  document: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  plan: string;
  active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  company_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_super_admin: boolean;
  modules: ModuleKey[];
  active: boolean;
  created_at: string;
}

export interface Equipment {
  id: string;
  company_id: string;
  name: string;
  category: EquipmentCategory;
  description: string | null;
  total_quantity: number;
  rental_price: number;
  unit_cost: number;
  active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  company_id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  reference_point: string | null;
  notes: string | null;
  created_at: string;
}

export interface CrmCustomerSummary extends Customer {
  total_orders: number;
  total_revenue: number;
  total_cost: number;
  contribution_margin: number;
  last_rental_date: string | null;
  days_since_last_rental: number | null;
  near_one_year_alert: boolean;
  rented_equipments: string[];
}

export interface ServiceOrderItem {
  id: string;
  company_id: string;
  service_order_id: string;
  equipment_id: string | null;
  equipment_name: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  total_price: number;
  total_cost: number;
}

export interface ServiceOrder {
  id: string;
  company_id: string;
  order_number: number;
  customer_id: string;
  delivery_address: string;
  delivery_neighborhood: string | null;
  delivery_city: string | null;
  delivery_reference: string | null;
  delivery_date: string;
  delivery_time: string;
  pickup_date: string;
  pickup_time: string;
  delivery_driver_id: string | null;
  pickup_driver_id: string | null;
  delivery_route_order: number;
  pickup_route_order: number;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total_amount: number;
  deposit_percent: number;
  deposit_amount: number;
  deposit_payment_method: string;
  deposit_paid: boolean;
  deposit_paid_at: string | null;
  balance_amount: number;
  balance_payment_method: string;
  balance_paid: boolean;
  balance_paid_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  customer?: Customer | null;
  delivery_driver?: Pick<Profile, "id" | "full_name" | "phone"> | null;
  pickup_driver?: Pick<Profile, "id" | "full_name" | "phone"> | null;
  items?: ServiceOrderItem[];
}

export interface FinancialTransaction {
  id: string;
  company_id: string;
  service_order_id: string | null;
  auto_key: string | null;
  type: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  payment_method: string;
  status: "paid" | "pending";
  due_date: string;
  paid_at: string | null;
  created_at: string;
}

export interface EquipmentFinancialSummary {
  equipment_id: string;
  company_id: string;
  name: string;
  category: string;
  total_quantity: number;
  rental_price: number;
  unit_cost: number;
  times_rented: number;
  total_units_rented: number;
  total_revenue: number;
  total_cost: number;
  contribution_margin: number;
}
