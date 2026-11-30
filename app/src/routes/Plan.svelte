<script>
  import Hello from '../components/Hello.svelte';
  import { swipe } from '../lib/swipe.js';
  import RecipePreview from '../components/RecipePreview.svelte';
  import AdSlot from '../components/AdSlot.svelte';
  import { planWeekStart, daysPast, voteWeek, app, saveSettings, itemById, recipeById, saveRecipe, cheapestPrice, savePlan, deletePlan, estimateList, toast, suggestionsFor, upvoteSuggestion, useSuggestion, dropSuggestion, iUpvoted, owned, track, importRecipes } from '../lib/db.svelte.js';
  import { CUISINES, findIdeas, mealDetail, fromMealDb, findByIngredients } from '../lib/discover.js';
  import { pickMix, recipesNeeded, placeRecipes } from '../lib/mix.js';
  import { conflicts, prefsOf } from '../lib/diet.js';
  import { caloriesOf, nutritionOf } from '../lib/nutrition.js';
  import MealFacts from '../components/MealFacts.svelte';
  import Dish from '../components/Dish.svelte';
  const prefs = $derived(prefsOf(app.settings));
  const clash = (r) => conflicts(r, prefs);
  import { rankByPantry, daysLeft, matchItem } from '../lib/pantry.js';
  import { SIDES, SIDE_ITEMS, sideFor } from '../lib/sides.js';
  import Weeks from './Weeks.svelte';
  import Calendar from '../components/Calendar.svelte';
  import { ui, openCart } from '../lib/ui.svelte.js';
  // a meal spot can be handed to a project list ("cart:<id>"): that meal is shopped for on its own list
  const cartOf = (v) => (String(v || '').startsWith('cart:') ? app.carts.find((c) => c.id === v.slice(5)) || { id: v.slice(5), name: 'Project list' } : null);
  // more dishes in the same meal, after the main (and its side)
  const moreOf = (d, m) => (d[m + '_more'] || []).map((v) => ({ v, r: cartOf(v) ? null : recipeById(v), c: cartOf(v) })).filter((x) => x.r || x.c);
  // days already over this week can't be planned: start from today
  let first = $derived(Math.max(shape.from, Math.min(daysPast(), shape.to)));
  let addTo = $state(null);   // { day, meal }: adding another dish there
  // the week, one day at a time: swipe or tap a day to move
  const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateAt = (i) => { const x = new Date(voteWeek() + 'T12:00'); x.setDate(x.getDate() + i); return x; };
  let dayAt = $state((() => { const i = [0, 1, 2, 3, 4, 5, 6].findIndex((k) => ymdLocal(dateAt(k)) === ymdLocal(new Date())); return i; })());
  $effect(() => { if (dayAt < first || dayAt > shape.to) dayAt = Math.min(Math.max(dayAt, first), shape.to); });
  // swap two meals on this week's plan (the dish, its side and any extras all move together)
  const slotList = () => [...shape.meals, ...(shape.snack ? ['snack'] : [])];
  function swapTargets(at) {
    const out = [];
    for (const d of days.slice(first, shape.to + 1)) for (const m of slotList()) {
      if ((d.day === at.day && m === at.meal) || !d[m]) continue;
      const c = cartOf(d[m]), r = c ? null : recipeById(d[m]);
      if (r || c) out.push({ day: d.day, meal: m, r, label: r ? short(r) : c.name });
    }
    return out;
  }
  function swapSlots(a, b) {
    takeSnap();
    const da = days.find((x) => x.day === a.day), db = days.find((x) => x.day === b.day);
    const take = (d, m) => ({ v: d[m] || '', side: d[m + '_side'], more: d[m + '_more'] });
    const put = (d, m, x) => { d[m] = x.v; if (x.side) d[m + '_side'] = x.side; else delete d[m + '_side']; if (x.more?.length) d[m + '_more'] = x.more; else delete d[m + '_more']; };
    const A = take(da, a.meal), B = take(db, b.meal);
    put(da, a.meal, B); put(db, b.meal, A);
    days = [...days]; manual = true; slotPick = null;
    offer(`Swapped ${a.day} ${a.meal} with ${b.day} ${b.meal}`);
  }
  // press and hold a meal, then drag it onto a day in the strip to swap it with that day's same meal
  function dragMeal(node, p) {
    let t = null, on = false, ghost = null, sx = 0, sy = 0, ox = 0, oy = 0;
    const over = (x, y) => document.elementFromPoint(x, y)?.closest('[data-dropday]');
    const mark = (el) => document.querySelectorAll('[data-dropday]').forEach((e) => e.classList.toggle('drop', e === el));
    const stopClick = () => { const k = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; node.addEventListener('click', k, { capture: true, once: true }); setTimeout(() => node.removeEventListener('click', k, { capture: true }), 400); };
    const end = () => { clearTimeout(t); on = false; ghost?.remove(); ghost = null; node.style.opacity = ''; mark(null); document.body.classList.remove('dragging-meal'); };
    const down = (e) => {
      if (!p.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
      sx = e.clientX; sy = e.clientY;
      const r = node.getBoundingClientRect(); ox = sx - r.left; oy = sy - r.top;
      t = setTimeout(() => {
        on = true; navigator.vibrate?.(15);
        ghost = node.cloneNode(true); Object.assign(ghost.style, { position: 'fixed', left: `${sx - ox}px`, top: `${sy - oy}px`, width: `${r.width}px`, zIndex: 400, opacity: '.92', pointerEvents: 'none', boxShadow: '0 12px 30px rgba(0,0,0,.25)', transform: 'scale(1.03)', background: 'var(--card)', borderRadius: '12px' });
        document.body.append(ghost); node.style.opacity = '.35'; document.body.classList.add('dragging-meal');
        try { node.setPointerCapture(e.pointerId); } catch {}
      }, 380);
    };
    const move = (e) => {
      if (!on) { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) clearTimeout(t); return; }
      e.stopPropagation(); e.preventDefault();
      ghost.style.left = `${e.clientX - ox}px`; ghost.style.top = `${e.clientY - oy}px`;
      mark(over(e.clientX, e.clientY));
    };
    const up = (e) => {
      clearTimeout(t); if (!on) return;
      e.stopPropagation(); stopClick();
      const tgt = over(e.clientX, e.clientY); end();
      if (tgt && tgt.dataset.dropday !== p.day) { swapSlots({ day: p.day, meal: p.meal }, { day: tgt.dataset.dropday, meal: p.meal }); dayAt = days.findIndex((d) => d.day === tgt.dataset.dropday); }
    };
    const tm = (e) => { if (on) e.preventDefault(); };
    const cm = (e) => { if (on || t) e.preventDefault(); };
    node.addEventListener('pointerdown', down); node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', end);
    node.addEventListener('touchmove', tm, { passive: false }); node.addEventListener('contextmenu', cm);
    return { update(np) { p = np; }, destroy() { end(); node.removeEventListener('pointerdown', down); node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', end); node.removeEventListener('touchmove', tm); node.removeEventListener('contextmenu', cm); } };
  }
  const goDay = (n) => { const k = dayAt + n; if (k >= first && k <= shape.to) dayAt = k; };
  const dayHas = (d) => [...shape.meals, ...(shape.snack ? ['snack'] : [])].some((m) => d[m]);
  function addMore(v) { const d = days.find((x) => x.day === addTo.day), m = addTo.meal; if (!d[m]) d[m] = v; else d[m + '_more'] = [...(d[m + '_more'] || []), v]; days = [...days]; manual = true; }
  function dropMore(d, m, v) { d[m + '_more'] = (d[m + '_more'] || []).filter((x) => x !== v); if (!d[m + '_more'].length) delete d[m + '_more']; days = [...days]; manual = true; }
  import MealPicker from '../components/MealPicker.svelte';
  import DayView from '../components/DayView.svelte';
  import { pantryFits } from '../lib/pantry.js';
  import RecipePicker from '../components/RecipePicker.svelte';
  import HouseVotes from '../components/HouseVotes.svelte';
  let finding = $state(false);
  import { trip, planTrip, chosen as tripPlan } from '../lib/trip.svelte.js';
  let { go } = $props();
  // how many times one recipe may show up in a week (a setting; defined first because the week is laid out right away)
  const repeatN = () => Number(app.settings.repeat) || 2;
  let focusWeek = $state('');   // a future week opened from the calendar
  let dayOpen = $state('');     // a day opened from the calendar
  $effect(() => { if (ui.focusWeek) { focusWeek = ui.focusWeek; ui.calendar = true; ui.focusWeek = ''; window.scrollTo(0, 0); } });

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];
  const kind = (r) => { const w = String(r?.when || '').toLowerCase(); return /breakfast/.test(w) ? 'breakfast' : /snack|dessert|treat/.test(w) ? 'snack' : /side/.test(w) ? 'side' : 'main'; };
  const short = (r) => (r ? String(r.title).replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+with .*$/i, '').trim() : '');
  const weekOf = (r) => { const m = String(r.id).match(/^bm(\d\d)(\d\d)-/); return m ? `${['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[1]]} ${+m[2]} week` : r.custom ? 'yours' : 'Thanksgiving week'; };

  // the plan in one sentence: "Prep 2 meals for 5 people, Mon–Fri" (+ snack)
  const DEFAULT_MEALS = { 1: ['dinner'], 2: ['lunch', 'dinner'], 3: ['breakfast', 'lunch', 'dinner'] };
  let shape = $state({ meals: ['lunch', 'dinner'], snack: false, from: 0, to: 4, ...(app.plan.shape || app.settings.planShape || {}) });
  function autoFill(recipes, household) {
    household = Math.max(1, Number(household) || 1);
    const all = DAYS.map((d) => ({ day: d, people: household, breakfast: '', lunch: '', dinner: '', snack: '' }));
    // sides (rice, bread…) aren't placed on their own; they ride along with a main
    const g = { breakfast: [], snack: [], main: [], side: [] };
    recipes.forEach((r) => (g[kind(r)] || g.main).push(r));
    placeRecipes(all.slice(first, shape.to + 1), g, shape.meals, shape.snack, repeatN());
    return all;
  }
  function reshape(patch) {
    Object.assign(shape, patch);
    if (shape.to < shape.from) shape.to = shape.from;
    days = autoFill(picked, household); manual = false;
  }
  function setMealCount(n) { reshape({ meals: DEFAULT_MEALS[n] }); }
  function toggleMeal(m) { const has = shape.meals.includes(m); if (has && shape.meals.length === 1) return; reshape({ meals: has ? shape.meals.filter((x) => x !== m) : ['breakfast', 'lunch', 'dinner'].filter((x) => x === m || shape.meals.includes(x)) }); }
  const D3 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let goalOn = $state(!!app.settings.calorieGoal || !!app.settings.proteinGoal), goal = $state(app.settings.calorieGoal || 600), pGoal = $state(app.settings.proteinGoal || '');
  // does a main meal meet the goals? (unknown nutrition counts as meeting them, so it isn't left out)
  const meetsGoals = (r) => { if (!goalOn) return true; const n = nutritionOf(r); if (!n?.ok) return true; return (!+goal || n.kcal <= +goal * 1.15) && (!+pGoal || n.protein >= +pGoal); };
  const cal = (r) => caloriesOf(r);

  // working copy of the plan
  const onPlan = new Set(); (app.plan.days || []).forEach((d) => SLOTS.forEach((s) => d[s] && onPlan.add(d[s])));
  let sel = $state(Object.fromEntries(app.recipes.filter((r) => r.active || onPlan.has(r.id)).map((r) => [r.id, true])));
  let household = $state(Number(app.plan.household || app.settings.householdSize) || 3);
  let days = $state(app.plan.days?.length ? app.plan.days.map((d) => ({ ...d })) : autoFill(app.recipes.filter((r) => r.active), household));
  // when the week changes somewhere else (a meal added to one day from a recipe, or someone else in the household), show it here
  let lastPlanDays = app.plan.days;
  $effect(() => {
    const pd = app.plan.days;
    if (pd === lastPlanDays) return;
    lastPlanDays = pd;
    if (pd?.length && JSON.stringify(pd) !== JSON.stringify($state.snapshot(days))) {
      days = pd.map((d) => ({ ...d }));
      pd.forEach((d) => SLOTS.forEach((m) => { if (d[m]) sel[d[m]] = true; }));
    }
  });
  let msg = $state(''), err = $state(''), saving = $state(false);
  let pantry = $state(''), sourceUrl = $state('');

  let picked = $derived(app.recipes.filter((r) => sel[r.id]));
  let por = $derived.by(() => { const o = {}; days.forEach((d) => SLOTS.forEach((s) => d[s] && (o[d[s]] = (o[d[s]] || 0) + (Number(d.people) || 0)))); return o; });
  let similar = $derived.by(() => {
    const pool = new Set(); picked.forEach((r) => Object.keys(r.items).forEach((i) => pool.add(i)));
    app.items.forEach((i) => owned(i) && pool.add(i.id));
    return app.recipes.filter((r) => !sel[r.id] && Object.keys(r.items).length).map((r) => {
      const ids = Object.keys(r.items), shared = ids.filter((i) => pool.has(i));
      return { r, shared, total: ids.length, score: shared.length / ids.length + shared.length * 0.02 };
    }).sort((a, b) => b.score - a.score).slice(0, 10);
  });

  // recipes ranked by what's already in the pantry
  const priceOf = (id) => cheapestPrice(id);
  // Cook from the pantry: pick the items you want to use up; recipes are ranked by how many of them they use.
  let onHand = $derived(app.pantry.filter((p) => !['low', 'out'].includes(p.level)));
  // how many saved recipes each pantry item could anchor
  let mealsFor = $derived(Object.fromEntries(onHand.map((p) => [p.id, rankByPantry(app.recipes, [p], app.items, priceOf).filter((x) => x?.got?.length).length])));
  let pickedP = $state(null);   // null = not chosen yet → defaults to the use-soon items
  let chosen = $derived(pickedP ?? onHand.filter((p) => { const d = daysLeft(p.use_by); return d != null && d <= 3; }).map((p) => p.id));
  let chosenRows = $derived(onHand.filter((p) => chosen.includes(p.id)));
  const pickP = (id) => (pickedP = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
  let pantryOrder = $derived([...onHand].sort((a, b) => (mealsFor[b.id] || 0) - (mealsFor[a.id] || 0) || (daysLeft(a.use_by) ?? 99) - (daysLeft(b.use_by) ?? 99)));
  let fromPantry = $derived(!app.pantry.length ? [] : chosenRows.length
    ? rankByPantry(app.recipes, chosenRows, app.items, priceOf).filter((x) => x.got.length).sort((a, b) => b.got.length - a.got.length || b.share - a.share).slice(0, 8)
    : rankByPantry(app.recipes, app.pantry, app.items, priceOf).slice(0, 8));
  let ideas = $state([]), ideasBusy = $state(''), ideasFor = $state('');
  async function findPantryIdeas() {
    ideasBusy = 'find'; ideas = [];
    try {
      const have = new Set(app.recipes.map((r) => r.title.toLowerCase()));
      ideas = (await findByIngredients(chosenRows.map((p) => p.name))).filter((m) => !have.has(m.title.toLowerCase())).slice(0, 10);
      ideasFor = chosenRows.map((p) => p.name).join(',');
      if (!ideas.length) toast('No new recipes found for those. Try fewer or different items.');
      track('pantry_ideas', { items: chosenRows.length, found: ideas.length });
    } catch (e) { toast(e.message); }
    ideasBusy = '';
  }
  async function addIdea(m) {
    ideasBusy = m.id;
    try {
      const [r] = await importRecipes([fromMealDb(await mealDetail(m.id))], 'mdb');
      ideas = ideas.filter((x) => x.id !== m.id);
      if (r) { sel[r.id] = true; toast(`✓ Saved ${r.title} and added it to this week`); }
    } catch (e) { toast(e.message); }
    ideasBusy = '';
  }
  let useSoon = $derived(app.pantry.filter((p) => { const d = daysLeft(p.use_by); return d != null && d <= 3; }));
  let showPantry = $state(true);

  let slotPick = $state(null);   // { day, meal } being changed
  let preview = $state(null);    // { r, d, m }: recipe shown in the overlay
  // swipe a meal: left = empty that spot, right = take the recipe off this week's plan (every spot it's in). Both can be undone.
  let undo = $state(null), snap = null, undoT = 0;
  const takeSnap = () => (snap = { sel: { ...sel }, days: days.map((d) => ({ ...d })), manual });
  const offer = (text) => { undo = text; clearTimeout(undoT); undoT = setTimeout(() => (undo = null), 7000); };
  function clearSpot(d, m) { takeSnap(); d[m] = ''; delete d[m + '_side']; delete d[m + '_more']; days = [...days]; manual = true; offer(`Emptied ${d.day} ${m}`); }
  function dropFromPlan(id) { const t = recipeById(id)?.title; takeSnap(); manual = true; toggle(id); days = [...days]; offer(`Took ${t} off this week`); }
  function undoIt() { if (!snap) return; manual = true; sel = snap.sel; days = snap.days; manual = snap.manual; undo = null; snap = null; }
  let manual = $state(!!app.plan.days?.length);   // you placed meals yourself (or a saved plan), so don't reshuffle them
  function toggle(id) {
    if (sel[id]) { delete sel[id]; days.forEach((d) => SLOTS.forEach((s) => d[s] === id && (d[s] = ''))); } else sel[id] = true;
    if (!manual) days = autoFill(picked, household);
    msg = '';
  }
  function setHousehold(v) { const nv = Math.max(1, Number(v) || 1); days.forEach((d) => { if (Number(d.people) === Number(household)) d.people = nv; }); household = nv; }
  // how to choose this week's recipes
  let how = $state(''), usePantry = $state(null), mixInfo = $state(null);
  let needN = $derived(recipesNeeded(shape, repeatN()));
  // Pick for me: cuisines for this week (starts from your favorites), then a mix from saved recipes —
  // and if those run short, new recipes in those cuisines are found and saved
  let autoCuisines = $state([...(app.settings.cuisines || [])]), topping = $state('');
  const areasOf = (cs) => cs.flatMap((c) => (CUISINES.find((x) => x[0] === c) || [c, [c]])[1]).map((a) => a.toLowerCase());
  const inCuisines = (r, cs) => !cs.length || areasOf(cs).some((a) => String(r.cuisine || '').toLowerCase() === a);
  // ---- Pick for me ----
  // A recipe can go in this week if it suits everyone's diets/allergies and (for lunch & dinner) the goals.
  const fitsUs = (x) => !clash(x).any && (kind(x) !== 'main' || meetsGoals(x));
  let keep = $state({});            // ♥ "keep this one" when repicking
  let lastShown = new Set();        // what the last pick showed, so "new options" really are new
  const MAIN_CATS = /dessert|side|starter|breakfast/i;
  // find, check and save new recipes of one kind until there are `want` of them (six lookups at a time)
  async function topUp(want, have, cs, avoid) {
    const missing = want - have.length; if (missing <= 0) return [];
    const veg = prefs.diets.includes('Vegan') ? ['Vegan'] : prefs.diets.includes('Vegetarian') ? ['Vegetarian', 'Vegan'] : [];
    const saved = new Set(app.recipes.map((r) => r.title.toLowerCase()));
    const out = [];
    // first the chosen cuisines, then (if still short) everything
    const rounds = kindFor === 'breakfast' ? [{ types: ['Breakfast'] }] : [{ cuisines: cs, types: veg }, ...(cs.length ? [{ cuisines: [], types: veg }] : [])];
    for (const q of rounds) {
      let ideas = (await findIdeas(q.cuisines?.length || q.types?.length ? q : { cuisines: ['American', 'Italian', 'Mexican', 'Chinese', 'Indian', 'Japanese', 'Thai', 'Mediterranean'] }))
        .filter((i) => !saved.has(i.title.toLowerCase()) && !avoid.has(i.title.toLowerCase()));
      let n = 0;
      const next = async () => {
        while (n < ideas.length && out.length < missing) {
          const i = ideas[n++];
          topping = `Finding ${missing - out.length} more recipe${missing - out.length === 1 ? '' : 's'} that fit${q.cuisines?.length ? '' : ' (any cuisine)'}…`;
          try {
            const m = await mealDetail(i.id);
            if (kindFor === 'main' && MAIN_CATS.test(m.strCategory)) continue;
            const parsed = fromMealDb(m), rec = parsed.recipes[0];
            const probe = { title: m.strMeal, ing: rec.ing, servings: rec.servings || 4, when: kindFor === 'main' ? 'Dinner' : 'Breakfast' };
            if (!fitsUs(probe) || out.length >= missing) continue;
            saved.add(m.strMeal.toLowerCase());
            const [r] = await importRecipes([parsed], 'mdb'); if (r) out.push(r);
          } catch { /* skip that one */ }
        }
      };
      await Promise.all([next(), next(), next(), next(), next(), next()]);
      if (out.length >= missing) break;
    }
    return out;
  }
  let kindFor = 'main';
  /** fresh: show different recipes than last time (except the ones kept with ♥) */
  async function pickForMe(fresh = false) {
    how = 'auto'; track('pick_for_me', { cuisines: autoCuisines.length, fresh, kept: Object.keys(keep).length }); err = '';
    try {
      const kept = Object.keys(keep).filter((id) => keep[id] && recipeById(id));
      const avoidIds = fresh ? new Set([...lastShown].filter((id) => !keep[id])) : new Set();
      const avoidTitles = new Set([...avoidIds].map((id) => recipeById(id)?.title.toLowerCase()).filter(Boolean));
      // saved recipes that fit; mains from the chosen cuisines
      let pool = app.recipes.filter((x) => fitsUs(x) && kind(x) !== 'side' && (kind(x) !== 'main' || inCuisines(x, autoCuisines)) && !avoidIds.has(x.id));
      // aim for extra choice (1.5× what's needed) so picks vary and repicks have somewhere to go
      for (const k of ['main', 'breakfast']) {
        if (!needN[k]) continue;
        kindFor = k;
        const have = pool.filter((x) => kind(x) === k);
        const want = Math.ceil(needN[k] * 1.5) + (fresh ? needN[k] : 0);
        pool = [...pool, ...(await topUp(want, have, autoCuisines, avoidTitles))];
        // still short: saved recipes from other cuisines that fit
        if (pool.filter((x) => kind(x) === k).length < needN[k]) pool = [...pool, ...app.recipes.filter((x) => kind(x) === k && fitsUs(x) && !pool.includes(x) && !avoidIds.has(x.id))];
      }
      // and if a fresh pick ran dry, allow last time's again rather than leave days empty
      if (fresh && pool.filter((x) => kind(x) === 'main').length < needN.main) pool = [...pool, ...app.recipes.filter((x) => avoidIds.has(x.id) && fitsUs(x))];
      topping = '';
      const recent = new Set(app.weeks.flatMap((w) => w.selected || []));
      const pantryIds = new Set((usePantry && chosenRows.length ? chosenRows : onHand).filter((p) => p.item_id && pantryFits(p, itemById(p.item_id))).map((p) => p.item_id));
      const r = pickMix({ recipes: [...new Set([...kept.map(recipeById), ...pool])], need: needN, pantryIds, liked: autoCuisines, recent, usePantry: !!usePantry, keep: kept, quick: app.settings.cookStyle === 'quick', picky: !!app.settings.picky });
      sel = Object.fromEntries(r.ids.map((id) => [id, true]));
      lastShown = new Set(r.ids);
      days = autoFill(picked, household); manual = false;
      mixInfo = r;
      if (autoSides) { topping = 'Adding sides to light meals…'; await addSides(); topping = ''; }
    } catch (e) { err = e.message; topping = ''; }
  }
  // from the WFD button: pick, then jump once to the result (no smooth scroll while the picks are still loading in)
  const showPicks = () => requestAnimationFrame(() => document.querySelector('.progress')?.scrollIntoView({ behavior: 'auto', block: 'start' }));
  $effect(() => { if (ui.act === 'soon') { ui.act = ''; usePantry = true; pickForMe().then(showPicks); } else if (ui.act === 'pick') { ui.act = ''; pickForMe().then(showPicks); } });
  // the shopping list's rough cost, updated as you pick meals
  // when the plan on screen is the saved one and the trip is already priced, show the trip's own total so both match
  let unchanged = $derived(JSON.stringify(Object.keys(sel).filter((k) => sel[k]).sort()) === JSON.stringify(app.recipes.filter((r) => r.active).map((r) => r.id).sort())
    && JSON.stringify($state.snapshot(days)) === JSON.stringify(app.plan.days || []) && Number(household) === Number(app.plan.household));
  let est = $derived.by(() => {
    // while you're still picking, the week repeats the few recipes you have to fill every slot; count each
    // one only as often as it would really be made (your repeat setting) so the number doesn't balloon
    const seen = {};
    const capped = days.map((d) => { const x = { ...d }; for (const m of SLOTS) if (x[m]) { seen[x[m]] = (seen[x[m]] || 0) + 1; if (seen[x[m]] > repeatN()) x[m] = ''; } return x; });
    const e = estimateList({ days: capped, household, shape, selected: Object.keys(sel).filter((k) => sel[k]) });
    const t = unchanged && trip.result && !trip.result.empty ? tripPlan() : null;
    return t ? { ...e, total: t.groceries, exact: true } : e;
  });
  const budget = $derived(Number(app.settings.weeklyBudget) || 0);
  // the week at a glance: average per day for one person, from the meals placed in the grid
  let weekN = $derived.by(() => {
    const ds = days.slice(first, shape.to + 1), slots = [...shape.meals, ...(shape.snack ? ['snack'] : [])];
    let kcal = 0, protein = 0, carbs = 0, fat = 0, counted = 0, missing = 0, offGoal = 0, withFood = 0;
    for (const d of ds) {
      let any = false;
      for (const m of slots) {
        const r = d[m] ? recipeById(d[m]) : null; if (!r) continue;
        any = true; const n = nutritionOf(r);
        if (!n?.ok) { missing++; continue; }
        kcal += n.kcal; protein += n.protein; carbs += n.carbs; fat += n.fat; counted++;
        for (const x of [sideOf(d, m), ...moreOf(d, m).map((y) => y.r)]) { const sn = x && nutritionOf(x); if (sn?.ok) { kcal += sn.kcal; protein += sn.protein; carbs += sn.carbs; fat += sn.fat; } }
        if (m !== 'snack' && m !== 'breakfast' && !meetsGoals(r)) offGoal++;
      }
      if (any) withFood++;
    }
    if (!counted || !withFood) return null;
    const per = (x) => Math.round(x / withFood);
    return { kcal: per(kcal), protein: per(protein), carbs: per(carbs), fat: per(fat), days: withFood, missing, offGoal };
  });
  // Light mains get a side (rice, bread, potatoes…) so lunch and dinner are a full meal
  let autoSides = $state(app.settings.autoSides !== false);
  const lightLimit = () => Math.max(450, goalOn && +goal ? +goal * 0.75 : 0);
  const isLight = (r) => { const n = nutritionOf(r); return n?.ok && n.kcal < lightLimit(); };
  async function ensureSide(key) {
    const def = SIDES[key];
    const have = app.recipes.find((r) => r.title === def.title);
    if (have) return have.id;
    const items = [], newItems = [];
    for (const [name, cat] of SIDE_ITEMS[key] || []) { const it = matchItem(name, app.items); if (it) items.push({ id: it.id, units: 1 }); else newItems.push({ name, cat, units: 1 }); }
    return saveRecipe({ ...def, custom: true, active: true, items: Object.fromEntries(items.map((x) => [x.id, x.units])) }, newItems);
  }
  async function addSides() {
    const made = {};
    for (const d of days) for (const m of ['lunch', 'dinner']) {
      const r = d[m] ? recipeById(d[m]) : null;
      if (!r || d[m + '_side'] || kind(r) !== 'main' || !isLight(r)) continue;
      const key = sideFor(r); if (!key) continue;
      try { d[m + '_side'] = made[key] ||= await ensureSide(key); } catch { /* leave it without a side */ }
    }
    days = [...days];
  }
  const sideOf = (d, m) => (d[m + '_side'] ? recipeById(d[m + '_side']) : null);
  function dropSide(d, m) { delete d[m + '_side']; days = [...days]; manual = true; }
  async function removePlan() {
    if (!confirm('Delete this week’s plan? Your saved recipes stay.')) return;
    saving = true; err = '';
    try { await deletePlan(); sel = {}; days = autoFill([], household); how = ''; mixInfo = null; trip.result = null; toast('Plan deleted'); } catch (e) { err = e.message; }
    saving = false;
  }
  async function save(startNew) {
    if (!picked.length) { err = 'Pick at least one recipe.'; return; }
    saving = true; err = '';
    try {
      await savePlan({ household, shape: $state.snapshot(shape), days: $state.snapshot(days), selected: Object.keys(sel), startNewWeek: startNew, pantry, sourceUrl });
      trip.result = null;
      track(startNew ? 'plan_start' : 'plan_draft', { recipes: picked.length, people: household });
      if (startNew) { go('trip'); planTrip(); } else toast('✓ Draft saved');
    } catch (e) { err = e.message; }
    saving = false;
  }
  const opts = (slot) => { const want = slot === 'breakfast' ? 'breakfast' : slot === 'snack' ? 'snack' : 'main'; return picked.slice().sort((a, b) => (kind(b) === want) - (kind(a) === want)); };
</script>

<div class="page">
  <Hello page="plan" />
  <div class="spread">
    <h1>Plan the week</h1>
    <div class="row" style="gap:6px">
      <button class="ghost iconbtn" title="Saved recipes" aria-label="Saved recipes" onclick={() => go('recipes')}>📖</button>
      <button class="ghost iconbtn" title="Plan ahead: next 6 weeks" aria-label="Plan ahead" onclick={() => { ui.calendar = !ui.calendar; focusWeek = ''; }}>📅<sup>+</sup></button>
    </div>
  </div>
  {#if ui.calendar && dayOpen && !focusWeek}
    <DayView date={dayOpen} {go} onclose={() => (dayOpen = '')} onweek={(start, isThis) => { dayOpen = ''; if (isThis) ui.calendar = false; else focusWeek = start; }} />
  {:else if ui.calendar && !focusWeek}
    <Calendar onpick={(start) => (focusWeek = start)} onthis={() => (ui.calendar = false)} onclose={() => (ui.calendar = false)} onday={(d) => (dayOpen = d)} />
  {:else if ui.calendar && focusWeek}
    <button class="quiet" onclick={() => (focusWeek = '')}>← All 6 weeks</button>
    <Weeks {go} focus={focusWeek} showThisWeek={() => { ui.calendar = false; focusWeek = ''; }} />
  {:else}
  {#if err}<div class="err">⚠️ {err}</div>{/if}
  {#if msg}<div class="ok">{msg}</div>{/if}
  {#if picked.length && how !== 'mine' && how !== 'auto'}
    <button class="estbar" onclick={() => go('trip')} title="Open the shopping list">🛒 <span>Shopping list so far: <b>about ${Math.round(est.total)}</b></span><span class="small muted">{est.items} item{est.items === 1 ? '' : 's'}{est.exact ? ' · same as your trip' : est.guessed ? ` · ${est.guessed} at typical prices` : ''}</span>{#if budget}<span class="small" class:warn={est.total > budget}>{est.total > budget ? `$${Math.round(est.total - budget)} over your $${budget} budget` : `$${Math.round(budget - est.total)} under budget`}</span>{/if}</button>
  {/if}

  <HouseVotes {sel} {toggle} />

  <div class="card">
    <h3 style="margin:0">Who's eating, and when</h3>
    <p class="sentence">
      Prep
      <select class="inl" value={shape.meals.length} onchange={(e) => setMealCount(+e.currentTarget.value)}>{#each [1, 2, 3] as n}<option value={n}>{n}</option>{/each}</select>
      meal{shape.meals.length === 1 ? '' : 's'} a day for
      <input class="inl" type="number" min="1" max={app.settings.audience === 'group' ? 500 : 20} value={household} onchange={(e) => { setHousehold(e.currentTarget.value); days = autoFill(picked, household); }} style="width:3.4em" />
      {household === 1 ? 'person' : 'people'},
      <select class="inl" value={shape.from} onchange={(e) => reshape({ from: +e.currentTarget.value })}>{#each D3 as d, i}<option value={i}>{d}</option>{/each}</select>–<select class="inl" value={shape.to} onchange={(e) => reshape({ to: +e.currentTarget.value })}>{#each D3 as d, i}{#if i >= shape.from}<option value={i}>{d}</option>{/if}{/each}</select>.{#if first > shape.from} <span class="small muted">{D3.slice(shape.from, first).join(', ')} {first - shape.from === 1 ? 'is' : 'are'} already over, so this week starts {D3[first]}.</span>{/if}
    </p>
    <div class="row" style="gap:4px;margin:4px 0 6px">
      {#each ['breakfast', 'lunch', 'dinner'] as m}<button class="chip" class:on={shape.meals.includes(m)} onclick={() => toggleMeal(m)}>{m[0].toUpperCase() + m.slice(1)}</button>{/each}
      <button class="chip" class:on={shape.snack} onclick={() => reshape({ snack: !shape.snack })}>{shape.snack ? '✓ Snack' : '+ Add a snack'}</button>
    </div>
    {#if !app.settings.calorieAsked && !goalOn}
      <p class="small" style="margin:6px 0">Want calorie or protein goals for each meal? <button class="quiet" onclick={() => (goalOn = true)}>Yes</button> <button class="quiet" onclick={() => saveSettings({ calorieAsked: true })}>No thanks</button></p>
    {:else if goalOn}
      <p class="sentence small" style="margin:6px 0">Aim for about <input class="inl" type="number" min="100" step="50" bind:value={goal} style="width:4.5em" onchange={() => saveSettings({ calorieGoal: +goal || null, calorieAsked: true })} /> calories and at least <input class="inl" type="number" min="0" step="5" bind:value={pGoal} placeholder="—" style="width:3.5em" onchange={() => saveSettings({ proteinGoal: +pGoal || null, calorieAsked: true })} /> g protein per meal. <span class="muted">Pick for me sticks to these.</span>
        <button class="quiet" onclick={() => { goalOn = false; pGoal = ''; saveSettings({ calorieGoal: null, proteinGoal: null, calorieAsked: true }); }}>Remove</button></p>
      {#if picked.length}<p class="small muted" style="margin:0 0 6px">{picked.filter(cal).length ? picked.filter(cal).map((r) => `${short(r)}: ${cal(r)} cal${nutritionOf(r)?.ok ? `, ${nutritionOf(r).protein} g protein` : ''} ${meetsGoals(r) ? '✓' : '↑'}`).join(' · ') : 'Recipes you save from a link show their calories here when the site lists them.'}</p>{/if}
    {/if}
  </div>

  <AdSlot slot="plan" format="banner" />
  <div class="card">
    <h3 style="margin:0">What's for dinner this week?</h3>
    <p class="small muted" style="margin:4px 0 8px">That's {needN.main} lunch/dinner recipe{needN.main === 1 ? '' : 's'}{needN.breakfast ? `, ${needN.breakfast} breakfast${needN.breakfast === 1 ? '' : 's'}` : ''}{needN.snack ? `, ${needN.snack} snack${needN.snack === 1 ? '' : 's'}` : ''}, {repeatN() === 1 ? 'a different one at every meal.' : repeatN() >= 3 ? 'each one eaten up to three times.' : 'each one cooked once and eaten up to twice.'}</p>
    {#if app.pantry.length}
      <p class="small" style="margin:0 0 8px">Cook from what's in your pantry first?
        <button class="chip" class:on={usePantry === true} onclick={() => { usePantry = true; if (how === 'auto') pickForMe(); }}>Yes</button>
        <button class="chip" class:on={usePantry === false} onclick={() => { usePantry = false; if (how === 'auto') pickForMe(); }}>No</button></p>
    {/if}
    <div class="row" style="gap:6px">
      <button class="howbtn" class:ghost={how !== 'mine'} onclick={() => (how = 'mine')}>🔎 I'll pick</button>
      <button class="pickfor howbtn" class:ghost={how !== 'auto'} onclick={() => pickForMe()}>✨ Pick for me</button>
    </div>
    {#if how === 'auto'}<label class="row small" style="gap:6px;margin:6px 0 0;flex-wrap:nowrap;align-items:center"><input type="checkbox" style="width:auto;flex:none" bind:checked={autoSides} onchange={() => saveSettings({ autoSides })} /> Add a side (rice, bread, potatoes…) to light lunches and dinners</label>{/if}

    {#if usePantry && onHand.length}
      <div class="pan-pick">
        <p class="small" style="margin:0 0 4px"><b>What do you want to use?</b> <span class="muted">The number is how many of your saved recipes each one goes in.</span></p>
        {#each pantryOrder as p (p.id)}{@const d = daysLeft(p.use_by)}
          <button class="chip" class:on={chosen.includes(p.id)} onclick={() => { pickP(p.id); if (how === 'auto') pickForMe(); }}>{chosen.includes(p.id) ? '✓ ' : ''}{p.name}{#if mealsFor[p.id]} <span class="cnt">{mealsFor[p.id]}</span>{/if}{#if d != null && d <= 3} <span class="soon">use soon</span>{/if}</button>
        {/each}
        <div class="row" style="margin-top:6px;gap:6px">
          <button class="ghost" onclick={findPantryIdeas} disabled={!chosenRows.length || ideasBusy === 'find'}>{#if ideasBusy === 'find'}<span class="spinner"></span>{/if} 🔎 New recipes using {chosenRows.length === 1 ? chosenRows[0].name : `these ${chosenRows.length || ''}`.trim()}</button>
          {#if chosen.length}<button class="quiet" onclick={() => (pickedP = [])}>Clear</button>{/if}
        </div>
        {#if ideas.length && ideasFor === chosenRows.map((p) => p.name).join(',')}
          <p class="small muted" style="margin:8px 0 4px">New ideas. Tap + to save one and put it in this week</p>
          {#each ideas as m (m.id)}
            <div class="list-row" style="gap:8px">{#if m.thumb}<img src={m.thumb + '/preview'} alt="" width="40" height="40" style="border-radius:8px;object-fit:cover" />{/if}
              <div class="grow"><b class="small">{m.title}</b><div class="small muted">Uses {m.uses.join(', ')}</div></div>
              <button onclick={() => addIdea(m)} disabled={!!ideasBusy} aria-label="Save {m.title}">{#if ideasBusy === m.id}<span class="spinner"></span>{:else}+{/if}</button></div>
          {/each}
        {/if}
      </div>
    {/if}
    {#if usePantry && how === 'mine' && fromPantry.length}
      <p class="small muted" style="margin:10px 0 4px">{chosenRows.length ? `Your saved recipes with ${chosenRows.map((p) => p.name).join(', ')}` : 'Uses what you have'}{!chosenRows.length && useSoon.length ? `. Use soon: ${useSoon.map((p) => p.name).join(', ')}` : ''}</p>
      {#each fromPantry.slice(0, 5) as x}
        <div class="list-row"><div class="grow"><b class="small">{x.r.title}</b> <span class="pill" class:live={x.share >= 0.5}>{chosenRows.length ? `uses ${x.got.length} of ${chosenRows.length}` : `${Math.round(x.share * 100)}% on hand`}</span>{#if x.need.length}<div class="small muted">Buy: {x.need.slice(0, 4).join(', ')}{x.need.length > 4 ? ` +${x.need.length - 4}` : ''}</div>{/if}</div>
          <button class={sel[x.r.id] ? 'ghost' : ''} onclick={() => toggle(x.r.id)}>{sel[x.r.id] ? '✓' : 'Add'}</button></div>
      {/each}
    {/if}

    {#if how === 'mine' || how === 'auto'}
      <MealPicker {sel} {toggle} need={needN} {kind} mode={how} {keep} cuisines={autoCuisines} setCuisines={(c) => { autoCuisines = c; pickForMe(true); }}
        onrepick={(keepOnly) => { if (!keepOnly) keep = {}; pickForMe(true); }} busyText={topping} {est} {budget} />
    {:else if picked.length}
      <div style="margin-top:10px">{#each picked as r (r.id)}<button class="chip on" onclick={() => toggle(r.id)}>✓ {short(r)}</button>{/each}</div>
    {/if}
  </div>

  {#if picked.length}
    <div class="card" id="weekgrid" style="scroll-margin-top:60px">
      <h3 style="margin:0">Which meal, which day</h3>
      <p class="small muted" style="margin:4px 0 10px">We spread your recipes out. Swipe left or right for the next day, or tap a day. Tap a meal to see the recipe or change it. Swipe a meal left to take it off that day, or right to take it off the whole week. To move a meal to another day, press and hold it, then drag it onto that day. <span class="pill">leftovers</span> means you cooked it earlier in the week.</p>
      <div class="dstrip" role="tablist">
        {#each days.slice(first, shape.to + 1) as d, di}
          {@const k = first + di}
          <button role="tab" data-dropday={d.day} aria-selected={k === dayAt} class:on={k === dayAt} onclick={() => (dayAt = k)}><span>{d.day.slice(0, 3)}</span><b>{dateAt(k).getDate()}</b><i class:has={dayHas(d)}></i></button>
        {/each}
      </div>
      <div class="dnav">
        <button class="ghost arrow" aria-label="Day before" disabled={dayAt <= first} onclick={() => goDay(-1)}>‹</button>
        <h3 class="grow" style="margin:0;text-align:center">{dateAt(dayAt).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</h3>
        <button class="ghost arrow" aria-label="Next day" disabled={dayAt >= shape.to} onclick={() => goDay(1)}>›</button>
      </div>
      <div class="week" use:swipe={{ left: dayAt < shape.to ? () => goDay(1) : null, right: dayAt > first ? () => goDay(-1) : null }}>
        {#each days.slice(first, shape.to + 1) as d, di}{#if first + di === dayAt}
          {@const dayN = [...shape.meals, ...(shape.snack ? ['snack'] : [])].flatMap((m) => [d[m] ? recipeById(d[m]) : null, sideOf(d, m), ...moreOf(d, m).map((x) => x.r)]).filter(Boolean).map((r) => nutritionOf(r)).filter((n) => n?.ok)}
          <div class="wday">
            {#if dayN.length}<p class="small muted dtot" title="Estimated, one serving of each meal">{dayN.reduce((a, n) => a + n.kcal, 0)} cal · {dayN.reduce((a, n) => a + n.protein, 0)} g protein for the day</p>{/if}
            <div class="wslots">
              {#each [...shape.meals, ...(shape.snack ? ['snack'] : [])] as m}
                {@const r = d[m] ? recipeById(d[m]) : null}
                {@const before = r && days.slice(first, first + di).some((x) => SLOTS.some((s) => x[s] === r.id))}
                {@const pc = cartOf(d[m])}
                <div class="mealbox" class:empty={!d[m]} class:multi={d[m] && (sideOf(d, m) || moreOf(d, m).length)}>
                {#if pc}
                  <div class="wslot projslot" style="position:relative" use:dragMeal={{ day: d.day, meal: m, on: true }}>
                    <button class="addplus" title="Add another dish" aria-label="Add another dish to {d.day} {m}" onclick={() => (addTo = { day: d.day, meal: m })}>+</button>
                    <span class="small muted wmeal">{m[0].toUpperCase() + m.slice(1)}</span>
                    <span class="row" style="gap:8px;flex-wrap:nowrap;align-items:center"><span style="font-size:26px">🛍️</span><span class="grow"><b>{pc.name}</b><br><span class="small muted">Project list: its own shopping list</span></span></span>
                    <div class="row" style="gap:6px;margin-top:6px"><button class="ghost small" onclick={() => { openCart(pc.id); go('trip'); }}>Open list</button><button class="quiet small" onclick={() => (slotPick = { day: d.day, meal: m })}>Change</button><button class="quiet small" onclick={() => clearSpot(d, m)}>✕</button></div>
                  </div>
                {:else}
                <div class="swrap">
                {#if r}<span class="sw-l" aria-hidden="true">Off the whole week</span><span class="sw-r" aria-hidden="true">Off {d.day.slice(0, 3)}</span>{/if}
                <button class="wslot" class:empty={!r} use:swipe={r ? { left: () => clearSpot(d, m), right: () => dropFromPlan(r.id) } : {}} use:dragMeal={{ day: d.day, meal: m, on: !!r }} onclick={() => (r ? (preview = { r, d, m }) : (slotPick = { day: d.day, meal: m }))}>
                  <span class="small muted wmeal">{m[0].toUpperCase() + m.slice(1)}</span>
                  {#if r}
                    <span class="row" style="gap:8px;flex-wrap:nowrap;align-items:center"><Dish {r} size={38} round={8} open={false} /><span class="wname">{short(r)}{#if before} <span class="pill">leftovers</span>{/if}{#if nutritionOf(r)?.ok}{@const n = nutritionOf(r)}<span class="wmac">{n.kcal} cal · {n.protein}P {n.carbs}C {n.fat}F</span>{/if}</span></span>
                  {:else}<span class="small muted">Eating out / nothing</span>{/if}
                </button>
                {#if r}<button class="addplus" title="Add another dish" aria-label="Add another dish to {d.day} {m}" onclick={() => (addTo = { day: d.day, meal: m })}>+</button>{/if}
                </div>
                {/if}
                {#if r && sideOf(d, m)}{@const sd = sideOf(d, m)}
                  <div class="wdish"><span class="wwith">with</span><Dish r={sd} size={28} round={6} open={false} /><span class="grow"><b>{sd.title}</b>{#if nutritionOf(sd)?.ok}<span class="muted"> · {nutritionOf(sd).kcal} cal</span>{/if}</span><button class="quiet" aria-label="Remove {sd.title}" onclick={() => dropSide(d, m)}>✕</button></div>
                {:else if r && kind(r) === 'main' && isLight(r) && sideFor(r) && (m === 'lunch' || m === 'dinner')}
                  <div class="wdish sidehint"><button class="quiet" style="padding:0" onclick={async () => { d[m + '_side'] = await ensureSide(sideFor(r)); days = [...days]; manual = true; }}>+ Add {SIDES[sideFor(r)].title.toLowerCase()} (light meal)</button></div>
                {/if}
                {#each moreOf(d, m) as x (x.v)}
                  <div class="wdish"><span class="wwith">with</span>{#if x.r}<Dish r={x.r} size={28} round={6} open={false} />{:else}<span class="wemo">🛍️</span>{/if}<span class="grow"><b>{x.r ? x.r.title : x.c.name}</b>{#if x.r && nutritionOf(x.r)?.ok}<span class="muted"> · {nutritionOf(x.r).kcal} cal</span>{:else if x.c}<span class="muted"> · project list</span>{/if}</span><button class="quiet" aria-label="Remove {x.r?.title || x.c.name}" onclick={() => dropMore(d, m, x.v)}>✕</button></div>
                {/each}
                </div>
                {#each suggestionsFor(d.day, m) as x (x.id)}{@const sr = recipeById(x.rid)}
                  <div class="sugg">
                    <Dish r={sr} size={30} round={6} />
                    <span class="grow small"><b>{sr.title}</b><br><span class="muted">💡 {x.by.id === app.user?.id ? 'you' : x.by.name}{x.votes.length > 1 ? ` + ${x.votes.length - 1}` : ''}</span></span>
                    <button class="small sgv" class:ghost={!iUpvoted(x)} aria-pressed={iUpvoted(x)} aria-label="Upvote {sr.title}" onclick={() => upvoteSuggestion(x.id).catch((e) => (err = e.message))}>👍 {x.votes.length}</button>
                    <button class="small sgv" onclick={() => useSuggestion(x.id).then(() => (msg = `✓ ${sr.title} is on ${d.day} ${m}`)).catch((e) => (err = e.message))}>{r ? 'Swap in' : 'Use it'}</button>
                    {#if x.by.id === app.user?.id || app.members.length <= 2}<button class="quiet small" aria-label="Dismiss" onclick={() => dropSuggestion(x.id).catch((e) => (err = e.message))}>✕</button>{/if}
                  </div>
                {/each}
              {/each}
            </div>
          </div>
        {/if}{/each}
      </div>
      {#if weekN}
        <div class="wk-sum">
          <b class="small">This week, per person per day</b> <span class="small muted">· {weekN.days} day{weekN.days === 1 ? '' : 's'} planned, estimated</span>
          <div class="wk-row">
            <span><b>{weekN.kcal}</b><small>cal</small></span><span><b>{weekN.protein} g</b><small>protein</small></span><span><b>{weekN.carbs} g</b><small>carbs</small></span><span><b>{weekN.fat} g</b><small>fat</small></span>
          </div>
          {#if weekN.missing}<p class="small muted" style="margin:4px 0 0">{weekN.missing} meal{weekN.missing === 1 ? '' : 's'} not counted (not enough to estimate).</p>{/if}
          {#if goalOn && (+goal || +pGoal)}<p class="small muted" style="margin:4px 0 0">Your goals per meal: {+goal ? `~${goal} cal` : ''}{+goal && +pGoal ? ', ' : ''}{+pGoal ? `${pGoal} g+ protein` : ''} · {weekN.offGoal ? `${weekN.offGoal} meal${weekN.offGoal === 1 ? '' : 's'} over/under` : 'every meal fits ✓'}</p>{/if}
        </div>
      {/if}
      {#if manual}<button class="quiet" onclick={() => { days = autoFill(picked, household); manual = false; }}>↺ Spread them out for me again</button>{/if}
    </div>
    {#if preview}
      {@const pv = preview}
      <RecipePreview r={pv.r} where={`${pv.d.day} · ${pv.m}`} onclose={() => (preview = null)} actions={[
        { label: 'Change meal', run: () => { const v = pv; preview = null; slotPick = { day: v.d.day, meal: v.m }; } },
        { label: '＋ Add another dish', run: () => { const v = pv; preview = null; addTo = { day: v.d.day, meal: v.m }; } },
        ...(swapTargets({ day: pv.d.day, meal: pv.m }).length ? [{ label: '↔️ Swap with another day', run: () => { const v = pv; preview = null; slotPick = { day: v.d.day, meal: v.m, swap: true }; } }] : []),
        { label: '🛍️ Make it a project list', run: () => { const v = pv; preview = null; slotPick = { day: v.d.day, meal: v.m }; } },
        { label: 'Empty this spot', run: () => { const v = pv; preview = null; clearSpot(v.d, v.m); } },
        { label: 'Remove from plan', run: () => { const v = pv; preview = null; dropFromPlan(v.r.id); } },
        { label: 'Done', kind: '', run: () => (preview = null) },
      ]} />
    {/if}
    {#if undo}<div class="undo-bar" role="status"><span>{undo}</span><button class="quiet" onclick={undoIt}>Undo</button></div>{/if}
    {#if addTo}<RecipePicker title={`Add a dish to ${addTo.day} ${addTo.meal}`} exclude={(() => { const d = days.find((x) => x.day === addTo.day); return [d[addTo.meal], d[addTo.meal + '_side'], ...(d[addTo.meal + '_more'] || [])].filter(Boolean); })()} carts onpick={addMore} onclose={() => (addTo = null)} />{/if}
    {#if slotPick}
      {@const sd = days.find((x) => x.day === slotPick.day)}
      {@const others = swapTargets(slotPick)}
      <div class="sheet-back" role="presentation" onclick={() => (slotPick = null)}></div>
      <div class="sheet plan-sheet" role="dialog" aria-label="Choose a meal">
        <h3 style="margin:0 0 8px">{slotPick.day} · {slotPick.meal}</h3>
        {#if others.length}
          <button class="sp-big" class:open={slotPick.swap} onclick={() => (slotPick = { ...slotPick, swap: !slotPick.swap })}><span style="font-size:22px">↔️</span><span class="grow"><b>Swap with another day</b><br><span class="small muted">Trade places with a meal already on this week's plan</span></span><span aria-hidden="true">{slotPick.swap ? '▴' : '▾'}</span></button>
          {#if slotPick.swap}
            <div class="sp-swaps">
              {#each others as o (o.day + o.meal)}
                <button class="sheet-row" onclick={() => swapSlots(slotPick, o)}>
                  {#if o.r}<Dish r={o.r} size={36} round={8} open={false} />{:else}<span style="font-size:22px;width:36px;text-align:center">🛍️</span>{/if}
                  <span class="grow"><span class="small muted">{o.day} {o.meal}</span><br><b class="small">{o.label}</b></span><span class="small" style="color:var(--accent)">Swap</span>
                </button>
              {/each}
            </div>
          {/if}
        {/if}
        <div class="sp-proj">
          <div><b>🛍️ Make it a project list</b><br><span class="small muted">A party, a potluck, a big dinner. It gets its own shopping list.</span></div>
          <div class="sp-chips">
            {#each app.carts as c (c.id)}
              <button class="chip" class:on={sd[slotPick.meal] === 'cart:' + c.id} onclick={() => { sd[slotPick.meal] = 'cart:' + c.id; delete sd[slotPick.meal + '_side']; manual = true; slotPick = null; }}>{c.name}{c.people ? ` · ${c.people}` : ''}</button>
            {/each}
            <button class="chip newp" onclick={() => { ui.cartFor = { start: planWeekStart(), day: slotPick.day, meal: slotPick.meal }; slotPick = null; openCart('new'); go('trip'); }}>＋ New project list</button>
          </div>
        </div>
        <p class="small muted" style="margin:12px 0 4px">Or pick a recipe</p>
        {#each opts(slotPick.meal).length ? opts(slotPick.meal) : picked as r (r.id)}
          <button class="sheet-row" class:on={sd[slotPick.meal] === r.id} onclick={() => { if (sd[slotPick.meal] !== r.id) delete sd[slotPick.meal + '_side']; sd[slotPick.meal] = r.id; manual = true; slotPick = null; }}>
            <Dish {r} size={44} round={8} /><span class="grow"><b>{short(r)}</b><br><span class="small muted">{r.when}{r.cuisine ? ` · ${r.cuisine}` : ''}</span><br><MealFacts {r} compact /></span>
          </button>
        {/each}
        <button class="sheet-row" class:on={!sd[slotPick.meal]} onclick={() => { sd[slotPick.meal] = ''; delete sd[slotPick.meal + '_side']; delete sd[slotPick.meal + '_more']; manual = true; slotPick = null; }}><span style="font-size:24px">🍴</span><span class="grow"><b>Eating out / nothing</b></span></button>
      </div>
    {/if}
  {/if}

  <div class="card">
    <h3 style="margin:0">Ready?</h3>
    <p class="small muted" style="margin:4px 0 8px">{picked.length ? `${picked.length} recipe${picked.length === 1 ? '' : 's'} picked.` : 'Pick at least one recipe.'} <b>Start</b> builds your shopping list and clears last week's checkmarks (history is kept).</p>
    <div class="row">
      <button onclick={() => save(true)} disabled={saving || !picked.length}>{#if saving}<span class="spinner"></span>{/if} Start</button>
      <button class="ghost" onclick={() => save(false)} disabled={saving || !picked.length}>Save Draft</button>
      <button class="quiet" onclick={removePlan} disabled={saving}>Delete Plan</button>
    </div>
  </div>
  {/if}
  <AdSlot slot="plan-bottom" format="rect" />
</div>

<style>
  .sugg { display: flex; align-items: center; gap: 8px; margin: 4px 0 6px 8px; padding: 6px 8px; border: 1.5px dashed var(--accent); border-radius: 10px; background: var(--accent-soft); }
  .sgv { padding: 5px 8px; flex: none; }
  .projslot { border: 1.5px solid var(--accent); background: var(--accent-soft); text-align: left; display: block; }
  .howbtn { flex: 1; font-size: 16px; padding: 12px; }
  .estbar { position: sticky; top: 6px; z-index: 5; display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; width: 100%; justify-content: flex-start; text-align: left; background: var(--accent-soft); color: var(--ink); border: 1px solid var(--accent); border-radius: 12px; padding: 8px 12px; margin: 0 0 10px; font-weight: 400; box-shadow: 0 2px 8px rgba(0,0,0,.06); }
  .estbar b { color: var(--accent-dark, var(--accent)); }
  .keep { font-size: 20px; color: var(--muted); padding: 4px 8px; }
  .keep.on { color: #d6336c; }
  .wside { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 2px 8px 6px 54px; color: var(--ink); }
  .wside .quiet { font-size: 12px; }
  .sidehint .quiet { font-size: 11px; font-weight: 500; color: var(--muted); }
  /* one box per meal: the main dish on top, anything served with it listed inside the same box */
  #weekgrid .wslots { grid-template-columns: 1fr; gap: 10px; }
  .mealbox { border: 1px solid var(--line); border-radius: 12px; background: var(--card); overflow: hidden; }
  .mealbox.empty { border-style: dashed; background: transparent; }
  .mealbox .wslot { border: 0; border-radius: 0; background: var(--card); }
  .mealbox .swrap { border-radius: 0; }
  .mealbox .projslot { border: 0; border-radius: 0; }
  .mealbox.multi { border-color: var(--accent); }
  .wdish { display: flex; align-items: center; gap: 8px; padding: 6px 8px 6px 12px; border-top: 1px solid var(--line); font-size: 13px; }
  .wdish b { font-weight: 600; }
  .wdish .quiet { font-size: 13px; padding: 2px 6px; }
  .wdish.sidehint { border-top-style: dashed; padding: 4px 12px; }
  .wwith { font-size: 10px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); width: 30px; flex: none; }
  .wemo { font-size: 20px; width: 28px; text-align: center; }
  .sugg::before { content: 'Suggestion'; position: absolute; top: -8px; left: 10px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--accent); background: var(--card); padding: 0 4px; }
  .sugg { position: relative; margin-top: 10px !important; }
  .addplus { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; padding: 0; border-radius: 50%; display: grid; place-items: center; font: 600 16px/1 system-ui, sans-serif; background: var(--card); color: var(--accent); border: 1px solid var(--line); z-index: 2; }
  .addplus:hover { background: var(--accent-soft, #e7eefb); }
  .wk-sum { margin: 10px 0 4px; padding: 10px; border-radius: 12px; background: var(--accent-soft); }
  .wk-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 6px; text-align: center; }
  .wk-row span { background: #fff; border-radius: 10px; padding: 6px 2px; display: flex; flex-direction: column; }
  .wk-row b { font-size: 16px; }
  .wk-row small { font-size: 11px; color: var(--muted); }
  .wday-tot { display: block; font-size: 10px; font-weight: 500; color: var(--muted); line-height: 1.25; margin-top: 4px; text-transform: none; }
  .wmac { display: block; font-size: 11px; color: var(--muted); font-weight: 400; }
  .pan-pick { margin: 10px 0; padding: 10px; border-radius: 12px; background: var(--accent-soft); }
  .pan-pick .cnt { display: inline-block; min-width: 18px; padding: 0 5px; border-radius: 9px; background: var(--accent); color: #fff; font-size: 11px; font-weight: 700; }
  .pan-pick .soon { font-size: 10px; color: #b45309; font-weight: 700; }
  .dstrip { display: flex; gap: 4px; margin: 0 0 6px; }
  .dstrip button { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 6px 0 5px; border-radius: 12px; background: var(--card); color: var(--ink); border: 1px solid var(--line); font-weight: 500; min-width: 0; }
  .dstrip button span { font-size: 11px; color: var(--muted); }
  .dstrip button b { font-size: 16px; }
  .dstrip button i { width: 5px; height: 5px; border-radius: 50%; background: transparent; }
  .dstrip button i.has { background: var(--accent); }
  .dstrip button.on { background: var(--accent); color: #fff; border-color: var(--accent); }
  .dstrip button.on span { color: #fff; opacity: .85; }
  .dstrip button.on i.has { background: #fff; }
  .dstrip button.drop { outline: 3px solid var(--accent); outline-offset: 2px; transform: scale(1.06); }
  :global(body.dragging-meal) { user-select: none; -webkit-user-select: none; }
  .wslot { -webkit-touch-callout: none; }
  .dnav { display: flex; align-items: center; gap: 8px; margin: 4px 0 8px; }
  .dnav .arrow { font-size: 24px; padding: 2px 14px; line-height: 1; }
  .dnav .arrow:disabled { opacity: .3; }
  .week { touch-action: pan-y; min-height: 200px; }
  #weekgrid .wday { display: block; }
  .dtot { text-align: center; margin: -4px 0 8px; }
  .sp-big { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; background: var(--accent-soft, #e7eefb); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; font-weight: 400; margin-bottom: 8px; }
  .sp-swaps { margin: -2px 0 10px; padding-left: 8px; border-left: 3px solid var(--accent-soft, #e7eefb); }
  .sp-proj { background: #fff7e8; border: 1px solid #f1dfb8; border-radius: 12px; padding: 10px 12px; }
  .sp-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .sp-chips .newp { border-style: dashed; }
</style>
