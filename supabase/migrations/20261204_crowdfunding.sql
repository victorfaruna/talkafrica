-- Apply once, in a transaction, as the Supabase database owner.
-- Base tables have no public policies. Only the explicitly projected views
-- below are readable by anon/authenticated. App admins use the server DB role.
create table public.campaigns (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text not null,
    description text not null,
    goal_amount bigint check (goal_amount > 0 and goal_amount <= 1000000000000),
    status text not null default 'paused' check (status in ('active','paused','completed')),
    cover_image text,
    supporter_threshold bigint not null default 0,
    champion_threshold bigint not null default 1000000,
    patron_threshold bigint not null default 5000000,
    created_at timestamptz not null default now(),
    check (status <> 'active' or goal_amount is not null),
    check (supporter_threshold >= 0 and champion_threshold > supporter_threshold and patron_threshold > champion_threshold and patron_threshold <= 1000000000000)
);

create table public.donations (
    id uuid primary key default gen_random_uuid(),
    campaign_id uuid not null references public.campaigns(id),
    reference text not null unique,
    amount bigint not null check (amount >= 10000 and amount <= 1000000000000),
    currency text not null default 'NGN' check (currency = 'NGN'),
    donor_name text,
    donor_email text,
    is_anonymous boolean not null default false,
    hide_amount boolean not null default false,
    is_hidden boolean not null default false,
    status text not null default 'pending' check (status in ('pending','success','failed')),
    channel text check (channel in ('card','bank','ussd','bank_transfer','manual_opay','qr','mobile_money','eft','apple_pay','other')),
    source text not null default 'paystack' check (source in ('paystack','manual')),
    paid_at timestamptz,
    note text,
    recorded_by uuid,
    created_at timestamptz not null default now(),
    check (status <> 'success' or paid_at is not null),
    check (source <> 'paystack' or donor_email is not null),
    check (source <> 'manual' or channel = 'manual_opay'),
    check (channel is distinct from 'manual_opay' or source = 'manual')
);
create index donations_campaign_success on public.donations(campaign_id, paid_at desc) where status = 'success';
create index donations_email on public.donations(campaign_id, lower(btrim(donor_email))) where status = 'success';

create table public.donation_settings (
    id integer primary key default 1 check (id = 1),
    account_number text not null default '',
    account_name text not null default '',
    bank text not null default 'OPay',
    contact_email text not null default '',
    whatsapp text not null default ''
);
create table public.payment_rate_limits (
    key text primary key,
    window_start timestamptz not null,
    attempts integer not null default 1
);

alter table public.campaigns enable row level security;
alter table public.donations enable row level security;
alter table public.donation_settings enable row level security;
alter table public.payment_rate_limits enable row level security;
revoke all on public.campaigns, public.donations, public.donation_settings, public.payment_rate_limits from public, anon, authenticated;

-- Includes all settled gifts, even those removed from public recognition.
create view public.campaign_progress with (security_barrier = true) as
select c.id, c.slug, c.title, c.description, c.goal_amount, c.status, c.cover_image,
       c.supporter_threshold, c.champion_threshold, c.patron_threshold,
       coalesce(sum(d.amount) filter (where d.status = 'success'), 0)::bigint as raised,
       count(distinct coalesce(nullif(lower(btrim(d.donor_email)), ''), d.id::text)) filter (where d.status = 'success')::integer as donor_count,
       count(d.id) filter (where d.status = 'success')::integer as donation_count
from public.campaigns c left join public.donations d on d.campaign_id = c.id
group by c.id;

-- Private intermediate: identity keys/emails never leave the database/server.
-- No email on manual gifts means a distinct donor per record; supply the same
-- email in admin to combine a person's offline and online gifts.
create view public.campaign_supporter_rollup with (security_barrier = true) as
with settled as (
    select d.*, coalesce(nullif(lower(btrim(d.donor_email)), ''), d.id::text) as donor_key
    from public.donations d where d.status = 'success' and not d.is_hidden
), grouped as (
    select campaign_id, donor_key, sum(amount)::bigint as total,
           min(paid_at) as first_paid_at, min(id::text) as tie_break,
           bool_or(is_anonymous) as anonymous, bool_or(hide_amount) as hide_amount,
           (array_agg(coalesce(nullif(btrim(donor_name), ''), 'Supporter') order by paid_at desc, id))[1] as donor_name
    from settled group by campaign_id, donor_key
), ranked as (
    select *, row_number() over (partition by campaign_id order by total desc, first_paid_at, tie_break)::integer as rank,
           row_number() over (partition by campaign_id order by first_paid_at, tie_break)::integer as founding_order
    from grouped
)
select r.*, case when total >= c.patron_threshold then 'Patron'
                 when total >= c.champion_threshold then 'Champion'
                 when total >= c.supporter_threshold then 'Supporter' else null end as tier
from ranked r join public.campaigns c on c.id = r.campaign_id;
revoke all on public.campaign_supporter_rollup from public, anon, authenticated;

create view public.campaign_top_supporters with (security_barrier = true) as
select campaign_id, rank,
       case when anonymous then 'Anonymous Supporter' else donor_name end as name,
       case when hide_amount then null else total end as amount,
       tier, founding_order <= 10 as founding,
       case rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else null end as medal
from public.campaign_supporter_rollup where rank <= 5;

create view public.campaign_recent_supporters with (security_barrier = true) as
select d.id, d.campaign_id,
       case when r.anonymous then 'Anonymous Supporter' else coalesce(nullif(btrim(d.donor_name), ''), 'Supporter') end as name,
       case when d.hide_amount or r.hide_amount then null else d.amount end as amount,
       r.tier, r.founding_order <= 10 as founding,
       case r.rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else null end as medal,
       d.paid_at, d.paid_at >= now() - interval '24 hours' as just_donated
from public.donations d join public.campaign_supporter_rollup r
  on r.campaign_id = d.campaign_id and r.donor_key = coalesce(nullif(lower(btrim(d.donor_email)), ''), d.id::text)
where d.status = 'success' and not d.is_hidden;

create view public.campaign_transfer_settings with (security_barrier = true) as
select account_number, account_name, bank, contact_email, whatsapp from public.donation_settings where id = 1;
grant select on public.campaign_progress, public.campaign_top_supporters, public.campaign_recent_supporters, public.campaign_transfer_settings to anon, authenticated;

insert into public.campaigns (slug, title, description, cover_image)
values ('equip-the-story-tellers', 'Equip The Story Tellers',
        'Help young Nigerian creators access basic content creation equipment to bring their ideas and stories to life.',
        '/images/equip-the-story-tellers.jpeg');
-- Details supplied on the campaign flyer, editable in the admin settings form.
insert into public.donation_settings (account_number, account_name, bank, contact_email, whatsapp)
values ('9070729371', 'Talk Africa NG Enterprise', 'OPay', 'talkafricang@gmail.com', '2349070729371');
