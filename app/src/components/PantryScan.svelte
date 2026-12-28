<script>
  import { onDestroy, onMount, untrack } from 'svelte';
  import { photoAiOk } from '../lib/photo-ok.js';
  import { app, addPantry, updatePantry, callProxy, toast, track, addExtras, setHave, editPurchase, itemById, storeById } from '../lib/db.svelte.js';
  import { matchItem } from '../lib/pantry.js';
  import { CONTAINERS, SIZE_UNITS, joinContainer } from '../lib/units.js';
  import { sizeOf as sizeOfLib, containerOf } from '../lib/packsize.js';
  const mode = app.settings.units === 'metric' ? 'metric' : 'imperial';
  // how many: whole ones or any part (0.25, 1.75); − from 1 goes to ½, then ¼
  const half = (v) => { const n = Math.round(Number(String(v).replace(',', '.')) * 100) / 100; return n > 0 ? n : 1; };   // any amount: 0.25, 1.75…
  const less = (c = 1) => (c > 1 ? Math.max(1, Math.round((c - 1) * 100) / 100) : c > 0.5 ? 0.5 : c > 0.25 ? 0.25 : c);
  const more = (c = 1) => (c < 1 ? 1 : Math.round((c + 1) * 100) / 100);
  // package size and container: see lib/packsize.js
  const sizeOf = (q) => sizeOfLib(q, mode);

  // Fill the pantry with the camera: scan barcodes (free product lookup), or snap a photo of a shelf or the fridge
  // (an AI lists what it sees). Everything lands in a list to check before it's added.
  // target 'cart': scanning at the store puts things in your cart instead, with the store, how many and the price
  let { onclose, target = 'pantry', stores = [], storeId = '' } = $props();
  const cart = target === 'cart';
  let cartStore = $state(untrack(() => storeId || stores[0]?.id || ''));
  const remembered = (code) => { try { return localStorage.getItem('wfd-bc:' + code) || ''; } catch { return ''; } };
  // which shopping item a scan is: one you matched this barcode to before, else the closest name
  const itemFor = (f) => (f.code && itemById(remembered(f.code))) || (f.name.trim() ? matchItem(f.name, app.items) : null);
  const knownPrice = (it, sid) => { const e = it && app.prices[it.id]?.[sid]; return e && e.price > 0 && !e.notFound ? e.price : null; };
  const money = (n) => (n == null || isNaN(n) ? '' : '$' + Number(n).toFixed(2));
  // fill in the price you've seen at this store, unless you've typed your own
  $effect(() => { const sid = cartStore; if (!cart) return; untrack(() => { for (const f of found) if (!f.priceTyped && !f.looking) f.price = knownPrice(itemFor(f), sid); }); });
  let tab = $state('barcode'), found = $state([]), err = $state(''), busy = $state(''), video = $state(null), running = $state(false);
  let controls = null, last = '', lastAt = 0, flash = $state('');

  // ---- barcodes ----
  // Open Food Facts stores most US products under a 13-digit code, so try the scanned code and its 12/13-digit twin.
  // Each try gives up after a few seconds so a slow answer never leaves "Looking up…" spinning.
  async function lookup(code) {
    const tries = [...new Set([code, code.length === 12 ? '0' + code : code.length === 13 && code[0] === '0' ? code.slice(1) : code])];
    for (const c of tries) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
      try {
        const j = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(c)}.json?fields=product_name,product_name_en,generic_name,brands,quantity,packaging,packaging_tags,categories_tags`, { signal: ctl.signal }).then((r) => r.json());
        const p = j.product || {};
        const name = (p.product_name_en || p.product_name || p.generic_name || '').trim();
        if (name) { const sz = sizeOf(p.quantity); const inner = Number(String(p.quantity || '').match(/(\d+)\s*[x×]\s*\d/i)?.[1]) || 1; return { inner, name: name.replace(/\s+/g, ' '), brand: (p.brands || '').split(',')[0].trim(), amount: (p.quantity || '').replace(/\s+/g, ' ').trim(), container: containerOf({ ...p, product_name: name }), size: sz?.n ?? null, sizeUnit: sz?.u || SIZE_UNITS[mode][0] }; }
      } catch {} finally { clearTimeout(t); }
    }
    return { name: '', brand: '', amount: '', container: 'pack', size: null, sizeUnit: SIZE_UNITS[mode][0] };
  }
  async function onCode(code, manual = false) {
    const now = Date.now();
    // holding the same barcode in view keeps reading it; only count it again once it's been out of view for a moment
    if (!manual && code === last && now - lastAt < 2500) { lastAt = now; return; }
    last = code; lastAt = now;
    navigator.vibrate?.(40);
    const dup = found.find((f) => f.code === code);
    if (dup) {
      dup.count = (dup.count || 1) + 1; found = [...found];
      // say what happened, so a second scan of the same thing isn't a mystery
      toast(`Scanned again: ${dup.name || 'this item'} is now ×${dup.count}. Use − if that was a mistake.`);
      flash = code; setTimeout(() => flash === code && (flash = ''), 1200);
      return;
    }
    found = [{ code, name: '', amount: '', brand: '', on: true, count: 1, looking: true, container: 'pack', size: null, sizeUnit: SIZE_UNITS[mode][0] }, ...found];
    const p = await lookup(code);
    // update the row through the list (the list holds its own reactive copy, so changing the original did nothing)
    const row = found.find((f) => f.code === code);
    if (row) {
      Object.assign(row, p, { looking: false, name: p.name || (cart && itemById(remembered(code))?.name) || '' });
      if (cart && !row.priceTyped) row.price = knownPrice(itemFor(row), cartStore);
    }
  }
  // Phones differ a lot here, so: the browser's own barcode reader when it has one (Android Chrome), else ZXing tuned
  // for grocery barcodes; a sharper camera stream with continuous focus; and two fallbacks that always work:
  // a photo of the barcode, or typing the numbers.
  const RETAIL = ['ean_13', 'upc_a', 'ean_8', 'upc_e', 'code_128'];
  let stream = null, timer = 0, typed = $state('');
  async function zxing() {
    const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A, BarcodeFormat.EAN_8, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128]], [DecodeHintType.TRY_HARDER, true]]);
    return new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
  }
  async function nativeDetector() {
    try { if (!('BarcodeDetector' in window)) return null; const ok = await window.BarcodeDetector.getSupportedFormats(); const f = RETAIL.filter((x) => ok.includes(x)); return f.length ? new window.BarcodeDetector({ formats: f }) : null; } catch { return null; }
  }
  async function startCamera() {
    if (running || busy === 'cam' || !video) return;
    err = ''; busy = 'cam';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can’t use the camera here. Use “Photo of the barcode” below instead.');
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      video.srcObject = stream; video.muted = true; video.setAttribute('playsinline', ''); video.setAttribute('autoplay', '');
      await video.play();
      try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch {}
      running = true;
      const det = await nativeDetector();
      if (det) {
        const loop = async () => { if (!running) return; try { const [c] = await det.detect(video); if (c?.rawValue) onCode(c.rawValue); } catch {} timer = setTimeout(loop, 150); };
        loop();
      } else {
        controls = await (await zxing()).decodeFromVideoElement(video, (res) => { if (res) onCode(res.getText()); });
      }
      track('barcode_camera', { native: !!det });
      try { localStorage.setItem('wfd-cam-ok', '1'); } catch {}
    } catch (e) {
      stopCamera();
      if (/Permission|NotAllowed/i.test(e?.name + e?.message)) try { localStorage.removeItem('wfd-cam-ok'); } catch {}
      err = /Permission|NotAllowed/i.test(e?.name + e?.message) ? 'Camera access was blocked. Allow the camera for wfdmeals.app in your phone’s settings, or use “Photo of the barcode” below.' : (e?.message || String(e));
    }
    busy = '';
  }
  function stopCamera() {
    running = false; clearTimeout(timer);
    try { controls?.stop(); } catch {} controls = null;
    try { stream?.getTracks().forEach((t) => t.stop()); } catch {} stream = null;
    if (video) video.srcObject = null;
  }
  onDestroy(stopCamera);
  // turn the camera on right away if you've already allowed it (no extra "Start camera" tap)
  onMount(async () => {
    let ok = false;
    try { ok = (await navigator.permissions?.query({ name: 'camera' }))?.state === 'granted'; } catch {}
    if (!ok) try { ok = localStorage.getItem('wfd-cam-ok') === '1'; } catch {}
    if (ok && tab === 'barcode' && !running && video) startCamera();
  });
  // a still photo of a barcode: works on every phone, even where the live camera doesn't
  async function onBarcodePhoto(e) {
    const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!file) return;
    err = ''; busy = 'bphoto';
    try {
      let code = '';
      const det = await nativeDetector();
      if (det) { const [c] = await det.detect(await createImageBitmap(file)); code = c?.rawValue || ''; }
      if (!code) { const url = URL.createObjectURL(file); try { code = (await (await zxing()).decodeFromImageUrl(url)).getText(); } catch {} URL.revokeObjectURL(url); }
      if (code) onCode(code, true); else err = 'Couldn’t read a barcode in that photo. Get close so the barcode fills most of the picture, with good light, or type the numbers.';
    } catch (x) { err = x.message; }
    busy = '';
  }
  function addTyped(e) { e.preventDefault(); const c = typed.replace(/\D/g, ''); if (c.length < 6) { err = 'Type the numbers under the barcode (usually 12 or 13 digits).'; return; } err = ''; onCode(c, true); typed = ''; }
  // leaving the barcode tab turns the camera off; coming back turns it on again (only reacts to the tab changing)
  let firstTab = true;
  $effect(() => { const t = tab; untrack(() => { if (firstTab) { firstTab = false; return; } if (t !== 'barcode') stopCamera(); else { let ok = false; try { ok = localStorage.getItem('wfd-cam-ok') === '1'; } catch {} if (ok) setTimeout(startCamera, 50); } }); });

  // ---- photo of a shelf / fridge ----
  async function shrink(file) {
    const img = await createImageBitmap(file);
    const s = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82).split(',')[1];
  }
  async function onPhoto(e) {
    const file = e.currentTarget.files?.[0]; e.currentTarget.value = '';
    if (!file) return;
    if (!photoAiOk('If you cancel, you can still scan barcodes.')) return;
    err = ''; busy = 'photo';
    try {
      const image = await shrink(file);
      const r = await callProxy({ action: 'vision-pantry', image });
      const rows = (r.items || []).map((x) => ({ name: x.name, amount: [x.amount, x.unit].filter(Boolean).join(' '), on: true, brand: '' }));
      if (!rows.length) err = 'We couldn’t make out any food in that photo. Try closer, with good light.';
      found = [...rows, ...found];
      track('pantry_photo', { items: rows.length });
    } catch (x) { err = x.message; }
    busy = '';
  }

  async function addToCart() {
    const rows = found.filter((f) => f.on && f.name.trim());
    if (!rows.length || !cartStore) return;
    busy = 'add';
    try {
      for (const f of rows) {
        let it = itemFor(f);
        if (!it) { await addExtras(f.name.trim()); it = matchItem(f.name, app.items); }   // not on your list yet: add it
        if (!it) continue;
        if (f.code) try { localStorage.setItem('wfd-bc:' + f.code, it.id); } catch {}
        const qty = f.count || 1, each = f.price === '' || f.price == null ? null : Number(f.price);
        const total = each == null ? null : Math.round(each * qty * 100) / 100;
        if (!it.have) await setHave([it.id], true, cartStore, { [it.id]: total });
        const p = app.purchases.find((x) => x.item_id === it.id && x.store_id === cartStore);
        if (each != null || qty !== 1) await editPurchase(p, { qty, unit: f.container && CONTAINERS.includes(f.container) ? f.container : 'each', unit_price: each, total }, it, cartStore);
        // what you bought goes in the pantry with its real size: "1 box (3 × 0.5 gal)"
        const amount = f.container && f.size ? joinContainer(qty, f.container, f.size, f.sizeUnit, f.inner) : '';
        const row = app.pantry.find((x) => x.item_id === it.id);
        if (amount && row) await updatePantry(row.id, { amount, ...(f.code ? { barcode: f.code } : {}) }).catch(() => updatePantry(row.id, { amount }));
      }
      toast(`🛒 ${rows.length} in your cart at ${storeById(cartStore)?.short || 'the store'}`); track('cart_scan', { items: rows.length });
      found = []; stopCamera(); onclose();
    } catch (x) { err = x.message; }
    busy = '';
  }
  async function addAll() {
    if (cart) return addToCart();
    const rows = found.filter((f) => f.on && f.name.trim()).map((f) => {
      const it = matchItem(f.name, app.items);
      // "2 can (15 oz)": how many, what they come in, and each one's size, so the pantry knows how much you have
      const amount = f.container ? joinContainer(f.count || 1, f.container, f.size, f.sizeUnit, f.inner) : (f.count || 1) !== 1 ? `${f.count} × ${f.amount || 'pack'}` : f.amount || '';
      return { item_id: it?.id || null, name: it ? it.name : f.name.trim(), amount, ...(f.code ? { barcode: f.code } : {}) };
    });
    if (!rows.length) return;
    busy = 'add';
    try { await addPantry(rows); toast(`✓ Added ${rows.length} to your pantry`); track('pantry_scan', { items: rows.length, via: tab }); found = []; stopCamera(); onclose(); }
    catch (x) { err = x.message; }
    busy = '';
  }
</script>

<div class="modal-back" role="presentation">
  <div class="modal card nocollapse scan">
    <div class="spread"><h2 style="margin:0">{cart ? 'Scan into your cart' : 'Add with the camera'}</h2><button class="quiet" onclick={() => { stopCamera(); onclose(); }} aria-label="Close">✕</button></div>
    {#if cart}
      <label class="f" style="margin:10px 0">Store you're at<select bind:value={cartStore}>{#each stores.length ? stores : app.stores.filter((x) => x.enabled !== false) as st (st.id)}<option value={st.id}>{st.short || st.name}</option>{/each}</select></label>
    {/if}
    <div class="seg" style="margin:10px 0" class:hide={cart}>
      <button class:on={tab === 'barcode'} onclick={() => (tab = 'barcode')}>▦ Scan barcodes</button>
      <button class:on={tab === 'photo'} onclick={() => (tab = 'photo')}>📸 Photo of shelf or fridge</button>
    </div>
    {#if err}<div class="err small">⚠️ {err}</div>{/if}

    {#if tab === 'barcode'}
      <div class="cam">
        <video bind:this={video} playsinline muted autoplay></video>
        {#if !running}<button class="cam-start" onclick={startCamera} disabled={busy === 'cam'}>{#if busy === 'cam'}<span class="spinner"></span>{/if} Start camera</button>{:else}<span class="cam-aim" aria-hidden="true"></span>{/if}
      </div>
      <p class="small muted" style="margin:6px 0 0">Hold each barcode flat in the box, about a hand's length away. It buzzes when it reads one. Scan the same item twice to count 2.{#if cart} Check the price and how many before adding them to your cart.{/if}</p>
      <div class="row" style="gap:6px;margin-top:8px">
        <label class="photo-btn ghostish"><input type="file" accept="image/*" capture="environment" onchange={onBarcodePhoto} hidden />{#if busy === 'bphoto'}<span class="spinner"></span> Reading…{:else}📷 Photo of the barcode{/if}</label>
      </div>
      <form class="row" style="gap:6px;margin-top:8px;flex-wrap:nowrap" onsubmit={addTyped}><input class="grow" inputmode="numeric" bind:value={typed} placeholder="Or type the barcode numbers" /><button class="ghost" disabled={!typed.trim()}>Look up</button></form>
    {:else if !app.canVision}
      <p class="small">Snapping a photo of a whole shelf needs photo recognition, which isn't switched on for WFD yet. Barcode scanning works now.</p>
      <button class="ghost" onclick={() => (tab = 'barcode')}>▦ Scan barcodes instead</button>
    {:else}
      <label class="photo-btn">
        <input type="file" accept="image/*" capture="environment" onchange={onPhoto} hidden />
        {#if busy === 'photo'}<span class="spinner"></span> Looking at your photo…{:else}📸 Take or choose a photo{/if}
      </label>
      <p class="small muted" style="margin:6px 0 0">One shelf or fridge door at a time works best. You'll check the list before anything is added. Anthropic's AI reads the photo, and WFD doesn't keep it.</p>
    {/if}

    {#if found.length}
      <h3 style="margin:14px 0 4px">Found ({found.filter((f) => f.on).length} to add){#if cart && found.some((f) => f.on && f.price > 0)} · {money(found.filter((f) => f.on && f.price > 0).reduce((a, f) => a + f.price * (f.count || 1), 0))}{/if}</h3>
      {#each found as f, i (f.code || f.name + i)}
        <div class="list-row" class:flash={flash && flash === f.code} style="gap:8px">
          <input type="checkbox" style="width:22px;height:22px" bind:checked={f.on} aria-label="Add {f.name || 'item'}" />
          <div class="grow">
            {#if f.looking}<span class="small muted"><span class="spinner"></span> Looking up {f.code}…</span>
            {:else}
              <input bind:value={f.name} placeholder={f.code ? `Not found (${f.code}). Type its name` : 'Name'} style="padding:6px" />
              <span class="small muted">{f.brand}</span>
              {#if cart}
                {@const it = itemFor(f)}
                <div class="small {it ? '' : 'muted'}" style="margin-top:2px">{it ? (it.have ? `✓ Already in your cart: ${it.name}` : `On your list: ${it.name}`) : 'Not on your list. It gets added.'}</div>
                <div class="pk"><span class="small muted">$</span><input type="number" min="0" step="0.01" inputmode="decimal" placeholder={(() => { const it = itemFor(f); const k = it && Object.values(app.prices[it.id] || {}).filter((e) => e?.price > 0 && !e.notFound).map((e) => e.price); return k?.length ? Math.min(...k).toFixed(2) : "price"; })()} aria-label="Price of each" value={f.price ?? ''} oninput={(e) => { f.price = e.currentTarget.value === '' ? null : Number(e.currentTarget.value); f.priceTyped = true; }} style="width:5.5em" /><span class="small muted">each{f.price > 0 && (f.count || 1) !== 1 ? ` · ${money(f.price * (f.count || 1))}` : ''}</span></div>
              {/if}
              {#if !f.looking && f.code}
                <div class="pk">
                  <select bind:value={f.container} aria-label="What it comes in">{#each CONTAINERS as c}<option value={c}>{c}</option>{/each}</select>
                  <span class="small muted">of</span>
                  <input type="number" min="1" step="1" inputmode="numeric" bind:value={f.inner} placeholder="1" aria-label="How many inside each" title="How many inside, like 3 half-gallons in a box" style="width:2.6em" />
                  <span class="small muted">×</span>
                  <input type="number" min="0" step="any" inputmode="decimal" bind:value={f.size} placeholder="size" aria-label="Size of each" />
                  <select bind:value={f.sizeUnit} aria-label="Size unit">{#each SIZE_UNITS[mode] as u}<option value={u}>{u}</option>{/each}{#if f.sizeUnit && !SIZE_UNITS[mode].includes(f.sizeUnit)}<option value={f.sizeUnit}>{f.sizeUnit}</option>{/if}</select>
                </div>
              {/if}
            {/if}
          </div>
          <!-- how many of this you have -->
          <div class="qty" aria-label="How many">
            <button type="button" class="ghost" aria-label="Less" onclick={() => (f.count = less(f.count))}>−</button>
            <input type="number" min="0" step="any" inputmode="decimal" value={f.count || 1} aria-label="How many {f.name || 'of this'}" onchange={(e) => (f.count = half(e.currentTarget.value))} />
            <button type="button" class="ghost" aria-label="More" onclick={() => (f.count = more(f.count))}>+</button>
          </div>
        </div>
      {/each}
      <div class="row sticky-actions"><button onclick={addAll} disabled={busy === 'add' || !found.some((f) => f.on && f.name.trim())}>{#if busy === 'add'}<span class="spinner"></span>{/if} {cart ? 'Add to cart' : 'Add to pantry'}</button></div>
    {/if}
  </div>
</div>

<style>
  .scan { max-width: 520px; }
  .hide { display: none; }
  .pk { display: flex; gap: 4px; align-items: center; margin-top: 4px; } .pk select, .pk input { padding: 4px 6px; font-size: 13px; width: auto; } .pk input { width: 4.5em; }
  .flash { animation: fl 1.2s ease-out; } @keyframes fl { 0%, 40% { background: var(--accent-soft); } 100% { background: transparent; } }
  .qty { display: flex; align-items: center; gap: 2px; flex: none; } .qty button { padding: 6px 10px; } .qty input { width: 3em; text-align: center; padding: 6px 2px; }
  .cam { position: relative; background: #111; border-radius: 12px; overflow: hidden; aspect-ratio: 4 / 3; display: grid; place-items: center; }
  .cam video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .cam-start { position: relative; z-index: 1; }
  .cam-aim { position: absolute; left: 15%; right: 15%; top: 32%; bottom: 32%; border: 3px solid #fff; border-radius: 10px; box-shadow: 0 0 0 999px rgba(0,0,0,.25); }
  .photo-btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 28px 12px; border: 2px dashed var(--accent); border-radius: 12px; color: var(--accent); font-weight: 700; cursor: pointer; background: var(--accent-soft); }
  .sticky-actions { position: sticky; bottom: -14px; background: var(--card); padding: 12px 0 6px; margin-top: 10px; border-top: 1px solid var(--line); }
</style>
