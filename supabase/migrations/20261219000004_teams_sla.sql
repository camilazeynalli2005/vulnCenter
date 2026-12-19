-- Komanda və SLA: ekip, sorumlu ve hedef tarih takibi.
create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table teams enable row level security;

alter table users add column if not exists team_id uuid references teams(id) on delete set null;
alter table reports add column if not exists team_id uuid references teams(id) on delete set null;
alter table reports add column if not exists sla_status text not null default 'Təyin edilməyib';
