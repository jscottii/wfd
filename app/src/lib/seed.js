// Seed data (from the original Apps Script version)
/**
 * Data.gs — seed data: stores, shopping list, recipes, timeline, week plan.
 * Edit the Google Sheet (not this file) after setup; this only seeds it.
 */

import { RECIPES as SITE_RECIPES } from '../../site/content.js';
var HOME_DEFAULT = '';

/** id, name, address used for routing, auto price source, links */
var STORES_SEED = [
  { id: 'sbf',    name: "Safeway",   short: "Safeway", address: "",          source: 'serpapi', serpMerchant: 'Safeway',        hours: '', ad: 'https://www.safeway.com/weeklyad', enabled: true },
  { id: 'tj',     name: "Trader Joe's",     short: "Trader Joe's",       address: "",  source: 'traderjoes',                              hours: '',      ad: 'https://www.traderjoes.com/home/products', enabled: true },
  { id: 'tgt',    name: "Target",       short: "Target",             address: "",            source: 'target',                                  hours: '',     ad: 'https://www.target.com/weekly-ad', enabled: true },
  { id: 'go',     name: "Grocery Outlet",       short: "Grocery Outlet",     address: "",      source: 'manual',                                  hours: '',      ad: 'https://www.groceryoutlet.com/circulars', enabled: false },
  { id: 'costco', name: "Costco",           short: "Costco",             address: "",        source: 'manual',                                  hours: '',  ad: 'https://www.costco.com/warehouse-locations', enabled: false, bulk: true }
];

/**
 * Shopping list.
 * q      = search phrase sent to store sites
 * must   = words that must appear in a matched product title (lowercase)
 * units  = how many store units to buy (multiplies the unit price)
 * est    = fallback estimate for the needed quantity (USD) when no live price
 *          costco values are [packPrice, packNote, perNeededQtyPrice]
 */
var ITEMS_SEED = [
  ['peppers','Produce','Bell peppers','3','Fajitas','bell peppers',['pepper'],1,{}],
  ['onions','Produce','Yellow onions','2 large','Fajitas, chili','yellow onion',['onion'],1,{}],
  ['garlic','Produce','Garlic','2 heads','Chili, salmon','garlic',['garlic'],1,{}],
  ['limes','Produce','Limes','1','Fajitas','lime',['lime'],1,{}],
  ['lemons','Produce','Lemons','1','Salmon','lemon',['lemon'],1,{}],
  ['green-beans','Produce','Green beans','1 lb','Salmon','fresh green beans',['green bean'],1,{}],
  ['parsley','Produce','Parsley','1 bunch','Salmon','italian parsley',['parsley'],1,{}],
  ['spinach','Produce','Baby spinach','5 oz','Baked ziti','baby spinach',['spinach'],1,{}],
  ['bananas','Produce','Bananas','2','Overnight oats','bananas',['banana'],1,{}],
  ['chicken-breasts','Meat','Boneless skinless chicken breasts','1.5 lb','Fajitas','boneless skinless chicken breasts',['chicken','breast'],1,{}],
  ['ground-turkey','Meat','Ground turkey','1 lb','Chili','ground turkey',['turkey'],1,{}],
  ['salmon','Seafood','Salmon fillets','4 fillets','Salmon','salmon fillets',['salmon'],1,{}],
  ['sour-cream','Dairy & Eggs','Sour cream','8 oz','Fajitas','sour cream',['sour cream'],1,{}],
  ['cheddar','Dairy & Eggs','Shredded cheddar','8 oz','Chili','shredded cheddar cheese 8 oz',['cheddar'],1,{}],
  ['ricotta','Dairy & Eggs','Ricotta','15 oz','Baked ziti','ricotta cheese 15 oz',['ricotta'],1,{}],
  ['mozzarella','Dairy & Eggs','Shredded mozzarella','8 oz','Baked ziti','shredded mozzarella 8 oz',['mozzarella'],1,{}],
  ['parmesan','Dairy & Eggs','Grated parmesan','5 oz','Baked ziti','grated parmesan',['parm'],1,{}],
  ['eggs','Dairy & Eggs','Large eggs','1 dozen','Baked ziti','large eggs dozen',['egg'],1,{}],
  ['butter','Dairy & Eggs','Butter','1 lb','Salmon','butter 1 lb',['butter'],1,{}],
  ['milk','Dairy & Eggs','Whole milk','½ gallon','Overnight oats','whole milk half gallon',['milk'],1,{}],
  ['greek-yogurt','Dairy & Eggs','Plain Greek yogurt','16 oz','Overnight oats','plain greek yogurt 16 oz',['greek','yogurt'],1,{}],
  ['oats','Pantry','Rolled oats','18 oz','Overnight oats','rolled oats',['oat'],1,{}],
  ['peanut-butter','Pantry','Peanut butter','16 oz','Overnight oats','peanut butter 16 oz',['peanut butter'],1,{}],
  ['maple-syrup','Pantry','Maple syrup','8 oz','Overnight oats','pure maple syrup',['maple'],1,{}],
  ['chia-seeds','Pantry','Chia seeds','6 oz','Overnight oats','chia seeds',['chia'],1,{}],
  ['tortillas','Pantry','Flour tortillas','8 count','Fajitas','flour tortillas',['tortilla'],1,{}],
  ['crushed-tomatoes','Pantry','Crushed tomatoes','28 oz can','Chili','crushed tomatoes 28 oz',['crushed','tomato'],1,{}],
  ['kidney-beans','Pantry','Kidney beans','2 × 15 oz cans','Chili','kidney beans 15 oz',['kidney'],2,{}],
  ['black-beans','Pantry','Black beans','15 oz can','Chili','black beans 15 oz',['black bean'],1,{}],
  ['broth','Pantry','Chicken broth','32 oz','Chili','chicken broth 32 oz',['chicken','broth|stock'],1,{}],
  ['ziti','Pantry','Ziti','1 lb','Baked ziti','ziti pasta',['ziti'],1,{}],
  ['marinara','Pantry','Marinara sauce','24 oz jar','Baked ziti','marinara sauce 24 oz',['marinara'],1,{}]
];

