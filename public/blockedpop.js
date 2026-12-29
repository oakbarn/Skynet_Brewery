// A stopped Next or Accept (OakBarn Brewery, 2026-12-28: "the blocked Pop Up about needing to click a box is too small and can come in the
// middle of the screen. Do that for any Blocked Accept or Next. Large, Prominent and middle of the screen so it is not missed"): a click
// or tap on a greyed out Next or Accept, in the Skynet Panel (Setup Interview and every dialog) and the Importer, brings up one large tan
// box with red words in the middle of the screen, saying what is still needed. Only a click, never the mouse passing over it, so it never
// covers the boxes still to fill in. Its words: the button's data-blocked, else its Hover Help, else the general sentence.
export const BLOCKED_WORDS = 'Fill in the Boxes Marked in Red First';
export const BLOCKED_GENERAL = 'Something on this page still needs your answer: the boxes or Tick Boxes marked in red, or a choice not made yet. Answer it first, then click again.';
const isStopBtn = b => b?.tagName === 'BUTTON' && (b.disabled || b.getAttribute('aria-disabled') === 'true') && /^(?:⛔\s*)?(?:Next|Accept)\b/.test(b.textContent.trim());

let dlg = null;
export function showBlocked(title, text, doc = document) {
  if (!dlg || !dlg.isConnected) {
    dlg = doc.createElement('dialog'); dlg.className = 'blockedPop'; dlg.setAttribute('aria-live', 'assertive');
    dlg.innerHTML = '<h2 class="blockedHead"></h2><p class="blockedText"></p><div class="blockedBar"><button type="button" class="primary blockedOk">OK</button></div>';
    dlg.querySelector('.blockedOk').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    doc.body.append(dlg);
  }
  dlg.querySelector('.blockedHead').textContent = title || BLOCKED_WORDS;
  const t = dlg.querySelector('.blockedText'); t.textContent = text || ''; t.hidden = !text;
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.blockedOk').focus();
  return dlg;
}
// when nothing on the page is red, the heading and words do not send the brewer looking for red boxes (OakBarn Brewery, 2026-12-29,
// his 1.3 picture: "No boxes red before or after pop up")
export const BLOCKED_NO_RED = 'Answer This Page First';
export const BLOCKED_NO_RED_GENERAL = 'Something on this page still needs your answer, or a choice is not made yet. Answer it first, then click again.';
// what a stopped button says: its own words first. Hover Help takes a button's title away (public/hoverhelp.js keeps it in data-help,
// a greyed box in data-grey-title), so those are read too: before, the pop-up lost the button's own words and gave the general sentence
export function blockedWords(btn, red = true) {
  const own = String(btn.dataset.blocked || btn.title || btn.dataset.help || btn.dataset.greyTitle || btn.getAttribute('aria-description') || '').trim();
  const head = red ? BLOCKED_WORDS : BLOCKED_NO_RED;
  return own && own !== BLOCKED_WORDS ? [head, own] : [head, red ? BLOCKED_GENERAL : BLOCKED_NO_RED_GENERAL];
}
// is anything on the stopped button's page marked red (a red outline or border on a box, a red Tick Box)?
const isRed = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); return !!m && (m[4] == null || +m[4] > 0.3) && +m[1] >= 150 && +m[2] <= 120 && +m[3] <= 120; };
export function pageHasRed(btn, doc = document) {
  const root = btn?.closest?.('dialog[open]') || doc.body, win = doc.defaultView;
  if (!root || !win?.getComputedStyle) return true;
  for (const el of root.querySelectorAll('input, select, textarea, [role=combobox], .mustEmpty, .setupMustSel, .setupMustBox, .setupTicksMust, .labelBlank, .must, .mustRed, .ivBad')) {
    if (el.closest('.blockedPop') || !el.getClientRects().length) continue;
    const st = win.getComputedStyle(el);
    if (st.visibility === 'hidden') continue;
    if (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0 && isRed(st.outlineColor)) return true;
    if (parseFloat(st.borderTopWidth) >= 1.5 && st.borderTopStyle !== 'none' && isRed(st.borderTopColor)) return true;
  }
  return false;
}
export function watchBlocked(doc = document) {
  if (doc._blockedWatch) return;
  doc._blockedWatch = true;
  doc.addEventListener('pointerdown', e => {      // a greyed out button gets no click, but it does get the pointerdown
    const b = e.target?.closest?.('button'); if (!isStopBtn(b)) return;
    e.preventDefault(); const [h, t] = blockedWords(b, pageHasRed(b, doc)); showBlocked(h, t, doc);
  }, true);
}
// the same large box in the middle with a choice (OakBarn Brewery, 2026-12-28, Check the dimensions): buttons [[words, value, primary?]];
// resolves with the value clicked (Esc or a click outside: the first button's value)
export function askBig(title, text, buttons, doc = document) {
  return new Promise(res => {
    const d = doc.createElement('dialog'); d.className = 'blockedPop'; d.setAttribute('aria-live', 'assertive');
    const hd = doc.createElement('h2'); hd.className = 'blockedHead'; hd.textContent = title;
    const p = doc.createElement('p'); p.className = 'blockedText'; p.textContent = text;
    const bar = doc.createElement('div'); bar.className = 'blockedBar';
    const end = v => { d.close(); d.remove(); res(v); };
    for (const [w, v, main] of buttons) { const b = doc.createElement('button'); b.type = 'button'; if (main) b.className = 'primary blockedOk'; else b.className = 'blockedOk'; b.textContent = w; b.onclick = () => end(v); bar.append(b); }
    d.addEventListener('cancel', e => { e.preventDefault(); end(buttons[0][1]); });
    d.append(hd, p, bar); doc.body.append(d); d.showModal(); bar.querySelector('.primary')?.focus();
  });
}
