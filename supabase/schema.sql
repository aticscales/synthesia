-- ============================================
-- CRM Schema v3 — with Super Admin support
-- Safe to re-run on existing databases
-- ============================================

-- Update role check to include super_admin
alter table if exists public.profiles drop constraint if exists profiles_role_check;

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  company_name text default '',
  role text default 'owner',
  services jsonb default '["Full Body PPF","Full Front PPF","Partial PPF","Hood & Fenders","Ceramic Coating","PPF + Ceramic","Other"]'::jsonb,
  created_at timestamptz default now()
);

-- Add services column to existing profiles tables (idempotent)
alter table public.profiles add column if not exists services jsonb
  default '["Full Body PPF","Full Front PPF","Partial PPF","Hood & Fenders","Ceramic Coating","PPF + Ceramic","Other"]'::jsonb;

-- Add constraint allowing super_admin
alter table public.profiles add constraint profiles_role_check
  check (role in ('owner', 'admin', 'sales', 'super_admin'));

-- Helper: check if current user is super_admin
create or replace function public.is_super_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$ language sql security definer stable;

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, company_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'company_name', '')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.leads (
  id bigserial primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null default '',
  email text default '',
  phone text default '',
  vehicle text default '',
  source text default 'Facebook',
  status text default 'new' check (status in ('new', 'called', 'closed', 'lost')),
  revenue numeric(10,2) default 0,
  cost numeric(10,2) default 0,
  notes text default '',
  called_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists leads_user_id_idx on public.leads(user_id);
create index if not exists leads_status_idx on public.leads(status);
create index if not exists leads_created_at_idx on public.leads(created_at desc);

create table if not exists public.appointments (
  id bigserial primary key,
  user_id uuid references auth.users on delete cascade not null,
  lead_id bigint references public.leads on delete set null,
  title text not null default '',
  customer_name text default '',
  customer_phone text default '',
  vehicle text default '',
  service_type text default '',
  date date not null,
  start_time time not null,
  end_time time not null,
  status text default 'booked' check (status in ('booked', 'completed', 'cancelled', 'no_show')),
  revenue numeric(10,2) default 0,
  notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add revenue column to existing appointments tables (idempotent)
alter table public.appointments add column if not exists revenue numeric(10,2) default 0;

create index if not exists appts_user_id_idx on public.appointments(user_id);
create index if not exists appts_date_idx on public.appointments(date);
create index if not exists appts_status_idx on public.appointments(status);

-- ════════════════════════════════════
-- ROW LEVEL SECURITY
-- super_admin can see/edit ALL rows
-- normal users can only see their own
-- ════════════════════════════════════

alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.appointments enable row level security;

-- PROFILES: own OR super_admin sees all
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles for select
  using (auth.uid() = id or public.is_super_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update
  using (auth.uid() = id or public.is_super_admin());

-- Super admin can delete profiles (remove clients)
drop policy if exists "Super admin can delete profiles" on public.profiles;
create policy "Super admin can delete profiles" on public.profiles for delete
  using (public.is_super_admin());

-- LEADS: own OR super_admin
drop policy if exists "Users can view own leads" on public.leads;
create policy "Users can view own leads" on public.leads for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can insert own leads" on public.leads;
create policy "Users can insert own leads" on public.leads for insert
  with check (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can update own leads" on public.leads;
create policy "Users can update own leads" on public.leads for update
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can delete own leads" on public.leads;
create policy "Users can delete own leads" on public.leads for delete
  using (auth.uid() = user_id or public.is_super_admin());

-- APPOINTMENTS: own OR super_admin
drop policy if exists "Users can view own appointments" on public.appointments;
create policy "Users can view own appointments" on public.appointments for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can insert own appointments" on public.appointments;
create policy "Users can insert own appointments" on public.appointments for insert
  with check (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can update own appointments" on public.appointments;
create policy "Users can update own appointments" on public.appointments for update
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users can delete own appointments" on public.appointments;
create policy "Users can delete own appointments" on public.appointments for delete
  using (auth.uid() = user_id or public.is_super_admin());

-- Timestamps
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads for each row execute function public.update_updated_at();
drop trigger if exists appts_updated_at on public.appointments;
create trigger appts_updated_at before update on public.appointments for each row execute function public.update_updated_at();

-- ════════════════════════════════════
-- HOW TO MAKE YOURSELF SUPER ADMIN:
-- After signing up, run this in SQL Editor
-- replacing YOUR_EMAIL with your actual email:
--
-- update public.profiles
-- set role = 'super_admin'
-- where email = 'YOUR_EMAIL@example.com';
-- ════════════════════════════════════
