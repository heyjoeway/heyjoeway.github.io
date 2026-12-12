<!--
  This is only for code in articles, not the feed.
  And I'm gonna be honest, the only reason I'm doing this is to add a copy button.
-->

<script lang="ts">
    import { onMount } from "svelte";
    import { highlightCode } from "$lib/JSUtils.js";
    import Button from "$joeysvelte/Button.svelte";
    
    export let lang: string;
    export let code: string;
    
    // Only once mounted: the button needs JS, and this keeps it out of
    // prerendered pages and RSS, where it can't do anything
    let mounted = false;
    onMount(() => mounted = true);
</script>

<div class="code-container">
    {#if mounted}
    <div class="copy-button">
      <Button
        height="26px"
        copyOnClick={code}
      >
        📋
      </Button>
    </div>
    {/if}
    <pre><code>{@html highlightCode(code, lang)}</code></pre>
</div>

<style>
    .code-container {
        position: relative;
        margin-bottom: 1em;
    }
    
    .copy-button {
        position: absolute;
        top: 7px;
        right: 7px;
        height: 26px;
        overflow: hidden;
        z-index: 1;
    }
    
    pre {
      overflow: auto;
      padding-right: 32px; 
    }
</style>