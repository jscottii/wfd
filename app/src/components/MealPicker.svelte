<script>
  // "I'll pick": choose this week's recipes from big, readable cards. Shows how many are left to pick,
  // filters by cuisine and main ingredient, and suggests recipes that go well with what you've already
  // picked (shared ingredients = less to buy and waste; a different protein or cuisine = variety).
  import { untrack } from 'svelte';
  import { app, importRecipes, importRecipeUrl, toast, recipeCost as costOf, overlapOf, suggestions } from '../lib/db.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import { CUISINES, findIdeas, mealDetail, fromMealDb } from '../lib/discover.js';
  import { conflicts, prefsOf } from '../lib/diet.js';
  import MealFacts from './MealFacts.svelte';
  // sel: { [recipeId]: true } this week · toggle(id) · need: { main, breakfast, snack } · kind(r) → 'main' | 'breakfast' | 'snack' | 'side'
  // mode 'auto' (Pick for me): the picks come from Plan; cuisines repick, ♥ keeps one when repicking.
  // est: the week's shopping estimate { total, items } · budget: weekly budget ($) or 0
  let { sel, toggle, need, kind, mode = 'mine', keep = {}, cuisines = [], setCuisines = null, onrepick = null, busyText = '', est = null, budget = 0 } = $props();

  const EMOJI = { American: '🍔', Mexican: '🌮', Italian: '🍝', Chinese: '🥡', Japanese: '🍣', Thai: '🍜', Indian: '🍛', Korean: '🥘', Vietnamese: '🍲', Filipino: '🍢', Mediterranean: '🫒', French: '🥐', Spanish: '🥘', 'Middle Eastern': '🧆', Caribbean: '🌴', 'Latin American': '🫓', 'British & Irish': '🥧', African: '🍠' };
  const MAINS = [['Chicken', '🍗', /chicken|turkey/i], ['Beef', '🥩', /beef|steak|brisket|ground chuck/i], ['Pork', '🥓', /pork|bacon|ham\b|sausage|chorizo/i], ['Seafood', '🐟', /fish|salmon|shrimp|prawn|tuna|cod|tilapia|crab|scallop|seafood/i], ['Veggie', '🥦', null], ['Pasta', '🍝', /pasta|spaghetti|penne|noodle|macaroni|linguine|lasagn/i]];
  const MEAT = /chicken|turkey|beef|steak|pork|bacon|ham\b|sausage|chorizo|lamb|fish|salmon|shrimp|prawn|tuna|cod|crab|anchov/i;
  const KINDS = [['main', '🍽️', 'Lunch & dinner'], ['breakfast', '🍳', 'Breakfast'], ['snack', '🍪', 'Snacks']];

  const textOf = (r) => `${r.title} ${(r.ing || []).join(' ')}`;
  const mainOf = (r) => { const t = textOf(r); for (const [k, , re] of MAINS) if (re && re.test(t)) return k; return MEAT.test(t) ? '' : 'Veggie'; };
  const areas = (c) => (CUISINES.find((x) => x[0] === c)?.[1] || [c]).map((a) => a.toLowerCase());
  const cuisineOf = (r) => { const a = String(r.cuisine || r.area || '').toLowerCase(); return CUISINES.find(([, list]) => list.some((x) => x.toLowerCase() === a))?.[0] || r.cuisine || r.area || ''; };

  // what's needed vs picked, per kind
  let pickedOf = $derived(Object.fromEntries(KINDS.map(([k]) => [k, app.recipes.filter((r) => sel[r.id] && kind(r) === k).length])));
  let kinds = $derived(KINDS.filter(([k]) => need[k] > 0));
  let left = $derived(kinds.reduce((a, [k]) => a + Math.max(0, need[k] - pickedOf[k]), 0));
  let total = $derived(kinds.reduce((a, [k]) => a + need[k], 0));
  let extra = $derived(kinds.reduce((a, [k]) => a + Math.max(0, pickedOf[k] - need[k]), 0));
  let allPicks = $derived(app.recipes.filter((r) => sel[r.id]));

  // how much your picks share: ingredients used by 2+ of them, out of everything they need
  // (spices, sauces and what's in your pantry don't count). The pick with the most one-off cost is the one to swap first.
  let sharing = $derived.by(() => {
    const o = overlapOf(allPicks);
    return { total: o.total, shared: o.shared, pct: o.share, loner: allPicks.length >= 3 && o.oneOff[0]?.n >= 3 ? o.oneOff[0].r : null, lonerCost: o.oneOff[0]?.cost || 0, lonerItems: o.oneOff[0]?.names || [] };
  });
  // a recipe's cost, only when we know its shopping items
  const recipeCost = (r) => { const c = costOf(r); return c?.known && c.total > 0 ? c : null; };
  let over = $derived(budget && est ? est.total - budget : 0);
  const money = (n) => `$${Math.round(n)}`;

  // once you've picked enough, fold the browsing away so the week is one tap down
  let browse = $state(untrack(() => mode === 'mine'));
  let wasDone = false;
  $effect(() => { const done = total && !left; if (done && !wasDone && mode === 'mine') browse = false; wasDone = done; });
  const toWeek = () => document.getElementById('weekgrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  let tab = $state(untrack(() => (KINDS.find(([k]) => need[k] > 0)?.[0]) || 'main'));
  $effect(() => { if (!need[tab]) tab = kinds[0]?.[0] || 'main'; });

  let cuisine = $state(''), main = $state(''), q = $state('');
  const fits = (r) => (!cuisine || areas(cuisine).includes(String(r.cuisine || r.area || '').toLowerCase()))
    && (!main || tab !== 'main' || mainOf(r) === main)
    && (!q.trim() || textOf(r).toLowerCase().includes(q.trim().toLowerCase()));

  // your saved recipes for this tab
  let mine = $derived(app.recipes.filter((r) => kind(r) === tab && fits(r)).sort((a, b) => (sel[b.id] ? 1 : 0) - (sel[a.id] ? 1 : 0) || suggestions().filter((x) => x.rid === b.id).length - suggestions().filter((x) => x.rid === a.id).length));

  // new ideas from the recipe collection (with ingredients fetched so they can be matched and paired)
  let ideas = $state([]), details = $state({}), loading = $state(false), busy = $state('');
  let seq = 0;
  async function loadIdeas() {
    const my = ++seq; loading = true;
    try {
      const types = tab === 'breakfast' ? ['Breakfast'] : tab === 'snack' ? ['Dessert'] : main && main !== 'Veggie' ? [main] : main === 'Veggie' ? ['Vegetarian'] : [];
      const found = await findIdeas({ cuisines: cuisine ? [cuisine] : [], types, search: q.trim() });
      if (my === seq) ideas = found.filter((i) => !app.recipes.some((r) => r.title.toLowerCase() === i.title.toLowerCase())).slice(0, 12);
    } catch { if (my === seq) ideas = []; }
    if (my === seq) loading = false;
  }
  let wait;
  $effect(() => { tab; cuisine; main; q; clearTimeout(wait); wait = setTimeout(loadIdeas, q ? 450 : 0); });
  $effect(() => {
    const want = ideas.filter((i) => !(i.id in untrack(() => details)));
    want.forEach(async (i) => { try { const r = fromMealDb(await mealDetail(i.id)).recipes[0]; details[i.id] = { ...r, area: i.area, image: i.thumb }; } catch { details[i.id] = null; } });
  });
  const prefs = $derived(prefsOf(app.settings));
  let ideaCards = $derived(ideas.filter((i) => !details[i.id] || !conflicts(details[i.id], prefs).any));

  // ── pairings: what goes well with this week's picks ──
  const STOP = /^(salt|pepper|water|oil|olive|sugar|flour|garlic|onion|onions|butter|cloves?|large|small|fresh|chopped|minced|sliced|diced|ground|cups?|tbsp|tsp|tablespoons?|teaspoons?|pounds?|ounces?|pinch|cans?|optional|taste|black|white|kosher|vegetable|divided|packed|juice|whole|medium|about|plus|into|pieces?|room|temperature|honey|vinegar|broth|stock|sauce|powder|seasoning|spray|paprika|cumin|oregano|thyme|baking|soda|extract|vanilla|cornstarch)$/i;
  const words = (r) => new Set((r.ing || []).join(' ').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !STOP.test(w)).map((w) => w.replace(/(oes|ies)$/, (m) => (m === 'ies' ? 'y' : 'o')).replace(/([^s])s$/, '$1')));
  let picks = $derived(allPicks.filter((r) => kind(r) !== 'breakfast'));
  let pairs = $derived.by(() => {
    if (!picks.length || tab !== 'main') return [];
    const have = new Set(picks.flatMap((r) => [...words(r)]));
    const proteins = new Set(picks.map(mainOf)), cuisines = new Set(picks.map(cuisineOf).filter(Boolean));
    const pool = [...app.recipes.filter((r) => !sel[r.id] && kind(r) === 'main'), ...ideas.map((i) => details[i.id] && { ...details[i.id], _idea: i }).filter(Boolean)];
    return pool.map((r) => {
      const shared = [...words(r)].filter((w) => have.has(w));
      const newProtein = !proteins.has(mainOf(r)), newCuisine = cuisineOf(r) && !cuisines.has(cuisineOf(r));
      const score = Math.min(shared.length, 5) * (over > 0 || sharing.pct < 0.25 ? 1.8 : 1.2) + (newProtein ? 1.5 : -1) + (newCuisine ? 0.6 : 0);
      const why = [shared.length ? `Uses ${shared.slice(0, 3).join(', ')} you're already buying` : '', newProtein && mainOf(r) ? `${mainOf(r) === 'Veggie' ? 'A meat-free night' : `${mainOf(r)} for a change`}` : '', newCuisine ? `${cuisineOf(r)} mixes it up` : ''].filter(Boolean);
      return { r, score, why };
    }).filter((x) => x.score > 1.5 && x.why.length).sort((a, b) => b.score - a.score).slice(0, 4);
  });

  async function addIdea(i) {
    busy = i.id;
    try { const [r] = await importRecipes([fromMealDb(await mealDetail(i.id))], 'mdb'); if (!sel[r.id]) toggle(r.id); toast(`✓ ${r.title} is in your week`); ideas = ideas.filter((x) => x.id !== i.id); }
    catch (e) { toast(e.message); }
    busy = '';
  }
  let link = $state('');
  async function addLink(e) {
    e.preventDefault(); if (!link.trim()) return; busy = 'link';
    try { const [r] = await importRecipeUrl(link.trim()); link = ''; if (!sel[r.id]) toggle(r.id); toast(`✓ ${r.title} is in your week`); } catch (x) { toast(x.message); }
    busy = '';
  }
  const peek = (r, i) => (ui.preview = { r, save: i ? () => addIdea(i) : null });
