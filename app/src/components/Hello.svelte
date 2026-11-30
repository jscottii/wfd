<script>
  // A friendly line at the top of each page, using your name. If we don't know it yet, or the household still
  // has its starter name ("Our household"), a small nudge asks once in a while.
  import { app, myName, saveMe, renameHousehold, saveSettings, currentHousehold, isGuest, toast, listOnly, pollsOpen, nextWeekPlanned, nextMonday, suggestions, recipeById } from '../lib/db.svelte.js';
  import { ui } from '../lib/ui.svelte.js';
  import { DEFAULT_NAMES } from '../lib/hhname.js';
  let { page } = $props();
  const SNOOZE = 5 * 864e5;
  const snoozed = (k, ms = SNOOZE) => { try { return Date.now() - Number(localStorage.getItem('wfd-snooze-' + k) || 0) < ms; } catch { return false; } };
  const snooze = (k) => { try { localStorage.setItem('wfd-snooze-' + k, String(Date.now())); } catch {} nudge = ''; };
  let nudge = $state(''), val = $state(''), busy = $state(false), openPoll = $state(null), newSugg = $state(null);
  const toPlan = () => { if (page !== 'plan') location.hash = '#plan'; };
  function planNext() { snooze('ahead-' + nextMonday()); toPlan(); ui.calendar = true; ui.focusWeek = nextMonday(); }
  function askHouse() { snooze('ahead-' + nextMonday()); toPlan(); ui.pollNew = true; }
  function vote() { snooze('poll-' + openPoll.id); toPlan(); setTimeout(() => document.querySelector('.polls')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250); }
  // a repeating Saturday-morning reminder in your own calendar app
  function reminder() {
    const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(10, 0, 0, 0);
    const z = (n) => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T100000`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WFD Meals//EN', 'BEGIN:VEVENT', `UID:wfd-plan-${Date.now()}@wfdmeals.app`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${stamp}`, 'DURATION:PT15M', 'RRULE:FREQ=WEEKLY;BYDAY=SA', 'SUMMARY:Plan next week\'s meals (WFD Meals)', `DESCRIPTION:Pick next week's meals or start a household poll: ${location.origin}/#plan`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Plan next week\'s meals', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'wfd-plan-reminder.ics'; a.click();
    toast('Open the file to add a Saturday reminder to your calendar');
  }
  $effect(() => {
    if (!app.ready || !app.user) return;
    const day = new Date().getDay();
    // someone asked the house to vote and you haven't yet
    openPoll = listOnly() ? null : pollsOpen().find((p) => p.by.id !== app.user?.id && !p.votes?.[app.user?.id]) || null;
    // someone suggested a meal for a day that you haven't weighed in on
    newSugg = listOnly() ? null : suggestions().find((x) => x.by.id !== app.user?.id && !x.votes.some((v) => v.id === app.user?.id) && !snoozed('sugg-' + x.id, 864e5 * 3)) || null;
    if (openPoll && !snoozed('poll-' + openPoll.id, 864e5 / 2)) nudge = 'poll';
    else if (newSugg) nudge = 'sugg';
    // Thursday to Sunday: next week isn't planned yet
    else if (!listOnly() && [4, 5, 6, 0].includes(day) && !nextWeekPlanned() && !snoozed('ahead-' + nextMonday(), 864e5 * 0.75)) nudge = 'ahead';
    else if (!myName() && !snoozed('name')) nudge = 'name';
    else if (!isGuest() && DEFAULT_NAMES.test(String(currentHousehold()?.name || '').trim()) && !snoozed('hh')) nudge = 'hh';
    else nudge = '';
  });
  const part = () => { const h = new Date().getHours(); return h < 5 ? 'Hi' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  const LINES = { plan: 'What sounds good this week?', trip: 'Happy shopping!', prep: 'Let’s get cooking.', pantry: 'Here’s what’s in your kitchen.', recipes: 'Your cookbook, all in one place.', more: 'Here’s everything else.', prices: 'Let’s find the deals.' };
  // the greeting shows once per visit, on the first page you open
  const first = (() => { try { if (sessionStorage.getItem('wfd-greeted')) return false; sessionStorage.setItem('wfd-greeted', page); return true; } catch { return true; } })();
  let line = $derived(first && myName() ? LINES[page] || 'Good to see you.' : '');
  async function save() {
    if (!val.trim()) return;
    busy = true;
    try {
      if (nudge === 'name') { await saveMe({ first_name: val.trim().slice(0, 30) }); toast(`✓ Nice to meet you, ${val.trim()}!`); }
      else { await renameHousehold(val.trim()); await saveSettings({ hhNamed: true }); toast('✓ Household renamed'); }
      val = '';
    } catch (e) { toast(e.message); }
    busy = false;
  }
</script>

{#if line}<div class="hello"><span class="hi">{part()}, {myName()} 👋</span><span class="sub">{line}</span></div>{/if}
{#if nudge === 'poll' && openPoll}
  <div class="nudge act"><span>🗳️ <b>{openPoll.by.name}</b> asked: {openPoll.question}</span>
    <div class="row" style="gap:6px;margin-top:6px"><button onclick={vote}>Vote now</button><button class="quiet" onclick={() => snooze('poll-' + openPoll.id)}>Later</button></div></div>
{:else if nudge === 'sugg' && newSugg}
  <div class="nudge act"><span>💡 <b>{newSugg.by.name}</b> suggested <b>{recipeById(newSugg.rid)?.title}</b> for {newSugg.day} {newSugg.slot}.</span>
    <div class="row" style="gap:6px;margin-top:6px"><button onclick={() => { snooze('sugg-' + newSugg.id); toPlan(); setTimeout(() => document.querySelector('.sugg')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}>See it on the plan</button><button class="quiet" onclick={() => snooze('sugg-' + newSugg.id)}>Later</button></div></div>
{:else if nudge === 'ahead'}
  <div class="nudge act"><span>🗓️ <b>Next week's meals aren't planned yet.</b> Get them sorted before Sunday?</span>
    <div class="row" style="gap:6px;margin-top:6px">
      <button onclick={planNext}>Plan next week</button>
      {#if app.members.length > 1}<button class="ghost" onclick={askHouse}>🗳️ Ask the house</button>{/if}
      <button class="ghost" onclick={reminder}>🔔 Remind me Saturdays</button>
      <button class="quiet" onclick={() => snooze('ahead-' + nextMonday())}>Later</button>
    </div></div>
{:else if nudge === 'name' || nudge === 'hh'}
  <form class="nudge" onsubmit={(e) => { e.preventDefault(); save(); }}>
    <span class="small">{nudge === 'name' ? '👋 What should we call you?' : `🏠 Make it yours: “${currentHousehold()?.name}” could be “The ${myName() ? myName() + '’s' : 'Smith'} kitchen”.`}</span>
    <div class="row" style="gap:6px;flex-wrap:nowrap;margin-top:6px">
      <input class="grow" bind:value={val} maxlength={nudge === 'name' ? 30 : 40} placeholder={nudge === 'name' ? 'Your first name' : 'Household name'} autocomplete={nudge === 'name' ? 'given-name' : 'off'} />
      <button disabled={busy || !val.trim()}>Save</button>
      <button type="button" class="quiet" onclick={() => snooze(nudge)}>Later</button>
    </div>
  </form>
{/if}

<style>
  .hello { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 12px; padding: 12px 14px; border-radius: 14px; background: linear-gradient(135deg, var(--accent), #3d7ae6); color: #fff; animation: hi .4s ease-out; }
  .hello .hi { font: 700 22px/1.2 Georgia, serif; }
  .hello .sub { font-size: 14.5px; opacity: .92; }
  @keyframes hi { from { opacity: 0; transform: translateY(-6px); } }
  .nudge { background: var(--accent-soft); border: 1px dashed var(--accent); border-radius: 12px; padding: 10px 12px; margin: 0 0 12px; }
  .nudge input { padding: 7px 10px; }
</style>
