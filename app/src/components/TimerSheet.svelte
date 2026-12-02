<script>
  // Start a kitchen timer by hand: pick a time (or type one) and what it's for.
  import { addTimer, toast } from '../lib/db.svelte.js';
  import { unlockAudio } from '../lib/timers.js';
  import { ui } from '../lib/ui.svelte.js';
  let label = $state(ui.timerNew?.label || ''), mins = $state(''), secs = $state('');
  const QUICK = [1, 3, 5, 8, 10, 12, 15, 20, 25, 30, 45, 60];
  async function start(m) {
    const total = Number(m) > 0 ? Number(m) : Number(mins || 0) + Number(secs || 0) / 60;
    if (!(total > 0)) return;
    unlockAudio();
    try { await addTimer(label.trim() || 'Timer', Math.round(total * 100) / 100); toast(`⏱ ${label.trim() || 'Timer'}: ${fmt(total)}`); ui.timerNew = null; } catch (e) { toast(e.message); }
  }
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ` ${Math.round(m % 60)} min` : ''}` : m >= 1 ? `${Math.round(m * 10) / 10} min` : `${Math.round(m * 60)} sec`);
</script>

<div class="sheet-back tback" role="presentation" onclick={() => (ui.timerNew = null)}></div>
<div class="sheet tsheet" role="dialog" aria-label="Start a timer">
  <div class="spread"><h3 style="margin:0">⏱ Start a timer</h3><button class="quiet" aria-label="Close" onclick={() => (ui.timerNew = null)}>✕</button></div>
  <label class="f" style="margin:8px 0">What's it for?<input bind:value={label} placeholder="e.g. Rice, Chicken in the oven" /></label>
  <div class="quick">{#each QUICK as q}<button class="ghost" onclick={() => start(q)}>{q < 60 ? `${q} min` : '1 hr'}</button>{/each}</div>
  <form class="row" style="gap:6px;margin-top:10px;align-items:flex-end" onsubmit={(e) => { e.preventDefault(); start(); }}>
    <label class="f" style="flex:1">Minutes<input type="number" min="0" step="any" inputmode="decimal" bind:value={mins} placeholder="0" /></label>
    <label class="f" style="flex:1">Seconds<input type="number" min="0" max="59" inputmode="numeric" bind:value={secs} placeholder="0" /></label>
    <button type="submit" disabled={!(Number(mins) > 0 || Number(secs) > 0)}>Start</button>
  </form>
  <p class="small muted" style="margin:8px 0 0">It shows at the top with your other timers and rings when it's done, even on the full-screen view.</p>
</div>

<style>
  .tback { z-index: 330; }
  .tsheet { z-index: 331; width: min(420px, calc(100vw - 24px)); }
  .quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .quick button { padding: 10px 4px; font-weight: 700; }
</style>
