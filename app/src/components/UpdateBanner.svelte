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
  async function update() {
    busy = true;
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); reg?.waiting?.postMessage({ type: 'SKIP_WAITING' }); } catch {}
    setTimeout(() => location.reload(), 900);
  }
  function later() { hidden = latest; try { sessionStorage.setItem('wfd-update-later', latest); } catch {} }
</script>

{#if latest && hidden !== latest}
  <div class="upd" role="status">
    <span class="grow">✨ There's a newer WFD (v{latest}). You're on v{__APP_VERSION__}.</span>
    <button class="small" disabled={busy} onclick={update}>{busy ? 'Updating…' : 'Update'}</button>
    <button class="quiet small" aria-label="Later" onclick={later}>Later</button>
  </div>
{/if}

<style>
  .upd { position: fixed; top: env(safe-area-inset-top, 0); left: 0; right: 0; z-index: 250; display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #1f5fd1; color: #fff; font-size: 14px; line-height: 1.3; }
  .upd .grow { flex: 1; }
  .upd button { background: #fff; color: #1f5fd1; border: 0; white-space: nowrap; }
  .upd .quiet { background: transparent; color: #fff; text-decoration: underline; }
</style>
