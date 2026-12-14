<script lang="ts">
    import { enhance } from '$app/forms';
    import { goto } from '$app/navigation';
    import Header from '$lib/components/admin/Header.svelte';
    import Sidebar from '$lib/components/admin/Sidebar.svelte';
    import Badges from '$lib/components/campaign/Badges.svelte';
    import { money, campaignPath } from '$lib/campaign';
    let { data, form } = $props();
    const blank = () => ({ id: '', slug: '', title: '', description: '', status: 'paused', goal_amount: null as number | null, cover_image: '', supporter_threshold: 0, champion_threshold: 1000000, patron_threshold: 5000000 });
    let editing = $state<{ id?: string; slug: string; title: string; description: string; status: string; goal_amount: number | null; cover_image: string | null; supporter_threshold: number; champion_threshold: number; patron_threshold: number }>(data.selected || blank());
    $effect(() => { editing = data.selected || blank(); });
    let stats = $derived(data.stats);
    function pageLink(page: number) { return `?campaign=${encodeURIComponent(data.selected?.slug || '')}&q=${encodeURIComponent(data.search)}&tab=${data.tab}&page=${page}`; }
    function actionPath(name: string) { return `?/${name}&campaign=${encodeURIComponent(data.selected?.slug || '')}&q=${encodeURIComponent(data.search)}&tab=${encodeURIComponent(data.tab)}&page=${data.page}`; }
    function date(value: Date | string | null) { return value ? new Intl.DateTimeFormat('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium' }).format(new Date(value)) : '—'; }
