// Trip planning: nearest stores + drive times (free maps) → optimizer → route line.
import { app, need, toast, owned, estimateFor, chainFactor, syncPriceWatch } from './db.svelte.js';
import { track } from './db.svelte.js';
import { nearestAndMatrix, routeLine, geocode, haversineMi } from './maps.js';
import { planTrips } from './optimizer.js';
import { scalePrices } from './planner.js';

export const trip = $state({ start: 'home', typed: '', here: null, busy: false, step: '', error: '', result: null, choice: 'best', line: null, stores: [], when: 0, geo: null });

export function startAddress() {
  if (trip.start === 'here' && trip.here) return `${trip.here.lat},${trip.here.lng}`;
  if (trip.start === 'typed' && trip.typed.trim()) return trip.typed.trim();
  return app.settings.homeAddress;
}

export function useMyLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This device can’t share its location.'));
    navigator.geolocation.getCurrentPosition(
      (p) => { trip.here = { lat: p.coords.latitude, lng: p.coords.longitude }; trip.start = 'here'; resolve(trip.here); },
      () => reject(new Error('Location permission was denied. You can type an address instead.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
}

/** A Costco-style estimate from what the item costs elsewhere for what you need (`regular`).
 *  Things that keep (pantry, frozen, household): the leftover goes in the pantry, so count the lower unit price.
 *  Fresh food: you pay for the whole bigger pack (about 2½ regular ones), so it only wins when you need a lot. */
function bulkPrice(regular, it, packs, st, pack = '') {
  const f = chainFactor(st);
  const fresh = /produce|dairy|bakery|meat|seafood|deli/i.test(it.cat || '');
  if (!fresh) return { price: Math.round(regular * f * 100) / 100, source: 'estimate', matched: 'bulk pack, the rest keeps' + (pack ? ` (${pack})` : '') };
  if (packs < 2) return null;   // a big pack of something fresh for one recipe: you'd throw most of it out
  return { price: Math.round((regular / packs) * Math.max(packs, 2.5) * f * 100) / 100, source: 'estimate', matched: `bulk pack (about ${Math.max(packs, 2.5)} regular ones)` };
}
export async function planTrip() {
  if (trip.busy) return;
  trip.busy = true; trip.error = ''; trip.step = 'Starting…';
  try {
    const s = app.settings, n = need();
    const items = app.items.filter((i) => n[i.id] > 0 && !owned(i) && !app.plan.notGot?.[i.id]);
    if (!items.length) { trip.result = { empty: true }; return; }
    const enabled = (Array.isArray(s.enabledStores) ? s.enabledStores : String(s.enabledStores || '').split(',')).map((x) => x.trim()).filter(Boolean);
    // a store with no saved address still counts when WFD looks up the nearest location of each chain (Costco usually has none saved)
    const stores = app.stores.filter((st) => st.enabled !== false && (!!st.address || (st.bulk && s.nearestStores !== false)) && enabled.includes(st.id) && (!st.bulk || s.costcoMember));
    // starting somewhere other than home ("Here" or a typed address): use the stores near that place, and "come back" means back there
    const away = trip.start !== 'home';
    const start = startAddress(), home = away ? start : s.homeAddress;
    const nm = await nearestAndMatrix(start, home, stores, away || s.nearestStores !== false, (t) => (trip.step = t), { away, radius: Number(s.storeRadius) || 25 });
    trip.geo = nm.start; trip.stores = nm.stores;
    if (trip.start === 'home') syncPriceWatch(items.map((i) => i.id), nm.start).catch(() => {});
    // stores beyond your store range (Settings, 25 mi by default) are left out
    const range = Number(s.storeRadius) || 25;
    const near = nm.stores.filter((st) => !st.lat || !nm.start || haversineMi(nm.start, st) <= range);
    if (!near.length) throw new Error(away
      ? `None of your store chains have a location within ${range} miles of ${trip.start === 'here' ? 'where you are' : '“' + trip.typed.trim() + '”'}. Try a nearby city, or widen the store range in Settings.`
      : `None of your stores are within ${range} miles. Open More → Stores → “Find stores near me”, or widen the store range in Settings.`);
    if (near.length < nm.stores.length) {
      const keep = new Set(['start', 'end', ...near.map((x) => x.id)]), idx = nm.matrix.nodes.map((id, i) => (keep.has(id) ? i : -1)).filter((i) => i >= 0);
      nm.matrix = { nodes: idx.map((i) => nm.matrix.nodes[i]), dist: idx.map((i) => idx.map((j) => nm.matrix.dist[i][j])), dur: idx.map((i) => idx.map((j) => nm.matrix.dur[i][j])) };
      nm.stores = near; trip.stores = near;
    }
    const prices = scalePrices(app.prices, items, n, nm.stores, s.costcoMode);
    // chains with no prices yet (found near a new address): estimate from what the item costs elsewhere
    const level = s.storeLevel || {};
    items.forEach((it) => {
      const row = prices[it.id] = prices[it.id] || {};
      const known = Object.entries(row).filter(([sid, e]) => e && e.price > 0 && !e.notFound && level[sid] == null).map(([, e]) => e.price).sort((a, b) => a - b);
      if (!known.length) return;
      const mid = known[Math.floor(known.length / 2)];
      nm.stores.forEach((st) => {
        if (row[st.id]?.price > 0 || row[st.id]?.notFound) return;
        if (st.bulk && level[st.id] == null && s.costcoMode !== 'unit') { const b = bulkPrice(mid, it, n[it.id] || 1, st); if (b) row[st.id] = b; return; }
        if (level[st.id] != null) row[st.id] = { price: Math.round(mid * level[st.id] * 100) / 100, source: 'estimate' };
      });
    });
    // items nobody has priced: a typical-price estimate, adjusted for each chain (cheaper at Costco, pricier at Safeway…)
    items.forEach((it) => {
      const row = (prices[it.id] = prices[it.id] || {});
      if (Object.values(row).some((e) => e && e.price > 0 && !e.notFound)) return;
      const est = estimateFor(it.name, it.cat); if (!est) return;
      const packs = n[it.id] || 1;
      nm.stores.forEach((st) => {
        if (row[st.id] && row[st.id].notFound) return;
        // Costco sells bigger packs: about 2½ regular packs at a lower unit price. Worth it when you need a lot,
        // and for things that keep (not a little fresh produce you'd throw out)
        if (st.bulk && s.costcoMode !== 'unit') { const b = bulkPrice(est.price * packs, it, packs, st, est.pack); if (b) row[st.id] = b; return; }
        row[st.id] = { price: Math.round(est.price * packs * chainFactor(st) * 100) / 100, source: 'estimate', matched: est.pack };
      });
    });
    // anything still unpriced: place it at a stop you're making anyway
    items.forEach((it) => {
      const row = (prices[it.id] = prices[it.id] || {});
      if (Object.values(row).some((e) => e && e.price != null && !e.notFound)) return;
      nm.stores.forEach((st) => { if (!st.bulk && !(row[st.id] && row[st.id].notFound)) row[st.id] = { price: 0, source: 'unpriced' }; });
    });
    const res = planTrips({ items, stores: nm.stores, prices, matrix: nm.matrix,
      settings: { mpg: +s.mpg, gasPrice: +s.gasPrice, timeValue: +s.timeValue, stopMinutes: +s.stopMinutes, maxStores: +s.maxStores,
        costcoMember: !!s.costcoMember, costcoMode: s.costcoMode, enabled: nm.stores.map((x) => x.id) },
      start, end: s.returnHome ? home : null });   // most trips end at the last store; "come back here" is optional
    res.itemCount = items.length;
    res.alreadyHave = app.items.filter((i) => n[i.id] > 0 && owned(i)).map((i) => i.id);
    trip.result = res; trip.choice = ['cheapest', 'fastest'].includes(s.tripChoice) ? s.tripChoice : 'best'; trip.when = Date.now();
    // for the owner dashboard: how the trip started, roughly where (rounded to ~10 km) and which store chains it used
    const r1 = (x) => (Number.isFinite(+x) ? Math.round(+x * 10) / 10 : undefined), best = res[trip.choice] || res.best;
    track('trip_planned', { items: items.length, start: trip.start, lat: r1(nm.start?.lat), lng: r1(nm.start?.lng),
      stores: [...new Set((best?.stores || []).map((x) => nm.stores.find((y) => y.id === x.id)?.short || x.short || x.name).filter(Boolean))] });
    await drawLine();
  } catch (e) {
    trip.error = String(e.message || e);
  } finally { trip.busy = false; trip.step = ''; }
}

export function chosen() {
  const r = trip.result; if (!r || r.empty) return null;
  return r[trip.choice] || r.best;
}

export async function drawLine() {
  const p = chosen(); trip.line = null;
  if (!p || !trip.geo) return;
  const byId = Object.fromEntries(trip.stores.map((s) => [s.id, s]));
  // the line ends at the last store, unless "come back" is on: then back home, or back to where you started
  const back = app.settings.returnHome ? (trip.start === 'home' ? await geocode(app.settings.homeAddress).catch(() => null) : trip.geo) : null;
  const pts = [trip.geo, ...p.stores.map((s) => byId[s.id]), back].filter(Boolean);
  try { trip.line = { ...(await routeLine(pts)), pts }; } catch (_) { trip.line = { coords: null, pts }; }
}

