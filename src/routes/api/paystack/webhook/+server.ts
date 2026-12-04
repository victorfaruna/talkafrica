import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { donationsTable } from '$lib/server/schema';
import { settleCharge, validSignature, type Charge } from '$lib/server/payment-core';
import { paystackSecret } from '$lib/server/paystack';

export const POST: RequestHandler = async ({ request }) => {
    const secret = paystackSecret();
    if (Number(request.headers.get('content-length')) > 262144) error(413, 'Payload too large');
    const raw = await request.text();
    if (raw.length > 262144) error(413, 'Payload too large');
    if (!validSignature(raw, request.headers.get('x-paystack-signature'), secret)) error(401, 'Invalid signature');
    let event: { event: string; data: Charge };
    try { event = JSON.parse(raw); } catch { error(400, 'Invalid payload'); }
    if (event.event !== 'charge.success') return json({ received: true });
    const outcome = await settleCharge(event.data, {
        find: async reference => (await db.select().from(donationsTable).where(eq(donationsTable.reference, reference)).limit(1))[0],
        succeed: async (reference, paid_at, channel) => {
            // Single conditional UPDATE makes concurrent webhook deliveries safe.
            await db.update(donationsTable).set({ status: 'success', paid_at, channel })
                .where(and(eq(donationsTable.reference, reference), eq(donationsTable.source, 'paystack'), ne(donationsTable.status, 'success')));
        }
    });
    if (outcome === 'mismatch' || outcome === 'invalid') error(400, 'Payment details do not match the initialized donation');
    // Unknown references may belong to other integrations on the Paystack account.
    return json({ received: true });
};
