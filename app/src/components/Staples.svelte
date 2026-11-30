<script>
  // Your staples: what the household buys every week. They go on each week's list on their own
  // (a meal that needs more still wins), and come back the next week after you buy them.
  import { app, staples, addStaples, setStaple, itemById, toast } from '../lib/db.svelte.js';
  import { trip } from '../lib/trip.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import { completions } from '../lib/foodcats.js';
  import { loadIngredients } from '../lib/fuzzy.js';
  let open = $state(false), text = $state(''), busy = $state(false), input = $state(null);
  let list = $derived(Object.entries(staples()).map(([id, n]) => ({ it: itemById(id), n })).filter((x) => x.it).sort((a, b) => a.it.name.localeCompare(b.it.name)));
  let names = $state([]);
  loadIngredients().then((l) => (names = l || []));
  const lastPart = (t) => (String(t).split(/[\n,;]/).pop() || '').replace(/^\s*\d+\s*/, '').trim();
  let fills = $derived(lastPart(text) ? completions(lastPart(text), names, 6) : []);
  const pick = (n) => { const parts = text.split(/([\n,;])/); const last = parts.pop(); const lead = last.match(/^\s*\d+\s*/)?.[0] || ''; text = parts.join('') + lead + n + ', '; input?.focus(); };
  $effect(() => { if (ui.act === 'staple') { ui.act = ''; open = true; setTimeout(() => { document.querySelector('.staples')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); input?.focus(); }, 80); } });
  async function add(e) {
    e?.preventDefault(); if (!text.trim()) return;
    busy = true;
    try { const a = await addStaples(text); text = ''; trip.result = null; toast(`⭐ ${a.join(', ')} will be on every week's list`); } catch (x) { toast(x.message); }
    busy = false;
  }
  async function change(id, n) { try { await setStaple(id, n); trip.result = null; } catch (x) { toast(x.message); } }
</script>

<details class="card staples" bind:open>
  <summary><b>⭐ Staples</b> <span class="small muted">{list.length ? `${list.length} thing${list.length === 1 ? '' : 's'} you buy every week` : 'things you buy every week'}</span></summary>
  <p class="small muted" style="margin:6px 0 8px">Staples go on your list every week on their own, even without a meal plan. Buy them and they're back next week.</p>
  {#if list.length}
    <div class="srows">
      {#each list as x (x.it.id)}
        <div class="srow">
          <span class="grow">{x.it.name}</span>
          <button class="ghost" aria-label="One fewer {x.it.name}" onclick={() => change(x.it.id, x.n - 1)}>−</button>
          <b class="sn">{x.n}</b>
          <button class="ghost" aria-label="One more {x.it.name}" onclick={() => change(x.it.id, x.n + 1)}>+</button>
          <button class="quiet" aria-label="Stop buying {x.it.name} every week" onclick={() => change(x.it.id, 0)}>✕</button>
        </div>
      {/each}
    </div>
  {/if}
  <form class="row" style="gap:6px;margin-top:8px;flex-wrap:nowrap" onsubmit={add}>
    <input class="grow" bind:this={input} bind:value={text} placeholder="Add staples: 2 milk, eggs, bananas" autocomplete="off" />
    <button disabled={busy || !text.trim()}>{#if busy}<span class="spinner"></span>{/if} Add</button>
  </form>
  {#if fills.length}<div class="fills">{#each fills as n}<button type="button" class="chip" onclick={() => pick(n)}>{n}</button>{/each}</div>{/if}
</details>

<style>
  .staples summary { cursor: pointer; }
  .srows { display: grid; gap: 2px; }
  .srow { display: flex; align-items: center; gap: 6px; padding: 4px 0; border-top: 1px solid var(--line, #eee); }
  .srow button { padding: 4px 10px; }
  .sn { min-width: 1.5em; text-align: center; }
  .fills { display: flex; gap: 6px; overflow-x: auto; margin-top: 6px; scrollbar-width: none; } .fills .chip { flex: none; }
</style>
