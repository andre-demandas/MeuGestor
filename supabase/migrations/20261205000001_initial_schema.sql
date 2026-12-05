-- =============================================================================
-- MeuGestor SaaS - Schema Multi-Tenant para Locação de Equipamentos para Festas
-- Segurança: RLS habilitado em todas as tabelas, funções auxiliares em schema
-- privado (não exposto na Data API), views com security_invoker = true.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Schema privado para funções de autorização (não exposto pela PostgREST API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- =============================================================================
-- 1. TABELAS PRINCIPAIS
-- =============================================================================

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  document text, -- CNPJ ou CPF
  phone text,
  whatsapp text,
  email text,
  address text,
  city text,
  state text,
  plan text not null default 'starter',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role text not null default 'member' check (role in ('admin', 'member', 'driver')),
  is_super_admin boolean not null default false,
  modules text[] not null default array['dashboard', 'routes', 'orders']::text[],
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.equipments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  category text not null default 'Brinquedos' check (
    category in ('Brinquedos', 'Infláveis', 'Mesas e Cadeiras', 'Decoração', 'Som e Iluminação', 'Outros')
  ),
  description text,
  total_quantity integer not null default 1 check (total_quantity >= 0),
  rental_price numeric(12, 2) not null default 0 check (rental_price >= 0),
  unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  address text,
  neighborhood text,
  city text,
  reference_point text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_interactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  interaction_type text not null default 'contato' check (
    interaction_type in ('contato', 'whatsapp', 'orcamento', 'pos_venda', 'fidelizacao', 'observacao')
  ),
  notes text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  order_number integer not null default 0,
  customer_id uuid not null references public.customers(id) on delete restrict,
  delivery_address text not null,
  delivery_neighborhood text,
  delivery_city text,
  delivery_reference text,
  delivery_date date not null,
  delivery_time text not null default '09:00',
  pickup_date date not null,
  pickup_time text not null default '19:00',
  delivery_driver_id uuid references public.profiles(id) on delete set null,
  pickup_driver_id uuid references public.profiles(id) on delete set null,
  delivery_route_order integer not null default 1,
  pickup_route_order integer not null default 1,
  status text not null default 'confirmada' check (
    status in (
      'rascunho',
      'confirmada',
      'em_rota_entrega',
      'entregue',
      'em_rota_retirada',
      'concluida',
      'cancelada'
    )
  ),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  deposit_percent numeric(5, 2) not null default 50 check (deposit_percent >= 0 and deposit_percent <= 100),
  deposit_amount numeric(12, 2) not null default 0 check (deposit_amount >= 0),
  deposit_payment_method text not null default 'Pix',
  deposit_paid boolean not null default false,
  deposit_paid_at timestamptz,
  balance_amount numeric(12, 2) not null default 0 check (balance_amount >= 0),
  balance_payment_method text not null default 'Pix',
  balance_paid boolean not null default false,
  balance_paid_at timestamptz,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, order_number)
);

create table if not exists public.service_order_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  service_order_id uuid not null references public.service_orders(id) on delete cascade,
  equipment_id uuid references public.equipments(id) on delete set null,
  equipment_name text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null default 0 check (unit_price >= 0),
  unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
  total_price numeric(12, 2) generated always as (quantity * unit_price) stored,
  total_cost numeric(12, 2) generated always as (quantity * unit_cost) stored,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  service_order_id uuid references public.service_orders(id) on delete cascade,
  auto_key text, -- usado para sincronização idempotente com OS (ex: os:<id>:deposit)
  type text not null check (type in ('income', 'expense')),
  category text not null default 'outros',
  description text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  payment_method text not null default 'Pix',
  status text not null default 'paid' check (status in ('paid', 'pending')),
  due_date date not null default current_date,
  paid_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, auto_key)
);

-- =============================================================================
-- 2. ÍNDICES PARA PERFORMANCE MULTI-TENANT
-- =============================================================================

create index if not exists idx_profiles_company_id on public.profiles(company_id);
create index if not exists idx_profiles_company_role on public.profiles(company_id, role) where active = true;

create index if not exists idx_equipments_company_id on public.equipments(company_id);
create index if not exists idx_customers_company_id on public.customers(company_id);
create index if not exists idx_customer_interactions_company_customer on public.customer_interactions(company_id, customer_id, created_at desc);

create index if not exists idx_service_orders_company_id on public.service_orders(company_id);
create index if not exists idx_service_orders_company_delivery_date on public.service_orders(company_id, delivery_date);
create index if not exists idx_service_orders_company_pickup_date on public.service_orders(company_id, pickup_date);
create index if not exists idx_service_orders_company_customer on public.service_orders(company_id, customer_id);
create index if not exists idx_service_orders_delivery_driver on public.service_orders(company_id, delivery_driver_id, delivery_date);
create index if not exists idx_service_orders_pickup_driver on public.service_orders(company_id, pickup_driver_id, pickup_date);

