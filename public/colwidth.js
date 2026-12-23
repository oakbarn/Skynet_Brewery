// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Every dropdown in a table column is the same width: the width of the longest choice any of them could hold (PR 965 test run, new
// item 7; OakBarn Brewery, 2026-12-22: "Make all the same size in a column, and the size should always be to the size of the one with
// most characters that it COULD be"; Rule 2.79). Measured, not a fixed number, so it follows the words and the font. A dropdown stays
// one line ("a single line on a DDLB with horizontal scrolling is better than 2 lines in a DDLB"): a table too wide for its box scrolls
// sideways as the last resort (Rule 2.84), only the table.

const PAD = 34;                        // the box's own padding, border and arrow (as public/ddlbgrow.js)
let ruler = null;
const textWidth = (sel, text) => {
  ruler ??= document.createElement('canvas').getContext('2d');
  const cs = getComputedStyle(sel); ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return ruler.measureText(text).width;
};
// the width that shows the longest choice of every dropdown in the list on one line
export const columnWidth = sels => Math.ceil(Math.max(0, ...sels.flatMap(sel => [...sel.options].map(o => textWidth(sel, (o.label || o.text || '').trim())))) + PAD);
// each column of each table under root: its dropdowns (one per cell, not multiple) get the one width
export function sameWidthColumns(root) {
  for (const table of root.querySelectorAll('table')) {
    const cols = new Map();
    for (const sel of table.querySelectorAll(':scope > tbody > tr > td > select, :scope > tr > td > select')) {
      if (sel.multiple || sel.size > 1 || !sel.offsetParent || sel.dataset.ownWidth) continue;
      const i = sel.closest('td').cellIndex; cols.set(i, [...(cols.get(i) ?? []), sel]);
    }
    for (const sels of cols.values()) {
      const w = `${columnWidth(sels)}px`;
      for (const s of sels) if (s.style.width !== w && !s.classList.contains('ddlbGrown')) { s.style.width = s.style.minWidth = w; s.style.maxWidth = 'none'; }
    }
    if (cols.size) table.classList.add('sameWidthCols');
  }
}
// keeps doing it while the tables under root are drawn again (pages, dialogs)
export function watchColumns(root) {
  let queued = false;
  const run = () => { queued = false; sameWidthColumns(root); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } }).observe(root, { childList: true, subtree: true });
  run();
}
// the Skynet Panel: its tables live in dialogs (Wiring Table, Review lists, Voice Commands ...); each dialog, those on the page and
// those added later, keeps its columns the same width (the Tabs themselves change every second and have no table columns of dropdowns)
export function watchDialogs(doc = document) {
  const seen = new WeakSet(), add = d => { if (!seen.has(d)) { seen.add(d); watchColumns(d); } };
  for (const d of doc.querySelectorAll('dialog')) add(d);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'DIALOG') add(n); for (const d of n.querySelectorAll?.('dialog') ?? []) add(d); } })
    .observe(doc.body, { childList: true });
}
