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
// what a stopped button says: its own words first
export function blockedWords(btn) {
  const own = btn.dataset.blocked || btn.title || btn.getAttribute('aria-description') || '';
  return own.trim() ? [BLOCKED_WORDS, own.trim() === BLOCKED_WORDS ? '' : own.trim()] : [BLOCKED_WORDS, BLOCKED_GENERAL];
}
export function watchBlocked(doc = document) {
  if (doc._blockedWatch) return;
  doc._blockedWatch = true;
  doc.addEventListener('pointerdown', e => {      // a greyed out button gets no click, but it does get the pointerdown
    const b = e.target?.closest?.('button'); if (!isStopBtn(b)) return;
    e.preventDefault(); const [h, t] = blockedWords(b); showBlocked(h, t, doc);
  }, true);
}
