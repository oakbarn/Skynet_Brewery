// Hover help (Skynet Rule 2.38, Fritz 2026-11-06: "Dialogs should be kept as clean as possible. Explanations of what it does
// need to be in a Hover Help. Hover over the Label of the dropdown or field and pop up Help as long as the hover is there").
// A field's name (a label with class tipLbl, or anything with data-help) keeps its explanation out of the dialog. Rest the mouse
// on the name and a small help box shows its explanation (at once, or after the Hover Delay set in ☰ Menu > Default settings); it stays as long as the mouse is on the name and goes away
// when the mouse moves off. A tap (phones and tablets, Rule 2.35) or a click still opens the small pop-up with Close (Rule 18.16).
// One shared helper that watches the whole page, so every dialog of the Panel and of the BruControl Import gets it by itself.
export const HOVER_DELAY_MS = 0;        // the default: Fritz, 2026-11-06: "Help for any Choice is always available instantly"
export const HOVER_DELAY_MAX = 5000;    // the Hover Delay box in ☰ Menu > Default settings takes 0 to 5000 ms
// how long the mouse rests on a name before its hover help shows (OakBarn Brewery, 2026-11-14: "Add a Default delay for Hover Help
// in the Default tab in milliseconds"). Empty or not a number: the default (0, at once). Rounded, and kept from 0 to 5000.
export function hoverDelayOf(v) {
  if (v === undefined || v === null || String(v).trim() === '') return HOVER_DELAY_MS;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(HOVER_DELAY_MAX, Math.max(0, Math.round(n))) : HOVER_DELAY_MS;
}
let hoverDelay = HOVER_DELAY_MS;
export const setHoverDelay = v => { hoverDelay = hoverDelayOf(v); return hoverDelay; };      // Panel: from its Default settings; Import: from the Panel's
let layoutPic = null;
export const setLayoutPic = f => { layoutPic = f; };      // the Panel draws the Vessel Layout for ⟪layout:⟫
let ifsPic = null;
export const setIfsPic = f => { ifsPic = f; };      // the Importer draws its Interfaces table (Interface, ID, Skynet Interface Name) for ⟪ifs:⟫
export const GAP = 6;                   // pixels between the name and the help box
export const LINK_WAIT_MS = 400;
export const BESIDE_WAIT_MS = 1200;     // the same, when the balloon sits beside the dialog: the mouse has further to go        // a balloon with hot spots stays this long after the mouse leaves its name, to reach a link

// the help of an element: data-help, or the old title of a tip label or of anything in a dialog (a button, an icon), moved to
// data-help so the browser's own tooltip, which comes late and goes away by itself, does not show too (Fritz, 2026-11-06: "add
// hover over the Buttons as well")
// A title moved here is marked (data-help-title): when the page sets a new title on it later (a button whose words change with the
// page, like Accept's "Fill in the boxes marked in red first"), the new one is used, and an empty one clears the help, so an old
// message never shows again (OakBarn Brewery, 2026-12-20: the Importer's Accept said to fill in red boxes when there were none).
export function helpOf(el) {
  if (!el) return '';
  if (el.dataset?.helpTitle && el.hasAttribute?.('title')) {
    const t = el.getAttribute('title'); el.removeAttribute('title');
    if (t) el.dataset.help = t; else { delete el.dataset.help; delete el.dataset.helpTitle; }
    return t;
  }
  if (el.dataset?.help) return el.dataset.help;
  if ((el.classList?.contains('tipLbl') || el.closest?.('dialog, [data-hover-titles]')) && el.getAttribute?.('title')) {
    el.dataset.help = el.getAttribute('title'); el.dataset.helpTitle = '1'; el.removeAttribute('title');
    return el.dataset.help;
  }
  return '';
}

