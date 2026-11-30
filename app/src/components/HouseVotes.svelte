<script>
  // Plan the week together: anyone in the household can suggest (👍) recipes for this week; they show up here
  // for everyone, with who wants what. Each can go straight onto one day, or into this week's picks.
  import { app, votes, iVoted, toggleVote, recipeById, getJoinCode, inviteLink, isGuest, toast } from '../lib/db.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import Dish from './Dish.svelte';
  import Polls from './Polls.svelte';
  let { sel = {}, toggle = null } = $props();
  let list = $derived(Object.entries(votes()).map(([id, who]) => ({ r: recipeById(id), who })).filter((x) => x.r && x.who.length).sort((a, b) => b.who.length - a.who.length));
  const solo = $derived(app.members.length <= 1);
  const names = (who) => who.map((v) => (v.id === app.user?.id ? 'you' : v.name)).join(', ');
  async function inviteAll() {
    try {
      const link = inviteLink(await getJoinCode());
      const text = `Help me pick our meals this week on WFD Meals: ${link}`;
      if (navigator.share) await navigator.share({ title: 'WFD Meals', text }); else { await navigator.clipboard.writeText(text); toast('✓ Invite link copied'); }
    } catch (e) { if (e?.name !== 'AbortError') toast(e.message); }
  }
</script>

<div class="card house">
  <div class="spread"><h3 style="margin:0">🗳️ What the house wants</h3>{#if list.length}<span class="pill">{list.length} suggested</span>{/if}</div>
  {#if !solo}<Polls />{/if}
  {#if list.length}
    <p class="small muted" style="margin:4px 0 8px">Meals people in your household suggested for this week. Add one to a day, or to this week's picks.</p>
    {#each list as x (x.r.id)}
      <div class="vrow">
        <Dish r={x.r} size={52} round={10} />
        <div class="grow" style="min-width:0">
          <b class="vt">{x.r.title}</b>
          <div class="small muted">👍 {names(x.who)}</div>
          <div class="row" style="gap:6px;margin-top:6px">
            <button class="small vb" class:ghost={!iVoted(x.r.id)} onclick={() => toggleVote(x.r.id).catch((e) => toast(e.message))} aria-pressed={iVoted(x.r.id)}>👍 {x.who.length}</button>
            <button class="ghost small vb" onclick={() => (ui.addOne = x.r)}>📅 Add to a day</button>
            {#if toggle}<button class="small vb" class:ghost={!sel[x.r.id]} onclick={() => toggle(x.r.id)}>{sel[x.r.id] ? '✓ Picked' : '+ Pick'}</button>{/if}
          </div>
        </div>
      </div>
    {/each}
  {:else}
    <p class="small" style="margin:6px 0">{solo ? 'Plan meals together: invite your household, and everyone can suggest what they’d like to eat this week.' : 'Pick meals together: anyone can open a recipe and tap 👍 Suggest. Suggestions from everyone in your household show up here.'}</p>
  {/if}
  <p class="small muted" style="margin:8px 0 0">Just need one meal? Open any recipe and tap <b>📅 Add to a day</b>. No need to plan the whole week.</p>
  {#if solo && !isGuest()}<button class="ghost" style="margin-top:8px" onclick={inviteAll}>👥 Invite your household</button>{/if}
</div>

<style>
  .house { border: 1.5px solid var(--accent-soft); }
  .vrow { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid var(--line, #eee); }
  .vt { display: block; font-size: 15.5px; line-height: 1.25; }
  .vb { padding: 6px 10px; }
</style>
