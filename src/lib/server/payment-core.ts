import { createHmac, timingSafeEqual } from 'node:crypto';

export function toKobo(value: unknown, minimum = 10000): number {
    if (typeof value !== 'string' || !/^\d{1,11}(\.\d{1,2})?$/.test(value.trim())) throw new Error('Enter a valid amount with up to two decimal places.');
    const [whole, fraction = ''] = value.trim().split('.');
    const kobo = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(kobo) || kobo < minimum || kobo > 1_000_000_000_000) throw new Error(minimum === 10000 ? 'The minimum donation is ₦100.' : 'Enter an amount within the allowed range.');
    return kobo;
}

export function validSignature(raw: string, signature: string | null, secret: string): boolean {
    if (!signature || !/^[a-f0-9]{128}$/i.test(signature) || !secret) return false;
    const expected = createHmac('sha512', secret).update(raw).digest();
    return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export interface Charge {
    reference: string; amount: number; currency: string; status: string; paid_at?: string; channel?: string;
}
export interface PaymentRecord { reference: string; amount: number; currency: string; status: string; source: string }
export function paymentMatches(record: PaymentRecord, charge: Charge): boolean {
    return record.source === 'paystack' && charge.status === 'success' &&
        record.reference === charge.reference && record.currency === charge.currency &&
        Number.isSafeInteger(charge.amount) && record.amount === charge.amount;
}

export function paymentChannel(channel?: string) {
    return ['card', 'bank', 'ussd', 'bank_transfer', 'qr', 'mobile_money', 'eft', 'apple_pay'].includes(channel || '') ? channel! : 'other';
}

export async function settleCharge(charge: Charge, store: {
    find(reference: string): Promise<PaymentRecord | undefined>;
    succeed(reference: string, paidAt: Date, channel: string): Promise<void>;
}) {
    if (!charge || typeof charge.reference !== 'string') return 'invalid';
    const donation = await store.find(charge.reference);
    if (!donation) return 'unknown';
    if (!paymentMatches(donation, charge)) return 'mismatch';
    if (donation.status === 'success') return 'duplicate';
    const paidAt = new Date(charge.paid_at || '');
    if (!Number.isFinite(paidAt.getTime())) return 'invalid';
    await store.succeed(charge.reference, paidAt, paymentChannel(charge.channel));
    return 'settled';
}

export function csvCell(value: unknown): string {
    let text = value == null ? '' : String(value);
    // Prevent spreadsheet formula execution from untrusted donor fields.
    if (/^[\s]*[=+@\-]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
}
