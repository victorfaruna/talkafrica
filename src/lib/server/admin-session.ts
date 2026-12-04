import { createHash, randomBytes } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { db } from './db';
import { adminTable, adminSessionsTable } from './schema';

export const sessionHash = (token: string) => createHash('sha256').update(token).digest('hex');
export async function createAdminSession(adminId: string) {
    const token = randomBytes(32).toString('hex');
    await db.execute(sql`delete from public.admin_sessions where expires_at < now()`);
    await db.insert(adminSessionsTable).values({ token_hash: sessionHash(token), admin_id: adminId, expires_at: new Date(Date.now() + 7 * 86400000) });
    return token;
}
export async function readAdminSession(token: string): Promise<App.Locals['session'] | undefined> {
    // In particular, never accept legacy UUID cookies as authentication.
    if (!/^[a-f0-9]{64}$/.test(token)) return undefined;
    const rows = await db.select({
        id: adminTable.id, admin_id: adminTable.admin_id, email: adminTable.email,
        username: adminTable.username, name: adminTable.name, role: adminTable.role
    }).from(adminSessionsTable).innerJoin(adminTable, eq(adminSessionsTable.admin_id, adminTable.admin_id))
        .where(sql`${adminSessionsTable.token_hash} = ${sessionHash(token)} and ${adminSessionsTable.expires_at} > now()`).limit(1);
    const admin = rows[0];
    return admin ? { ...admin, role: admin.role === 'super_admin' ? 'super_admin' : 'admin' } : undefined;
}
export async function revokeAdminSession(token?: string) {
    if (token && /^[a-f0-9]{64}$/.test(token)) await db.delete(adminSessionsTable).where(eq(adminSessionsTable.token_hash, sessionHash(token)));
}
