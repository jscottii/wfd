// Package sizes from product info ("15.25 oz (432 g)") and what a product comes in (can, bag, box…).
import { CONTAINERS, SIZE_UNITS } from './units.js';
// the package size from the label ("15.25 oz (432 g)" → 15.25 oz), in your units when the label has them
export const UNIT = { oz: 'oz', 'fl oz': 'fl oz', floz: 'fl oz', lb: 'lb', lbs: 'lb', g: 'g', gr: 'g', kg: 'kg', ml: 'ml', cl: 'cl', l: 'L', ct: 'ct', gal: 'gal', gallon: 'gal', gallons: 'gal', qt: 'qt', quart: 'qt', quarts: 'qt', count: 'ct', pcs: 'ct', pieces: 'ct', eggs: 'ct' };
export function sizeOf(q, mode = 'imperial') {
const found = [...String(q || '').toLowerCase().matchAll(/([\d]+(?:[.,]\d+)?)\s*(fl\.?\s?oz|floz|oz|lbs?|kg|gr?|ml|cl|gallons?|gal|quarts?|qt|l|ct|count|pcs|pieces|eggs)\b/g)]
  .map((m) => { let n = Number(m[1].replace(',', '.')), u = UNIT[m[2].replace(/\.|\s/g, '').replace('floz', 'fl oz')] || UNIT[m[2]]; if (u === 'cl') { n *= 10; u = 'ml'; } return { n, u }; }).filter((x) => x.u && x.n > 0);
return found.find((x) => SIZE_UNITS[mode].includes(x.u)) || found[0] || null;
}
// what it comes in, from the package info, else a good guess from the kind of food
export function containerOf(p) {
const t = `${(p.packaging_tags || []).join(' ')} ${p.packaging || ''}`.toLowerCase();
const pick = [['can', /\bcan\b|\btin\b|en:can|metal/], ['jar', /jar/], ['bottle', /bottle/], ['carton', /carton|tetra/], ['tub', /tub|pot\b/], ['box', /box|cardboard/], ['bag', /bag|pouch|sachet|wrapper/]].find(([, re]) => re.test(t));
if (pick) return pick[0];
const c = `${(p.categories_tags || []).join(' ')} ${p.product_name || ''}`.toLowerCase();
return /canned|beans|soup|tomato-paste|tuna|diced|crushed|stewed|chickpea|garbanzo|coconut milk|corn\b|pumpkin pur|enchilada sauce/.test(c) ? 'can' : /milks?\b|juice|broth|stock|eggs/.test(c) ? 'carton' : /cereal|pasta|rigatoni|penne|spaghetti|fusilli|macaroni|linguine|fettuccine|farfalle|orzo|lasagna|cracker|cookie|tea\b/.test(c) ? 'box' : /sauce|ketchup|dressing|oil|vinegar|syrup|drink|water|soda/.test(c) ? 'bottle' : /jam|peanut-butter|spread|salsa|pickle/.test(c) ? 'jar' : /yogurt|ice-cream|cream-cheese|butter/.test(c) ? 'tub' : /chips|snack|rice|flour|sugar|nuts|frozen|bread|coffee/.test(c) ? 'bag' : 'pack';
}
/** A pantry amount saved by an older barcode scan ("15 oz (425 g)", "2 × 15 oz") as "2 can (15 oz)", or null if it isn't one. */
export function fromScannedAmount(amount, name, mode = 'imperial') {
  const a = String(amount || '').trim(); if (!a) return null;
  if (/^\d+(?:\.\d+)?\s+(?:can|jar|bag|box|bottle|pack|carton|tub)\b/i.test(a)) return null;   // already in the new form
  const looksScanned = /×/.test(a) || /\(\s*[\d.,]+\s*(?:g|ml|kg|l|cl)\s*\)/i.test(a) || (mode === 'imperial' && /\b\d+(?:[.,]\d+)?\s*(?:g|ml|cl)\b/i.test(a));
  if (!looksScanned) return null;
  const n = Number(a.match(/^(\d+)\s*×/)?.[1]) || 1;
  const sz = sizeOf(a.replace(/^\d+\s*×\s*/, ''), mode); if (!sz) return null;
  const c = containerOf({ product_name: name });
  return `${n} ${c} (${Number(sz.n)} ${sz.u})`;
}

import { estimateFor } from './estimate.js';
const BARE = /^(?:1\s*(?:×\s*)?)?(?:pack|item|each)?$/i;
/** A better amount for a pantry row that has no package size yet: the size an older scan saved,
 *  else a typical size for that food. { amount, typical } or null when there's nothing to add. */
export function sizeFill(p, mode = 'imperial') {
  const a = String(p.amount || '').trim();
  if (/\(\s*(?:\d+\s*[×x]\s*)?[\d.]+\s*[a-z ]+\)$/i.test(a) && /^\d/.test(a) && CONTAINERS.some((c) => a.includes(` ${c} (`))) return null;   // already has one
  const exact = fromScannedAmount(a, p.name, mode);
  if (exact) return { amount: exact, typical: false };
  if (!BARE.test(a)) return null;                       // they wrote their own amount, leave it
  const e = estimateFor(p.name); if (!e || e.rough) return null;
  const sz = sizeOf(e.pack, mode); if (!sz || sz.u === 'ct') return null;
  const c = CONTAINERS.find((k) => new RegExp(`\\b${k}\\b`).test(e.pack)) || containerOf({ product_name: p.name });
  const n = Number(a.match(/^(\d+)/)?.[1]) || 1;
  return { amount: `${n} ${c} (${Number(sz.n)} ${sz.u})`, typical: true };
}
