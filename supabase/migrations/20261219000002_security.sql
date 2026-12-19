-- Təhlükəsizlik axışları: e-posta doğrulama, şifrə sıfırlama, TOTP MFA, audit.
alter table users add column if not exists email_verified boolean not null default true;
alter table users add column if not exists mfa_secret text;
alter table users add column if not exists mfa_enabled boolean not null default false;

create table if not exists email_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('verify', 'reset', 'mfa')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_tokens_user_idx on email_tokens (user_id);

alter table email_tokens enable row level security;

create table if not exists audit_log (
  id bigserial primary key,
  actor_id uuid references users(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_actor_idx on audit_log (actor_id);
create index if not exists audit_log_created_idx on audit_log (created_at desc);

alter table audit_log enable row level security;