// where the help box goes: just under the name, or above it when there is no room below; kept on the screen. A box taller than
// the room on either side goes on the side with more room and gets maxH: it is cut to fit and shows a scroll bar (OakBarn Brewery,
// 2026-11-14: "some of the hover help needs slide bars as the box goes off the screen").
// a name inside a dialog: the box goes to the right of the dialog, off it, so it covers no part of the dialog (OakBarn Brewery,
// 2026-11-14: "Move Hover Help pop up to the Right Off the Dialog and if there is room"); with no room on the right, to the left of
// it; with room on neither side, null (sideOf below: "Put on the side so as not to cover the label or field"). Beside the dialog it may use the whole window height, so it gets a
// scroll bar only when it is taller than the window ("no scroll bars unless it goes off the bottom of the screen"). Its top is
// level with the name, moved up only as far as needed to stay on the screen.
export function placeBeside(r, dlg, box, view) {
  if (!dlg) return null;
  let left;
  if (dlg.right + GAP + box.w <= view.w - 4) left = dlg.right + GAP;
  else if (dlg.left - GAP - box.w >= 4) left = dlg.left - GAP - box.w;
  else return null;
  const room = view.h - 8;
  if (box.h > room) return { left: Math.round(left), top: 4, maxH: Math.max(40, Math.round(room)), beside: true };
  return { left: Math.round(left), top: Math.round(Math.max(4, Math.min(r.top, view.h - 4 - box.h))), beside: true };
}
// no room beside the dialog (or not in one): beside the name and its field (the subject), right first, then left, so neither is
// covered (OakBarn Brewery, 2026-11-14: "If No room on either side, Put on the side so as not to cover the label or field of the
// Hover Help Subject"); with no room beside them either, null (placeBubble: under or over them)
export function sideOf(subj, box, view) {
  return placeBeside(subj, subj, box, view);
}
// the name and its field together (in a dialog the field is the box next to the name, on the same line)
// stacked: the field is the box right under its name (a Where on the vessel? drop down under its words, OakBarn Brewery, 2026-12-17:
// "Place where it does not block the choice"), so the two are one subject too
export function subjectRect(r, field, stacked = false) {
  if (!field || !field.width || (!stacked && (field.top >= r.bottom || field.bottom <= r.top))) return r;
  const top = Math.min(r.top, field.top), bottom = Math.max(r.bottom, field.bottom);
  return { left: Math.min(r.left, field.left), right: Math.max(r.right, field.right), top, bottom, width: Math.max(r.right, field.right) - Math.min(r.left, field.left), height: bottom - top };
}
export function placeBubble(r, box, view) {
  const left = Math.round(Math.max(4, Math.min(r.left, view.w - box.w - 4)));
  const below = view.h - 4 - (r.bottom + GAP), above = r.top - GAP - 4;
  if (box.h <= below) return { left, top: Math.round(r.bottom + GAP) };
  if (box.h <= above) return { left, top: Math.round(r.top - GAP - box.h) };
  // too tall for either side: the bigger side (never over the name), or the whole window height only when both sides are tiny
  if (Math.max(below, above) < 120) return { left, top: 4, maxH: Math.max(40, Math.round(view.h - 8)) };
  if (below >= above) return { left, top: Math.round(r.bottom + GAP), maxH: Math.max(40, Math.round(below)) };
  return { left, top: 4, maxH: Math.max(40, Math.round(above)) };
}

// A box you type in or pick from never shows hover help over itself (OakBarn Brewery, 2026-11-08: "The Hover Help for Connection
// covers the DDLB so no Choice can be made"): its open list of choices would be covered. Its help is on its name (Rule 2.38: "Hover
// over the Label of the dropdown or field"), a column heading, or a tick box; a box with focus never shows one either.
export const FIELD = 'select, option, optgroup, datalist, textarea, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset])';
export const helpTarget = t => t?.closest?.(FIELD) ? null : t?.closest?.('[data-help], .tipLbl, dialog [title], [data-hover-titles] [title]') || null;      // the BruControl Import's pages: data-hover-titles on its body

