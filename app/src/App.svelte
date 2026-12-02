<script>
  import { app, start, currentHousehold, joinWithCode, clearPendingCode, MAX_HOUSEHOLDS, createHousehold, need, owned, isGuest } from './lib/db.svelte.js';
  import { ui, openCart } from './lib/ui.svelte.js';
  import { enableCollapse } from './lib/collapse.js';
  import { onMount } from 'svelte';
  onMount(() => enableCollapse());
  let fixName = $state('My household'), fixBusy = $state(false), fixCode = $state('');
  async function fixCreate() { fixBusy = true; try { await createHousehold(fixName || 'My household'); location.reload(); } catch (e) { app.error = e.message; fixBusy = false; } }
  async function fixJoin() { fixBusy = true; try { await joinWithCode(fixCode); location.reload(); } catch (e) { app.error = e.message; fixBusy = false; } }
  let joinBusy = $state(false), joinErr = $state('');
  async function doJoin() { joinBusy = true; joinErr = ''; try { await joinWithCode(app.pendingJoin.code); } catch (e) { joinErr = e.message; joinBusy = false; } }
  import Login from './routes/Login.svelte';
  import GuestBar from './components/GuestBar.svelte';
  import Trip from './routes/Trip.svelte';
  import Plan from './routes/Plan.svelte';
  import Prep from './routes/Prep.svelte';
  import Pantry from './routes/Pantry.svelte';
  import Recipes from './routes/Recipes.svelte';
  import Receipt from './routes/Receipt.svelte';
  import Prices from './routes/Prices.svelte';
  import More from './routes/More.svelte';
  import TimerDock from './components/TimerDock.svelte';
  import TimerSheet from './components/TimerSheet.svelte';
  import Onboarding from './components/Onboarding.svelte';
  import AnchorAd from './components/AnchorAd.svelte';
  import SiteFooter from './components/SiteFooter.svelte';
  import PullRefresh from './components/PullRefresh.svelte';
  import HouseholdPicker from './components/HouseholdPicker.svelte';
  let hhOpen = $state(false);
  import RecipePreview from './components/RecipePreview.svelte';
  import { setRecipeActive, importRecipes, toast } from './lib/db.svelte.js';
  import AddOne from './components/AddOne.svelte';
  import ActionFab from './components/ActionFab.svelte';
  import WhatsNew from './components/WhatsNew.svelte';
  import UpdateBanner from './components/UpdateBanner.svelte';
  // after an update, once: what changed (first-ever open just records the version)
  let showNew = $state((() => { try { let v = localStorage.getItem('wfd-seen-version'); if (!v) { const existing = Object.keys(localStorage).some((k) => /^mp-|auth-token/.test(k)); if (!existing) { localStorage.setItem('wfd-seen-version', __APP_VERSION__); return false; } v = '1.4.1'; localStorage.setItem('wfd-seen-version', v); } return v !== __APP_VERSION__; } catch { return false; } })());
  if (typeof window !== 'undefined') window.addEventListener('wfd-whats-new', () => (showAllNew = true));
  let showAllNew = $state(false);
  import { needsName } from './lib/hhname.js';
  import Admin from './routes/Admin.svelte';
  import Welcome from './components/Welcome.svelte';
  import { me } from './lib/db.svelte.js';
  // the welcome questions: new accounts (made in the last 3 days) and guests, once
  let showWelcome = $state(false), welcomeDone = $state(false);
  $effect(() => { if (app.ready && app.household && app.user && !app.pendingJoin && !welcomeDone && !me().surveyed && (isGuest() || Date.now() - new Date(app.user.created_at || 0).getTime() < 3 * 864e5)) showWelcome = true; });
  let showOnboard = $state(false), onboardDismissed = $state(false);
  $effect(() => { if (app.ready && app.household && app.session && !isGuest() && (!app.settings.onboarded || !app.settings.homeSet || needsName(app, currentHousehold())) && !onboardDismissed && !app.pendingJoin && !showWelcome) showOnboard = true; });

  import { listOnly } from './lib/db.svelte.js';
  const ALL_TABS = [['plan', '📅', 'Plan'], ['trip', '🛒', 'Shop'], ['prep', '🔪', 'Prep'], ['pantry', '🥫', 'Pantry'], ['recipes', '📖', 'Recipes'], ['more', '☰', 'More']];
  // shopping-list mode: just the list, prices, pantry and settings
  const LIST_TABS = [['trip', '🛒', 'List'], ['prices', '🏷️', 'Prices'], ['pantry', '🥫', 'Pantry'], ['more', '☰', 'More']];
  const MEAL_PAGES = ['plan', 'prep', 'recipes'];
  let TABS = $derived(listOnly() ? LIST_TABS : ALL_TABS);
  const PAGES = ['plan', 'trip', 'prep', 'pantry', 'more', 'recipes', 'prices', 'admin'];
  let page = $state(PAGES.includes((location.hash || '').slice(1)) ? location.hash.slice(1) : 'plan');
  $effect(() => { if (app.ready && listOnly() && MEAL_PAGES.includes(page)) go('trip'); });
  // each page change is a history step, so the phone's back gesture (and the browser's back button) returns to the page before
  function go(p) {
    if (listOnly() && MEAL_PAGES.includes(p)) p = 'trip';
    if (p !== page) { ui.from = page; history.pushState(null, '', '#' + p); } else history.replaceState(null, '', '#' + p);
    page = p; window.scrollTo(0, 0);
  }
  $effect(() => { const f = () => { const h = location.hash.slice(1); if (PAGES.includes(h)) page = h; else if (h === 'receipt') ui.receipt = true; }; addEventListener('hashchange', f); addEventListener('popstate', f); return () => { removeEventListener('hashchange', f); removeEventListener('popstate', f); }; });
  // still on "Loading…" after a while (or sign-in failed): offer a way out instead of a spinner forever
  let slow = $state(false), startErr = $state('');
  setTimeout(() => (slow = true), 12000);
  start().catch((e) => (startErr = String(e?.message || e)));
  async function freshStart() {
    try { for (const k of await caches.keys()) await caches.delete(k); const regs = await navigator.serviceWorker?.getRegistrations?.(); for (const r of regs || []) await r.unregister(); } catch {}
    location.reload();
  }
