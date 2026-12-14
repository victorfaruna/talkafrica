import assert from 'node:assert/strict';
import { before, after, beforeEach, test } from 'node:test';
import { createHmac } from 'node:crypto';
import { createServer, type ViteDevServer } from 'vite';
import { PgDialect } from 'drizzle-orm/pg-core';

let server: ViteDevServer, db: any, original: any, initialize: any, webhook: any, callback: any, actions: any, exportCsv: any, readAdminSession: any;
const secret = 'sk_test_endpoint_fixture';
const campaign = { id: '12345678-1234-4123-8123-123456789012', status: 'active', goal_amount: 10000000, slug: 'fixture' };
let donation: any, writes: any[], rate: number;
const dialect = new PgDialect();
const nativeFetch = globalThis.fetch;
before(async () => {
    process.env.PAYSTACK_SECRET_KEY = secret;
    process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_fixture';
    process.env.SITE_URL = 'https://example.test';
    server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
    ({ db } = await server.ssrLoadModule('/src/lib/server/db.ts'));
    original = { select: db.select, insert: db.insert, update: db.update, execute: db.execute };
    ({ POST: initialize } = await server.ssrLoadModule('/src/routes/api/donate/+server.ts'));
    ({ POST: webhook } = await server.ssrLoadModule('/src/routes/api/paystack/webhook/+server.ts'));
    ({ load: callback } = await server.ssrLoadModule('/src/routes/donate/thank-you/+page.server.ts'));
    ({ actions } = await server.ssrLoadModule('/src/routes/admin/campaigns/+page.server.ts'));
    ({ GET: exportCsv } = await server.ssrLoadModule('/src/routes/admin/campaigns/export/+server.ts'));
    ({ readAdminSession } = await server.ssrLoadModule('/src/lib/server/admin-session.ts'));
});
beforeEach(() => {
    writes = []; rate = 0;
    donation = undefined;
    db.execute = async (query: any) => dialect.sqlToQuery(query).sql.includes('returning attempts') ? [{ attempts: ++rate }] : [];
    db.select = () => ({ from: (table: any) => ({ where: () => ({ limit: async () => table[Symbol.for('drizzle:Name')] === 'campaigns' ? [campaign] : donation ? [donation] : [] }) }) });
    db.insert = () => ({ values: async (value: any) => { donation = { ...value, status: 'pending', source: 'paystack', currency: 'NGN' }; writes.push(value); } });
    db.update = () => ({ set: (value: any) => ({ where: async (condition: any) => {
        const query = dialect.sqlToQuery(condition);
        assert.ok(query.sql.includes('status'));
        if (donation.status !== 'success') { Object.assign(donation, value); writes.push(value); }
    } }) });
    globalThis.fetch = async (url: any, options: any) => {
        if (String(url).includes('/initialize')) {
            const body = JSON.parse(options.body);
            assert.equal(body.amount, donation.amount);
            assert.equal(body.currency, 'NGN');
            assert.equal(body.reference, donation.reference);
            assert.equal(body.callback_url, 'https://example.test/donate/thank-you');
            assert.equal(body.metadata.hide_amount, true);
            return Response.json({ status: true, data: { authorization_url: 'https://checkout.paystack.com/fixture', reference: body.reference } });
        }
        return Response.json({ status: true, data: { reference: donation.reference, amount: donation.amount, currency: 'NGN', status: 'success' } });
    };
});
after(async () => { globalThis.fetch = nativeFetch; if (original) Object.assign(db, original); await server?.close(); });
function event(amount = '1000', origin = 'https://example.test', hideAmount = true) {
    const cookies = new Map<string, string>();
    return { request: new Request('https://example.test/api/donate', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ campaign_id: campaign.id, amount, name: 'Ada', email: 'ada@example.test', is_anonymous: true, hide_amount: hideAmount }) }), url: new URL('https://example.test/api/donate'), getClientAddress: () => '127.0.0.1', cookies: { set: (key: string, value: string) => cookies.set(key, value), get: (key: string) => cookies.get(key) } };
}
test('initialize persists a pending donation before Paystack and never accepts a client success flag', async () => {
    const e = event();
    assert.equal((await initialize(e)).status, 200);
    assert.equal(donation.status, 'pending');
    assert.equal(donation.amount, 100000);
    assert.equal(donation.is_anonymous, true);
    assert.equal(donation.hide_amount, true);
    assert.match(e.cookies.get('donation_reference')!, /^TA-/);
});
test('initialize rejects invalid amounts, cross-origin calls and excess attempts', async () => {
    await assert.rejects(initialize(event('99')), (e: any) => e.status === 400);
    await assert.rejects(initialize(event('1000', 'https://evil.test')), (e: any) => e.status === 403);
    rate = 5;
    const response = await initialize(event());
    assert.equal(response.status, 429);
    assert.equal(writes.length, 0);
});

