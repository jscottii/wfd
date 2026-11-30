// Food families, so a pantry search for "pasta" finds rigatoni and pappardelle, and a list of everyday
// ingredients to suggest while you type what you have.
export const FAMILIES = {
  pasta: ['pasta', 'spaghetti', 'penne', 'rigatoni', 'pappardelle', 'fettuccine', 'linguine', 'tagliatelle', 'farfalle', 'fusilli', 'rotini', 'ziti', 'macaroni', 'orzo', 'lasagna', 'lasagne', 'bucatini', 'orecchiette', 'conchiglie', 'shells', 'angel hair', 'capellini', 'vermicelli', 'ravioli', 'tortellini', 'gnocchi', 'egg noodles', 'ditalini', 'cavatappi', 'campanelle', 'radiatori', 'gemelli', 'paccheri', 'mafaldine'],
  noodles: ['noodles', 'ramen', 'udon', 'soba', 'rice noodles', 'lo mein', 'glass noodles', 'vermicelli', 'pho noodles', 'egg noodles', 'chow mein', 'pancit', 'bihon', 'canton'],
  rice: ['rice', 'jasmine', 'basmati', 'arborio', 'brown rice', 'white rice', 'wild rice', 'sushi rice', 'sticky rice', 'glutinous rice', 'calrose'],
  grains: ['quinoa', 'farro', 'barley', 'couscous', 'bulgur', 'oats', 'oatmeal', 'polenta', 'grits', 'cornmeal', 'millet', 'freekeh', 'rice'],
  bread: ['bread', 'baguette', 'sourdough', 'tortilla', 'tortillas', 'pita', 'naan', 'buns', 'rolls', 'bagel', 'bagels', 'english muffin', 'croissant', 'brioche', 'ciabatta', 'flatbread', 'wraps', 'hamburger buns', 'hot dog buns', 'pandesal'],
  cheese: ['cheese', 'cheddar', 'mozzarella', 'parmesan', 'parmigiano', 'pecorino', 'feta', 'goat cheese', 'ricotta', 'gouda', 'swiss', 'provolone', 'brie', 'monterey jack', 'pepper jack', 'cotija', 'queso', 'cream cheese', 'blue cheese', 'gruyere', 'halloumi', 'mascarpone', 'burrata', 'american cheese', 'colby'],
  dairy: ['milk', 'butter', 'cream', 'heavy cream', 'half and half', 'sour cream', 'yogurt', 'greek yogurt', 'buttermilk', 'eggs', 'cheese', 'cream cheese', 'ghee', 'kefir', 'evaporated milk', 'condensed milk'],
  poultry: ['chicken', 'chicken breast', 'chicken thighs', 'drumsticks', 'wings', 'turkey', 'ground turkey', 'duck', 'rotisserie chicken'],
  beef: ['beef', 'ground beef', 'steak', 'chuck', 'brisket', 'sirloin', 'ribeye', 'flank steak', 'short ribs', 'stew meat', 'roast'],
  pork: ['pork', 'bacon', 'ham', 'sausage', 'chorizo', 'pork chops', 'pork shoulder', 'pork belly', 'ground pork', 'prosciutto', 'pancetta', 'salami', 'pepperoni', 'hot dogs'],
  meat: ['chicken', 'turkey', 'beef', 'pork', 'lamb', 'bacon', 'ham', 'sausage', 'steak', 'ground beef', 'ground turkey', 'chorizo', 'veal', 'duck', 'goat'],
  seafood: ['fish', 'salmon', 'tuna', 'shrimp', 'prawns', 'cod', 'tilapia', 'halibut', 'mahi', 'crab', 'lobster', 'scallops', 'clams', 'mussels', 'sardines', 'anchovies', 'squid', 'catfish', 'trout', 'bangus', 'tinapa'],
  fish: ['fish', 'salmon', 'tuna', 'cod', 'tilapia', 'halibut', 'mahi', 'sardines', 'anchovies', 'catfish', 'trout', 'snapper', 'sea bass'],
  beans: ['beans', 'black beans', 'pinto beans', 'kidney beans', 'cannellini', 'white beans', 'great northern', 'navy beans', 'garbanzo', 'chickpeas', 'lentils', 'split peas', 'edamame', 'refried beans', 'mung beans'],
  nuts: ['nuts', 'almonds', 'walnuts', 'pecans', 'cashews', 'peanuts', 'pistachios', 'hazelnuts', 'macadamia', 'pine nuts', 'peanut butter', 'almond butter', 'sunflower seeds', 'pumpkin seeds', 'sesame seeds', 'chia seeds', 'flax'],
  fruit: ['apple', 'apples', 'banana', 'bananas', 'orange', 'oranges', 'lemon', 'lemons', 'lime', 'limes', 'grapes', 'strawberries', 'blueberries', 'raspberries', 'blackberries', 'mango', 'pineapple', 'peach', 'peaches', 'pear', 'pears', 'cherries', 'watermelon', 'cantaloupe', 'kiwi', 'avocado', 'plums', 'grapefruit', 'clementines', 'cranberries', 'raisins', 'dates', 'figs', 'pomegranate', 'papaya', 'coconut'],
  berries: ['strawberries', 'blueberries', 'raspberries', 'blackberries', 'cranberries', 'berries'],
  citrus: ['lemon', 'lemons', 'lime', 'limes', 'orange', 'oranges', 'grapefruit', 'clementines', 'calamansi', 'mandarin'],
  vegetables: ['onion', 'onions', 'garlic', 'carrots', 'celery', 'potatoes', 'sweet potatoes', 'tomatoes', 'bell pepper', 'bell peppers', 'jalapeno', 'broccoli', 'cauliflower', 'spinach', 'kale', 'lettuce', 'cabbage', 'zucchini', 'squash', 'butternut squash', 'cucumber', 'mushrooms', 'green beans', 'peas', 'corn', 'asparagus', 'brussels sprouts', 'eggplant', 'beets', 'radishes', 'leeks', 'shallots', 'scallions', 'green onions', 'bok choy', 'arugula', 'fennel', 'okra', 'artichoke', 'snap peas'],
  greens: ['spinach', 'kale', 'lettuce', 'romaine', 'arugula', 'chard', 'collard greens', 'cabbage', 'bok choy', 'mixed greens', 'spring mix'],
  herbs: ['basil', 'cilantro', 'parsley', 'mint', 'rosemary', 'thyme', 'oregano', 'dill', 'sage', 'chives', 'tarragon', 'bay leaves', 'lemongrass'],
  spices: ['salt', 'pepper', 'black pepper', 'cumin', 'paprika', 'smoked paprika', 'chili powder', 'cayenne', 'cinnamon', 'nutmeg', 'turmeric', 'garlic powder', 'onion powder', 'oregano', 'red pepper flakes', 'curry powder', 'garam masala', 'coriander', 'ginger', 'cloves', 'allspice', 'italian seasoning', 'taco seasoning', 'five spice', 'cardamom', 'bay leaves'],
  oil: ['olive oil', 'vegetable oil', 'canola oil', 'avocado oil', 'sesame oil', 'coconut oil', 'oil', 'cooking spray'],
  vinegar: ['vinegar', 'balsamic', 'red wine vinegar', 'white wine vinegar', 'apple cider vinegar', 'rice vinegar', 'cane vinegar'],
  sauces: ['soy sauce', 'fish sauce', 'oyster sauce', 'hoisin', 'sriracha', 'hot sauce', 'ketchup', 'mustard', 'mayonnaise', 'mayo', 'bbq sauce', 'barbecue sauce', 'salsa', 'pesto', 'marinara', 'tomato sauce', 'tomato paste', 'worcestershire', 'teriyaki', 'ranch', 'tahini', 'gochujang', 'curry paste', 'enchilada sauce', 'alfredo'],
  baking: ['flour', 'sugar', 'brown sugar', 'powdered sugar', 'baking soda', 'baking powder', 'yeast', 'vanilla', 'cocoa', 'chocolate chips', 'cornstarch', 'honey', 'maple syrup', 'molasses'],
  sweeteners: ['sugar', 'brown sugar', 'honey', 'maple syrup', 'agave', 'molasses', 'powdered sugar', 'stevia'],
  canned: ['canned tomatoes', 'diced tomatoes', 'crushed tomatoes', 'tomato sauce', 'tomato paste', 'coconut milk', 'broth', 'stock', 'beans', 'tuna', 'corn', 'chickpeas', 'soup'],
  broth: ['broth', 'stock', 'chicken broth', 'beef broth', 'vegetable broth', 'bouillon'],
  snacks: ['chips', 'crackers', 'pretzels', 'popcorn', 'granola bars', 'cookies', 'nuts', 'trail mix'],
  cereal: ['cereal', 'oats', 'oatmeal', 'granola', 'cornflakes', 'cheerios'],
  drinks: ['coffee', 'tea', 'juice', 'orange juice', 'soda', 'sparkling water', 'milk', 'almond milk', 'oat milk', 'wine', 'beer'],
  frozen: ['frozen peas', 'frozen corn', 'frozen vegetables', 'frozen berries', 'ice cream', 'frozen pizza', 'frozen fries', 'frozen shrimp', 'frozen dumplings'],
  tofu: ['tofu', 'tempeh', 'seitan'],
  protein: ['chicken', 'turkey', 'beef', 'pork', 'fish', 'salmon', 'shrimp', 'tofu', 'tempeh', 'eggs', 'beans', 'lentils', 'chickpeas'],
};
// other words people search with
const ALIAS = { 'pastas': 'pasta', noodle: 'noodles', veggies: 'vegetables', veggie: 'vegetables', vegetable: 'vegetables', veg: 'vegetables', produce: 'vegetables', fruits: 'fruit', berry: 'berries', herb: 'herbs', spice: 'spices', seasoning: 'spices', seasonings: 'spices', oils: 'oil', sauce: 'sauces', condiments: 'sauces', condiment: 'sauces', nut: 'nuts', seeds: 'nuts', bean: 'beans', legumes: 'beans', lentil: 'beans', grain: 'grains', cheeses: 'cheese', breads: 'bread', meats: 'meat', chicken: 'poultry', poultry: 'poultry', seafood: 'seafood', shellfish: 'seafood', snack: 'snacks', cereals: 'cereal', drink: 'drinks', beverages: 'drinks', stock: 'broth', sweetener: 'sweeteners', sugar: 'sweeteners', baking: 'baking', can: 'canned', cans: 'canned', 'canned goods': 'canned', proteins: 'protein', 'green': 'greens', salad: 'greens' };

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
const sing = (w) => w.replace(/(ies)$/, 'y').replace(/(oes)$/, 'o').replace(/([^s])s$/, '$1');
/** The family a search word stands for (e.g. "pasta", "veggies"), or null. */
export function familyOf(q) { const k = norm(q); return FAMILIES[k] ? k : ALIAS[k] || (FAMILIES[sing(k)] ? sing(k) : null); }
/** Does this item name belong to the family? Matches whole words, so "pepper" doesn't match "peppermint". */
export function inFamily(name, fam) {
  const n = ` ${norm(name)} `, list = FAMILIES[fam] || [];
  return list.some((w) => { const x = norm(w); return n.includes(` ${x} `) || n.includes(` ${sing(x)} `) || n.includes(` ${x}s `); });
}
/** Pantry search: plain text match, or everything in a family when the search is one ("pasta" → rigatoni, penne…). */
export function pantryMatch(name, q) {
  const t = norm(q); if (!t) return true;
  if (norm(name).includes(t)) return true;
  const fam = familyOf(t); return fam ? inFamily(name, fam) : false;
}

