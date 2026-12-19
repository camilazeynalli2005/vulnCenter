-- Zəiflik iş axışı: aktiv/CVE/CVSS, təyinat, son tarix, şərh, sübut, yenidən yoxlama.
alter table reports add column if not exists asset text;
alter table reports add column if not exists cve text;
alter table reports add column if not exists cvss numeric(3, 1);
alter table reports add column if not exists assignee_id uuid references users(id) on delete set null;
alter table reports add column if not exists due_date date;
alter table reports add column if not exists evidence text;
alter table reports add column if not exists retest_status text not null default 'Yoxlanılmayıb';

create table if not exists comments (
  id bigserial primary key,
  report_id text not null references reports(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table comments enable row level security;

create table if not exists status_history (
  id bigserial primary key,
  report_id text not null references reports(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  from_status text,
  to_status text not null,
  created_at timestamptz not null default now()
);

alter table status_history enable row level security;

create table if not exists saved_views (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table saved_views enable row level security;
