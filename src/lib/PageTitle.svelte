<script lang="ts">
    // Sets the document title as "[page] - heyjoeway", or just "heyjoeway"
    // when no page is given. Use once per page.
    export let page: string | undefined = undefined;
</script>

<svelte:head>
    <title>{page ? `${page} - heyjoeway` : "heyjoeway"}</title>
</svelte:head>
