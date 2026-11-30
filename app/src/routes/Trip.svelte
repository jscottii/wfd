<script>
  import Staples from '../components/Staples.svelte';
  import Hello from '../components/Hello.svelte';
  import AdSlot from '../components/AdSlot.svelte';
  import InstallApp from '../components/InstallApp.svelte';
  import { install } from '../lib/install.svelte.js';
  let hideInstall = $state(localStorage.getItem('mp-hide-install') === '1' || matchMedia('(min-width: 900px)').matches);
  import { saveStore, whyOnList, addPantry, removePantry, planWeekStart, markNotGot, clearNotGot, storeById, pantryHas, app, saveSettings, setBuy, addExtras, setExtra, need, portions, itemById, setHave, toast, owned, updatePantry, tripCart, editPurchase, listOnly } from '../lib/db.svelte.js';
  import CartEditor from '../components/CartEditor.svelte';
  import OrderBar from '../components/OrderBar.svelte';
  import { linesFor } from '../lib/order.js';
  import Carts from './Carts.svelte';
  import { ui, openCart } from '../lib/ui.svelte.js';
  import { untrack, tick as svelteTick } from 'svelte';
  import { covers } from '../lib/pantry.js';
  import { showAmount } from '../lib/units.js';
  import { shareText, tap } from '../lib/native.js';
  import { trip, planTrip, chosen, drawLine, useMyLocation, startAddress } from '../lib/trip.svelte.js';
  import { directionsUrl } from '../lib/maps.js';
  import { matchItem, pantryFits, itemForm } from '../lib/pantry.js';
  import FoodPic from '../components/FoodPic.svelte';
  import PantryScan from '../components/PantryScan.svelte';
  import { swipe } from '../lib/swipe.js';
  import RouteMap from '../components/RouteMap.svelte';
  let { go } = $props();

  const fmt = (x) => '$' + Number(x || 0).toFixed(2);
  let plan = $derived(chosen());
  let n = $derived(need());
  let por = $derived(portions());
  let active = $derived(app.recipes.filter((r) => r.active));
  let bought = $derived(app.items.filter((i) => n[i.id] && i.have));
  let left = $derived(app.items.filter((i) => n[i.id] && !owned(i) && !app.plan.notGot?.[i.id]).length);
  let fromPantry = $derived(app.items.filter((i) => n[i.id] && !i.have && pantryHas(i)));
  // the pantry changed what's on hand (added, used up, marked low): the list and the trip re-plan
  // (things you check off go into the pantry too, so they're left out here: checking off never re-plans the list)
  let haveSig = $derived(app.items.filter((i) => n[i.id] && !i.have && pantryHas(i)).map((i) => i.id).sort().join());
  $effect(() => { const s = haveSig; untrack(() => { if (trip.haveSig !== undefined && trip.haveSig !== s && trip.result && !trip.busy) trip.result = null; trip.haveSig = s; }); });
  // − / + on a shopping-list item: how many to buy this week (0 takes it off the list). The trip re-plans.
  let buyWait = 0;
  function changeBuy(id, v) {
    setBuy(id, v).then(() => { clearTimeout(buyWait); buyWait = setTimeout(() => { trip.result = null; }, 900); }).catch((e) => toast(e.message));
  }
  async function buyAnyway(i) { const p = app.pantry.find((x) => x.item_id === i.id && pantryFits(x, i)) || app.pantry.find((x) => !x.item_id && !['low', 'out'].includes(x.level) && matchItem(x.name, [i]) === i && pantryFits(x, i)); if (p) { await updatePantry(p.id, { level: 'low' }); trip.result = null; planTrip(); } }
  let byId = $derived(Object.fromEntries(trip.stores.map((s) => [s.id, s])));
  let unpriced = $derived(plan ? plan.stores.reduce((a, s) => a + s.items.filter((i) => i.source === 'unpriced').length, 0) : 0);
  let mapsLink = $derived(plan ? directionsUrl(startAddress(), app.settings.homeAddress, plan.stores.map((s) => byId[s.id]).filter(Boolean)) : '');

  $effect(() => { if (ui.cart === 'home' && app.ready && app.household && !trip.result && !trip.busy && !trip.error && left) planTrip(); });
  // finishing the list opens the receipt check
  let prevLeft = untrack(() => left);
  $effect(() => { const l = left; untrack(() => { if (prevLeft > 0 && l === 0 && cart.length) ui.receipt = true; prevLeft = l; }); });
  $effect(() => { if (ui.cart !== 'home' && ui.cart !== 'new' && !app.carts.some((c) => c.id === ui.cart)) openCart('home'); });

  // the cart: what's checked off and what it cost
  let cart = $derived(tripCart());
  let cartTotal = $derived(cart.reduce((a, c) => a + (c.paid || 0), 0));
  let cartOf = $derived(Object.fromEntries(cart.map((c) => [c.item.id, c])));
  let toGo = $derived(plan ? plan.stores.reduce((a, st) => a + st.items.filter((it) => !itemById(it.id)?.have).reduce((b, it) => b + (it.price || 0), 0), 0) : 0);
  let editing = $state('');
  let picOf = $state(null);
  let scanCart = $state(false);   // scanning barcodes straight into the cart
  $effect(() => { if (ui.act === 'scancart') { ui.act = ''; scanCart = true; } });
  // Costco left out of the trip: say why, with a one-tap fix
  let costco = $derived(app.stores.find((x) => x.bulk));
  let costcoWhy = $derived.by(() => {
    if (!costco) return '';
    const en = Array.isArray(app.settings.enabledStores) ? app.settings.enabledStores : String(app.settings.enabledStores || '').split(',');
    if (!app.settings.costcoMember) return 'member';
    if (costco.enabled === false || !en.includes(costco.id)) return 'off';
    return '';
  });
  async function useCostco() {
    try {
      const en = Array.isArray(app.settings.enabledStores) ? app.settings.enabledStores : String(app.settings.enabledStores || '').split(',').filter(Boolean);
      await saveSettings({ costcoMember: true, enabledStores: [...new Set([...en, costco.id])] });
      if (costco.enabled === false) { costco.enabled = true; await saveStore(costco); }
      trip.result = null; toast('Costco is in. Re-planning your trip…');
    } catch (e) { toast(e.message); }
  }
  // what each item is for: a recipe this week, or your everyday groceries (staples and things you added)
  let why = $derived(whyOnList());
  let show = $state('all');   // all | recipes | groceries
  const isRecipe = (id) => (why[id]?.recipes.length || 0) > 0;
  const shows = (id) => show === 'all' || (show === 'recipes' ? isRecipe(id) : !isRecipe(id));
  function whyText(id) {
    const w = why[id]; if (!w) return '';
    if (w.recipes.length) return `For ${w.recipes.slice(0, 2).join(', ')}${w.recipes.length > 2 ? ` and ${w.recipes.length - 2} more` : ''}${w.staple ? ' · also a staple' : ''}`;
    return w.staple ? 'Weekly staple' : w.extra ? 'You added it' : '';
  }
  // swipe a list item: right = already have it (goes in the pantry), left = don't need it this week
  let undo = $state(null), undoT = null;
  const offerUndo = (msg, run) => { clearTimeout(undoT); undo = { msg, run }; undoT = setTimeout(() => (undo = null), 6000); };
  async function haveIt(it) {
    const i = itemById(it.id); if (!i) return;
    const before = app.pantry.find((p) => p.item_id === i.id);
    const prevLevel = before?.level;
    try {
      await addPantry([{ item_id: i.id, name: i.name, amount: i.qty || '' }]);
      offerUndo(`🥫 ${i.name} is in your pantry and off the list`, async () => {
        if (before) await updatePantry(before.id, { level: prevLevel || 'plenty' });
        else { const row = app.pantry.find((p) => p.item_id === i.id); if (row) await removePantry([row.id]); }
      });
    } catch (e) { toast(e.message); }
  }
  async function dropIt(it) {
    const prev = app.plan.buy?.[it.id];
    try {
      await setBuy(it.id, 0); trip.result = null;
      offerUndo(`Took ${it.name} off this week's list`, async () => { await setBuy(it.id, prev ?? null); trip.result = null; });
    } catch (e) { toast(e.message); }
  }
  // couldn't get it: none of the stores had it, or you looked and it wasn't there
  let notCovered = $derived.by(() => {
    const ng = app.plan.notGot || {}, out = [], seen = new Set();
    for (const [id, sid] of Object.entries(ng)) { const i = itemById(id); if (i && n[id] && !i.have) { seen.add(id); out.push({ i, why: sid === 'any' ? '' : `Not at ${byId[sid]?.short || storeById(sid)?.short || 'that store'}` }); } }
    for (const name of plan?.missing || []) { const i = app.items.find((x) => x.name === name); if (i && !seen.has(i.id) && !i.have) out.push({ i, why: 'None of your stores had it last time' }); }
    return out;
  });
  async function notThere(it, storeId) { try { await markNotGot(it.id, storeId); toast(`${it.name} moved to Not covered`); } catch (e) { toast(e.message); } }
  // bought it somewhere other than the planned stop: pick the store (or "somewhere else")
  let elsewhere = $state(null);   // { i, from }: the item, and the store it was planned at
  const gotElsewhere = (i, from = '') => (elsewhere = { i, from });
  async function boughtAt(sid) {
    const { i } = elsewhere; elsewhere = null;
    const known = sid ? app.prices[i.id]?.[sid] : null;
    try {
      await setHave([i.id], true, sid || null, { [i.id]: known?.price > 0 && !known.notFound ? known.price : null });
      if (app.plan.notGot?.[i.id]) await clearNotGot(i.id);
      toast(`✓ ${i.name}${sid ? ` from ${storeById(sid)?.short || 'there'}` : ''}`);
    } catch (e) { toast(e.message); }
  }   // { it, st }: the item whose photo is open
  async function saveEdit(c, v, storeId) { try { await editPurchase(c.p, v, c.item, storeId); editing = ''; toast(`✓ ${c.item.name}: ${fmt(v.total ?? (v.unit_price != null ? v.qty * v.unit_price : 0))}`); } catch (e) { toast(e.message); } }
  const big = $derived(app.settings.audience === 'group');

  // checking something off moves it to the bottom of its store; keep the rows you're looking at in the same spot on screen
  function holdPlace(id) {
    const row = document.querySelector(`.listswipe[data-id="${CSS.escape(id)}"]`);
    const anchor = row?.nextElementSibling?.classList.contains('listswipe') ? row.nextElementSibling : row?.previousElementSibling?.classList.contains('listswipe') ? row.previousElementSibling : null;
    if (!anchor) return () => {};
    const top = anchor.getBoundingClientRect().top;
    return async () => { await svelteTick(); window.scrollBy(0, anchor.getBoundingClientRect().top - top); };
  }
  async function tick(it, storeId) {
    tap();
    const restore = holdPlace(it.id);
    try { await setHave([it.id], true, storeId, { [it.id]: it.price }); await restore(); toast(`✓ ${it.name}`); } catch (e) { toast(e.message); }
  }
  async function shareList() {
    const lines = ['🛒 Shopping list'];
    plan.stores.forEach((st) => {
      const left = st.items.filter((it) => !itemById(it.id)?.have);
      if (!left.length) return;
      lines.push('', `${byId[st.id]?.short || st.name}:`);
      left.forEach((it) => lines.push(`☐ ${it.name}${itemById(it.id)?.qty ? ' - ' + itemById(it.id).qty : ''}`));
    });
    try { if ((await shareText('Shopping list', lines.join('\n'))) === 'copied') toast('✓ List copied'); } catch (e) { toast(e.message); }
  }
  async function untick(id) { const restore = holdPlace(id); try { await setHave([id], false); await restore(); } catch (e) { toast(e.message); } }
  async function here() { try { await useMyLocation(); trip.result = null; planTrip(); } catch (e) { trip.error = e.message; } }
  function setStart(m) { trip.start = m; if (m === 'home') { trip.result = null; planTrip(); } }
  // things to buy that aren't part of a meal
  let extraText = $state(''), extraBusy = $state(false);
  const extras = $derived(Object.entries(app.plan.extra || {}).map(([id, c]) => ({ it: itemById(id), c })).filter((x) => x.it));
  async function addExtra(e) {
    e?.preventDefault(); if (!extraText.trim()) return;
    extraBusy = true;
    try { const a = await addExtras(extraText); extraText = ''; toast(`✓ Added ${a.join(', ')}`); trip.result = null; planTrip(); } catch (x) { toast(x.message); }
    extraBusy = false;
  }
  async function changeExtra(id, v) { try { await setExtra(id, v); trip.result = null; planTrip(); } catch (x) { toast(x.message); } }
  const monday = (d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const weekLabel = $derived((() => { const w = planWeekStart(); const d = new Date(...w.split('-').map((v, k) => (k === 1 ? v - 1 : +v))); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); })());
  const src = (s) => ({ live: 'live', receipt: 'receipt', you: 'yours', estimate: 'est.', unpriced: 'no price yet' })[s] || s;
