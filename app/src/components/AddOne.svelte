<script>
  // Put one recipe on one day of this week, without planning the whole week.
  import { app, addToWeek, recipeById, toast, suggestMeal, suggestionsFor } from '../lib/db.svelte.js';
  // suggest: instead of changing the week, suggest it for that day and meal; the rest of the house can upvote it
  let { r, suggest = false, onclose } = $props();
  const SLOTS = [['breakfast', '🍳 Breakfast'], ['lunch', '🥪 Lunch'], ['dinner', '🍽️ Dinner']];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const when = /breakfast/i.test(r.when || '') ? 'breakfast' : 'dinner';
  let slot = $state(when), busy = $state(-1);
  // dates for this plan's week (or this week), and which days are already past
  const start = (() => { const w = app.plan.weekOf; if (w) { const [y, m, d] = w.split('-').map(Number); return new Date(y, m - 1, d, 12); } const x = new Date(); if ([0, 6].includes(x.getDay())) x.setDate(x.getDate() + 2); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; })();
  const dateOf = (i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = (app.plan.days?.length ? app.plan.days.map((d) => d.day) : DAYS);
  const there = (i) => { const id = app.plan.days?.[i]?.[slot]; return id ? recipeById(id)?.title || '' : ''; };
  async function put(i) {
    busy = i;
    try {
      if (suggest) { await suggestMeal(r.id, days[i], slot); toast(`✓ Suggested for ${days[i]} ${slot}. Everyone can upvote it on Plan.`); }
      else { await addToWeek(r.id, i, slot); toast(`✓ ${r.title} on ${days[i]} ${slot}`); }
      onclose();
    } catch (e) { toast(e.message); }
    busy = -1;
  }
</script>

<div class="sheet-back" role="presentation" onclick={onclose}></div>
<div class="sheet addone" role="dialog" aria-label="Add {r.title} to a day">
  <div class="spread"><h3 style="margin:0">{suggest ? '💡 Suggest for a day' : 'Add to a day'}</h3><button class="quiet" onclick={onclose} aria-label="Close">✕</button></div>
  <p class="small muted" style="margin:2px 0 8px"><b>{r.title}</b>. {suggest ? 'Pick the day and meal you’d like it for. It shows on that spot in Plan so the house can upvote it.' : 'Just this one meal; the rest of the week stays as it is.'}</p>
  <div class="seg" style="width:100%;margin-bottom:8px">{#each SLOTS as [k, label]}<button class:on={slot === k} onclick={() => (slot = k)} style="flex:1">{label}</button>{/each}</div>
  <div class="dlist">
    {#each days as d, i}
      {@const past = dateOf(i) < today}
      <button class="dbtn ghost" class:taken={!!there(i)} disabled={busy >= 0 || past} onclick={() => put(i)}>
        <span><b>{d}</b> <span class="small muted">{dateOf(i).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></span>
        <span class="small">{#if busy === i}<span class="spinner"></span>{:else if past}past{:else if suggest && suggestionsFor(days[i], slot).length}💡 {suggestionsFor(days[i], slot).length} suggested{:else if there(i)}{suggest ? `now: ${there(i)}` : `replaces ${there(i)}`}{:else}<span class="open">＋ open</span>{/if}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .addone { max-height: 80vh; overflow: auto; width: min(420px, calc(100vw - 24px)); }
  .dlist { display: grid; gap: 6px; }
  .dbtn { display: flex; justify-content: space-between; align-items: center; gap: 8px; text-align: left; padding: 10px 12px; font-weight: 400; }
  .dbtn .open { color: var(--good, #2e7d32); font-weight: 600; } .dbtn.taken .small { color: #8a4b00; }
  .dbtn .small { max-width: 55%; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
