<script lang="ts">
    import Post from "$lib/Post.svelte";
    import Layout from "$lib/Layout.svelte";
    import Comments from "$lib/Comments.svelte";
    import PageTitle from "$lib/PageTitle.svelte";
    import { htmlExcerpt } from "$lib/Utils";
    
    export let data;
    
    // Most posts are untitled, so fall back to the start of the text
    $: postTitle = data.post.fm?.title || htmlExcerpt(data.post.html);
    $: page = postTitle
        ? `${data.post.feed.meta.title}: ${postTitle}`
        : data.post.feed.meta.title;
</script>

<PageTitle {page} />

<Layout bgText={data.feed.id}>
    <div class="outer-container">
        <div class="inner-container">
            <Post post={data.post} />
            <hr>
            <Comments pageID={data.post.url} />
        </div>
    </div>
</Layout>

<style lang="scss">
    .outer-container {
        display: flex;
        justify-content: center;
    }

    .inner-container {
        width: 100%;
        max-width: 600px;
    }
</style>