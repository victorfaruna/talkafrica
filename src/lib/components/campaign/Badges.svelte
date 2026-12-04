<script lang="ts">
    import type { Recognition } from '$lib/campaign';
    let { supporter, compact = false }: { supporter: Recognition; compact?: boolean } = $props();
</script>
<span class="badges" class:compact>
    {#if supporter.medal}<span class="badge medal {supporter.medal}">Top Supporter{compact ? '' : ` · ${supporter.medal}`}</span>{/if}
    {#if supporter.founding}<span class="badge">Founding Supporter</span>{/if}
    {#if supporter.tier}<span class="badge tier">{supporter.tier}</span>{/if}
    {#if supporter.just_donated}<span class="badge fresh">Just donated</span>{/if}
</span>
<style>
    .badges{display:inline-flex;flex-wrap:wrap;gap:.35rem}.badge{display:inline-flex;align-items:center;border:1px solid #efd6a9;border-radius:4px;padding:.18rem .45rem;font-size:.75rem;font-weight:600;line-height:1.4;background:#fff9eb;color:#744500}.tier{background:#fff0dd;color:#8c4000;border-color:#ffd6a8}.gold{background:#ffdc73;color:#533700;border-color:#e5b937}.silver{background:#edf0f4;color:#444b57;border-color:#ccd1db}.bronze{background:#f4dfd1;color:#734a2e;border-color:#d6b59f}.fresh{background:#f0f9ed;color:#3a612c;border-color:#d4e7cc}.compact .badge{font-size:.75rem}
</style>
