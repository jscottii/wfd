<script>
  import { onDestroy, onMount, untrack } from 'svelte';
  import { app, addPantry, callProxy, toast, track } from '../lib/db.svelte.js';
  import { matchItem } from '../lib/pantry.js';
  import { CONTAINERS, SIZE_UNITS, joinContainer } from '../lib/units.js';
  const mode = app.settings.units === 'metric' ? 'metric' : 'imperial';
  // the package size from the label ("15.25 oz (432 g)" → 15.25 oz), in your units when the label has them
  const UNIT = { oz: 'oz', 'fl oz': 'fl oz', floz: 'fl oz', lb: 'lb', lbs: 'lb', g: 'g', gr: 'g', kg: 'kg', ml: 'ml', cl: 'cl', l: 'L', ct: 'ct', count: 'ct', pcs: 'ct', pieces: 'ct', eggs: 'ct' };
  function sizeOf(q) {
    const found = [...String(q || '').toLowerCase().matchAll(/([\d]+(?:[.,]\d+)?)\s*(fl\.?\s?oz|floz|oz|lbs?|kg|gr?|ml|cl|l|ct|count|pcs|pieces|eggs)\b/g)]
      .map((m) => { let n = Number(m[1].replace(',', '.')), u = UNIT[m[2].replace(/\.|\s/g, '').replace('floz', 'fl oz')] || UNIT[m[2]]; if (u === 'cl') { n *= 10; u = 'ml'; } return { n, u }; }).filter((x) => x.u && x.n > 0);
    return found.find((x) => SIZE_UNITS[mode].includes(x.u)) || found[0] || null;
  }
  // what it comes in, from the package info, else a good guess from the kind of food
  function containerOf(p) {
    const t = `${(p.packaging_tags || []).join(' ')} ${p.packaging || ''}`.toLowerCase();
    const pick = [['can', /\bcan\b|\btin\b|en:can|metal/], ['jar', /jar/], ['bottle', /bottle/], ['carton', /carton|tetra/], ['tub', /tub|pot\b/], ['box', /box|cardboard/], ['bag', /bag|pouch|sachet|wrapper/]].find(([, re]) => re.test(t));
    if (pick) return pick[0];
    const c = `${(p.categories_tags || []).join(' ')} ${p.product_name || ''}`.toLowerCase();
    return /canned|beans|soup|tomato-paste|tuna/.test(c) ? 'can' : /milks?\b|juice|broth|stock|eggs/.test(c) ? 'carton' : /cereal|pasta|cracker|cookie|tea/.test(c) ? 'box' : /sauce|ketchup|dressing|oil|vinegar|syrup|drink|water|soda/.test(c) ? 'bottle' : /jam|peanut-butter|spread|salsa|pickle/.test(c) ? 'jar' : /yogurt|ice-cream|cream-cheese|butter/.test(c) ? 'tub' : /chips|snack|rice|flour|sugar|nuts|frozen|bread|coffee/.test(c) ? 'bag' : 'pack';
  }
  // Fill the pantry with the camera: scan barcodes (free product lookup), or snap a photo of a shelf or the fridge
  // (an AI lists what it sees). Everything lands in a list to check before it's added.
  let { onclose } = $props();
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
        if (name) { const sz = sizeOf(p.quantity); return { name: name.replace(/\s+/g, ' '), brand: (p.brands || '').split(',')[0].trim(), amount: (p.quantity || '').replace(/\s+/g, ' ').trim(), container: containerOf({ ...p, product_name: name }), size: sz?.n ?? null, sizeUnit: sz?.u || SIZE_UNITS[mode][0] }; }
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
    if (row) Object.assign(row, p, { looking: false, name: p.name || '' });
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

  async function addAll() {
    const rows = found.filter((f) => f.on && f.name.trim()).map((f) => {
      const it = matchItem(f.name, app.items);
      // "2 can (15 oz)": how many, what they come in, and each one's size, so the pantry knows how much you have
      const amount = f.container ? joinContainer(f.count || 1, f.container, f.size, f.sizeUnit) : f.count > 1 ? `${f.count} × ${f.amount || 'pack'}` : f.amount || '';
      return { item_id: it?.id || null, name: it ? it.name : f.name.trim(), amount };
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
    <div class="spread"><h2 style="margin:0">Add with the camera</h2><button class="quiet" onclick={() => { stopCamera(); onclose(); }} aria-label="Close">✕</button></div>
    <div class="seg" style="margin:10px 0">
      <button class:on={tab === 'barcode'} onclick={() => (tab = 'barcode')}>▦ Scan barcodes</button>
      <button class:on={tab === 'photo'} onclick={() => (tab = 'photo')}>📸 Photo of shelf or fridge</button>
    </div>
    {#if err}<div class="err small">⚠️ {err}</div>{/if}

    {#if tab === 'barcode'}
      <div class="cam">
        <video bind:this={video} playsinline muted autoplay></video>
        {#if !running}<button class="cam-start" onclick={startCamera} disabled={busy === 'cam'}>{#if busy === 'cam'}<span class="spinner"></span>{/if} Start camera</button>{:else}<span class="cam-aim" aria-hidden="true"></span>{/if}
      </div>
      <p class="small muted" style="margin:6px 0 0">Hold each barcode flat in the box, about a hand's length away. It buzzes when it reads one. Scan the same item twice to count 2.</p>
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
      <p class="small muted" style="margin:6px 0 0">One shelf or fridge door at a time works best. You'll check the list before anything is added.</p>
    {/if}

    {#if found.length}
      <h3 style="margin:14px 0 4px">Found ({found.filter((f) => f.on).length} to add)</h3>
      {#each found as f, i (f.code || f.name + i)}
        <div class="list-row" class:flash={flash && flash === f.code} style="gap:8px">
          <input type="checkbox" style="width:22px;height:22px" bind:checked={f.on} aria-label="Add {f.name || 'item'}" />
          <div class="grow">
            {#if f.looking}<span class="small muted"><span class="spinner"></span> Looking up {f.code}…</span>
            {:else}
              <input bind:value={f.name} placeholder={f.code ? `Not found (${f.code}). Type its name` : 'Name'} style="padding:6px" />
              <span class="small muted">{f.brand}</span>
              {#if !f.looking && f.code}
                <div class="pk">
                  <select bind:value={f.container} aria-label="What it comes in">{#each CONTAINERS as c}<option value={c}>{c}</option>{/each}</select>
                  <span class="small muted">of</span>
                  <input type="number" min="0" step="any" inputmode="decimal" bind:value={f.size} placeholder="size" aria-label="Size of each" />
                  <select bind:value={f.sizeUnit} aria-label="Size unit">{#each SIZE_UNITS[mode] as u}<option value={u}>{u}</option>{/each}{#if f.sizeUnit && !SIZE_UNITS[mode].includes(f.sizeUnit)}<option value={f.sizeUnit}>{f.sizeUnit}</option>{/if}</select>
                </div>
              {/if}
            {/if}
          </div>
          <!-- how many of this you have -->
          <div class="qty" aria-label="How many">
            <button type="button" class="ghost" aria-label="One fewer" onclick={() => (f.count = Math.max(1, (f.count || 1) - 1))}>−</button>
            <input type="number" min="1" inputmode="numeric" value={f.count || 1} aria-label="How many {f.name || 'of this'}" onchange={(e) => (f.count = Math.max(1, Math.round(+e.currentTarget.value) || 1))} />
            <button type="button" class="ghost" aria-label="One more" onclick={() => (f.count = (f.count || 1) + 1)}>+</button>
          </div>
        </div>
      {/each}
      <div class="row sticky-actions"><button onclick={addAll} disabled={busy === 'add' || !found.some((f) => f.on && f.name.trim())}>{#if busy === 'add'}<span class="spinner"></span>{/if} Add to pantry</button></div>
    {/if}
  </div>
</div>

<style>
  .scan { max-width: 520px; }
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
