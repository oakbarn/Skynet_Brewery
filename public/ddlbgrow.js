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

const PROPS = ['minWidth', 'width', 'maxWidth', 'flex', 'marginRight', 'position', 'zIndex', 'left'];
// the nearest box round it that scrolls or clips (its right and left edges, inside its own scroll bar)
const clipBox = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p);
  if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflow)) { const b = p.getBoundingClientRect(); return { left: b.left + p.clientLeft, right: b.left + p.clientLeft + p.clientWidth }; } } return null; };
const before = new WeakMap();          // a grown dropdown's own style, put back when the focus leaves
const grow = sel => {
  if (sel.multiple || sel.size > 1 || before.has(sel)) return;
  const r = sel.getBoundingClientRect(), was = r.width; if (!was) return;
  // never past the edge of the box it scrolls in (a dialog body): a grown one there made a scroll bar that took the focus (OakBarn Brewery,
  // 2026-12-07, his Vessel # 2 picture: "Why is there a scroll Bar? ... should not be there and certainly not get the focus"); when there is
  // no room to its right it grows to the left, over the label beside it
  const box = clipBox(sel), right = Math.min(window.innerWidth - 8, box ? box.right - 4 : Infinity), left = Math.max(8, box ? box.left + 4 : 8);
  const want = Math.min(ddlbWidth(sel), Math.max(was, right - left)); if (want <= was + 1) return;
  const shift = Math.max(0, Math.min(r.left - left, r.left + want - right));
  before.set(sel, Object.fromEntries(PROPS.map(k => [k, sel.style[k]])));
  // wider, drawn over what is to its right: the extra width is taken back by the right margin, so nothing beside it moves
  sel.style.minWidth = sel.style.width = sel.style.maxWidth = `${want}px`;
  const pf = sel.parentElement && getComputedStyle(sel.parentElement);
  if (pf?.display.includes('flex') && !pf.flexDirection.startsWith('column')) sel.style.flex = `0 0 ${want}px`;      // in a row: its width (in a column it would be its height)
  sel.style.marginRight = `${(parseFloat(getComputedStyle(sel).marginRight) || 0) - (want - was)}px`;
  sel.style.position = 'relative'; sel.style.zIndex = '30'; if (shift > 0) sel.style.left = `${-shift}px`;
  sel.classList.add('ddlbGrown');
};
const shrink = sel => {
  const was = before.get(sel); if (!was) return;
  before.delete(sel); Object.assign(sel.style, was);
  sel.classList.remove('ddlbGrown');
};
// Enter in a dropdown goes to the next field, it does not open the choices (OakBarn Brewery, 2026-12-06, Rule 2.79: "In a DDLB,
// enter should go to the next field, not Bring up choices"). Everywhere: dialogs, the Setup Interview, Default settings, pages.
// Runs after a field's own Enter handling (bubbling), so a dialog that already moves the focus itself (Rule 18.20) keeps its way.
// From the last field Enter goes to the main button (Next, Save, OK). The arrow keys, a click and Alt+Down still open the list.
const FIELDS = 'input, select, textarea';
const usable = x => !x.disabled && x.type !== 'hidden' && x.tabIndex >= 0 && !x.dataset.mouseOnly && x.offsetParent !== null;
// a part that was not ticked (its drop down marked data-enter-skip, still None or blank) is passed by Enter (OakBarn Brewery, 2026-12-06:
// "If the check boxes were not clicked, do not enter on all DDLBs"); the Tab key and a click still reach it
export const enterSkips = x => x.tagName === 'SELECT' && !!x.dataset?.enterSkip && (!x.value || x.value === 'none');
export function nextField(sel) {
  const box = sel.closest('dialog[open], [role="dialog"], form') || sel.ownerDocument.body;
  const all = [...box.querySelectorAll(FIELDS)].filter(x => x === sel || (usable(x) && !enterSkips(x))), i = all.indexOf(sel);
  const main = [...box.querySelectorAll('.setupProceed button.primary, button.primary, button[value="ok"]')].filter(usable)[0];
  return all[i + 1] || main || null;
}
// a typed box of the Setup Interview (a Label, a Voice Command, a number) moves on the same way (OakBarn Brewery, 2026-12-06, his Pump 1
// picture: "Enter does nothing in the Label field, just stays in fields"); a box with its own Enter keeps it
const TYPED = new Set(['text', 'number', 'search', 'email', 'url', 'tel', 'password', '']);
const typedInInterview = t => t?.tagName === 'INPUT' && TYPED.has(t.type) && !t.dataset.mouseOnly && !!t.closest?.('.setupDlg');
export function ddlbEnter(ev) {
  const t = ev.target;
  if (ev.key !== 'Enter' || ev.defaultPrevented) return;
  if (!typedInInterview(t) && (t?.tagName !== 'SELECT' || t.multiple || t.size > 1)) return;
  if (ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey || ev.isComposing) return;
  ev.preventDefault();
  nextField(t)?.focus();
}
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', ddlbEnter);
  document.addEventListener('focusin', e => { if (e.target?.tagName === 'SELECT') grow(e.target); }, true);
  document.addEventListener('focusout', e => { if (e.target?.tagName === 'SELECT') shrink(e.target); }, true);
}
