<script lang="ts">
  import { onMount } from "svelte";
  import Header from "$lib/components/Header.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import Badges from "./Badges.svelte";
  import { money, type PublicCampaign } from "$lib/campaign";
  let { data }: { data: PublicCampaign & { checkoutAvailable: boolean } } =
    $props();
  let live = $state(data);
  $effect(() => {
    live = data;
  });
  let campaign = $derived(live.campaign);
  let selected = $state("1000");
  let custom = $state("");
  let customSelected = $state(false);
  let donorName = $state("");
  let email = $state("");
  let anonymous = $state(false);
  let processing = $state(false);
  let message = $state("");
  let copyMessage = $state("");
  let amount = $derived(customSelected ? custom : selected);
  let amountKobo = $derived(Math.round(Number(amount || 0) * 100));
  let active = $derived(campaign.status === "active");
  let checkoutComingSoon = $derived(
    !data.checkoutAvailable && campaign.status !== "completed",
  );
  let transfer = $derived(live.transfer);
  let transferAvailable = $derived(
    !!transfer?.account_number && !!transfer?.account_name,
  );
  onMount(() => {
    let refreshing = false;
    const timer = setInterval(async () => {
      if (document.hidden || refreshing) return;
      refreshing = true;
      try {
        const response = await fetch(`/api/campaigns/${campaign.slug}`, {
          cache: "no-store",
        });
        if (response.ok) live = { ...data, ...(await response.json()) };
      } catch {
        /* Retain the last confirmed figures during interruptions. */
      } finally {
        refreshing = false;
      }
    }, 20000);
    return () => clearInterval(timer);
  });
  async function donate(event: SubmitEvent) {
    event.preventDefault();
    if (processing || !active || !data.checkoutAvailable) return;
    message = "";
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || amountKobo < 10000) {
      message = "Please enter at least ₦100, with up to two decimal places.";
      return;
    }
    processing = true;
    try {
      const response = await fetch("/api/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: campaign.id,
          amount,
          name: donorName,
          email,
          is_anonymous: anonymous,
          hide_amount: true,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.message ||
            "We could not start your donation. Please try again.",
        );
      window.location.assign(result.authorization_url);
    } catch (e) {
      message =
        e instanceof Error
          ? e.message
          : "Please check your connection and try again.";
      processing = false;
    }
  }
  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(transfer!.account_number);
      copyMessage = "Account number copied";
    } catch {
      copyMessage =
        "Copy unavailable. Select and copy the account number above.";
    }
  }
</script>