create index if not exists idx_service_order_items_company_order on public.service_order_items(company_id, service_order_id);
create index if not exists idx_service_order_items_company_equip on public.service_order_items(company_id, equipment_id);

create index if not exists idx_financial_company_date on public.financial_transactions(company_id, due_date desc);
create index if not exists idx_financial_company_order on public.financial_transactions(company_id, service_order_id);

-- =============================================================================
-- 3. FUNÇÕES AUXILIARES DE SEGURANÇA (SCHEMA PRIVATE)
-- =============================================================================

create or replace function private.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id
  from public.profiles
  where id = auth.uid()
    and active = true
  limit 1;
$$;

create or replace function private.is_company_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active = true
      and (role = 'admin' or is_super_admin = true)
  );
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active = true
      and is_super_admin = true
  );
$$;

create or replace function private.has_module_access(module_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active = true
      and (
        role = 'admin'
        or is_super_admin = true
        or module_name = any(modules)
      )
  );
$$;

revoke all on function private.current_company_id() from public;
revoke all on function private.is_company_admin() from public;
revoke all on function private.is_super_admin() from public;
revoke all on function private.has_module_access(text) from public;

grant execute on function private.current_company_id() to authenticated;
grant execute on function private.is_company_admin() to authenticated;
grant execute on function private.is_super_admin() to authenticated;
grant execute on function private.has_module_access(text) to authenticated;

-- =============================================================================
-- 4. TRIGGERS DE NEGÓCIO (NUMERAÇÃO DE OS, UPDATED_AT E INTEGRAÇÃO FINANCEIRA)
-- =============================================================================

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_companies_updated_at before update on public.companies
  for each row execute function private.touch_updated_at();
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger trg_equipments_updated_at before update on public.equipments
  for each row execute function private.touch_updated_at();
create trigger trg_customers_updated_at before update on public.customers
  for each row execute function private.touch_updated_at();
create trigger trg_service_orders_updated_at before update on public.service_orders
  for each row execute function private.touch_updated_at();
create trigger trg_financial_updated_at before update on public.financial_transactions
  for each row execute function private.touch_updated_at();

-- Gera número sequencial da OS por empresa (começando em 1001)
create or replace function private.assign_service_order_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  next_num integer;
begin
  if new.order_number is null or new.order_number = 0 then
    perform pg_advisory_xact_lock(hashtext(new.company_id::text));
    select coalesce(max(order_number), 1000) + 1
      into next_num
      from public.service_orders
     where company_id = new.company_id;
    new.order_number := next_num;
  end if;
  return new;
end;
$$;

create trigger trg_service_orders_number
  before insert on public.service_orders
  for each row execute function private.assign_service_order_number();

-- Integração automática OS -> Módulo Financeiro (Sinal + Saldo Restante)
create or replace function private.sync_service_order_financials()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_name text;
begin
  select name into v_customer_name
    from public.customers
   where id = new.customer_id;

  -- Se cancelada ou rascunho, remove lançamentos automáticos dessa OS
  if new.status in ('cancelada', 'rascunho') then
    delete from public.financial_transactions
     where company_id = new.company_id
       and service_order_id = new.id
       and auto_key is not null;
    return new;
  end if;

  -- Lançamento do Sinal (ex: 50%)
  if coalesce(new.deposit_amount, 0) > 0 then
    insert into public.financial_transactions (
      company_id, service_order_id, auto_key, type, category,
      description, amount, payment_method, status, due_date, paid_at, created_by
    )
    values (
      new.company_id,
      new.id,
      'os:' || new.id::text || ':deposit',
      'income',
      'sinal_os',
      'Sinal OS #' || new.order_number || ' - ' || coalesce(v_customer_name, 'Cliente'),
      new.deposit_amount,
      coalesce(new.deposit_payment_method, 'Pix'),
      case when new.deposit_paid then 'paid' else 'pending' end,
      new.delivery_date,
      case when new.deposit_paid then coalesce(new.deposit_paid_at, now()) else null end,
      new.created_by
    )
    on conflict (company_id, auto_key)
    do update set
      description = excluded.description,
      amount = excluded.amount,
      payment_method = excluded.payment_method,
      status = excluded.status,
      due_date = excluded.due_date,
      paid_at = excluded.paid_at,
      updated_at = now();
  else
    delete from public.financial_transactions
     where company_id = new.company_id
       and auto_key = 'os:' || new.id::text || ':deposit';
  end if;

  -- Lançamento do Saldo Restante
  if coalesce(new.balance_amount, 0) > 0 then
    insert into public.financial_transactions (
      company_id, service_order_id, auto_key, type, category,
      description, amount, payment_method, status, due_date, paid_at, created_by
    )
    values (
      new.company_id,
      new.id,
      'os:' || new.id::text || ':balance',
      'income',
      'saldo_os',
      'Saldo OS #' || new.order_number || ' - ' || coalesce(v_customer_name, 'Cliente'),
      new.balance_amount,
      coalesce(new.balance_payment_method, 'Pix'),
      case when new.balance_paid then 'paid' else 'pending' end,
      new.delivery_date,
      case when new.balance_paid then coalesce(new.balance_paid_at, now()) else null end,
      new.created_by
    )
    on conflict (company_id, auto_key)
    do update set
      description = excluded.description,
      amount = excluded.amount,
      payment_method = excluded.payment_method,
      status = excluded.status,
      due_date = excluded.due_date,
      paid_at = excluded.paid_at,
      updated_at = now();
  else
    delete from public.financial_transactions
     where company_id = new.company_id
       and auto_key = 'os:' || new.id::text || ':balance';
  end if;

  return new;