test('online donations enforce the 500-naira minimum before writing or initializing checkout', async () => {
    for (const amount of ['100', '499', '499.99']) {
        await assert.rejects(initialize(event(amount)), (e: any) => e.status === 400);
    }
    assert.equal(writes.length, 0);
    assert.equal((await initialize(event('500'))).status, 200);
    assert.equal(donation.amount, 50000);
    assert.equal(donation.status, 'pending');
    assert.equal((await initialize(event('500.01'))).status, 200);
    assert.equal(donation.amount, 50001);
});
test('a browser cannot opt into publishing a donation amount', async () => {
    assert.equal((await initialize(event('1000', 'https://example.test', false))).status, 200);
    assert.equal(donation.hide_amount, true);
});
test('webhook rejects bad signatures and tampered money, valid replay changes the row once', async () => {
    await initialize(event());
    const payload = (amount: number) => JSON.stringify({ event: 'charge.success', data: { reference: donation.reference, amount, currency: 'NGN', status: 'success', paid_at: new Date().toISOString(), channel: 'card' } });
    function delivery(raw: string, signature?: string) { return { request: new Request('https://example.test/api/paystack/webhook', { method: 'POST', headers: { 'x-paystack-signature': signature || createHmac('sha512', secret).update(raw).digest('hex') }, body: raw }) }; }
    await assert.rejects(webhook(delivery(payload(100000), '0'.repeat(128))), (e: any) => e.status === 401);
    await assert.rejects(webhook(delivery(payload(900000))), (e: any) => e.status === 400);
    assert.equal(donation.status, 'pending');
    assert.equal((await webhook(delivery(payload(100000)))).status, 200);
    assert.equal((await webhook(delivery(payload(100000)))).status, 200);
    assert.equal(donation.status, 'success');
    assert.equal(writes.length, 2); // Initial insert and one settlement.
});
test('callback uses Paystack verify and leaves a pending row for the webhook', async () => {
    const e = event(); await initialize(e);
    const data = await callback({ ...e, url: new URL(`https://example.test/donate/thank-you?reference=${donation.reference}&status=success&amount=1`), setHeaders() {} });
    assert.equal(data.result, 'success');
    assert.equal(data.recorded, false);
    assert.equal(data.top, null);
    assert.equal(donation.status, 'pending');
    assert.equal(writes.length, 1);
    const unavailable = await callback({ ...e, cookies: { get: () => undefined }, url: new URL(`https://example.test/donate/thank-you?reference=${donation.reference}`), setHeaders() {} });
    assert.equal(unavailable.result, 'unavailable');
});
test('recorded payments get a campaign-scoped, amount-free ranking preview', async () => {
    const e = event();
    await initialize(e);
    donation.status = 'success';
    db.execute = async (statement: any) => {
        const query = dialect.sqlToQuery(statement);
        assert.match(query.sql, /select rank, name, tier, founding, medal from public\.campaign_top_supporters/);
        assert.deepEqual(query.params, [campaign.id, 3]);
        return [{ rank: 1, name: 'Anonymous Supporter', tier: 'Supporter', founding: true, medal: 'gold' }];
    };
    const data = await callback({ ...e, url: new URL(`https://example.test/donate/thank-you?reference=${donation.reference}`), setHeaders() {} });
    assert.equal(data.result, 'success');
    assert.equal(data.recorded, true);
    assert.deepEqual(data.top, [{ rank: 1, name: 'Anonymous Supporter', tier: 'Supporter', founding: true, medal: 'gold', amount: null }]);
    assert.ok(!JSON.stringify(data).includes(donation.donor_email));

    db.execute = async () => { throw new Error('Ranking unavailable'); };
    const withoutRanking = await callback({ ...e, url: new URL(`https://example.test/donate/thank-you?reference=${donation.reference}`), setHeaders() {} });
    assert.equal(withoutRanking.result, 'success');
    assert.equal(withoutRanking.top, null);
});
test('all financial actions and CSV exports reject ordinary admins and unauthenticated callers', async () => {
    for (const locals of [{}, { session: { role: 'admin' } }]) {
        for (const action of Object.values(actions) as any[]) await assert.rejects(action({ locals }), (e: any) => e.status === (locals.session ? 403 : 401));
        await assert.rejects(exportCsv({ locals, url: new URL('https://example.test') }), (e: any) => e.status === (locals.session ? 403 : 401));
    }
});
test('an admin UUID or arbitrary cookie cannot impersonate an authenticated admin', async () => {
    db.select = () => { throw Error('Legacy IDs must be rejected before querying the database'); };
    assert.equal(await readAdminSession(campaign.id), undefined);
    assert.equal(await readAdminSession('forged-cookie'), undefined);
});
