import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { campaignsTable, donationsTable, donationSettingsTable } from '$lib/server/schema';
import { requireSuperAdmin } from '$lib/server/admin-auth';
import { getPublicCampaign } from '$lib/server/campaign-data';
import { adminDonations } from '$lib/server/campaign-admin';
import { toKobo } from '$lib/server/payment-core';
import { CAMPAIGN_SLUG } from '$lib/campaign';

const uuid = (s: string) => /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const text = (f: FormData, key: string) => String(f.get(key) || '').trim();
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
    requireSuperAdmin(locals);
    setHeaders({ 'cache-control': 'private, no-store' });
    const campaigns = await db.select().from(campaignsTable).orderBy(campaignsTable.created_at);
    const selected = campaigns.find(c => c.slug === url.searchParams.get('campaign')) || campaigns.find(c => c.slug === CAMPAIGN_SLUG) || campaigns[0];
    const search = (url.searchParams.get('q') || '').slice(0, 100);
    const page = Math.min(100000, Math.max(1, Number.parseInt(url.searchParams.get('page') || '1') || 1));
    const [publicData, listing, settings] = await Promise.all([
        selected ? getPublicCampaign(selected.slug) : null,
        selected ? adminDonations(selected.id, search, page, url.searchParams.get('tab') === 'supporters') : { donations: [], total: 0 },
        db.select().from(donationSettingsTable).limit(1)
    ]);
    return { campaigns, selected, publicData, ...listing, settings: settings[0], search, page,
        offlineReference: randomUUID(), today: new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date()),
        tab: url.searchParams.get('tab') || 'donations', title: 'Campaigns | TalkAfrika Admin' };
};

export const actions: Actions = {
    campaign: async ({ request, locals }) => {
        requireSuperAdmin(locals);
        const f = await request.formData();
        const id = text(f, 'id'), slug = text(f, 'slug'), title = text(f, 'title'), description = text(f, 'description'), status = text(f, 'status'), cover_image = text(f, 'cover_image');
        if ((id && !uuid(id)) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100 || !title || title.length > 150 || !description || description.length > 4000 || !['active', 'paused', 'completed'].includes(status)) return fail(400, { error: 'Check the campaign title, slug, description and status.' });
        if (cover_image && !cover_image.startsWith('/') && !/^https:\/\//.test(cover_image)) return fail(400, { error: 'Use a site image path or an HTTPS image URL.' });
        try {
            const goal_amount = text(f, 'goal') ? toKobo(text(f, 'goal'), 1) : null;
            if (status === 'active' && !goal_amount) return fail(400, { error: 'Set a goal before activating the campaign.' });
            const supporter_threshold = toKobo(text(f, 'supporter'), 0), champion_threshold = toKobo(text(f, 'champion'), 1), patron_threshold = toKobo(text(f, 'patron'), 1);
            if (champion_threshold <= supporter_threshold || patron_threshold <= champion_threshold) return fail(400, { error: 'Each badge threshold must be higher than the previous tier.' });
            const values = { slug, title, description, status, cover_image: cover_image || null, goal_amount, supporter_threshold, champion_threshold, patron_threshold };
            if (id) await db.update(campaignsTable).set(values).where(eq(campaignsTable.id, id));
            else await db.insert(campaignsTable).values(values);
            return { success: 'Campaign saved.' };
        } catch (e) { return fail(400, { error: e instanceof Error && !('code' in e) && !e.message.includes('query') ? e.message : 'Could not save the campaign. Check the amounts and use a unique slug.' }); }
    },
    offline: async ({ request, locals }) => {
        const admin = requireSuperAdmin(locals);
        const f = await request.formData();
        const campaign_id = text(f, 'campaign_id'), token = text(f, 'token'), name = text(f, 'donor_name'), email = text(f, 'donor_email').toLowerCase(), note = text(f, 'note'), day = text(f, 'date');
        if (!uuid(campaign_id) || !uuid(token) || name.length > 100 || note.length > 2000 || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail(400, { error: 'Check the offline donation details.' });
        const paid_at = new Date(`${day}T12:00:00+01:00`);
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date());
        if (!Number.isFinite(paid_at.getTime()) || paid_at.toISOString().slice(0, 10) !== day || day > today) return fail(400, { error: 'Enter a valid donation date, no later than today.' });
        let amount;
        try { amount = toKobo(text(f, 'amount')); } catch (e) { return fail(400, { error: (e as Error).message }); }
        await db.insert(donationsTable).values({
            campaign_id, reference: `MAN-${token}`, amount, donor_name: name || null, donor_email: email || null,
            is_anonymous: f.get('public_name') !== 'on', hide_amount: f.get('public_amount') !== 'on',
            source: 'manual', channel: 'manual_opay', status: 'success', paid_at, note: note || null, recorded_by: admin.admin_id
        }).onConflictDoNothing({ target: donationsTable.reference });
        return { success: 'Offline donation recorded. Campaign totals and badges have been updated.' };
    },
    visibility: async ({ request, locals }) => {
        requireSuperAdmin(locals);
        const f = await request.formData();
        const id = text(f, 'id');
        if (!uuid(id)) return fail(400, { error: 'Invalid donation.' });
        await db.update(donationsTable).set({ is_hidden: text(f, 'hidden') === 'true' }).where(eq(donationsTable.id, id));
        return { success: 'Supporter visibility updated.' };
    },
    settings: async ({ request, locals }) => {
        requireSuperAdmin(locals);
        const f = await request.formData();
        const account_number = text(f, 'account_number'), account_name = text(f, 'account_name'), bank = text(f, 'bank'), contact_email = text(f, 'contact_email'), whatsapp = text(f, 'whatsapp');
        if ((account_number && !/^\d{10}$/.test(account_number)) || account_name.length > 120 || !bank || bank.length > 50 || (contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact_email)) || (whatsapp && !/^\d{10,15}$/.test(whatsapp))) return fail(400, { error: 'Check the account details, contact email and WhatsApp number (country code, digits only).' });
        const values = { account_number, account_name, bank, contact_email, whatsapp };
        await db.insert(donationSettingsTable).values({ id: 1, ...values }).onConflictDoUpdate({ target: donationSettingsTable.id, set: values });
        return { success: 'Direct-transfer settings saved.' };
    }
};