end;
$$;

create trigger trg_service_orders_sync_financials
  after insert or update on public.service_orders
  for each row execute function private.sync_service_order_financials();

-- =============================================================================
-- 5. VIEWS ANALÍTICAS (COM security_invoker = true PARA RESPEITAR RLS)
-- =============================================================================

create or replace view public.v_crm_customers_summary
with (security_invoker = true) as
with valid_orders as (
  select
    so.id,
    so.company_id,
    so.customer_id,
    so.delivery_date,
    so.total_amount,
    coalesce((
      select sum(soi.total_cost)
      from public.service_order_items soi
      where soi.service_order_id = so.id
    ), 0) as order_cost
  from public.service_orders so
  where so.status not in ('cancelada', 'rascunho')
),
customer_items as (
  select
    so.customer_id,
    so.company_id,
    array_agg(distinct soi.equipment_name order by soi.equipment_name) as rented_equipments
  from public.service_orders so
  join public.service_order_items soi on soi.service_order_id = so.id
  where so.status not in ('cancelada', 'rascunho')
  group by so.customer_id, so.company_id
)
select
  c.id,
  c.company_id,
  c.name,
  c.phone,
  c.email,
  c.address,
  c.neighborhood,
  c.city,
  c.reference_point,
  c.notes,
  c.created_at,
  count(vo.id)::integer as total_orders,
  coalesce(sum(vo.total_amount), 0)::numeric(12, 2) as total_revenue,
  coalesce(sum(vo.order_cost), 0)::numeric(12, 2) as total_cost,
  coalesce(sum(vo.total_amount - vo.order_cost), 0)::numeric(12, 2) as contribution_margin,
  max(vo.delivery_date) as last_rental_date,
  case
    when max(vo.delivery_date) is not null
    then (current_date - max(vo.delivery_date))::integer
    else null
  end as days_since_last_rental,
  case
    when max(vo.delivery_date) is not null
      and (current_date - max(vo.delivery_date)) between 300 and 400
    then true
    else false
  end as near_one_year_alert,
  coalesce(ci.rented_equipments, array[]::text[]) as rented_equipments
from public.customers c
left join valid_orders vo on vo.customer_id = c.id and vo.company_id = c.company_id
left join customer_items ci on ci.customer_id = c.id and ci.company_id = c.company_id
group by c.id, ci.rented_equipments;

create or replace view public.v_equipment_financial_summary
with (security_invoker = true) as
select
  e.id as equipment_id,
  e.company_id,
  e.name,
  e.category,
  e.total_quantity,
  e.rental_price,
  e.unit_cost,
  count(distinct soi.service_order_id)::integer as times_rented,
  coalesce(sum(soi.quantity), 0)::integer as total_units_rented,
  coalesce(sum(soi.total_price), 0)::numeric(12, 2) as total_revenue,
  coalesce(sum(soi.total_cost), 0)::numeric(12, 2) as total_cost,
  coalesce(sum(soi.total_price - soi.total_cost), 0)::numeric(12, 2) as contribution_margin
from public.equipments e
left join public.service_order_items soi on soi.equipment_id = e.id and soi.company_id = e.company_id
left join public.service_orders so on so.id = soi.service_order_id and so.status not in ('cancelada', 'rascunho')
where so.id is not null or soi.id is null
group by e.id;

