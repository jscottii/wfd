<script>
  import { app, need, itemById, saveReceipt, toast, callProxy, addExtras } from '../lib/db.svelte.js';
  import { matchItem } from '../lib/pantry.js';
  import { parseReceiptText, matchReceipt } from '../lib/receipts.js';
  import { trip } from '../lib/trip.svelte.js';
  import { photoAiOk } from '../lib/photo-ok.js';
  let { go, onclose = null } = $props();

  let storeId = $state(''), file = $state(null), preview = $state(''), step = $state(''), pct = $state(0), rows = $state(null), err = $state(''), text = $state(''), date = $state(new Date().toISOString().slice(0, 10)), saving = $state(false), done = $state(null);
  let n = $derived(need());
  let planned = $derived.by(() => {   // items the trip planned at this store
    const plan = trip.result?.[trip.choice] || trip.result?.best;
    const st = plan?.stores?.find((s) => s.id === storeId);
    return st ? st.items.map((i) => i.id) : [];
  });
  const fmt = (x) => (x == null || x === '' ? '—' : '$' + Number(x).toFixed(2));

  // receipts are tall and the print is small: keep plenty of pixels
  async function photoData(maxSide = 2200) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  // for the on-phone reader: grey, stretched contrast and big enough letters, which it reads far better
  async function cleanedForOcr() {
    const img = await createImageBitmap(file);
    const k = Math.max(1, Math.min(2.5, 1800 / img.width));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    let lo = 255, hi = 0;
    for (let i = 0; i < px.length; i += 16) { const v = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const span = Math.max(40, hi - lo);
    for (let i = 0; i < px.length; i += 4) { let v = (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2] - lo) * 255 / span; v = v > 150 ? 255 : v < 90 ? 0 : v; px[i] = px[i + 1] = px[i + 2] = v; }
    g.putImageData(d, 0, 0);
    return c;
  }
  let fromAi = null;   // what the receipt reader found: { store, date, total, lines }
  async function read() {
    if (!file) return;
    err = ''; rows = null; done = null; fromAi = null; pct = 0;
    // 1) the receipt reader on the server: handles crumpled paper, abbreviations and "2 @ 1.99" lines
    step = 'Reading receipt…';
    if (app.canVision && photoAiOk('If you cancel, your phone reads it instead, which is slower and misses more.')) try {
      const image = (await photoData()).toDataURL('image/jpeg', 0.85).split(',')[1];
      const r = await callProxy({ action: 'vision-receipt', image });
      if (r?.lines?.length) {
        fromAi = r; text = r.lines.map((l) => `${l.text}  ${l.price.toFixed(2)}`).join('\n');
        if (r.date) date = r.date;
        if (!storeId && r.store) { const w = r.store.toLowerCase(); storeId = app.stores.find((st) => [st.short, st.name].some((x) => x && (w.includes(x.toLowerCase()) || x.toLowerCase().includes(w.split(' ')[0])))) ?.id || ''; }
        build(); step = ''; return;
      }
    } catch { /* not switched on yet, or busy: read it on the phone instead */ }
    // 2) on the phone
    step = 'Loading text reader…';
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, { logger: (m) => { if (m.status === 'recognizing text') { step = 'Reading receipt…'; pct = Math.round(m.progress * 100); } } });
      await worker.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' });
      const { data } = await worker.recognize(await cleanedForOcr());
      await worker.terminate();
      text = data.text; build();
    } catch (e) { err = 'Couldn’t read the photo: ' + (e.message || e); }
    step = '';
  }
  function build() {
    // the server reader gives clean lines (and a plain name to match on); the phone reader gives raw text to parse
    const parsed = fromAi ? { lines: fromAi.lines.map((l, i) => ({ i, text: `${l.name} ${l.text}`, show: l.text, name: l.name, qty: l.qty, price: l.price })), date: fromAi.date, total: fromAi.total } : parseReceiptText(text);
    if (parsed.date) date = parsed.date;
    const items = app.items.map((i) => ({ id: i.id, name: i.name, q: i.q, must: i.must }));
    const m = matchReceipt(parsed.lines, items);   // { itemId: { i, price, text } }
    const usedLines = new Set(Object.values(m).map((x) => x.i));
    const shown = (x) => parsed.lines[x.i]?.show || x.text;
    const list = Object.entries(m).map(([id, x]) => ({ itemId: id, line: shown(x), paid: x.price, status: 'found' }));
    planned.forEach((id) => { if (!m[id]) list.push({ itemId: id, line: '', paid: '', status: 'skip', missing: true }); });
    parsed.lines.filter((l) => !usedLines.has(l.i)).slice(0, 60).forEach((l) => list.push({ itemId: '', line: l.show || l.text, name: l.name || tidy(l.text), paid: l.price, status: 'skip' }));
    rows = list.map((r) => ({ newName: '', ...r, sel: false }));
    total = parsed.total;
    if (!list.length) err = 'No prices found in that photo. Try a sharper, flatter photo, or paste the text.';
  }
  let total = $state(null);
  const tidy = (t) => String(t || '').replace(/\d+(\.\d+)?\s*(lb|oz|@).*$/i, '').replace(/[^A-Za-z ]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^./, (c) => c.toUpperCase());
  // something the scan missed, or a line that's a new thing you buy
  function addMissed() { rows = [...(rows || []), { itemId: '', newName: '', line: '', paid: '', status: 'found', manual: true, sel: false }]; }
  function asNew(r) { r.itemId = '__new'; r.newName = r.newName || r.name || tidy(r.line); r.status = 'found'; }
  let paidSum = $derived(rows ? Math.round(rows.filter((r) => r.status === 'found' && r.paid !== '' && r.paid != null).reduce((a, r) => a + Number(r.paid), 0) * 100) / 100 : 0);
  let selCount = $derived(rows ? rows.filter((r) => r.sel).length : 0);
  function selectAll(on) { rows.forEach((r) => (r.sel = on)); }
  function selectWhere(f) { rows.forEach((r) => (r.sel = f(r))); }
  function label(status) {
    let n = 0; const picked = selCount;
    rows.forEach((r) => { if (!r.sel) return; if (status !== 'skip' && !r.itemId) return; r.status = status; r.sel = false; n++; });
    const skipped = picked - n;
    toast(`✓ ${n} marked ${status === 'found' ? 'bought' : status === 'notfound' ? 'not in stock' : 'ignore'}${skipped > 0 ? ` · ${skipped} need an item picked first` : ''}`);
  }
  function pick(e) { file = e.currentTarget.files?.[0] || null; e.currentTarget.value = ''; if (file) { preview = URL.createObjectURL(file); read(); } }
  async function save() {
    saving = true;
    try {
      // new items first: they go on your shopping items, then get this price like the rest
      for (const r of rows) {
        if (r.itemId !== '__new' || r.status === 'skip' || !r.newName?.trim()) continue;
        await addExtras(r.newName.trim());
        const it = matchItem(r.newName, app.items) || app.items.find((x) => x.name.toLowerCase() === r.newName.trim().toLowerCase());
        r.itemId = it?.id || '';
      }
      done = await saveReceipt(storeId, rows.filter((r) => r.itemId && r.itemId !== '__new' && r.status !== 'skip').map((r) => ({ ...r, paid: r.status === 'found' ? r.paid : null })), date);
      toast(`✓ Saved ${done.bought} prices`);
    } catch (e) { err = e.message; }
    saving = false;
  }