// A greyed out box shows only the ⛔, and only while the mouse is on it or its name: no Hover Help on its name and no hover text on
// the box (OakBarn Brewery, 2026-11-18: "Only when a User Hovers. The do not enter icon on hover of any Greyed out field. Rule. With
// text dialog if requested but only when I say make it a Dialog"; "If they are locked, yes"; Rule 18.46). The same boxes that get
// the ⛔ (style.css): a box that can not be changed, not a tick box, switch or slider, and not a form shown only to look at (a locked
// fieldset, which has no ⛔ either). A box OakBarn Brewery names as a text dialog gets data-grey-help (none yet).
export const GREY_FIELD = 'input:not([type=checkbox], [type=radio], [type=hidden], [type=color], [type=range]), select, textarea';
export const isGreyBox = el => !!el?.matches?.(GREY_FIELD) && el.matches(':disabled') && !el.closest('fieldset:disabled') && !el.dataset?.greyHelp;
// the box a name belongs to: the box right after it, or the first box in the group right after it (as the ⛔ rule in style.css)
export function boxOfName(el) {
  const next = el?.nextElementSibling;
  if (!next) return null;
  if (next.matches?.(GREY_FIELD)) return next;
  return /^(DIV|SPAN)$/.test(next.tagName) && !el.classList?.contains('pairLbl') ? next.querySelector?.(GREY_FIELD) || null : null;
}
// tipAlways: a name that shows its help even when its box is greyed (the Setup Interview's pump box, whose ⛔ boxes are set later)
export const greyedName = el => !!el && (el.matches?.('label, .tipLbl, .pairLbl') ?? false) && !el.matches('.tipAlways') && isGreyBox(boxOfName(el));

