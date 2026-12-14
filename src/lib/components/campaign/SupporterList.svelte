<script lang="ts">
  import type { Recognition } from "$lib/campaign";
  import Badges from "./Badges.svelte";

  let { supporters, ranked = false }: { supporters: Recognition[]; ranked?: boolean } = $props();
</script>

{#snippet supporterRow(supporter: Recognition)}
  <li class:leading={ranked && supporter.rank === 1}>
    {#if ranked}<span class="rank"><span class="sr-only">Rank </span>{supporter.rank}</span>{/if}
    <div class="supporter">
      <strong>{supporter.name}</strong>
      <Badges {supporter} showMedal={!ranked} />
    </div>
  </li>
{/snippet}

{#if ranked}
  <ol role="list">
    {#each supporters as supporter (supporter.rank)}
      {@render supporterRow(supporter)}
    {/each}
  </ol>
{:else}
  <ul role="list">
    {#each supporters as supporter (supporter.id)}
      {@render supporterRow(supporter)}
    {/each}
  </ul>
{/if}

<style>
  ol, ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    align-items: flex-start;
    gap: .85rem;
    padding: .85rem 0;
    border-top: 1px solid color-mix(in srgb, var(--color-secondary) 16%, transparent);
  }
  .rank {
    display: grid;
    place-items: center;
    flex: 0 0 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--color-secondary);
    font: 600 1.25rem/1 var(--font-clash-grotesk);
    font-variant-numeric: tabular-nums;
  }
  .leading .rank {
    background: var(--color-accent);
  }
  .supporter {
    display: grid;
    gap: .35rem;
    min-width: 0;
  }
  strong {
    font-size: .95rem;
    overflow-wrap: anywhere;
  }
</style>
