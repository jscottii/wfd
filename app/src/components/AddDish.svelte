<script>
  // Pick another dish for a meal: any recipe, or a special meal with its own list.
  import { app } from '../lib/db.svelte.js';
  import Dish from './Dish.svelte';
  // title: "Tuesday · dinner" · slot: which meal · exclude: values already in the meal · onpick(value): recipe id or "cart:<id>"
  let { title, slot = 'dinner', exclude = [], onpick, onclose } = $props();
  let q = $state('');
  let list = $derived.by(() => {
    const t = q.trim().toLowerCase(), bf = slot === 'breakfast';
    const ok = (r) => !exclude.includes(r.id) && (!t || r.title.toLowerCase().includes(t));
    const all = app.recipes.filter(ok);
    // sides and the right kind of meal first, then this week's picks, then the rest
    const score = (r) => (/side|salad|veg|rice|bread|soup/i.test(`${r.kind || ''} ${r.title}`) ? 2 : 0) + (bf === /breakfast/i.test(r.when || '') ? 1 : -3) + (r.active ? 1 : 0);
    return all.sort((a, b) => score(b) - score(a)).slice(0, 50);
  });
  let carts = $derived(app.carts.filter((c) => !exclude.includes('cart:' + c.id) && (!q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()))));
</script>

<div class="sheet-back" role="presentation" onclick={onclose}></div>
<div class="sheet adsheet" role="dialog" aria-label="Add a dish">
  <div class="spread"><h3 style="margin:0">Add a dish · {title}</h3><button class="quiet" aria-label="Close" onclick={onclose}>✕</button></div>
  <p class="small muted" style="margin:2px 0 6px">It goes next to what's already there. Good for a side, a salad or a second main.</p>
  <input type="search" bind:value={q} placeholder="Search your recipes" style="margin:4px 0 8px" />
  {#each list as r (r.id)}
    <button class="sheet-row" onclick={() => onpick(r.id)}><Dish {r} size={40} round={8} open={false} /><span class="grow"><b>{r.title}</b>{#if r.active}<br><span class="small muted">In this week's picks</span>{/if}</span></button>
  {/each}
  {#if carts.length}
    <p class="small muted" style="margin:10px 0 4px">Special meals</p>
    {#each carts as c (c.id)}
      <button class="sheet-row" onclick={() => onpick('cart:' + c.id)}><span style="font-size:24px">🎉</span><span class="grow"><b>{c.name}</b><br><span class="small muted">Special meal{c.people ? ` · ${c.people} people` : ''}</span></span></button>
    {/each}
  {/if}
  {#if !list.length && !carts.length}<p class="small muted">Nothing matches "{q}".</p>{/if}
</div>

<style>
  .adsheet { max-height: 75vh; overflow: auto; width: min(460px, calc(100vw - 24px)); }
</style>
