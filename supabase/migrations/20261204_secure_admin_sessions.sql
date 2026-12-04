-- Opaque, expiring sessions replace forgeable cookies containing admin IDs.
create table public.admin_sessions (
    token_hash text primary key,
    admin_id uuid not null references public.admin(admin_id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
);
create index admin_sessions_expiry on public.admin_sessions(expires_at);
alter table public.admin_sessions enable row level security;
revoke all on public.admin_sessions from public, anon, authenticated;
