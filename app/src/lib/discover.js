// Finding new recipes: TheMealDB (free, by cuisine or meal type) and any recipe page that publishes schema.org Recipe data.
const MEALDB = 'https://www.themealdb.com/api/json/v1/1';

// the cuisines people pick most; TheMealDB "areas" behind each
export const CUISINES = [
  ['American', ['American', 'Canadian']], ['Mexican', ['Mexican']], ['Italian', ['Italian']], ['Chinese', ['Chinese']],
  ['Japanese', ['Japanese']], ['Thai', ['Thai']], ['Indian', ['Indian']], ['Korean', ['South Korean']],
  ['Vietnamese', ['Vietnamese']], ['Filipino', ['Filipino']], ['Mediterranean', ['Greek', 'Turkish', 'Lebanese']],
  ['French', ['French']], ['Spanish', ['Spanish', 'Portuguese']], ['Middle Eastern', ['Egyptian', 'Moroccan', 'Tunisian', 'Syrian', 'Iranian']],
  ['Caribbean', ['Jamaican', 'Cuban', 'Puerto Rican', 'Trinidadian']], ['Latin American', ['Brazilian', 'Peruvian', 'Argentine', 'Colombian', 'Venezuelan']],
  ['British & Irish', ['British', 'Irish']], ['African', ['Kenyan', 'Nigerian', 'Ethiopian', 'South African', 'Ghanaian']],
];
export const MEAL_TYPES = [['Breakfast', 'Breakfast'], ['Chicken', 'Chicken'], ['Beef', 'Beef'], ['Pork', 'Pork'], ['Seafood', 'Seafood'], ['Vegetarian', 'Vegetarian'], ['Vegan', 'Vegan'], ['Pasta', 'Pasta'], ['Lamb', 'Lamb'], ['Sides', 'Side'], ['Dessert', 'Dessert']];

const STAPLE = /^(salt|pepper|black pepper|water|oil|olive oil|vegetable oil|cooking spray|sugar|flour|ice)$/i;
function sectionOf(name) {
  const s = ' ' + name.toLowerCase().replace(/[^a-z ]+/g, ' ') + ' ';
  const has = (re) => re.test(s);
  if (has(/ (can|canned|jar|sauce|paste|broth|stock|dried|powder|ground (cumin|coriander|ginger|cinnamon|turmeric)|masala|spice|seasoning|vinegar|soy|rice|pasta|noodles?|beans|lentils|flour|sugar|honey|syrup|oats|nuts?) /)) return 'Pantry';
  if (has(/ frozen /)) return 'Frozen';
  if (has(/ (milk|cheese|butter|cream|yogurt|yoghurt|eggs?|parmesan|mozzarella|feta|cheddar) /)) return 'Dairy & Eggs';
  if (has(/ (onions?|garlic|peppers?|tomato(es)?|potato(es)?|carrots?|celery|lettuce|spinach|kale|cabbage|cilantro|coriander leaves|parsley|basil|mint|limes?|lemons?|ginger|chil(l)?i(es)?|mushrooms?|zucchini|squash|avocados?|apples?|bananas?|berries|scallions?|leeks?|cucumbers?|broccoli|cauliflower|shallots?|corn|herbs?|jalapenos?) /)) return 'Produce';
  if (has(/ (chicken|beef|pork|lamb|turkey|sausages?|bacon|ham|steak|mince|fish|salmon|shrimp|prawns?|tuna|cod|crab|mussels|clams|thighs|breasts?) /)) return 'Meat & Seafood';
  if (has(/ (bread|buns?|tortillas?|pitas?|baguette|rolls?) /)) return 'Bakery';
  return 'Pantry';
}
// "1 tablespoon garam masala" → "garam masala": you buy a jar, not a tablespoon
const SMALL = /^[\d\s½¼¾⅓⅔⅛./-]+\s*(teaspoons?|tsp|tablespoons?|tbsp|tbs|cups?|cloves?|pinch(es)?|dash(es)?|sprigs?|handful|stalks?|bunch)\b\.?\s*(of\s+)?/i;
const shopLine = (l) => l.replace(/\s*\((optional|or more|to taste)[^)]*\)/gi, '').replace(SMALL, '').replace(/,\s*(minced|diced|chopped|sliced|cut|peeled|grated|crushed|finely|thinly|to taste|divided|softened|melted)[^,]*$/i, '').trim();
/** Typed ingredient lines → things to buy: [{ name, line, section }]. Skips salt, water and the like, and "For the sauce:" headings. */
export function shoppingFromLines(lines) {
  const out = [];
  for (const raw of lines || []) {
    const l0 = String(raw).trim(); if (!l0 || /:$/.test(l0)) continue;
    const line = shopLine(l0); if (!line) continue;
    const name = line.replace(/^[\d\s½¼¾⅓⅔⅛./-]+/, '').replace(/^(lbs?|pounds?|oz|ounces?|g|grams?|kg|ml|l|liters?|cans?|jars?|packages?|pkgs?|bags?|boxes?|bunch(es)?|heads?|cloves?|large|medium|small|whole)\b\.?\s*(of\s+)?/i, '').replace(/^((finely|roughly|thinly|freshly)\s+)?(chopped|minced|diced|sliced|grated|shredded|crushed|packed)\s+/i, '').replace(/\s+/g, ' ').trim();
    if (!name || STAPLE.test(name)) continue;
    out.push({ name: name[0].toUpperCase() + name.slice(1), line, section: sectionOf(line) });
  }
  return out;
}
const mealOf = (cat) => /breakfast/i.test(cat) ? 'Breakfast' : /dessert/i.test(cat) ? 'Snack' : /side|starter/i.test(cat) ? 'Side' : 'Dinner';
const splitSteps = (t) => {
  const lines = String(t || '').split(/\r?\n+|(?<=\.)\s+(?=STEP|\d+\.)/).map((x) => x.replace(/^\s*(step\s*\d+[:.]?|\d+[.)])\s*/i, '').trim()).filter((x) => x.length > 3);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\*|^note:/i.test(l)) continue;                                    // side notes aren't steps
    if (/:$/.test(l) && lines[i + 1]) { lines[i + 1] = l.replace(/:$/, '') + ' — ' + lines[i + 1]; continue; }   // "Sauté eggplant:" heads the next line
    out.push(l);
  }
  return out;
};