</script>

<div class="page">
  <Hello page="trip" />
  {#if !hideInstall && !install.installed}<div style="position:relative"><InstallApp compact /><button class="quiet small" style="position:absolute;right:4px;bottom:2px" onclick={() => { hideInstall = true; localStorage.setItem('mp-hide-install', '1'); }}>Not now</button></div>{/if}
  {#if ui.cart !== 'home'}
    <div class="spread"><h1>{ui.cart === 'new' ? 'New project list' : app.carts.find((c) => c.id === ui.cart)?.name || 'Project list'}</h1><button class="quiet" onclick={() => openCart('home')}>🏠 Home list</button></div>
    <Carts {go} cartId={ui.cart === 'new' ? '' : ui.cart} oncreated={(id) => openCart(id)} />
  {:else}
  <div class="spread"><h1>{weekLabel} week's list</h1><button class="quiet" onclick={() => (ui.receipt = true)}>🧾 Scan receipt</button></div>
  <p class="muted small">
    {active.length} recipe{active.length === 1 ? '' : 's'}{Object.keys(por).length ? ` · ${Object.values(por).reduce((a, x) => a + x.portions, 0)} portions planned` : ''} · {left} item{left === 1 ? '' : 's'} to buy{bought.length ? `, ${bought.length} already bought` : ''}
  </p>
  <AdSlot slot="shop" format="banner" />


  <div class="card">
    <div class="small muted" style="margin-bottom:6px">Starting from · {app.settings.returnHome ? (trip.start === 'home' ? 'ends back home' : 'ends back where you started') : 'ends at your last store'} <button class="quiet" style="padding:0 4px;font-size:12px" onclick={() => saveSettings({ returnHome: !app.settings.returnHome }).then(() => trip.result = null)}>{app.settings.returnHome ? 'end at last store instead' : trip.start === 'home' ? 'come back home instead' : 'come back here instead'}</button></div>
    <div class="seg">
      <button class:on={trip.start === 'home'} onclick={() => setStart('home')}>🏠 Home</button>
      <button class:on={trip.start === 'here'} onclick={here}>📍 Here</button>
      <button class:on={trip.start === 'typed'} onclick={() => (trip.start = 'typed')}>✏️ Address</button>
    </div>
    {#if trip.start === 'typed'}
      <div class="row" style="margin-top:8px">
        <input class="grow" placeholder="A city or address: Sacramento, or 1 Broadway, Oakland" bind:value={trip.typed} onkeydown={(e) => e.key === 'Enter' && planTrip()} />
        <button onclick={() => { trip.result = null; planTrip(); }}>Go</button>
      </div>
    {/if}
    <p class="small muted" style="margin:8px 0 0">{trip.start === 'home' ? 'Each chain uses its location nearest to home.' : 'Uses each chain’s store nearest to where you start (not near home); chains with no store nearby are left out.'}</p>
  </div>

  {#if ui.cart === 'home'}<Staples />{/if}
  {#if trip.error}<div class="err">⚠️ {trip.error} <button class="quiet" onclick={() => { trip.error = ''; planTrip(); }}>Try again</button></div>{/if}

  {#if trip.busy}
    <div class="card row"><span class="spinner"></span> {trip.step || 'Planning…'}</div>
  {:else if trip.result?.empty || (!left && app.ready)}
    {#if listOnly() && trip.result?.empty}
      <div class="hero"><h2>Your list is empty</h2><p class="muted">Tap the round <b>WFD</b> button below to add things. Everyone in your household sees the same list.</p></div>
    {:else}
    <div class="hero"><h2>Nothing left to buy 🎉</h2><p class="muted">Everything on this week's list is checked off.{#if !listOnly()} <a href="#plan" onclick={(e) => { e.preventDefault(); go('plan'); }}>Plan next week</a>.{/if}</p></div>
    {/if}
  {:else if plan}
    <div class="hero">
      <div class="spread"><div><div class="muted small">{trip.choice === 'fastest' ? 'Fastest' : trip.choice === 'cheapest' ? 'Cheapest' : 'Best'} trip · {plan.stores.length} stop{plan.stores.length === 1 ? '' : 's'}</div><div class="big">{fmt(plan.groceries)}</div><div class="small muted">groceries · plus about {fmt(plan.fuel)} gas</div></div>
        <a class="btn" href={mapsLink} target="_blank" rel="noopener">Directions ↗</a>
        <button class="ghost" onclick={shareList}>Share list</button></div>
      <div class="row" style="margin-top:12px">
        <div class="stat"><b>{fmt(plan.groceries + plan.fuel)}</b><span>with gas</span></div>
        <div class="stat"><b>{plan.driveMin + plan.stopMin} min</b><span>{plan.driveMin} driving</span></div>
        <div class="stat"><b>{plan.miles} mi</b><span>{fmt(plan.fuel)} gas</span></div>
      </div>
    </div>

    <div class="seg" style="margin-bottom:6px">
      {#each [['best', 'Best overall'], ['cheapest', 'Cheapest'], ['fastest', 'Fastest']] as [k, label]}
        <button class:on={trip.choice === k} onclick={() => { trip.choice = k; drawLine(); }}>{label}</button>
      {/each}
    </div>

    {#if trip.line?.coords}<RouteMap line={trip.line} />{/if}
    {#if unpriced}<div class="note">{unpriced} item{unpriced === 1 ? ' has' : 's have'} no price yet, so {unpriced === 1 ? "it's" : "they're"} placed at a stop you're already making. {app.hasSerpKey ? 'Check prices on the Prices page' : 'Scan a receipt'} to fill {unpriced === 1 ? 'it' : 'them'} in.</div>{/if}


    <div class="cartbar">
      <div><span class="small muted">🛒 In your cart</span><br><b class="big">{fmt(cartTotal)}</b> <span class="small muted">· {cart.length} item{cart.length === 1 ? '' : 's'}</span></div>
      <div style="text-align:right"><span class="small muted">Still to get</span><br><b>{fmt(toGo)}</b> <span class="small muted">· {left} item{left === 1 ? '' : 's'}</span></div>
    </div>
    <button class="ghost wide scancart" onclick={() => (scanCart = true)}>▦ Scan into cart</button>
    {#if big && cart.length}<p class="small muted" style="margin:-4px 0 8px">{Object.values(por).reduce((a, x) => a + x.portions, 0) ? `About ${fmt((cartTotal + toGo) / Object.values(por).reduce((a, x) => a + x.portions, 0))} per portion so far.` : ''}</p>{/if}

    {#if extras.length}
      <div class="row" style="gap:6px;margin:0 0 8px;align-items:center"><span class="small muted">Added by you:</span>
        {#each extras as x (x.it.id)}
          <span class="xchip">{x.it.name}{#if x.c > 1} ×{x.c}{/if}
            <button class="quiet" aria-label="One less {x.it.name}" onclick={() => changeExtra(x.it.id, x.c - 1)}>−</button><button class="quiet" aria-label="One more {x.it.name}" onclick={() => changeExtra(x.it.id, x.c + 1)}>+</button><button class="quiet" aria-label="Remove {x.it.name}" onclick={() => changeExtra(x.it.id, 0)}>✕</button></span>
        {/each}
      </div>
    {/if}
    <p class="small muted" style="margin:0 0 6px">Need something else? Tap the round <b>WFD</b> button to add it.</p>
    <div class="seg whyseg" role="tablist" aria-label="Show">
      <button class:on={show === 'all'} onclick={() => (show = 'all')}>Everything</button>
      <button class:on={show === 'recipes'} onclick={() => (show = 'recipes')}>🍽️ For recipes</button>
      <button class:on={show === 'groceries'} onclick={() => (show = 'groceries')}>🧺 Groceries</button>
    </div>
    {#if costcoWhy}
      <p class="small costconote">{costcoWhy === 'member' ? "Costco isn't in this trip because you're not set as a member." : 'Costco is turned off in your stores.'} <button class="quiet small" onclick={useCostco}>{costcoWhy === 'member' ? "I'm a member, include it" : 'Turn it on'}</button></p>
    {/if}
    <p class="small muted" style="margin:4px 2px 8px">Swipe an item right if you already have it (it goes in your pantry), or left to take it off this week's list.</p>
    {#each plan.stores as st, i}
      {@const loc = byId[st.id]}
      <div class="stop">
        <div class="spread"><h2 style="margin:0"><span class="stopnum">{i + 1}</span>{loc?.short || st.short}</h2><b>{fmt(st.subtotal)}</b></div>
        <div class="small muted" style="margin:2px 0 6px 32px">{loc?.label || ''}{loc?.fromStart ? ` · ${loc.fromStart.minutes} min from start` : ''}</div>
        {#each st.items.filter((x) => !app.plan.notGot?.[x.id] && shows(x.id)).sort((a, b) => (itemById(a.id)?.have ? 1 : 0) - (itemById(b.id)?.have ? 1 : 0)) as it (it.id)}
          {@const item = itemById(it.id)}
          <div class="swrap listswipe" data-id={it.id}>
          <span class="sw-l" aria-hidden="true">🥫 Have it, add to pantry</span><span class="sw-r" aria-hidden="true">Remove from list</span>
          <label class="check" class:done={item?.have} use:swipe={item?.have ? {} : { right: () => haveIt(it), left: () => dropIt(it) }}>
            <input type="checkbox" checked={!!item?.have} onchange={(e) => (e.currentTarget.checked ? tick(it, st.id) : untick(it.id))} />
            <button type="button" class="picbtn" aria-label="See {it.name}" onclick={(e) => { e.preventDefault(); e.stopPropagation(); picOf = { it, st }; }}><FoodPic name={it.name} cat={item?.cat} size={38} /></button>
            <span class="grow"><b style:text-decoration={item?.have ? 'line-through' : ''}>{it.name}</b>{#if item && ['canned', 'frozen', 'dried'].includes(itemForm(item)) && !new RegExp(itemForm(item).slice(0, 4), 'i').test(it.name)} <span class="pill formpill">{itemForm(item)}</span>{/if} <span class="muted small">{showAmount(item?.qty, app.settings.units === 'metric' ? 'metric' : 'imperial')}</span>
              <span class="buyqty" role="group" aria-label="How many to buy">
                <button type="button" class="quiet" aria-label="One less" disabled={(n[it.id] || 1) <= 1} onclick={(e) => { e.preventDefault(); e.stopPropagation(); changeBuy(it.id, Math.max(1, (n[it.id] || 1) - 1)); }}>−</button>
                <b>{n[it.id] || 1}</b>
                <button type="button" class="quiet" aria-label="One more" onclick={(e) => { e.preventDefault(); e.stopPropagation(); changeBuy(it.id, (n[it.id] || 1) + 1); }}>+</button>
                {#if app.plan.buy?.[it.id] != null}<button type="button" class="quiet small" onclick={(e) => { e.preventDefault(); e.stopPropagation(); changeBuy(it.id, null); }}>reset</button>{/if}
              </span><br>
              {#if whyText(it.id)}<span class="whyline" class:rec={isRecipe(it.id)}>{isRecipe(it.id) ? '🍽️' : '🧺'} {whyText(it.id)}</span><br>{/if}
              {#if item?.have && cartOf[it.id]}
                {@const c = cartOf[it.id]}
                <span class="small"><b>{c.paid != null ? fmt(c.paid) : 'no price'}</b>{#if c.p?.store_id && c.p.store_id !== st.id} <span class="pill">at {storeById(c.p.store_id)?.short || c.p.store}</span>{:else if c.p && !c.p.store_id} <span class="pill">somewhere else</span>{/if}{c.p?.qty ? ` · ${c.p.qty} ${c.p.unit}${c.p.unit_price ? ` @ ${fmt(c.p.unit_price)}` : ''}` : ''}{!c.edited ? ' (estimate)' : ''}</span>
                <button type="button" class="ghost editbtn" onclick={(e) => { e.preventDefault(); e.stopPropagation(); editing = editing === it.id ? '' : it.id; }}>✎ Edit</button>
              {:else}
                <span class="small muted">{it.source === 'unpriced' ? 'price not checked yet' : fmt(it.price)} <span class="pill" class:live={it.source === 'live' || it.source === 'receipt'}>{src(it.source)}</span></span>
              {/if}</span>
          </label>
          </div>
          {#if editing === it.id && cartOf[it.id]}
            {@const c = cartOf[it.id]}
            <CartEditor large={big} line={{ qty: c.p?.qty ?? n[it.id] ?? 1, unit: c.p?.unit || 'each', unit_price: c.p?.unit_price, total: c.paid ?? it.price ?? null }} onsave={(v) => saveEdit(c, v, st.id)} oncancel={() => (editing = '')} />
          {/if}
        {/each}
      </div>
    {/each}
    {#if notCovered.length}
      <div class="card notcov">
        <h3 style="margin:0 0 4px">🚫 Not covered ({notCovered.length})</h3>
        <p class="small muted" style="margin:0 0 6px">Still need these, but they weren't at the stores on this trip.</p>
        {#each notCovered as x (x.i.id)}
          <div class="list-row" style="align-items:center;gap:8px"><FoodPic name={x.i.name} cat={x.i.cat} size={32} /><span class="grow"><b>{x.i.name}</b>{#if x.why}<br><span class="small muted">{x.why}</span>{/if}</span>
            <button class="ghost small" onclick={() => gotElsewhere(x.i)}>Got it elsewhere</button>
            {#if app.plan.notGot?.[x.i.id]}<button class="quiet small" onclick={() => clearNotGot(x.i.id)}>Put back</button>{/if}
          </div>
        {/each}
      </div>
    {/if}
    <div class="card">
      <h3 style="margin:0">🚚 Rather have it delivered?</h3>
      <OrderBar title="WFD · this week" lines={linesFor(Object.fromEntries(Object.entries(n).filter(([id]) => { const i = itemById(id); return i && !owned(i); })))} {go} />
    </div>
    <p class="small muted">Compared {trip.result.considered} store combinations. <button class="quiet" onclick={planTrip}>↻ Re-plan</button></p>
  {/if}

  {#if fromPantry.length}
    <div class="card"><h3>🥫 Skipping, already in your pantry ({fromPantry.length})</h3>
      {#each fromPantry as b}<div class="list-row"><span>{b.name}</span><button class="quiet" onclick={() => buyAnyway(b)}>Buy anyway</button></div>{/each}
      <p class="small muted" style="margin-bottom:0">Running low? "Buy anyway" marks it low in your pantry and adds it back to the trip.</p>
    </div>
  {/if}
  {#if bought.length}
    <div class="card"><h3>Already bought ({bought.length})</h3>
      {#each bought as b}
        {@const c = cartOf[b.id]}
        <div class="list-row"><span class="grow">{b.name} <span class="small muted">{b.haveOn}</span><br><span class="small"><b>{c?.paid != null ? fmt(c.paid) : 'no price'}</b>{c?.p?.qty ? ` · ${c.p.qty} ${c.p.unit}${c.p.unit_price ? ` @ ${fmt(c.p.unit_price)}` : ''}` : ''}{c && !c.edited ? ' (estimate)' : ''}</span></span>
          <button class="ghost editbtn" onclick={() => (editing = editing === 'b' + b.id ? '' : 'b' + b.id)}>✎ Edit</button><button class="quiet" onclick={() => untick(b.id)}>Undo</button></div>
        {#if editing === 'b' + b.id && c}
          <CartEditor large={big} line={{ qty: c.p?.qty ?? n[b.id] ?? 1, unit: c.p?.unit || 'each', unit_price: c.p?.unit_price, total: c.paid }} onsave={(v) => saveEdit(c, v, c.p?.store_id || null)} oncancel={() => (editing = '')} />
        {/if}
      {/each}
    </div>
  {/if}
  {/if}
  <AdSlot slot="shop-bottom" format="rect" />
</div>

{#if scanCart && plan}
  <PantryScan target="cart" stores={plan.stores.map((x) => byId[x.id] || storeById(x.id) || x)} storeId={plan.stores.find((x) => x.items.some((it) => !itemById(it.id)?.have))?.id || plan.stores[0]?.id} onclose={() => (scanCart = false)} />
{/if}
{#if undo}
  <div class="undobar" role="status"><span class="grow">{undo.msg}</span><button class="quiet" onclick={async () => { const u = undo; undo = null; await u.run(); }}>Undo</button></div>
{/if}
{#if elsewhere}
  <div class="sheet-back" role="presentation" onclick={() => (elsewhere = null)}></div>
  <div class="sheet" role="dialog" aria-label="Where did you get it?">
    <h3 style="margin:0 0 4px">Where did you get {elsewhere.i.name}?</h3>
    <p class="small muted" style="margin:0 0 8px">It gets checked off and the price is saved for that store. You can fix the price after with ✎ Edit.</p>
    <div class="sp-chips">
      {#each app.stores.filter((x) => x.id !== elsewhere.from && x.enabled !== false).concat(app.stores.filter((x) => x.id !== elsewhere.from && x.enabled === false)) as x (x.id)}
        <button class="chip" onclick={() => boughtAt(x.id)}>{x.short || x.name}{app.prices[elsewhere.i.id]?.[x.id]?.price > 0 ? ` · ${fmt(app.prices[elsewhere.i.id][x.id].price)}` : ''}</button>
      {/each}
      <button class="chip" onclick={() => boughtAt('')}>Somewhere else</button>
    </div>
  </div>
{/if}
{#if picOf}
  {@const pi = itemById(picOf.it.id)}
  <div class="sheet-back" role="presentation" onclick={() => (picOf = null)}></div>
  <div class="sheet picsheet" role="dialog" aria-label={picOf.it.name}>
    <button class="quiet closex" aria-label="Close" onclick={() => (picOf = null)}>✕</button>
    <div class="bigpic"><FoodPic name={picOf.it.name} cat={pi?.cat} size={200} big /></div>
    <h3 style="margin:8px 0 2px">{picOf.it.name}</h3>
    <p class="small muted" style="margin:0 0 10px">Buy {n[picOf.it.id] || 1}{pi?.qty ? ` · ${showAmount(pi.qty, app.settings.units === 'metric' ? 'metric' : 'imperial')}` : ''} · {picOf.it.source === 'unpriced' ? 'price not checked yet' : `${fmt(picOf.it.price)} at ${byId[picOf.st.id]?.short || picOf.st.short}`}</p>
    {#if pi?.have}<button class="ghost wide" onclick={() => { untick(picOf.it.id); picOf = null; }}>Uncheck it</button>
    {:else}<button class="wide" onclick={() => { tick(picOf.it, picOf.st.id); picOf = null; }}>✓ Got it</button>
      <button class="ghost wide" style="margin-top:6px" onclick={() => { const x = picOf; picOf = null; gotElsewhere(itemById(x.it.id), x.st.id); }}>🏬 Got it at another store</button>
      <button class="ghost wide" style="margin-top:6px" onclick={() => { notThere(picOf.it, picOf.st.id); picOf = null; }}>✗ They didn't have it</button>{/if}
    <p class="small muted" style="margin:8px 0 0;text-align:center">The photo is a typical one, so your store's brand may look different.</p>
  </div>
{/if}

<style>
  .xchip { display: inline-flex; align-items: center; gap: 2px; background: var(--tint); border-radius: 999px; padding: 2px 4px 2px 10px; font-size: 13px; }
  .xchip button { padding: 2px 6px; font-size: 14px; }
  .buyqty { display: inline-flex; align-items: center; gap: 2px; margin-left: 6px; border: 1px solid var(--line); border-radius: 999px; padding: 0 2px; vertical-align: middle; }
  .buyqty button { padding: 2px 8px; font-size: 16px; line-height: 1; }
  .buyqty b { min-width: 1.4em; text-align: center; font-size: 13px; }
  .formpill { font-size: 10px; text-transform: uppercase; letter-spacing: .04em; vertical-align: 2px; }
  .listswipe { margin: 2px 0; touch-action: pan-y; }
  .listswipe > .check { position: relative; background: var(--card); }
  .listswipe > .sw-l { background: #2f7d4f; }
  .undobar { position: fixed; left: 12px; right: 12px; bottom: calc(var(--nav, 64px) + 30px + env(safe-area-inset-bottom, 0px)); z-index: 300; display: flex; align-items: center; gap: 8px; background: #1b2433; color: #fff; border-radius: 12px; padding: 10px 14px; font-size: 14px; }
  .undobar .quiet { color: #8fb4ff; font-weight: 700; }
  .whyline { font-size: 12px; color: var(--muted); }
  .whyline.rec { color: #8a5a00; }
  .whyseg { margin: 6px 0 2px; }
  .whyseg button { font-size: 13px; }
  .costconote { margin: 4px 2px; color: var(--muted); }
  .costconote .quiet { padding: 0 4px; font-weight: 700; }
  .sp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .scancart { margin: 0 0 10px; }
  .notcov { border-color: #f1c8bd; background: #fff8f6; }
  .picbtn { padding: 0; border: 0; background: none; margin: 0 8px 0 2px; flex: none; align-self: flex-start; line-height: 0; }
  .picsheet { text-align: center; width: min(380px, calc(100vw - 24px)); }
  .bigpic { display: grid; place-items: center; padding: 8px 0; }
  .closex { position: absolute; top: 8px; right: 8px; }
</style>
