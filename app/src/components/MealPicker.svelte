<script>
  // "I'll pick": choose this week's recipes from big, readable cards. Shows how many are left to pick,
  // filters by cuisine and main ingredient, and suggests recipes that go well with what you've already
  // picked (shared ingredients = less to buy and waste; a different protein or cuisine = variety).
  import { untrack } from 'svelte';
  import { app, importRecipes, importRecipeUrl, toast } from '../lib/db.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import { CUISINES, findIdeas, mealDetail, fromMealDb } from '../lib/discover.js';
  import { conflicts, prefsOf } from '../lib/diet.js';
  import MealFacts from './MealFacts.svelte';
  // sel: { [recipeId]: true } this week · toggle(id) · need: { main, breakfast, snack } · kind(r) → 'main' | 'breakfast' | 'snack' | 'side'
  let { sel, toggle, need, kind } = $props();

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
  let tab = $state(untrack(() => (KINDS.find(([k]) => need[k] > 0)?.[0]) || 'main'));
  $effect(() => { if (!need[tab]) tab = kinds[0]?.[0] || 'main'; });

  let cuisine = $state(''), main = $state(''), q = $state('');
  const fits = (r) => (!cuisine || areas(cuisine).includes(String(r.cuisine || r.area || '').toLowerCase()))
    && (!main || tab !== 'main' || mainOf(r) === main)
    && (!q.trim() || textOf(r).toLowerCase().includes(q.trim().toLowerCase()));

  // your saved recipes for this tab
  let mine = $derived(app.recipes.filter((r) => kind(r) === tab && fits(r)).sort((a, b) => (sel[b.id] ? 1 : 0) - (sel[a.id] ? 1 : 0)));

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
  let picks = $derived(app.recipes.filter((r) => sel[r.id] && kind(r) !== 'breakfast'));
  let pairs = $derived.by(() => {
    if (!picks.length || tab !== 'main') return [];
    const have = new Set(picks.flatMap((r) => [...words(r)]));
    const proteins = new Set(picks.map(mainOf)), cuisines = new Set(picks.map(cuisineOf).filter(Boolean));
    const pool = [...app.recipes.filter((r) => !sel[r.id] && kind(r) === 'main'), ...ideas.map((i) => details[i.id] && { ...details[i.id], _idea: i }).filter(Boolean)];
    return pool.map((r) => {
      const shared = [...words(r)].filter((w) => have.has(w));
      const newProtein = !proteins.has(mainOf(r)), newCuisine = cuisineOf(r) && !cuisines.has(cuisineOf(r));
      const score = Math.min(shared.length, 5) * 1.2 + (newProtein ? 1.5 : -1) + (newCuisine ? 0.6 : 0);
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
  <div class="mc" class:on>
    <button class="mimg" aria-label="Quick look at {r.title}" onclick={() => (opts.idea ? details[opts.idea.id] && peek(details[opts.idea.id], opts.idea) : peek(r))}>
      {#if r.image || opts.thumb}<img src={opts.thumb || r.image} alt="" loading="lazy" />{:else}<span class="noimg">{EMOJI[cuisineOf(r)] || '🍽️'}</span>{/if}
      {#if on}<span class="tick">✓</span>{/if}
    </button>
    <div class="mbody">
      <b class="mt">{r.title}</b>
      <span class="small muted">{[cuisineOf(r), tab === 'main' ? mainOf(r) : ''].filter(Boolean).join(' · ') || (opts.idea ? 'New recipe' : 'Your recipe')}</span>
      {#if r.ing?.length}<MealFacts {r} compact />{/if}
      {#if opts.why}<span class="why">🤝 {opts.why.join(' · ')}</span>{/if}
    </div>
    {#if opts.idea}
      <button class="madd" onclick={() => addIdea(opts.idea)} disabled={!!busy}>{#if busy === opts.idea.id}<span class="spinner"></span>{:else}+ Add to week{/if}</button>
    {:else}
      <button class="madd" class:ghost={on} onclick={() => toggle(r.id)}>{on ? '✓ In your week' : '+ Add to week'}</button>
    {/if}
  </div>
{/snippet}

<div class="picker">
  <!-- how many are left: stays at the top while you scroll -->
  <div class="progress" class:done={total && !left}>
    <div class="spread"><b>{total && !left ? 'All picked! 🎉' : `${left} more recipe${left === 1 ? '' : 's'} to pick`}</b><span class="small">{total - left} of {total}</span></div>
    <div class="bar"><span style:width="{total ? Math.round(((total - left) / total) * 100) : 0}%"></span></div>
    {#if kinds.length > 1}<div class="small" style="margin-top:4px">{kinds.map(([k, , label]) => `${label}: ${Math.min(pickedOf[k], need[k])}/${need[k]}`).join(' · ')}</div>{/if}
    {#if total && !left}<div class="small" style="margin-top:2px">Your week is laid out below. You can still swap meals.</div>{/if}
  </div>

  {#if kinds.length > 1}
    <div class="seg ktabs" role="tablist">{#each kinds as [k, ic, label]}<button role="tab" aria-selected={tab === k} class:on={tab === k} onclick={() => (tab = k)}>{ic} {label}{#if need[k] - pickedOf[k] > 0}<span class="cnt">{need[k] - pickedOf[k]}</span>{/if}</button>{/each}</div>
  {/if}

  <p class="flabel">Cuisine</p>
  <div class="scroller">
    <button class="fbig" class:on={!cuisine} onclick={() => (cuisine = '')}>🌎 Any</button>
    {#each CUISINES as [c]}<button class="fbig" class:on={cuisine === c} onclick={() => (cuisine = cuisine === c ? '' : c)}>{EMOJI[c] || '🍽️'} {c}</button>{/each}
  </div>
  {#if tab === 'main'}
    <p class="flabel">Main ingredient</p>
    <div class="scroller">
      <button class="fbig" class:on={!main} onclick={() => (main = '')}>Any</button>
      {#each MAINS as [m, ic]}<button class="fbig" class:on={main === m} onclick={() => (main = main === m ? '' : m)}>{ic} {m}</button>{/each}
    </div>
  {/if}
  <input class="msearch" type="search" bind:value={q} placeholder="🔎 Search a dish or ingredient" enterkeyhint="search" />

  {#if pairs.length}
    <h4 class="sec">🤝 Goes well with your picks</h4>
    <p class="small muted" style="margin:-4px 0 8px">Shares ingredients with what you've chosen, with a different protein or cuisine for variety.</p>
    <div class="grid">{#each pairs as x (x.r._idea?.id || x.r.id)}{@render card(x.r, { why: x.why, idea: x.r._idea, thumb: x.r._idea?.thumb })}{/each}</div>
  {/if}

  {#if mine.length}
    <h4 class="sec">Your recipes</h4>
    <div class="grid">{#each mine as r (r.id)}{@render card(r)}{/each}</div>
  {/if}

  <h4 class="sec">New ideas {#if loading}<span class="spinner"></span>{/if}</h4>
  {#if !loading && !ideaCards.length}<p class="small muted">Nothing new matches. Try another cuisine or “Any”.</p>{/if}
  <div class="grid">{#each ideaCards.filter((i) => !pairs.some((x) => x.r._idea?.id === i.id)) as i (i.id)}{@render card(details[i.id] || { title: i.title, area: i.area }, { idea: i, thumb: i.thumb + '/medium' })}{/each}</div>
  {#if ideaCards.length}<button class="ghost" style="width:100%;margin-top:8px" onclick={loadIdeas} disabled={loading}>🔄 Show other ideas</button>{/if}

  <form class="row" style="gap:6px;margin-top:12px;flex-wrap:nowrap" onsubmit={addLink}>
    <input class="grow" type="url" bind:value={link} placeholder="Have a recipe link? Paste it here" />
    <button class="ghost" disabled={!link.trim() || busy === 'link'}>{#if busy === 'link'}<span class="spinner"></span>{/if} Add</button>
  </form>
</div>

<style>
  .picker { margin-top: 10px; }
  .progress { position: sticky; top: 52px; z-index: 6; background: var(--card, #fff); border: 1.5px solid var(--accent); border-radius: 14px; padding: 10px 12px; margin-bottom: 12px; box-shadow: 0 4px 14px rgba(0, 0, 0, .08); font-size: 16px; }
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
</style>