<div class="app-container campaign-page">
  <Header bgClass="bg-secondary" positionClass="relative" />
  <main>
    <div class="campaign-masthead">
      <span>The creator equipment fund</span>
    </div>
    <section class="campaign-hero">
      <div class="hero-copy">
        <h1>{campaign.title}</h1>
        <p class="hero-description">{campaign.description}</p>
        <p class="hero-callout">
          Be Part Of The Change.<br /><strong
            >Your ₦1000 – Upward can make a difference</strong
          >
        </p>
        <a class="primary hero-cta" href="#donation-form"
          >Be part of their story</a
        >
      </div>
      {#if campaign.cover_image}<figure class="hero-art">
          <img
            src={campaign.cover_image}
            alt="Equip The Story Tellers campaign flyer"
            width="864"
            height="1080"
            fetchpriority="high"
          />
        </figure>{/if}
    </section>
    <div class="campaign-body">
      <div class="campaign-grid">
        <form
          id="donation-form"
          class="card donation-card"
          class:checkout-coming-soon={checkoutComingSoon}
          onsubmit={donate}
        >
          <div
            class="checkout-content"
            inert={checkoutComingSoon}
            aria-hidden={checkoutComingSoon}
          >
            <p class="eyebrow">Big stories start with a little support</p>
            <h2>Give a creator a start.</h2>
            <p class="muted">Choose your gift. Help an idea become a story.</p>
            <fieldset
              disabled={!active || !data.checkoutAvailable || processing}
            >
              <legend>Choose an amount</legend>
              <div class="amounts">
                {#each ["1000", "2000", "5000", "10000"] as value}<button
                    type="button"
                    class:selected={!customSelected && selected === value}
                    aria-pressed={!customSelected && selected === value}
                    onclick={() => {
                      selected = value;
                      customSelected = false;
                    }}>{money(Number(value) * 100)}</button
                  >{/each}
              </div>
              <label class="custom-choice"
                ><input type="checkbox" bind:checked={customSelected} /> Choose a
                custom amount</label
              >
              {#if customSelected}<label for="custom-amount">Amount (₦)</label
                ><input
                  id="custom-amount"
                  type="text"
                  inputmode="decimal"
                  bind:value={custom}
                  placeholder="Enter an amount"
                  required
                />
                <p class="field-note">Minimum gift: ₦100</p>{/if}
              <label for="donor-name"
                >Your name <span class="optional">(optional)</span></label
              ><input
                id="donor-name"
                name="name"
                autocomplete="name"
                maxlength="100"
                bind:value={donorName}
                placeholder="How should we thank you?"
              />
              <label for="donor-email">Email address</label><input
                id="donor-email"
                name="email"
                type="email"
                autocomplete="email"
                maxlength="254"
                bind:value={email}
                placeholder="you@example.com"
                required
              />
              <p class="field-note">
                For your payment receipt. Your email stays private.
              </p>
              <label class="check"
                ><input type="checkbox" bind:checked={anonymous} /> Give anonymously</label
              >
              <p class="field-note privacy-note">
                Donation amounts are kept private. Anonymous gifts appear as
                “Anonymous Supporter”. If any gift linked to your email is
                anonymous, we keep your name private across your public
                recognition.
              </p>
              <button
                class="primary donate-button"
                type="submit"
                disabled={processing || !amountKobo || amountKobo < 10000}
                >{processing
                  ? "Opening secure checkout…"
                  : `Donate ${money(Number.isFinite(amountKobo) ? amountKobo : 0)}`}</button
              >
            </fieldset>
            {#if !active}<p class="notice">
                {campaign.status === "completed"
                  ? "Thank you to everyone who made this campaign possible."
                  : "This campaign is paused. Please check back soon to give."}
              </p>{:else if !data.checkoutAvailable}<p class="notice">
                Online donations are temporarily unavailable. Please check back
                soon or use the direct-transfer details below.
              </p>{/if}
            {#if message}<p class="error" role="alert">{message}</p>{/if}
            <p class="trust">
              <svg viewBox="0 0 24 24" aria-hidden="true"
                ><path d="M12 3 4 6v6c0 4 8 9 8 9s8-5 8-9V6L12 3Z" /><path
                  d="m8 12 3 3 5-6"
                /></svg
              > Secured by Paystack · Receipt sent by email
            </p>
          </div>
          {#if checkoutComingSoon}
            <section
              class="checkout-overlay"
              aria-labelledby="checkout-coming-soon"
            >
              <div class="checkout-announcement">
                <p class="checkout-label">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M12 3 4 6v6c0 4 8 9 8 9s8-5 8-9V6L12 3Z" />
                    <path d="m8 12 3 3 5-6" />
                  </svg>
                  Online donations · Paystack
                </p>
                <h2 id="checkout-coming-soon">Coming<br />soon.</h2>
                <p class="checkout-description">
                  We’re getting secure online donations ready.
                  {#if transferAvailable}
                    You can still help equip a storyteller with a direct OPay
                    transfer.
                  {:else}
                    Check back soon to support the next generation of
                    storytellers.
                  {/if}
                </p>
                {#if transferAvailable}
                  <a class="primary" href="#direct-transfer"
                    >Give through OPay</a
                  >
                {/if}
              </div>
            </section>
          {/if}
        </form>
        <section class="goal-card">
          <div class="equipment-icons" aria-hidden="true">
            <svg viewBox="0 0 100 100"
              ><path
                d="M39 30h22v16H39zM50 46v9m0 0L24 90m26-35 26 35M50 55v35M43 23h14v7M61 34l10-5v18l-10-5"
              /></svg
            ><svg viewBox="0 0 100 100"
              ><rect x="37" y="12" width="26" height="48" rx="13" /><path
                d="M27 44v6a23 23 0 0 0 46 0v-6M50 73v16m-14 0h28M44 25h12m-12 9h12"
              /></svg
            >
          </div>
          <p class="eyebrow">Our goal</p>
          <h2>Tripods &amp;<br />Lapel Microphones</h2>
          <p>
            A steady shot. A clear voice. The basics that help young Nigerian
            creators share their ideas with the world.
          </p>
        </section>
        <section id="direct-transfer" class="card transfer-card">
          <div class="section-top">
            <h2>Prefer a direct transfer?</h2>
            <span class="opay-label">{transfer?.bank || "OPay"}</span>
          </div>
          {#if transferAvailable}
            <div class="bank-card">
              <div class="bank-card-top">
                <span>Direct transfer</span><strong>{transfer!.bank}</strong>
              </div>
              <p class="account-number">{transfer!.account_number}</p>
              <p class="account-name">{transfer!.account_name}</p>
              <button type="button" class="copy-button" onclick={copyAccount}
                >Copy account number <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                  focusable="false"><path d="M7 17 17 7M7 7h10v10" /></svg
                ></button
              >
            </div>
            <p class="receipt-note">
              Please send your receipt or screenshot by email or WhatsApp so we
              can confirm your gift and include it in the campaign.
            </p>
            <div class="contact-links">
              {#if transfer?.contact_email}<a
                  href={`mailto:${transfer.contact_email}`}
                  >Email your receipt</a
                >{/if}{#if transfer?.whatsapp}<a
                  href={`https://wa.me/${transfer.whatsapp}?text=${encodeURIComponent(`Hi TalkAfrika, I made a transfer for ${campaign.title}. Here is my receipt.`)}`}
                  target="_blank"
                  rel="noreferrer">Send on WhatsApp</a
                >{/if}
            </div>
            <p class="field-note">
              Include the name you want displayed, or ask to remain anonymous.
              Donation amounts stay private. Transfers appear after
              confirmation.
            </p>
          {:else}<p class="muted">
              Direct-transfer details will be available soon.
            </p>{/if}
          <p class="copy-feedback" aria-live="polite">{copyMessage}</p>
        </section>
      </div>
      <section class="recognition-section" aria-label="Campaign supporters">
        <div class="recognition-heading">
          <p class="eyebrow">A community making it happen</p>
          <h2>Behind every story, a supporter.</h2>
          <p class="muted">
            Every gift matters. Thank you for showing up for the next
            generation.
          </p>
        </div>
        <div class="supporter-grid">
          <section class="card">
            <h3>Top Supporters</h3>
            <p class="field-note">
              Recognition based on each supporter's combined gifts.
            </p>
            {#if live.top.length}<ol class="supporter-list">
                {#each live.top as supporter}<li>
                    <span class="rank {supporter.medal || ''}"
                      >{supporter.rank}</span
                    >
                    <div class="supporter-info">
                      <strong>{supporter.name}</strong><Badges {supporter} />
                    </div>
                  </li>{/each}
              </ol>{:else}<p class="empty">
                Be one of the first to help bring a story to life.
              </p>{/if}
          </section>
          <section class="card">
            <h3>Recent supporters</h3>
            <p class="field-note">
              The latest 10 confirmed gifts, including direct transfers.
            </p>
            {#if live.recent.length}<ul class="supporter-list">
                {#each live.recent as supporter}<li>
                    <div class="supporter-info">
                      <strong>{supporter.name}</strong><Badges {supporter} />
                    </div>
                  </li>{/each}
              </ul>{:else}<p class="empty">
                Your support could be the start of something wonderful.
              </p>{/if}
          </section>
        </div>
        <p class="recognition-note">
          The first 10 supporters receive a Founding Supporter badge. Every
          contribution is appreciated. Donation amounts remain private.
        </p>
      </section>
      <p class="closing-line">
        Their stories deserve to be heard.<br /><strong
          >Let’s give them the tools.</strong
        >
      </p>
    </div>
  </main>
  <Footer />
</div>

<style>
  /* Keep the shared navigation, footer and recognition badges square on this page. */
  :global(.campaign-page *),
  :global(.campaign-page *::before),
  :global(.campaign-page *::after) {
    border-radius: 0 !important;
  }

  .campaign-page {
    --orange: #f59e0b;
    --ink: #0b0b0b;
    --paper: #f2f1ed;
    --line: #00000026;
    color: var(--ink);
    background: var(--paper);
  }

  .campaign-masthead,
  .campaign-hero,
  .campaign-grid,
  .recognition-section,
  .closing-line {
    width: calc(100% - 2 * var(--side-p));
    max-width: 1440px;
    margin-inline: auto;
  }

  .campaign-masthead {
    display: flex;
    justify-content: flex-end;
    gap: 1rem;
    padding: 1.25rem 0;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.16em;
  }

  .campaign-masthead span:last-child {
    color: #666;
    text-align: right;
  }
  .campaign-hero {
    display: grid;
    border: 1px solid var(--line);
  }
  .hero-copy {
    padding: 2rem 1.25rem;
    min-width: 0;
  }
  .eyebrow {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.16em;
    font-weight: 700;
    line-height: 1.7;
  }
  h1,
  h2,
  h3 {
    font-family: var(--font-clash-grotesk);
    font-weight: 600;
  }
  h1 {
    font-size: clamp(3.1rem, 7vw, 7rem);
    line-height: 0.88;
    letter-spacing: -0.065em;
    text-transform: uppercase;
    max-width: 750px;
    margin: 0 0 1.75rem;
    overflow-wrap: break-word;
  }
  .hero-description {
    font-size: 1rem;
    line-height: 1.8;
    max-width: 530px;
    color: #444;
  }
  .hero-callout {
    margin: 1.6rem 0;
    padding-left: 1rem;
    border-left: 3px solid var(--orange);
    line-height: 1.7;
    font-size: 0.85rem;
  }
  .hero-callout strong {
    font-weight: 600;
  }
  .hero-art {
    margin: 0;
    width: 100%;
    background: var(--paper);
    border-top: 1px solid var(--line);
  }
  .hero-art img {
    display: block;
    width: 100%;
    height: auto;
    object-fit: contain;
  }
  .primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--ink);
    color: white;
    font-weight: 600;
    padding: 1rem 1.3rem;
    border: 1px solid var(--ink);
    cursor: pointer;
    min-height: 52px;
    font-size: 0.85rem;
    transition:
      background 0.15s,
      color 0.15s;
  }
  .primary:hover {
    background: var(--orange);
    color: var(--ink);
  }
  .campaign-body {
    padding: 2.5rem 0 0;
  }
  .campaign-grid {
    display: grid;
    gap: 1.25rem;
  }
  .card {
    background: white;
    border: 1px solid var(--line);
    padding: 1.5rem;
    min-width: 0;
  }
  .section-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .donation-card {
    position: relative;
    scroll-margin-top: 1.5rem;
    border-top: 4px solid var(--ink);
  }
  .checkout-content > .eyebrow {
    color: #8a4b00;
  }
  .checkout-coming-soon {
    height: 32rem;
    overflow: hidden;
  }
  .checkout-overlay {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1.5rem;
    background: rgb(242 241 237 / 94%);
  }
  .checkout-announcement {
    width: 100%;
    max-width: 25rem;
    padding: 1.5rem 0;
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--ink);
  }
  .checkout-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .checkout-label svg {
    width: 1.25rem;
    height: 1.25rem;
    flex-shrink: 0;
  }
  .checkout-announcement h2 {
    font-size: clamp(3rem, 6vw, 4.5rem);
    line-height: 0.95;
    margin: 1.25rem 0;
  }
  .checkout-description {
    font-size: 0.9rem;
    line-height: 1.7;
  }
  .checkout-overlay .primary {
    width: 100%;
    margin-top: 1.5rem;
    background: var(--orange);
    color: var(--ink);
  }
  .checkout-overlay .primary:hover {
    background: var(--ink);
    color: white;
  }
  .transfer-card {
    scroll-margin-top: 1.5rem;
  }
  h2 {
    font-size: clamp(1.85rem, 3vw, 2.7rem);
    line-height: 1;
    margin: 0.9rem 0 1rem;
    letter-spacing: -0.045em;
  }
  .muted {
    color: #666;
    line-height: 1.8;
  }
  .checkout-content > .muted {
    font-size: 0.85rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--line);
  }
  fieldset {
    border: 0;
    padding: 0;
    margin: 1.5rem 0 0;
    min-width: 0;
  }
  legend {
    font-weight: 700;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    margin-bottom: 0.75rem;
  }
  .amounts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
  }
  .amounts button {
    background: white;
    border: 1px solid #999;
    min-height: 52px;
    font-weight: 600;
    cursor: pointer;
  }
  .amounts button.selected {
    border-color: var(--ink);
    background: var(--orange);
    color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--ink);
  }
  .amounts button:hover {
    border-color: var(--ink);
    background: var(--paper);
  }
  .amounts button.selected:hover {
    background: var(--orange);
  }
  label {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    margin: 1.2rem 0 0.5rem;
  }
  .optional {
    color: #777;
    font-weight: 400;
  }
  input:not([type="checkbox"]) {
    width: 100%;
    min-height: 50px;
    border: 1px solid #999;
    padding: 0.75rem 0.8rem;
    background: white;
    font: inherit;
    font-size: 0.95rem;
  }
  input::placeholder {
    color: #777;
  }
  input:focus-visible,
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid #a85c00;
    outline-offset: 3px;
  }
  input[type="checkbox"] {
    accent-color: var(--ink);
    height: 18px;
    width: 18px;
    flex-shrink: 0;
  }
  .check,
  .custom-choice {
    display: flex;
    gap: 0.65rem;
    align-items: center;
    min-height: 32px;
    cursor: pointer;
  }
  .custom-choice {
    font-weight: 400;
    font-size: 0.8rem;
  }
  .field-note {
    font-size: 0.73rem;
    line-height: 1.8;
    color: #666;
    margin: 0.5rem 0;
  }
  .privacy-note {
    margin-top: 0.75rem;
  }
  .donate-button {
    width: 100%;
    margin-top: 1.25rem;
    font-size: 0.95rem;
    background: var(--orange);
    color: var(--ink);
  }
  .donate-button:hover {
    background: var(--ink);
    color: white;
  }
  .trust {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    text-align: center;
    font-size: 0.68rem;
    color: #666;
    margin-top: 1.1rem;
    flex-wrap: wrap;
  }
  .trust svg {
    height: 17px;
    width: 17px;
    stroke: currentColor;
    stroke-width: 1.7;
    fill: none;
  }
  .notice {
    padding: 1rem 0 0;
    border-top: 1px solid var(--line);
    font-size: 0.8rem;
    line-height: 1.7;
    margin-top: 1.25rem;
  }
  .error {
    color: #ad2626;
    margin-top: 1rem;
    font-size: 0.85rem;
  }
  fieldset:disabled {
    opacity: 0.6;
  }
  button:disabled {
    cursor: not-allowed;
  }
  .goal-card {
    background: var(--orange);
    padding: 1.5rem;
    border: 1px solid var(--ink);
    position: relative;
    min-width: 0;
  }
  .goal-card .eyebrow {
    padding-top: 1.1rem;
    border-top: 1px solid #00000040;
  }
  .goal-card h2 {
    font-size: clamp(2rem, 3.5vw, 3.4rem);
    max-width: 480px;
    margin: 1rem 0;
  }
  .goal-card > p:last-child {
    max-width: 420px;
    line-height: 1.8;
    font-size: 0.85rem;
  }
  .equipment-icons {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 1rem;
  }
  .equipment-icons svg {
    width: 60px;
    height: 60px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .transfer-card h2 {
    font-size: 1.75rem;
    margin: 0;
  }
  .opay-label {
    color: #006b57;
    font-weight: 700;
    font-size: 0.85rem;
  }
  .bank-card {
    background: var(--paper);
    border: 1px solid var(--line);
    padding: 1.25rem;
    margin-top: 1.5rem;
  }
  .bank-card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid var(--line);
  }
  .bank-card-top > span {
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .bank-card-top strong {
    color: #006b57;
    font-size: 1.1rem;
  }
  .account-number {
    font-family: var(--font-clash-grotesk);
    font-size: clamp(1.8rem, 4vw, 2.8rem);
    font-weight: 600;
    letter-spacing: -0.02em;
    margin-top: 1rem;
    user-select: all;
    overflow-wrap: anywhere;
  }
  .account-name {
    font-size: 0.8rem;
    margin: 0.15rem 0 1.25rem;
  }
  .copy-button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    background: transparent;
    padding: 0.75rem 0;
    border: 0;
    border-top: 1px solid var(--ink);
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
    min-height: 44px;
    text-align: left;
  }
  .copy-button:hover {
    color: #8a4b00;
  }
  .copy-button > svg {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
  }
  .receipt-note {
    font-size: 0.8rem;
    line-height: 1.8;
    margin: 1.2rem 0 0.7rem;
  }
  .contact-links {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .contact-links a {
    color: var(--ink);
    font-size: 0.75rem;
    text-decoration: underline;
    text-underline-offset: 4px;
    min-height: 36px;
    display: inline-flex;
    align-items: center;
  }
  .copy-feedback {
    font-size: 0.75rem;
    color: #376332;
    margin-top: 0.5rem;
  }
  .copy-feedback:empty {
    margin: 0;
  }
  .recognition-section {
    margin-top: 3.5rem;
  }
  .recognition-heading {
    padding: 1.5rem 0;
    border-top: 1px solid var(--ink);
  }
  .recognition-heading .eyebrow {
    color: #8a4b00;
  }
  .recognition-heading h2 {
    font-size: clamp(2.3rem, 4.5vw, 4.4rem);
    max-width: 800px;
  }
  .recognition-heading .muted {
    font-size: 0.85rem;
  }
  .supporter-grid {
    display: grid;
    border-top: 1px solid var(--line);
    border-left: 1px solid var(--line);
  }
  .supporter-grid .card {
    border: 0;
    border-right: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .supporter-grid h3 {
    font-size: 1.7rem;
    letter-spacing: -0.03em;
  }
  .supporter-list {
    list-style: none;
    padding: 0;
    margin: 1rem 0 0;
  }
  .supporter-list li {
    display: flex;
    gap: 0.7rem;
    align-items: flex-start;
    padding: 1rem 0;
    border-top: 1px solid var(--line);
    min-width: 0;
  }
  .rank {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    background: var(--paper);
    font-size: 0.8rem;
    font-weight: 700;
  }
  .rank.gold {
    background: #ffe69d;
  }
  .rank.silver {
    background: #e7e9ed;
  }
  .rank.bronze {
    background: #ead6c6;
  }
  .supporter-info {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
    flex: 1;
  }
  .supporter-info strong {
    font-size: 0.85rem;
    overflow-wrap: anywhere;
  }
  .empty {
    padding: 2rem 0;
    color: #666;
    font-size: 0.85rem;
    line-height: 1.8;
  }
  .recognition-note {
    color: #666;
    font-size: 0.73rem;
    line-height: 1.8;
    margin-top: 1rem;
  }
  .closing-line {
    padding: 3rem 0;
    margin-top: 3rem;
    border-top: 1px solid var(--ink);
    font-family: var(--font-clash-grotesk);
    font-size: clamp(2rem, 4vw, 3.6rem);
    line-height: 1.05;
    letter-spacing: -0.04em;
  }
  .closing-line strong {
    font-weight: 600;
    color: #8a4b00;
  }

  @media (min-width: 760px) {
    .campaign-masthead {
      padding-block: 1.5rem;
    }
    .campaign-hero {
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
      align-items: center;
    }
    .hero-copy {
      padding: 2.5rem 2rem;
    }
    .hero-art {
      border-top: 0;
      border-left: 1px solid var(--line);
    }
    .campaign-body {
      padding-top: 3rem;
    }
    .campaign-grid {
      grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
      gap: 1.5rem;
      align-items: start;
    }
    .donation-card {
      grid-column: 2;
      grid-row: 1 / span 2;
      position: sticky;
      top: 1.5rem;
    }
    .goal-card,
    .transfer-card {
      grid-column: 1;
    }
    .card,
    .goal-card {
      padding: 2rem;
    }
    .supporter-grid {
      grid-template-columns: 1fr 1fr;
    }
    .recognition-section {
      margin-top: 4.5rem;
    }
    .recognition-heading {
      padding-block: 2rem;
    }
  }

  @media (min-width: 1200px) {
    .hero-copy {
      padding: 3rem;
    }
    .campaign-grid {
      gap: 2rem;
    }
    .card,
    .goal-card {
      padding: 2.5rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .primary {
      transition: none;
    }
  }
</style>
