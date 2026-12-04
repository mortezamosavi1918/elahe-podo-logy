-- ============================================================================
-- اسکیمای دیتابیس کلینیک تخصصی پودولوژی الهه سعادت‌مندی (Supabase / PostgreSQL)
-- در Supabase -> SQL Editor این کد را یک‌بار کامل اجرا کنید.
-- ============================================================================

create table if not exists public.clinic_settings (
  id text primary key default 'main',
  clinic_name text not null,
  specialist_name text not null,
  specialist_title text not null,
  whatsapp_number text not null default '989124120929',
  phone_number text not null default '09124120929',
  instagram_url text not null default '',
  instagram_dm_url text not null default '',
  about_text text not null default '',
  booking_slots jsonb not null default '["10:00","11:00","12:00","14:00","15:00","16:00","17:00","18:00"]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.branches (
  id text primary key,
  name text not null,
  area_label text not null,
  exact_address text not null default '',
  working_hours text not null default '',
  phone_number text not null default '',
  google_maps_url text not null default '',
  directions_url text not null default '',
  is_active boolean not null default true
);

create table if not exists public.services (
  id text primary key,
  title text not null,
  category text not null,
  description text not null,
  duration_minutes integer not null default 45,
  price_text text not null default 'تعیین پس از مشاوره تخصصی',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.gallery_items (
  id text primary key,
  title text not null,
  category text not null,
  description text not null default '',
  before_image_url text not null default '',
  after_image_url text not null default '',
  single_image_url text not null default '',
  consent_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id text primary key,
  tracking_code text not null unique,
  patient_name text not null,
  patient_phone text not null,
  branch_id text not null references public.branches(id),
  branch_name text not null,
  service_id text not null,
  service_name text not null,
  appointment_date text not null,
  appointment_time text not null,
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_appointments_unique_slot
  on public.appointments (branch_id, appointment_date, appointment_time)
  where status <> 'cancelled';

create table if not exists public.admin_credentials (
  id text primary key default 'primary',
  email text not null,
  password_hash text not null,
  salt text not null,
  created_at timestamptz not null default now()
);

-- فعال‌سازی RLS برای حفاظت کامل از اطلاعات مشتریان
alter table public.clinic_settings enable row level security;
alter table public.branches enable row level security;
alter table public.services enable row level security;
alter table public.gallery_items enable row level security;
alter table public.appointments enable row level security;
alter table public.admin_credentials enable row level security;

-- دسترسی خواندن عمومی فقط برای اطلاعات عمومی کلینیک (نه اطلاعات بیماران و مدیر)
create policy "Public read settings" on public.clinic_settings for select using (true);
create policy "Public read branches" on public.branches for select using (true);
create policy "Public read services" on public.services for select using (true);
create policy "Public read gallery" on public.gallery_items for select using (true);

-- اطلاعات نوبت‌ها و حساب مدیر فقط از طریق سرور (Service Role Key) قابل دسترسی است
-- و در مرورگر هیچ کاربری امکان مشاهده نوبت‌های دیگران را ندارد.
