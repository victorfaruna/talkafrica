<script lang="ts">
    import { onMount } from 'svelte';
    import { invalidateAll } from '$app/navigation';
    import Header from '$lib/components/Header.svelte';
    import Footer from '$lib/components/Footer.svelte';
    import SupporterList from '$lib/components/campaign/SupporterList.svelte';
    import { campaignPath, CAMPAIGN_SLUG } from '$lib/campaign';

    let { data } = $props();
    let copied = $state('');
    let origin = $state('');
    let campaignUrl = $derived(campaignPath(data.slug || CAMPAIGN_SLUG));
    let shareUrl = $derived(origin ? `${origin}${campaignUrl}` : '');
    let shareText = $derived(`Help young Nigerian creators bring their stories to life. Support ${data.campaignTitle} with TalkAfrika.`);

    onMount(() => {
        origin = window.location.origin;
        let attempts = 0;
        let checking = false;
        const timer = setInterval(async () => {
            if (++attempts >= 12 || (data.result === 'success' && data.recorded)) {
                clearInterval(timer);
                return;
            }
            if (document.hidden || checking || !['pending', 'success'].includes(data.result)) return;
            checking = true;
            try {
                await invalidateAll();
            } finally {
                checking = false;
            }
        }, 5000);
        return () => clearInterval(timer);
    });

    async function copyLink() {
        try {
            await navigator.clipboard.writeText(shareUrl);
            copied = 'Campaign link copied.';
        } catch {
            copied = `Copy this link: ${shareUrl}`;
        }
    }
</script>

