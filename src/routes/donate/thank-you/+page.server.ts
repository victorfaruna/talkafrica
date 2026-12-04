import type { PageServerLoad } from './$types';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { campaignsTable, donationsTable } from '$lib/server/schema';
import { verifyTransaction } from '$lib/server/paystack';
import { paymentMatches } from '$lib/server/payment-core';

export const load: PageServerLoad = async ({ url, cookies, setHeaders }) => {
    setHeaders({ 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' });
    const reference = url.searchParams.get('reference');
    const base = { title: 'Your donation | TalkAfrika', description: 'Check your donation to Equip The Story Tellers.' };
    if (!reference || !/^TA-[a-f0-9-]{36}$/i.test(reference) || cookies.get('donation_reference') !== reference) {
        return { ...base, result: 'unavailable', recorded: false, slug: null };
    }
    const [donation] = await db.select().from(donationsTable).where(eq(donationsTable.reference, reference)).limit(1);
    if (!donation) return { ...base, result: 'unavailable', recorded: false, slug: null };
    const [campaign] = await db.select({ slug: campaignsTable.slug }).from(campaignsTable).where(eq(campaignsTable.id, donation.campaign_id)).limit(1);
    try {
        // Read-only verification: only the authenticated webhook settles the row.
        const verified = await verifyTransaction(reference);
        const matches = paymentMatches(donation, verified);
        const failed = ['failed', 'abandoned', 'reversed'].includes(verified.status);
        return { ...base, result: matches ? 'success' : failed ? 'failed' : 'pending', recorded: donation.status === 'success', slug: campaign?.slug || null };
    } catch {
        return { ...base, result: 'unavailable', recorded: donation.status === 'success', slug: campaign?.slug || null };
    }
};
