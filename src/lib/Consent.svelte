<script lang="ts">
    import { onMount } from 'svelte';
    import { persisted } from 'svelte-persisted-store';
    import Center from './Center.svelte';
    import Button from '$joeysvelte/Button.svelte';
    
    import type { Consentable } from "$lib/Consent";
    
    export let consentable: Consentable;
    
    let enable = persisted(`consent-${consentable.key}`, false);
    
    // Pages are prerendered, where consent is always unknown. Wait until
    // mounted to read it, so hydration matches the prerendered HTML.
    let mounted = false;
    onMount(() => mounted = true);
</script>

{#if mounted && $enable}
    <slot></slot>
{:else}
    <Center>
        <div class="message">{@html consentable.disabledMessage}</div>
        {#if mounted}
            <div class="message"><Button onClick={() => $enable = true}>{consentable.buttonMessage}</Button></div>
            <div class="message" style:text-align="center">{@html consentable.privacyMessage}</div>
        {:else}
            <!-- The button can't do anything without JS -->
            <noscript><div class="message" style:text-align="center"><slot name="noscript">This needs JavaScript.</slot></div></noscript>
        {/if}
    </Center>
{/if}

<style>
    .message {
        margin: 1em 0;
    }
</style>
