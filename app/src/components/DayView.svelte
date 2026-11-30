<script>
  // One day's meals, from the calendar. Swipe left for the next day, right for the day before (or use the arrows).
  import { planForWeek, planWeekStart, app, recipeById, setDayMeal, addDish, removeDish, dishesIn, toast } from '../lib/db.svelte.js';
  import RecipePicker from './RecipePicker.svelte';
  import { ui, openCart } from '../lib/ui.svelte.js';
  import { swipe } from '../lib/swipe.js';
  import Dish from './Dish.svelte';
  import MealFacts from './MealFacts.svelte';
  // date: 'YYYY-MM-DD' · onweek(startIso, isThisWeek): open that week to edit it · onclose: back to the calendar
  let { date, onweek, onclose, go } = $props();
  let cur = $state(date);
  const DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const mondayOf = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); };
  const thisMon = mondayOf(new Date());
  const shift = (n) => { const d = parse(cur); d.setDate(d.getDate() + n); cur = iso(d); };
  let info = $derived.by(() => {
    const d = parse(cur), start = mondayOf(d), name = DAYN[(d.getDay() + 6) % 7];
    const plan = start === planWeekStart() ? app.plan : app.weeks.find((w) => w.start === start);   // the current plan belongs to its own week
    const day = plan?.days?.find((x) => x.day === name) || null;
    const meals = ['breakfast', 'lunch', 'dinner', 'snack'].map((m) => {
      const v = day?.[m] || '';
      const cart = String(v).startsWith('cart:') ? app.carts.find((c) => c.id === v.slice(5)) || { id: v.slice(5), name: 'Project list' } : null;
      const more = (day?.[m + '_more'] || []).map((x) => (String(x).startsWith('cart:') ? { v: x, c: app.carts.find((c) => c.id === x.slice(5)) } : { v: x, r: recipeById(x) })).filter((x) => x.r || x.c);
      return { m, r: !cart && v ? recipeById(v) : null, side: day?.[m + '_side'] ? recipeById(day[m + '_side']) : null, cart, more, all: dishesIn(day, m) };
    }).filter((x) => x.r || x.cart || ['lunch', 'dinner'].includes(x.m));
    return { d, start, name, planned: !!plan, meals, people: day?.people };
  });
  const label = (d) => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const today = iso(new Date());
  // change one meal right here
  let editing = $state(''), q = $state(''), busy = $state(false);
  let choices = $derived.by(() => {
    if (!editing) return [];
    const bf = editing === 'breakfast', t = q.trim().toLowerCase();
    const fits = (r) => (bf ? /breakfast/i.test(r.when || '') : !/breakfast/i.test(r.when || '')) && (!t || r.title.toLowerCase().includes(t));
    const list = app.recipes.filter(fits);
    return [...list.filter((r) => r.active), ...list.filter((r) => !r.active)].slice(0, 40);
  });
  let adding = $state('');
  async function addIt(value) {
    try { await addDish(info.start, info.name, adding, value); } catch (e) { toast(e.message); }
  }
  async function dropIt(m, value) { try { await removeDish(info.start, info.name, m, value); } catch (e) { toast(e.message); } }
  // swipe a meal: left = off this day, right = off every day of that week
  async function offDay(m, v) { try { await removeDish(info.start, info.name, m, v); toast(`Took it off ${info.name} ${m}`); } catch (e) { toast(e.message); } }
  async function offWeek(v) {
    try {
      const days = planForWeek(info.start)?.days || [];
      for (const d of days) for (const m of ['breakfast', 'lunch', 'dinner', 'snack']) if (dishesIn(d, m).includes(v)) await removeDish(info.start, d.day, m, v);
      toast('Took it off the whole week');
    } catch (e) { toast(e.message); }
  }
  async function setMeal(value) {
    busy = true;
    try { await setDayMeal(info.start, info.name, editing, value); toast(value ? `✓ ${info.name} ${editing} changed` : `✓ ${info.name} ${editing} cleared`); editing = ''; q = ''; }
    catch (e) { toast(e.message); }
    busy = false;
  }
</script>