</script>

{#if !app.ready}
  <div class="page" style="padding-top:28vh;text-align:center">
    {#if startErr}<p>{startErr}</p>{:else}<p class="row" style="justify-content:center"><span class="spinner"></span> Loading…</p>{/if}
    {#if slow || startErr}
      <p class="small muted">{startErr ? '' : 'This is taking longer than usual.'}</p>
      <div class="row" style="justify-content:center;gap:8px"><button onclick={() => location.reload()}>Try again</button><button class="ghost" onclick={freshStart}>Clear and reload</button></div>
      <p class="small muted" style="margin-top:8px">"Clear and reload" gets a fresh copy of the app. Your plans and lists are saved online and stay put.</p>
    {/if}
  </div>
{:else if !app.session}
  <Login />
  <SiteFooter page="login" go={() => {}} />
{:else if !app.household}
  <div class="page">
    <h1>Set up your household</h1>
    {#if app.error}<div class="err">⚠️ {app.error}</div>{/if}
    <div class="card nocollapse">
      <h3 style="margin-top:0">Start a new household</h3>
      <p class="small muted">Your recipes, plans, pantry and shopping lists live in a household. You can invite others later.</p>
      <div class="row"><input class="grow" bind:value={fixName} placeholder="e.g. Smith Family" /><button onclick={fixCreate} disabled={fixBusy}>{#if fixBusy}<span class="spinner"></span>{/if} Create</button></div>
    </div>
    <div class="card nocollapse">
      <h3 style="margin-top:0">Or join one</h3>
      <div class="row"><input class="grow" bind:value={fixCode} placeholder="Code someone sent you" /><button class="ghost" onclick={fixJoin} disabled={fixBusy || !fixCode.trim()}>Join</button></div>
    </div>
    <button class="quiet" onclick={() => location.reload()}>Try again</button>
  </div>
{:else}
  <TimerDock />
  {#if ui.timerNew}<TimerSheet />{/if}
  <GuestBar />
  {#if app.households.length || app.myInvites.length}
    <div class="hhbar">
      {#if app.households.length}<button class="quiet" onclick={() => (hhOpen = true)} aria-label="Switch or add a household">🏠 {currentHousehold()?.name} ▾</button>{/if}
      {#if app.myInvites.length}<button class="quiet" onclick={() => { sessionStorage.setItem('mp-more-tab', 'settings'); go('more'); }}>✉️ {app.myInvites.length === 1 ? `${app.myInvites[0].name} invited you` : `${app.myInvites.length} household invites`} →</button>{/if}
    </div>
  {/if}
  {#key page}
    {#if page === 'plan'}<Plan {go} />
    {:else if page === 'prep'}<Prep {go} />
    {:else if page === 'pantry'}<Pantry {go} />
    {:else if page === 'recipes'}<Recipes {go} />
    {:else if page === 'prices'}<Prices {go} />
    {:else if page === 'more'}<More {go} />
    {:else if page === 'admin' && app.isAdmin}<Admin />
    {:else if page === 'trip'}<Trip {go} />
    {:else}<Plan {go} />{/if}
    <SiteFooter {page} {go} />
  {/key}
  <ActionFab {page} {go} />
  {#if ui.preview}
    {@const pv = ui.preview}
    {@const mine = app.recipes.find((x) => x.id === pv.r.id)}
    <RecipePreview r={pv.r} where={mine ? (mine.active ? 'On this week’s list' : 'Saved recipe') : 'Not saved yet'} onclose={() => (ui.preview = null)} actions={[
      ...(mine ? [
          { label: '📅 Add to a day', kind: '', run: () => { ui.addOne = mine; ui.preview = null; } },
          ...(app.members.length > 1 ? [{ label: '💡 Suggest for a day', kind: 'ghost', run: () => { ui.addOne = { r: mine, suggest: true }; ui.preview = null; } }] : []),
          { label: mine.active ? '✓ Shopping for it this week' : '＋ Shop for it this week', kind: 'ghost', run: () => setRecipeActive(mine.id, !mine.active).catch((e) => toast(e.message)) }]
        : pv.save ? [{ label: '＋ Save recipe', kind: '', run: async () => { await pv.save(); ui.preview = null; } }] : []),
      { label: 'Done', kind: 'quiet', run: () => (ui.preview = null) },
    ]} />
  {/if}
  {#if ui.addOne}<AddOne r={ui.addOne.r || ui.addOne} suggest={!!ui.addOne.suggest} onclose={() => (ui.addOne = null)} />{/if}
  {#if ui.cartPicker}
    <div class="sheet-back" role="presentation" onclick={() => (ui.cartPicker = false)}></div>
    <div class="sheet" role="dialog" aria-label="Pick a cart">
      <h3 style="margin:0 0 8px">Which list?</h3>
      <button class="sheet-row" class:on={ui.cart === 'home'} onclick={() => { openCart('home'); go('trip'); }}><span>🏠</span><span class="grow"><b>Home list</b><br><span class="small muted">This week's groceries</span></span></button>
      {#each app.carts as c (c.id)}
        <button class="sheet-row" class:on={ui.cart === c.id} onclick={() => { openCart(c.id); go('trip'); }}><span>📋</span><span class="grow"><b>{c.name}</b><br><span class="small muted">{c.people ? `${c.people} people` : 'Project list'}{c.event_date ? ` · ${c.event_date}` : ''}</span></span></button>
      {/each}
      <button class="sheet-row" onclick={() => { openCart('new'); go('trip'); }}><span>＋</span><span class="grow"><b>New project list</b><br><span class="small muted">A party, an event, one-off meal. Give it a title</span></span></button>
    </div>
  {/if}
  {#if ui.receipt}
    <div class="modal-back" role="presentation">
      <div class="modal receipt-modal card nocollapse"><button class="quiet modal-x" aria-label="Close" onclick={() => (ui.receipt = false)}>✕</button><Receipt {go} onclose={() => (ui.receipt = false)} /></div>
    </div>
  {/if}
  <AnchorAd {page} />
  <PullRefresh />
  {#if hhOpen}<HouseholdPicker {go} onclose={() => (hhOpen = false)} />{/if}
  <nav class="tabs">
    <div class="brand"><img src="icon.svg" alt="" width="26" height="26" style="vertical-align:-7px;margin-right:8px;border-radius:6px" />WFD Meals{#if app.households.length}<button class="hh" onclick={() => (hhOpen = true)} aria-label="Switch or add a household">🏠 {currentHousehold()?.name} ▾</button>{/if}</div>
    {#each TABS as [k, ic, label], ti}{#if ti === Math.ceil(TABS.length / 2)}<span class="fab-gap" aria-hidden="true"></span>{/if}<button class:on={page === k} class:dim={k === 'pantry' && isGuest()} onclick={() => go(k)}><span class="ic">{ic}</span>{label}</button>{/each}
  </nav>
{/if}
{#if app.pendingJoin}
  <div class="modal-back">
    <div class="card modal">
      <h2>Join “{app.pendingJoin.name}”?</h2>
      <p class="small muted">{app.pendingJoin.members} member{app.pendingJoin.members === 1 ? '' : 's'}. You'll see and share its recipes, plans, pantry and shopping lists. Your current household stays in your list; switch any time in Settings.</p>
      {#if app.households.length >= MAX_HOUSEHOLDS}<p class="err small">You're in {MAX_HOUSEHOLDS} households, the most allowed. Leave one in Settings first.</p>{/if}
      {#if joinErr}<div class="err">⚠️ {joinErr}</div>{/if}
      <div class="row">
        <button onclick={doJoin} disabled={joinBusy || app.households.length >= MAX_HOUSEHOLDS}>{#if joinBusy}<span class="spinner"></span>{/if} Join</button>
        <button class="quiet" onclick={() => { clearPendingCode(); app.pendingJoin = null; }}>Not now</button>
      </div>
    </div>
  </div>
{/if}
<UpdateBanner />
{#if (showNew || showAllNew) && app.ready && app.session && !showOnboard && !showWelcome}<WhatsNew all={showAllNew} onclose={() => { showNew = false; showAllNew = false; }} />{/if}
{#if showWelcome}<Welcome onclose={() => { showWelcome = false; welcomeDone = true; }} />{/if}
{#if showOnboard && !showWelcome}<Onboarding {go} onclose={() => { showOnboard = false; onboardDismissed = true; }} />{/if}
{#if app.toast}<div class="toast" role="status" aria-live="polite">{app.toast}</div>{/if}