// a balloon's words as page parts: ⟦ ⟧ marks a part in red (the Label part of a Suggested Name, OakBarn Brewery, 2026-11-09), and the
// ⬢ and ⬆ show red, as the buttons do
export function helpNodes(text, doc = globalThis.document) {
  const out = [];
  // a line that starts with ⚠ is a warning: a red triangle and red bold words (Rule 6.20, OakBarn Brewery, 2026-11-10: the Heat Method's balloon)
  const lines = String(text ?? '').split('\n');
  if (lines.some(l => l.startsWith('⚠'))) {
    lines.forEach((l, n) => {
      if (n && !lines[n - 1].startsWith('⚠')) out.push(doc.createTextNode('\n'));      // a warning is its own block
      if (!l.startsWith('⚠')) { out.push(...helpNodes(l, doc)); return; }
      const w = doc.createElement('span'); w.className = 'hhWarn';
      const tri = doc.createElement('span'); tri.className = 'hhTri'; tri.textContent = '!';
      w.append(tri, doc.createTextNode(l.replace(/^⚠\s*/, ''))); out.push(w);
    });
    return out;
  }
  // ⟪img:path⟫ is a picture (a path in a media folder, as in Help) and ⟪b:words⟫ a heading in bold (OakBarn Brewery, 2026-11-10: the
  // Pump Label's balloon has its pictures, the same as the Help page). ⟪imgw:path⟫ is a wide picture, a whole screen, drawn as wide as
  // the balloon instead of at most 240 px (Panel Updates entry 15, 2026-11-19: the Tab size pictures, where 240 px hides the scroll bars)
  // ⟪layout:⟫ is the Vessel Layout picture (every place on a vessel), drawn by the Panel (setLayoutPic) (OakBarn Brewery, 2026-12-02, his
  // 4.5 picture: "rather than repeat what is on the screen already ... pop up the IP Vessel Layout")
  // ⟪btn:words⟫ is a button's name drawn as the button looks (OakBarn Brewery, 2026-12-17, his Vessel Layout picture: "Click
  // [📐 Vessel Layout] after you choose to see your layout")
  // ⟪ifs:⟫ is the Importer's own Interfaces table, with the brewer's IDs and names (OakBarn Brewery, 2026-12-18, his Floats page picture:
  // the Interface column's balloon shows the table, then why the ID is there)
  const pics = String(text ?? '').split(/⟪(imgw|img|btn|b|layout|ifs):([^⟫]*)⟫/);
  if (pics.length > 1) {
    for (let i = 0; i < pics.length; i += 3) {
      let t = pics[i] ?? '';
      if (i > 0 && /^(img|layout|ifs)/.test(pics[i - 2] ?? '')) t = t.replace(/^\n+/, '');      // a picture is its own block: no empty line beside it
      if (/^(img|layout|ifs)/.test(pics[i + 1] ?? '')) t = t.replace(/\n+$/, '');
      if (t) out.push(...helpNodes(t, doc));
      if (i + 2 >= pics.length) break;
      if (pics[i + 1] === 'layout') { const d = doc.createElement('div'); d.className = 'hhPic hhPicWide hhLayout'; d.innerHTML = layoutPic?.() || ''; out.push(d); continue; }
      if (pics[i + 1] === 'ifs') { const d = doc.createElement('div'); d.className = 'hhIfs'; d.innerHTML = ifsPic?.() || ''; out.push(d); continue; }
      if (pics[i + 1] === 'btn') { const b = doc.createElement('span'); b.className = 'hhBtn'; b.textContent = pics[i + 2]; out.push(b); continue; }
      if (pics[i + 1] === 'b') { const b = doc.createElement('b'); b.className = 'hhHead'; b.textContent = pics[i + 2]; out.push(b); continue; }
      const im = doc.createElement('img'); im.className = pics[i + 1] === 'imgw' ? 'hhPic hhPicWide' : 'hhPic'; im.alt = ''; im.src = '/media?path=' + encodeURIComponent(pics[i + 2]) + (balloonLang() !== 'en' ? '&lang=' + balloonLang() : ''); out.push(im);      // its words in French too (Rule 7.25)
    }
    return out;
  }
  for (const [i, part] of String(text ?? '').split(/⟦|⟧/).entries()) {
    if (i % 2) { const m = doc.createElement('b'); m.className = 'hhMark'; m.textContent = part; out.push(m); continue; }
    for (const [j, bit] of part.split(/([⬢⬆])/).entries()) {
      if (!bit) continue;
      if (j % 2) { const ic = doc.createElement('span'); ic.className = 'hhIcon'; ic.textContent = bit; out.push(ic); } else out.push(doc.createTextNode(bit));
    }
  }
  return out;
}
// Hot spots (OakBarn Brewery, 2026-11-11: "in Hover help, Hot spots that take you to the bigger help about an Item in the Hover
// Help"): words in a balloon that have their own Help page are links to it. The Panel gives the list (helpmap.js HOT_SPOTS) and
// how to open Help; a page that gives none (the BruControl Import, whose Help is on hold) keeps plain words.
let spots = [], spotRe = null, openTopic = null;
const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function setHelpLinks(list, open) {
  spots = [...(list || [])].sort((a, b) => b[0].length - a[0].length);      // longer words first: Interface ID before Interface
  spotRe = spots.length ? new RegExp(`(?<![\\w~.@])(${spots.map(x => esc(x[0])).join('|')})(?![\\w~@])`, 'g') : null;
  openTopic = open || null;
}
// a text cut into plain parts and hot spots ({ t, topic }); a topic is a link only the first time it shows (seen is shared by a balloon)
export function hotSpotParts(text, seen = new Set()) {
  const t = String(text ?? ''), out = [];
  if (!spotRe) return [{ t }];
  let at = 0;
  for (const m of t.matchAll(spotRe)) {
    // a topic once; a whole page (Interface) not again after a part of it (Interface ID)
    const topic = spots.find(x => x[0] === m[1])?.[1], key = topic?.join('#');
    if (!topic || seen.has(key) || (topic.length < 2 && [...seen].some(k => k.split('#')[0] === topic[0]))) continue;
    seen.add(key);
    if (m.index > at) out.push({ t: t.slice(at, m.index) });
    out.push({ t: m[1], topic }); at = m.index + m[1].length;
  }
  if (at < t.length || !out.length) out.push({ t: t.slice(at) });
  return out;
}
// turns the hot spots in a balloon (or the tap pop-up) into links; a warning, a red mark and a heading are left as they are
export function linkify(root, doc = globalThis.document) {
  if (!root || !spotRe || !openTopic) return 0;
  const seen = new Set(), texts = [], walk = doc.createTreeWalker(root, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement?.closest('.hhWarn, .hhMark, .hhHead, .hhLink')) texts.push(n);
  let made = 0;
  for (const n of texts) {
    const parts = hotSpotParts(n.nodeValue, seen);
    if (parts.length === 1 && !parts[0].topic) continue;
    n.replaceWith(...parts.map(p => {
      if (!p.topic) return doc.createTextNode(p.t);
      made++;
      const a = doc.createElement('a'); a.className = 'hhLink'; a.href = '#'; a.textContent = p.t;
      a.title = ''; a.dataset.topic = p.topic.join('#');
      a.addEventListener('click', ev => {
        ev.preventDefault();
        a.closest('dialog.tipDlg')?.close();      // the tap pop-up closes; the balloon is put away by its own click
        openTopic(p.topic);
      });
      return a;
    }));
  }
  return made;
}
// French balloons (Rule 11.11, OakBarn Brewery: "Ballons and Hover Help French"): when the Help language picked in Help is
// Français, each balloon (and each button's own tip) shows in French. The screens stay English: names of buttons, boxes and Devices
// in a balloon stay as they are on the screen. The French is in hoverhelp-fr.json, English text → French text, read only when French
// is picked. A text with {0}, {1}… stands for a text with something put in (a name, a number); the part put in is turned too when it
// has its own French. A text with no French shows in English.
export const LANG_KEY = 'skynet-help-lang';      // the same key as the Help window's pick (public/help.js)
// 'en', 'fr', or 'user': the User Language an Admin imported by AI translation (Rule 11.16, public/helplang.js)
export const balloonLang = () => { try { const l = globalThis.localStorage?.getItem(LANG_KEY); return l === 'fr' || l === 'user' ? l : 'en'; } catch { return 'en'; } };
const reEsc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// the French list made ready to use: whole texts, texts with {0}…, and long texts that may sit inside a bigger one
export function compileFrench(dict) {
  const whole = new Map(), pats = [], subs = [];
  for (const [en, fr] of Object.entries(dict || {})) {
    if (typeof fr !== 'string' || !fr) continue;
    if (/\{\d\}/.test(en)) {
      const re = new RegExp('^' + en.split(/(\{\d\})/).map(x => /^\{\d\}$/.test(x) ? '([\\s\\S]*?)' : reEsc(x)).join('') + '$');
      pats.push({ re, nums: [...en.matchAll(/\{(\d)\}/g)].map(m => +m[1]), fr, len: en.length, lines: en.includes('\n') });
    } else {
      whole.set(en, fr);
      if (en.length >= 16 && /\s/.test(en)) subs.push([en, fr]);
    }
  }
  pats.sort((a, b) => b.len - a.len);
  subs.sort((a, b) => b[0].length - a[0].length);
  return { whole, pats, subs };
}
// one text in French (as much of it as has French)
export function frenchOf(text, c, depth = 0) {
  const t = String(text ?? '');
  if (!c || !t || depth > 6) return t;
  const w = c.whole.get(t) ?? c.whole.get(t.trim());
  if (w !== undefined) return w;
  const multi = t.includes('\n');
  for (const p of c.pats) {
    if (multi && !p.lines) continue;      // a one-line text with {0} is not the whole of a paragraph: its lines are done one by one below
    const m = t.match(p.re); if (!m) continue;
    const got = []; p.nums.forEach((n, k) => { got[n] = m[k + 1]; });
    return p.fr.replace(/\{(\d)\}/g, (_, n) => frenchOf(got[+n] ?? '', c, depth + 1));
  }
  // a text joined from several (paragraphs, a + b): first the long known texts inside it, even ones over several lines, then each
  // line that is still a known text on its own
  let out = t;
  for (const [en, fr] of c.subs) if (out.includes(en)) out = out.split(en).join(fr);
  if (out.includes('\n')) out = out.split('\n').map(l => (l.trim() ? frenchOf(l, c, depth + 1) : l)).join('\n');
  return out;
}
// the balloons of each language, read the first time it is picked: French ships with Skynet, the User Language is on the Brain
const BALLOON_FILES = { fr: '/hoverhelp-fr.json', user: '/ui/helplang/balloons' };
const dicts = {}, loading = {};
const frCache = new Map();
function loadFrench(lang = balloonLang()) {
  if (!BALLOON_FILES[lang]) return null;
  loading[lang] ??= fetch(BALLOON_FILES[lang]).then(r => (r.ok ? r.json() : {})).then(d => { dicts[lang] = compileFrench(d); }).catch(() => { loading[lang] = null; });
  return loading[lang];
}
// the language was picked again (the Help window; another window hears it as a storage event); a new User Language was imported
export function refreshBalloonLang(reload = false) { frCache.clear(); if (reload) { delete dicts.user; loading.user = null; } if (balloonLang() !== 'en') loadFrench(); }
// a balloon's words in the language picked in Help
export function balloonText(text) {
  const lang = balloonLang();
  if (lang === 'en' || !text) return text;
  if (!dicts[lang]) { loadFrench(lang); return text; }
  if (frCache.has(text)) return frCache.get(text);
  const out = frenchOf(text, dicts[lang]);
  if (frCache.size >= 400) frCache.delete(frCache.keys().next().value);      // a small memory (Panel memory: let go of old ones)
  frCache.set(text, out);
  return out;
}
function start(doc = globalThis.document) {
  if (!doc || doc._hoverHelp) return;
  doc._hoverHelp = true;
  const tip = doc.createElement('div');
  tip.className = 'hoverHelp'; tip.setAttribute('role', 'tooltip');
  // a popover sits on top of every open dialog; an older browser gets it inside the open dialog instead
  const pop = typeof tip.showPopover === 'function';
  if (pop) tip.setAttribute('popover', 'manual');
  let timer = 0, on = null, later = 0;
  const hide = () => {
    clearTimeout(timer); clearTimeout(later); on = null;
    if (pop) { try { tip.hidePopover(); } catch { } } else tip.classList.remove('show');
    tip.remove();
  };
  // on the screen; a box too tall for the window is cut to fit and gets a scroll bar, and the mouse may go into it to scroll
  const place = el => {
    tip.style.maxHeight = ''; tip.scrollTop = 0; tip.style.left = '0px'; tip.style.top = '0px';      // measured at full width first
    const b = tip.getBoundingClientRect(), r = el.getBoundingClientRect(), box = { w: b.width, h: b.height }, view = { w: innerWidth, h: innerHeight };
    // a pop-up on top of a dialog (Rule 18.53, in its .onTopHost) is not beside the dialog: its balloon goes by the button itself
    const dlg = el.closest('.onTopHost') ? null : el.closest('dialog[open]'), next = el.nextElementSibling, subj = subjectRect(r, next?.getBoundingClientRect(), !!next?.matches?.(FIELD) || el.dataset?.helpLayout === '1');
    const p = placeBeside(r, dlg?.getBoundingClientRect(), box, view) ?? sideOf(subj, box, view) ?? { ...placeBubble(subj, box, view), beside: false };
    tip.style.left = p.left + 'px'; tip.style.top = p.top + 'px';
    if (p.maxH) tip.style.maxHeight = p.maxH + 'px';
    tip.classList.toggle('hhScroll', !!p.maxH);
    tip.classList.toggle('hhBeside', p.beside);
  };
  const reachable = () => tip.classList.contains('hhHasLinks') || tip.classList.contains('hhScroll');
  const show = el => {
    const text = balloonText(helpOf(el)); if (!text || !el.isConnected) return;
    tip.replaceChildren(...helpNodes(text, doc));
    tip.classList.toggle('hhWide', /⟪(imgw?|layout|ifs):/.test(text));      // a balloon with pictures is wider, so it fits on the screen
    tip.classList.toggle('hhLayoutBig', el.dataset?.helpLayout === '1');      // a Where on the vessel? name: the Vessel Layout large enough to read
    tip.classList.toggle('hhBig', el.dataset?.helpBig === '1');      // a large warning (Panel Updates entry 29: the Remove button of an Interface)
    tip.classList.toggle('hhHasLinks', linkify(tip, doc) > 0);      // hot spots: the mouse may go into the balloon to click one
    // inside an open dialog it stays a part of it, so its links can be clicked over a dialog that blocks the rest of the page
    (el.closest('dialog[open]') || doc.body).append(tip);
    if (pop) { try { tip.showPopover(); } catch { } } else tip.classList.add('show');
    place(el);
    for (const im of tip.querySelectorAll('img')) if (!im.complete) im.addEventListener('load', () => { if (tip.isConnected) place(el); }, { once: true });      // placed again once its pictures are in
  };
  doc.addEventListener('pointerover', ev => {
    if (ev.pointerType && ev.pointerType !== 'mouse') return;       // a finger gets the tap pop-up (Rule 18.16), not a hover
    // a greyed out box keeps its hover text put away (Rule 18.46); it comes back if the box can be changed again
    const box = ev.target?.closest?.(GREY_FIELD);
    if (box && isGreyBox(box) && box.hasAttribute('title')) { box.dataset.greyTitle = box.getAttribute('title'); box.removeAttribute('title'); }
    else if (box && !box.matches(':disabled') && box.dataset.greyTitle !== undefined) { box.setAttribute('title', box.dataset.greyTitle); delete box.dataset.greyTitle; }
    frenchTitle(ev.target?.closest?.('[title]'));
    if (on && tip.contains(ev.target)) { clearTimeout(later); return; }      // into the balloon, to click a hot spot
    const hit = helpTarget(ev.target), el = greyedName(hit) ? null : hit;      // the name of a greyed box: only its ⛔ (Rule 18.46)
    if (el === on) { clearTimeout(later); return; }
    if (!el && on && reachable()) return;      // on the way to the balloon (hot spots or a scroll bar): it waits a moment (below)
    hide();
    if (!el || !helpOf(el)) return;
    on = el; timer = setTimeout(() => { if (on === el) show(el); }, hoverDelay);
  });
  doc.addEventListener('pointerout', ev => {
    if (!on) return;
    if (ev.relatedTarget && (on.contains(ev.relatedTarget) || tip.contains(ev.relatedTarget))) return;    // still on the name or its balloon
    if (!reachable()) { hide(); return; }
    clearTimeout(later); later = setTimeout(hide, tip.classList.contains('hhBeside') ? BESIDE_WAIT_MS : LINK_WAIT_MS);      // a balloon with hot spots or a scroll bar waits, so the mouse can reach it
  });
  // a click, a key, a scroll or a dialog closing puts it away (a click on a hot spot opens its Help first)
  for (const k of ['pointerdown', 'keydown', 'scroll', 'close']) doc.addEventListener(k, ev => {
    if (!on || ((k === 'pointerdown' || k === 'scroll') && tip.contains(ev.target))) return;      // scrolling the balloon itself keeps it
    hide();
  }, true);
  tip.addEventListener('click', ev => { if (ev.target.closest?.('.hhLink')) setTimeout(hide); });
  // French picked in the Help window: the French list is read now, not at the first balloon
  if (balloonLang() !== 'en') loadFrench();
  globalThis.addEventListener?.('storage', ev => { if (ev.key === LANG_KEY) refreshBalloonLang(); });
}
// a button's own tip (the browser's small box): in French too, turned the first time the mouse comes onto it; back to English
// when English is picked again
function frenchTitle(el) {
  if (!el || el.classList.contains('tipLbl') || el.closest('dialog, [data-hover-titles]')) return;      // those are balloons (above)
  const now = el.getAttribute('title');
  if (!now) return;
  if (el.dataset.titleEn === undefined || (now !== el.dataset.titleFr && now !== el.dataset.titleEn)) { el.dataset.titleEn = now; delete el.dataset.titleFr; }
  const want = balloonText(el.dataset.titleEn);
  if (want !== now) el.setAttribute('title', want);
  if (want !== el.dataset.titleEn) el.dataset.titleFr = want;
}

