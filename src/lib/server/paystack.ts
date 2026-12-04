import { env } from '$env/dynamic/private';
import { error } from '@sveltejs/kit';
import type { Charge } from './payment-core';

export function paystackConfigured() {
    const secret = env.PAYSTACK_SECRET_KEY || '';
    const pub = env.PAYSTACK_PUBLIC_KEY || '';
    return (secret.startsWith('sk_test_') && pub.startsWith('pk_test_')) ||
        (env.PAYSTACK_ALLOW_LIVE === 'true' && secret.startsWith('sk_live_') && pub.startsWith('pk_live_'));
}
export function paystackSecret() {
    if (!paystackConfigured()) error(503, 'Online donations are temporarily unavailable. Please try again later.');
    return env.PAYSTACK_SECRET_KEY!;
}
export async function paystackRequest<T>(path: string, body?: Record<string, unknown>): Promise<T> {
    const secret = paystackSecret();
    let response: Response;
    try {
        response = await fetch(`https://api.paystack.co${path}`, {
            method: body ? 'POST' : 'GET',
            headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(15000)
        });
    } catch { error(502, 'The payment service could not be reached. Please try again.'); }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.status || !result?.data) error(502, 'The payment service could not complete this request. Please try again.');
    return result.data as T;
}
export const verifyTransaction = (reference: string) => paystackRequest<Charge>(`/transaction/verify/${encodeURIComponent(reference)}`);
