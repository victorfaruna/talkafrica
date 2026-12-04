<script lang="ts">
  import { onMount } from "svelte";
  import {
    CAMPAIGN_SLUG,
    STORYTELLERS_FEATURE_PATH,
    campaignPath,
    money,
    progress,
    type PublicCampaign,
  } from "$lib/campaign";
  import Badges from "./campaign/Badges.svelte";

  let campaignData = $state<PublicCampaign | null>(null);
  let shareMessage = $state("");

  onMount(() => {
    let disposed = false;
    let refreshing = false;
    async function refresh() {
      if (document.hidden || refreshing) return;
      refreshing = true;
      try {
        const response = await fetch(`/api/campaigns/${CAMPAIGN_SLUG}`, {
          cache: "no-store",
        });
        if (response.ok && !disposed) campaignData = await response.json();
      } catch {
        /* The campaign and its links remain available offline. */
      } finally {
        refreshing = false;
      }
    }
    void refresh();
    const timer = setInterval(refresh, 20000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  });

  async function shareCampaign() {
    const link = `${window.location.origin}${STORYTELLERS_FEATURE_PATH}`;
    try {
      await navigator.clipboard.writeText(link);
      shareMessage = "Campaign link copied. Pass it on.";
    } catch {
      shareMessage = `Share this link: ${link}`;
    }
  }
</script>

<section
  id="equip-the-story-tellers"
  class="storytellers"
  aria-labelledby="storytellers-heading"
>
  <div class="print-band" aria-hidden="true"></div>
  <div class="poster">
    <div class="poster-topline">
      <p>
        <span class="tiny-sun" aria-hidden="true">✳</span> TALKAFRIKA COMMUNITY
        POWER
      </p>
      <a href={STORYTELLERS_FEATURE_PATH} class="feature-link"
        >EQUIP THE STORY TELLERS <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
          ><path
            d="m10 14 4-4m-6 2-2 2a4 4 0 0 0 6 6l3-3m-3-5 2-2a4 4 0 0 1 6 6l-3 3"
            stroke-width="2"
            stroke-linecap="round"
          /></svg
        ></a
      >
    </div>

    <div class="poster-grid">
      <div class="poster-copy">
        <p class="overline">Be part of the change.</p>
        <h2 id="storytellers-heading">
          <span class="equip-line">Equip the</span><span class="story-line"
            >Story</span
          ><span class="tellers-line"
            >Tellers<span class="full-stop">.</span></span
          >
        </h2>
        <p class="pidgin-line">Na our stories. Na our future.</p>
        <p class="campaign-description">
          Big ideas. Real voices. Just missing the gear. Help young Nigerian
          creators get the <strong>tripods and lapel microphones</strong> to bring
          their stories to life.
        </p>
        <div class="campaign-actions">
          <a href={`${campaignPath()}#donation-form`} class="donate-link"
            ><svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
              ><path
                d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"
                stroke-width="1.8"
                stroke-linejoin="round"
              /></svg
            > Donate now</a
          >
          <button type="button" class="share-link" onclick={shareCampaign}
            >Spread the word<svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
              ><circle cx="18" cy="5" r="3" /><circle
                cx="6"
                cy="12"
                r="3"
              /><circle cx="18" cy="19" r="3" /><path
                d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"
                stroke-width="1.8"
              /></svg
            ></button
          >
        </div>
        <p class="gift-note">
          Your <strong>₦1,000 – upward</strong> can make a difference.
        </p>
        <p class="share-message" aria-live="polite">{shareMessage}</p>
      </div>

      <div class="creative-collage">
        <div class="sun-disc" aria-hidden="true"></div>
        <div class="dot-field" aria-hidden="true"></div>
        <div class="pledge-star">
          <span>SMALL GIFT.<br /><strong>₦1,000</strong>BIG STORY.</span>
        </div>
        <figure class="community-photo">
          <img
            src="/media/emergence/photos/emergence-17.jpg"
            alt="Young Nigerian creatives together at TalkAfrika's Emergence hangout in Lagos"
            width="810"
            height="1080"
            loading="lazy"
          />
          <figcaption>OUR PEOPLE. OUR POSSIBILITIES.</figcaption>
        </figure>
        <figure class="voice-photo">
          <img
            src="/media/emergence/photos/emergence-04.jpg"
            alt="A member of the TalkAfrika community sharing his voice at Emergence"
            width="810"
            height="1080"
            loading="lazy"
          />
          <figcaption>THE NEXT VOICE IS HERE.</figcaption>
        </figure>
        <div class="gear-sticker tripod-sticker">
          <svg viewBox="0 0 100 100" aria-hidden="true"
            ><rect x="32" y="14" width="36" height="25" rx="2" /><circle
              cx="50"
              cy="26"
              r="7"
            /><path
              d="M42 14v-5h16v5M50 39v14m0 0L20 92m30-39 30 39M50 53v39"
            /></svg
          ><span>A STEADY SHOT.</span>
        </div>
        <div class="gear-sticker mic-sticker">
          <svg viewBox="0 0 80 100" aria-hidden="true"
            ><rect x="28" y="7" width="24" height="47" rx="12" /><path
              d="M19 38v7a21 21 0 0 0 42 0v-7M40 66v19m-13 0h26M34 20h12m-12 9h12"
            /></svg
          ><span>A CLEAR VOICE.</span>
        </div>
        <p class="collage-caption">
          Made in Naija.<br /><span>Heard everywhere.</span>
        </p>
        <svg
          class="hand-drawn-star"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          ><path
            d="m45 5 4 31L75 8 60 42l35-3-31 17 28 24-36-13-6 30-8-31-34 13 26-24L4 38l35 3Z"
            stroke="currentColor"
            stroke-width="3"
            stroke-linejoin="round"
          /></svg
        >
      </div>
    </div>
  </div>

  <div class="rally-strip" aria-hidden="true">
    <div>
      <span>NIGERIAN VOICES</span><b>✳</b><span>BIG IDEAS</span><b>✳</b><span
        >OUR STORIES</span
      ><b>✳</b><span>OUR FUTURE</span><b>✳</b><span>NIGERIAN VOICES</span><b
        >✳</b
      ><span>BIG IDEAS</span><b>✳</b><span>OUR STORIES</span><b>✳</b><span
        >OUR FUTURE</span
      ><b>✳</b>
    </div>
  </div>

  <div class="community-progress">
    <div class="progress-inner">
      <div class="progress-intro">
        <p class="overline">The community makes it happen.</p>
        <h3>Small gifts.<br /><span>Big possibilities.</span></h3>
      </div>
      <div class="progress-and-supporters">
        {#if campaignData}
          <div class="progress-numbers">
            <p>
              <strong>{money(campaignData.campaign.raised)}</strong>
              <span
                >raised{#if campaignData.campaign.goal_amount}
                  of {money(campaignData.campaign.goal_amount)}{:else}
                  so far{/if}</span
              >
            </p>
            <span class="supporter-count"
              >{campaignData.campaign.donor_count}
              {campaignData.campaign.donor_count === 1
                ? "supporter"
                : "supporters"}</span
            >
          </div>
          <div
            class="progress-track"
            role="progressbar"
            aria-label="Equip The Story Tellers campaign progress"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.min(100, progress(campaignData.campaign))}
          >
            <span
              style:width={`${Math.min(100, progress(campaignData.campaign))}%`}
            ></span>
          </div>
          <div class="progress-footnote">
            <span
              >{campaignData.campaign.goal_amount
                ? `${progress(campaignData.campaign)}% of the goal`
                : "Every confirmed gift counts."}</span
            ><a href={campaignPath()}>See the campaign &amp; supporters</a>
          </div>
          {#if campaignData.top.length}<div class="mini-supporters">
              <p>Big love to the people showing up.</p>
              {#each campaignData.top.slice(0, 3) as supporter}<div>
                  <strong>{supporter.name}</strong><Badges
                    {supporter}
                    compact
                  />{#if supporter.amount !== null}<span
                      >{money(supporter.amount)}</span
                    >{/if}
                </div>{/each}
            </div>{/if}
        {:else}<p class="loading-progress">
            Their next chapter starts with us.
          </p>
          <a class="loading-link" href={campaignPath()}
            >See campaign progress &amp; supporters</a
          >{/if}
      </div>
    </div>
  </div>
  <div class="print-band" aria-hidden="true"></div>
</section>

<style>
  .storytellers {
    --poster-orange: #ff970c;
    --poster-yellow: #ffdb43;
    --poster-black: #161613;
    background: var(--poster-orange);
    color: var(--poster-black);
    position: relative;
    isolation: isolate;
    overflow: hidden;
    scroll-margin-top: 0;
  }
  .print-band {
    height: 25px;
    background: var(--poster-black) url("/images/storytellers-print.svg")
      repeat-x center;
    background-size: auto 25px;
  }
  .poster {
    max-width: 1450px;
    margin: auto;
    padding: 2rem clamp(1.25rem, 5vw, 5rem) 2.5rem;
    position: relative;
  }
  .poster::before {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.12;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath fill='%23000' filter='url(%23n)' opacity='.65' d='M0 0h160v160H0z'/%3E%3C/svg%3E");
  }
  .poster-topline {
    display: flex;
    gap: 1rem;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #16161355;
    padding-bottom: 1.25rem;
    position: relative;
    z-index: 1;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.13em;
  }
  .poster-topline > p,
  .feature-link {
    display: flex;
    align-items: center;
    gap: 0.7rem;
  }
  .tiny-sun {
    font-size: 1.75rem;
    line-height: 1;
  }
  .feature-link {
    text-decoration: underline;
    text-underline-offset: 5px;
    font-size: 0.66rem;
  }
  .feature-link svg {
    width: 17px;
    height: 17px;
    flex-shrink: 0;
  }
  .poster-grid {
    display: grid;
    gap: 2.5rem;
    position: relative;
    padding-top: 2.5rem;
  }
  .poster-copy {
    position: relative;
    z-index: 3;
    min-width: 0;
  }
  .overline {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.5;
  }
  h2 {
    font-family: var(--font-clash-grotesk);
    font-size: clamp(4.4rem, 8.6vw, 8rem);
    font-weight: 700;
    line-height: 0.83;
    letter-spacing: -0.055em;
    text-transform: uppercase;
    margin: 1.25rem 0 1.75rem;
    width: max-content;
    max-width: 100%;
  }
  h2 > span {
    display: block;
  }
  .equip-line {
    font-size: 0.62em;
    letter-spacing: -0.045em;
    margin-bottom: 0.2em;
  }
  .story-line {
    color: var(--poster-yellow);
    background: var(--poster-black);
    padding: 0.01em 0.13em 0.07em 0.08em;
    transform: rotate(-3deg);
    width: max-content;
    box-shadow: 5px 5px 0 #fff8df;
    margin: 0.04em 0 0.13em;
  }
  .tellers-line {
    white-space: nowrap;
  }
  .full-stop {
    color: #fff8df;
  }
  .pidgin-line {
    font-family: Georgia, serif;
    font-style: italic;
    font-size: clamp(1.3rem, 2vw, 1.7rem);
    letter-spacing: -0.04em;
    margin-bottom: 1.15rem;
  }
  .campaign-description {
    font-size: 1rem;
    line-height: 1.8;
    max-width: 440px;
  }
  .campaign-description strong {
    font-weight: 700;
  }
  .campaign-actions {
    display: flex;
    gap: 1.2rem;
    align-items: center;
    flex-wrap: wrap;
    margin-top: 1.6rem;
  }
  .donate-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.7rem;
    padding: 1rem 1.7rem;
    min-height: 56px;
    background: var(--poster-black);
    color: #fff8df;
    font-weight: 700;
    font-size: 1rem;
    box-shadow: 5px 5px 0 var(--poster-yellow);
    transition:
      transform 0.2s,
      box-shadow 0.2s;
  }
  .donate-link svg {
    width: 22px;
    height: 22px;
  }
  .donate-link:hover {
    transform: translate(2px, 2px);
    box-shadow: 3px 3px 0 var(--poster-yellow);
  }
  .share-link {
    display: inline-flex;
    gap: 0.5rem;
    align-items: center;
    background: none;
    border: 0;
    border-bottom: 1px solid currentColor;
    padding: 0.7rem 0;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    min-height: 44px;
  }
  .share-link svg {
    height: 17px;
    width: 17px;
  }
  .gift-note {
    font-size: 0.78rem;
    line-height: 1.7;
    margin-top: 1.2rem;
  }
  .share-message {
    font-size: 0.8rem;
    line-height: 1.6;
    min-height: 1.6em;
    margin-top: 0.35rem;
    overflow-wrap: anywhere;
  }
  .creative-collage {
    position: relative;
    min-width: 0;
    height: 540px;
    align-self: center;
    margin: 0 0.5rem;
    isolation: isolate;
  }
  .sun-disc {
    position: absolute;
    width: 95%;
    aspect-ratio: 1;
    border: 1px solid #16161366;
    inset: 7% 0 auto auto;
    border-radius: 50% !important;
    background: var(--poster-yellow);
    z-index: -2;
  }
  .sun-disc::after {
    content: "";
    position: absolute;
    inset: 5%;
    border: 1px solid #16161355;
    border-radius: 50% !important;
  }
  .dot-field {
    position: absolute;
    right: -4%;
    bottom: 0;
    width: 34%;
    height: 55%;
    background-image: radial-gradient(
      var(--poster-black) 1.8px,
      transparent 2px
    );
    background-size: 12px 12px;
    transform: rotate(12deg);
    z-index: -1;
  }
  .community-photo {
    position: absolute;
    margin: 0;
    width: 73%;
    height: 80%;
    right: 0;
    top: 7%;
    padding: 9px 9px 0;
    background: #fff9e8;
    transform: rotate(6deg);
    box-shadow: 9px 12px 0 #161613;
    z-index: 1;
  }
  .community-photo img,
  .voice-photo img {
    width: 100%;
    height: calc(100% - 34px);
    object-fit: cover;
    object-position: center 58%;
    display: block;
  }
  .community-photo figcaption,
  .voice-photo figcaption {
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    white-space: nowrap;
  }
  .voice-photo {
    position: absolute;
    width: 43%;
    height: 52%;
    margin: 0;
    left: 0;
    bottom: 1%;
    padding: 7px 7px 0;
    background: #fff9e8;
    transform: rotate(-9deg);
    box-shadow: 5px 7px 0 #161613;
    z-index: 3;
  }
  .voice-photo img {
    object-position: 61% 53%;
    filter: grayscale(1);
  }
  .voice-photo figcaption {
    font-size: 0.53rem;
    letter-spacing: 0.04em;
  }
  .pledge-star {
    width: 160px;
    height: 160px;
    display: grid;
    place-items: center;
    position: absolute;
    left: -2%;
    top: 0;
    z-index: 5;
    transform: rotate(-13deg);
  }
  .pledge-star::before,
  .pledge-star::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--poster-black);
    clip-path: polygon(
      50% 0%,
      59% 13%,
      75% 7%,
      77% 23%,
      93% 25%,
      87% 41%,
      100% 50%,
      87% 59%,
      93% 75%,
      77% 77%,
      75% 93%,
      59% 87%,
      50% 100%,
      41% 87%,
      25% 93%,
      23% 77%,
      7% 75%,
      13% 59%,
      0% 50%,
      13% 41%,
      7% 25%,
      23% 23%,
      25% 7%,
      41% 13%
    );
  }
  .pledge-star::after {
    inset: 3px;
    background: var(--poster-yellow);
  }
  .pledge-star > span {
    font-size: 0.6rem;
    font-weight: 800;
    text-align: center;
    line-height: 1.8;
    position: relative;
    z-index: 1;
  }
  .pledge-star strong {
    font-family: var(--font-clash-grotesk);
    font-size: 2.1rem;
    line-height: 1.15;
    letter-spacing: -0.045em;
    display: block;
  }
  .gear-sticker {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    border: 2px solid var(--poster-black);
    padding: 0.35rem 0.65rem;
    font-size: 0.62rem;
    font-weight: 800;
    white-space: nowrap;
    box-shadow: 4px 4px 0 var(--poster-black);
    z-index: 4;
  }
  .gear-sticker svg {
    height: 48px;
    width: 44px;
    stroke: currentColor;
    stroke-width: 2.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
  }
  .tripod-sticker {
    right: -4%;
    bottom: 24%;
    background: var(--poster-yellow);
    transform: rotate(8deg);
  }
  .mic-sticker {
    right: 0;
    bottom: 11%;
    background: #fff9e8;
    transform: rotate(-5deg);
  }
  .mic-sticker svg {
    height: 42px;
    width: 35px;
  }
  .collage-caption {
    position: absolute;
    right: 1%;
    bottom: -6%;
    font-family: Georgia, serif;
    font-size: 1.4rem;
    font-style: italic;
    line-height: 1.15;
    transform: rotate(-5deg);
    text-align: right;
    z-index: 4;
    background: var(--poster-yellow);
    padding: 0.15em 0.25em;
  }
  .collage-caption > span {
    font-weight: 700;
  }
  .hand-drawn-star {
    position: absolute;
    right: -3%;
    top: -5%;
    height: 70px;
    width: 70px;
    z-index: 3;
    transform: rotate(12deg);
  }
  .rally-strip {
    border-top: 2px solid var(--poster-black);
    border-bottom: 2px solid var(--poster-black);
    background: var(--poster-yellow);
    overflow: hidden;
    padding: 0.8rem 0;
    position: relative;
    z-index: 4;
  }
  .rally-strip > div {
    display: flex;
    align-items: center;
    gap: 2rem;
    width: max-content;
    animation: rally 35s linear infinite;
  }
  .rally-strip span {
    font-family: var(--font-clash-grotesk);
    font-weight: 700;
    font-size: 1.15rem;
    letter-spacing: -0.025em;
  }
  .rally-strip b {
    font-size: 1.5rem;
    line-height: 1;
  }
  @keyframes rally {
    to {
      transform: translateX(-50%);
    }
  }
  .community-progress {
    background: var(--poster-black);
    color: #fff9e8;
  }
  .progress-inner {
    display: grid;
    gap: 1.8rem;
    max-width: 1450px;
    margin: auto;
    padding: 2.5rem clamp(1.25rem, 5vw, 5rem);
  }
  .progress-intro .overline {
    color: var(--poster-yellow);
    font-size: 0.65rem;
  }
  .progress-intro h3 {
    font-family: var(--font-clash-grotesk);
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: -0.03em;
    margin-top: 0.7rem;
  }
  .progress-intro h3 span {
    color: var(--poster-yellow);
  }
  .progress-and-supporters {
    min-width: 0;
    align-self: center;
  }
  .progress-numbers {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .progress-numbers strong {
    font-family: var(--font-clash-grotesk);
    font-size: 2rem;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .progress-numbers p > span,
  .supporter-count {
    font-size: 0.8rem;
    color: #fff9e8b3;
  }
  .progress-track {
    height: 7px;
    background: #fff9e82b;
    margin: 1rem 0 0.7rem;
    overflow: hidden;
  }
  .progress-track > span {
    display: block;
    height: 100%;
    background: var(--poster-yellow);
    transition: width 0.4s;
  }
  .progress-footnote {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    font-size: 0.75rem;
    color: #fff9e8a6;
  }
  .progress-footnote a {
    color: var(--poster-yellow);
    text-decoration: underline;
    text-underline-offset: 4px;
    min-height: 32px;
    display: inline-flex;
    align-items: center;
  }
  .mini-supporters {
    border-top: 1px solid #fff9e82b;
    margin-top: 1rem;
    padding-top: 1rem;
    font-size: 0.78rem;
  }
  .mini-supporters > p {
    color: #fff9e899;
    margin-bottom: 0.7rem;
  }
  .mini-supporters > div {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
    margin-top: 0.5rem;
  }
  .mini-supporters > div > span {
    color: var(--poster-yellow);
  }
  .loading-progress {
    font-size: 1.1rem;
    font-weight: 500;
    margin-bottom: 0.7rem;
  }
  .loading-link {
    color: var(--poster-yellow);
    text-decoration: underline;
    font-size: 0.85rem;
    text-underline-offset: 4px;
  }
  a:focus-visible,
  button:focus-visible {
    outline: 3px solid #fff9e8;
    outline-offset: 5px;
  }
  .community-progress a:focus-visible {
    outline-color: var(--poster-yellow);
  }
  @media (min-width: 760px) {
    .poster {
      padding-top: 1.7rem;
      padding-bottom: 3.5rem;
    }
    .poster-grid {
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      padding-top: 3.5rem;
    }
    .creative-collage {
      height: 540px;
    }
    .poster-copy {
      padding-bottom: 0.5rem;
    }
    .progress-inner {
      grid-template-columns: 0.8fr 1.2fr;
      align-items: center;
      gap: 3rem;
    }
    .poster-topline {
      font-size: 0.7rem;
    }
    .feature-link {
      font-size: 0.65rem;
    }
  }
  @media (min-width: 1150px) {
    .poster-grid {
      gap: 4.5rem;
    }
    .creative-collage {
      height: 620px;
    }
    .community-photo {
      height: 77%;
      width: 76%;
      top: 6%;
    }
    .voice-photo {
      height: 50%;
      width: 43%;
      bottom: 0;
    }
    .pledge-star {
      width: 180px;
      height: 180px;
      left: -9%;
    }
    .pledge-star strong {
      font-size: 2.3rem;
    }
    .pledge-star > span {
      font-size: 0.68rem;
    }
    .gear-sticker {
      font-size: 0.7rem;
    }
    .collage-caption {
      bottom: -5%;
      font-size: 1.7rem;
    }
    .community-photo figcaption {
      font-size: 0.64rem;
    }
    .poster-copy {
      padding-left: 0.3rem;
    }
  }
  @media (max-width: 759px) {
    .poster-topline {
      font-size: 0.62rem;
    }
    .feature-link {
      font-size: 0.58rem;
      max-width: 145px;
      text-align: right;
      line-height: 1.6;
      gap: 0.4rem;
    }
    .poster-topline > p {
      max-width: 170px;
      line-height: 1.6;
      gap: 0.4rem;
    }
    .tiny-sun {
      font-size: 1.6rem;
    }
    .poster-grid {
      gap: 1rem;
    }
    .poster-copy {
      max-width: 540px;
    }
    .creative-collage {
      width: min(100% - 1rem, 440px);
      justify-self: center;
      height: 500px;
      margin: 1rem 0.7rem 2rem;
    }
    .collage-caption {
      bottom: -6%;
    }
    .poster h2 {
      font-size: clamp(4.2rem, 16vw, 7.2rem);
    }
    .share-message {
      min-height: 0;
    }
    .poster .campaign-actions {
      gap: 1rem;
    }
    .poster .donate-link {
      padding: 1rem 1.35rem;
    }
    .community-photo {
      top: 8%;
    }
    .gear-sticker {
      right: -4%;
    }
    .pledge-star {
      width: 145px;
      height: 145px;
      left: -4%;
      top: 0;
    }
    .pledge-star strong {
      font-size: 1.9rem;
    }
    .hand-drawn-star {
      right: -3%;
      top: -1%;
      height: 56px;
      width: 56px;
    }
    .poster {
      padding-bottom: 1.5rem;
    }
    .progress-intro h3 br {
      display: none;
    }
    .progress-intro h3 span {
      margin-left: 0.2em;
    }
    .progress-inner {
      gap: 1.6rem;
    }
  }
  @media (max-width: 380px) {
    .creative-collage {
      height: 420px;
    }
    .pledge-star {
      width: 125px;
      height: 125px;
    }
    .pledge-star strong {
      font-size: 1.6rem;
    }
    .pledge-star > span {
      font-size: 0.5rem;
    }
    .community-photo figcaption {
      font-size: 0.48rem;
    }
    .voice-photo figcaption {
      font-size: 0.4rem;
    }
    .gear-sticker {
      font-size: 0.53rem;
      padding: 0.25rem 0.4rem;
    }
    .gear-sticker svg {
      width: 30px;
      height: 35px;
    }
    .collage-caption {
      font-size: 1.2rem;
    }
    .poster .campaign-actions {
      gap: 0.8rem;
    }
    .share-link {
      font-size: 0.8rem;
    }
    .poster .donate-link {
      font-size: 0.9rem;
      padding: 0.85rem 1.05rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rally-strip > div {
      animation: none;
    }
    .donate-link,
    .progress-track > span {
      transition: none;
    }
  }
</style>
