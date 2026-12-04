import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { desc } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { donationsTable } from '$lib/server/schema';
import { requireSuperAdmin } from '$lib/server/admin-auth';
import { donationFilter } from '$lib/server/campaign-admin';
import { csvCell } from '$lib/server/payment-core';

export const GET: RequestHandler = async ({ locals, url }) => {
    requireSuperAdmin(locals);
    const id = url.searchParams.get('campaign_id') || '';
    if (!/^[a-f0-9-]{36}$/i.test(id)) error(400, 'Invalid campaign');
    const rows = await db.select().from(donationsTable).where(donationFilter(id, url.searchParams.get('q') || '')).orderBy(desc(donationsTable.created_at));
    const header = ['Reference', 'Donor', 'Email', 'Amount (kobo)', 'Currency', 'Channel', 'Status', 'Paid at', 'Created at', 'Source', 'Anonymous', 'Hide amount', 'Admin hidden', 'Note'];
    const csv = [header, ...rows.map(d => [d.reference, d.donor_name, d.donor_email, d.amount, d.currency, d.channel, d.status, d.paid_at?.toISOString(), d.created_at.toISOString(), d.source, d.is_anonymous, d.hide_amount, d.is_hidden, d.note])].map(row => row.map(csvCell).join(',')).join('\r\n');
    return new Response(`\uFEFF${csv}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="campaign-donations.csv"', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
};
