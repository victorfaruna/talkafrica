import { createHash } from 'node:crypto';
import { db } from './db';
import { sql } from 'drizzle-orm';

// Atomic shared counter survives concurrent requests and Vercel cold starts.
// Fail closed if the database is unavailable. Raw IP addresses are not stored.
export async function allowInitialization(ip: string) {
    const key = createHash('sha256').update(`donation:${ip}`).digest('hex');
    await db.execute(sql`delete from public.payment_rate_limits where window_start < now() - interval '1 day'`);
    const rows = await db.execute(sql`
        insert into public.payment_rate_limits (key, window_start, attempts)
        values (${key}, now(), 1)
        on conflict (key) do update set
          attempts = case when payment_rate_limits.window_start < now() - interval '1 minute' then 1 else payment_rate_limits.attempts + 1 end,
          window_start = case when payment_rate_limits.window_start < now() - interval '1 minute' then now() else payment_rate_limits.window_start end
        returning attempts`);
    return Number(rows[0].attempts) <= 5;
}
