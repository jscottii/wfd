<script>
  // Plan the week together: anyone in the household can suggest (👍) recipes for this week; they show up here
  // for everyone, with who wants what. Each can go straight onto one day, or into this week's picks.
  import { app, getJoinCode, inviteLink, isGuest, toast } from '../lib/db.svelte.js';
  import Polls from './Polls.svelte';
  let { sel = {}, toggle = null } = $props();
  const solo = $derived(app.members.length <= 1);
  async function inviteAll() {
    try {
      const link = inviteLink(await getJoinCode());
      const text = `Help me pick our meals this week on WFD Meals: ${link}`;
      if (navigator.share) await navigator.share({ title: 'WFD Meals', text }); else { await navigator.clipboard.writeText(text); toast('✓ Invite link copied'); }
    } catch (e) { if (e?.name !== 'AbortError') toast(e.message); }
  }
</script>

<div class="card house">
  <h3 style="margin:0">🗳️ Plan with the house</h3>
  {#if !solo}<Polls />{/if}
  <p class="small" style="margin:6px 0 0">{solo ? 'Plan meals together: invite your household, then everyone can suggest meals for a day and vote on polls.' : 'Want something on a certain day? Open a recipe and tap 💡 Suggest for a day. It shows on that spot below, and the rest of the house can upvote it.'}</p>
  <p class="small muted" style="margin:6px 0 0">Just need one meal? Open any recipe and tap <b>📅 Add to a day</b>. No need to plan the whole week.</p>
  {#if solo && !isGuest()}<button class="ghost" style="margin-top:8px" onclick={inviteAll}>👥 Invite your household</button>{/if}
</div>

<style>
  .house { border: 1.5px solid var(--accent-soft); }
  .vrow { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid var(--line, #eee); }
  .vt { display: block; font-size: 15.5px; line-height: 1.25; }
  .vb { padding: 6px 10px; }
</style>