<svelte:head><meta name="robots" content="noindex,nofollow" /></svelte:head>
<Header bgClass="bg-secondary" positionClass="relative" />
<main class="thank-you">
    <section class="confirmation" aria-labelledby="payment-heading">
        <p class="campaign-name">{data.campaignTitle}</p>
        {#if data.result === 'success'}
            <div class="payment-label"><span aria-hidden="true">✓</span> Payment successful</div>
            <h1 id="payment-heading">Thank you for backing the next story.</h1>
            <p class="summary">Your gift helps young Nigerian creators get the tripods and lapel microphones they need to tell their stories.</p>
            <p class="status" aria-live="polite">
                {data.recorded
                    ? 'Your gift is included in the campaign totals.'
                    : 'Paystack confirmed your payment. Your gift will count toward the campaign once we finish recording it.'}
            </p>
        {:else if data.result === 'failed'}
            <h1 id="payment-heading">Your payment wasn’t completed.</h1>
            <p class="summary">Paystack could not confirm a successful payment. Return to the campaign to try again.</p>
        {:else if data.result === 'pending'}
            <h1 id="payment-heading">Your payment is processing.</h1>
            <p class="summary">This page will check Paystack again shortly. Please wait before making another donation.</p>
        {:else}
            <h1 id="payment-heading">We couldn’t check this payment yet.</h1>
            <p class="summary">Open this page in the browser you used for checkout and refresh to check again. If you were charged, your gift will be added once Paystack confirms it.</p>
        {/if}
        <a class="back" href={campaignUrl}>Return to the campaign <span aria-hidden="true">↗</span></a>
    </section>

    {#if data.result === 'success'}
        <div class="next-steps">
            <section class="panel" aria-labelledby="supporters-heading">
                <h2 id="supporters-heading">Campaign supporters</h2>
                {#if data.top?.length}
                    <p class="panel-copy">The current top three by combined confirmed gifts.</p>
                    <SupporterList supporters={data.top} ranked />
                {:else if data.top}
                    <p class="panel-copy">Public supporters will appear as gifts are confirmed.</p>
                {:else if !data.recorded}
                    <p class="panel-copy">The ranking updates after your gift is recorded.</p>
                {/if}
                <a class="board-link" href={`${campaignUrl}#campaign-supporters`}>View the campaign ranking <span aria-hidden="true">↗</span></a>
            </section>
            <section class="panel" aria-labelledby="share-heading">
                <h2 id="share-heading">Share the campaign</h2>
                <p class="panel-copy">Invite someone to help equip the next generation of storytellers.</p>
                {#if shareUrl}
                    <div class="share-links">
                        <a href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
                        <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer">Share on X</a>
                        <button type="button" onclick={copyLink}>Copy link</button>
                    </div>
                {/if}
                <p class="copy-feedback" aria-live="polite">{copied}</p>
            </section>
        </div>
    {/if}
</main>
<Footer />

<style>
    .thank-you {
        --line: color-mix(in srgb, var(--color-secondary) 16%, transparent);
        width: calc(100% - 2 * var(--side-p));
        max-width: 68rem;
        margin: clamp(1.5rem, 5vw, 4rem) auto;
        color: var(--color-secondary);
    }
    .confirmation {
        border-top: 5px solid var(--color-accent);
        padding: clamp(1.25rem, 5vw, 3.5rem);
        background: var(--color-secondary);
        color: var(--color-primary);
    }
    .campaign-name {
        color: var(--color-accent);
        font-size: .75rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: .12em;
        overflow-wrap: anywhere;
    }
    .payment-label {
        display: inline-flex;
        gap: .55rem;
        align-items: center;
        margin-top: 1.5rem;
        font-size: .85rem;
        font-weight: 600;
    }
    .payment-label span {
        display: grid;
        place-items: center;
        width: 1.55rem;
        height: 1.55rem;
        background: var(--color-accent);
        color: var(--color-secondary);
    }
    h1, h2 {
        font-family: var(--font-clash-grotesk);
        font-weight: 600;
        letter-spacing: -.04em;
    }
    h1 {
        max-width: 14ch;
        margin: .8rem 0 1rem;
        font-size: clamp(2.4rem, 6vw, 5.25rem);
        line-height: 1;
        overflow-wrap: break-word;
    }
    .summary, .status {
        max-width: 56ch;
        line-height: 1.7;
    }
    .status {
        border-left: 2px solid var(--color-accent);
        margin-top: 1.25rem;
        padding-left: .75rem;
        font-size: .85rem;
    }
    .back, .share-links a, .share-links button {
        display: inline-flex;
        align-items: center;
        gap: .5rem;
        min-height: 44px;
        padding: .6rem .9rem;
        font-size: .85rem;
        font-weight: 600;
    }
    .back {
        margin-top: 1.5rem;
        background: var(--color-accent);
        color: var(--color-secondary);
    }
    .back:hover {
        background: var(--color-primary);
    }
    .next-steps {
        display: grid;
        gap: 1rem;
        margin-top: 1rem;
    }
    .panel {
        min-width: 0;
        border: 1px solid var(--line);
        padding: clamp(1.25rem, 3vw, 2rem);
    }
    h2 {
        font-size: clamp(1.55rem, 3vw, 2rem);
        line-height: 1.1;
    }
    .panel-copy, .copy-feedback {
        margin: .6rem 0 1rem;
        color: color-mix(in srgb, var(--color-secondary) 66%, var(--color-primary));
        font-size: .85rem;
        line-height: 1.7;
        overflow-wrap: anywhere;
    }
    .copy-feedback:empty {
        margin: 0;
    }
    .board-link {
        display: inline-flex;
        align-items: center;
        gap: .4rem;
        margin-top: .65rem;
        min-height: 44px;
        font-size: .85rem;
        font-weight: 600;
        text-decoration: underline;
        text-underline-offset: .25em;
    }
    .share-links {
        display: flex;
        flex-wrap: wrap;
        gap: .5rem;
    }
    .share-links a, .share-links button {
        border: 1px solid var(--color-secondary);
        cursor: pointer;
    }
    .share-links a:hover, .share-links button:hover {
        background: var(--color-accent);
    }
    a:focus-visible, button:focus-visible {
        outline: 2px solid var(--color-secondary);
        outline-offset: 3px;
    }
    .back:focus-visible {
        outline-color: var(--color-accent);
    }
    @media (min-width: 760px) {
        .next-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
</style>