// A snippet of a Help page for a dialog's title (Fritz, 2026-11-06: "You can take a snippet of help and have it in the Hover
// Dialog", "maybe over the Dialog Title"): the first paragraph under the page's title, or under the section asked for, as plain
// words (no ** or links), its first sentences up to about 220 letters.
export function helpSnippet(md, section = '') {
  const lines = String(md ?? '').replace(/\r/g, '').split('\n');
  let i = 0;
  if (section) {
    const want = String(section).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    // a French page's heading keeps its English id ({#id}, Rule 11.11), so the English section name finds it
    const norm = x => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const at = lines.findIndex(l => /^#{1,6}\s/.test(l) && (norm(l.replace(/^#+\s*/, '').replace(/\s*\{#[\w-]+\}\s*$/, '')) === want || norm(l.match(/\{#([\w-]+)\}\s*$/)?.[1] || '') === want));
    if (at >= 0) i = at + 1;
  }
  const para = [], list = [];
  for (; i < lines.length; i++) {
    const l = lines[i].trim(), into = para.length && /:$/.test(para.at(-1));      // a line ending with : goes on into its list
    if (into && /^[-*]\s+/.test(l)) { list.push(l.replace(/^[-*]\s+/, '')); continue; }
    if (into && /^\|/.test(l)) { const c = l.split('|')[1]?.trim(); if (c && !/^-+$/.test(c) && lines[i + 1]?.trim().match(/^\|\s*-/) == null) list.push(c); continue; }
    if (into && list.length && !l) break;
    if (/^#/.test(l) || /^!\[/.test(l) || /^\|/.test(l) || /^```/.test(l)) { if (para.length && !into) break; continue; }
    if (!l) { if (para.length && !into) break; continue; }
    if (into) break;
    para.push(l.replace(/^[-*]\s+/, ''));
  }
  if (list.length) para.push(list.join(', ') + '.');
  let t = para.join(' ').replace(/\s*\([^()]*\b(Rule|Règle|Fritz)\b[^()]*\)/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/(\*{1,3}|`)([^*`]+)\1/g, '$2').replace(/\s+/g, ' ').trim();
  // the first sentences, up to about 220 letters (a snippet, not the page)
  const sentences = t.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [];
  let out = '';
  for (const x of sentences) { if (out && (out + x).length > 220) break; out += x; }
  t = out.trim();
  if (t.length > 320) t = t.slice(0, 320).replace(/\s+\S*$/, '') + ' …';
  return t;
}
// the snippet for a Help topic ([page, section], as the yellow ? Help opens it), read once from the Brain's Help pages
const snipCache = new Map();
let pageList = null;
export async function loadSnippet(topic) {
  const [want, section] = Array.isArray(topic) ? topic : [topic];
  if (!want) return '';
  const lang = balloonLang(), lq = lang !== 'en' ? '?lang=' + lang : '';      // the snippet from the French page when French is picked
  const key = lang + ':' + want + '#' + (section || '');
  if (!snipCache.has(key)) snipCache.set(key, (async () => {
    pageList ??= fetch('/ui/help').then(r => r.json()).catch(() => []);
    const list = await pageList, w = String(want).toLowerCase();
    const page = (Array.isArray(list) ? list : list.pages || []).find(p => p.name === w || p.name.replace(/^\d+-/, '') === w);
    if (!page) return '';
    const md = await fetch('/ui/help/' + encodeURIComponent(page.name) + lq).then(r => (r.ok ? r.text() : '')).catch(() => '');
    return helpSnippet(md, section);
  })());
  return snipCache.get(key);
}

if (typeof document !== 'undefined') start(document);