/** pantry items assumed on hand; shown as a checklist, not priced */
var PANTRY_CHECK = "Salt, black pepper, olive oil, chili powder, cumin, smoked paprika, oregano, dried basil, cinnamon, vanilla";

/** Starter recipes: written for WFD, the same ones as on wfdmeals.app (site/content.js). */
var STARTERS = ['peanut-butter-banana-overnight-oats', 'sheet-pan-chicken-fajitas', 'one-pot-turkey-chili', 'lemon-garlic-salmon-green-beans', 'baked-ziti-spinach'];
var KEEPS = {
  'peanut-butter-banana-overnight-oats': ['4 days', ''],
  'sheet-pan-chicken-fajitas': ['3–4 days', 'Yes, the filling only, up to 3 months'],
  'one-pot-turkey-chili': ['4 days', 'Yes, up to 3 months'],
  'lemon-garlic-salmon-green-beans': ['2 days', 'Best fresh'],
  'baked-ziti-spinach': ['4 days', 'Yes, unbaked, up to 3 months']
};
var RECIPES = STARTERS.map((slug, i) => {
  const r = SITE_RECIPES.find((x) => x.slug === slug);
  return { id: slug, n: i + 1, title: r.title, yield: `${r.serves} servings`, when: r.meal, fridge: KEEPS[slug][0], freeze: KEEPS[slug][1], ing: r.ing, steps: r.steps, tip: r.tips[0] || '', source: `https://wfdmeals.app/recipes/${slug}/` };
});
var RECIPE_SERVINGS_SEED = Object.fromEntries(STARTERS.map((slug) => [slug, SITE_RECIPES.find((x) => x.slug === slug).serves]));
var RECIPE_ITEMS_SEED = {
  'peanut-butter-banana-overnight-oats': { oats: 1, milk: 1, 'greek-yogurt': 1, 'peanut-butter': 1, 'maple-syrup': 1, 'chia-seeds': 1, bananas: 1 },
  'sheet-pan-chicken-fajitas': { 'chicken-breasts': 1, peppers: 1, onions: 1, limes: 1, tortillas: 1, 'sour-cream': 1 },
  'one-pot-turkey-chili': { 'ground-turkey': 1, onions: 1, garlic: 1, 'crushed-tomatoes': 1, 'kidney-beans': 2, 'black-beans': 1, broth: 1, cheddar: 1 },
  'lemon-garlic-salmon-green-beans': { salmon: 1, 'green-beans': 1, butter: 1, garlic: 1, lemons: 1, parsley: 1 },
  'baked-ziti-spinach': { ziti: 1, marinara: 1, ricotta: 1, eggs: 1, spinach: 1, mozzarella: 1, parmesan: 1 }
};

export { HOME_DEFAULT, STORES_SEED, ITEMS_SEED, PANTRY_CHECK, RECIPES, RECIPE_SERVINGS_SEED, RECIPE_ITEMS_SEED };
