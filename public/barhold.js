// The Edit layout bar keeps its height while a double-click can still come (Rule 2.9).
// Picking an item shows or hides that item's buttons (the turn buttons of a fitting, Rule 4.5). On a 1920 px screen that can wrap row 3
// onto a second line or take it back to one. The Tab then moves down or up and its zoom changes between the two clicks of a
// double-click, so the second click missed: a double-click on a Tab Link, just after a valve cut a pipe, opened Tab Settings instead
// of its Properties (found 2026-12-30 while recording the manifold videos). Now the bar holds its height from the press until
// HOLD_MS after the last press. Then it takes its real height and the Tab is fitted again.
export const BAR_HOLD_MS = 600;
export function makeBarHold({ bar, editing, refit, ms = BAR_HOLD_MS, timers = globalThis }) {
  let t = 0;
  return function hold() {
    const eb = bar(); if (!eb || !editing()) return false;
    if (!t) { const hgt = eb.offsetHeight; eb.style.boxSizing = 'border-box'; eb.style.height = hgt + 'px'; eb.style.overflow = 'hidden'; }
    else timers.clearTimeout(t);
    t = timers.setTimeout(() => { t = 0; eb.style.height = ''; eb.style.overflow = ''; eb.style.boxSizing = ''; refit(); }, ms);
    return true;
  };
}