// ── suggestions while typing ──
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
let base = null;
const ABSTRACT = new Set(['vegetables', 'spices', 'herbs', 'sauces', 'baking', 'canned', 'frozen', 'snacks', 'drinks', 'protein', 'meat', 'dairy', 'grains', 'poultry', 'seafood', 'sweeteners', 'greens', 'citrus', 'berries', 'fruit', 'oil', 'nuts', 'beans', 'fish']);
const everyday = () => base || (base = [...new Set(Object.values(FAMILIES).flat().filter((w) => !ABSTRACT.has(w)).map(cap))]);
// what most kitchens buy, so these come first when they fit what you typed
const COMMON = new Set('milk eggs bread butter cheese chicken rice pasta bananas banana apples onions garlic potatoes tomatoes carrots lettuce spinach yogurt coffee cereal flour sugar salt olive oil ground beef bacon orange juice lemons limes avocado broccoli strawberries blueberries grapes beans tortillas peanut butter oats'.split(' '));
const rank = (x) => (COMMON.has(x.toLowerCase()) ? 0 : 1) * 100 + x.length;
/** Up to `n` ingredient names that fit what you've typed so far: names starting with it first, then any word starting with it. */
export function completions(typed, extra = [], n = 6) {
  const t = norm(typed); if (t.length < 1) return [];
  const all = [...new Set([...extra.map((x) => String(x || '').trim()).filter(Boolean), ...everyday()])];
  const seen = new Set(), out = [];
  const push = (x) => { const k = x.toLowerCase(); if (!seen.has(k) && k !== t) { seen.add(k); out.push(x); } };
  all.filter((x) => norm(x).startsWith(t)).sort((a, b) => rank(a) - rank(b)).forEach(push);
  all.filter((x) => norm(x).split(' ').some((w) => w.startsWith(t))).sort((a, b) => rank(a) - rank(b)).forEach(push);
  if (t.length >= 3) all.filter((x) => norm(x).includes(t)).forEach(push);
  return out.slice(0, n);
}

