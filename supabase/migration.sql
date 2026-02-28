-- ============================================================
-- TOKKA MMS — Database Migration
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'technician' check (role in ('admin', 'technician')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'technician')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- MACHINES
-- ============================================================
create table if not exists public.machines (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  model text,
  serial_number text,
  location text,
  status text not null default 'running' check (status in ('running', 'maintenance_due', 'breakdown')),
  photo_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- WORK ORDERS
-- ============================================================
create table if not exists public.work_orders (
  id uuid primary key default uuid_generate_v4(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  assigned_to uuid references public.profiles(id),
  issue_type text not null default 'mechanical' check (issue_type in ('mechanical', 'electrical', 'hydraulic', 'pneumatic', 'instrumentation', 'other')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'on_hold', 'closed', 'cancelled')),
  description text not null,
  resolution_notes text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

-- ============================================================
-- PM SCHEDULES
-- ============================================================
create table if not exists public.pm_schedules (
  id uuid primary key default uuid_generate_v4(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  task_name text not null,
  frequency text not null default 'monthly' check (frequency in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  next_due timestamptz not null,
  last_completed timestamptz,
  status text not null default 'pending' check (status in ('pending', 'completed', 'overdue')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- DOWNTIME LOGS
-- ============================================================
create table if not exists public.downtime_logs (
  id uuid primary key default uuid_generate_v4(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  logged_by uuid not null references public.profiles(id),
  reason text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes integer,
  created_at timestamptz not null default now()
);

-- ============================================================
-- UPDATED_AT TRIGGER (reusable)
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_machines_updated_at before update on public.machines
  for each row execute procedure public.set_updated_at();
create trigger set_work_orders_updated_at before update on public.work_orders
  for each row execute procedure public.set_updated_at();
create trigger set_pm_schedules_updated_at before update on public.pm_schedules
  for each row execute procedure public.set_updated_at();
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_work_orders_machine_id on public.work_orders(machine_id);
create index if not exists idx_work_orders_status on public.work_orders(status);
create index if not exists idx_work_orders_assigned_to on public.work_orders(assigned_to);
create index if not exists idx_pm_schedules_machine_id on public.pm_schedules(machine_id);
create index if not exists idx_pm_schedules_next_due on public.pm_schedules(next_due);
create index if not exists idx_downtime_logs_machine_id on public.downtime_logs(machine_id);
create index if not exists idx_downtime_logs_ended_at on public.downtime_logs(ended_at);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.machines enable row level security;
alter table public.work_orders enable row level security;
alter table public.pm_schedules enable row level security;
alter table public.downtime_logs enable row level security;

-- Profiles: users can read all, update own
create policy "profiles_select" on public.profiles for select using (auth.role() = 'authenticated');
create policy "profiles_update" on public.profiles for update using (auth.uid() = id);

-- Machines: authenticated users can read; only admin can write
create policy "machines_select" on public.machines for select using (auth.role() = 'authenticated');
create policy "machines_insert" on public.machines for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);
create policy "machines_update" on public.machines for update using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);
create policy "machines_delete" on public.machines for delete using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- Work Orders: authenticated users can read all and create; update own or admin
create policy "work_orders_select" on public.work_orders for select using (auth.role() = 'authenticated');
create policy "work_orders_insert" on public.work_orders for insert with check (auth.role() = 'authenticated');
create policy "work_orders_update" on public.work_orders for update using (
  auth.uid() = created_by or
  auth.uid() = assigned_to or
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- PM Schedules: read all; admin creates; all technicians can mark complete
create policy "pm_select" on public.pm_schedules for select using (auth.role() = 'authenticated');
create policy "pm_insert" on public.pm_schedules for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);
create policy "pm_update" on public.pm_schedules for update using (auth.role() = 'authenticated');

-- Downtime: all authenticated
create policy "downtime_select" on public.downtime_logs for select using (auth.role() = 'authenticated');
create policy "downtime_insert" on public.downtime_logs for insert with check (auth.role() = 'authenticated');
create policy "downtime_update" on public.downtime_logs for update using (
  auth.uid() = logged_by or
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table public.machines;
alter publication supabase_realtime add table public.work_orders;
alter publication supabase_realtime add table public.downtime_logs;
alter publication supabase_realtime add table public.pm_schedules;