function toParsed({ title, servings, yieldText, cuisine, when, ing, steps, url, shopping, calories, image }) {
  return { shopping, recipes: [{ title, servings: servings || 4, yieldText: yieldText || `${servings || 4} servings`, when, fridge: '', freeze: '', ing, steps, tip: '', url, cuisine, calories, image }] };
}

/** TheMealDB meal → the shape buildImport takes. */
export function fromMealDb(m) {
  const ing = [], shopping = [];
  for (let i = 1; i <= 20; i++) {
    const name = String(m['strIngredient' + i] || '').trim(), meas = String(m['strMeasure' + i] || '').trim();
    if (!name) continue;
    ing.push(`${meas} ${name}`.trim());
    if (!STAPLE.test(name)) shopping.push({ line: shopLine(`${/^\d/.test(meas) ? meas.replace(/(\d)([a-z])/i, '$1 $2') + ' ' : ''}${name}`), section: sectionOf(name) });
  }
  return toParsed({ title: m.strMeal, servings: 4, cuisine: m.strArea, when: mealOf(m.strCategory), ing, steps: splitSteps(m.strInstructions),
    url: m.strSource || `https://www.themealdb.com/meal/${m.idMeal}`, shopping, image: m.strMealThumb || '' });
}

/** schema.org Recipe (from a recipe page) → the shape buildImport takes. */
export function fromJsonLd(r, url) {
  const ing = (r.recipeIngredient || r.ingredients || []).map((x) => String(x).replace(/\s+/g, ' ').trim()).filter(Boolean);
  const flat = (x) => Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? (x.itemListElement ? flat(x.itemListElement) : [x.text || x.name || '']) : [String(x || '')];
  const steps = flat(r.recipeInstructions).flatMap((t) => splitSteps(t.replace(/<[^>]+>/g, ' ')));
  const y = Array.isArray(r.recipeYield) ? r.recipeYield[0] : r.recipeYield;
  const servings = Number(String(y || '').match(/\d+/)?.[0]) || 4;
  const cat = [].concat(r.recipeCategory || []).join(' ');
  const shopping = ing.map(shopLine).filter((l) => l && !STAPLE.test(l.replace(/^[\d\s½¼¾⅓⅔./-]+/, '').trim())).map((line) => ({ line, section: sectionOf(line) }));
  return toParsed({ title: String(r.name || 'Recipe').replace(/&amp;/g, '&'), servings, yieldText: String(y || ''), cuisine: [].concat(r.recipeCuisine || [])[0] || '',
    when: mealOf(cat), ing, steps, url, shopping, calories: Math.round(Number(String(r.nutrition?.calories || '').match(/[\d.]+/)?.[0])) || null,
    image: (() => { const im = Array.isArray(r.image) ? r.image[0] : r.image; return typeof im === 'string' ? im : im?.url || ''; })() });
}

