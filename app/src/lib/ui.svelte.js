// Small bits of screen state shared across pages.
export const ui = $state({
  cart: sessionStorage.getItem('wfd-cart') || 'home',   // 'home' | cart id | 'new'
  cartPicker: false,
  receipt: false,
  calendar: false,
  act: '',   // what the round WFD button asked this page to open
  greet: '',
  preview: null,
  addOne: null,
  pollNew: false,
  cartFor: null,
  timerNew: null,   // { label }: the start-a-timer sheet is open    // { start, day, meal }: a new project list goes straight onto this spot of the plan   // open the new-poll form on Plan
  focusWeek: '',    // open this future week on Plan (e.g. next week, from the planning reminder)   // a recipe to put on one day of the week
  from: '',   // the page you came from, for the little ← back links   // { r, save? } — a recipe's quick view, from anywhere
});
export function openCart(id) { ui.cart = id; ui.cartPicker = false; try { sessionStorage.setItem('wfd-cart', id); } catch {} }
