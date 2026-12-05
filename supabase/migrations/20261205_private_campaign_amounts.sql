-- Financial amounts and targets are private, including legacy gifts whose
-- donor previously opted to display an amount. Keep admin reporting intact.
revoke all on public.campaign_progress from public, anon, authenticated;

create or replace view public.campaign_public_info with (security_barrier = true) as
select id, slug, title, description, status, cover_image from public.campaigns;
grant select on public.campaign_public_info to anon, authenticated;

create or replace view public.campaign_top_supporters with (security_barrier = true) as
select campaign_id, rank,
       case when anonymous then 'Anonymous Supporter' else donor_name end as name,
       null::bigint as amount,
       tier, founding_order <= 10 as founding,
       case rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else null end as medal
from public.campaign_supporter_rollup where rank <= 5;

create or replace view public.campaign_recent_supporters with (security_barrier = true) as
select d.id, d.campaign_id,
       case when r.anonymous then 'Anonymous Supporter' else coalesce(nullif(btrim(d.donor_name), ''), 'Supporter') end as name,
       null::bigint as amount,
       r.tier, r.founding_order <= 10 as founding,
       case r.rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else null end as medal,
       d.paid_at, d.paid_at >= now() - interval '24 hours' as just_donated
from public.donations d join public.campaign_supporter_rollup r
  on r.campaign_id = d.campaign_id and r.donor_key = coalesce(nullif(lower(btrim(d.donor_email)), ''), d.id::text)
where d.status = 'success' and not d.is_hidden;

alter table public.donations alter column hide_amount set default true;
notify pgrst, 'reload schema';
