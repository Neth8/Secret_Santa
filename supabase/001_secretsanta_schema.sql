-- SoftCreation Secret Santa 2026 (Project Santa 26)
-- All tables prefixed with secretsanta_

create extension if not exists "pgcrypto";

-- 1. Event state & settings
create table if not exists secretsanta_events (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'SoftCreation Secret Santa 2026',
  phase text not null default 'DRAW_OPEN',
  -- DRAW_OPEN | DRAW_CLOSED | PREPARING | GIFT_UNLOCKED | REVEAL_READY | REVEALED | CLOSED
  gift_id_unlocked boolean not null default false,
  grand_reveal_unlocked boolean not null default false,
  max_suggestion_chars int not null default 200,
  min_budget numeric(10,2) not null default 3000.00,
  max_budget numeric(10,2) not null default 5000.00,
  live_call_url text default '',
  updated_at timestamptz not null default now()
);

-- 2. Participants (Name-only login)
create table if not exists secretsanta_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references secretsanta_events(id) on delete cascade,
  display_name text not null,
  work_mode text not null default 'OFFICE', -- OFFICE | FACTORY | REMOTE
  is_active boolean not null default true,
  remote_verified boolean not null default false,
  absent_approved boolean not null default false,
  absent_reason text,
  created_at timestamptz not null default now(),
  unique (event_id, display_name)
);

-- 3. Secret Draw Assignments (Derangement: picker_id <> recipient_id)
create table if not exists secretsanta_assignments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references secretsanta_events(id) on delete cascade,
  picker_id uuid not null references secretsanta_participants(id) on delete cascade,
  recipient_id uuid not null references secretsanta_participants(id) on delete cascade,
  box_opened_at timestamptz,
  suggestion_submitted_at timestamptz,
  unique (event_id, picker_id),
  unique (event_id, recipient_id),
  check (picker_id <> recipient_id)
);

-- 4. Gift Suggestions
create table if not exists secretsanta_suggestions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references secretsanta_assignments(id) on delete cascade,
  category text not null default 'Other',
  -- Useful Accessories | Technology | Personal Care | Food Hamper | Other
  suggestion_text text,
  is_skipped boolean not null default false,
  submitted_at timestamptz not null default now()
);

-- 5. Approved Gift Catalog
create table if not exists secretsanta_catalog (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references secretsanta_events(id) on delete cascade,
  sku text not null,
  item_name text not null,
  category text not null default 'Other',
  price numeric(10,2) not null default 0,
  in_stock boolean not null default true
);

-- 6. Gifts & Fulfillment (Random Gift IDs, packing, receipt, remote courier)
create table if not exists secretsanta_gifts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references secretsanta_events(id) on delete cascade,
  recipient_id uuid not null unique references secretsanta_participants(id) on delete cascade,
  random_gift_id text not null,
  approved_catalog_id uuid references secretsanta_catalog(id) on delete set null,
  custom_gift_note text,
  approved_cost numeric(10,2),
  packed_at timestamptz,
  received_at timestamptz,
  courier_tracking text,
  delivered_at timestamptz,
  unique (event_id, random_gift_id)
);

-- 7. Simple Audit Log
create table if not exists secretsanta_audit_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references secretsanta_events(id) on delete cascade,
  actor_label text not null,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

-- 8. Simple App Settings (Admin passcode for casual UI gate)
create table if not exists secretsanta_settings (
  id int primary key default 1,
  admin_passcode text not null default 'santa2026'
);

insert into secretsanta_settings (id, admin_passcode)
values (1, 'santa2026')
on conflict (id) do nothing;

-- Seed default event if none exists
insert into secretsanta_events (title, phase)
select 'SoftCreation Secret Santa 2026', 'DRAW_OPEN'
where not exists (select 1 from secretsanta_events);

-- Disable RLS for lightweight internal entertainment setup
alter table secretsanta_events disable row level security;
alter table secretsanta_participants disable row level security;
alter table secretsanta_assignments disable row level security;
alter table secretsanta_suggestions disable row level security;
alter table secretsanta_catalog disable row level security;
alter table secretsanta_gifts disable row level security;
alter table secretsanta_audit_logs disable row level security;
alter table secretsanta_settings disable row level security;
