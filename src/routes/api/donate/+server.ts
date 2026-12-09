import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { randomUUID } from 'node:crypto';
import { and, eq, ne } from 'drizzle-orm';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { campaignsTable, donationsTable } from '$lib/server/schema';
import { toKobo } from '$lib/server/payment-core';
import { paystackRequest, paystackSecret } from '$lib/server/paystack';
import { allowInitialization } from '$lib/server/donation-rate-limit';
import { MIN_ONLINE_DONATION_KOBO } from '$lib/campaign';

export const POST: RequestHandler = async ({ request, url, getClientAddress, cookies }) => {
    if (request.headers.get('origin') !== url.origin) error(403, 'Invalid request origin');
    paystackSecret();
    if (!(await allowInitialization(getClientAddress()))) return json({ message: 'Too many attempts. Please wait one minute and try again.' }, { status: 429, headers: { 'Retry-After': '60' } });
    if (Number(request.headers.get('content-length')) > 8192) error(413, 'Request too large');
    const raw = await request.text();
    if (raw.length > 8192) error(413, 'Request too large');
    let input;
    try { input = JSON.parse(raw); } catch { error(400, 'Invalid donation details'); }
    if (!input || typeof input !== 'object' || typeof input.campaign_id !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.campaign_id)) error(400, 'Invalid campaign');
    let amount: number;
    try { amount = toKobo(input.amount, MIN_ONLINE_DONATION_KOBO); } catch (e) { error(400, (e as Error).message); }
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error(400, 'Enter a valid email address');
    if (name.length > 100 || typeof input.is_anonymous !== 'boolean' || typeof input.hide_amount !== 'boolean') error(400, 'Invalid donor details');
    const [campaign] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, input.campaign_id)).limit(1);
    if (!campaign || campaign.status !== 'active' || !campaign.goal_amount) error(409, 'This campaign is not currently accepting online donations.');
    const reference = `TA-${randomUUID()}`;
    await db.insert(donationsTable).values({
        campaign_id: campaign.id, reference, amount, donor_email: email, donor_name: name || null,
        is_anonymous: input.is_anonymous, hide_amount: true
    });
    try {
        const origin = env.SITE_URL ? new URL(env.SITE_URL).origin : url.origin;
        const payment = await paystackRequest<{ authorization_url: string; reference: string }>('/transaction/initialize', {
            amount, email, reference, currency: 'NGN',
            callback_url: `${origin}/donate/thank-you`,
            metadata: { campaign_id: campaign.id, donor_name: name, is_anonymous: input.is_anonymous, hide_amount: true }
        });
        const checkout = new URL(payment.authorization_url);
        if (payment.reference !== reference || checkout.protocol !== 'https:' || checkout.hostname !== 'checkout.paystack.com') error(502, 'Invalid payment service response');
        cookies.set('donation_reference', reference, { path: '/donate', httpOnly: true, secure: url.protocol === 'https:', sameSite: 'lax', maxAge: 86400 });
        return json({ authorization_url: checkout.href }, { headers: { 'cache-control': 'no-store' } });
    } catch (e) {
        // Never overwrite a webhook that raced initialization's response.
        await db.update(donationsTable).set({ status: 'failed' }).where(and(eq(donationsTable.reference, reference), ne(donationsTable.status, 'success')));
        throw e;
    }
};
