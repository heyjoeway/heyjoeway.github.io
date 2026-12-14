<script lang="ts">
    import Layout from "$lib/Layout.svelte";
    import FeedHeader from "$lib/FeedHeader.svelte";
    import PageTitle from "$lib/PageTitle.svelte";
    
    export let data;
</script>

<PageTitle page="Feeds" />

<Layout>
    {#each data.feeds as feed}
        {#if !feed.meta.unlisted}
            <FeedHeader feed={feed} />
            <hr>
        {/if}
    {/each}
</Layout>