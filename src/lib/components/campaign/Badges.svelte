<script lang="ts">
    import type { Recognition } from '$lib/campaign';
    let { supporter, showMedal = true }: { supporter: Recognition; showMedal?: boolean } = $props();
</script>
{#if (showMedal && supporter.medal) || supporter.founding || supporter.tier || supporter.just_donated}
    <span class="badges">
        {#if showMedal && supporter.medal}<span class="badge accent">Top Supporter</span>{/if}
        {#if supporter.founding}<span class="badge accent">Founding Supporter</span>{/if}
        {#if supporter.tier}<span class="badge">{supporter.tier}</span>{/if}
        {#if supporter.just_donated}<span class="badge">Just donated</span>{/if}
    </span>
{/if}
<style>
    .badges {
        display: flex;
        flex-wrap: wrap;
        gap: .35rem;
    }
    .badge {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--color-secondary);
        padding: .18rem .45rem;
        color: var(--color-secondary);
        background: var(--color-primary);
        font-size: .7rem;
        font-weight: 600;
        line-height: 1.4;
    }
    .accent {
        background: var(--color-accent);
    }
</style>
