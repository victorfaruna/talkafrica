<script lang="ts">
    import CampaignPage from '$lib/components/campaign/CampaignPage.svelte';
    let { data } = $props();
</script>
<CampaignPage {data} />