// Live suggestions from Open Food Facts' food categories and ingredients (an open, worldwide grocery database), e.g. "pap" → Pappardelle.
const GENERIC = /\b(foods?|products?|based|beverages and|meals|dishes|preparations?|mixes|specialities|fresh|dried|frozen|canned|organic)\b/i;
const offCache = new Map();
export async function offSuggest(typed, n = 6) {
  const t = String(typed || '').trim().toLowerCase(); if (t.length < 2) return [];
  if (offCache.has(t)) return offCache.get(t);
  try {
    // both food categories (Rigatoni, Pappardelle) and ingredients (Spinach, Tahini)
    const get = (tt) => fetch(`https://world.openfoodfacts.org/api/v3/taxonomy_suggestions?tagtype=${tt}&lc=en&limit=${n * 3}&string=${encodeURIComponent(t)}`).then((r) => r.json()).then((j) => j.suggestions || []).catch(() => []);
    const raw = (await Promise.all([get('categories'), get('ingredients')])).flat();
    const name = (x) => String(typeof x === 'string' ? x : x?.name || x?.tag || x?.text || '').replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim();
    const out = [...new Set(raw.map(name).filter((x) => x && x.split(' ').length <= 3 && !GENERIC.test(x)).map((x) => x.charAt(0).toUpperCase() + x.slice(1)))]
      .sort((a, b) => (b.toLowerCase().startsWith(t) ? 1 : 0) - (a.toLowerCase().startsWith(t) ? 1 : 0)).slice(0, n);
    offCache.set(t, out); return out;
  } catch { return []; }
}
