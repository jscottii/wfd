<script>
  // A photo of an ingredient, or a simple icon when there isn't one.
  import { picName, picUrl, emojiFor, loadFoodPics } from '../lib/foodpic.svelte.js';
  let { name, cat = '', size = 36, big = false } = $props();
  loadFoodPics();
  let failed = $state('');
  let n = $derived(picName(name));
  let src = $derived(picUrl(n, !big));
</script>

{#if src && failed !== src}
  <img {src} alt={n} width={size} height={size} loading="lazy" style:width="{size}px" style:height="{size}px" class="fpic" onerror={() => (failed = src)} />
{:else}
  <span class="fpic emo" style:width="{size}px" style:height="{size}px" style:font-size="{Math.round(size * 0.55)}px" aria-hidden="true">{emojiFor(cat, name)}</span>
{/if}

<style>
  .fpic { object-fit: contain; border-radius: 8px; background: #fff; flex: none; display: inline-grid; place-items: center; }
  .emo { background: var(--soft, #f3f6fb); }
</style>