// every answer is kept for 6 hours (and shared by requests already on the way), so tapping chips back and forth is instant
const cache = new Map();
const get = (path) => {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.p;
  const p = fetch(MEALDB + path).then((r) => { if (!r.ok) throw new Error('The recipe finder is busy. Try again in a moment.'); return r.json(); });
  p.catch(() => cache.delete(path));
  cache.set(path, { at: Date.now(), p });
  return p;
};
const singular = (w) => w.replace(/ies$/, 'y').replace(/(ch|sh|x|s|o)es$/, '$1').replace(/([^s])s$/, '$1');
/** Search by recipe name, by each word, and by ingredient ("chicken", "tacos", "beef chili"), best matches first. */
async function searchIdeas(search) {
  const q = search.toLowerCase().trim().replace(/\s+/g, ' ');
  const words = q.split(' ').filter((w) => w.length > 2 && !/^(and|with|the|for|easy|best|recipe|recipes)$/.test(w));
  const names = [...new Set([q, singular(q), ...words, ...words.map(singular)])];
  const ingr = [...new Set([words.join('_'), ...words.map(singular)])].filter(Boolean);
  const cuisine = CUISINES.find(([c]) => c.toLowerCase() === q || c.toLowerCase() === singular(q));
  const type = MEAL_TYPES.find(([t]) => t.toLowerCase() === q || t.toLowerCase() === singular(q));
  const pull = (path, how) => get(path).then((j) => (j.meals || []).map((m) => ({ m, how }))).catch(() => []);
  const lists = await Promise.all([
    ...names.map((n) => pull(`/search.php?s=${encodeURIComponent(n)}`, 'name')),
    ...ingr.map((i) => pull(`/filter.php?i=${encodeURIComponent(i)}`, 'ingredient')),
    ...(cuisine ? cuisine[1].map((a) => pull(`/filter.php?a=${encodeURIComponent(a)}`, 'cuisine')) : []),
    ...(type ? [pull(`/filter.php?c=${encodeURIComponent(type[1])}`, 'type')] : []),
  ]);
  const score = (m, how) => { const t = m.strMeal.toLowerCase(); return (t.includes(q) || t.includes(singular(q)) ? 100 : 0) + words.filter((w) => t.includes(singular(w))).length * 20 + (how === 'name' ? 10 : how === 'ingredient' ? 5 : 0); };
  const best = new Map();
  for (const { m, how } of lists.flat()) { const sc = score(m, how); if (!best.has(m.idMeal) || best.get(m.idMeal).sc < sc) best.set(m.idMeal, { m, sc }); }
  return [...best.values()].sort((a, b) => b.sc - a.sc).map(({ m }) => shape(m));
}
/** Recipe ideas for any of the cuisines, any of the meal types, or a search: [{id, title, thumb, area}] */
export async function findIdeas({ cuisines = [], types = [], search = '' }) {
  if (search) return searchIdeas(search);
  const areas = cuisines.flatMap((c) => (CUISINES.find((x) => x[0] === c) || [c, [c]])[1]);
  const cats = types.map((t) => (MEAL_TYPES.find((x) => x[0] === t) || [t, t])[1]).filter(Boolean);
  const pull = (path, extra = {}) => get(path).then((j) => (j.meals || []).map((m) => ({ ...m, ...extra }))).catch(() => []);
  let byArea = null, byCat = null;
  if (areas.length) byArea = (await Promise.all(areas.map((a) => pull(`/filter.php?a=${encodeURIComponent(a)}`, { strArea: a })))).flat();
  if (cats.length) byCat = (await Promise.all(cats.map((c) => pull(`/filter.php?c=${encodeURIComponent(c)}`)))).flat();
  let list = byArea && byCat ? byArea.filter((m) => byCat.some((x) => x.idMeal === m.idMeal)) : byArea || byCat || [];
  if (!byArea && !byCat) list = (await Promise.all(['Chicken', 'Beef', 'Vegetarian', 'Seafood', 'Pasta'].map((c) => pull(`/filter.php?c=${c}`)))).flat();
  const seen = new Set(); list = list.filter((m) => !seen.has(m.idMeal) && seen.add(m.idMeal));
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }   // a fresh mix each time
  return list.map(shape);
}
const shape = (m) => ({ id: m.idMeal, title: m.strMeal, thumb: m.strMealThumb, area: m.strArea || '' });
export async function mealDetail(id) { const m = (await get(`/lookup.php?i=${id}`)).meals?.[0]; if (!m) throw new Error('That recipe is gone.'); return m; }

/** New recipes built around pantry items: TheMealDB can filter by one ingredient at a time, so ask once per item
 *  (trying "chicken_breast", then just "chicken") and rank meals by how many of the chosen items they use. */
export async function findByIngredients(names) {
  const tries = (n) => {
    const w = String(n).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((x) => x.length > 2 && !/^(fresh|frozen|canned|large|small|boneless|skinless|organic|whole|dried|ground|can|jar|bag|box|pack)$/.test(x));
    const out = [];
    if (w.length >= 2) out.push(w.slice(-2).join('_'));
    if (w.length) out.push(w[w.length - 1].replace(/(ies)$/, 'y').replace(/(oes|ses)$/, (m) => m.slice(0, -2)).replace(/([^s])s$/, '$1'));
    return [...new Set(out)];
  };
  const hits = new Map();
  await Promise.all(names.map(async (n) => {
    for (const q of tries(n)) {
      const meals = (await get(`/filter.php?i=${encodeURIComponent(q)}`).catch(() => ({}))).meals || [];
      if (!meals.length) continue;
      meals.forEach((m) => { const h = hits.get(m.idMeal) || { ...shape(m), uses: [] }; if (!h.uses.includes(n)) h.uses.push(n); hits.set(m.idMeal, h); });
      break;
    }
  }));
  return [...hits.values()].sort((a, b) => b.uses.length - a.uses.length || Math.random() - 0.5);
}
