import type { PageServerLoad } from './$types';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { campaignsTable, donationsTable } from '$lib/server/schema';
import { verifyTransaction } from '$lib/server/paystack';
import { paymentMatches } from '$lib/server/payment-core';
import { getCampaignTopSupporters } from '$lib/server/campaign-data';
import type { Recognition } from '$lib/campaign';

export const load: PageServerLoad = async ({ url, cookies, setHeaders }) => {
    setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });
    const reference = url.searchParams.get('reference');
    const base = {
        title: 'Your donation | TalkAfrika',
        description: 'Check your TalkAfrika campaign donation.',
        top: null as Recognition[] | null,
        campaignTitle: 'Equip The Story Tellers'
    };
    if (!reference || !/^TA-[a-f0-9-]{36}$/i.test(reference) || cookies.get('donation_reference') !== reference) {
        return { ...base, result: 'unavailable', recorded: false, slug: null };
    }
    const [donation] = await db.select().from(donationsTable).where(eq(donationsTable.reference, reference)).limit(1);
    if (!donation) return { ...base, result: 'unavailable', recorded: false, slug: null };
    const [campaign] = await db.select({ slug: campaignsTable.slug, title: campaignsTable.title }).from(campaignsTable).where(eq(campaignsTable.id, donation.campaign_id)).limit(1);
    const recorded = donation.status === 'success';
    const campaignData = { ...base, slug: campaign?.slug || null, campaignTitle: campaign?.title || base.campaignTitle };
    try {
        // Read-only verification: only the authenticated webhook settles the row.
        const verified = await verifyTransaction(reference);
        const matches = paymentMatches(donation, verified);
        const failed = ['failed', 'abandoned', 'reversed'].includes(verified.status);
        const top = matches && recorded && campaign
            ? await getCampaignTopSupporters(donation.campaign_id, 3).catch(() => null)
            : null;
        return { ...campaignData, result: matches ? 'success' : failed ? 'failed' : 'pending', recorded, top };
    } catch {
        return { ...campaignData, result: 'unavailable', recorded };
    }
};
