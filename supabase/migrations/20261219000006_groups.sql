-- Çoklu qrup (team) və qrup içi rollar.
alter table teams add column if not exists owner_id uuid references users(id) on delete set null;
alter table teams add column if not exists visibility text not null default 'open' check (visibility in ('open', 'closed'));
alter table teams add column if not exists description text not null default '';

create table if not exists team_members (
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role_in_team text not null default 'member' check (role_in_team in ('owner', 'member')),
  status text not null default 'active' check (status in ('active', 'pending')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

alter table team_members enable row level security;

-- Mövcud team_id bağlarını üyeliyə çevir.
insert into team_members (team_id, user_id, role_in_team, status)
select t.id, u.id, 'member', 'active'
from users u join teams t on t.id = u.team_id
on conflict (team_id, user_id) do nothing;

update teams t set owner_id = (
  select u.id from users u where u.team_id = t.id order by u.created_at limit 1
) where t.owner_id is null;

update team_members m set role_in_team = 'owner'
from teams t where t.id = m.team_id and t.owner_id = m.user_id;