</script>

{#snippet card(r, opts = {})}
  {@const on = !opts.idea && sel[r.id]}
  {@const c = !opts.idea ? recipeCost(r) : null}
  <div class="mc" class:on>
    <button class="mimg" aria-label="Quick look at {r.title}" onclick={() => (opts.idea ? details[opts.idea.id] && peek(details[opts.idea.id], opts.idea) : peek(r))}>
      {#if r.image || opts.thumb}<img src={opts.thumb || r.image} alt="" loading="lazy" />{:else}<span class="noimg">{EMOJI[cuisineOf(r)] || '🍽️'}</span>{/if}
      {#if on}<span class="tick">✓</span>{/if}
      {#if c}<span class="cost">≈ {money(c.total)}</span>{/if}
    </button>
    <div class="mbody">
      <b class="mt">{r.title}</b>
      <span class="small muted">{[cuisineOf(r), tab === 'main' && kind(r) === 'main' ? mainOf(r) : ''].filter(Boolean).join(' · ') || (opts.idea ? 'New recipe' : 'Your recipe')}</span>
      {#if c}<span class="small">≈ {money(c.total)} to make · ${c.perServing.toFixed(2)}/serving</span>{:else if opts.idea}<span class="small muted">Price shows once added</span>{/if}
      {#if r.ing?.length}<MealFacts {r} compact />{/if}
      {#if opts.why}<span class="why">🤝 {opts.why.join(' · ')}</span>{/if}
      {#each suggestions().filter((x) => x.rid === r.id) as x}<span class="small voted">💡 {x.by.id === app.user?.id ? 'You' : x.by.name} suggested it for {x.day} {x.slot}{x.votes.length > 1 ? ` · 👍 ${x.votes.length}` : ''}</span>{/each}
    </div>
    {#if !opts.idea && app.members.length > 1}<button class="quiet vote" onclick={() => (ui.addOne = { r, suggest: true })}>💡 Suggest for a day</button>{/if}
    {#if opts.idea}
      <button class="madd" onclick={() => addIdea(opts.idea)} disabled={!!busy}>{#if busy === opts.idea.id}<span class="spinner"></span>{:else}+ Add to week{/if}</button>
    {:else}
      <button class="madd" class:ghost={on} onclick={() => toggle(r.id)}>{on ? '✓ In your week' : '+ Add to week'}</button>
    {/if}
  </div>
{/snippet}

<div class="picker">
  <!-- the summary: picks left (or extra), cost, budget and how well the picks share ingredients. Stays at the top while you scroll. -->
  <div class="progress" class:stick={mode === 'mine' && browse} class:done={total && !left} class:warn={over > 0}>
    <div class="spread"><b>{!total ? 'Pick your meals' : left ? `${left} more recipe${left === 1 ? '' : 's'} to pick` : extra ? `All picked, plus ${extra} extra` : 'All picked! 🎉'}</b><span class="small">{Math.min(total, total - left)} of {total}{extra ? ` +${extra}` : ''}</span></div>
    <div class="bar"><span style:width="{total ? Math.round(((total - left) / total) * 100) : 0}%"></span></div>
    {#if kinds.length > 1}<div class="small" style="margin-top:4px">{kinds.map(([k, , label]) => `${label}: ${pickedOf[k]}/${need[k]}`).join(' · ')}</div>{/if}
    {#if extra}<div class="small" style="margin-top:4px">You've picked {extra} more than the week needs. Extras swap in on days you edit, or take one off below.</div>{/if}
    {#if est && allPicks.length}
      <div class="small costline">🛒 About <b>{money(est.total)}</b> for the week{budget ? (over > 0 ? `, ${money(over)} over your ${money(budget)} budget` : `, ${money(-over)} under budget`) : ''}</div>
    {/if}
    {#if allPicks.length >= 3 && sharing.total}
      <div class="small share" class:low={sharing.pct < 0.25}>
        {sharing.pct < 0.25 ? '⚠️' : '🧺'} Your picks share {sharing.shared} of {sharing.total} ingredients{sharing.pct < 0.25 ? ', so there’s more to buy' : sharing.pct >= 0.4 ? ': nice, less to buy and waste' : ''}.
        {#if sharing.loner && (sharing.pct < 0.25 || over > 0)}<br><b>{sharing.loner.title}</b> shares the least with the rest (about {money(sharing.lonerCost)} of things only it uses{sharing.lonerItems.length ? `: ${sharing.lonerItems.slice(0, 3).join(', ')}` : ''}). <button class="quiet linkb" onclick={() => { browse = true; tab = 'main'; setTimeout(() => document.querySelector('.pairs')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }}>See better matches</button>{/if}
      </div>
    {/if}
    {#if total && !left}<div class="row" style="gap:6px;margin-top:8px;flex-wrap:nowrap"><button class="grow" onclick={toWeek}>See your week ↓</button>{#if !browse}<button class="ghost" onclick={() => (browse = true)}>Add or swap</button>{/if}</div>{/if}
  </div>

  {#if mode === 'auto'}
    <p class="flabel">Cuisines this week <span class="small muted" style="font-weight:400">(pick any; none means anything goes)</span></p>
    <div class="scroller">
      <button class="fbig" class:on={!cuisines.length} onclick={() => setCuisines?.([])}>🌎 Any</button>
      {#each CUISINES as [c]}<button class="fbig" class:on={cuisines.includes(c)} onclick={() => setCuisines?.(cuisines.includes(c) ? cuisines.filter((x) => x !== c) : [...cuisines, c])}>{EMOJI[c] || '🍽️'} {c}</button>{/each}
    </div>
    {#if busyText}<p class="small muted"><span class="spinner"></span> {busyText}</p>{/if}
  {/if}

  <!-- this week's picks at a glance: tap ✕ to drop one; in Pick for me, ♥ keeps one when you repick -->
  {#if allPicks.length}
    <p class="flabel">This week's picks ({allPicks.length}){#if mode === 'auto'} <span class="small muted" style="font-weight:400">♥ the ones to keep, then repick the rest</span>{/if}</p>
    <div class="scroller picks">
      {#each allPicks as r (r.id)}{@const c = recipeCost(r)}
        <div class="pk">
          <button class="pkimg" onclick={() => peek(r)} aria-label="Quick look at {r.title}">{#if r.image}<img src={r.image} alt="" />{:else}<span>{EMOJI[cuisineOf(r)] || '🍽️'}</span>{/if}</button>
          <b>{r.title}</b>{#if c}<span class="small muted">≈ {money(c.total)}</span>{/if}
          <div class="pkb">
            {#if mode === 'auto'}<button class="quiet" class:kept={keep[r.id]} aria-pressed={!!keep[r.id]} aria-label="Keep {r.title}" onclick={() => (keep[r.id] = !keep[r.id])}>{keep[r.id] ? '♥' : '♡'}</button>{/if}
            <button class="quiet" aria-label="Remove {r.title}" onclick={() => { delete keep[r.id]; toggle(r.id); }}>✕</button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
  {#if mode === 'auto'}
    <div class="row" style="gap:6px;margin-top:4px">
      {#if Object.values(keep).some(Boolean)}<button onclick={() => onrepick?.(true)} disabled={!!busyText}>🔄 Keep ♥, repick the rest</button>{/if}
      <button class="ghost" onclick={() => onrepick?.(false)} disabled={!!busyText}>🔄 New options</button>
    </div>
  {/if}

  {#if !browse}
    <button class="ghost browse" onclick={() => (browse = true)}>➕ {mode === 'auto' ? 'Swap in something else' : 'Add or swap meals'}</button>
  {:else}
    {#if kinds.length > 1}
      <div class="seg ktabs" role="tablist">{#each kinds as [k, ic, label]}<button role="tab" aria-selected={tab === k} class:on={tab === k} onclick={() => (tab = k)}>{ic} {label}{#if need[k] - pickedOf[k] > 0}<span class="cnt">{need[k] - pickedOf[k]}</span>{/if}</button>{/each}</div>
    {/if}
    {#if mode === 'mine'}
      <p class="flabel">Cuisine</p>
      <div class="scroller">
        <button class="fbig" class:on={!cuisine} onclick={() => (cuisine = '')}>🌎 Any</button>
        {#each CUISINES as [c]}<button class="fbig" class:on={cuisine === c} onclick={() => (cuisine = cuisine === c ? '' : c)}>{EMOJI[c] || '🍽️'} {c}</button>{/each}
      </div>
    {/if}
    {#if tab === 'main'}
      <p class="flabel">Main ingredient</p>
      <div class="scroller">
        <button class="fbig" class:on={!main} onclick={() => (main = '')}>Any</button>
        {#each MAINS as [m, ic]}<button class="fbig" class:on={main === m} onclick={() => (main = main === m ? '' : m)}>{ic} {m}</button>{/each}
      </div>
    {/if}
    <input class="msearch" type="search" bind:value={q} placeholder="🔎 Search a dish or ingredient" enterkeyhint="search" />

    {#if pairs.length}
      <h4 class="sec pairs">🤝 Goes well with your picks</h4>
      <p class="small muted" style="margin:-4px 0 8px">{over > 0 || sharing.pct < 0.25 ? 'These share the most with what you’ve chosen, to bring the cost down.' : 'Shares ingredients with what you’ve chosen, with a different protein or cuisine for variety.'}</p>
      <div class="grid">{#each pairs as x (x.r._idea?.id || x.r.id)}{@render card(x.r, { why: x.why, idea: x.r._idea, thumb: x.r._idea?.thumb })}{/each}</div>
    {/if}

    {#if mine.filter((r) => !sel[r.id]).length}
      <h4 class="sec">Your recipes</h4>
      <div class="grid">{#each mine.filter((r) => !sel[r.id]) as r (r.id)}{@render card(r)}{/each}</div>
    {/if}

    <h4 class="sec">New ideas {#if loading}<span class="spinner"></span>{/if}</h4>
    {#if !loading && !ideaCards.length}<p class="small muted">Nothing new matches. Try another cuisine or “Any”.</p>{/if}
    <div class="grid">{#each ideaCards.filter((i) => !pairs.some((x) => x.r._idea?.id === i.id)) as i (i.id)}{@render card(details[i.id] || { title: i.title, area: i.area }, { idea: i, thumb: i.thumb + '/medium' })}{/each}</div>
    {#if ideaCards.length}<button class="ghost" style="width:100%;margin-top:8px" onclick={loadIdeas} disabled={loading}>🔄 Show other ideas</button>{/if}

    <form class="row" style="gap:6px;margin-top:12px;flex-wrap:nowrap" onsubmit={addLink}>
      <input class="grow" type="url" bind:value={link} placeholder="Have a recipe link? Paste it here" />
      <button class="ghost" disabled={!link.trim() || busy === 'link'}>{#if busy === 'link'}<span class="spinner"></span>{/if} Add</button>
    </form>
    {#if total && !left}<button style="width:100%;margin-top:12px" onclick={() => { browse = false; toWeek(); }}>Done picking: see your week ↓</button>{/if}
    <p class="small muted" style="margin:8px 0 0">Recipe prices count what you'd buy for one batch, without spices and sauces you already keep or things in your pantry. They use typical store prices until you've shopped for those items.</p>
  {/if}
</div>

<style>
  .picker { margin-top: 10px; }
  .progress.stick { position: sticky; top: 52px; z-index: 6; }
  .progress { scroll-margin-top: 64px; background: var(--card, #fff); border: 1.5px solid var(--accent); border-radius: 14px; padding: 10px 12px; margin-bottom: 12px; box-shadow: 0 4px 14px rgba(0, 0, 0, .08); font-size: 16px; }
  .progress.done { border-color: var(--good, #2e7d32); }
  .bar { height: 8px; border-radius: 4px; background: var(--line, #e5e7eb); overflow: hidden; margin-top: 6px; }
  .bar span { display: block; height: 100%; background: var(--accent); border-radius: 4px; transition: width .3s; }
  .done .bar span { background: var(--good, #2e7d32); }
  .ktabs { width: 100%; margin-bottom: 6px; } .ktabs button { flex: 1; font-size: 15px; }
  .cnt { display: inline-block; min-width: 20px; margin-left: 6px; padding: 0 6px; border-radius: 10px; background: var(--accent); color: #fff; font-size: 12px; }
  .flabel { margin: 10px 0 6px; font-weight: 700; font-size: 15px; }
  .scroller { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 8px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .scroller::-webkit-scrollbar { display: none; }
  .fbig { flex: none; padding: 10px 16px; border-radius: 999px; font-size: 16px; font-weight: 600; background: var(--card, #fff); color: var(--ink); border: 1.5px solid var(--line, #ddd); white-space: nowrap; }
  .fbig.on { background: var(--accent); color: #fff; border-color: var(--accent); }
  .msearch { width: 100%; margin: 6px 0 4px; font-size: 16px; padding: 10px 12px; }
  .sec { margin: 16px 0 8px; font-size: 18px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }
  .mc { display: flex; flex-direction: column; border: 1.5px solid var(--line, #e5e7eb); border-radius: 14px; overflow: hidden; background: var(--card, #fff); }
  .mc.on { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .mimg { position: relative; padding: 0; border: 0; border-radius: 0; background: var(--accent-soft); aspect-ratio: 4 / 3; width: 100%; display: block; cursor: zoom-in; }
  .mimg img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .noimg { display: grid; place-items: center; height: 100%; font-size: 44px; }
  .tick { position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: #fff; display: grid; place-items: center; font-weight: 800; }
  .mbody { padding: 10px 10px 6px; display: flex; flex-direction: column; gap: 3px; flex: 1; }
  .mt { font-size: 16px; line-height: 1.25; }
  .why { font-size: 13px; color: var(--accent-dark, var(--accent)); background: var(--accent-soft); border-radius: 8px; padding: 4px 6px; margin-top: 4px; }
  .madd { margin: 4px 10px 10px; padding: 10px; font-size: 15px; }
  .progress.warn { border-color: #d9822b; }
  .costline { margin-top: 6px; } .warn .costline b { color: #b85c00; }
  .share { margin-top: 4px; } .share.low { color: #8a4b00; }
  .linkb { padding: 0; font-size: inherit; text-decoration: underline; }
  .cost { position: absolute; left: 8px; bottom: 8px; background: rgba(0, 0, 0, .65); color: #fff; font-weight: 700; font-size: 13px; padding: 2px 8px; border-radius: 10px; }
  .picks { gap: 10px; }
  .pk { flex: none; width: 120px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; line-height: 1.25; }
  .pkimg { padding: 0; width: 120px; height: 84px; border-radius: 12px; overflow: hidden; background: var(--accent-soft); display: grid; place-items: center; font-size: 30px; border: 0; }
  .pkimg img { width: 100%; height: 100%; object-fit: cover; }
  .pk b { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pkb { display: flex; gap: 2px; } .pkb button { padding: 4px 10px; font-size: 16px; } .pkb .kept { color: #d6336c; }
  .voted { color: var(--accent-dark, var(--accent)); font-weight: 600; }
  .vote { margin: 0 10px 8px; padding: 4px; font-size: 13.5px; } .vote.on { color: var(--accent); font-weight: 700; }
  .browse { width: 100%; margin-top: 10px; padding: 12px; font-size: 16px; }
</style>