</script>

<div>
  <h2 style="margin-top:0">🧾 Done shopping? Check your receipt</h2>
  <p class="small muted" style="margin-top:0">Snap the receipt and the app saves what you really paid, so next week’s trip and prices are more accurate. Optional.</p>
  <p class="muted">Snap your receipt. The app reads it right on your phone, checks each price against what it planned, and notes anything the store didn't have.</p>
  {#if err}<div class="err">⚠️ {err}</div>{/if}
  {#if done}
    <div class="ok">✓ {done.bought} items marked bought with their real prices{done.saved - done.bought ? `, ${done.saved - done.bought} marked not found (skipped at this store for 30 days)` : ''}. <button class="quiet" onclick={() => { trip.result = null; onclose ? onclose() : go('trip'); }}>Close</button></div>
  {/if}
  <div class="card">
    <div class="grid2">
      <label class="f">Store<select bind:value={storeId}><option value="">Choose…</option>{#each app.stores as s}<option value={s.id}>{s.short}</option>{/each}</select></label>
      <label class="f">Date<input type="date" bind:value={date} /></label>
    </div>
    <div class="row" style="margin-top:6px;gap:8px;flex-wrap:wrap">
      <label class="btn">📷 Take photo<input type="file" accept="image/*" capture="environment" hidden onchange={pick} /></label>
      <label class="btn ghost">🖼️ Choose from photos<input type="file" accept="image/*" hidden onchange={pick} /></label>
    </div>
    <p class="small muted" style="margin:6px 0 0">Lay it flat in good light and fill the frame. A long receipt reads better in two photos, top half and bottom half.{#if app.canVision} Anthropic's AI reads the photo, and WFD doesn't keep it.{/if}</p>
    {#if step}<p class="row small"><span class="spinner"></span> {step} {pct ? pct + '%' : ''}</p>{/if}
    {#if preview}<img src={preview} alt="receipt" style="max-width:120px;border-radius:8px;margin-top:8px;border:1px solid var(--line)" />{/if}
    <details style="margin-top:8px"><summary class="small muted">Or paste receipt text</summary><textarea bind:value={text}></textarea><button class="ghost" onclick={() => { fromAi = null; build(); }} disabled={!text}>Check this text</button></details>
  </div>

  {#if rows}
    <div class="card">
      <h3>Check the matches</h3>
      <p class="small muted" style="margin-top:0">Planned items missing from the receipt are set to <b>Ignore</b>. Change them to <b>Not in stock</b> only if the store didn't have them.</p>
      <div class="row small" style="margin-bottom:6px">
        Select:
        <button class="quiet" onclick={() => selectAll(true)}>All</button>
        <button class="quiet" onclick={() => selectWhere((r) => r.missing)}>Missing</button>
        <button class="quiet" onclick={() => selectWhere((r) => !r.itemId)}>Not on list</button>
        <button class="quiet" onclick={() => selectAll(false)}>None</button>
      </div>
      {#if selCount}
        <div class="bulkbar">
          <b>{selCount} selected</b>
          <button onclick={() => label('found')}>Bought</button>
          <button class="ghost" onclick={() => label('notfound')}>Not in stock</button>
          <button class="ghost" onclick={() => label('skip')}>Ignore</button>
        </div>
      {/if}
      <div class="tw"><table>
        <thead><tr><th style="width:28px"><input type="checkbox" checked={selCount === rows.length} onchange={(e) => selectAll(e.currentTarget.checked)} aria-label="Select all" /></th><th>Item</th><th class="num">Planned</th><th class="num">Paid</th><th>Had it?</th></tr></thead>
        <tbody>
          {#each rows as r}
            {@const pl = r.itemId ? app.prices[r.itemId]?.[storeId]?.price : null}
            <tr style:opacity={r.status === 'skip' ? 0.6 : 1} style:background={r.sel ? 'var(--accent-soft)' : ''}>
              <td><input type="checkbox" bind:checked={r.sel} style="width:20px;height:20px" /></td>
              <td><select bind:value={r.itemId} onchange={() => { if (r.itemId === '__new') asNew(r); else if (r.itemId && r.status === 'skip') r.status = 'found'; if (!r.itemId) r.status = 'skip'; }}><option value="">{r.manual ? 'Pick what you bought…' : 'Not on my list'}</option><option value="__new">＋ New item…</option>{#each app.items as it}<option value={it.id}>{it.name}</option>{/each}</select>
                {#if r.itemId === '__new'}<input placeholder="What is it? e.g. Sparkling water" bind:value={r.newName} style="margin-top:4px" />{/if}
                {#if r.line}<div class="small muted">{r.line}{#if !r.itemId} · <button class="quiet small" style="padding:0" onclick={() => asNew(r)}>Add as a new item</button>{/if}</div>{:else if r.missing}<div class="small muted">planned · not on receipt</div>{/if}</td>
              <td class="num small">{fmt(pl)}</td>
              <td class="num"><input type="number" step="0.01" bind:value={r.paid} style="width:84px" disabled={r.status === 'notfound'} />
                {#if pl != null && r.paid !== '' && r.paid != null && r.status === 'found'}<div class="small" style:color={r.paid > pl ? 'var(--red)' : 'var(--green)'}>{r.paid > pl ? '+' : ''}{(r.paid - pl).toFixed(2)}</div>{/if}</td>
              <td><select bind:value={r.status} style="width:110px"><option value="found">Bought</option><option value="notfound">Not in stock</option><option value="skip">Ignore</option></select></td>
            </tr>
          {/each}
        </tbody>
      </table></div>
      <button class="ghost wide" style="margin-top:8px" onclick={addMissed}>＋ Add something it missed</button>
      <p class="small muted" style="margin:8px 0 0">Bought total here: <b>{fmt(paidSum)}</b>{#if total} · receipt total {fmt(total)} (includes tax){/if}</p>
      {#if !storeId}<p class="small" style="color:var(--red)">Pick the store at the top to save.</p>{/if}
      <button style="margin-top:10px" onclick={save} disabled={saving || !storeId}>{#if saving}<span class="spinner"></span>{/if} Save receipt</button>
    </div>
  {/if}
</div>
