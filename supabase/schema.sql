-- Deepika Studio ERP - Complete Supabase Database & Storage Setup
-- Run this entire script in your Supabase Dashboard -> SQL Editor

-- 1. Bookings Table
create table if not exists public.bookings (
  id text primary key,
  client text not null default '',
  mobile text not null default '',
  event_date text not null default '',
  package text not null default '',
  amount numeric not null default 0,
  advance numeric not null default 0,
  adv_date text not null default '',
  s1_dt text not null default '',
  s1_svc text not null default '',
  paid1 numeric not null default 0,
  s2_dt text not null default '',
  s2_svc text not null default '',
  paid2 numeric not null default 0,
  s3_dt text not null default '',
  s3_svc text not null default '',
  paid3 numeric not null default 0,
  pending numeric not null default 0,
  status text not null default 'PENDING',
  created_at timestamptz not null default now()
);

-- 2. Daily Customers Table
create table if not exists public.customers (
  id text primary key,
  date text not null default '',
  client text not null default '',
  mobile text not null default '',
  service text not null default '',
  staff text not null default '',
  total numeric not null default 0,
  paid numeric not null default 0,
  s1_dt text not null default '',
  s1_amt numeric not null default 0,
  s2_dt text not null default '',
  s2_amt numeric not null default 0,
  pending numeric not null default 0,
  status text not null default 'PENDING',
  created_at timestamptz not null default now()
);

-- 3. Staff Salary Expenses Table
create table if not exists public.salaries (
  id text primary key,
  date text not null default '',
  month text not null default '',
  staff text not null default '',
  amount numeric not null default 0,
  mode text not null default 'Cash',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 4. Material Purchases Table
create table if not exists public.purchases (
  id text primary key,
  date text not null default '',
  item text not null default '',
  cost numeric not null default 0,
  supplier text not null default '',
  qty text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 5. Staff Profiles & Aadhaar Documents Table
create table if not exists public.staff_profiles (
  id bigint primary key,
  name text not null default '',
  role text not null default '',
  phone text not null default '',
  aadhaar_no text not null default '',
  aadhaar_doc_url text not null default '',
  aadhaar_doc_name text not null default '',
  photo_url text not null default '',
  details text not null default '',
  created_at timestamptz not null default now()
);

-- 6. Studio Owner Profile Table
create table if not exists public.owner_profile (
  id integer primary key default 1,
  owner_name text not null default '',
  studio_name text not null default '',
  phone text not null default '',
  address text not null default '',
  aadhaar_no text not null default '',
  photo_url text not null default '',
  aadhaar_doc_url text not null default '',
  aadhaar_doc_name text not null default '',
  updated_at timestamptz not null default now()
);

-- 7. Studio Settings Table
create table if not exists public.studio_settings (
  id integer primary key default 1,
  studio_name text not null default '',
  owner_name text not null default '',
  mobile text not null default '',
  address text not null default '',
  tax text not null default '0',
  currency text not null default '₹',
  dark boolean not null default true,
  backup boolean not null default false,
  employee boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 8. Calendar Appointments Table
create table if not exists public.calendar_slots (
  id text primary key,
  date text not null default '',
  time text not null default '',
  customer text not null default '',
  mobile text not null default '',
  service text not null default '',
  staff text not null default '',
  status text not null default 'Upcoming',
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (with studio ERP policies)
alter table public.bookings enable row level security;
alter table public.customers enable row level security;
alter table public.salaries enable row level security;
alter table public.purchases enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.owner_profile enable row level security;
alter table public.studio_settings enable row level security;
alter table public.calendar_slots enable row level security;

drop policy if exists "Allow studio ERP access bookings" on public.bookings;
create policy "Allow studio ERP access bookings" on public.bookings for all using (true) with check (true);

drop policy if exists "Allow studio ERP access customers" on public.customers;
create policy "Allow studio ERP access customers" on public.customers for all using (true) with check (true);

drop policy if exists "Allow studio ERP access salaries" on public.salaries;
create policy "Allow studio ERP access salaries" on public.salaries for all using (true) with check (true);

drop policy if exists "Allow studio ERP access purchases" on public.purchases;
create policy "Allow studio ERP access purchases" on public.purchases for all using (true) with check (true);

drop policy if exists "Allow studio ERP access staff_profiles" on public.staff_profiles;
create policy "Allow studio ERP access staff_profiles" on public.staff_profiles for all using (true) with check (true);

drop policy if exists "Allow studio ERP access owner_profile" on public.owner_profile;
create policy "Allow studio ERP access owner_profile" on public.owner_profile for all using (true) with check (true);

drop policy if exists "Allow studio ERP access studio_settings" on public.studio_settings;
create policy "Allow studio ERP access studio_settings" on public.studio_settings for all using (true) with check (true);

drop policy if exists "Allow studio ERP access calendar_slots" on public.calendar_slots;
create policy "Allow studio ERP access calendar_slots" on public.calendar_slots for all using (true) with check (true);

-- Grant table & schema privileges to Supabase API roles
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;

-- 9. Storage Bucket for Employee Photos & Scanned Aadhaar Cards
insert into storage.buckets (id, name, public)
values ('studio-docs', 'studio-docs', true)
on conflict (id) do nothing;

drop policy if exists "Public read studio-docs" on storage.objects;
create policy "Public read studio-docs"
on storage.objects for select
using (bucket_id = 'studio-docs');

drop policy if exists "Public upload studio-docs" on storage.objects;
create policy "Public upload studio-docs"
on storage.objects for insert
with check (bucket_id = 'studio-docs');

drop policy if exists "Public update studio-docs" on storage.objects;
create policy "Public update studio-docs"
on storage.objects for update
using (bucket_id = 'studio-docs');

drop policy if exists "Public delete studio-docs" on storage.objects;
create policy "Public delete studio-docs"
on storage.objects for delete
using (bucket_id = 'studio-docs');