-- =============================================================================
-- 6. ROW-LEVEL SECURITY (RLS) RIGOROSO EM TODAS AS TABELAS
-- =============================================================================

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.equipments enable row level security;
alter table public.customers enable row level security;
alter table public.customer_interactions enable row level security;
alter table public.service_orders enable row level security;
alter table public.service_order_items enable row level security;
alter table public.financial_transactions enable row level security;

-- COMPANIES
create policy "companies_select_own"
  on public.companies for select
  to authenticated
  using (id = (select private.current_company_id()) or (select private.is_super_admin()));

create policy "companies_update_admin"
  on public.companies for update
  to authenticated
  using (
    (id = (select private.current_company_id()) and (select private.is_company_admin()))
    or (select private.is_super_admin())
  )
  with check (
    (id = (select private.current_company_id()) and (select private.is_company_admin()))
    or (select private.is_super_admin())
  );

-- PROFILES
create policy "profiles_select_same_company"
  on public.profiles for select
  to authenticated
  using (company_id = (select private.current_company_id()) or (select private.is_super_admin()));

create policy "profiles_update_admin_or_self"
  on public.profiles for update
  to authenticated
  using (
    (company_id = (select private.current_company_id()) and (select private.is_company_admin()))
    or (id = (select auth.uid()))
  )
  with check (
    company_id = (select private.current_company_id())
  );

-- EQUIPMENTS
create policy "equipments_select_company"
  on public.equipments for select
  to authenticated
  using (company_id = (select private.current_company_id()));

create policy "equipments_insert_company"
  on public.equipments for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('equipments'))
  );

create policy "equipments_update_company"
  on public.equipments for update
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('equipments'))
  )
  with check (company_id = (select private.current_company_id()));

create policy "equipments_delete_company"
  on public.equipments for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('equipments'))
  );

-- CUSTOMERS
create policy "customers_select_company"
  on public.customers for select
  to authenticated
  using (company_id = (select private.current_company_id()));

create policy "customers_insert_company"
  on public.customers for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and ((select private.has_module_access('crm')) or (select private.has_module_access('orders')))
  );

create policy "customers_update_company"
  on public.customers for update
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and ((select private.has_module_access('crm')) or (select private.has_module_access('orders')))
  )
  with check (company_id = (select private.current_company_id()));

create policy "customers_delete_company"
  on public.customers for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('crm'))
  );

-- CUSTOMER INTERACTIONS
create policy "interactions_select_company"
  on public.customer_interactions for select
  to authenticated
  using (company_id = (select private.current_company_id()));

create policy "interactions_insert_company"
  on public.customer_interactions for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('crm'))
  );

create policy "interactions_delete_company"
  on public.customer_interactions for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('crm'))
  );

-- SERVICE ORDERS
create policy "orders_select_company"
  on public.service_orders for select
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (select private.has_module_access('orders'))
      or (select private.has_module_access('routes'))
      or (select private.has_module_access('crm'))
      or (select private.has_module_access('finance'))
      or (select private.has_module_access('reports'))
      or delivery_driver_id = (select auth.uid())
      or pickup_driver_id = (select auth.uid())
    )
  );

create policy "orders_insert_company"
  on public.service_orders for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('orders'))
  );

create policy "orders_update_company"
  on public.service_orders for update
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (select private.has_module_access('orders'))
      or (select private.has_module_access('routes'))
      or delivery_driver_id = (select auth.uid())
      or pickup_driver_id = (select auth.uid())
    )
  )
  with check (company_id = (select private.current_company_id()));

create policy "orders_delete_company"
  on public.service_orders for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('orders'))
  );

-- SERVICE ORDER ITEMS
create policy "order_items_select_company"
  on public.service_order_items for select
  to authenticated
  using (company_id = (select private.current_company_id()));

create policy "order_items_insert_company"
  on public.service_order_items for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('orders'))
  );

create policy "order_items_update_company"
  on public.service_order_items for update
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('orders'))
  )
  with check (company_id = (select private.current_company_id()));

create policy "order_items_delete_company"
  on public.service_order_items for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('orders'))
  );

-- FINANCIAL TRANSACTIONS
create policy "financial_select_company"
  on public.financial_transactions for select
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (select private.has_module_access('finance'))
      or (select private.has_module_access('reports'))
      or (select private.has_module_access('dashboard'))
    )
  );

create policy "financial_insert_company"
  on public.financial_transactions for insert
  to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('finance'))
  );

create policy "financial_update_company"
  on public.financial_transactions for update
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('finance'))
  )
  with check (company_id = (select private.current_company_id()));

create policy "financial_delete_company"
  on public.financial_transactions for delete
  to authenticated
  using (
    company_id = (select private.current_company_id())
    and (select private.has_module_access('finance'))
  );
