-- SDS Studio schema (PostgreSQL / Supabase)
-- Run in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists "pgcrypto";

-- Customer companies (the SDS supplier shown in section 1)
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  city text,
  province text default 'ON',
  phone text,
  emergency_phone text,
  email text,
  plan text not null default 'trial',
  created_at timestamptz not null default now()
);

-- App users, one row per Supabase auth user
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

-- Standard hazard statement wording (H-codes), English and French
create table public.hazard_statements (
  h_code text primary key,
  text_en text not null,
  text_fr text not null,
  pictogram text,
  signal_word text check (signal_word in ('Danger', 'Warning'))
);

-- Raw materials. company_id null = shared library, visible to everyone
create table public.raw_materials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete cascade,
  name text not null,
  cas_number text,
  supplier_name text,
  supplier_sds_url text,
  source text not null default 'supplier' check (source in ('supplier', 'pubchem', 'echa', 'manual')),
  created_at timestamptz not null default now()
);

-- Hazard classes of a raw material. Several rows for one class carry
-- specific concentration limits (e.g. sodium hydroxide: Skin Corr 1A >= 5 %, 1B >= 2 %).
create table public.hazard_classes (
  id uuid primary key default gen_random_uuid(),
  raw_material_id uuid not null references public.raw_materials (id) on delete cascade,
  hazard_class text not null check (hazard_class in ('skin_corr', 'skin_irrit', 'eye_dam', 'eye_irrit', 'other')),
  category text not null,
  h_code text references public.hazard_statements (h_code),
  concentration_limit numeric check (concentration_limit > 0 and concentration_limit <= 100),
  note text
);

-- Products a company makes or imports
create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null,
  product_code text,
  recommended_use text,
  physical_state text default 'Liquid',
  ph text,
  details jsonb not null default '{}'::jsonb,  -- free text for SDS sections 4 to 16
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Formula: one row per ingredient
create table public.product_ingredients (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  raw_material_id uuid not null references public.raw_materials (id),
  percent_by_weight numeric not null check (percent_by_weight >= 0 and percent_by_weight <= 100)
);

-- Issued SDS versions
create table public.sds_documents (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  version int not null,
  language text not null check (language in ('en', 'fr')),
  signal_word text,
  classification jsonb not null,
  pdf_url text,
  issued_at timestamptz not null default now(),
  unique (product_id, version, language)
);

create index on public.users (company_id);
create index on public.products (company_id);
create index on public.product_ingredients (product_id);
create index on public.hazard_classes (raw_material_id);
create index on public.sds_documents (product_id);

-- ---------- Row level security: each company sees only its own data ----------

create or replace function public.my_company_id()
returns uuid language sql stable security definer set search_path = public as $$
  select company_id from public.users where id = auth.uid()
$$;

-- Called once after sign-up to create the company and link the user
create or replace function public.create_company(company_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if exists (select 1 from public.users where id = auth.uid()) then
    return (select company_id from public.users where id = auth.uid());
  end if;
  insert into public.companies (name) values (company_name) returning id into new_id;
  insert into public.users (id, company_id, email)
    values (auth.uid(), new_id, coalesce(auth.jwt() ->> 'email', ''));
  return new_id;
end $$;

alter table public.companies enable row level security;
alter table public.users enable row level security;
alter table public.hazard_statements enable row level security;
alter table public.raw_materials enable row level security;
alter table public.hazard_classes enable row level security;
alter table public.products enable row level security;
alter table public.product_ingredients enable row level security;
alter table public.sds_documents enable row level security;

create policy "own company" on public.companies
  for all using (id = public.my_company_id()) with check (id = public.my_company_id());

create policy "own colleagues" on public.users
  for select using (company_id = public.my_company_id());

create policy "read statements" on public.hazard_statements
  for select using (auth.role() = 'authenticated');

create policy "read library and own materials" on public.raw_materials
  for select using (company_id is null or company_id = public.my_company_id());
create policy "write own materials" on public.raw_materials
  for all using (company_id = public.my_company_id()) with check (company_id = public.my_company_id());

create policy "read hazard classes" on public.hazard_classes
  for select using (exists (
    select 1 from public.raw_materials m where m.id = raw_material_id
      and (m.company_id is null or m.company_id = public.my_company_id())));
create policy "write own hazard classes" on public.hazard_classes
  for all using (exists (
    select 1 from public.raw_materials m where m.id = raw_material_id and m.company_id = public.my_company_id()))
  with check (exists (
    select 1 from public.raw_materials m where m.id = raw_material_id and m.company_id = public.my_company_id()));

create policy "own products" on public.products
  for all using (company_id = public.my_company_id()) with check (company_id = public.my_company_id());

create policy "own ingredients" on public.product_ingredients
  for all using (exists (
    select 1 from public.products p where p.id = product_id and p.company_id = public.my_company_id()))
  with check (exists (
    select 1 from public.products p where p.id = product_id and p.company_id = public.my_company_id()));

create policy "own sds" on public.sds_documents
  for all using (exists (
    select 1 from public.products p where p.id = product_id and p.company_id = public.my_company_id()))
  with check (exists (
    select 1 from public.products p where p.id = product_id and p.company_id = public.my_company_id()));
