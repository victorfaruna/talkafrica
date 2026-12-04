import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const root = '.svelte-kit/output/client';
const needles = ['sk_test_', 'sk_live_', 'PAYSTACK_SECRET_KEY', process.env.PAYSTACK_SECRET_KEY].filter(Boolean);
let count = 0;
async function scan(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
        const file = path.join(folder, entry.name);
        if (entry.isDirectory()) await scan(file);
        else if (/\.(js|json|html|map)$/.test(entry.name)) {
            count++;
            const content = await readFile(file, 'utf8');
            if (needles.some(needle => content.includes(needle))) throw Error(`Payment secret marker found in client artifact: ${file}`);
        }
    }
}
await scan(root);
console.log(`Scanned ${count} client artifacts: no Paystack secret values or markers.`);
