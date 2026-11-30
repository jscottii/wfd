<script>
  // Tells you when a newer WFD is out than the copy on your phone, with one tap to get it.
  import { onMount } from 'svelte';
  let latest = $state(''), busy = $state(false), hidden = $state('');
  const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  async function check() {
    if (__NATIVE__ || !navigator.onLine) return;
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
      const v = (await r.json())?.version;
      if (v && newer(v, __APP_VERSION__)) latest = v;
    } catch { /* offline or a hiccup: try again later */ }
  }
  onMount(() => {
    try { hidden = sessionStorage.getItem('wfd-update-later') || ''; } catch {}
    check();
    const t = setInterval(check, 30 * 60 * 1000);
    const vis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  });
  // get the new version in one tap: fetch the new service worker, wait for it to take over, then reload
  async function update() {
    busy = true;
    let done = false;
    const reload = () => { if (done) return; done = true; location.reload(); };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (!reg) return reload();
      navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
      await reg.update();
      const sw = reg.installing || reg.waiting;
      if (sw) {
        sw.postMessage({ type: 'SKIP_WAITING' });
        sw.addEventListener('statechange', () => { if (sw.state === 'activated') reload(); });
        setTimeout(reload, 8000);   // never leave you stuck on "Updating…"
      } else {
        // no new worker found: the new files may already be cached, so clear the old ones and reload
        try { for (const k of await caches.keys()) if (/workbox-precache/.test(k)) await caches.delete(k); await reg.unregister(); } catch {}
        reload();
      }
    } catch { reload(); }
  }
  function later() { hidden = latest; try { sessionStorage.setItem('wfd-update-later', latest); } catch {} }
</script>

{#if latest && hidden !== latest}
  <div class="upd" role="status">
    <span class="grow">✨ New WFD (v{latest}) is ready</span>
    <button class="small" disabled={busy} onclick={update}>{busy ? 'Updating…' : 'Update'}</button>
    <button class="quiet small" aria-label="Later" onclick={later}>Later</button>
  </div>
{/if}

<style>
  .upd { position: fixed; top: calc(env(safe-area-inset-top, 0px) + 10px); left: 50%; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 24px); z-index: 250; display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 16px; border-radius: 999px; background: rgba(31, 95, 209, .5); -webkit-backdrop-filter: blur(14px) saturate(1.4); backdrop-filter: blur(14px) saturate(1.4); border: 1px solid rgba(255, 255, 255, .35); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); color: #fff; font-size: 13px; line-height: 1.25; text-shadow: 0 1px 2px rgba(0,0,0,.25); animation: pop .35s cubic-bezier(.2, 1.4, .4, 1); }
  @keyframes pop { from { opacity: 0; transform: translate(-50%, -14px) scale(.9); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
  .upd .grow { flex: 1; }
  .upd button { border-radius: 999px; padding: 6px 12px; background: rgba(255,255,255,.9); color: #1f5fd1; border: 0; white-space: nowrap; }
  .upd .quiet { background: transparent; color: #fff; text-decoration: underline; }
</style>