<div class="card nocollapse dayv">
  <div class="spread">
    <button class="quiet" onclick={onclose}>← Calendar</button>
    {#if cur !== today}<button class="quiet small" onclick={() => (cur = today)}>Today</button>{/if}
  </div>
  <div class="dhead">
    <button class="ghost arrow" aria-label="Day before" onclick={() => shift(-1)}>‹</button>
    <div class="grow" style="text-align:center"><h2 style="margin:0">{label(info.d)}</h2><span class="small muted">{cur === today ? 'Today' : cur < today ? 'Past' : ''}{info.people ? `${cur === today || cur < today ? ' · ' : ''}${info.people} eating` : ''}</span></div>
    <button class="ghost arrow" aria-label="Next day" onclick={() => shift(1)}>›</button>
  </div>

  <div class="dbody" use:swipe={{ left: () => shift(1), right: () => shift(-1) }}>
    {#if !info.planned}
      <p class="muted" style="text-align:center;margin:24px 0">Nothing planned for this week yet.</p>
    {/if}
    {#each info.meals as x (x.m)}
      <div class="dmeal">
        <div class="spread"><span class="small muted dm">{x.m[0].toUpperCase() + x.m.slice(1)}</span><button class="quiet small" onclick={() => { editing = x.m; q = ''; }}>{x.r || x.cart ? 'Change' : '＋ Add'}</button></div>
        {#if x.r}
          <div class="swrap"><span class="sw-l" aria-hidden="true">Off the whole week</span><span class="sw-r" aria-hidden="true">Off {info.name.slice(0, 3)}</span>
          <button class="drow" use:swipe={{ left: () => offDay(x.m, x.r.id), right: () => offWeek(x.r.id) }} onclick={() => (ui.preview = { r: x.r })}>
            <Dish r={x.r} size={64} round={12} open={false} />
            <span class="grow"><b>{x.r.title}</b>{#if x.side}<br><span class="small muted">+ {x.side.title}</span>{/if}<br><MealFacts r={x.r} compact /></span>
          </button></div>
        {:else if x.cart}
          <div class="swrap"><span class="sw-l" aria-hidden="true">Off the whole week</span><span class="sw-r" aria-hidden="true">Off {info.name.slice(0, 3)}</span>
          <button class="drow" use:swipe={{ left: () => offDay(x.m, 'cart:' + x.cart.id), right: () => offWeek('cart:' + x.cart.id) }} onclick={() => { openCart(x.cart.id); go?.('trip'); }}><span style="font-size:40px">🛍️</span><span class="grow"><b>{x.cart.name}</b><br><span class="small muted">Project list · tap for its list</span></span></button></div>
        {:else}
          <span class="small muted" style="padding:10px 0;display:block">Nothing planned</span>
        {/if}
        {#each x.more as y (y.v)}
          <div class="dmore"><span class="grow">{#if y.r}<button class="quiet" style="padding:0;text-align:left" onclick={() => (ui.preview = { r: y.r })}>+ {y.r.title}</button>{:else}<button class="quiet" style="padding:0;text-align:left" onclick={() => { openCart(y.c.id); go?.('trip'); }}>+ 🛍️ {y.c.name}</button>{/if}</span><button class="quiet small" aria-label="Remove" onclick={() => dropIt(x.m, y.v)}>✕</button></div>
        {/each}
        {#if x.r || x.cart}<button class="quiet small" style="padding:2px 0" onclick={() => (adding = x.m)}>＋ Add another dish</button>{/if}
      </div>
    {/each}
  </div>
  {#if editing}
    <div class="sheet-back" role="presentation" onclick={() => (editing = '')}></div>
    <div class="sheet dsheet" role="dialog" aria-label="Choose {editing}">
      <div class="spread"><h3 style="margin:0">{info.name} · {editing}</h3><button class="quiet" aria-label="Close" onclick={() => (editing = '')}>✕</button></div>
      <input type="search" bind:value={q} placeholder="Search your recipes" style="margin:8px 0" />
      {#each choices as r (r.id)}
        <button class="sheet-row" disabled={busy} onclick={() => setMeal(r.id)}><Dish {r} size={40} round={8} open={false} /><span class="grow"><b>{r.title}</b>{#if r.active}<br><span class="small muted">In this week's picks</span>{/if}</span></button>
      {/each}
      {#each app.carts as c (c.id)}
        <button class="sheet-row" disabled={busy} onclick={() => setMeal('cart:' + c.id)}><span style="font-size:24px">🛍️</span><span class="grow"><b>{c.name}</b><br><span class="small muted">Project list</span></span></button>
      {/each}
      <button class="sheet-row" disabled={busy} onclick={() => setMeal('')}><span style="font-size:24px">🍴</span><span class="grow"><b>Eating out / nothing</b></span></button>
    </div>
  {/if}
  {#if adding}<RecipePicker title={`Add a dish to ${info.name} ${adding}`} exclude={info.meals.find((x) => x.m === adding)?.all || []} carts onpick={addIt} onclose={() => (adding = '')} />{/if}
  <p class="small muted" style="text-align:center;margin:8px 0">Swipe left or right for the next or previous day.</p>
  <button class="ghost" style="width:100%" onclick={() => onweek(info.start, info.start === planWeekStart())}>✏️ {info.planned ? 'Change' : 'Plan'} the week of {parse(info.start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</button>
</div>

<style>
  .dsheet { max-height: 75vh; overflow: auto; width: min(460px, calc(100vw - 24px)); }
  .dhead { display: flex; align-items: center; gap: 8px; margin: 8px 0 12px; }
  .arrow { font-size: 26px; padding: 4px 14px; line-height: 1; }
  .dbody { min-height: 220px; }
  .dmeal { border-top: 1px solid var(--line, #eee); padding: 8px 0; }
  .dm { display: block; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; font-size: 12px; }
  .drow { display: flex; gap: 12px; align-items: center; width: 100%; text-align: left; background: none; color: var(--ink); padding: 6px 0; font-weight: 400; }
  .drow b { font-size: 17px; }
  .dmore { display: flex; align-items: center; gap: 6px; padding: 2px 0 2px 76px; }
  .dmeal .swrap > .drow { position: relative; background: var(--card); width: 100%; }
</style>
