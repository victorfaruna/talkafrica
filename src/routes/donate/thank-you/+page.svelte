<script lang="ts">
    import { onMount } from 'svelte';
    import { invalidateAll } from '$app/navigation';
    import Header from '$lib/components/Header.svelte';
    import Footer from '$lib/components/Footer.svelte';
    import { campaignPath, CAMPAIGN_SLUG } from '$lib/campaign';
    let { data } = $props();
    let copied = $state('');
    let shareUrl = $state('');
    const shareText = 'Help young Nigerian creators bring their stories to life. Support Equip The Story Tellers with TalkAfrika.';
    onMount(() => {
        shareUrl = `${window.location.origin}${campaignPath(data.slug || CAMPAIGN_SLUG)}`;
        let attempts = 0;
        const timer = setInterval(() => {
            if (++attempts >= 12 || (data.result === 'success' && data.recorded)) { clearInterval(timer); return; }
            if (!document.hidden && (data.result === 'pending' || data.result === 'success')) void invalidateAll();
        }, 5000);
        return () => clearInterval(timer);
    });
    async function copyLink() {
        try { await navigator.clipboard.writeText(shareUrl); copied = 'Campaign link copied'; }
        catch { copied = `Copy this link: ${shareUrl}`; }
    }
</script>
<svelte:head><meta name="robots" content="noindex,nofollow" /></svelte:head>
<Header bgClass="bg-secondary" positionClass="relative" />
<main class="thank-you">
    <p class="eyebrow">Equip The Story Tellers</p>
    {#if data.result === 'success'}
        <div class="confirmation" aria-hidden="true">✓</div><h1>Thank you for being<br />part of their story.</h1><p>Paystack has confirmed your payment. Your support helps young Nigerian creators find their voice.</p>
        <p class="status" aria-live="polite">{data.recorded ? 'Your donation is included in the campaign totals.' : 'Your payment succeeded. We are waiting for final confirmation before updating the campaign totals.'}</p>
    {:else if data.result === 'failed'}<h1>Your payment wasn’t completed.</h1><p>Paystack could not confirm a successful payment. You can return to the campaign to try again.</p>
    {:else if data.result === 'pending'}<h1>Your gift is on its way.</h1><p>Paystack is still processing your payment. This page will check again shortly. Please wait before making another donation.</p>
    {:else}<h1>We couldn’t check this payment yet.</h1><p>Return in the browser you used for checkout and refresh to check again. If you were charged, your gift will be added once Paystack confirms it.</p>{/if}
    <a class="back" href={campaignPath(data.slug || CAMPAIGN_SLUG)}>Return to the campaign</a>
    <div class="share"><h2>Help the next story get started.</h2><p>Share the campaign with someone who believes in young creators.</p><div class="share-links"><a href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp</a><a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer">Share on X</a><button type="button" onclick={copyLink}>Copy link</button></div><p aria-live="polite">{copied}</p></div>
</main>
<Footer />
<style>
    .thank-you{max-width:780px;margin:3rem auto;padding:2rem 1.25rem;text-align:center}.eyebrow{color:#925000;font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em}.confirmation{width:64px;height:64px;background:#fff0c3;border-radius:50%;margin:1.8rem auto;font-size:2rem;display:grid;place-items:center;color:#865000}h1{font-family:var(--font-clash-grotesk);font-size:clamp(2.5rem,5vw,4rem);font-weight:700;line-height:1.1;letter-spacing:-.03em;margin:1rem 0 1.5rem}p{line-height:1.8;color:#666}.status{padding:1rem;background:#fff9e8;margin-top:1rem;font-size:.9rem}.back{display:inline-flex;background:#f5a000;color:#111;font-weight:700;padding:1rem 1.3rem;border-radius:6px;margin:1.5rem 0}.share{padding-top:2rem;border-top:1px solid #eee;margin-top:1.5rem}h2{font-family:var(--font-clash-grotesk);font-size:1.5rem;font-weight:700;margin-bottom:.7rem}.share-links{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem;margin:1rem 0}.share-links a,.share-links button{padding:.7rem 1rem;border:1px solid #ddd;border-radius:6px;font-size:.9rem;cursor:pointer;background:white}.share-links+p{font-size:.85rem;overflow-wrap:anywhere}
</style>
