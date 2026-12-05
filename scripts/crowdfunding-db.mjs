import 'dotenv/config';
import postgres from 'postgres';
import { readFile } from 'node:fs/promises';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1, connect_timeout: 15 });
try {
    if (process.argv.includes('--apply')) {
        await sql.begin(async tx => {
            await tx`select pg_advisory_xact_lock(84201926)`;
            await tx`create table if not exists public.talkafrica_migrations (name text primary key, applied_at timestamptz not null default now())`;
            await tx`revoke all on public.talkafrica_migrations from anon, authenticated`;
            const applied = await tx`select name from public.talkafrica_migrations where name = '20261204_crowdfunding'`;
            if (!applied.length) {
                const existing = await tx`select to_regclass('public.campaigns') as campaigns, to_regclass('public.donations') as donations`;
                if (existing[0].campaigns || existing[0].donations) throw new Error('Existing campaign tables need a reviewed migration; no changes applied.');
                await tx.unsafe(await readFile(new URL('../supabase/migrations/20261204_crowdfunding.sql', import.meta.url), 'utf8'));
                await tx`insert into public.talkafrica_migrations (name) values ('20261204_crowdfunding')`;
            }
            const sessions = await tx`select name from public.talkafrica_migrations where name = '20261204_secure_admin_sessions'`;
            if (!sessions.length) {
                await tx.unsafe(await readFile(new URL('../supabase/migrations/20261204_secure_admin_sessions.sql', import.meta.url), 'utf8'));
                await tx`insert into public.talkafrica_migrations (name) values ('20261204_secure_admin_sessions')`;
            }
            const privacy = await tx`select name from public.talkafrica_migrations where name = '20261205_private_campaign_amounts'`;
            if (!privacy.length) {
                await tx.unsafe(await readFile(new URL('../supabase/migrations/20261205_private_campaign_amounts.sql', import.meta.url), 'utf8'));
                await tx`insert into public.talkafrica_migrations (name) values ('20261205_private_campaign_amounts')`;
            }
        });
        console.log('Crowdfunding migration applied (or already current).');
    }
    console.log(JSON.stringify(await sql`select current_user, to_regclass('public.campaigns') as campaigns, to_regclass('public.donations') as donations, to_regclass('public.donation_settings') as settings`));
} catch (e) {
    console.error('Crowdfunding database operation failed:', e.code || e.message);
    process.exitCode = 1;
} finally {
    await sql.end({ timeout: 5 });
}