</script>
<svelte:head><meta name="robots" content="noindex,nofollow" /></svelte:head>
<div class="min-h-screen bg-gray-50">
    <Header />
    <div class="flex flex-col lg:flex-row"><Sidebar activeTab="campaigns" />
        <main class="admin-campaigns">
            <div class="heading"><div><p class="eyebrow">Super admin</p><h1>Campaigns &amp; donations</h1></div><div class="links"><a href="/admin/campaigns/receipt-preview" target="_blank" rel="noreferrer">Preview receipt design</a>{#if data.selected}<a class="button secondary" href={campaignPath(data.selected.slug)} target="_blank" rel="noreferrer">View campaign</a>{/if}</div></div>
            {#if form?.error}<p class="alert error" role="alert">{form.error}</p>{/if}{#if form?.success}<p class="alert success" role="status">{form.success}</p>{/if}
            <div class="campaign-selector"><label for="campaign">Campaign</label><select id="campaign" value={data.selected?.slug} onchange={(e) => goto(`?campaign=${encodeURIComponent(e.currentTarget.value)}`)}>{#each data.campaigns as c}<option value={c.slug}>{c.title} · {c.status}</option>{/each}</select><button class="button secondary" type="button" onclick={() => { editing = blank(); document.getElementById('campaign-editor')?.scrollIntoView({ behavior: 'smooth' }); }}>Create campaign</button></div>
            <div class="summary"><div class="panel"><p>Total raised</p><strong>{money(stats?.raised || 0)}</strong></div><div class="panel"><p>Donors</p><strong>{stats?.donor_count || 0}</strong></div><div class="panel"><p>Average confirmed donation</p><strong>{money(stats?.donation_count ? Math.round(stats.raised / stats.donation_count) : 0)}</strong></div></div>
            <section class="panel records">
                <div class="table-heading"><h2>{data.tab === 'supporters' ? 'Supporter recognition' : 'Donations'}</h2><div class="links"><a href={`?campaign=${data.selected?.slug}&tab=donations`} aria-current={data.tab !== 'supporters' ? 'page' : undefined}>Donations</a><a href={`?campaign=${data.selected?.slug}&tab=supporters`} aria-current={data.tab === 'supporters' ? 'page' : undefined}>Supporters</a>{#if data.selected}<a href={`/admin/campaigns/export?campaign_id=${data.selected.id}&q=${encodeURIComponent(data.search)}`}>Export CSV</a>{/if}</div></div>
                <form method="GET" class="search"><input type="hidden" name="campaign" value={data.selected?.slug || ''} /><input type="hidden" name="tab" value={data.tab} /><label class="sr-only" for="search">Search donations</label><input id="search" name="q" value={data.search} placeholder="Search name, email or reference" maxlength="100" /><button class="button" type="submit">Search</button></form>
                <p class="hint">Badges update from confirmed gifts. Hidden entries stay in financial totals and disappear from the public wall and leaderboard. Dates use Lagos time.</p>
                <div class="table-scroll"><table><thead><tr><th>Donor</th><th>Amount</th><th>Payment</th><th>Date</th><th>Current badges &amp; consent</th><th>Visibility</th></tr></thead><tbody>
                    {#each data.donations as d}<tr><td><strong>{d.donor_name || 'Unnamed donor'}</strong><small>{d.donor_email || 'No email supplied'}</small><small class="reference">{d.reference}</small>{#if d.note}<small>{d.note}</small>{/if}</td><td>{money(d.amount)}</td><td><span class="status {d.status}">{d.status}</span><small>{d.channel || 'Awaiting payment'} · {d.source}</small></td><td>{date(d.paid_at || d.created_at)}</td><td>{#if d.badge}<Badges supporter={{ name: d.donor_name || '', amount: d.amount, tier: d.badge.tier ? String(d.badge.tier) : null, founding: !!d.badge.founding, medal: d.badge.medal ? String(d.badge.medal) : null, just_donated: !!d.badge.just_donated }} />{:else}<small>{d.is_hidden ? 'Excluded from recognition' : 'No earned badges'}</small>{/if}<small>{d.is_anonymous ? 'Anonymous' : 'Name visible'} · Amount private</small></td><td><form method="POST" action={actionPath('visibility')} use:enhance><input type="hidden" name="id" value={d.id} /><input type="hidden" name="hidden" value={d.is_hidden ? 'false' : 'true'} /><button type="submit" class="visibility">{d.is_hidden ? 'Restore entry' : 'Hide entry'}</button></form></td></tr>{:else}<tr><td colspan="6" class="empty">No donations match this view.</td></tr>{/each}
                </tbody></table></div>
                <div class="pagination"><span>{data.total} records · Page {data.page} of {Math.max(1, Math.ceil(data.total / 30))}</span><div>{#if data.page > 1}<a href={pageLink(data.page - 1)}>Previous</a>{/if}{#if data.page * 30 < data.total}<a href={pageLink(data.page + 1)}>Next</a>{/if}</div></div>
            </section>
            <div class="editor-grid">
                <section class="panel" id="campaign-editor"><h2>{editing.id ? 'Edit campaign' : 'Create campaign'}</h2><p class="hint">All amounts below are in naira. They are saved as integer kobo.</p>
                    {#key editing.id}<form method="POST" action={actionPath('campaign')} use:enhance>
                        <input type="hidden" name="id" value={editing.id || ''} />
                        <label for="title">Title</label><input id="title" name="title" value={editing.title} maxlength="150" required />
                        <label for="slug">URL slug</label><input id="slug" name="slug" value={editing.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="100" required /><p class="hint">Keep equip-the-story-tellers for the /donate and homepage links.</p>
                        <label for="description">Description</label><textarea id="description" name="description" rows="4" maxlength="4000" required>{editing.description}</textarea>
                        <div class="two-fields"><div><label for="goal">Goal (₦)</label><input id="goal" name="goal" inputmode="decimal" value={editing.goal_amount == null ? '' : editing.goal_amount / 100} placeholder="Set your fundraising goal" /></div><div><label for="status">Status</label><select id="status" name="status" value={editing.status}><option value="paused">Paused</option><option value="active">Active</option><option value="completed">Completed</option></select></div></div>
                        <label for="cover">Cover image</label><input id="cover" name="cover_image" value={editing.cover_image || ''} placeholder="/images/campaign.jpg or https://…" />
                        <h3>Badge thresholds (₦)</h3><div class="tier-fields"><div><label for="supporter">Supporter</label><input id="supporter" name="supporter" inputmode="decimal" value={editing.supporter_threshold / 100} required /></div><div><label for="champion">Champion</label><input id="champion" name="champion" inputmode="decimal" value={editing.champion_threshold / 100} required /></div><div><label for="patron">Patron</label><input id="patron" name="patron" inputmode="decimal" value={editing.patron_threshold / 100} required /></div></div><button class="button" type="submit">Save campaign</button>
                    </form>{/key}
                </section>
                <div class="editor-stack">
                    {#if data.selected}
                        <section class="panel">
                            <h2>Record direct transfer donation</h2>
                            <p class="hint">Confirm that the money arrived in the {data.settings?.bank || 'OPay'} account. Search Donations for the transaction reference to check whether the transfer is already recorded.</p>
                            <form method="POST" action={actionPath('offline')} use:enhance>
                                <input type="hidden" name="campaign_id" value={data.selected.id} />
                                <input type="hidden" name="token" value={data.offlineReference} />
                                <div class="two-fields">
                                    <div><label for="offline-amount">Amount received (₦)</label><input id="offline-amount" name="amount" inputmode="decimal" placeholder="1000" required /></div>
                                    <div><label for="offline-date">Date received</label><input id="offline-date" name="date" type="date" value={data.today} max={data.today} required /></div>
                                </div>
                                <label for="offline-name">Donor name (optional)</label><input id="offline-name" name="donor_name" maxlength="100" />
                                <label for="offline-email">Donor email (optional)</label><input id="offline-email" name="donor_email" type="email" maxlength="254" />
                                <p class="hint">Use the donor’s checkout email to combine their online and direct transfer donations in the ranking. Leave it blank to count this donation under a separate supporter.</p>
                                <label for="offline-note">Transaction reference or note (optional, admin only)</label><textarea id="offline-note" name="note" rows="2" maxlength="2000"></textarea>
                                <label class="check"><input type="checkbox" name="public_name" /> Donor agreed to show their name on the campaign page</label>
                                <p class="hint">The transfer counts toward campaign totals and the supporter ranking once saved. The amount stays private.</p>
                                <button class="button" type="submit">Save direct transfer donation</button>
                            </form>
                        </section>
                    {/if}
                    <section class="panel"><h2>Direct-transfer settings</h2><form method="POST" action={actionPath('settings')} use:enhance>
                        <label for="bank">Bank</label><input id="bank" name="bank" value={data.settings?.bank || 'OPay'} maxlength="50" required />
                        <label for="account-number">Account number</label><input id="account-number" name="account_number" inputmode="numeric" value={data.settings?.account_number || ''} pattern={'[0-9]{10}'} />
                        <label for="account-name">Account name</label><input id="account-name" name="account_name" value={data.settings?.account_name || ''} maxlength="120" />
                        <label for="contact-email">Receipt contact email</label><input id="contact-email" name="contact_email" type="email" value={data.settings?.contact_email || ''} />
                        <label for="whatsapp">WhatsApp (country code, digits only)</label><input id="whatsapp" name="whatsapp" inputmode="tel" value={data.settings?.whatsapp || ''} pattern={'[0-9]{10,15}'} /><button class="button" type="submit">Save transfer settings</button>
                    </form></section>
                </div>
            </div>
        </main>
    </div>
</div>
<style>
    .admin-campaigns{padding:1.5rem;min-width:0;width:100%;max-width:1600px;margin:auto}.heading,.table-heading,.campaign-selector,.pagination{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}.heading{margin-bottom:1.5rem}.eyebrow{font-size:.75rem;text-transform:uppercase;letter-spacing:.12em;color:#925500;font-weight:700}h1,h2,h3{font-family:var(--font-clash-grotesk);font-weight:700}h1{font-size:2rem}h2{font-size:1.35rem}h3{font-size:1.1rem;margin:1.5rem 0 .5rem}.panel{background:white;border:1px solid #e5e7eb;border-radius:8px;padding:1.25rem;min-width:0}.summary{display:grid;gap:1rem;margin:1.5rem 0}.summary p{font-size:.85rem;color:#666}.summary strong{display:block;font-size:1.8rem;font-family:var(--font-clash-grotesk);margin-top:.4rem}.button{display:inline-flex;align-items:center;justify-content:center;background:#f5a000;border:1px solid #e19a00;min-height:44px;padding:.65rem 1rem;border-radius:5px;font-weight:600;font-size:.9rem;cursor:pointer;color:#111}.secondary{background:white;border-color:#d6d6d6}.campaign-selector{justify-content:flex-start}.campaign-selector select{max-width:500px;flex:1}.campaign-selector label{margin:0}.links,.search{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}.links a,.pagination a{font-size:.85rem;text-decoration:underline;text-underline-offset:3px}.links a[aria-current=page]{color:#9c5700;font-weight:700}.search{margin:1rem 0}.search input{flex:1;min-width:160px}.hint{font-size:.8rem;color:#666;line-height:1.7;margin:.5rem 0}.table-scroll{overflow-x:auto;margin-top:1rem}table{width:100%;font-size:.85rem;border-collapse:collapse;min-width:860px}th{text-align:left;background:#f6f6f6;padding:.75rem;font-weight:600}td{padding:.9rem .75rem;border-bottom:1px solid #eee;vertical-align:top;max-width:260px;overflow-wrap:anywhere}td small{display:block;color:#6b6b6b;font-size:.75rem;margin-top:.4rem}.reference{font-family:monospace}.status{font-size:.75rem;padding:.25rem .4rem;background:#f1f1f1;border-radius:4px}.status.success{color:#216b36;background:#eaf7ed}.status.failed{color:#973030;background:#fbeeee}.status.pending{color:#8a5b14;background:#fff6dd}.visibility{font-size:.8rem;border:1px solid #ddd;padding:.5rem .6rem;border-radius:4px;background:white;cursor:pointer}.empty{padding:2rem;color:#666}.pagination{font-size:.8rem;margin-top:1rem;color:#666}.pagination>div{display:flex;gap:1rem}.editor-grid{display:grid;gap:1.5rem;margin:1.5rem 0}.editor-stack{display:grid;gap:1.5rem;align-content:start}label{display:block;font-size:.85rem;font-weight:600;margin:.9rem 0 .35rem}input:not([type=checkbox]),textarea,select{width:100%;border:1px solid #d5d5d5;border-radius:5px;padding:.65rem .75rem;min-height:44px;font-size:1rem;background:white}input:focus-visible,textarea:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #f6b739;outline-offset:2px}.two-fields,.tier-fields{display:grid;gap:.7rem}.check{display:flex;gap:.6rem;align-items:center;font-weight:400;line-height:1.6}.check input{height:18px;width:18px;accent-color:#e99a00;flex-shrink:0}form>.button{margin-top:1rem}.alert{padding:1rem;margin-bottom:1rem;border:1px solid #ddd;border-radius:6px;font-size:.9rem}.alert.error{background:#fff0ef;color:#972d2d}.alert.success{background:#edf8ee;color:#256038}@media(min-width:640px){.summary{grid-template-columns:repeat(3,1fr)}.two-fields{grid-template-columns:1fr 1fr}.tier-fields{grid-template-columns:repeat(3,1fr)}}@media(min-width:1200px){.editor-grid{grid-template-columns:1fr 1fr}.admin-campaigns{padding:2rem}}
</style>
