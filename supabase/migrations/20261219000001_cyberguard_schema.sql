-- CyberGuard Hub veri modeli.
-- Bağlı Supabase projesi boş olduğu için tablolar standart "public" schema'sında oluşturulur.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  active boolean not null default true,
  initials text not null default 'CG',
  refresh_hash text,
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id text primary key,
  title text not null,
  category text not null,
  severity text not null check (severity in ('Kritik', 'Yüksək', 'Orta', 'Aşağı')),
  status text not null check (status in ('Açıq', 'Araşdırılır', 'Həll edildi')),
  owner text not null,
  initials text not null,
  updated text not null default 'İndi',
  description text not null,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists reports_user_id_idx on reports (user_id);

create table if not exists priorities (
  report_id text primary key references reports(id) on delete cascade
);

create table if not exists checks (
  user_id uuid not null references users(id) on delete cascade,
  key text not null,
  checked boolean not null default false,
  primary key (user_id, key)
);

-- PostgREST üzerinden kimse doğrudan okuyamaz; uygulama kendi yetkisini sunucuda kontrol eder.
alter table users enable row level security;
alter table reports enable row level security;
alter table priorities enable row level security;
alter table checks enable row level security;

-- Canlı güncelleme için tabloları realtime yayına ekle (zaten varsa hata verme).
do $$
begin
  alter publication supabase_realtime add table reports;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table checks;
exception when duplicate_object then null;
end $$;
