import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { toKobo, validSignature, settleCharge, csvCell, paymentMatches } from '../src/lib/server/payment-core';

test('amount parsing preserves exact integer kobo and enforces the minimum', () => {
    assert.equal(toKobo('1000'), 100000);
    assert.equal(toKobo('100.01'), 10001);
    assert.equal(toKobo('100.1'), 10010);
    for (const value of ['99.99', '-100', 'NaN', 'Infinity', '1e4', '100.001', '100,000', '', '1000000000000', 1000, null]) assert.throws(() => toKobo(value));
});
test('webhook signature authenticates the exact raw bytes', () => {
    const secret = 'sk_test_fixture';
    const raw = '{ "event": "charge.success" }';
    const signature = createHmac('sha512', secret).update(raw).digest('hex');
    assert.ok(validSignature(raw, signature, secret));
    assert.equal(validSignature(raw.replace(' ', ''), signature, secret), false);
    assert.equal(validSignature(raw, '0'.repeat(128), secret), false);
    assert.equal(validSignature(raw, null, secret), false);
    assert.equal(validSignature(raw, 'not-hex', secret), false);
});
test('settlement rejects tampered amounts/currencies/references, replay is idempotent', async () => {
    const donation = { reference: 'TA-fixture', amount: 100000, currency: 'NGN', status: 'pending', source: 'paystack' };
    const charge = { ...donation, status: 'success', paid_at: new Date().toISOString(), channel: 'bank_transfer' };
    let writes = 0;
    const store = { find: async (reference: string) => reference === donation.reference ? donation : undefined, succeed: async () => { donation.status = 'success'; writes++; } };
    assert.equal(await settleCharge({ ...charge, amount: 999999 }, store), 'mismatch');
    assert.equal(await settleCharge({ ...charge, currency: 'USD' }, store), 'mismatch');
    assert.equal(await settleCharge({ ...charge, amount: 100000.5 }, store), 'mismatch');
    assert.equal(await settleCharge({ ...charge, status: 'pending' }, store), 'mismatch');
    assert.equal(await settleCharge({ ...charge, reference: 'unknown' }, store), 'unknown');
    assert.equal(await settleCharge({ ...charge, paid_at: 'invalid' }, store), 'invalid');
    assert.equal(writes, 0);
    assert.equal(await settleCharge(charge, store), 'settled');
    assert.equal(await settleCharge(charge, store), 'duplicate');
    assert.equal(writes, 1);
    assert.equal(paymentMatches({ ...donation, source: 'manual' }, charge), false);
});
test('CSV export escapes quotes, line breaks and spreadsheet formulas', () => {
    assert.equal(csvCell('Ada "A"'), '"Ada ""A"""');
    assert.equal(csvCell('=HYPERLINK("bad")'), '"\'=HYPERLINK(""bad"")"');
    assert.equal(csvCell(' +cmd'), '"\' +cmd"');
    assert.equal(csvCell(null), '""');
});
