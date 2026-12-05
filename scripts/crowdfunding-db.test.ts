// Real database assertions; all fixture writes roll back in one transaction.
import 'dotenv/config';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import postgres from 'postgres';
import { randomUUID } from 'node:crypto';

test('Supabase views enforce privacy, aggregate gifts, assign badges, and deny base table access', { skip: !process.env.DATABASE_URL }, async () => {
    const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, connect_timeout: 15 });
    const rollback = new Error('ROLLBACK_FIXTURES');
    try {
        await assert.rejects(sql.begin(async tx => {
            const [campaign] = await tx`insert into public.campaigns (slug,title,description,goal_amount,status) values (${`test-${randomUUID()}`},'Fixture','Fixture',10000000,'active') returning id`;
            const id = campaign.id;
            async function gift(name: string, email: string | null, amount: number, extra: Record<string, unknown> = {}) {
                const [row] = await tx`insert into public.donations ${tx({ campaign_id: id, reference: `fixture-${randomUUID()}`, donor_name: name, donor_email: email, amount, status: 'success', paid_at: new Date(), ...extra })} returning id`;
                return row.id;
            }
            await gift('Ada', 'Ada@example.test', 600000, { hide_amount: false });
            await gift('Ada', 'ada@example.test', 600000, { source: 'manual', channel: 'manual_opay', hide_amount: false });
            await gift('Bola', 'bola@example.test', 1100000);
            await gift('Secret name', 'secret@example.test', 1000000, { is_anonymous: true, hide_amount: true });
            await gift('Pending donor', 'pending@example.test', 5000000, { status: 'pending', paid_at: null });
            await gift('Failed donor', 'failed@example.test', 5000000, { status: 'failed', paid_at: null });
            const hidden = await gift('Hidden donor', 'hidden@example.test', 9000000, { is_hidden: true });
            let top = await tx`select * from public.campaign_top_supporters where campaign_id = ${id} order by rank`;
            assert.equal(top[0].name, 'Ada');
            assert.ok(top.every(row => row.amount === null));
            const [privateTotal] = await tx`select total from public.campaign_supporter_rollup where campaign_id = ${id} and donor_key = 'ada@example.test'`;
            assert.equal(Number(privateTotal.total), 1200000);
            assert.equal(top[0].medal, 'gold');
            assert.equal(top[0].tier, 'Champion');
            assert.ok(top[0].founding);
            assert.equal(top[2].name, 'Anonymous Supporter');
            assert.equal(top[2].amount, null);
            assert.equal(top.length, 3);
            const [before] = await tx`select * from public.campaign_progress where id = ${id}`;
            assert.equal(Number(before.raised), 12300000);
            assert.equal(before.donor_count, 4);
            const wall = await tx`select * from public.campaign_recent_supporters where campaign_id = ${id}`;
            assert.equal(wall.length, 4);
            assert.ok(wall.every(row => row.just_donated));
            assert.ok(wall.every(row => row.amount === null));
            assert.ok(wall.every(row => !('donor_email' in row) && !('donor_key' in row)));
            assert.ok(!JSON.stringify(wall).includes('Secret name'));
            assert.ok(!JSON.stringify(wall).includes('hidden@example'));
            await tx`update public.donations set is_hidden = true where campaign_id = ${id} and lower(donor_email) = 'ada@example.test'`;
            top = await tx`select * from public.campaign_top_supporters where campaign_id = ${id} order by rank`;
            assert.equal(top[0].name, 'Bola');
            const [after] = await tx`select raised,donor_count from public.campaign_progress where id = ${id}`;
            assert.equal(Number(after.raised), Number(before.raised));
            assert.equal(after.donor_count, before.donor_count);
            assert.ok(!top.some(row => row.name === 'Hidden donor'));
            // Tier edits are reflected immediately, without storing badges.
            await tx`update public.campaigns set champion_threshold = 2000000 where id = ${id}`;
            assert.equal((await tx`select tier from public.campaign_top_supporters where campaign_id = ${id} order by rank`)[0].tier, 'Supporter');
            // Distinct first donors, not first donations, earn founding badges.
            for (let i = 0; i < 12; i++) await gift(`Founder ${i}`, `founder${i}@example.test`, 10000);
            assert.equal((await tx`select count(*)::int as n from public.campaign_supporter_rollup where campaign_id = ${id} and founding_order <= 10`)[0].n, 10);
            for (const role of ['anon', 'authenticated']) {
                for (const table of ['campaigns', 'donations', 'donation_settings', 'payment_rate_limits', 'campaign_supporter_rollup', 'campaign_progress', 'admin_sessions']) {
                    const [permission] = await tx`select has_table_privilege(${role}, ${`public.${table}`}, 'select') as allowed`;
                    assert.equal(permission.allowed, false, `${role} must not read ${table}`);
                }
                const [permission] = await tx`select has_table_privilege(${role}, 'public.campaign_public_info', 'select') as allowed`;
                assert.ok(permission.allowed);
            }
            await tx`set local role anon`;
            const anonWall = await tx`select * from public.campaign_recent_supporters where campaign_id = ${id}`;
            assert.ok(!JSON.stringify(anonWall).includes('@example.test'));
            assert.ok(anonWall.every(row => row.amount === null));
            const [publicCampaign] = await tx`select * from public.campaign_public_info where id = ${id}`;
            for (const field of ['goal_amount', 'raised', 'donor_count', 'donation_count', 'supporter_threshold', 'champion_threshold', 'patron_threshold']) {
                assert.ok(!(field in publicCampaign), `${field} must stay private`);
            }
            await assert.rejects(tx.savepoint(inner => inner`select raised from public.campaign_progress where id = ${id}`), (e: any) => e.code === '42501');
            await tx`reset role`;
            assert.ok(hidden);
            throw rollback;
        }), e => e === rollback);
    } finally { await sql.end({ timeout: 5 }); }
});
