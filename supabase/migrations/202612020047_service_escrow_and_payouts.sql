-- Service Provider Pricing, Payout Accounts, and Escrow Settlement Ledger
-- Integrates with svc_helpers / svc_requests (202610090040_service_core.sql)
-- and referral fee policy (10.00% base down to 0.01%).

create table if not exists public.svc_helper_services (
  id uuid primary key default gen_random_uuid(),
  helper_id uuid not null references public.svc_helpers(id) on delete cascade,
  service_slug text not null check (service_slug ~ '^[a-z0-9-]{1,64}$'),
  currency text not null default 'KRW' check (currency ~ '^[A-Z]{3}$'),
  base_amount bigint not null check (base_amount > 0),
  unit_label text not null default 'per_visit' check (char_length(unit_label) between 1 and 40),
  description text not null default '' check (char_length(description) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (helper_id, service_slug)
);

create index if not exists svc_helper_services_lookup_idx
  on public.svc_helper_services (service_slug, is_active, base_amount);

create table if not exists public.svc_helper_payout_accounts (
  id uuid primary key default gen_random_uuid(),
  helper_id uuid not null unique references public.svc_helpers(id) on delete cascade,
  country text not null default 'KR' check (country ~ '^[A-Z]{2}$'),
  currency text not null default 'KRW' check (currency ~ '^[A-Z]{3}$'),
  bank_code text not null check (char_length(bank_code) between 1 and 32),
  bank_name text not null check (char_length(bank_name) between 1 and 64),
  account_number_masked text not null check (char_length(account_number_masked) between 4 and 40),
  account_number_encrypted text not null,
  account_holder text not null check (char_length(account_holder) between 1 and 80),
  verified boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.svc_escrow_orders (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.svc_requests(id) on delete cascade,
  customer_id uuid not null references public.svc_customers(id),
  helper_id uuid references public.svc_helpers(id),
  service_slug text not null check (service_slug ~ '^[a-z0-9-]{1,64}$'),
  currency text not null default 'KRW' check (currency ~ '^[A-Z]{3}$'),
  gross_amount bigint not null check (gross_amount > 0),
  platform_fee_rate numeric(6, 5) not null check (platform_fee_rate >= 0 and platform_fee_rate <= 0.5),
  platform_fee_amount bigint not null check (platform_fee_amount >= 0),
  helper_payout_amount bigint not null check (helper_payout_amount >= 0),
  payment_method text not null check (payment_method in ('CARD', 'TRANSFER')),
  escrow_status text not null default 'UNPAID' check (
    escrow_status in (
      'UNPAID',
      'AWAITING_DEPOSIT',
      'ESCROW_HELD',
      'COMPLETED_PENDING_RELEASE',
      'RELEASED',
      'DISPUTED',
      'REFUNDED'
    )
  ),
  pg_provider text,
  pg_order_id text unique,
  pg_payment_key text,
  virtual_account_bank text,
  virtual_account_number text,
  virtual_account_holder text,
  virtual_account_expires_at timestamptz,
  deposit_notified_at timestamptz,
  escrow_held_at timestamptz,
  release_scheduled_at timestamptz,
  released_at timestamptz,
  payout_tx_id text,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint svc_escrow_amounts_balance check (platform_fee_amount + helper_payout_amount = gross_amount)
);

create index if not exists svc_escrow_orders_status_idx
  on public.svc_escrow_orders (escrow_status, release_scheduled_at);

create table if not exists public.svc_escrow_events (
  id bigint generated always as identity primary key,
  escrow_order_id uuid not null references public.svc_escrow_orders(id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 64),
  provider_event_id text unique,
  from_status text,
  to_status text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists svc_escrow_events_order_idx
  on public.svc_escrow_events (escrow_order_id, created_at desc);

alter table public.svc_helper_services enable row level security;
alter table public.svc_helper_services force row level security;
alter table public.svc_helper_payout_accounts enable row level security;
alter table public.svc_helper_payout_accounts force row level security;
alter table public.svc_escrow_orders enable row level security;
alter table public.svc_escrow_orders force row level security;
alter table public.svc_escrow_events enable row level security;
alter table public.svc_escrow_events force row level security;
