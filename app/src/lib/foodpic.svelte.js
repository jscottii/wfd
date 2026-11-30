// Pictures of ingredients for the shopping list, from TheMealDB's ingredient photos (free, no key).
import { loadIngredients } from './fuzzy.js';
import { tokens } from './pantry.js';

export const foodPics = $state({ names: [] });
let started = false;
export function loadFoodPics() {
  if (started) return; started = true;
  loadIngredients().then((n) => { foodPics.names = n; });
}
const cache = new Map();
/** The closest TheMealDB ingredient for a shopping item ("Boneless chicken thighs" → "Chicken Thighs"), or ''. */
export function picName(name) {
  const key = String(name || '').toLowerCase();
  if (cache.has(key) && foodPics.names.length) return cache.get(key);
  const t = tokens(name); if (!t.length) return '';
  let best = '', score = 0;
  for (const n of foodPics.names) {
    const w = tokens(n); if (!w.length) continue;
    const hit = w.filter((x) => t.includes(x)).length;
    if (!hit || !t.includes(w.at(-1)) || hit < w.length) continue;   // every word of the photo's name, ending on the same food
    const s = hit + (w.at(-1) === t.at(-1) ? 1 : 0) - (t.length - hit) * 0.1;
    if (s > score) { score = s; best = n; }
  }
  if (foodPics.names.length) cache.set(key, best);
  return best;
}
// file names are the ingredient name in lower case with _ for spaces: lime-small.png, chicken_thighs-medium.png
export const picUrl = (n, small = true) => (n ? `https://www.themealdb.com/images/ingredients/${encodeURIComponent(n.toLowerCase().replace(/\s+/g, '_'))}-${small ? 'small' : 'medium'}.png` : '');

const EMOJI = [[/produce|fruit|vegetable/i, '🥬'], [/meat|poultry/i, '🥩'], [/seafood|fish/i, '🐟'], [/dairy|egg|cheese/i, '🧀'], [/bakery|bread/i, '🍞'], [/frozen/i, '🧊'], [/spice|season/i, '🧂'], [/drink|beverage/i, '🥤'], [/snack/i, '🍿'], [/household|paper|clean/i, '🧻']];
export const emojiFor = (cat = '', name = '') => EMOJI.find(([re]) => re.test(cat) || re.test(name))?.[1] || '🛒';
