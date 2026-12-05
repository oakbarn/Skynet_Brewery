// A dropdown (DDLB) grows when it has the focus, back to its own size when the focus leaves (OakBarn Brewery, 2026-12-05, Rule 2.79:
// "Any DDLB expand when they have the focus to a larger size that can display the entire choice inside a one line DDLB. Return to a
// smaller size when focus is lost. Limit DDLB to One Line").
// The dropdown is drawn wider over what is beside it (it does not push the page about) and is never wider than the space to the
// right edge of the window. Every dropdown is one line (style.css).

const PAD = 34;                        // the box's own padding, border and arrow
let ruler = null;
// how wide a line of text is in this dropdown's font
const textWidth = (sel, text) => {
  ruler ??= document.createElement('canvas').getContext('2d');
  const cs = getComputedStyle(sel); ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return ruler.measureText(text).width;
};
// the width that shows its longest choice on one line
export const ddlbWidth = sel => Math.ceil(Math.max(0, ...[...sel.options].map(o => textWidth(sel, (o.label || o.text || '').trim()))) + PAD);

const PROPS = ['minWidth', 'width', 'maxWidth', 'flex', 'marginRight', 'position', 'zIndex'];
const before = new WeakMap();          // a grown dropdown's own style, put back when the focus leaves
const grow = sel => {
  if (sel.multiple || sel.size > 1 || before.has(sel)) return;
  const was = sel.getBoundingClientRect().width; if (!was) return;
  const room = Math.max(was, window.innerWidth - sel.getBoundingClientRect().left - 8);
  const want = Math.min(ddlbWidth(sel), room); if (want <= was + 1) return;
  before.set(sel, Object.fromEntries(PROPS.map(k => [k, sel.style[k]])));
  // wider, drawn over what is to its right: the extra width is taken back by the right margin, so nothing beside it moves
  sel.style.minWidth = sel.style.width = sel.style.maxWidth = `${want}px`;
  const pf = sel.parentElement && getComputedStyle(sel.parentElement);
  if (pf?.display.includes('flex') && !pf.flexDirection.startsWith('column')) sel.style.flex = `0 0 ${want}px`;      // in a row: its width (in a column it would be its height)
  sel.style.marginRight = `${(parseFloat(getComputedStyle(sel).marginRight) || 0) - (want - was)}px`;
  sel.style.position = 'relative'; sel.style.zIndex = '30';
  sel.classList.add('ddlbGrown');
};
const shrink = sel => {
  const was = before.get(sel); if (!was) return;
  before.delete(sel); Object.assign(sel.style, was);
  sel.classList.remove('ddlbGrown');
};
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', e => { if (e.target?.tagName === 'SELECT') grow(e.target); }, true);
  document.addEventListener('focusout', e => { if (e.target?.tagName === 'SELECT') shrink(e.target); }, true);
}
