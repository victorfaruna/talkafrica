import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './db';
import { donationsTable as d } from './schema';

export async function adminCampaignStats(campaignId: string) {
    const [row] = await db.execute(sql`select raised, donor_count, donation_count from public.campaign_progress where id = ${campaignId}`);
    return row ? { raised: Number(row.raised), donor_count: Number(row.donor_count), donation_count: Number(row.donation_count) } : null;
}

export function donationFilter(campaignId: string, query: string) {
    const search = `%${query.slice(0, 100).replace(/[\\%_]/g, '\\$&')}%`;
    return and(eq(d.campaign_id, campaignId), query ? or(ilike(d.donor_name, search), ilike(d.donor_email, search), ilike(d.reference, search), ilike(d.note, search)) : undefined);
}
export async function adminDonations(campaignId: string, query: string, page: number, supportersOnly = false) {
    const where = and(donationFilter(campaignId, query), supportersOnly ? eq(d.status, 'success') : undefined);
    const [donations, count] = await Promise.all([
        db.select().from(d).where(where).orderBy(desc(d.created_at), desc(d.id)).limit(30).offset((page - 1) * 30),
        db.select({ count: sql<number>`count(*)::int` }).from(d).where(where)
    ]);
    // Private join for the admin's current badges, independent of pagination.
    const badges = await db.execute(sql`
        select d.id, r.tier, (r.founding_order <= 10) as founding,
          case r.rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else null end as medal,
          d.paid_at >= now() - interval '24 hours' as just_donated
        from public.donations d join public.campaign_supporter_rollup r on r.campaign_id = d.campaign_id
          and r.donor_key = coalesce(nullif(lower(btrim(d.donor_email)), ''), d.id::text)
        where d.campaign_id = ${campaignId} and d.status = 'success' and not d.is_hidden
          and d.id in (${donations.length ? sql.join(donations.map(row => sql`${row.id}::uuid`), sql`,`) : sql`null::uuid`})`);
    const byId = new Map(badges.map(row => [row.id, row]));
    return { donations: donations.map(row => ({ ...row, badge: byId.get(row.id) || null })), total: count[0].count };
}
