// Receipt, shelf and fridge photos are read by Anthropic's AI (through our server). Ask once before the first one goes out;
// Apple requires a clear yes before an app shares anything personal with an outside AI. A no is asked again next time.
const KEY = 'wfd-photo-ai-ok';
export function photoAiOk(ifNot) {
  try { if (localStorage.getItem(KEY)) return true; } catch {}
  const yes = window.confirm(`OK to send this photo to Anthropic's AI so it can be read?\n\nIt's used once to read what's in the photo. WFD doesn't keep it, and Anthropic doesn't train on it.\n\n${ifNot}`);
  if (yes) try { localStorage.setItem(KEY, '1'); } catch {}
  return yes;
}
