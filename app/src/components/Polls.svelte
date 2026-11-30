<script>
  // Household polls: WFD suggests three meals (swap any of them), everyone votes, the winner goes on a day.
  import { app, pollsOpen, pollOptions, startPoll, votePoll, endPoll, recipeById, voteWeek, nextMonday, nextWeekPlanned, toast } from '../lib/db.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import Dish from './Dish.svelte';

  let making = $state(false), question = $state(''), opts = $state([]), busy = $state(false), picking = $state(-1);
  const forNext = () => [5, 6, 0].includes(new Date().getDay()) && !nextWeekPlanned();
  function compose() {
    question = forNext() ? 'What should we eat next week?' : 'What should we have for dinner?';
    opts = pollOptions(3); making = true;
  }
  $effect(() => { if (ui.pollNew) { ui.pollNew = false; compose(); setTimeout(() => document.querySelector('.polls')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); } });
  const swap = (i) => { const [n] = pollOptions(1, opts); if (n) opts[i] = n; else toast('No more saved dinners to swap in. Add a few recipes first.'); };
  const choices = $derived(app.recipes.filter((r) => !opts.includes(r.id) && !/breakfast|snack|side|dessert/i.test(r.when || '')).sort((a, b) => a.title.localeCompare(b.title)));
  async function post() {
    const options = opts.filter((id) => recipeById(id));
    if (options.length < 2) { toast('A poll needs at least 2 meals.'); return; }
    busy = true;
    try {
      await startPoll({ question: question.trim(), options, week: question.includes('next week') ? nextMonday() : voteWeek() });
      making = false; toast('✓ Poll started. Everyone in your household can vote now.');
      share(question);
    } catch (e) { toast(e.message); }
    busy = false;
  }
  async function share(q) {
    const text = `${q} Vote in WFD Meals: ${location.origin}/#plan`;
    try { if (navigator.share) await navigator.share({ title: 'WFD Meals poll', text }); else { await navigator.clipboard.writeText(text); toast('✓ Link copied, send it to your household'); } } catch {}
  }
  const tally = (p) => { const t = Object.fromEntries(p.options.map((id) => [id, []])); Object.entries(p.votes || {}).forEach(([uid, v]) => t[v.rid] && t[v.rid].push(uid === app.user?.id ? 'you' : v.name)); return t; };
  const leader = (p) => { const t = tally(p); return p.options.slice().sort((a, b) => t[b].length - t[a].length)[0]; };
  const mine = (p) => p.votes?.[app.user?.id]?.rid;
  let polls = $derived(pollsOpen());
</script>

<div class="polls">
  {#each polls as p (p.id)}
    {@const t = tally(p)}
    {@const total = Object.keys(p.votes || {}).length}
    <div class="poll">
      <div class="spread"><b class="pq">🗳️ {p.question}</b><span class="small muted">{p.by.id === app.user?.id ? 'you asked' : `${p.by.name} asked`}</span></div>
      <p class="small muted" style="margin:2px 0 8px">{total ? `${total} vote${total === 1 ? '' : 's'}` : 'No votes yet'}. {mine(p) ? 'Tap your pick again to take your vote back.' : 'Tap a meal to vote.'}</p>
      {#each p.options as id (id)}
        {@const r = recipeById(id)}
        {#if r}
          {@const n = t[id].length}
          <button class="opt" class:mine={mine(p) === id} onclick={() => votePoll(p.id, id).catch((e) => toast(e.message))}>
            <Dish {r} size={48} round={10} open={false} />
            <span class="grow ot"><b>{r.title}</b><span class="obar"><span style:width="{total ? Math.round((n / total) * 100) : 0}%"></span></span><span class="small muted">{n ? t[id].join(', ') : ' '}</span></span>
            <span class="on">{n}</span>
          </button>
        {/if}
      {/each}
      <div class="row" style="gap:6px;margin-top:8px">
        {#if total}<button class="ghost small" onclick={() => (ui.addOne = recipeById(leader(p)))}>📅 Put {recipeById(leader(p))?.title.split(/[,(]/)[0]} on a day</button>{/if}
        <button class="ghost small" onclick={() => share(p.question)}>📤 Share</button>
        {#if p.by.id === app.user?.id}<button class="quiet small" onclick={() => endPoll(p.id).catch((e) => toast(e.message))}>End poll</button>{/if}
      </div>
    </div>
  {/each}

  {#if making}
    <div class="poll compose">
      <label class="f" style="margin-bottom:6px">Ask the house<input bind:value={question} maxlength="80" /></label>
      <p class="small muted" style="margin:0 0 6px">Three options with different proteins. Swap any you don't like.</p>
      {#each opts as id, i (id + i)}
        {@const r = recipeById(id)}
        <div class="copt">
          {#if r}<Dish {r} size={44} round={8} /><b class="grow">{r.title}</b>{/if}
          {#if picking === i}
            <select onchange={(e) => { opts[i] = e.currentTarget.value; picking = -1; }}><option value="">Choose…</option>{#each choices as c}<option value={c.id}>{c.title}</option>{/each}</select>
          {:else}
            <button class="quiet" aria-label="Swap for another suggestion" onclick={() => swap(i)}>🔄</button>
            <button class="quiet" aria-label="Choose a recipe" onclick={() => (picking = i)}>✏️</button>
            {#if opts.length > 2}<button class="quiet" aria-label="Remove" onclick={() => (opts = opts.filter((_, k) => k !== i))}>✕</button>{/if}
          {/if}
        </div>
      {/each}
      {#if opts.length < 4}<button class="quiet small" onclick={() => { const [n] = pollOptions(1, opts); if (n) opts = [...opts, n]; }}>＋ Add a 4th option</button>{/if}
      <div class="row" style="gap:6px;margin-top:8px"><button onclick={post} disabled={busy || opts.length < 2}>{#if busy}<span class="spinner"></span>{/if} Start the poll</button><button class="ghost" onclick={() => (making = false)}>Cancel</button></div>
    </div>
  {:else}
    <button class="ghost startp" onclick={compose} disabled={app.recipes.length < 2}>🗳️ Start a poll: 3 meals, everyone votes</button>
  {/if}
</div>

<style>
  .polls { margin: 6px 0 10px; }
  .poll { border: 1.5px solid var(--accent); border-radius: 14px; padding: 12px; margin-bottom: 10px; background: var(--card, #fff); }
  .pq { font-size: 16px; }
  .opt { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; background: var(--card, #fff); color: var(--ink); border: 1.5px solid var(--line, #e5e7eb); border-radius: 12px; padding: 8px; margin-bottom: 6px; font-weight: 400; }
  .opt.mine { border-color: var(--accent); background: var(--accent-soft); }
  .ot { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .ot b { font-size: 15px; line-height: 1.2; }
  .obar { height: 6px; border-radius: 3px; background: var(--line, #eee); overflow: hidden; }
  .obar span { display: block; height: 100%; background: var(--accent); transition: width .3s; }
  .on { font-weight: 800; font-size: 18px; min-width: 1.5em; text-align: center; color: var(--accent); }
  .copt { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px solid var(--line, #eee); }
  .copt select { max-width: 55%; }
  .startp { width: 100%; padding: 12px; font-size: 15.5px; }
</style>
