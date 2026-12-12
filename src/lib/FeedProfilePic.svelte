<script lang="ts">
    import type { Feed } from "./Feed";
    import Image from "./Image.svelte";
    import { styleObjToStr } from "./Utils";

    export let size: string;
    export let feed: Feed;
</script>

<div style={styleObjToStr({
    width: size,
    height: size
})}>
    {#if feed.pfp}
        <Image width={size} height={size} src={feed.pfp} enableLightbox={false} />
    {/if}
</div>