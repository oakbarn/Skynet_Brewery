// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Skynet BruControl Importer, in the window (Rule 15.4): 1 Welcome, 2 BruControl and Skynet, 3 pick the config file, 4 Names,
// 5 Boards and Tabs (the Import Copy is converted), 6 Connect your brewery (public/importer/connectpage.js; not asked for now), 8 Export the file.
import { startConnect, connectState, resetConnect } from './connectpage.js';
import { watchBlocked, showBlocked, BLOCKED_WORDS } from '../blockedpop.js';
watchBlocked();      // a click on a greyed out Next or Accept: one big pop-up in the middle (OakBarn Brewery, 2026-12-28)
import { PART_PAGES, guessPartDetails, FERMW, GENERIC_PORTS, genericFits, CHILLER_AS_KEYS, BURNER_AS_KEYS, METHOD_COLS, NOT_RECOMMENDED, onePower, methodName, HEAT_KINDS, coolsOf, igniterBurnerGuess, plainLabel } from './connect.js';
import { methodAdvice, methodWhy, adviceWords, BOTH_WORDS } from '../heatmethod.js';
import { parseLabel, widgetTypeId, ID_RE, ID_RULE, uniqueName, defaultTabId } from '../naming.js';
import { BOOL_STYLES } from '../semi.js';
import { PROCESS_WIDGET_WORD } from '../processwidget.js';
import { glossBold, GLOSSARY } from './glossary.js';
import { SAFETY_TEXT, SAFETY_BIG } from '../safetyfirst.js';
import { setHoverDelay, setIfsPic } from '../hoverhelp.js';
import { VESSEL_USES } from '../vesselpot.js';
import { ALARM_SOUND_KEYS } from '../owntypes.js';
import { skynetIfaceName } from './ifacename.js';
import { ESP32_MODULES, MODULE_TIP } from '../boards.js';
import { FUTURE_USE_WORDS, FUTURE_USE_SHORT, FUTURE_USE_TIP, canFutureUse } from '../futureuse.js';      // PR 965 test run, items 6 and 8      // the ESP32 Module pick, the same three words as the Panel's Interface
import { cleanApiName, apiNameKey, apiNameProblem, API_NAME_MAX, voiceFromLabel } from '../apiname.js';
import { watchColumns } from '../colwidth.js';
import { suggestAll, hardReasons, sayIt, SAY_TIP, VOICE_CAVEAT, HARD_TIP } from '../voicecheck.js';      // PR 965 test run, new item 6      // PR 965 test run, new item 7: every dropdown in a column one width
const $ = s => document.querySelector(s);
watchColumns(document.querySelector('main') ?? document.body);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The Importer runs in the Background (Rule 6.32). If it has stopped, nothing on this page can work (OakBarn Brewery, 2026-11-07:
// the buttons "do not work"), so the page says so plainly at the top instead of doing nothing.
const STOPPED = 'The Importer has stopped, so the buttons cannot work. ' +
  'Close this window and start Skynet BruControl Importer again from its shortcut.';
// PR 965 test run, new item 1 (OakBarn Brewery, 2026-12-22: "the go to where I left off does nothing"): stopped, every button on the page
// is greyed with ⛔ (none of them can work) and the notice is a big red bar fixed at the top, so it can't be missed
function stopped(on) {
  const b = document.querySelector('#stopped'); if (!b) return;
  b.textContent = '⛔ ' + STOPPED; b.classList.toggle('hidden', !on); document.body.classList.toggle('importerStopped', !!on);
}
async function api(method, url, data, { wait = 30000 } = {}) {
  const ctl = new AbortController(), timer = wait ? setTimeout(() => ctl.abort(), wait) : 0;
  let r;
  try { r = await fetch(url, { method, signal: ctl.signal, headers: { 'X-Skynet-Importer': '1', ...(data ? { 'Content-Type': 'application/json' } : {}) }, body: data ? JSON.stringify(data) : undefined }); }
  catch (e) {
    if (e.name === 'AbortError') throw new Error('The Importer did not answer in time. Try again; if it keeps happening, close this window and start the Importer again.');
    stopped(true); throw new Error(STOPPED);
  } finally { clearTimeout(timer); }
  stopped(false);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j;
}
// every few seconds: is the Importer still running?
setInterval(() => { fetch('/api/ping', { headers: { 'X-Skynet-Importer': '1' } }).then(r => stopped(!r.ok)).catch(() => stopped(true)); }, 5000);
// a message next to the folder buttons (the toast at the bottom is easy to miss)
function folderMsg(msg) { const n = $('#folderNote'); n.textContent = msg; n.classList.toggle('note', !!msg); }
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2000); }    // 2 seconds, then gone (Rule 2.74)

const state = { start: null, folder: '', files: [], sel: '' };
// this run of the Importer page (OakBarn Brewery, 2026-12-27: "In the importer I said start afresh and this still came up"): every save
// carries it, so answers this same run kept are never offered back as "You were part way through"; Restart Fresh starts a new run
const newRun = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let RUN = newRun();
// every way to start fresh (Restart Fresh, Start over, Start again) also takes away the Welcome page's red "You already exported a file"
// box (OakBarn Brewery, 2026-12-27: "If I start afresh, I want to start afresh"); the exported file itself stays
function forgetExport() {
  if (state.start) state.start.exported = null;
  $('#exportedBox').classList.add('hidden');
  return api('POST', '/api/fresh', {}).catch(() => { /* shown again next time */ });
}

function show(n) {
  // leaving the Export page (Back, or a page before it to change an answer) resets it: Export the file shows again and the result, with
  // its Launch Skynet, is hidden until the file is exported again (OakBarn Brewery, 2026-12-18)
  if (n !== 8 && state.page === 8) { $('#saveResult').classList.add('hidden'); exportShown(true); }
  state.page = n;
  state.reached = Math.max(state.reached ?? 1, n);
  document.body.classList.remove('wideStep');
  document.body.classList.toggle('widePage2', n === 2);      // page 2 is wider, so less scrolling (OakBarn Brewery markup, 2026-12-20)
  for (const s of document.querySelectorAll('.step')) s.classList.toggle('hidden', s.id !== 'step' + String(n).replace('.', '_'));
  for (const li of document.querySelectorAll('#steps li')) {
    const k = Number(li.dataset.step);
    li.classList.toggle('now', k === n); li.classList.toggle('done', k < n);
    li.classList.toggle('jump', k !== n && canJump(k));
    li.title = k !== n && canJump(k) ? `Go to ${li.textContent}` : '';
  }
  // Clear Page and Restart Fresh sit in the frozen bar on Boards and Tabs, else under the page list
  // and on every other page in its own frozen bar, beside Back and Next (OakBarn Brewery, 2026-12-15: "these in the importer also need the header treatment")
  const tools = $('#pageTools'), bar = $(`#step${String(n).replace('.', '_')} > .buttons.top`);
  if (tools) { if (n === 5) $('#toolsSlot').append(tools); else if (bar) bar.append(tools); else $('#steps').after(tools); }
  document.documentElement.style.setProperty('--headH', `${$('#top')?.offsetHeight ?? 46}px`);      // the frozen bar sits under the window's own top bar
  document.documentElement.style.setProperty('--stepsH', `${$('#steps')?.offsetHeight ?? 0}px`);      // and under the step strip
  pageTools();
  window.scrollTo(0, 0);
}
// The major topics at the top can be clicked to jump there (OakBarn Brewery, 2026-11-08: "Have the major topic at the top where you can
// jump there"): any topic already reached; Boards and Tabs and the ones after it once the config file is converted
const canJump = k => !document.querySelector(`#steps li[data-step="${k}"]`)?.classList.contains('later') && k <= (state.reached ?? 1) && (k < 5 || state.converted);
$('#steps').onclick = e => {
  const k = Number(e.target.closest('li')?.dataset.step);
  if (!k || k === state.page || !canJump(k)) return;
  if (k === 5) { show(5); sub5(steps().some(([x]) => x === state.sub5) ? state.sub5 : 'if'); return; }
  show(k);
};

const sizeText = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

function setNext() { for (const b of [$('#next3'), $('#next3a')]) { b.disabled = !state.sel; b.title = state.sel ? '' : 'Pick a config file first.'; } }

function render(list) {
  state.folder = list.folder; state.files = list.files;
  $('#folder').value = list.folder;
  const home = state.start?.defaultFolder ?? '';
  $('#folderNote').classList.remove('note');
  $('#folderNote').textContent = !list.exists ? '' : list.folder.toLowerCase() === home.toLowerCase() ? 'This is BruControl\'s usual folder.' : '';
  const tb = $('#files tbody');
  // two lists in one table (Fritz, 2026-11-08): BruControl's backups (.bak) first, then the config files (.brucfg)
  const head = (f, i) => i && f.isBackup === list.files[i - 1].isBackup ? '' : `<tr class="group"><th colspan="4">${f.isBackup
    ? 'BruControl backups (.bak), from the Config Backup folder' : 'BruControl config files (.brucfg)'}</th></tr>`;
  tb.innerHTML = list.files.map((f, i) => head(f, i) + `<tr data-i="${i}" class="${f.path === state.sel ? 'sel' : ''}">
    <td><input type="radio" name="cfg" ${f.path === state.sel ? 'checked' : ''} aria-label="Pick ${esc(f.name)}"></td>
    <td>${f.sub ? `<span class="muted">${esc(f.sub)}\\</span>` : ''}${esc(f.name)}${f.isDefault ? ' <span class="muted">(BruControl default)</span>' : ''}${f.isBackup ? ` <span class="muted" title="A backup BruControl made of a config file. It is the same config file inside and imports the same way.">(backup${f.backupDate ? ` of ${esc(f.backupDate)}` : ''})</span>` : ''}</td><td>${esc(f.modified)}</td><td>${sizeText(f.size)}</td></tr>`).join('');
  $('#files').classList.toggle('hidden', !list.files.length);
  // No config of the brewer's own here (none, or only BruControl's default one): ask them to point to their folder
  const empty = $('#empty'), own = list.files.filter(f => !f.isDefault).length;
  if (!list.exists) {
    empty.innerHTML = `The folder <code>${esc(list.folder || '(none)')}</code> is not on this computer. Click <b>📁 Change folder…</b> and point to the folder that holds your BruControl config file.`;
  } else if (!list.files.length) {
    empty.innerHTML = `Your BruControl config file is not in this folder. Click <b>📁 Change folder…</b> and point to the folder that holds it.`;
  } else if (!own) {
    empty.innerHTML = `Only BruControl's default config is in this folder. If your own config file is somewhere else, click <b>📁 Change folder…</b> and point to its folder.`;
  }
  empty.classList.toggle('hidden', list.exists && own > 0);
  $('#pickBtn').classList.toggle('primary', !list.exists || !own);
  if (state.sel && !list.files.some(f => f.path === state.sel)) { state.sel = ''; $('#peek').classList.add('hidden'); }
  setNext(); pickedNote();
}

async function look(folder, remember = true) {
  const btn = $('#lookBtn'); btn.disabled = true; btn.textContent = 'Looking…';
  try { render(remember ? await api('POST', '/api/folder', { folder }) : await api('GET', '/api/configs?folder=' + encodeURIComponent(folder))); }
  catch (e) { folderMsg(e.message); toast(e.message); }
  finally { btn.disabled = false; btn.textContent = 'Look'; }
}

async function select(i) {
  const f = state.files[i]; if (!f) return;
  state.sel = f.path; state.autoPicked = false;
  for (const tr of document.querySelectorAll('#files tbody tr[data-i]')) { const on = Number(tr.dataset.i) === i; tr.classList.toggle('sel', on); tr.querySelector('input').checked = on; }
  setNext(); pickedNote();
  const box = $('#peek'); box.classList.remove('hidden');
  $('#peekName').textContent = f.name;
  $('#peekBody').innerHTML = '<p class="muted">Looking inside…</p>';
  try {
    const s = await api('GET', '/api/peek?file=' + encodeURIComponent(f.path));
    if (state.sel !== f.path) return;
    $('#peekBody').innerHTML = `<div class="counts">
        <span><b>${s.interfaces.length}</b> Interfaces (boards)</span><span><b>${s.tabs.length}</b> Tabs (workspaces)</span>
        <span><b>${s.items}</b> Devices and Widgets (elements)</span><span><b>${s.processes}</b> Processes (scripts)</span>
        <span><b>${s.globals}</b> gGlobals</span></div>
      <table><tr><th title="${esc(BRU_IFACE_TIP)}">Interface</th><th>Link</th><th title="${esc(PORTS_COUNT_TIP)}">Ports</th><th>On</th></tr>${s.interfaces.map(d =>
        `<tr><td>${esc(d.name)}</td><td>${esc(d.link)}</td><td>${d.ports}</td><td>${d.enabled ? 'Yes' : 'No (turned off)'}</td></tr>`).join('')}</table>
      <p class="muted small">Tabs: ${s.tabs.map(t => esc(t.name)).join(', ') || '(none)'}</p>`;
  } catch (e) {
    if (state.sel !== f.path) return;
    $('#peekBody').innerHTML = `<p class="note">${esc(e.message)}</p>`;
  }
}

async function next() {
  if (!state.sel) return;
  try {
    await api('POST', '/api/choose', { file: state.sel });
    // the connection pop-up is skipped once the brewer was past it for this file: answers kept for it mean page 3 was passed
    // (OakBarn Brewery, 2026-12-29: "Also needs to skip the Print and Download dialog if they were past it")
    const kept = await api('GET', '/api/progress?file=' + encodeURIComponent(state.sel)).catch(() => null);
    if (kept?.data) state.connDone[state.sel] = true;
    else if (!await connInfoGate(state.sel)) return;      // ◀ Back: stays on page 3
    state.converted = false; state.reached = Math.min(state.reached ?? 1, 4); state.max5 = 0;
    $('#chosen').textContent = state.files.find(f => f.path === state.sel)?.name ?? state.sel;
    // Units (OakBarn Brewery, 2026-11-08): the guess from BruControl's probes; the question itself is on the Vessels page (2026-12-26)
    $('#unitsNote').textContent = '';
    state.unitsPicked = false; state.unitsHint = '';      // a new file: its Units are picked again on the Vessels page
    try {
      const u = (await api('GET', '/api/peek?file=' + encodeURIComponent(state.sel))).units ?? {};
      const pu = state.panel?.units;      // the Panel's Units on this computer, when BruControl does not say (no need to type it twice)
      state.unitsGuess = u.guess || pu || '';      // what Clear Page goes back to
      if (u.guess || pu) document.querySelector(`input[name=units][value=${u.guess || pu}]`).checked = true;
      $('#unitsNote').textContent = u.guess ? `Your BruControl probes use ${u.guess === 'US' ? '°F (Fahrenheit)' : '°C (Celsius)'}, so ${u.guess} is picked. Please confirm it, or change it.`
        : pu ? `Your BruControl file does not say which units it used, so the Skynet Panel's Units on this computer (${pu}) are picked. Please confirm it, or change it.`
        : 'Your BruControl file does not say which units it used. Please pick one.';
      state.unitsHint = u.guess ? `Your BruControl probes use ${u.guess === 'US' ? '°F (Fahrenheit): most likely US' : '°C (Celsius): most likely Metric'}.`
        : pu ? `The Skynet Panel on this computer uses ${pu}.` : '';      // the hint beside the Units question on the Vessels page
    } catch { /* the question still stands */ }
    // answers kept from last time for this file: offered on top of the page (come back later)
    state.resume = null; $('#resume').classList.add('hidden');
    try {
      // Restart Fresh with no file picked yet (pages 1 to 3): the first file picked after it starts fresh too
      if (state.freshNext) { state.freshNext = false; await api('POST', '/api/progress', { file: state.sel, clear: true }); }
      const pr = await api('GET', '/api/progress?file=' + encodeURIComponent(state.sel));
      if (pr?.data && pr.data.run === RUN) state.resume = { ...pr.data, ownRun: true };      // this run's own answers: kept, never offered back
      else if (pr?.data) {
        state.resume = pr.data;
        $('#resumeWhen').textContent = pr.saved ? `(last saved ${new Date(pr.saved).toLocaleString()})` : '';
        $('#resume').classList.remove('hidden');
        state.unitsPicked = !!pr.data.unitsPicked;      // the Vessels page's Units pick, kept for this file
        if (pr.data.units) document.querySelector(`input[name=units][value=${pr.data.units === 'Metric' ? 'Metric' : 'US'}]`).checked = true;
      }
    } catch { /* nothing kept */ }
    voicePage();
  } catch (e) { toast(e.message); }
}
$('#resumeYes').onclick = () => { const d = state.resume; if (d) convert({ restore: d }); };
// Next: the same answers, from the first page, to review them (OakBarn Brewery, 2026-12-15: "No next here either")
const REVIEW = d => ({ ...d, sub5: 'if', partPage: 0, wPage: 0 });
$('#resumeReview').onclick = () => { const d = state.resume; if (d) convert({ restore: REVIEW(d) }); };
$('#resumeNo').onclick = async () => {
  if (!await ask('Start again?', '<p>Your answers kept for this file are cleared, and the Import starts again from its first guesses.</p>', 'Yes, start again', 'No, keep them')) return;
  state.resume = null; $('#resume').classList.add('hidden');
  api('POST', '/api/progress', { file: state.sel, clear: true }).catch(e => toast(e.message));
  forgetExport();
};

async function init() {
  try {
    state.start = await api('GET', '/api/start');
    $('#ver').textContent = state.start.version ? 'Panel version ' + state.start.version : '';
    state.sel = '';      // nothing kept from an earlier pick: the newest backup starts picked on page 3 (OakBarn Brewery, 2026-12-25)
    state.panel = await api('GET', '/api/panel-defaults').catch(() => ({}));      // the Panel's own Default settings on this computer
    setHoverDelay(state.panel.hoverDelay);      // the same Hover Delay as the Panel (Rule 2.38)
    if (state.start.exported) { $('#exportedWhen').textContent = `(${new Date(state.start.exported).toLocaleString()})`; $('#exportedBox').classList.remove('hidden'); }      // PR 965 test run, new item 14
    if (!state.start.windows) $('#pickBtn').title = 'Change folder works on Windows. Type the folder in the box instead.';
  } catch (e) { toast(e.message); }
  // where you left off (OakBarn Brewery, 2026-12-15: "And in the beginning you could go to where you left off or start over (which would
  // delete the answers?)"): the newest answers kept, on the Welcome page
  try {
    const lo = await api('GET', '/api/progress?latest=1');
    if (lo?.file && lo.data) {
      state.leftOff = lo;
      $('#leftOffFile').textContent = lo.file.split(/[\\/]/).pop();
      $('#leftOffWhen').textContent = lo.saved ? `(last saved ${new Date(lo.saved).toLocaleString()})` : '';
      $('#leftOff').classList.remove('hidden');
    }
  } catch { /* nothing kept */ }
  leftOffTop();
  show(1);
  if (state.start && !state.start.safetyAck) await safetyFirst();
}
// Safety First on the first screen until acknowledged (OakBarn Brewery, 2026-12-21); only ✔ Acknowledge closes it (not Esc)
function safetyFirst() {
  return new Promise(ok => {
    const d = $('#safetyDlg'); $('#safetyText').textContent = SAFETY_TEXT; $('#safetyBig').textContent = SAFETY_BIG;
    d.oncancel = e => e.preventDefault();
    $('#safetyAck').onclick = () => { api('POST', '/api/safety').catch(() => { }); d.close(); ok(); };
    d.showModal(); $('#safetyAck').focus();
  });
}
$('#leftOffYes').onclick = async () => {
  const lo = state.leftOff; if (!lo) return;
  state.sel = lo.file;
  await next();
  if (state.resume) convert({ restore: state.resume });
};
// Next: the same answers, from the first page, to review them (OakBarn Brewery, 2026-12-15: "we need a Next as well to just review the answers")
$('#leftOffReview').onclick = async () => {
  const lo = state.leftOff; if (!lo) return;
  state.sel = lo.file;
  await next();
  if (state.resume) convert({ restore: REVIEW(state.resume) });
};
$('#leftOffNo').onclick = async () => {
  const lo = state.leftOff; if (!lo) return;
  if (!await ask('Start over?', `<p>The answers kept for <b>${esc(lo.file.split(/[\\/]/).pop())}</b> are deleted, and the Import starts again from its first guesses.</p>`, 'Yes, start over', 'No, keep them')) return;
  await api('POST', '/api/progress', { file: lo.file, clear: true }).catch(e => toast(e.message));
  state.leftOff = null; $('#leftOff').classList.add('hidden'); leftOffTop();
  forgetExport();
};

$('#next1').onclick = () => show(2);
// the Welcome page's top button is ▶ Go to where I left off while answers are kept, else Next ▶ (OakBarn Brewery, 2026-12-29: "Replace
// the Next Button with Go to when appropriate")
function leftOffTop() {
  const b = $('#next1a'), lo = !!state.leftOff;
  b.textContent = lo ? '▶ Go to where I left off' : 'Next ▶';
  b.title = lo ? 'Carry on with all your answers, on the page where you left off' : '';
  b.onclick = lo ? () => $('#leftOffYes').click() : () => show(2);
}
leftOffTop();
// Ctrl+Z on Your vessels brings back the last vessel discarded (a box being typed in keeps its own Ctrl+Z)
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey || state.sub5 !== 'vessels' || document.querySelector('dialog[open]')) return;
  if (e.target.closest?.('input[type=text], input[type=number], input:not([type]), textarea')) return;
  if (state.vUndoApply?.()) e.preventDefault();
});
// The boards' connection information, between page 3 and page 4 (OakBarn Brewery, 2026-12-29: "It should read the one imported"; his
// page 3 picture: "click next for the Print and Download Pop Up ... Close change to Next with Do not enter and red around print and
// Download and not allow [Next] until one or other is clicked"): page 3's Next opens it on the file picked there. Next ▶ shows ⛔ and the
// red blocked pop-up until 🖨 Print or 📄 Download is clicked for that file; ◀ Back (or Esc) stays on page 3. Resolves true for Next.
const CONN_WHY = 'Print or Download your BruControl Connection Information first: the buttons marked in red. You need it to set up your Interfaces (boards) in Skynet.';
state.connDone = {};
function connInfoStop(stop) {
  for (const id of ['#connInfoPrint', '#connInfoSave']) $(id).classList.toggle('mustRed', stop);
  const b = $('#connInfoNext'); b.disabled = stop; b.dataset.blocked = stop ? CONN_WHY : ''; b.textContent = (stop ? STOP_SIGN : '') + 'Next ▶';
  $('#connInfoRed').hidden = !stop;
}
function connInfoDone() { state.connDone[state.connFile] = true; connInfoStop(false); }
async function connInfoGate(file) {
  const r = await api('POST', '/api/conninfo', { file }, { wait: 0 });
  const d = $('#connInfoDlg'); state.connFile = file; d.dataset.name = r.name; $('#connInfoFile').textContent = `From ${r.file}`; $('#connInfoText').textContent = r.text;
  connInfoStop(!state.connDone[file]);
  return new Promise(resolve => {
    let go = false; const end = () => { d.removeEventListener('close', end); resolve(go); };
    d.addEventListener('close', end);
    $('#connInfoNext').onclick = () => { if (!state.connDone[file]) return; go = true; d.close(); };
    $('#connInfoBack').onclick = () => d.close();
    d.showModal(); (state.connDone[file] ? $('#connInfoNext') : $('#connInfoPrint')).focus();
  });
}
$('#connInfoSave').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#connInfoText').textContent.replace(/\r?\n/g, '\r\n')], { type: 'text/plain' }));
  a.download = $('#connInfoDlg').dataset.name || 'BruControl_Connection_Information.txt'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  connInfoDone();
};
$('#connInfoPrint').onclick = () => {      // a hidden frame with only the text, so the page itself is not printed
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.append(f);
  const doc = f.contentDocument; doc.title = $('#connInfoDlg').dataset.name || ''; const pre = doc.createElement('pre'); pre.style.font = '12pt Consolas, monospace'; pre.textContent = $('#connInfoText').textContent; doc.body.append(pre);
  f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000);
  connInfoDone();
};
for (const id of ['#back2', '#back2a']) $(id).onclick = () => show(1);
// 📖 More under "Some new words" (OakBarn Brewery markup, 2026-12-20: "a Button at the bottom for More that will Pop up the whole list"):
// the rest of the BruControl -> Skynet words, with no repeats of the table on the page ("Take out and do not duplicate entries (Like
// Timer)"); Skynet items BruControl does not have say NEW in the BruControl column ("put New In Skynet. None in BruControl where
// appropriate"). The Widgets are OakBarn Brewery's Widget list of 2026-12-20 (spelling corrected). A BruControl Graph is always written
// "Graph (Chart)". The Value, Text, Time and DateTime Widgets are left out: the table's Inspector row has them. All BruControl -> Skynet
// rows come first, then the New in Skynet ones.
const NEW = 'New in Skynet. None in BruControl';
const ALL_WORDS = [
  ['Port (a pin number)', 'Port (Pin)'],
  ['PID, Hysteresis, Duty Cycle, PWM or Deadband Elements on one port', 'One Heating Element with a Method'],
  ['Cool Pump or Warm Pump run by a temperature', 'One Pump with a Method'],
  ['Mode of control', 'Method'],
  ['Enabled (a PID or Hysteresis running)', 'On or Off'],
  ['Digital Output (DO) pump or motorized valve', 'Pump (DO@Pump) or Valve (DO@Valve_E)'],
  ['Round or bar gauge', 'Skynet Dial'],
  ['Digital gauge', 'LCD digits'],
  ['Property', 'Attribute'],
  ['Environment pane', 'Default settings'],
  ['Theme', 'Look'],
  ['Z Order', 'Layer Order'],
  // the Graph Widget is listed too, though the table has it (OakBarn Brewery, 2026-12-20: "Add the Graph Widget to the list and list at the top
  // with all the other BruControl to Skynet ones")
  ['Graph (Chart)', 'Widget: Graph (GPH)'],
  ['Toggle Switch', 'Widget: Boolean > Switch (SW)'],
  ['Button', 'Widget: Boolean > Lighted Button (LTB)'],
  // BruControl had no one-tap Script start: a Switch or Button was read by a looping Script that then started another Script (OakBarn
  // Brewery, 2026-12-20, spelling fixed: "you could put a switch or a button and then run a script from it based upon a different looping script")
  // why the Process Switch was made (OakBarn Brewery, 2026-12-20, spelling fixed: "it was because it took the looping script that I wanted the
  // Process Widget so you did not have to write 2 scripts to get one going")
  ['A Switch or Button read by a looping Script that starts another Script', 'Widget: Process > Process Switch (PSW). One Widget instead of a Switch plus a second looping Script'],
  [NEW, 'Widget: Boolean > Slider (SLD)'],
  [NEW, 'Widget: Boolean > Checkbox (CHK)'],
  [NEW, 'Widget: Boolean > Push Button (PB)'],
  [NEW, 'Widget: Boolean > Pulse Button (PL)'],
  [NEW, 'Widget: Boolean > LED (LED), Linked'],
  [NEW, 'Widget: Code Value (CV)'],
  [NEW, 'Widget: Label (LBL)'],
  [NEW, 'Widget: Picture (PIX)'],
  [NEW, 'Widget: Audio (AUD)'],
  [NEW, 'Widget: Video (VID)'],
  [NEW, 'Widget: Alarms > Basic Skynet Alarm (ALM~SB)'],
  [NEW, 'Widget: Alarms > Pre-Hop Alarm (ALM~PH)'],
  [NEW, 'Widget: Alarms > Hop Drop (ALM~HD)'],
  [NEW, 'Widget: Override (OVR)'],
  [NEW, 'Widget: Manual > Valve (MV)'],
  [NEW, 'Widget: Manual > 3 Way Valve (MV3)'],
  [NEW, 'Widget: Manual > Pump (MPmp)'],
  [NEW, 'Widget: Manual > Gas Burner (MGB)'],
  [NEW, 'Widget: Manual > Gas Igniter (MGI)'],
  [NEW, 'Widget: Manual > RO Valve (MRO)'],
  [NEW, 'Widget: Manual > All in One (named from its Label)'],
  [NEW, 'Widget: Manual > Tap Water Source Valve (TWV)'],
  // Fittings, Equipment and Vessels keep the names Skynet gives them, shown in ( ) (OakBarn Brewery, 2026-12-20: "I like the names now so
  // change the codes to match", Rule 3.14); a Template's name starts grp1_ and ends with its Tab ID (BH here)
  [NEW, 'Widget: Fitting > Elbow (Elbow_1, or Elbow45_1)'],
  [NEW, 'Widget: Fitting > Tee (Tee_1)'],
  [NEW, 'Widget: Fitting > Cross (Cross_1)'],
  [NEW, 'Widget: Fitting > U (U_Bend_1)'],
  [NEW, 'Widget: Fitting > Y (Y_1)'],
  [NEW, 'Widget: Fitting > Reducer (Reducer_1)'],
  [NEW, 'Widget: Fitting > Check Valve (Check_Valve_1)'],
  [NEW, 'Widget: Fitting > End Cap (Cap_1)'],
  [NEW, 'Widget: Fitting > Hose (Hose_1)'],
  [NEW, 'Widget: Fitting > Pipe (Pipe_1)'],
  [NEW, 'Widget: Fitting > QD Hose (Hose_1, drawn with Draw QD hose)'],
  [NEW, 'Widget: Fitting > QD Quick Disconnect IP (QD_1)'],
  [NEW, 'Widget: Fitting > IP (IP_1)'],
  [NEW, 'Widget: Equipment > Chiller > Immersion (grp1_Immersion_Chiller_BH)'],
  [NEW, 'Widget: Equipment > Chiller > Counterflow (grp1_Counterflow_Chiller_BH)'],
  [NEW, 'Widget: Equipment > Chiller > Plate Chiller (grp1_Plate_Chiller_BH)'],
  [NEW, 'Widget: Equipment > Trub Filter (grp1_Trub_Filter_BH)'],
  [NEW, 'Widget: Equipment > Hop Rocket (grp1_Hop_Filter_Inline_BH)'],
  [NEW, 'Widget: Equipment > Y Strainer (grp1_Y_Strainer_BH)'],
  [NEW, 'Widget: Equipment > Bazooka Screen (grp1_Bazooka_Screen_BH)'],
  [NEW, 'Widget: Equipment > Water Filter (grp1_Water_Filter_BH)'],
  [NEW, 'Widget: Equipment > Sparge Arm (SpargeArm_1)'],
  [NEW, 'Widget: Equipment > Steam Slayer (SteamSlayer_1)'],
  [NEW, 'Widget: Vessel > Plain Vessel (named from its Label)'],
  [NEW, 'Widget: Vessel > Wort Grant (grp1_Wort_Grant_BH)'],
  [NEW, 'Chimera: Devices and Widgets joined that become One'],
  [NEW, 'Chimera: Vessels'],
  [NEW, 'Chimera: Skynet Template'],
  [NEW, 'Chimera: User Template'],
];
// Hover Help on each Skynet word in the More list (OakBarn Brewery, 2026-12-20: "Hover Help on the Skynet Items"), plain and short
// (Rule 2.77), keyed by the Skynet word as the list shows it
const WORD_HELP = {
  'Port (Pin)': 'The pin number on an Interface board that a Device is wired to.',
  'One Heating Element with a Method': 'All the Elements BruControl had on one heater port become one Heating Element. Its Method (On/Off, Duty Cycle, Hysteresis, PID, Deadband or Precise) changes with one click or a Process.',
  'One Pump with a Method': 'A pump run by a temperature is one Pump. Its Method (Hysteresis or Deadband suit pumps best) switches it by the reading.',
  'Method': 'How a Device is controlled: On/Off, PWM, Duty Cycle, Hysteresis, PID, Deadband or Precise. One click or a Process changes it.',
  'On or Off': 'Every Device is simply turned On or Off, whatever its Method. Skynet does not use the word Enabled for this.',
  'Pump (DO@Pump) or Valve (DO@Valve_E)': 'A Digital Output with a job: a Pump or a motorized Valve, with their own pictures and built-in features, so a Process needs less code.',
  'Skynet Dial': "Skynet's own round gauge: an arc with a needle and the reading under it, blue when too cold, green near the Setpoint, red when too hot.",
  'LCD digits': 'A reading shown in large digital numbers, like a digital gauge.',
  'Attribute': 'Something about a Device or Widget that a Process can read or change, like .state, .label or .visible.',
  'Default settings': '☰ Menu > Default settings: every default in one place, used whenever something new is made.',
  'Look': "The Panel's colors: Office Black (the default), Dark Gray, White or Skynet Night. Set in Panel settings.",
  'Layer Order': 'Which item is drawn on top when items overlap. 1 is at the bottom.',
  'Widget: Graph (GPH)': 'Draws readings over time as lines. Its values can be saved to a .csv file from the Log.',
  'Widget: Boolean > Switch (SW)': 'Slide it ON, slide it OFF. It can be linked to a Device to turn it On and Off.',
  'Widget: Boolean > Lighted Button (LTB)': 'A button with a lamp that is lit while it is ON.',
  'Widget: Process > Process Switch (PSW). One Widget instead of a Switch plus a second looping Script': 'One tap starts its Process, another tap stops it. It shows ON while the Process runs.',
  'Widget: Boolean > Slider (SLD)': 'An ON / OFF slider: slide it across to turn it on.',
  'Widget: Boolean > Checkbox (CHK)': 'A tick box: ticked is ON.',
  'Widget: Boolean > Push Button (PB)': 'ON only while it is held down, OFF when let go.',
  'Widget: Boolean > Pulse Button (PL)': 'One tap gives a short ON pulse, then it is OFF again by itself.',
  'Widget: Boolean > LED (LED), Linked': 'A light that shows ON or OFF. Link it to a Device, Widget or Process to show its state. A tap does nothing.',
  'Widget: Code Value (CV)': 'A Value Widget that also runs a line of Process code with its value, for example to set a Setpoint.',
  'Widget: Label (LBL)': 'Words on the Tab, like a heading or a note.',
  'Widget: Picture (PIX)': 'Shows a picture on the Tab.',
  'Widget: Audio (AUD)': 'Plays a sound or a tune, or speaks a text out loud.',
  'Widget: Video (VID)': 'Plays a video on the Tab.',
  'Widget: Alarms > Basic Skynet Alarm (ALM~SB)': "Skynet's own bell Alarm: you pick its colors and sound.",
  'Widget: Alarms > Pre-Hop Alarm (ALM~PH)': 'Warns you shortly before a hop addition is due, so you can get it ready.',
  'Widget: Alarms > Hop Drop (ALM~HD)': 'Made by Skynet for the Brew Day: tells you to add the hops now, with a picture for each addition.',
  'Widget: Override (OVR)': "Lets you end a timed wait in a running Process early, when you're ready to go on.",
  'Widget: Manual > Valve (MV)': 'A valve you turn by hand. A Process can ask you to open or close it and waits for Done.',
  'Widget: Manual > 3 Way Valve (MV3)': 'A three way valve you turn by hand: Off = In to A, On = In to B. A Process asks you to turn it and waits for Done.',
  'Widget: Manual > Pump (MPmp)': 'A pump you switch by hand. A Process asks you to turn it on or off.',
  'Widget: Manual > Gas Burner (MGB)': 'A gas burner you light by hand with a match or lighter. A Process asks you to light it and waits for Done.',
  'Widget: Manual > Gas Igniter (MGI)': 'A gas igniter you spark by hand. A Process asks you to do it and waits for Done.',
  'Widget: Manual > RO Valve (MRO)': 'The valve of a Reverse Osmosis water filter, turned by hand. Water comes out of it like a Tap Water Valve.',
  'Widget: Manual > All in One (named from its Label)': 'An All in One brewer set by hand, like a BrewZilla, Grainfather or DigiBoil. Its Label is the word the Process uses when it asks you to set it.',
  'Widget: Manual > Tap Water Source Valve (TWV)': 'Your tap or hose bib: where the water comes from. Turned by hand.',
  'Widget: Fitting > Elbow (Elbow_1, or Elbow45_1)': 'A 90° or 45° pipe bend. Pipes join it at its ends.',
  'Widget: Fitting > Tee (Tee_1)': 'A pipe fitting with three ends, to split or join a flow.',
  'Widget: Fitting > Cross (Cross_1)': 'A pipe fitting with four ends.',
  'Widget: Fitting > U (U_Bend_1)': 'A pipe that turns all the way back.',
  'Widget: Fitting > Y (Y_1)': 'A pipe fitting shaped like a Y: a stem and two arms at 45°. Flow goes any way through it, like a Tee.',
  'Widget: Fitting > Reducer (Reducer_1)': 'Joins a large pipe to a smaller one.',
  'Widget: Fitting > Check Valve (Check_Valve_1)': 'Lets the flow go one way only.',
  'Widget: Fitting > End Cap (Cap_1)': 'Closes the end of a pipe.',
  'Widget: Fitting > Hose (Hose_1)': 'A hose between two IPs. It shows the flow in its color.',
  'Widget: Fitting > Pipe (Pipe_1)': 'A pipe between two IPs. It shows the flow in its color.',
  'Widget: Fitting > QD Hose (Hose_1, drawn with Draw QD hose)': 'A hose with a Quick Disconnect end that you move by hand, even on Brew Day.',
  'Widget: Fitting > QD Quick Disconnect IP (QD_1)': 'A Quick Disconnect where a hose can be hooked on, by hand or when a Process asks.',
  'Widget: Fitting > IP (IP_1)': 'A join point where pipes and hoses meet.',
  'Widget: Equipment > Chiller > Immersion (grp1_Immersion_Chiller_BH)': 'A coil that sits in the kettle and cools the wort, with its water in and out.',
  'Widget: Equipment > Chiller > Counterflow (grp1_Counterflow_Chiller_BH)': 'Wort and cold water flow past each other the opposite way to cool the wort.',
  'Widget: Equipment > Chiller > Plate Chiller (grp1_Plate_Chiller_BH)': 'Thin plates with wort on one side and cold water on the other.',
  'Widget: Equipment > Trub Filter (grp1_Trub_Filter_BH)': 'Catches hops and trub on the way out of the kettle.',
  'Widget: Equipment > Hop Rocket (grp1_Hop_Filter_Inline_BH)': 'An inline hop filter the wort flows through.',
  'Widget: Equipment > Y Strainer (grp1_Y_Strainer_BH)': 'A Y shaped strainer in the pipe that catches bits.',
  'Widget: Equipment > Bazooka Screen (grp1_Bazooka_Screen_BH)': 'A tube screen inside the vessel over the drain.',
  'Widget: Equipment > Water Filter (grp1_Water_Filter_BH)': 'Filters the brewing water.',
  'Widget: Equipment > Sparge Arm (SpargeArm_1)': 'Spreads the sparge water over the grain bed.',
  'Widget: Equipment > Steam Slayer (SteamSlayer_1)': 'Condenses the steam from the boil with a spray of cold water.',
  'Widget: Vessel > Plain Vessel (named from its Label)': 'A plain pot drawn to its size. Add its parts to build your vessel.',
  'Widget: Vessel > Wort Grant (grp1_Wort_Grant_BH)': 'A small vessel that catches the wort from the Mash Tun, with its Wort In and Wort Out built in.',
  'Chimera: Devices and Widgets joined that become One': 'Devices and Widgets of both kinds joined into one item that moves and acts as one. A Bundle has only one kind.',
  'Chimera: Vessels': 'A vessel with its Devices and Widgets together, like a kettle with its heater, probe and valves. They move and act as one.',
  'Chimera: Skynet Template': 'A ready-made Skynet group of Devices and Widgets that you add in one go.',
  'Chimera: User Template': 'A group you saved yourself, like a Manifold drawn on the grid, to add again in one go.',
};
$('#moreWords').onclick = () => {
  const body = $('#allWords tbody');
  if (!body.rows.length) for (const [b, k] of ALL_WORDS) { const tr = body.insertRow(); const c = tr.insertCell(); c.textContent = b; c.classList.toggle('newWord', b === NEW); const d = tr.insertCell(); d.textContent = k; if (WORD_HELP[k]) { d.dataset.help = WORD_HELP[k]; d.classList.add('gloss'); } }
  $('#wordsDlg').showModal(); $('#wordsOk').focus();
};
$('#wordsOk').onclick = () => $('#wordsDlg').close();
$('#startBtn').onclick = $('#startBtnTop').onclick = async () => { show(3); await look(state.start?.folder ?? '', false); pickNewest(); };
// the latest backup (.bak) starts picked (OakBarn Brewery, 2026-12-25: "Maybe pick the latest .bak as the default"); the list can hold
// backups of more than one config file, so the page names it and asks the brewer to check it is the one they want
function pickNewest() {
  // BruControl backs up the config it has selected every day (OakBarn Brewery, 2026-12-25: "BruControl makes a .bak every day at
  // midnight of the last selected configuration ... 99.9% will likely only have one configuration"), so the newest backup is the last used one
  let i = state.sel ? state.files.findIndex(f => f.path === state.sel) : -1;
  if (i < 0) i = state.files.findIndex(f => f.isBackup);
  if (i >= 0) { select(i); state.autoPicked = state.files[i].isBackup; }
  pickedNote();
}
function pickedNote() {
  const f = state.files.find(x => x.path === state.sel), n = $('#pickedNote');
  if (!n) return;
  const why = state.autoPicked ? 'The newest backup, of the config BruControl used last, is picked to start: ' : 'Picked: ';
  n.innerHTML = f ? `${why}<b>${esc(f.name)}</b>. Check that it is the brewery you want to import; if not, click the right one.` : '';
  n.classList.toggle('hidden', !f);
}
for (const id of ['#back3', '#back3a']) $(id).onclick = () => show(2);
for (const id of ['#next3', '#next3a']) $(id).onclick = next;
$('#lookBtn').onclick = () => look($('#folder').value);
$('#folder').onkeydown = e => { if (e.key === 'Enter') look($('#folder').value); };
// Enter = Tab (Skynet Rule, OakBarn Brewery 2026-12-13, Importer markup 2026-12-15: "same, go to next Field unless they end on a Button.
// Tab continues to next focus or start Focus again while Enter does the action associated with the button"). On the page shown:
// Enter in a box, tick or list goes to the next field, and from the last field to the page's Next / Accept button; Tab goes the same
// way, and from the last place on the page starts again at the first field. On a button Enter presses it and Tab only moves on.
const FIELD = 'input:not([type=hidden]):not([type=radio]), select, textarea';
const visible = el => !el.disabled && el.offsetParent !== null && !el.closest('.hidden');
function stepFields(sec) { return [...sec.querySelectorAll(FIELD)].filter(visible); }
function stepPlaces(sec) { return [...sec.querySelectorAll(`${FIELD}, button, a[href], [tabindex]:not([tabindex="-1"])`)].filter(visible); }
function nextButtonOf(sec) { return [...sec.querySelectorAll('.buttons:not(.top) button.primary')].find(visible) ?? [...sec.querySelectorAll('.buttons button.primary')].filter(visible).pop(); }      // the bottom Next / Accept, else the top one (never Skip)
document.addEventListener('keydown', ev => {
  if ((ev.key !== 'Enter' && ev.key !== 'Tab') || ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
  const t = ev.target, sec = t.closest?.('.step');
  if (!sec || t.closest('dialog') || t.id === 'folder' || t.closest('#cnStage, #cnLines, #cnListCard')) return;
  if (ev.key === 'Enter') {
    if (!t.matches(FIELD) || t.matches('textarea')) return;      // on a button or link Enter does its own action
    const f = stepFields(sec), i = f.indexOf(t);
    ev.preventDefault();
    (f[i + 1] ?? nextButtonOf(sec))?.focus();
    return;
  }
  // Tab: the page's own order, starting again at the first field after the last place (Shift+Tab: back, around to the last)
  const all = stepPlaces(sec), i = all.indexOf(t);
  if (i < 0) return;
  if (!ev.shiftKey && i === all.length - 1) { ev.preventDefault(); (stepFields(sec)[0] ?? all[0]).focus(); }
  else if (ev.shiftKey && i === 0) { ev.preventDefault(); all[all.length - 1].focus(); }
});
$('#homeBtn').onclick = () => look(state.start?.defaultFolder ?? '');
$('#backupBtn').onclick = () => look(state.start?.backupFolder || state.start?.defaultFolder || '');
$('#pickBtn').onclick = async () => {
  try {
    folderMsg('The Browse For Folder box is open. If you do not see it, look on the taskbar.');
    const r = await api('POST', '/api/pick-folder', { start: state.start?.lastFolder || state.folder }, { wait: 0 });
    folderMsg('');
    if (r.busy) return folderMsg('A Windows box is already open. Look for it on the taskbar, pick there or click Cancel.');
    if (r.none) return toast('Change folder works on Windows. Type the folder in the box and press Enter.');
    if (r.picked) look(r.picked);
  } catch (e) { folderMsg(e.message); toast(e.message); }
};
// Browse for the config file with Windows' Open box (in Documents\BruControl); its folder is listed and the file picked
$('#browseBtn').onclick = async () => {
  try {
    folderMsg('The Open box is open. If you do not see it, look on the taskbar.');
    const r = await api('POST', '/api/pick-file', { start: state.folder || state.start?.defaultFolder || '' }, { wait: 0 });
    folderMsg('');
    if (r.busy) return folderMsg('A Windows box is already open. Look for it on the taskbar, pick there or click Cancel.');
    if (r.none) return toast('Browse works on Windows. Type the folder in the box and press Enter.');
    if (!r.picked) return;
    const dir = r.picked.replace(/[\\/][^\\/]*$/, '');
    await look(dir);
    const i = state.files.findIndex(f => f.path.toLowerCase() === r.picked.toLowerCase());
    if (i >= 0) select(i); else toast('That is not a BruControl config file (.brucfg) or backup (.bak).');
  } catch (e) { folderMsg(e.message); toast(e.message); }
};
$('#files tbody').onclick = e => { const tr = e.target.closest('tr[data-i]'); if (tr) select(Number(tr.dataset.i)); };
$('#files tbody').ondblclick = async e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; await select(Number(tr.dataset.i)); next(); };
for (const id of ['#back4', '#back4a']) $(id).onclick = () => voicePage();

// a question box whose No is the default (Enter or Esc = No), like Start Fresh (Rule 9.8)
function ask(title, html, yes, no, red = false) {
  return new Promise(ok => {
    const d = $('#ask'); $('#askTitle').textContent = title; $('#askText').innerHTML = html;
    d.classList.toggle('askRed', !!red);      // red: a warning (a cooling system's short cycling, 2026-12-16)
    $('#askYes').textContent = yes; $('#askNo').textContent = no ?? '';
    $('#askNo').classList.toggle('hidden', no == null);      // no No: a pop-up that only tells (OK)
    $('#askMid').classList.add('hidden');
    $('#askYes').onclick = () => d.close('yes'); $('#askNo').onclick = () => d.close('no');
    d.onclose = () => { d.classList.remove('askRed'); ok(d.returnValue === 'yes'); };
    d.returnValue = ''; d.showModal(); (no == null ? $('#askYes') : $('#askNo')).focus();
  });
}
// a pop-up with three buttons: resolves to 'yes', 'mid' or 'no' ('' when closed with Esc)
function ask3(title, html, yes, mid, no) {
  return new Promise(ok => {
    const d = $('#ask'); $('#askTitle').textContent = title; $('#askText').innerHTML = html;
    $('#askYes').textContent = yes; $('#askMid').textContent = mid; $('#askNo').textContent = no;
    $('#askMid').classList.remove('hidden'); $('#askNo').classList.remove('hidden');
    $('#askYes').onclick = () => d.close('yes'); $('#askMid').onclick = () => d.close('mid'); $('#askNo').onclick = () => d.close('no');
    d.onclose = () => { $('#askMid').classList.add('hidden'); ok(d.returnValue); };
    d.returnValue = ''; d.showModal(); $('#askYes').focus();
  });
}
// A Device on GPIO3 of an ESP32 (OakBarn Brewery, 2026-12-22: "Add That Caveat to the No Need to Rewire and only give a Popup in the
// Importer if it finds that [GPIO3] is used on an ESP-32. Start with and embarassement smilly face. Other wise leave as no rewiring required"):
// GPIO3 is a classic ESP32's USB receive line. Since 2026-12-24 (Rule 6.34, "most of the time BruControl ESP-32 are Wifi connected") it is a
// Port on WiFi and Ethernet, so only an ESP32 connected by USB (and an Olimex ESP32-EVB, on any connection) moves that one wire. One pop-up
// names every such Device, once per config file. Never "IO" + number on screen: it reads as 103 (Rule 2.91).
export const io3Devices = conv => {
  const esp = new Set((conv?.devices ?? []).filter(d => (d.board === 'esp32' && d.connection !== 'esp32' && d.connection !== 'ethernet') || d.board === 'esp32evb').map(d => d.name));
  return (conv?.elements ?? []).filter(e => esp.has(e.device) && String(e.channel ?? '').trim() === '3');
};
async function io3Pop() {
  const l = io3Devices(state.r?.conv);
  if (!l.length || state.io3Shown === state.sel) return;
  state.io3Shown = state.sel;
  const list = l.map(e => `<li><b>${esc(e.label || e.name)}</b> is on GPIO\u00a03 of <b>${esc(e.device)}</b>.</li>`).join('');
  await bluePop('😳 Well, this is embarrassing', `<p>Skynet requires no rewiring, except for ${l.length === 1 ? 'this one wire' : 'these wires'}:</p><ul>${list}</ul>
    <p>GPIO\u00a03 is the ESP32's USB receive line. If GPIO\u00a03 is used, the ESP32 must connect by WiFi or Ethernet in Skynet, or ${l.length === 1 ? 'that wire' : 'those wires'} must move to a different Port to stay on USB. (In BruControl the same is true, but there is no easy way to switch connection types there.)</p>
    <p><b>Also:</b> for under a second each time the ESP32 powers up, GPIO\u00a03 is pulled high before any program runs, in BruControl and in Skynet alike. An output on it can switch On for that moment. Never leave a heater, gas valve or pump on GPIO\u00a03: move ${l.length === 1 ? 'that wire' : 'those wires'} to a free Port when you can (Change Port in its Properties, then move the wire). You are responsible for the safety of your brewery.</p>`);
}
// a blue pop-up that only tells, with ✔ Acknowledge (the Skynet Panel's blue note look)
function bluePop(title, html) {
  return new Promise(ok => {
    const d = $('#ask'); $('#askTitle').textContent = title; $('#askText').innerHTML = html;
    $('#askYes').textContent = '✔ Acknowledge'; $('#askMid').classList.add('hidden'); $('#askNo').classList.add('hidden');
    $('#askYes').onclick = () => d.close('yes');
    d.classList.add('askBlue');
    d.onclose = () => { d.classList.remove('askBlue'); ok(); };
    d.returnValue = ''; d.showModal(); $('#askYes').focus();
  });
}
// The Interface/Ports page's blue pop-up (OakBarn Brewery markup, 2026-12-16: "You missed the hint about needing to review and go to the
// bottom to accept so a blue Popup when you enter this dialog"), his words with the spelling fixed
const ITEMS_POP = ['A Final Review of all your entries.', 'You may change the Label here. Any specific items set will require you to fix those on the Dialog where it was set. You can use the blue Hot Spots at the top to jump to that screen.',
  'The <b>Accept</b> is at the bottom of the screen.', 'And you can change things in Skynet very easily if you need a change, as some of the attributes will be set in Skynet after the file is imported.',
  'Don\'t Worry, Be Happy!'];
// The Label and Voice Command blue pop-up (OakBarn Brewery markup, 2026-12-18: "Need a dialog in the beginning of the importer explaining
// the relationship between a Label and the Voice Command"), his words. The "Voice Command same as Label" Tick Box pictures are gone with the
// Tick Box (Rule 6.18 changed, OakBarn Brewery, 2026-12-28, "I like A"): a Voice Command starts from the Label and is then kept as it is.
const VOICE_POP = ['Every item you bring into Skynet gets a Label. The Label is the plain name you see on the screen. The item\'s Voice Command, the name Alexa, Google Home or Siri use (as in "Turn on Red Pump"), starts from it: Skynet\'s easier suggestion when it has one, else the Label\'s own words.',
  'Once it is saved, a Voice Command stays as it is, even when you change the Label later, so Home Assistant and anything else using it keep working.',
  'So write each Label the way you will say it: plain words, nothing hard to say out loud.',
  'Each Voice Command must be unique. When two items share a Label, a voice assistant can\'t tell them apart, so a duplicate gets a number at the end for now. In Skynet, <b>☰ Menu > Voice Commands</b> opens the Voice Commands table, where you give each one the words you want.',
  'You can type a different Voice Command for any item in Skynet, in its Properties or in ☰ Menu > Voice Commands.',
  'Voice works only when Voice Commands is turned on in Skynet (☰ Menu > Default settings > Admin Settings > MQTT and voice) and the item\'s .API is Read & Control.',
  '<b>Will you use Voice Commands?</b> If not now, pick <b>Not now</b>: Skynet gives every item a Voice Command behind the curtain (a duplicate gets a number at the end) and shows you nothing about them. You can turn them on later in Skynet.'];
// The early Voice question (OakBarn Brewery, 2026-12-19: "Maybe a Question early about using Voice Control as it can always be set up much
// later if they decide to use it"): asked in the blue Labels pop-up the first time the Names page opens; the answer is carried to Skynet's
// defaults. Either way the Voice Commands are made behind the curtain: their page is in Skynet now (OakBarn Brewery, 2026-12-23, Rule 15.5)
function voicePage() {
  $('#voiceText').innerHTML = VOICE_POP.map(t => t.startsWith('<span') ? t : `<p>${t}</p>`).join('');
  // the answer given before (come back later) shows on its button
  for (const s of ['', '2']) { $('#voiceYes' + s).classList.toggle('picked', state.voiceUse === true); $('#voiceNo' + s).classList.toggle('picked', state.voiceUse === false); }
  show(3.5);
  $('#voiceYes').focus();
}
// Not now gets a blue pop-up saying it can be changed later (OakBarn Brewery, 2026-12-25: "if the answer is not yet ... a Blue Pop-up with
// Acknowledge that it can be changed later under ... (Hamburger Menu)")
const VOICE_LATER = '<p>Voice Commands are not used for now. Skynet still gives every item a Voice Command behind the curtain, and shows you nothing about them.</p>'
  + '<p>You can change this later in Skynet: <b>☰ Menu > Default settings > Admin Settings > MQTT and voice</b>, tick <b>Use Voice Commands</b>, then <b>Save MQTT and voice</b>.</p>';
const voiceAnswer = async yes => { state.voiceUse = yes; saveProgress(); if (!yes) await bluePop('Voice Commands: not now', VOICE_LATER); show(4); };
$('#voiceYes').onclick = () => voiceAnswer(true);
$('#voiceNo').onclick = () => voiceAnswer(false);
$('#voiceYes2').onclick = () => voiceAnswer(true);      // the same buttons under the box (OakBarn Brewery, 2026-12-26)
$('#voiceNo2').onclick = () => voiceAnswer(false);
$('#backV').onclick = () => show(3);
// Rule 15.1: keeping the BruControl names takes two warnings; No (use the Skynet names) is the default both times
async function namesChoice() {
  const pick = document.querySelector('input[name=names]:checked')?.value ?? 'skynet';
  if (pick !== 'bru') return 'skynet';
  const back = () => { document.querySelector('input[name=names][value=skynet]').checked = true; toast('Good choice: your items get Skynet names.'); return 'skynet'; };
  if (!await ask('Do you really want to keep your BruControl names?', `<p>The Skynet way is better in the end:</p><ul>
      <li>A Skynet name tells you the Interface, Port, Type, Label and Tab at a glance.</li>
      <li>Skynet renames an item everywhere, Processes too, so nothing is lost by changing.</li>
      <li>New Devices get Skynet names, so a kept BruControl name mixes two styles on the same Tab.</li>
      <li>Help, samples and Templates all use the Skynet way.</li></ul>`, 'Yes, keep my names', 'No, use the Skynet names')) return back();
  if (!await ask('Last chance: keep the BruControl names?', '<p>You can still change each name later in its Properties, but the Skynet names are the better choice.</p>',
    'Yes, keep my BruControl names', 'No, back out and use the Skynet names')) return back();
  return 'bru';
}
// Page 5 is a drill-down (OakBarn Brewery, 2026-11-08: "Steer the Importer to a Drill Down type question where the User Confirms what
// is imported in small steps"): 5a the Interfaces found (read only), 5b the new ID column (the IDs can be changed, then Accept),
// 5c the rest (Tabs, Look, Pictures and Sounds, the notes). Changed IDs convert the Import Copy again with them.
const row = (cells, cls = []) => '<tr>' + cells.map((c, i) => `<td${cls[i] ? ` class="${cls[i]}"` : ''}>${c}</td>`).join('') + '</tr>';
// again: the names are made again ({ to: the step to land on }) with state.ids and state.labels; none: a fresh convert
async function convert(again = null) {
  const d = again?.restore;      // the answers kept from last time (come back later)
  const names = d ? (d.names === 'bru' ? 'bru' : 'skynet') : again ? state.names : await namesChoice();
  state.names = names;
  // the same-name picks made with OK stay when the same file is made again (OakBarn Brewery, 2026-12-29, his Boards and Tabs picture:
  // tick, OK, Back on the Interfaces page, Next: "The selection was not saved after OK was clicked. Needs to be saved")
  const sameKeep = !d && state.samePick && state.sameFile === state.sel ? { pick: state.samePick, items: Object.fromEntries(sameGroups().flatMap(g => g.items).map(i => [i.bruId, state.itemPicks?.[i.bruId]]).filter(([, v]) => v)) } : null;
  if (!again || d) {
    Object.assign(state, { keepIfs: null, keepTabs: null, ids: null, ifNames: null, ifModules: null, ifLinks: null, itemPicks: null, newTabs: null, samePick: null, parts: null, kindOf: null, partPage: 0, wPage: 0, max5: 0, savedConnect: null });
    if (d) Object.assign(state, { keepIfs: Array.isArray(d.keepIfs) ? new Set(d.keepIfs) : null, keepTabs: Array.isArray(d.keepTabs) ? new Set(d.keepTabs) : null,
      ids: d.ids ?? null, ifNames: d.ifNames && typeof d.ifNames === 'object' ? d.ifNames : null, ifModules: d.ifModules && typeof d.ifModules === 'object' ? d.ifModules : null, ifLinks: d.ifLinks && typeof d.ifLinks === 'object' ? d.ifLinks : null, itemPicks: d.itemPicks ?? null, newTabs: Array.isArray(d.newTabs) ? d.newTabs : null, samePick: d.samePick && typeof d.samePick === 'object' ? d.samePick : null, ...(typeof d.voiceUse === 'boolean' ? { voiceUse: d.voiceUse } : {}), parts: d.parts ?? null, kindOf: d.kindOf ?? null, partPage: d.partPage ?? 0, wPage: d.wPage ?? 0, max5: Number(d.max5) || 0, savedConnect: d.connect ?? null });
  }
  if (sameKeep) { state.samePick = sameKeep.pick; state.itemPicks = { ...(state.itemPicks ?? {}), ...sameKeep.items }; }
  show(5);
  const box = $('#convBody'); box.innerHTML = '<p class="muted">Making the Import Copy and converting it…</p>';
  sub5('busy');
  try {
    state.units = document.querySelector('input[name=units]:checked')?.value === 'Metric' ? 'Metric' : 'US';
    const sent = picksSent();
    const r = await api('POST', '/api/convert', { file: state.sel, names, units: state.units, copyMedia: true, ...(state.ids ? { ids: state.ids } : {}), ...sent });
    state.sentSig = JSON.stringify(sent);
    state.converted = true;
    // the Vessels step answers are kept when the names are made again (and when coming back later)
    const oldVessels = d?.vessels ?? (again ? state.connect?.parts?.vessels : null);
    state.firstVessels = structuredClone(r.connect?.parts?.vessels ?? []);      // the first guesses, for Clear Page on the Vessels step
    if (Array.isArray(oldVessels) && r.connect?.parts) r.connect.parts.vessels = oldVessels;
    state.connect = r.connect;
    state.r = r; exampleName();
    // two items with the same BruControl name: the brewer picks the one imported before any page (a BruControl glitch, 2026-12-18)
    // ◀ Back on that pop-up goes back to the Names page (OakBarn Brewery, 2026-12-29: "back button does not work"): the pop-up covers
    // the page, so the page's own Back can't be clicked while it is up. The convert is left; Next on the Names page makes it again
    if (await sameNames() === 'back') { state.converted = false; show(4); return; }
    await io3Pop();
    const to = d ? (steps().some(([x]) => x === d.sub5) ? d.sub5 : ['skip', 'tabs', 'sum'].includes(d.sub5) ? 'skynet' : 'if') : again?.to ?? 'if';      // a page no longer walked: the last page
    sub5(to);
  } catch (e) { state.converted = false; box.innerHTML = `<p class="note">${esc(e.message)}</p>`; }
}
// The answers so far are kept by the Importer (OakBarn Brewery, 2026-11-08: "Make the user's answers and settings persistent, so they
// can close and come back later"): a moment after each change, in Brewing\Import\progress.json, by config file
let saveTimer;
function saveProgress() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!state.sel || !state.r || state.sub5 === 'busy') return;
    const data = { names: state.names, units: state.units, unitsPicked: !!state.unitsPicked, ids: state.ids, ifNames: state.ifNames ?? null, ifModules: state.ifModules ?? null, ifLinks: state.ifLinks ?? null, keepIfs: state.keepIfs ? [...state.keepIfs] : null, keepTabs: state.keepTabs ? [...state.keepTabs] : null,
      itemPicks: state.itemPicks, newTabs: state.newTabs ?? null, samePick: state.samePick ?? null, voiceUse: state.voiceUse ?? null, parts: state.parts, kindOf: state.kindOf, sub5: state.sub5, partPage: state.partPage, wPage: state.wPage, max5: state.max5,
      vessels: state.connect?.parts?.vessels ?? null, connect: connectState() ?? state.savedConnect ?? null, page: state.page, buildPage: state.buildPage, run: RUN };
    api('POST', '/api/progress', { file: state.sel, data }).catch(() => { /* kept next time */ });
  }, 800);
}
setInterval(() => { if (state.page === 6) saveProgress(); }, 15000);      // Connect your brewery changes are kept too
// The Tabs step (OakBarn Brewery, 2026-11-08: "Layout the Tab ... different Place Holder type ... a Check box and accept Button"): one row
// per Tab with its Items and a column for each kind of Placeholder found (Timers, Globals ...), and an Import box. A Tab with items is
// always imported (its box is ticked and cannot be cleared); an empty one is imported only when ticked. Accept goes on.
const KIND_NAMES = { Timer: 'Timers', GlobalVariable: 'Globals', Alarm: 'Alarms', Label: 'Labels', Image: 'Pictures', Picture: 'Pictures', Chart: 'Graphs (Charts)',
  Script: 'Scripts', Button: 'Buttons', Switch: 'Switches', Text: 'Text', Gauge: 'Gauges' };
const kindName = k => KIND_NAMES[k] ?? (/^Device \((.+)\)$/.test(k) ? k.replace(/^Device \((.+)\)$/, (m, x) => x === 'CounterPort' ? 'Counter Devices' : x + ' Devices') : k);
// The note beside the Tabs table (OakBarn Brewery markup, 2026-12-14), word for word with typos corrected.
const TABS_NOTE = `<div class="tabNote">
    <p>These will be brought over in the import file, but because Skynet has so many things that were not available in BruControl, the initial
      setup in Skynet will create a Schema (Configuration) using the Elements, Interfaces and Ports, so the wiring map is the same for you to try
      first. You can run Skynet in Simulator mode, which needs no wired Interfaces at all, and even if it is connected to your brewery, nothing is
      actually turned on.</p>
    <p>The initial Schema will use Skynet's own Processes (Scripts) because they mesh so well with what goes on behind the curtain.</p>
    <p>Since the Processes are already written, there is almost no learning curve to get Skynet brewing in hours, not days or months. Skynet allows
      you to edit any Process (Script), or write your own. If you elect later to import your BruControl Scripts into Skynet, the learning curve gets
      a bit bigger. But go ahead and decide which Tabs (or all of them) to keep for later use if you go the Lone Ranger route.</p></div>`;
function tabsHtml(r) {
  const kinds = Object.keys(r.byKind ?? {}).sort((a, b) => (r.byKind[b] - r.byKind[a]) || a.localeCompare(b));
  const keep = state.keepTabs ?? new Set(r.tabs.filter(t => t.always).map(t => t.name));      // Tabs with items start ticked, empty ones unticked
  return `<div class="card"><p>These are your BruControl Workspaces, which are <b>Tabs</b> in Skynet. <b>Items</b> are the Devices and Widgets
      that come in now; the other columns count the <b>Placeholders</b> of each kind (grey boxes that keep their place until a later step brings
      them in). Every Tab has an <b>Import Tab</b> box: a Tab with items starts <b>ticked</b>, an empty Tab starts <b>unticked</b>. You can tick or untick
      any of them; an unticked Tab is not imported, with everything on it. A Tab with nothing on it is a good one to leave out. Then <b>Accept</b>.</p>
    <div class="tabRow"><table class="tabTable"><tr><th>Tab</th><th>ID</th><th>Items</th>${kinds.map(k => `<th title="${esc(k)}">${esc(kindName(k))}</th>`).join('')}<th class="tickHead">Import Tab</th></tr>
    ${r.tabs.map(t => row([esc(t.name), esc(t.id), t.items, ...kinds.map(k => t.kinds?.[k] ?? 0),
        `<input type="checkbox" class="keepTab" data-name="${esc(t.name)}"${keep.has(t.name) ? ' checked' : ''} title="${t.always ? 'Ticked: this Tab is imported with its items and Placeholders. Untick it to leave the whole Tab out.' : 'This Tab has no items. Tick it to import it with its Placeholders; unticked, it is not imported.'}" aria-label="Import the Tab ${esc(t.name)}">`],
        ['', '', 'n', ...kinds.map(() => 'n'), 'c'])).join('')}</table>${TABS_NOTE}</div>
    ${r.globals?.length ? `<p class="small">Your <b>${r.globals.length}</b> BruControl Globals are not on this list: they are listed on the summary only. If you later bring in your own BruControl Tabs and Processes in the Skynet Panel (☰ Menu &gt; Import my Workspaces and Scripts), Skynet converts them for you.</p>` : ''}</div>`;
}
// The Vessels step (OakBarn Brewery, 2026-11-08): each vessel found, with what the import could tell about it in columns, and a Manual
// Valves column the import cannot know (None to start). The answers go with the vessel into the Schema file.
// The choices are the Skynet Panel's Setup Interview's own (OakBarn Brewery, 2026-12-15: "Set the field data and choices like the interview
// in the skynet panel"), from public/vesselpot.js; the valve lists start on Choose, as there
// The Units question, back in the Importer on the first page that shows any units: the Vessels page's Volume (OakBarn Brewery,
// 2026-12-26: "Add the question on the dialog that first has any units"). A must, both unticked to start ("Have it unticked and if a user
// tries something else, Red Pop Up"); the guess from the BruControl probes (°F is US, °C is Metric) is only a hint beside it. Changing it
// turns the Volumes already typed into the new units. The Setup Interview's Units page then comes ticked with it.
const L_PER_GAL = 3.785411784;
// a red arrow and Mandatory beside the Units until one is ticked (OakBarn Brewery markup, 2026-12-28): Accept and the rest of the page wait for it
const MUST_TAG = '<span class="mustTag"><svg width="52" height="14" viewBox="0 0 78 18" aria-hidden="true"><path d="M2 9 L18 2 L18 6.5 L76 6.5 L76 11.5 L18 11.5 L18 16 Z" fill="#e02424" stroke="#fff" stroke-width="1"/></svg>Mandatory</span>';
function unitsAsk() {
  const p = !!state.unitsPicked, m = p && state.units === 'Metric', u = p && state.units !== 'Metric';
  const g = !p && state.unitsHint ? `<span class="small muted">${esc(state.unitsHint)}</span>` : '';
  queueMicrotask(() => { if (state.sub5 === 'vessels') stopAccept(!p, false, 'Pick the Units first: tick US or Metric at the top of this page.'); });      // ⛔ Accept and the tan box until a Units pick, still clickable for the pop-up
  return `<p class="unitsAsk unitsBig${p ? '' : ' mustPick'}"><b>Units:</b> <label class="choice inline"><input type="checkbox" name="vesUnits" class="vUnits" value="US"${u ? ' checked' : ''}> <b>US</b>: Gallons, °F (Fahrenheit), inches, pounds</label>
    <label class="choice inline"><input type="checkbox" name="vesUnits" class="vUnits" value="Metric"${m ? ' checked' : ''}> <b>Metric</b>: Liters, °C (Celsius), centimeters, kilograms</label> ${g}${p ? '' : MUST_TAG}</p>`;
}
const UNITS_FIRST = () => showBlocked('Pick the Units first', 'Mandatory: tick US or Metric at the top of this page first. Every Volume on it is in those Units.');      // the big pop-up in the middle (2026-12-28)
function setUnits(u) {
  u = u === 'Metric' ? 'Metric' : 'US'; const was = state.unitsPicked; state.unitsPicked = true;
  if (u === state.units && was) return;
  if (u === state.units) { for (const r of document.querySelectorAll('input[name=units]')) r.checked = r.value === u; api('POST', '/api/units', { file: state.sel, units: u }).catch(() => { }); return; }
  const f = u === 'Metric' ? L_PER_GAL : 1 / L_PER_GAL;      // a Volume already typed keeps its size: 20 gal becomes 75.71 L
  for (const v of state.connect?.parts?.vessels ?? []) if (v.details && +v.details.volume > 0) v.details = { ...v.details, volume: String(Math.round(+v.details.volume * f * 100) / 100) };
  state.units = u;
  for (const r of document.querySelectorAll('input[name=units]')) r.checked = r.value === u;
  api('POST', '/api/units', { file: state.sel, units: u }).catch(() => { /* sent again with Save */ });
}
function vesselsHtml() {
  const vs = state.connect?.parts?.vessels ?? [];
  const add = '<div class="buttons"><button type="button" id="vAdd" title="Add a vessel the Importer missed">➕ Add a vessel</button></div>';
  if (!vs.length) return `${unitsAsk()}<div class="card"><p>No vessels were found in your names or Scripts. Add each one of yours.</p>${add}</div>`;
  // only what the Setup Interview cannot guess better (OakBarn Brewery markup, 2026-12-15: "We need the Use (BK, HLT, BK & HLT...) and
  // leave the height and diameter off here. The Purported Volume is fine, but the Skynet does a better job than here"): the vessel's
  // name, Side, Volume, what it is used for and how it is heated, one tick each; the other guesses still go in the file for the Interview
  // a Heated tick read from a Script says so, with the Script line on hover (OakBarn Brewery, 2026-12-15: "Is there a way for the
  // importer to read the scripts to find this")
  const fromScript = (v, k, val) => k === 'heat' && v.details?.heatScript && v.details?.found?.heatScript && v.details.heat === val;
  const tick = (v, k, val, label) => `<td class="c"><input type="checkbox" class="vd vTick" data-v="${esc(v.key)}" data-k="${k}" data-val="${val}"${(v.details?.[k] ?? '') === val ? ' checked' : ''} title="${esc(label)}" aria-label="${esc(v.name)}: ${esc(label)}">${fromScript(v, k, val)
    ? `<div class="small muted fromScript" title="${esc(`Read from your Script: ${v.details.heatScript}${v.details.handLit ? ' (lit by hand: Skynet asks about it in the Setup Interview)' : ''}`)}">(from Script${v.details.handLit ? ', lit by hand' : ''})</div>` : ''}</td>`;
  const heats = [['none', 'Not Heated'], ['gas', 'Gas'], ['element', 'Electric']];
  // Units first, in their own box across the page, above the vessels box (OakBarn Brewery markup, 2026-12-28: "Unit selection first and bigger than before")
  return `${unitsAsk()}<div class="card"><p>These are the vessels the Importer found in your BruControl names and Scripts. Check each one: its name, its
      <b>Side</b>, what it is <b>Used for</b> and how it is <b>Heated</b> (one tick each), and its <b>Volume</b> if you know it. The ticks
      already set are guesses from your names and Scripts (a tick read from a Script says so; hover to see its line), so change any that are wrong. Discard a vessel that is not yours (Ctrl+Z brings it back), or add one the Importer
      missed. Skynet asks for the rest of each vessel (its size, outlets, valves and fittings) when it builds it in the Setup Interview.</p>
    <div class="vesWrap"><table class="vesTable"><tr><th rowspan="2">Vessel</th><th rowspan="2">Side</th><th rowspan="2">Volume${state.unitsPicked ? ` (${state.units === 'Metric' ? 'L' : 'gal'})` : ''}<div class="colNote">optional</div></th><th colspan="${VESSEL_USES.length}">Used for</th><th colspan="3">Heated</th><th rowspan="2" title="Leave a vessel out (the guess was wrong). Ctrl+Z brings it back">Discard</th></tr>
    <tr>${VESSEL_USES.map(([k, n]) => `<th class="c small">${esc(k === 'bkhlt' ? 'BK and HLT' : k === 'aio' ? 'All in One' : k === 'other' ? 'Other' : k.toUpperCase())}</th>`).join('')}${heats.map(([, n]) => `<th class="c small">${n}</th>`).join('')}</tr>
    ${vs.map(v => `<tr>${[
      `<input class="vd vName" data-v="${esc(v.key)}" data-k="name" value="${esc(v.name)}" maxlength="40" title="The vessel's name" aria-label="Vessel name">`,
      sideSelect(v.side, `class="vd" data-v="${esc(v.key)}" data-k="side"`),
      `<input type="number" class="vd num" data-v="${esc(v.key)}" data-k="volume" min="0" step="any" value="${esc(v.details?.volume ?? '')}" title="How much it holds, in ${state.units === 'Metric' ? 'Liters' : 'Gallons'}. Skynet works out the exact size in the Setup Interview" aria-label="${esc(v.name)} volume">`].map(c => `<td>${c}</td>`).join('')}
      ${v.side === 'cold' ? `<td colspan="${VESSEL_USES.length + 3}" class="small muted">A Fermentor: its own questions come in the Setup Interview</td>`
        : VESSEL_USES.map(([k, n]) => tick(v, 'use', k, n)).join('') + heats.map(([k, n]) => tick(v, 'heat', k, n)).join('')}<td class="c"><button type="button" class="vDel" data-v="${esc(v.key)}" title="Leave this vessel out (the guess was wrong). It asks first; Ctrl+Z brings it back" aria-label="Discard ${esc(v.name)}">🗑 Discard</button></td></tr>`).join('')}</table></div>${add}</div>`;
}
// The items on each Interface (OakBarn Brewery, 2026-11-08: "Insert a New Page after the Tab Page for the Elements associated with an
// Interface are all Listed"): one table per Interface (board), each item by its port, with its BruControl name, what it becomes in
// Skynet, its Skynet names and its Tab. An item on a Tab left out on the Tabs step is marked so.
const TYPE_TEXT = { digitalOut: 'Digital Output', digitalIn: 'Digital Input', pwmOut: 'PWM Output', analogIn: 'Analog Input', analogOut: 'Analog Output',
  temperature: 'Temperature Probe', hysteresis: 'Hysteresis', pid: 'PID', dutyCycle: 'Duty Cycle', deadband: 'Deadband', flowMeter: 'Flow Meter',
  scale: 'Scale', stepper: 'Stepper', switch: 'Switch', graph: 'Graph' };
const typeText = e => e.subtype === 'pump' ? (/_CPMP_/.test(e.name) ? 'Cool / Warm Pump' : 'Pump') : e.subtype === 'element' ? 'Heating Element' : TYPE_TEXT[e.type] ?? e.type;
const itemKey = e => e.bruId || `${e.device}|${e.port}|${e.bru}`;
// what the Label starts as, and the item's name in notes: its Display Name; with none (OakBarn Brewery, 2026-12-31: "if the name seems not
// plain like those Flow Meters take part of the name or the category and make them sm6004_N or Flow Meter_N") a plain Label made from its
// BruControl name (MB_66_sm6004_BK_Meter_B1 -> sm6004 BK Meter), else its category and a number (Flow Meter 1); two the same get a number.
// The Display Name column itself still shows the BruControl name, greyed. A Display Name the brewer has is never changed
let plainMemo = null;
const GENERIC_ONES = new Set(['Digital Output', 'Digital Input', 'Analog Input', 'PWM Output', 'Item', 'Relay']);
const plainNames = () => {
  if (plainMemo?.r === state.r) return plainMemo.m;
  const m = new Map(), n = {}, made = [];
  for (const e of allItems()) if (e.noDisplay) {
    const p = plainLabel(e.bru), one = (PART_PAGES.find(pg => pg.kind === e.kind)?.one ?? (e.widget ? String(e.widget).replace(/ Widget$/, '') : 'Item'));
    // a general kind means nothing (OakBarn Brewery: "if what is produced is too meaningless, DO@Relay_n is worse than the BruControl name"):
    // the whole BruControl name then, its _ as spaces, so they are ~ in the Skynet Name and never split it into parts
    made.push([e, p || (GENERIC_ONES.has(one) ? String(e.bru ?? '').replace(/_+/g, ' ').trim() : `${one} ${n[one] = (n[one] ?? 0) + 1}`)]);
  }
  const count = {}; for (const [, l] of made) count[l.toLowerCase()] = (count[l.toLowerCase()] ?? 0) + 1;
  const seen = {}; for (const [e, l] of made) { const k = l.toLowerCase(); m.set(itemKey(e), count[k] > 1 ? `${l} ${seen[k] = (seen[k] ?? 0) + 1}` : l); }
  plainMemo = { r: state.r, m }; return m;
};
const shownName = e => e.noDisplay ? (plainNames().get(itemKey(e)) || e.bru) : (e.display || e.bru);
// The name column (first asked as two columns, OakBarn Brewery, 2026-11-08: "Skynet Name should read Skynet Name with DisplayName and a new Column Skynet Name
// with Label that is updated every time a Label is populated (and updated if change)"): the suggested name with the Label part made
// from the Display Name, and with the Label typed (a space becomes ~, public/naming.js parseLabel, the Panel's own rule)
// a Boolean Widget's kind letters follow the Style picked on its page (SW, PB, PL, LED, Rule 3.14)
// a pump or valve moved between Pumps and Valves with Belongs To (OakBarn Brewery, 2026-12-31: WhitePumpValve put back on Pumps still read
// DO@Valve_E): its suggested name shows the page's type at once; the next read of the file makes that Device (picksSent kinds)
const MOVED_TYPE = { pump: 'DO@Pump', valve: 'DO@Valve_E' };
const movedPre = e => { const k = kindOfItem(e), pre = e.pre ?? '';
  if (k === e.kind) return e.pre;
  // to or from the Igniters page (2026-12-31): a plain output is DO, an igniter DO@Igniter
  if (k === 'igniter' && /_DO$/.test(pre)) return pre.replace(/DO$/, 'DO@Igniter');
  if (e.kind === 'igniter' && /DO@Igniter$/.test(pre)) return MOVED_TYPE[k] ? pre.replace(/DO@\w+$/, MOVED_TYPE[k]) : pre.replace(/DO@Igniter$/, 'DO');
  return MOVED_TYPE[k] && /DO@(Pump|CPMP|Valve_E|M_L_Vlv)$/.test(pre) ? pre.replace(/DO@\w+$/, MOVED_TYPE[k]) : e.pre; };
const preOf = e => { const st = 'style' in e && pickOf(e)?.style, s = st && BOOL_STYLES.find(x => x[0] === st); return s ? 'wgt_' + widgetTypeId({ type: s[2], boolStyle: st }) : movedPre(e); };
// a Graph's Tab in Skynet (OakBarn Brewery, 2026-12-23: "Yes, in Skynet"): the first setup puts every imported Graph on the one Graphs
// Tab, so its suggested name ends in that Tab's ID, GR (Rule 3.14), whatever Workspace it was on in BruControl. With the BruControl look
// (☰ Menu > Import my Workspaces and Scripts) the Tabs are named as in BruControl.
const GRAPHS_TAB_ID = 'GR';
// An item on a Port (OakBarn Brewery, 2026-12-23, his Interface/Ports page): its suggested name ends in the ID of its Skynet Tab, the same
// Tab the Skynet Tab column shows, so the name and the column agree (the Setup Interview's build names it with that Tab's ID: Rule 3.1)
const SKY_TAB_IDS = { 'Brew House': 'BH', Fermentor: 'FE', Hold: 'HO' };
const tabIdOf = e => e.type === 'graph' ? GRAPHS_TAB_ID : e.device && e.tabId ? SKY_TAB_IDS[skyTabOf(e)] ?? ownTab(skyTabOf(e))?.id ?? e.tabId : e.tabId;
// The Skynet Tab an item on a Port lands on with the Skynet look (OakBarn Brewery, 2026-12-23: "add the BruControl Workspace and the
// Skynet Tab"), as the Setup Interview's build puts it (public/importports.js leftoverTabOf): the Cold Side on the Fermentor Tab; pumps,
// valves, flow meters, floats, burners, heaters and every Hot Side probe (the ambient and control box ones too, 2026-12-28) on the Brew
// House Tab; anything else on the Hold Tab, where the brewer moves it to its Tab
// the Skynet type cells are one line (Rule 2.89: OakBarn Brewery, 2026-12-31, "Temperature Probe" wrapped on Interface/Ports)
const SKY_TAB_TIP = 'The Skynet Tab it goes on when the Setup Interview builds it: Cold Side items on the Fermentor Tab, the Hot Side on the Brew House Tab. An item with nowhere else to go goes on the Hold Tab, to be moved to its Tab.';
const HOT_TAB_WORDS = /\b(pump|valve|float|level|flow|sparge|lauter|wort|mash|herms|rims|hlt|kettle|boil|bk|mt|mlt|manifold)\b/i;
// The Skynet Tab is a drop-down list (OakBarn Brewery, 2026-12-28: "Abenaki would have to move it to the Fermentation Tab. So make the
// Skynet Tab a DDLB"): a pick is kept (itemPicks skyTab) and goes in the file, so the Panel builds it on that Tab; with none, the guess below
const SKY_TAB_KEYS = { 'Brew House': 'hot', Fermentor: 'ferm', Hold: 'hold' };
// + Add Tab (OakBarn Brewery, 2026-12-31: "What if a user wanted to create a new tab (his Own Name) and put some things there?"): the last
// choice of every Skynet Tab list, in the Panel's own words (its Properties' Tab list, Rule 18.14). It asks the Tab's Name and ID (Skynet
// suggests the ID, Rule 3.2), adds the Tab to every list and puts that row on it; the Skynet Names end in its ID, and the Panel's build
// makes the Tab. Kept with the answers (state.newTabs: [{ name, id }])
const ADD_TAB = '+ Add Tab';
const ownTab = name => (state.newTabs ?? []).find(t => t.name === name) ?? null;
const skyTabSelect = e => { const v = skyTabOf(e); return `<select class="skyTabSel" data-item="${esc(itemKey(e))}" aria-label="Skynet Tab of ${esc(e.bru ?? '')}" title="${esc(SKY_TAB_TIP)}">${[...Object.keys(SKY_TAB_KEYS), ...(state.newTabs ?? []).map(t => t.name)].map(t => `<option value="${esc(t)}"${t === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}<option value="${ADD_TAB}">${ADD_TAB}</option></select>`; };
const skyTabOf = e => {
  const pk = pickOf(e)?.skyTab; if (pk && (SKY_TAB_KEYS[pk] || ownTab(pk))) return pk;
  if (sideOf(e) === 'cold') return 'Fermentor';
  // a Volume Meter is a vessel's level on the Hot Side too (OakBarn Brewery, 2026-12-31: his Big Mac Volume Sensor was headed for the Hold Tab)
  // an Igniter goes with its Gas Burner (2026-12-31: Little Mac Ignitor was _HO while its burner was _BH)
  if (['pump', 'valve', 'flow', 'float', 'burner', 'igniter', 'heater', 'volume'].includes(kindOfItem(e)) || ['flowMeter', 'flow'].includes(e.type)) return 'Brew House';
  if (e.type === 'temperature' || kindOfItem(e) === 'probe') return 'Brew House';      // the ambient and control box probes too, in a Gauge Area place (2026-12-28)
  const w = `${e.bru ?? ''} ${labelOf(e)} ${e.display ?? ''}`.replace(/[_~.@-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  return HOT_TAB_WORDS.test(w) ? 'Brew House' : 'Hold';
};
const nameBase = (e, label) => e.pre && e.tabId && state.names !== 'bru' ? `${preOf(e)}_${parseLabel(label) || '…'}_${tabIdOf(e)}` : e.name;
// Two items whose suggested names come out the same (OakBarn Brewery, 2026-12-18: "and row 27 and 38 are the same widget?", Abenaki's two
// Boil Timers): the later one gets _2 (then _3 ...) before its Tab ID, the same way the import names it (uniqueName), so the column shows
// the name each one really gets. Every imported item, in the import's order (port items, then Widgets)
function nameWith(e, label) {
  const base = nameBase(e, label); if (!(e.pre && e.tabId && state.names !== 'bru')) return base;
  const taken = new Set(), key = itemKey(e);
  for (const x of allItems()) {
    if (skipOf(x) && itemKey(x) !== key) continue;
    const xl = itemKey(x) === key ? label : (labelOf(x)?.trim() ? labelOf(x) : shownName(x));
    const n = uniqueName(nameBase(x, xl), k => taken.has(k.toLowerCase()), tabIdOf(x));
    if (itemKey(x) === key) return n;
    taken.add(n.toLowerCase());
  }
  return base;
}
const pickOf = e => state.itemPicks?.[itemKey(e)];
// The Label starts as the Display Name, or the BruControl name when there is none (OakBarn Brewery markup, 2026-12-17: "Get rid of the
// Copy the Display Name to Label and just copy them, and if no Display Name the Name"); a Label the brewer typed or cleared wins
const labelOf = e => pickOf(e)?.label ?? shownName(e);
const showOf = e => pickOf(e)?.show ?? e.show !== false;
// One Skynet Name column (OakBarn Brewery, 2026-11-08: "Update the SkyNet Name After the label is filled so always use just the label
// name. Update the skynet name if the label is updated"): once a Label is typed the name is made with the Label only, and changes as the
// Label changes; until then it is made with the Display Name, greyed
const nmLabel = (e, label) => label?.trim() ? esc(nameWith(e, label)) : `<span class="muted" title="Made with the Display Name until you type a Label">${esc(nameWith(e, shownName(e)))}</span>`;
// The cells every item line has (OakBarn Brewery, 2026-11-08: "Pumps (and all items) get the Display Name / tick / Label (and Show)
// treatment"): Display Name, the Label box (starts as the Display Name, 2026-12-17; the tick box that copied it is gone), and Show.
// The Import tick is its own column, right of the Skynet Name (importCell; OakBarn Brewery, 2026-12-15).
// an item the import found likely not used (no Script names it, an on-board LED or turned off in BruControl) starts left out until the
// brewer ticks it in (OakBarn Brewery, 2026-12-21)
const skipOf = e => (typeof pickOf(e)?.skip === 'boolean' ? pickOf(e).skip : !!e.unused) || sameOut(e);
const UNUSED_WORDS = { led: 'Not used: no Script uses it, and it is the board\'s own LED (likely not wired)',
  eoff: 'Not imported now: an Emergency Off button, kept in the file for the later import of your Workspaces and Scripts' };
// a row left out says so plainly (OakBarn Brewery, 2026-12-31, his Other items page with every Import unticked: "are these not going to be
// imported"): the reason, or where it was left out (the Assign page's Do Not Import tick)
const SKIP_WORDS = { assign: 'Not imported: Do Not Import was ticked on the Assign page. Tick Import to bring it in.',
  page: 'Not imported: Import is unticked. Tick Import to bring it in.' };
const skipWords = (e, skips = true) => e.unused && UNUSED_WORDS[e.unused] ? UNUSED_WORDS[e.unused] : skips && !sameOut(e) && pickOf(e)?.skip === true ? SKIP_WORDS[pickOf(e).from === 'assign' ? 'assign' : 'page'] : '';
const unusedNote = (e, skips = true) => { const w = skipWords(e, skips); return w ? `<span class="unusedNote" data-note="${esc(itemKey(e))}">${esc(w)}</span>` : ''; };
// the note why an item starts left out, in a column of its own after the Import / Do Not Import tick, on one line, so the tick column stays
// narrow (OakBarn Brewery, 2026-12-23, his Other items picture: "Move that to a separate column"; "And the tick box like the others, not too
// wide"). Only a page with such a note has the column.
const noteCol = (list, skips = true) => list.some(e => unusedNote(e, skips));
const NOTE_HEAD = '<th title="Why an item starts left out of the import">Note</th>';
// the Assign and Review pages have the Do Not Import tick itself, so only the reason (the board's LED) is noted there
const noteCells = (list, e, skips = true) => noteCol(list, skips) ? [unusedNote(e, skips)] : [];
function pickCells(e, out = false) {
  const k = esc(itemKey(e)), pick = pickOf(e);
  return [`<span class="dispName${e.noDisplay ? ' noDisplay' : ''}"${e.noDisplay ? ' title="No Display Name in BruControl: the BruControl name is shown greyed instead"' : ''}>${esc(e.noDisplay ? e.bru : shownName(e))}</span>`,
    `<input type="text" class="itemLabel" data-item="${k}"${out ? ' data-out="1"' : ''} maxlength="40" value="${esc(labelOf(e))}" title="${out ? 'This item is on a Tab you left out, so it is not imported' : 'Your Label for this item: the words you use for it. It starts as the Display Name; change it here. The Voice Command is made from it, and the Skynet Name follows it'}" aria-label="Label of ${esc(e.bru)}">${sameOut(e) ? `<div class="dupNote" title="BruControl let two items have the same name; Skynet names must be different">A BruControl glitch: the same name as another item. Only one can be imported, and you picked the other. <button type="button" class="linkBtn sameAgain">Change</button></div>` : ''}`,
    `<input type="checkbox" class="itemShow" data-item="${k}"${showOf(e) ? ' checked' : ''} title="Ticked: the Label is shown with it on the Tab (it starts as BruControl showed the name)" aria-label="Show the Label of ${esc(e.bru)}">`];
}
// the words under the Label, Show and Skynet Name column names (OakBarn Brewery markup, 2026-12-15), the same on every page
const colNote = (t, arrow = false) => `<div class="colNote">${t}${arrow ? '<span class="colArrow" aria-hidden="true">⬇</span>' : ''}</div>`;
// What a Label is, on every Importer page with Labels (OakBarn Brewery markup, 2026-12-17: "Put this in all Label slots in the Importer
// dialog"), word for word with typos corrected: under the Label column name, its box made bigger to fit (2026-12-17: "No, increase the
// box size"). The page notes say it in one sentence in their first paragraph (2026-12-17: "gives more vertical space")
// The example (OakBarn Brewery, 2026-12-23: "Change the text to the pumps, use both in the example"): the two pumps replace the HLT gas
// valve called HLT Burner (a gas valve is now named <vessel> Gas Valve; <vessel> Burner is its Burner's Voice Command)
const LABELS_TEXT = `Skynet Labels are mandatory and become part of the suggested Skynet name. They are also used as
      the default for creating a Voice Command, so they should be meaningful and what you would call this. For example, Pump 1 could be
      called Wort Pump, and Pump 2 could be called Brewery Pump. An HLT Heating Element could be named HLT Element, and that could be used to turn on the heating element. The Label is up to you, but should be plain and
      what YOU call it.`;
// on the page itself, between the page's top box and its table, where it can always be read (OakBarn Brewery, 2026-12-23, his Hydrometers
// page picture: the Label words moved out of the Label column name to a line of their own above the table)
// and what Show does, with a small empty tick box (OakBarn Brewery markup, 2026-12-26, Pumps page): every page with the Label paragraph has a Show column
// the Floats page's third line, under Label and Show (OakBarn Brewery, 2026-12-29, his Your Floats picture: "find a place to add Fly
// Sparge floats are normally Closed"); "usually", since a brewer may have wired a Normally Open one, and the Contact box still lets them pick
// An Emergency Off type of button found on the DIN page (OakBarn Brewery, 2026-12-31, his MB_43 Emergency Off: "explain the built in Skynet
// one so the one will go to the import BruControl look and feel later"): it comes in as a plain input on the Hold Tab, and pressing it does
// NOT run Skynet's Emergency Off (Rule 6.41: only the button on the screen does). Said plainly, right above the DIN table
export const EOFF_WORDS = /emergency|e[ _-]?stop|estop/i;
const eoffNote = list => { const l = list.filter(e => EOFF_WORDS.test(`${e.bru ?? ''} ${e.display ?? ''}`)); if (!l.length) return '';
  return `<p class="labelNote eoffNote"><b>Emergency Off:</b> ${l.map(e => `<b>${esc(shownName(e))}</b>`).join(', ')} looks like an Emergency Off button. It starts on <b>Do Not Import</b>: it is kept in the file, like your Scripts, for the later import of your Workspaces and Scripts (tick Import and it comes in as a plain input that only shows it was pressed). <b>Either way, pressing it does not run Skynet's Emergency Off.</b> Skynet's own Emergency Off is the red button at the top right of every page: one click stops every Process, then the heaters and pumps, and closes the valves. Your wired power cutoff stays your real safety.</p>`; };
const FLOAT_NC_NOTE = '<p class="labelNote"><b>Hint:</b> Fly Sparge floats are usually <b>Normally Closed</b>, but <b>Normally Open</b> can work with a Delay. Both are built into Skynet Panel.</p>';
const LABEL_NOTE = `<p class="labelNote"><b>Label:</b> ${LABELS_TEXT}</p><p class="labelNote showNote"><b>Show</b> <span class="showBox"></span>: If ticked, displays the Label on the Tab.</p>`;
// "BruControl Display Name" (OakBarn Brewery, 2026-12-23, his Graphs (Charts) page picture): the name came from BruControl
const pickHeadsOf = (what = '') => `<th>BruControl Display Name</th><th class="labelHead">Label</th><th class="tickHead" title="Display the ${what}Label on the Tab (screen). Ticked: the Label is shown on the Tab, as BruControl showed the name">Show</th>`;
const pickHeads = pickHeadsOf();
const nameCell = e => `<code class="nmLabel" data-item="${esc(itemKey(e))}">${nmLabel(e, labelOf(e))}</code>`;
const nameHeads = `<th class="nameHead" title="The suggested Skynet name, made with your Label (it changes as you type). Until a Label is typed it is made with the Display Name, greyed.">Skynet Name${colNote('Skynet suggested name (read only now)')}</th><th class="tickHead" title="Click to Import. Ticked: this item is imported. Unticked: it is totally left out, also of the file.">Import</th>`;
// the Import tick (OakBarn Brewery, 2026-12-15: "If it is unticked on the Import, then it is totally left out of the .json"), ticked to start
const importCell = (e, out = false) => { const same = sameOut(e); return `<input type="checkbox" class="itemImport" data-item="${esc(itemKey(e))}"${skipOf(e) || out || same ? '' : ' checked'}${out || same ? ' disabled' : ''} title="${same ? 'Not imported: another item has the same BruControl name, and only one can be imported (Change under its Label)' : 'Ticked: this item is imported. Untick it to leave it out.'}" aria-label="Import ${esc(e.bru)}">`; };
// TWO ITEMS WITH THE SAME NAME (OakBarn Brewery, 2026-12-18: "That is a glitch in BruControl and needs to be flagged as such in the Skynet
// import. If two items have the exact same name, we can only import one. If they are layered on top of one another, then the top one get
// imported and the other gets flagged and a Dialog need to appear to let the user sort it out. So we enforce the rule in Skynet before the
// import"; "Names Must be unique and Voice Commands must be unique. We need no last minute warnings"; "Both the correct one and the bad one
// so that the user can swap them if he wants. But if he clicks the import on one, it unclicks on the others"): one dialog, right after
// the file is read and before any page, one table per name with an Import tick on every one of them; ticking one unticks the others. The
// top one is ticked when they are stacked, else none; OK goes on only when every name has one ticked. The others are left out (their
// Import tick off and locked on the pages), flagged under their Label with Change (this dialog again)
const sameGroups = () => state.r?.sameName ?? [];
// BruControl's Element Type in plain words: TimerElement -> Timer, DeviceElement on a DigitalOutputPort -> Device (Digital Output)
const camelWords = s => String(s ?? '').replace(/(Element|Port)$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim();
const bruTypeWords = i => `${camelWords(i.bruType) || 'Element'}${i.portKind ? ` (${camelWords(i.portKind)})` : ''}`;
// PR 965 test run, item 4 (OakBarn Brewery markup, 2026-12-22): the Covered by column is gone (it read as the one to click, and nothing
// uses it: the tick follows the Layer), and the Script list under each table moved into a Where Used in BruControl pop-up with Close,
// opened from an icon beside the name, as far left on the screen as it goes so the ticks and Labels stay in view. The note of which
// Script lines make a covering item visible is kept in that pop-up.
const coverNote = g => g.items.flatMap(i => (i.coveredBy ?? []).filter(c => c.hidden && c.shownBy?.length)
  .map(c => `<li>${esc(c.name || '(no name)')} sits over one of them, Hidden; made visible by ${c.shownBy.map(u => `${esc(u.script)} line ${u.line}`).join(', ')}</li>`));
const scriptList = g => `<p><b>BruControl Scripts that use "${esc(g.name)}"</b> (Read Only; a Script can't tell these items apart):
  ${g.scripts?.length ? `</p><ul>${g.scripts.map(u => `<li><b>${esc(u.script)}</b> line ${u.line}: ${esc(u.does)} <code>${esc(u.text)}</code></li>`).join('')}</ul>` : ' none. No Script uses this name.</p>'}
  ${coverNote(g).length ? `<p><b>Covering items a Script makes visible</b></p><ul>${[...new Set(coverNote(g))].join('')}</ul>` : ''}`;
function whereUsed(g) {
  const d = $('#whereDlg'); $('#whereTitle').textContent = `Where "${g.name}" is used in BruControl`;
  $('#whereText').innerHTML = scriptList(g);
  $('#whereClose').onclick = () => d.close();
  d.showModal(); $('#whereClose').focus();
}
const sameLabelOf = i => { const e = allItems().find(x => itemKey(x) === i.bruId); return e ? labelOf(e) : i.label; };
// what it becomes in Skynet: the Skynet kind, then its Skynet name as the Import pages show it
function skynetConv(i) {
  const e = allItems().find(x => itemKey(x) === i.bruId);
  const what = e?.widget || (e ? `${camelWords(e.type).replace(/^./, c => c.toUpperCase())} Device` : '');
  return `${esc(what)}${e ? `<br><code class="nmLabel">${nmLabel(e, labelOf(e))}</code>` : i.skynetName ? `<br><code>${esc(i.skynetName)}</code>` : ''}`;
}
// One Becomes cell for the pair (OakBarn Brewery markup, 2026-12-28: "Only one will be selected so the name can be a normal Skynet one"):
// only the ticked one is imported, so it gets the plain Skynet name, made with its own Label and with the other one left out (no _2), the
// name it really gets on the later pages and in the file. With none ticked yet, the top one's.
function sameConv(g, pick) {
  const id = pick[g.name] || g.items[0]?.bruId, i = g.items.find(x => x.bruId === id) ?? g.items[0]; if (!i) return '';
  const was = state.samePick; state.samePick = { ...(was ?? {}), [g.name]: i.bruId };
  try { return skynetConv(i); } finally { state.samePick = was; }
}
const sameOut = e => sameGroups().some(g => g.items.some(i => i.bruId === itemKey(e)) && state.samePick?.[g.name] && state.samePick[g.name] !== itemKey(e));
function sameNames(force = false) {
  const groups = sameGroups(); state.samePick ??= {};
  if (!groups.length || (!force && groups.every(g => g.items.some(i => i.bruId === state.samePick[g.name])))) return Promise.resolve();
  return new Promise(done => {
    const d = $('#sameDlg'), pick = { ...state.samePick };
    for (const g of groups) if (!g.items.some(i => i.bruId === pick[g.name])) pick[g.name] = g.keep || '';
    const kind = i => i.where === 'Widget' ? 'Widget' : esc(i.where);
    $('#sameText').innerHTML = `<p>BruControl let ${groups.length === 1 ? 'two items' : 'some items'} have exactly the same name. That is a
      glitch in BruControl. Skynet has no idea how it happened in BruControl, but it did. A Script names an item only by its name, so it
      can't tell them apart. In Skynet every name must be different,
      so <b>only one of each can be imported</b>. Tick <b>Import</b> on the one you want; ticking one unticks the other.</p>
      <p>When they sit on top of each other on the Tab, the <b>top one</b> is ticked for you. You can swap them.</p>
      ${groups.map((g, n) => { const snd = g.items.some(i => i.fileIndex); return `<p class="sameName"><button type="button" class="whereBtn" data-g="${n}" title="Where Used in BruControl: the BruControl Scripts that use this name">📜 Where Used in BruControl</button> <b>${esc(g.name)}</b>${g.stacked ? ' (on top of each other)' : ' (not on top of each other: tick one)'}</p>
      <table class="itemTable"><tr class="sameGroupHead"><th colspan="${snd ? 8 : 7}" class="sameBru">BruControl (Read Only)</th><th colspan="3" class="sameSky">Skynet Conversion</th></tr>
      <tr><th>BruControl name</th><th>Workspace</th><th>Element Type</th><th title="${esc(IFACE_PORT_TIP)}">Interface and Port</th><th>Spot on the Tab</th><th>Layer</th><th title="Hidden: BruControl did not show it on the Workspace (a Script may show it)">Visibility</th>${snd ? '<th title="The sound file its File Index picks">Sound (File Index)</th>' : ''}
        <th class="sameSky">Import</th><th class="sameSky">Label</th><th class="sameSky" title="What it becomes in Skynet, and its Skynet name: only the ticked one is imported, so it gets a normal Skynet name made with its Label">Becomes</th></tr>
      ${g.items.map((i, j) => `<tr><td>${esc(i.bruName || g.name)}</td><td>${esc(i.tab)}</td><td>${esc(bruTypeWords(i))}</td><td class="nowrap">${kind(i)}</td><td class="nowrap">X ${i.x}, Y ${i.y}</td><td class="c">${j === 0 && g.stacked ? 'Top' : i.layer}</td><td>${i.hidden ? 'Hidden' : 'Shown'}</td>${snd ? `<td>${i.fileIndex ? `${esc(i.soundFile || 'No file')} (${i.fileIndex})` : ''}</td>` : ''}
        <td class="c sameSky"><input type="checkbox" class="sameTick" data-g="${n}" value="${esc(i.bruId)}"${pick[g.name] === i.bruId ? ' checked' : ''} aria-label="Import this ${esc(g.name)}" title="Ticked: this one is imported. Ticking it unticks the other."></td>
        <td class="sameSky"><input type="text" class="sameLabel" data-item="${esc(i.bruId)}" maxlength="40" value="${esc(sameLabelOf(i))}" aria-label="Skynet Label of this ${esc(g.name)}" title="Its Skynet Label. The Skynet name follows it."></td>
        ${j === 0 ? `<td class="sameSky sameBecomes" data-g="${n}" rowspan="${g.items.length}">${sameConv(g, pick)}</td>` : ''}</tr>`).join('')}</table>`; }).join('')}
      <p class="sameLeft small" id="sameLeft"></p>`;
    const check = () => {
      const left = groups.filter(g => !g.items.some(i => i.bruId === pick[g.name])).length;
      for (const b of d.querySelectorAll('.sameOkBtn')) b.disabled = left > 0;
      $('#sameLeft').textContent = left ? `${left} name${left === 1 ? '' : 's'} still need${left === 1 ? 's' : ''} one ticked. OK goes on when each has one.` : '';
    };
    // the Skynet side may be changed here: a Label typed is the item's Label on its page too, and its Skynet name follows
    d.oninput = ev => {
      const b = ev.target; if (!b.classList?.contains('sameLabel')) return;
      const p = (state.itemPicks ??= {})[b.dataset.item] ??= {}; p.label = b.value;
      for (const c of d.querySelectorAll('.sameBecomes')) c.innerHTML = sameConv(groups[Number(c.dataset.g)], pick);
      saveProgress();
    };
    d.onchange = ev => {
      const c = ev.target; if (!c.classList?.contains('sameTick')) return;
      const g = groups[Number(c.dataset.g)]; if (!g) return;
      if (c.checked) { pick[g.name] = c.value; for (const o of d.querySelectorAll(`.sameTick[data-g="${c.dataset.g}"]`)) if (o !== c) o.checked = false; }
      else if (pick[g.name] === c.value) pick[g.name] = '';
      const cell = d.querySelector(`.sameBecomes[data-g="${c.dataset.g}"]`); if (cell) cell.innerHTML = sameConv(g, pick);
      check();
    };
    d.oncancel = ev => ev.preventDefault();      // no way round it: Esc does nothing
    for (const b of d.querySelectorAll('.whereBtn')) b.onclick = () => whereUsed(groups[Number(b.dataset.g)]);
    for (const b of d.querySelectorAll('.sameOkBtn')) b.onclick = () => {
      state.samePick = pick; state.sameFile = state.sel; state.itemPicks ??= {};
      for (const g of groups) for (const i of g.items) { const p = state.itemPicks[i.bruId] ??= { label: i.label }; p.skip = i.bruId !== pick[g.name]; }
      saveProgress(); d.close(); done('ok');
    };
    for (const b of d.querySelectorAll('.sameBackBtn')) b.onclick = () => { d.close(); done('back'); };      // nothing ticked here is kept
    // the page's own Back, Restore Page to Import and Restart Fresh can't be used under the pop-up, so they are not shown while it is up
    // (OakBarn Brewery, 2026-12-29, his Boards and Tabs picture: "Do not work so delete"); the pop-up's own ◀ Back and OK stay
    document.body.classList.add('sameOpen'); d.addEventListener('close', () => document.body.classList.remove('sameOpen'), { once: true });
    check(); d.showModal(); (d.querySelector('.sameTick') ?? $('#sameOk')).focus();
  });
}
document.addEventListener('click', async ev => {
  if (!ev.target.closest?.('.sameAgain')) return;
  if (await sameNames(true) === 'back') return;      // Back: nothing changed, the page stays as it is
  goStep(stepAt());      // the page again, with the new pick
});
// every item and Widget by its key, for the live name column
const allItems = () => [...(state.r?.portItems ?? []), ...(state.r?.appItems ?? [])];
// the tick box, the Label box and the Show box, the same on every page
// + Add Tab: asks the Name and ID (the ID follows the Name until it is typed in), checks both, adds the Tab and puts this row on it
const FIXED_TAB_IDS = ['BH', 'FE', 'HO', 'GR', 'BT'];
async function addOwnTab(sel, k) {
  const back = () => { const e = allItems().find(x => itemKey(x) === k); sel.value = e ? skyTabOf(e) : 'Hold'; };
  const names = () => [...Object.keys(SKY_TAB_KEYS), 'Graphs', ...(state.newTabs ?? []).map(t => t.name)], ids = () => [...FIXED_TAB_IDS, ...(state.newTabs ?? []).map(t => t.id)];
  let name = '', id = '', why = '';
  for (;;) {
    const p = ask('Add a Tab', `${why ? `<p class="err">${esc(why)}</p>` : ''}<p>A Skynet Tab with your own Name. This item goes on it, and it is added to every Skynet Tab list here. The Panel makes the Tab when it builds your brewery.</p>
      <p><label>Tab Name <input type="text" id="ntName" maxlength="30" value="${esc(name)}"></label></p>
      <p><label>Tab ID <input type="text" id="ntId" maxlength="4" style="width: 5em" value="${esc(id)}"></label></p><p class="small muted">The ID: ${esc(ID_RULE)}. It ends each Skynet Name on this Tab.</p>`, 'Add Tab', 'Cancel');
    const n = $('#ntName'), d = $('#ntId'); let typed = !!id;
    n.oninput = () => { if (!typed) d.value = n.value.trim() ? defaultTabId(n.value, ids()) : ''; };
    d.oninput = () => { typed = true; d.value = d.value.toUpperCase(); };
    n.focus();
    if (!await p) return back();
    name = n.value.trim().replace(/\s+/g, ' '); id = d.value.trim().toUpperCase();
    why = !name ? 'Type a Name for the Tab.' : !/^[\w .'&()-]+$/.test(name) ? 'Use letters, numbers, spaces and . \' & ( ) - in the Name.'
      : names().some(x => x.toLowerCase() === name.toLowerCase()) ? `There is already a Tab named ${name}.` : !ID_RE.test(id) ? `The ID must be ${ID_RULE}.`
      : ids().includes(id) ? `The ID ${id} is already used.` : '';
    if (!why) break;
  }
  (state.newTabs ??= []).push({ name, id });
  ((state.itemPicks ??= {})[k] ??= { label: (() => { const e = allItems().find(x => itemKey(x) === k); return e ? shownName(e) : ''; })() }).skyTab = name;
  saveProgress(); goStep(stepAt());
}
function pickInput(ev) {
  const t = ev.target, k = t.dataset?.item;
  if (!k || !t.matches?.('.itemImport, .itemLabel, .itemShow, .itemStyle, .itemLink, .sideSel, .skyTabSel')) return false;
  state.itemPicks ??= {};
  const e = allItems().find(x => itemKey(x) === k);
  const p = state.itemPicks[k] ??= { label: e ? shownName(e) : '' };
  if (t.classList.contains('itemImport')) {      // the Import tick: unticked, the item is left out (2026-12-15)
    p.skip = !t.checked; delete p.from;
    const lab = t.closest('tr')?.querySelector('.itemLabel');
    if (p.skip) lab?.classList.remove('blankLabel');
    // ticked back in with a blank Label (one left out on the Assign page before 2026-12-31): it starts again as the Display Name
    else if (e && !String(p.label ?? '').trim()) { p.label = shownName(e); if (lab) lab.value = p.label; }
    const note = t.closest('tr')?.querySelector('.unusedNote[data-note]'); if (note && e) note.textContent = skipWords(e);
  }
  if (t.classList.contains('itemLabel')) { p.label = t.value; if (t.value.trim()) t.classList.remove('blankLabel'); }
  if (t.classList.contains('itemShow')) p.show = t.checked;
  if (t.classList.contains('sideSel')) { p.side = t.value === 'cold' ? 'cold' : 'hot'; delete p.skyTab; }      // the same Side as on the Review page (2026-12-21); a new Side guesses its Tab again
  if (t.classList.contains('skyTabSel') && t.value === ADD_TAB) { if (ev.type === 'change') addOwnTab(t, k); return true; }
  if (t.classList.contains('skyTabSel') && (SKY_TAB_KEYS[t.value] || ownTab(t.value))) p.skyTab = t.value;      // the Skynet Tab picked (2026-12-28)
  if (t.classList.contains('itemStyle')) p.style = t.value;      // the name column follows its kind letters
  if (t.classList.contains('itemLink')) p.link = t.value;
  // every name column again: a Label typed here can change another item's _2 (two items with the same suggested name)
  if (e) for (const n of document.querySelectorAll('.nmLabel[data-item]')) { const x = allItems().find(y => itemKey(y) === n.dataset.item); if (x) n.innerHTML = nmLabel(x, labelOf(x)); }
  if (e) for (const n of document.querySelectorAll(`.skyTabSel[data-item="${CSS.escape(k)}"]`)) n.value = skyTabOf(e);      // its Side or Label moves it
  saveProgress();
  return true;
}
// the Labels and Show boxes as the convert gets them (by BruControl element ID), and the items left out (Import unticked)
const picksSent = () => {
  const labels = {}, shows = {}, styles = {}, links = {}, skips = [], future = [];
  for (const e of allItems()) { const l = String(labelOf(e) ?? '').trim(); if (l) labels[itemKey(e)] = l; }      // the Display Name when untouched
  for (const [k, p] of Object.entries(state.itemPicks ?? {})) {
    if (typeof p.label === 'string') { if (p.label.trim()) labels[k] = p.label.trim(); else delete labels[k]; } if (typeof p.show === 'boolean') shows[k] = p.show;
    if (p.style) styles[k] = p.style; if (p.link) links[k] = p.link; if (p.skip === true) skips.push(k);
    if (p.future === true) future.push(k);
  }
  // likely not used, with no pick yet: left out to start (2026-12-21)
  for (const e of state.r?.portItems ?? []) if (e.unused && e.bruId && typeof pickOf(e)?.skip !== 'boolean' && !skips.includes(e.bruId)) skips.push(e.bruId);
  // the one not picked of two items with the same BruControl name is always left out, whatever else was cleared
  for (const g of sameGroups()) for (const i of g.items) if (state.samePick?.[g.name] && state.samePick[g.name] !== i.bruId && !skips.includes(i.bruId)) skips.push(i.bruId);
  // Comes in as on the Gas Burners page (2026-12-19): a Gas Valve to start; a Heating Element (Gas burner) is sent, so the names are made again
  const burnerAs = {};
  for (const [k, d] of Object.entries(state.parts?.burner?.items ?? {})) if (BURNER_AS_KEYS.includes(d?.as)) burnerAs[k] = d.as;      // the Gas Burner's Method or Integrated (Rule 6.49)
  // Comes in as on the Glycol Chillers page (Rule 6.48): how each one is controlled; the names are made again
  const chillerAs = {};
  const chillerProbe = {};
  for (const [k, d] of Object.entries(state.parts?.gchiller?.items ?? {})) { if (CHILLER_AS_KEYS.includes(d?.as)) chillerAs[k] = d.as; if (d?.probe) chillerProbe[k] = String(d.probe); }      // every choice (new item 8)
  // Hot Side or Cold Side of every Device on a Port (Review page, 2026-12-21): the pick, else the first guess, so each has one
  const sides = {};
  for (const e of state.r?.portItems ?? []) if (e.bruId) sides[e.bruId] = sideOf(e);
  const skyTabs = {};      // a Skynet Tab picked on Interface/Ports (2026-12-28): hot / ferm / hold
  // a Tab of the brewer's own (+ Add Tab, 2026-12-31): 'tab:' and its ID, with newTabs giving its Name
  for (const e of state.r?.portItems ?? []) { const t = pickOf(e)?.skyTab; if (e.bruId && SKY_TAB_KEYS[t]) skyTabs[e.bruId] = SKY_TAB_KEYS[t]; else if (e.bruId && ownTab(t)) skyTabs[e.bruId] = 'tab:' + ownTab(t).id; }
  const newTabs = (state.newTabs ?? []).filter(t => Object.values(skyTabs).includes('tab:' + t.id));
  // the plain Panel type an item was put on with Belongs To (2026-12-21): it comes in as that plain Device
  const generic = {};
  for (const e of state.r?.portItems ?? []) { const k = kindOfItem(e); if (e.bruId && GENERIC_PORTS[k] && genericFits(k, e.portKind)) generic[e.bruId] = k; }
  // Pumps or Valves (OakBarn Brewery, 2026-12-31: a valve left as a pump, put right on a later page): the page each one is on now, so a
  // Belongs To move changes the Device that is made, not only the row. Every pump and valve is sent, so the list stays the same once made.
  const kinds = {};
  // and the Igniters page (2026-12-31): an igniter, or one moved off that page (any other page then: a plain output again)
  for (const e of state.r?.portItems ?? []) { const k = kindOfItem(e); if (e.bruId && (k === 'pump' || k === 'valve' || k === 'igniter' || (e.kind === 'igniter' && k))) kinds[e.bruId] = k; }
  // Fans, Contactors and Alarm Lights (Rule 6.63): the page each one is on, with a Contactor's heater and what comes on with an Alarm Light
  const ownTypes = {};
  for (const e of state.r?.portItems ?? []) {
    const k = kindOfItem(e); if (!e.bruId || !['fan', 'contactor', 'alight'].includes(k)) continue;
    const d = state.parts?.[k]?.items?.[itemKey(e)] ?? { ...(e.guess ?? {}), ...(k === 'contactor' ? { feeds: likeHeater(e) } : {}) };
    ownTypes[e.bruId] = { kind: k, ...(k === 'contactor' ? { which: d.which === 'relay' ? 'relay' : 'contactor', ...(d.feeds ? { feeds: String(d.feeds) } : {}) } : {}), ...(k === 'alight' ? { sound: ALARM_SOUND_KEYS.includes(d.sound) ? d.sound : 'none' } : {}) };
  }
  return { labels, shows, styles, links, skips, kinds, ownTypes, future, burnerAs, chillerAs, chillerProbe, sides, skyTabs, newTabs, generic };
};
// A Boolean Widget's Style and Linked Device (Rule 1.20, OakBarn Brewery 2026-11-09: "Think of it like a clone in the action but a
// Switch, slider or Led in appearance"): the same choices as its Properties in the Panel (public/semi.js)
const BOOL_HEADS = '<th title="Which Boolean Widget it becomes: how it looks and how a tap works. It can\'t be changed after the import.">Becomes</th><th title="It acts like a Clone of this Device: the two turn ON and OFF together. None: it only shows its own ON / OFF.">Linked Device</th>';
function boolCells(e) {
  const k = esc(itemKey(e)), pick = pickOf(e), st = pick?.style || e.style || 'switch', ln = pick?.link ?? e.link ?? '';
  const devs = (state.r?.linkable ?? []).map(d => [d.key, `${d.label || d.bru} (${d.tab})`]).sort((a, b) => a[1].localeCompare(b[1]));
  return [`<select class="itemStyle" data-item="${k}" aria-label="What ${esc(e.bru)} becomes">${BOOL_STYLES.map(([key, word, , tip]) => `<option value="${esc(key)}" title="${esc(tip)}"${key === st ? ' selected' : ''}>${esc(word)}</option>`).join('')}</select>`,
    `<select class="itemLink" data-item="${k}" aria-label="Linked Device of ${esc(e.bru)}"><option value="">None</option>${devs.map(([key, word]) => `<option value="${esc(key)}"${key === ln ? ' selected' : ''}>${esc(word)}</option>`).join('')}</select>`];
}
// No box may be blank (OakBarn Brewery, 2026-11-08: "Fields cannot be blank"), and no last-minute warning (2026-12-18: "Names Must be
// unique and Voice Commands must be unique. We need no last minute warnings"; the "Some boxes are blank" pop-up at Accept is gone): the
// blank boxes are marked red as the page opens and as you type, Accept stays greyed while any is blank, and a red line says how many
// No Label may be blank on any Importer page (OakBarn Brewery markup, 2026-12-22: "Labels get Focus on every Importer Dialog and Blanks
// not allowed"; the Widget pages no longer let a Label stay blank)
// Accept stopped (OakBarn Brewery markups, 2026-12-28): a big tan box with red words right beside each Accept ("Much bigger and bolder", his
// Your Floats page) and the Do Not Enter sign on the button ("Need the do not enter on the accept", his Your vessels page), the same ⛔ the
// Setup Interview puts on Next; both go away once nothing stops it. disable: greyed too (a blank box); the Units on the Vessels page leave
// it clickable, so a click still brings up Pick the Units first. The box says what the old Hover Help said, so the button has none now.
const STOP_SIGN = '⛔ ';
function stopAccept(stop, disable = true, why = '') {
  for (const id of ['#next5', '#next5a']) {
    const btn = $(id); if (!btn) continue;
    if (disable) btn.disabled = stop; btn.title = ''; btn.dataset.blocked = stop ? why : '';
    const t = btn.textContent.replace(/^⛔\s*/, ''); btn.textContent = stop ? STOP_SIGN + t : t;
    let tag = btn.previousElementSibling?.classList.contains('fillRedFirst') ? btn.previousElementSibling : null;
    if (!tag && stop) { tag = document.createElement('span'); tag.className = 'fillRedFirst'; tag.setAttribute('role', 'status'); tag.textContent = BLOCKED_WORDS; btn.before(tag); }
    if (tag) tag.hidden = !stop;
  }
}
function markBlanks(box) {
  // an item left out (Import unticked) needs no Label
  const labels = [...box.querySelectorAll('.itemLabel:not([data-out])')].filter(b => !b.value.trim() && !b.closest('tr')?.querySelector('.itemImport:not(:checked)'));
  const fields = [...box.querySelectorAll('.pf:not(.pName):not([data-optional]), .pfUser, .pName')].filter(b => !b.disabled && !String(b.value).trim());
  for (const b of box.querySelectorAll('.itemLabel, .pf, .pfUser')) b.classList.remove('blankLabel', 'blankField');
  labels.forEach(b => b.classList.add('blankLabel')); fields.forEach(b => b.classList.add('blankField'));
  const bad = [...labels, ...fields];
  let line = box.querySelector('.blankLeft');
  if (!line && bad.length) { line = document.createElement('p'); line.className = 'blankLeft voiceRedWord'; box.append(line); }
  if (line) line.textContent = bad.length ? `${bad.length} box${bad.length === 1 ? ' is' : 'es are'} blank or still say${bad.length === 1 ? 's' : ''} Pick one… (marked in red)${labels.length ? '. Every item needs a Label: type one, or untick Import to leave it out' : ''}. Accept goes on when all are filled in. A box marked (optional) may stay blank.` : '';
  stopAccept(bad.length > 0, true, line?.textContent ?? '');
  return bad;
}
// the page's check, run as it opens and after every change on it
function watchBlanks(box) { state.blankCheck = () => markBlanks(box); state.blankCheck(); }
for (const ev of ['input', 'change']) $('#convBody').addEventListener(ev, () => setTimeout(() => state.blankCheck?.()));      // after the page's own handler (it may draw the page again)
function noBlanks(box) { const bad = markBlanks(box); if (bad.length) { bad[0].focus(); return false; } return true; }
// The Label gets the focus as every Importer page opens (OakBarn Brewery markup, 2026-12-22, his Your Pumps page with the first Label
// box outlined: "Labels get Focus on every Importer Dialog"): the first blank Label of an item being imported, else the first Label.
// The page is not scrolled to it, so its words at the top stay in view. A pop-up open over the page gives it the focus when it closes.
function focusLabel() {
  const labels = [...$('#convBody').querySelectorAll('.itemLabel:not([data-out])')].filter(b => visible(b) && !b.closest('tr')?.querySelector('.itemImport:not(:checked)'));
  const b = labels.find(x => !x.value.trim()) ?? labels[0];
  if (!b) return;
  const open = document.querySelector('dialog[open]');
  if (open) { open.addEventListener('close', () => setTimeout(() => { if (b.isConnected && !document.querySelector('dialog[open]')) b.focus({ preventScroll: true }); }), { once: true }); return; }
  b.focus({ preventScroll: true });
}
function itemsHtml(r) {
  const keep = state.keepTabs ?? new Set(r.tabs.map(t => t.name));
  const all = r.portItems ?? [];
  const ex = r.labelExamples ?? [];
  // the Labels text (OakBarn Brewery, 2026-11-08)
  return `<div class="card"><p>Every item wired to a port of an Interface (board), listed by Interface and port, with its <b>BruControl name</b>,
      its <b>Display Name</b> (a greyed one means there was no Display Name, so the BruControl name is shown), the <b>Skynet type</b>, the
      suggested <b>Skynet name</b> made with your Label (greyed and made with the Display Name until you type one), and its <b>Tab</b>. An item on a Tab you left out on the Tabs step is not imported.</p>
      <p class="reviewAll"><b>Review them all</b>, every Interface, down to the last line: this is your last look at each item before it goes into Skynet.
        The <b>Accept ▶</b> button is at the <b>bottom of the screen</b>, under the last table.</p>
      <div class="twoCol"><h3>Labels</h3>
      <p>In BruControl each item had a <b>Display Name</b>, the words shown with it on the screen. The Importer brings over the Display Name
      settings and puts them in the item's <b>Label</b> in Skynet. The Label can be shown on the Tab just like the Display Name was in BruControl
      (the <b>Show</b> box, ticked as BruControl showed it), and it is also the <b>Label part of the suggested Skynet name</b>.</p>
      <p>Give every item a Label using <b>the words you use when you describe your brewery</b> to someone, like HLT, Mash Tun or Boil Kettle.
      Each Label starts as its Display Name (or the BruControl name when there is none); change it if you like. Untick <b>Import</b> to leave an item out. The <b>Skynet Name</b> column
      is made with your Label and changes as you type.</p>
      <p><b>Why there is no "tick them all" box:</b> each item must be looked at on its own. A BruControl name is often a code only its
      builder knows, like <code>M_6_B_1</code>, while the Label should say what it is in your brewery, like <i>HLT</i> or <i>HLT Drain Valve</i>.
      Copying every Display Name at once would carry those codes into every Skynet name.</p>
      
      <ul>
        <li>A Label can have <b>spaces</b>. In the suggested Skynet name a space becomes <code>~</code>, so <i>Mash Tun</i> is <code>Mash~Tun</code>.</li>
        <li>A Label <b>does not have to be different</b> from the others. A Heater, a Temperature Probe and a Valve can all have the Label
        <b>HLT</b>. The Label is only one part of the suggested name, so the three names are still all different:
        <ul>${ex.map(x => `<li>${esc(x.what)}: <code>${esc(x.name)}</code> <span class="small muted">${x.sample ? '(a made-up sample)' : `(made from your ${esc(x.from)})`}</span></li>`).join('')}</ul></li>
        <li><b>Skynet names are the preferred way to name things in Skynet</b>: each one tells you the board, the port, the kind of item,
        the Label and the Tab at a glance.</li>
        <li><b>No Label may be blank.</b> When every Label is filled in, press <b>Accept</b> at the bottom of the page. The suggested Skynet
        names are then made again with your Labels.</li>
      </ul></div></div>
    ${LABEL_NOTE}
    ${r.interfaces.filter(d => ifOn(d.name)).map((d, _, shown) => {
      const list = all.filter(e => e.device === d.name && !dniOf(e)).sort((a, b) => String(a.port).localeCompare(String(b.port), undefined, { numeric: true }));
      const every = all.filter(e => shown.some(x => x.name === e.device) && !dniOf(e));      // one Note column on every table, or on none, so they line up
      return `<div class="card"><h3>${esc(d.name)} <span class="muted small">(ID ${esc(d.id)}, ${list.length} item${list.length === 1 ? '' : 's'})</span></h3>
        ${list.length ? `<div class="vesWrap"><table class="itemTable sameCols"><tr><th title="${esc(PORT_HERE_TIP)}">Port</th><th>BruControl name</th>${pickHeads}<th>Skynet type</th><th title="${esc(SIDE_TIP)}">Side</th>${nameHeads}${noteCol(every) ? NOTE_HEAD : ''}<th>BruControl Workspace</th><th title="${esc(SKY_TAB_TIP)}">Skynet Tab</th></tr>
        ${list.map(e => { const out = !keep.has(e.tab);
          return row([esc(e.port), esc(e.bru), ...pickCells(e, out), `<span class="nowrap">${esc(typeText(e))}</span>`, sideSelect(sideOf(e), `class="sideSel" data-item="${esc(itemKey(e))}" aria-label="Side of ${esc(e.bru)}"`), nameCell(e), importCell(e, out), ...noteCells(every, e), out ? `${esc(e.tab)} <span class="note small">left out</span>` : esc(e.tab), skyTabSelect(e)], ['n']); }).join('')}</table></div>`
          : '<p class="small muted">No items on this Interface.</p>'}</div>`;
    }).join('')}${dniHtml(r)}`;
}
// PR 965 test run, item 13 (OakBarn Brewery, 2026-12-22: "Board LED needs its own section (Do Not Import) with Hot Side/Cool Side as DNI"):
// every item on an Interface being imported that is not imported (Import unticked, likely not used, or the other one of a same name) leaves
// its board's table for its own Do Not Import section, under the boards, with its board and Port; its Side reads DNI. Ticking Import puts
// it back in its board's table, with a Side to pick.
const dniOf = e => skipOf(e) || sameOut(e);
function dniHtml(r) {
  const list = (r.portItems ?? []).filter(e => ifOn(e.device) && dniOf(e))
    .sort((a, b) => String(a.device).localeCompare(String(b.device)) || String(a.port).localeCompare(String(b.port), undefined, { numeric: true }));
  if (!list.length) return '';
  return `<div class="card dniCard"><h3>Do Not Import <span class="muted small">(${list.length} item${list.length === 1 ? '' : 's'})</span></h3>
    <p class="small">These items are not imported. Tick <b>Import</b> to put one back in its Interface's table.</p>
    <div class="vesWrap"><table class="itemTable"><tr><th>Interface</th><th title="${esc(PORT_HERE_TIP)}">Port</th><th>BruControl name</th><th>Skynet type</th><th title="Do Not Import: not on the Hot Side or the Cold Side">Side</th><th class="tickHead" title="Click to Import">Import</th>${noteCol(list) ? NOTE_HEAD : ''}</tr>
    ${list.map(e => row([esc(e.device), esc(e.port), esc(e.bru), `<span class="nowrap">${esc(typeText(e))}</span>`, '<span class="dniSide" title="Do Not Import">DNI</span>', importCell(e), ...noteCells(list, e)], ['', 'n', '', '', 'c', 'c'])).join('')}</table></div></div>`;
}
// a message box with one OK button (an error the user must fix first)
// skip: also a Skip ▶ button on the left (OakBarn Brewery markup, 2026-12-15, the blank Labels pop-up); answers true when it is pressed
function tell(title, html, { skip = false } = {}) {
  return new Promise(ok => {
    const d = $('#ask'); $('#askTitle').textContent = title; $('#askText').innerHTML = html;
    const yes = $('#askYes'), yesWas = yes.textContent;
    if (skip) { yes.textContent = 'Skip ▶'; yes.title = 'Go on with these Labels blank: the Display Name is used'; yes.classList.add('primary'); yes.onclick = () => d.close('skip'); }
    else yes.classList.add('hidden');
    $('#askNo').textContent = 'OK'; $('#askNo').classList.remove('hidden'); $('#askNo').onclick = () => d.close('ok');      // a blue pop-up before it hid OK
    d.onclose = () => { yes.classList.remove('hidden', 'primary'); yes.textContent = yesWas; yes.title = ''; ok(d.returnValue === 'skip'); };
    d.returnValue = ''; d.showModal(); $('#askNo').focus();
  });
}
// ---- The Widget pages (OakBarn Brewery, 2026-11-08: "After Your Tabs, add pages for all Widgets, with a category for each Skynet Widget
// type. Import all BruControl Application Elements ... as Skynet equivalent Widgets"): first every Skynet Widget type and what came in
// as one, then a page for each kind found, with the same Display Name, tick, Label and Show columns as the items.
// every Widget that comes from a BruControl Element first, then the New in Skynet ones (OakBarn Brewery, 2026-12-20: "order all the
// BruControl first")
// BruControl has no Process Widget (OakBarn Brewery, 2026-12-24: "Add Process Widget to New in Skynet"): every BruControl Script element
// is an Inspector, on the Various Case By Case rows after the Button Widget
const SKYNET_WIDGETS = [['Timer Widget', 'Timer'], ['Alarm Widget', 'Alarm'], ['Boolean Widget', 'Toggle Switch'], ['Button Widget', 'Button'],
  ['Graph Widget', 'Graph (Chart)'], [PROCESS_WIDGET_WORD, ''], ['Value Widget', ''], ['Time Widget', ''], ['DateTime Widget', ''],
  ['Code Value Widget', ''], ['Text Widget', ''], ['Label Widget', ''], ['Picture Widget', ''], ['Sound Player Widget', ''], ['Video Widget', ''], ['Manual Valve Widget', ''],
  ['Manual Pump Widget', ''], ['Override button Widget', '']];
const widgetKeep = e => (state.keepTabs ?? new Set(state.r.tabs.map(t => t.name))).has(e.tab);
// only the kinds with a Widget on a Tab being imported get a page, so "(1 of 1)" when there is only one kind (OakBarn Brewery, 2026-11-08:
// "Your Widget Timers (1of 2) should be Your Widget Timers (1of 1) as there is only 1")
// in the markup's order (OakBarn Brewery, 2026-12-15): Graphs on the first row, the others on the second
const WIDGET_ORDER = ['Graphs', 'Inspectors', 'Switches', 'Timers', 'Alarms'];
// a BruControl Graph is called "Graph (Chart)" in the Importer (OakBarn Brewery, 2026-12-20: "when referring to a BruControl Graph use Graph
// (Chart)"): the page's hidden name is Graphs, shown Graphs (Charts)
const pageWord = p => p === 'Graphs' ? 'Graphs (Charts)' : p;
// where each Graph goes in Skynet (OakBarn Brewery, 2026-12-23, his Graphs (Charts) page picture: BruControl Workspace, then Skynet Tab):
// the first setup (Save and Build all) puts every imported Graph on ONE Graphs Tab (PR 965 test run, new item 10)
const GRAPH_TAB_TIP = 'The Skynet Tab this Graph goes on: the first setup puts every imported Graph on one Graphs Tab.';
const widgetPages = () => [...new Set((state.r?.appItems ?? []).filter(widgetKeep).map(e => e.page))]
  .sort((a, b) => (WIDGET_ORDER.indexOf(a) + 1 || 99) - (WIDGET_ORDER.indexOf(b) + 1 || 99));
// The note beside the Widgets table (OakBarn Brewery markups, 2026-12-14 and 2026-12-24), word for word with typos corrected. This first Widgets page
// only informs, so its button is Next, not Accept.
const WIDGETS_NOTE = `<div class="tabNote">
    <p>Skynet Widgets are what are called Application Elements in BruControl. They were the Timers, Alarms, Inspectors, Switches and Buttons.
      In Skynet these are called Widgets, and there are additional ones that were not available in BruControl. One that was needed was a Manual
      Valve. Skynet has that. And these manual valves are in some ways treated like a Device (a regular Element like a Motorized Valve in
      BruControl), in that in a Process (Script) they can be turned “On”. Skynet cannot magically turn them “On”, but it can ask if you did.</p>
    <p>Your Application Elements, your Inspectors and your Globals are all brought over in case you want to revert to the BruControl look and
      feel for the Skynet Panel. But remember that switching to that look and feel, although comfortable for you, will require some work and
      possibly coding on your part, and you will lose many of the built-in behind-the-curtain items unless you add them yourself once the BruControl
      Import Schema is created later by you.</p>
    <p>When you first import, the Skynet Brewery uses your Elements to populate the Elements, Pumps, Valves and other things that are wired or
      connected to your brewery, but it uses its own Processes and Brew Day Flow to get you brewing. With the exception of Graphs, these are
      not used in the Skynet Brewery Schema that was first created for you to get brewing quickly, and are only used if you decide to use your
      old brewery look later.</p>
    <p>The Skynet Schema includes new items not available in BruControl:</p>
    <ol>
      <li>Manual Pumps</li>
      <li>Text Boxes (Messages on the Tab (Workspace))</li>
      <li>Picture Boxes (Display a Graphic on the Tab (Workspace))</li>
      <li>Sound Boxes (Play a Tune or Text to Speech)</li>
      <li>Video Boxes (Play a video on the Tab (Workspace))</li>
      <li>Process Widget (Run a Process (start a Script))</li>
      <li>Value Box (Put a Value to be used in the Process (Script) or on a Device (Element SetPoint on a Heating Element))</li>
      <li>Vessels (A combination Widget and Device)</li>
      <li>Manifolds (Pipes, Hoses, Elbows, Tees ...)</li>
      <li>And even more.</li>
    </ol>
    <p>This is just an informational page and only gives you the number found in BruControl.</p>
    <p>Pumps, Valves, Flow Meters, Floats and Probes are wired to a board, so they are Devices, not Widgets. Each has its own page next.</p></div>`;      // OakBarn Brewery, 2026-12-28: "Yes That is a good idea"
// The Inspectors page (OakBarn Brewery markup, 2026-12-15: the Scripts page renamed Inspectors, with two notes), word for word with
// typos corrected. BruControl's Script elements on a Workspace were used as Inspectors.
const INSPECTORS_NOTE = `<div class="card tabNote wideNote"><p>BruControl Inspectors do not have a directly matching Widget in Skynet, but there are
      Widgets that do what they were used for in BruControl. Generally, they were used to display a copy of something (a variable) on the
      Workspace. If you wanted to display a Temperature on a different Workspace, you could have created a Script to read the value of a
      Temperature Gauge and put it in a variable. An Inspector could then display that temperature on a different Workspace. Rather a
      cumbersome way to do it, and the Script had to be running for the Inspector to show the value. In Skynet, you can simply add a “clone”
      to a different Tab (Workspace) and it requires nothing else. And that clone can act just as the real gauge: whatever you do to the
      clone also happens to the Parent Gauge and vice versa. So Inspectors are of little use in Skynet, as there are much better ways to do
      it. You can totally skip Inspectors and they will not be missed.</p></div>
    <div class="card tabNote wideNote"><p>If you decide to go ahead with importing the Inspectors to try to make them useful in Skynet (doubtful),
      you need to update the Label. Depending on the name you used in BruControl, a Label is similar to the Display Name attribute in
      BruControl, but should be what you would call it when talking to a fellow Brewer. If you are not sure, take a guess, as it can be
      changed later regardless. So do your best to put in a plain, understandable Label and not anything cryptic.<br>
      (And Don't Worry, Be Happy: they will be available to import even if you skipped setting the Labels.)</p></div>`;
// The Inspectors list on the first Widgets page (2026-12-17) was taken out (OakBarn Brewery markup, 2026-12-24: a red X over the whole box);
// the Various Case By Case rows above still count the Inspectors and Globals, and both still go into the import file.
function widgetsPage(box) {
  const pages = widgetPages(), all = state.r.appItems ?? [];
  if ((state.wPage ?? 0) > pages.length) state.wPage = 0;      // a Tab was left out since: that kind has no page now
  const i = state.wPage ?? 0;
  if (i === 0) {
    const count = w => all.filter(e => e.widget === w && widgetKeep(e)).length;
    const inspectors = all.filter(e => e.page === 'Inspectors' && widgetKeep(e));
    box.innerHTML = `<div class="card"><p>BruControl's <b>Application Elements</b> are the things on a Workspace that are not wired to an
        Interface (board): Timers, Alarms, Toggle Switches, Scripts, Graphs (Charts) and so on. Each one comes into Skynet as the Skynet <b>Widget</b>
        that does the same job. This list has every kind of Skynet Widget, and how many of yours become one. The next
        page${pages.length === 1 ? '' : 's'} give${pages.length === 1 ? 's' : ''} each kind found its Labels, the same way as the items on your boards.</p>
      <div class="tabRow"><table class="itemTable"><tr><th>Skynet Widget</th><th>BruControl Element it comes from</th><th>How many of yours</th></tr>
      ${SKYNET_WIDGETS.map(([w, b]) => row([`<b>${esc(w)}</b>`, b ? esc(b) : '<span class="muted nowrap">New in Skynet - none from BruControl</span>', count(w) || '<span class="muted">0</span>'], ['', '', 'n'])
        // the Inspectors and the Globals with the BruControl ones (OakBarn Brewery markup, 2026-12-24): no one Skynet Widget, each is
        // dealt with case by case
        + (w === 'Button Widget' ? [['Inspectors', inspectors.length],
          ['Globals', state.r.globals?.length ?? 0]]
          .map(([b2, n]) => row(['<b>Various Case By Case</b>', b2, n || '<span class="muted">0</span>'], ['', '', 'n'])).join('') : '')).join('')}</table>${WIDGETS_NOTE}</div>
      ${(state.r.appHolders ?? []).length ? `<p class="small">These have <b>no Skynet Widget</b> (for example a BruControl <b>Button</b>), so they stay a grey <b>Placeholder</b> on their Tab:
        ${state.r.appHolders.map(h => `${esc(h.bru)} <span class="muted">(${esc(h.kind)}, ${esc(h.tab)})</span>`).join(', ')}.</p>` : ''}
      ${pages.length ? '' : '<p>No Application Elements were found on the Tabs you are importing, so there are no Widget pages. Press <b>Next</b>.</p>'}</div>`;
    state.accept = forward;
    return;
  }
  const page = pages[i - 1], list = all.filter(e => e.page === page && widgetKeep(e)), bool = list.some(e => 'style' in e);
  box.innerHTML = page === 'Inspectors' ? `${INSPECTORS_NOTE}
    ${LABEL_NOTE}<div class="card"><div class="vesWrap"><table class="itemTable"><tr><th>#</th><th>BruControl name</th>${pickHeadsOf('Widget ')}<th>Skynet Widget</th>${nameHeads}${noteCol(list) ? NOTE_HEAD : ''}<th>BruControl Workspace</th></tr>
    ${list.map((e, n) => row([`${n + 1}`, esc(e.bru), ...pickCells(e), esc(e.widget), nameCell(e), importCell(e), ...noteCells(list, e), esc(e.tab)], ['n'])).join('')}</table></div></div>`
    : `<div class="card"><p>Your BruControl <b>${esc(pageWord(page))}</b>, each now a Skynet <b>${esc(list[0]?.widget ?? 'Widget')}</b>. Give each one a
      <b>Label</b> (it starts as the Display Name; untick <b>Import</b> to leave one out), and keep <b>Show</b> ticked to show the Label on the Tab. A Widget's suggested
      Skynet name is <code>wgt_</code>, its kind, the Label and the Tab ID. Fill in every Label: none may be blank. Then <b>Accept</b>.</p>
      
      ${bool ? `<p>Each one becomes a Skynet <b>Boolean Widget</b>. Pick <b>Becomes</b>: which Boolean Widget it is (Switch, Slider, Checkbox,
      Lighted Button, Push Button, Pulse Button or LED). Each is its own Widget, so once imported a Slider stays a Slider. Pick a <b>Linked
      Device</b> to make it act like a Clone of that Device: turn one ON and the other turns ON too, on any Tab, with no Process. Only your
      imported Devices with an ON / OFF state are listed. The Linked Device can be changed later in its Properties.</p>` : ''}</div>
    ${LABEL_NOTE}<div class="card"><div class="vesWrap"><table class="itemTable"><tr><th>#</th><th>BruControl name</th>${pickHeadsOf('Widget ')}<th>Skynet Widget</th>${bool ? BOOL_HEADS : ''}${nameHeads}${noteCol(list) ? NOTE_HEAD : ''}<th>BruControl Workspace</th>${page === 'Graphs' ? `<th title="${esc(GRAPH_TAB_TIP)}">Skynet Tab</th>` : ''}</tr>
    ${list.map((e, n) => row([`${n + 1}`, esc(e.bru), ...pickCells(e), esc(e.widget), ...(bool ? boolCells(e) : []), nameCell(e), importCell(e), ...noteCells(list, e), esc(e.tab), ...(page === 'Graphs' ? [`<span title="${esc(GRAPH_TAB_TIP)}">Graphs</span>`] : [])], ['n'])).join('')}</table></div></div>`;
  box.oninput = box.onchange = pickInput;
  // every Label must be filled in, on every Widget page too (2026-12-22)
  watchBlanks(box);
  state.accept = () => { if (noBlanks(box)) forward(); };
  // Skip ▶ on the Inspectors page (OakBarn Brewery markup, 2026-12-15: "You can totally skip Inspectors"): every Inspector is left out,
  // then on to the Summary like every Skip
  if (page === 'Inspectors') $('#skip5a').onclick = () => {
    state.itemPicks ??= {};
    for (const e of list) (state.itemPicks[itemKey(e)] ??= { label: shownName(e) }).skip = true;
    saveProgress(); goStep(steps().findIndex(([x]) => x === 'sum'));
  };
}
// ---- The item pages (OakBarn Brewery, 2026-11-08: "before the Vessels getting the Details of all The Elements that are an Interface
// Element and divide them in to pages: Pumps, Heaters, Probes, Valves, Flow ... Always begin with How Many and if you found 3, and the
// User Says 5, add two empty slots with the Name Pump 4, Pump 5"). One page per kind; each starts with How many; the details are first
// guesses the brewer can change. Answers are kept per kind while you move between the pages, and saved in the Schema (itemDetails).
// An item can be moved to the page it belongs to (Belongs To), and an empty line can be filled with an item no page has taken yet
// (OakBarn Brewery, 2026-11-08: "a dropdown of other (unassigned) Elements to fill a line ... the same dropdown ... on every page").
const ifOn = d => !state.keepIfs || state.keepIfs.has(d);      // an Interface left unticked on the first step: its items are left out
const kindOfItem = e => state.kindOf?.[itemKey(e)] ?? e.kind;
const pageItems = kind => { const keep = state.keepTabs ?? new Set(state.r.tabs.map(t => t.name)); return (state.r.portItems ?? []).filter(e => kindOfItem(e) === kind && keep.has(e.tab) && ifOn(e.device)); };
// ---- Review (OakBarn Brewery, 2026-12-21): after Assign, every Device found on a Port (Interfaces and Tabs being imported), in
// Interface and Port order, with the category (item page) it is on now. Belongs To moves it to another page; the row stays where it
// is so the list does not jump, and a row moved away from the import's own guess says what it was. Do Not Import as on Assign.
const reviewItems = () => {
  const keep = state.keepTabs ?? new Set(state.r.tabs.map(t => t.name)), ifs = (state.r.interfaces ?? []).map(d => d.name);
  return (state.r.portItems ?? []).filter(e => keep.has(e.tab) && ifOn(e.device))
    .sort((a, b) => ((ifs.indexOf(a.device) + 1 || 999) - (ifs.indexOf(b.device) + 1 || 999)) || String(a.port).localeCompare(String(b.port), undefined, { numeric: true }));
};
// Hot Side (Brewery) or Cold Side (Fermentation) (OakBarn Brewery, 2026-12-21: "2 tickboxes. Hotside (Brewery) and Coldside
// (Fermentation)", "each device gets one, and only one box can be checked"): the brewer's pick, else a first guess, a fermentor's
// heater or cooler, a glycol chiller, a hydrometer or a Device named for a fermentor is Cold Side, all others Hot Side
// one drop-down, the same words as the Vessels page's Side (OakBarn Brewery, 2026-12-21: "either make the Hot Side Cold Side a DDLB in
// both or both Tick Marks"): only one can be picked, so a drop-down on both
const SIDE_TIP = 'Hot Side: the brewery (the brewing vessels and the brew day). Cold Side: fermentation (the Fermentors).';
const sideSelect = (v, attrs) => `<select ${attrs} title="${esc(SIDE_TIP)}"><option value="hot"${v !== 'cold' ? ' selected' : ''}>Hot Side</option><option value="cold"${v === 'cold' ? ' selected' : ''}>Cold Side (Fermentor)</option></select>`;
const COLD_KINDS = ['fermheat', 'fermcool', 'gchiller', 'hydro'];
// PR 965 test run, item 7: a glycol chiller's probe (Abenaki's ChillerTemp) follows its chiller to Cold Side: a probe named for chilling or
// glycol (not a wort chiller's) on a board that has a Glycol Chiller, or named for the glycol itself. The word alone does not decide,
// since a Hot Side wort chiller probe is "chill" too.
const CHILL_PROBE = /chill|glycol/i, WORT_CHILL = /wort|plate|counter|immersion/i;
const glycolProbe = e => (e.type === 'temperature' || e.type === 'analogIn') && CHILL_PROBE.test(`${e.bru} ${e.display ?? ''}`) && !WORT_CHILL.test(`${e.bru} ${e.display ?? ''}`)
  && (/glycol/i.test(`${e.bru} ${e.display ?? ''}`) || (state.r?.portItems ?? []).some(x => x !== e && x.device === e.device && kindOfItem(x) === 'gchiller'));
const sideOf = e => { const p = state.itemPicks?.[itemKey(e)]?.side; return p === 'hot' || p === 'cold' ? p : (COLD_KINDS.includes(kindOfItem(e)) || e.fermSide || e.ferm || FERMW.test(`${e.bru} ${e.display ?? ''}`) || glycolProbe(e) ? 'cold' : 'hot'); };
// Belongs To: every page, the plain Panel types too (OakBarn Brewery, 2026-12-21: "all categories need to be in the DDLB including
// generic ones"); a plain type the item's Port cannot be (an input can't be an output) is greyed out with the reason
const PORT_WORDS = { DigitalOutPort: 'a Digital Output', DigitalInPort: 'a Digital Input', AnalogInPort: 'an Analog Input', PWMOutPort: 'a PWM Output', HysteresisPort: 'a Hysteresis output',
  DutyCyclePort: 'a Duty Cycle output', PIDPort: 'a PID output', CounterPort: 'a Counter (pulse) input', OWTempPort: 'a 1-Wire probe', SPISensorPort: 'an SPI probe', HydrometerPort: 'a hydrometer' };
const belongsOptions = (e, sel) => PART_PAGES.map(pg => { const fits = genericFits(pg.kind, e.portKind);
  return `<option value="${pg.kind}"${pg.kind === sel ? ' selected' : ''}${fits ? '' : ` disabled title="${esc(`Its Port is ${PORT_WORDS[e.portKind] ?? 'another kind'} in BruControl, so it cannot be this`)}"`}>${esc(pg.title)}</option>`; }).join('');
const pageTitleOf = kind => PART_PAGES.find(pg => pg.kind === kind)?.title ?? 'Other items';
function reviewCounts(list) {
  const n = {}; for (const e of list) if (!skipOf(e)) n[kindOfItem(e)] = (n[kindOfItem(e)] ?? 0) + 1;
  const parts = PART_PAGES.filter(pg => n[pg.kind]).map(pg => `${esc(pg.count ?? pg.title)} <b>${n[pg.kind]}</b>`);
  const out = list.filter(skipOf).length;
  return `${parts.join(' · ') || 'None'}${out ? ` · <span class="muted">Not imported <b>${out}</b></span>` : ''}`;
}
function reviewPage(box) {
  const list = reviewItems();
  const was = e => kindOfItem(e) !== e.kind ? `<span class="small muted reviewWas" title="The category the import gave it">was ${esc(pageTitleOf(e.kind))}</span>` : '';
  box.innerHTML = `<div class="card"><p>Every Device found on your Interface Ports, by Interface and Port, with the category (page) it is on now.
      Look them over. If one is in the wrong category, pick the right one in <b>Belongs To</b>: it moves to that page, and it is asked about there.
      Tick <b>Do Not Import</b> to leave a Device out of the import altogether. Then press <b>Next</b>.</p>
      <p class="reviewCounts">${reviewCounts(list)}</p>
      ${list.length ? `<div class="vesWrap"><table class="itemTable reviewTable"><tr><th>#</th><th>Interface</th><th title="${esc(PORT_HERE_TIP)}">Port</th><th>BruControl name</th><th>BruControl Display Name</th><th>Belongs To</th><th title="${esc(SIDE_TIP)}">Side</th><th title="${esc(FUTURE_USE_TIP)}">${esc(FUTURE_USE_WORDS)}</th><th title="Ticked: this Device is left out of the import altogether">Do Not Import</th>${noteCol(list, false) ? NOTE_HEAD : ''}</tr>
      ${list.map((e, n) => row([`${n + 1}`, esc(e.device), esc(e.port), esc(e.bru), e.noDisplay ? `<span class="noDisplay">${esc(e.bru)}</span>` : esc(shownName(e)),
        `<select class="pBelongs" data-i="${esc(itemKey(e))}" title="The page this Device belongs to: pick another to move it there" aria-label="Belongs To">${belongsOptions(e, kindOfItem(e))}</select> <span class="wasBox">${was(e)}</span>`,
        sideSelect(sideOf(e), `class="sideSel" data-item="${esc(itemKey(e))}" aria-label="Side of ${esc(e.bru)}"`),
        canFutureUse(e) ? `<input type="checkbox" class="futureTick" data-item="${esc(itemKey(e))}"${futureOf(e) ? ' checked' : ''} title="${esc(FUTURE_USE_TIP)}" aria-label="${esc(FUTURE_USE_WORDS)}: ${esc(e.bru)}">` : '',
        `<input type="checkbox" class="noImport" data-item="${esc(itemKey(e))}"${skipOf(e) ? ' checked' : ''} title="Ticked: this Device is not imported" aria-label="Do not import ${esc(e.bru)}">`, ...noteCells(list, e, false)], ['n', '', 'n', '', '', '', '', 'c', 'c'])).join('')}</table></div>`
      : '<p>No Devices were found on your Interface Ports. Press <b>Next</b>.</p>'}</div>`;
  const byKey = new Map(list.map(e => [itemKey(e), e]));
  box.onchange = ev => {
    const t = ev.target;
    // a new pick starts with the Display Name as its Label, as on the other pages (a blank one would empty the Label)
    const pick = () => { state.itemPicks ??= {}; const e = byKey.get(t.dataset.item); return state.itemPicks[t.dataset.item] ??= { label: e ? shownName(e) : '' }; };
    if (t.classList.contains('noImport')) pick().skip = t.checked;
    else if (t.classList.contains('futureTick')) pick().future = t.checked;      // Future Use: No Hardware Yet (item 6)
    else if (t.classList.contains('sideSel')) pick().side = t.value === 'cold' ? 'cold' : 'hot';
    else if (t.classList.contains('pBelongs')) {
      const e = byKey.get(t.dataset.i); if (!e) return;
      state.kindOf ??= {};
      if (t.value === e.kind) delete state.kindOf[t.dataset.i]; else state.kindOf[t.dataset.i] = t.value;
      const w = t.parentElement.querySelector('.wasBox'); if (w) w.innerHTML = was(e);
    } else return;
    box.querySelector('.reviewCounts').innerHTML = reviewCounts(list);
    saveProgress(); drawJump5();      // a page may now have Devices, or none (its step shows or goes)
  };
  state.accept = forward;
}
function partState(page) {
  state.parts ??= {};
  const found = pageItems(page.kind);
  const p = state.parts[page.kind] ??= { items: {}, extras: [] };
  // an item moved here with Belongs To starts on this page's first guess too (OakBarn Brewery, 2026-12-31: the two Pump Valves he moved
  // to Valves came with a blank Valve type, "and all the rows"); a blank box of a moved item is filled in from it the same way
  for (const e of found) {
    const k = itemKey(e), g = e.kind === page.kind ? e.guess ?? {} : guessPartDetails({ type: e.type, subtype: e.subtype, label: e.display || e.label || '', bru: { name: e.bru } }, page.kind);
    p.items[k] ??= structuredClone(g);
    // (moved now, or moved before the names were made again); and every Valve type, a must now, so no valve row starts blank
    const blank = f => p.items[k][f] === undefined || p.items[k][f] === '';
    for (const [f, v] of Object.entries(g)) if (blank(f) && (e.kind !== page.kind || state.kindOf?.[k] || (page.kind === 'valve' && f === 'valve'))) p.items[k][f] = structuredClone(v);
  }
  if (page.methods) for (const e of found) { const d = p.items[itemKey(e)]; d.methods ??= ['onoff']; d.primary ??= 'onoff'; }
  // a flow meter on an analog Port (4-20 mA) has no pulses: its Pulses box is greyed (2026-12-31)
  if (page.kind === 'flow') for (const e of found) { const d = p.items[itemKey(e)]; if (e.type === 'analogIn') { d.analog = true; delete d.pulses; } else delete d.analog; }
  // a valve with no Size starts at the Panel's Default pipe size, when one is set on this computer (Rule 2.42: not typed twice)
  if (page.kind === 'valve' && state.panel?.pipeSize && page.fields.find(f => f.k === 'size')?.list.some(([k]) => k === state.panel.pipeSize)) {
    p.setAll ??= { size: state.panel.pipeSize };
    for (const e of found) { const d = p.items[itemKey(e)]; if (!d.size) d.size = state.panel.pipeSize; }
  }
  // a Contactor's first guess for its heater (Rule 6.63): the one heater named like it, once; it can be changed or cleared
  if (page.kind === 'contactor') for (const e of found) { const d = p.items[itemKey(e)]; if (d.feedGuessed) continue; d.feedGuessed = true; if (!d.feeds) d.feeds = likeHeater(e); }
  // a Gas Burner's first guess for its Igniter: the igniter named for the same vessel (BrewKettleBurner -> BrewKettleIgnitor), once
  if (page.kind === 'burner') for (const e of found) {
    const d = p.items[itemKey(e)]; if (d.igGuessed) continue;
    d.igGuessed = true;
    const stem = (e.bru ?? '').replace(/^.*?_(do|pwm|hys|duty|pid)_/i, '').replace(/_[^_]*$/, '').replace(/burner|gas|valve/ig, '').replace(/[^a-z0-9]/ig, '').toLowerCase();
    const ig = stem && (state.r.portItems ?? []).find(x => /ignit/i.test(x.bru ?? '') && (x.bru ?? '').replace(/[^a-z0-9]/ig, '').toLowerCase().includes(stem));
    if (ig && !d.igniter) d.igniter = ig.bru;
  }
  // an Igniter's first guess for its Gas Burner (2026-12-31): the burner named for the same vessel (BrewKettleIgnitor -> BrewKettleBurner), once
  if (page.kind === 'igniter') for (const e of found) {
    const d = p.items[itemKey(e)]; if (d.bGuessed) continue;
    d.bGuessed = true;
    if (!d.burner) d.burner = burnerGuessOf(e) ?? '';
  }
  return { p, found };
}
const burnerGuessOf = e => igniterBurnerGuess(e.bru, pageItems('burner').map(b => ({ bru: b.bru, display: shownName(b) })));
function fieldHtml(f, v, attrs, d = {}) {
  // a box mandatory for some types only (Rule 18.33: Pulses, Highest pressure, Most it reads, a Tilt's Color, a Hardware ID): mandatory
  // where need() is true, greyed where false
  const need = f.need?.(d ?? {});
  if (need === true) f = { ...f, optional: false };
  if (need === false) attrs += ` disabled title="${esc(f.notUsed ?? 'Not used by this type')}"`;
  if (f.blank && need === true) attrs += ` data-blank="${esc(f.blank)}"`;
  const help = f.help && need !== false ? ` title="${esc(f.help)}"` : '';
  if (f.number) return `<input type="number" class="pf num" min="0" step="any" ${attrs} data-f="${f.k}"${need === false ? ' placeholder="not used"' : f.optional ? ' data-optional="1" placeholder="(optional)"' : ''} value="${need === false ? '' : esc(v ?? '')}" aria-label="${esc(f.name)}"${help}>`;
  // an Igniter's Gas Burner (2026-12-31): the items on the Gas Burners page, by their Display Name
  if (f.burnerPick) {
    const all = pageItems('burner').filter(e => e.bru).map(e => [e.bru, shownName(e) || e.bru]);
    if (v && !all.some(([k]) => k === v)) all.unshift([v, v]);
    f = { ...f, list: [['', ''], ...all] };
  }
  // a Gas Burner's Igniter: picked from your own items on Ports, the ones named for an igniter first (OakBarn Brewery, 2026-12-15)
  if (f.portPick) {
    const all = (state.r?.portItems ?? []).map(e => e.bru).filter(Boolean), ig = x => /ignit|spark/i.test(x);
    const names = [...new Set([...all.filter(ig), ...all.filter(x => !ig(x)).sort()])];
    if (v && !names.includes(v)) names.unshift(v);
    f = { ...f, list: [['', ''], ...names.map(n => [n, n])] };
  }
  // a glycol chiller's probe (item 12; every choice, new item 8): the temperature probes on Ports, the ones named for chilling or the glycol first, and
  // the first of those picked when none is picked yet
  if (f.probePick) {
    const all = (state.r?.portItems ?? []).filter(e => e.type === 'temperature' || (e.type === 'analogIn' && /temp|probe/i.test(e.bru))).map(e => e.bru).filter(Boolean), ch = x => /chill|glycol/i.test(x);
    const names = [...new Set([...all.filter(ch), ...all.filter(x => !ch(x)).sort()])];
    if (v && !names.includes(v)) names.unshift(v);
    if (!v && need !== false) v = names.find(ch) ?? '';
    f = { ...f, list: [['', ''], ...names.map(n => [n, n])] };
  }
  // a Contactor's heater (Rule 6.63): the items on the heater pages (Electric Temperature Control, Gas Burners, Ferment Heating)
  if (f.heaterPick) {
    const heaters = heaterNames();
    const names = [...new Set(heaters.sort())];
    if (v && !names.includes(v)) names.unshift(v);
    f = { ...f, list: [['', ''], ...names.map(n => [n, n])] };
  }
  if (f.text) return `<input type="text" class="pf" maxlength="60" ${attrs} data-f="${f.k}"${f.optional ? ' data-optional="1" placeholder="(optional)"' : ''} value="${esc(v ?? '')}" aria-label="${esc(f.name)}"${help}>`;      // a Hydrometer's Hardware ID (Rule 6.25)
  // a box OakBarn Brewery has not made mandatory may stay at Pick one… (Rule 18.33)
  return `<select class="pf" ${attrs} data-f="${f.k}"${f.optional ? ' data-optional="1"' : ''} aria-label="${esc(f.name)}"${help}>${f.list.map(([k, n]) => `<option value="${esc(k)}"${(v ?? '') === k ? ' selected' : ''}>${esc(!k && f.optional ? 'Pick one… (optional)' : n)}</option>`).join('')}</select>` +
    (v === 'user' ? ` <input type="text" class="pfUser" ${attrs} data-f="${f.k}User" maxlength="60" value="${esc(d[f.k + 'User'] ?? '')}" placeholder="Your words" aria-label="${esc(f.name)}: your own words">` : '');
}
// the heater a Contactor is named like (Rule 6.63): every word left of its name (not contactor, heat, do, the board, numbers) is in ONE heater's name
const CONT_NOISE = /^(contactor|contactors|heat|heater|heating|element|do|di|mb|b|h|on|the)$/;
const contWords = s => String(s ?? '').replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/\s+/).map(w => w.replace(/\d+/g, '')).filter(w => w && !CONT_NOISE.test(w));
const heaterNames = () => (state.r?.portItems ?? []).filter(e => ['heater', 'burner', 'fermheat'].includes(kindOfItem(e))).map(e => e.bru).filter(Boolean);
function likeHeater(e, heaters = heaterNames()) {
  const need = [...new Set(contWords(`${e?.bru ?? ''}`))]; if (!need.length) return '';
  const fit = heaters.filter(n => { const have = new Set(contWords(n)); return need.every(w => have.has(w)); });
  return fit.length === 1 ? fit[0] : '';
}
// The Control column (OakBarn Brewery markup, 2026-12-15, Pumps page: one Control dropdown per line, like the Skynet Panel; it was 7
// numbered tick columns and a Primary): the method the item is run by. On/Off is always there besides it (Rule 6.19); a Heating
// Element's On/Off is Direct Only (run by a click on it and nothing else). A method that is not recommended asks first and says why.
const controlList = () => METHOD_COLS;
const controlOf = d => d?.primary ?? 'onoff';
// Recommended or not (OakBarn Brewery, 2026-12-16): a heater's marks follow its Direction, from the same list as the Skynet Panel
// (public/heatmethod.js methodAdvice): Cooling marks Hysteresis (Recommended) and PID, Precise, PWM, Duty Cycle, Deadband (not recommended)
const useOf = (d, kind) => coolsOf(kind, d) ? 'cool' : 'heat';
const whyNot = (d, kind, k) => HEAT_KINDS.includes(kind) ? methodWhy(k, useOf(d, kind)) : NOT_RECOMMENDED[kind]?.[k] ?? '';
const markOf = (d, kind, k) => HEAT_KINDS.includes(kind) ? adviceWords[methodAdvice(k, useOf(d, kind))] : NOT_RECOMMENDED[kind]?.[k] ? adviceWords.not : '';
// Future Use (PR 965 test run, item 6; OakBarn Brewery, 2026-12-22: "Primary use: Future"): a marked item's Primary Control reads Future
// Use; its partner on the same probe shows the one side it then runs on (Cool only or Heat only) in place of Dead Band
const futureOf = e => !!pickOf(e)?.future && canFutureUse(e);
const fermPartner = e => e?.ferm ? (state.r?.portItems ?? []).find(x => x !== e && x.ferm === e.ferm) : null;
const controlCell = (d, attrs, kind, e) => futureOf(e)
  ? `<span class="futureCtl" title="${esc(FUTURE_USE_TIP)}">${esc(FUTURE_USE_SHORT)}</span>`
  : e?.ferm && futureOf(fermPartner(e))
  ? `<span class="fermCtl" title="${esc(`${fermPartner(e).bru} is marked ${FUTURE_USE_SHORT}, so the Fermentor Control (${e.ferm}) runs on this side only until it is wired.`)}">${e.fermSide === 'cool' ? 'Cool only' : 'Heat only'}<span class="small muted"> (${esc(fermPartner(e).bru)} is ${esc(FUTURE_USE_SHORT)})</span></span>`
  : e?.ferm
  // heats and cools on one probe: one Fermentor Control, the Dead Band between its Heat On and Cool On (OakBarn Brewery, 2026-12-16)
  ? `<span class="fermCtl" title="${esc(`It ${e.fermSide === 'cool' ? 'cools' : 'heats'} and ${e.fermWith || 'the other one'} ${e.fermSide === 'cool' ? 'heats' : 'cools'} on the same probe, so Skynet runs both as one Fermentor Control (${e.ferm}): one Setpoint, Heat below it, Cooling above it, never both On, with short-cycle protection.`)}">${esc(BOTH_WORDS)}<span class="small muted"> with ${esc(e.fermWith)}</span></span>`
  : `<select class="pmControl" ${attrs} title="${PRIMARY_TIP}" aria-label="Primary Control">${controlList(kind).map(([k]) => `<option value="${k}"${controlOf(d) === k ? ' selected' : ''}>${esc(methodName(kind, k))}${markOf(d, kind, k)}</option>`).join('')}</select>`;
// Primary Control and its Hover Help (OakBarn Brewery, 2026-12-16, his Electric Temperature Control markup: "Add Primary. Update Hover Help to
// explain about different Methods are available at Run Time with the click of a button and a caveat about short cycling a cooling system")
export const PRIMARY_TIP = 'The method it starts with in Skynet. The other methods are there at run time too: click it in Skynet and pick another with one button.\n'
  + 'Caution for a cooling system (a freezer, fridge or glycol chiller): its compressor must not short cycle, turning On and Off again within a few minutes. '
  + 'Run it by Hysteresis with a wide enough Offset and an On delay, never by PWM or a fast Duty Cycle.';
const controlHead = `<th title="${PRIMARY_TIP}">Primary Control</th>`;
// Hover Help of the Interface and Port columns (OakBarn Brewery, 2026-12-18, his Floats page picture, word for word with typos corrected;
// "And if the interface and port columns are other dialogs in the importer fix those as well"). The Interface balloon shows the brewer's
// own Interfaces table (⟪ifs:⟫, drawn by ifsTable below), then why the ID is there. No Rule numbers in a balloon (Rule 2.77).
export const ID_TIP = 'The ID column is something new in Skynet. Skynet gives every Interface (board) a short ID of up to four letters or numbers. '
  + 'The ID becomes the first part of the suggested Skynet name of every Device on that board, so you can tell at a glance which board a Device is wired to.';
export const IFACE_TIP = '⟪ifs:⟫\n' + ID_TIP;
export const PORT_TIP = 'This is the assigned Pin/Port on the Interface to the left. This is a wired Port.\nThis Port was assigned in BruControl.';
export const PORT_HERE_TIP = 'This is the assigned Pin/Port on this Interface (board). This is a wired Port.\nThis Port was assigned in BruControl.';
export const IFACE_PORT_TIP = 'The Interface (board) and the assigned Pin/Port it is wired to. This is a wired Port.\nThis Port was assigned in BruControl.';
export const BRU_IFACE_TIP = 'The Interface (board) as it is named in BruControl.';
export const PORTS_COUNT_TIP = 'How many Ports (pins) of this Interface have an item wired to them in BruControl.';
// the table in the Interface balloon: each Interface being imported, its ID and its Skynet Interface Name, as on the IDs page
function ifsTable() {
  const l = (state.r?.interfaces ?? []).filter(d => ifOn(d.name));
  if (!l.length) return '';
  return `<table><tr><th>Interface</th><th>ID</th><th>Skynet Interface Name</th></tr>${l.map(d => { const id = (state.ids ?? {})[d.name] || d.id;
    return `<tr><td>${esc(d.name)}</td><td class="hhId">${esc(id)}</td><td>${esc(state.ifNames?.[d.name] ?? skynetIfaceName(d.name, id))}</td></tr>`; }).join('')}</table>`;
}
setIfsPic(ifsTable);
// The picture at the bottom of the Floats page (OakBarn Brewery, 2026-12-20, his Floats page picture: "a Graphic at the bottom showing
// Normally Open and Normally Closed action of a float"; then his own two drawings "Float N0-open" and "Float N0-Closed"): drawn the way he
// drew it, a round float on the waves with a bar on its stem; the bar bridges the two contacts (red) or stands away from them (black).
// Normally Open: the contacts are above the bar, so the floated float lifts the bar onto them. Normally Closed: the contacts are under
// the bar, so the bar rests on them while the float is down and is lifted off when it floats. Same words as the Contact column's Hover Help
const floatPot = (x, up, made, nc) => {
  const lvl = up ? 136 : 170, cy = lvl, by = cy - 68, c = made ? '#e8242a' : '#111', y0 = 66;
  const cTop = nc ? 112 : 56, tip = nc ? 'M58 112 v-4 h4 v4 M108 112 v-4 h4 v4' : 'M58 62 v6 h4 v-6 M108 62 v6 h4 v-6';
  const wave = yy => `M0 ${yy} q10.6 -6 21.25 0 t21.25 0 t21.25 0 t21.25 0 t21.25 0 t21.25 0 t21.25 0 t21.25 0`;
  return `<g transform="translate(${x} 14)">
    <text x="85" y="58" text-anchor="middle" class="fpSmall">${up ? 'Full: the float is floated' : 'Low: the float is down'}</text>
    <g transform="translate(0 ${y0})">
      <rect width="170" height="200" fill="#0aa3e6"/>
      <rect x="0" y="${lvl}" width="170" height="${200 - lvl}" fill="#1b8fd2"/>
      <circle cx="85" cy="${cy}" r="22" fill="#c0c0c0" stroke="#000" stroke-width="3.5"/>
      <path d="${wave(lvl)}" fill="none" stroke="#f3e6c0" stroke-width="3"/>
      <path d="${wave(lvl + 18)}" fill="none" stroke="#f3e6c0" stroke-width="2.5" opacity="0.85"/>
            <line x1="85" y1="${cy - 23}" x2="85" y2="${by + 6}" stroke="#000" stroke-width="5"/>
      <rect x="56" y="${by}" width="58" height="6" fill="${c}"/>
      <rect x="18" y="${cTop}" width="44" height="6" fill="${c}"/><rect x="108" y="${cTop}" width="44" height="6" fill="${c}"/>
      <path d="${tip}" fill="${c}"/>
    </g>
    <text x="85" y="290" text-anchor="middle" font-weight="600" style="fill:${made ? 'var(--bad)' : 'var(--muted)'}">${made ? 'Contact made' : 'Contact open'}</text>
  </g>`;
};
const floatSide = (x, name, line, madeUp) => `<g transform="translate(${x} 0)">
    <rect x="6" y="4" width="388" height="308" rx="10" fill="none" stroke="var(--line)"/>
    <text x="200" y="26" text-anchor="middle" font-weight="700" font-size="16">${name}</text>
    <text x="200" y="44" text-anchor="middle" class="fpSmall">${line}</text>
    ${floatPot(20, false, !madeUp, !madeUp)}${floatPot(210, true, madeUp, !madeUp)}
  </g>`;
// larger, to the right of the table, one above the other, so the table can grow downward without scrolling (OakBarn Brewery, 2026-12-25:
// "Since there is room, Help Picture larger"; "To the right of the table, then the table can get larger without scrolling")
const floatOne = (open) => `<svg viewBox="0 0 400 318" role="img" aria-label="${open ? 'A Normally Open float contact is made when the float is floated' : 'A Normally Closed float contact is made when the float is no longer floated'}">
    ${open ? floatSide(0, 'Normally Open', 'The contact is made when the float is floated.', true) : floatSide(0, 'Normally Closed', 'The contact is made when the float is no longer floated.', false)}</svg>`;
const FLOAT_PICTURE = `<div class="floatPic floatLarge">${floatOne(true)}${floatOne(false)}</div>`;
// The note on the Pumps page (OakBarn Brewery markup, 2026-12-15), word for word with typos corrected (the ✔ column it showed is gone, 2026-12-17)
const PUMPS_NOTE = `<div class="noteRow"><div class="tabNote wideNote">
    <p>Pumps are easily imported into Skynet. The Display Name (or the BruControl name when there is none) is copied into the Label, where you can change it.
      The Label is important in Skynet, so it cannot be left blank, as it becomes part of the suggested Skynet Name. Use plain language and something
      that tells you about it in a year. The Label is usually the Voice Command as well (it can be different). Do not worry about the suggested Skynet Name.</p>
    </div></div>`;
// and on the Valves page (OakBarn Brewery, 2026-12-15: "and Valves")
const VALVES_NOTE = `<div class="noteRow"><div class="tabNote wideNote">
    <p>Valves are easily imported into Skynet. The Display Name (or the BruControl name when there is none) is copied into the Label, where you can change it.
      The Label is important in Skynet, so it cannot be left blank, as it becomes part of the suggested Skynet Name. Use plain language and something
      that tells you about it in a year. The Label is usually the Voice Command as well (it can be different). Do not worry about the suggested Skynet Name.</p>
    <p>Valve type (a must): as in the Skynet Panel, Motorized Valve Controlled By Skynet or Manual Valve (turned by hand; it keeps its Port, so it can be put back later). Its other settings are set in Skynet, on the Valve when it is clicked.</p>
    </div></div>`;
// the same note on the Heating Elements page (OakBarn Brewery, 2026-12-15: "do the same for heater elements and follow this pattern")
const HEATERS_NOTE = `<div class="noteRow"><div class="tabNote wideNote">
    <p>Electric heaters and coolers are easily imported into Skynet. The Display Name (or the BruControl name when there is none) is copied into the Label, where you can change it.
      The Label is important in Skynet, so it cannot be left blank, as it becomes part of the suggested Skynet Name. Use plain language and something
      that tells you about it in a year. The Label is usually the Voice Command as well (it can be different). Do not worry about the suggested Skynet Name.</p>
    <p>When BruControl had more than one Element on the same Port (for example a Hysteresis and a PWM), they are combined into one
      Heating Element, shown as <b>HE</b>, with a Label such as Big Mac Heating Element.</p>
    <p>How Skynet treats a Heating Element: one heating element on one Port is <b>one</b> Heating Element Device. How it heats is its
      <b>method</b>: Direct (full on or off), PWM, Duty Cycle, Hysteresis, PID, Deadband or Precise. Pick the one it starts with in the
      <b>Primary Control</b> column. That is all the Importer needs: every other method can be picked at any time in Skynet, on the Heating Element
      when it is clicked, or by a Process. A Heating Element can always be turned on and off with a click as well.</p>
    <p><b>Direction</b>, as in the Skynet Panel: <b>Heating</b> (an electric Heating Element) or <b>Cooling</b> (a freezer, glycol valve or chiller, run by Hysteresis to
      cool). A gas burner has its own page next: <b>Gas Burners</b>.</p>
    </div></div>`;
// and on the Ferment Heating and Ferment Cooling pages (OakBarn Brewery markup, 2026-12-20); PR 965 test run, item 14: the words now say
// what happens to a cooler (an On/Off output its Fermentor Control switches, not a Heating Element); Accept stays at the bottom of Interface/Ports
const FERM_NOTE = `<div class="noteRow"><div class="tabNote wideNote">
    <p>These heat or cool a fermentor. <b>Ferment Heating</b> heats (a heat wrap, heat belt or heat pad) and comes in as a Heating Element
      in Skynet. <b>Ferment Cooling</b> cools (a freezer, fridge, glycol valve or chiller); a cooler paired with a heater comes in as an
      On/Off output that its Fermentor Control switches. The Label is important in Skynet, so it cannot
      be left blank, as it becomes part of the suggested Skynet Name. Do not worry about the suggested Skynet Name.</p>
    <p>A heater and a cooler on the same probe are run together as one <b>Fermentor Control</b>: one Setpoint, heat below it, cooling
      above it, never both On (<b>Dead Band</b>). A cooler on its own is best run by <b>Hysteresis</b>, with a wide enough Offset and an
      On delay, so its compressor does not short cycle. Which fermentor each one belongs to is set in the Setup Interview.</p>
    </div></div>`;
// and on the Gas Burners page (OakBarn Brewery, 2026-12-15: gas gets its own page, like the Skynet Panel)
const BURNERS_NOTE = `<div class="noteRow"><div class="tabNote wideNote">
    <p>How Skynet treats a Gas Burner: as in the Skynet Panel, the <b>Gas Valve is the Burner</b>, with its Igniter built in. Its Gas
      Type, Igniter and Flame Out safety are set in Skynet, on the Gas Burner when it is clicked. Each one comes in as a <b>Gas Valve</b>,
      even when BruControl ran it as a Hysteresis (or another control). To keep the way BruControl ran it, pick <b>Heating Element (Gas burner)</b>
      in <b>Comes in as</b>.
      The Label is important in Skynet, so it cannot be left blank, as it becomes part of the suggested Skynet Name. Use plain language and something
      that tells you about it in a year. The Label is usually the Voice Command as well (it can be different). Do not worry about the suggested Skynet Name.</p>
    </div></div>`;
const IGNITERS_TEXT = `Every output named for an igniter or spark. Each comes in as an Electronic igniter, <b>DO@Igniter</b>, on its own Port.
      Pick the <b>Gas Burner it lights</b> (it starts on the burner named for the same vessel): it becomes that Burner's built-in Igniter, keeps
      its own Port, and sparks when the Burner turns On. Leave it at <b>Pick one…</b> if it lights none of these burners.`;
function partsPage(box) {
  const page = PART_PAGES[state.partPage ?? 0];
  const ifName = n => state.r.interfaces.find(d => d.name === n);
  const belongs = e => `<select class="pBelongs" data-i="${esc(itemKey(e))}" title="The page this item belongs to: pick another to move it there" aria-label="Belongs To">${belongsOptions(e, page.kind)}</select>`;
  // the Igniters section of the Gas Burners page (2026-12-31): its own table under the burners, each with the Gas Burner it lights
  const igPage = PART_PAGES.find(x => x.kind === 'igniter');
  let ip = null;
  const igSection = () => {
    if (page.kind !== 'burner') return '';
    const st = partState(igPage); ip = st.p;
    if (!st.found.length) return '';
    return `<div class="card igniterSection"><h3>Igniters</h3><p>${IGNITERS_TEXT}</p>
      <div class="vesWrap"><table class="itemTable partTable"><tr><th>#</th><th>BruControl name</th>${pickHeads}<th>Belongs To</th><th title="${esc(IFACE_TIP)}">Interface</th><th title="${esc(PORT_TIP)}">Port</th>${igPage.fields.map(f => `<th title="${esc(f.colHelp)}">${esc(f.name)}</th>`).join('')}${nameHeads}${noteCol(st.found) ? NOTE_HEAD : ''}</tr>
      ${st.found.map((e, i) => { const d = ip.items[itemKey(e)], a = `data-i="${esc(itemKey(e))}"`;
        return row([`${i + 1}`, esc(e.bru), ...pickCells(e), `<select class="pBelongs" data-i="${esc(itemKey(e))}" title="The page this item belongs to: pick another to move it there" aria-label="Belongs To">${belongsOptions(e, 'igniter')}</select>`,
          esc(ifName(e.device)?.id ?? e.device), esc(e.port), ...igPage.fields.map(f => fieldHtml(f, d?.[f.k], a, d)), nameCell(e), importCell(e), ...noteCells(st.found, e)], ['n', '', '', '', '', '', '', 'c', 'c']); }).join('')}
      </table></div></div>`;
  };
  const draw = () => {
    const { p, found } = partState(page);
    // no extra lines (OakBarn Brewery, 2026-12-15: "when none found, easy to add in Skynet. Take out the ability to add any extra
    // devices or widgets here except vessels"): a page lists only what was found; none found = one plain line
    if (!found.length && page.kind === 'burner' && pageItems('igniter').length) { box.innerHTML = `<div class="card"><p>No Gas Burners found.</p></div>${igSection()}`; return p; }
    if (!found.length) { box.innerHTML = `<div class="card"><p>No ${esc(page.title)} found. If you have any, they are easy to add in Skynet.</p></div>`; return p; }
    box.innerHTML = `<div class="card">${page.kind === 'pump' ? PUMPS_NOTE : page.kind === 'heater' ? HEATERS_NOTE : page.kind === 'fermheat' || page.kind === 'fermcool' ? FERM_NOTE : page.kind === 'burner' ? BURNERS_NOTE : page.kind === 'valve' ? VALVES_NOTE : `<p>Every <b>${esc(page.one)}</b> found on the ports of your Interfaces (boards), on the Tabs you are importing.
        Check each line: check its <b>Label</b> (it starts as the Display Name; untick <b>Import</b> to leave it out), and pick every detail. The ones filled in are guesses from
        the names, so change any that are wrong. Every list is the Skynet Panel's own list, with the same words. Only a box marked <i>(optional)</i> may stay at <b>Pick one…</b>. An item on the wrong page can be moved with <b>Belongs To</b>. Then <b>Accept</b>.</p>`}
      ${page.methods ? `<p><b>Primary Control:</b> how each ${esc(page.one)} is run, as in the Skynet Panel${HEAT_KINDS.includes(page.kind) || page.kind === 'burner'
        ? ': the method it starts with, the only one the Importer needs (the others can be picked at any time in Skynet; <b>Direct</b> is full on or off)'
        : ' (On/Off is always allowed as well)'}. A method that is not recommended for ${/^[aeiou]/i.test(page.one) ? 'an' : 'a'} ${esc(page.one)} says why first. Every other method is there at run time, with one click in Skynet. A cooling system (freezer, fridge or glycol chiller) must not short cycle: run it by Hysteresis with a wide enough Offset and an On delay.${page.kind === 'heater'
        ? ' With <b>Direction</b> Cooling, <b>Hysteresis</b> is marked <i>(Recommended)</i> and PWM, Duty Cycle, PID, Deadband and Precise <i>(not recommended)</i>, the same as in the Skynet Panel; picking one shows a red warning first. A heater and a cooler on the same probe are run together as one Fermentor Control: <b>Dead Band (heat and cool, 2 Ports)</b> <i>(Recommended)</i>.' : ''}</p>` : ''}
      ${page.setAll ? `<p class="setAll"><b>Set every ${esc(page.one)}:</b> ${page.setAll.map(k => { const f = page.fields.find(x => x.k === k);
        return `<label>${esc(f.name)} <select class="setAllPick" data-f="${k}" aria-label="${esc(f.name)} for every ${esc(page.one)}">${f.list.filter(([v]) => v !== 'user').map(([v, n]) => `<option value="${esc(v)}"${(p.setAll?.[k] ?? '') === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`; }).join(' ')}
        <span class="small muted">Every line follows a change here; any line can then be set differently.</span></p>` : ''}</div>
      ${found.length ? LABEL_NOTE : ''}${found.length && page.kind === 'float' ? FLOAT_NC_NOTE : ''}${page.kind === 'din' ? eoffNote(found) : ''}<div class="card${page.kind === 'float' ? ' floatRow' : ''}">${found.length ? `<div class="vesWrap"><table class="itemTable partTable"><tr><th>#</th><th>BruControl name</th>${pickHeads}<th>Belongs To</th><th title="${esc(IFACE_TIP)}">Interface</th><th title="${esc(PORT_TIP)}">Port</th>${page.fields.map(f => `<th${f.colHelp ?? f.help ? ` title="${esc(f.colHelp ?? f.help)}"` : ''}>${esc(f.name)}</th>`).join('')}${page.methods ? controlHead : ''}${nameHeads}${noteCol(found) ? NOTE_HEAD : ''}</tr>
        ${found.map((e, i) => { const d = p.items[itemKey(e)], a = `data-i="${esc(itemKey(e))}"`;
          return row([`${i + 1}`, e.generic ? `<b title="One Heating Element made of these BruControl Elements on one Port">HE</b><div class="small muted">${e.merged.map(esc).join('<br>')}</div>` : esc(e.bru), ...pickCells(e), belongs(e), esc(ifName(e.device)?.id ?? e.device), esc(e.port),
            ...page.fields.map(f => fieldHtml(f, d?.[f.k], a, d)), ...(page.methods ? [controlCell(d, a, page.kind, e)] : []), nameCell(e), importCell(e), ...noteCells(found, e)], ['n', '', '', '', '', '', '', 'c', 'c']); }).join('')}
        </table></div>` : ''}${page.kind === 'float' ? FLOAT_PICTURE : ''}</div>${igSection()}`;
    return p;
  };
  let p = draw();
  dupLabelNote(page);
  const target = t => p.items[t.dataset.i] ?? ip?.items[t.dataset.i];
  box.oninput = box.onchange = async ev => {
    if (pickInput(ev)) return;
    const t = ev.target;
    if (ev.type !== 'change' && !t.matches('input[type=text], input[type=number]')) return;
    // move an item to the page it belongs to, or fill an empty line with a free item
    // Set every valve (OakBarn Brewery, 2026-11-09: "Anytime the top is changed, all the entries follow, but then can individually be different")
    if (t.classList.contains('setAllPick')) {
      if (ev.type !== 'change') return;
      (p.setAll ??= {})[t.dataset.f] = t.value;
      for (const d of Object.values(p.items)) { d[t.dataset.f] = t.value; delete d[t.dataset.f + 'User']; }
      p = draw(); saveProgress(); return;
    }
    if (t.classList.contains('pBelongs')) {
      (state.kindOf ??= {})[t.dataset.i] = t.value;
      // PR 965 test run, item 9 (OakBarn Brewery, 2026-12-22: "Restart at Pumps with a Pop Up as nothing changes and only have to click
      // Next"; "Ok on the accept"): a move to a page already accepted is noted, and Accept on this page then starts again at the first item
      // page (Pumps) with one pop-up. Every answer is kept. A move to a page still ahead needs nothing: that page is coming anyway.
      const to = steps().findIndex(([x, i]) => x === 'parts' && PART_PAGES[i]?.kind === (t.value === 'igniter' ? 'burner' : t.value));
      if (to >= 0 && to < stepAt()) { const e = allItems().find(x => itemKey(x) === t.dataset.i); (state.movedBack ??= []).push([e ? shownName(e) : t.dataset.i, PART_PAGES[steps()[to][1]].title]); }
      p = draw(); saveProgress(); return;
    }
    const d = target(t); if (!d) return;
    if (t.classList.contains('pmControl')) {
      if (ev.type !== 'change') return;
      const k = t.value, why = whyNot(d, page.kind, k), cool = useOf(d, page.kind) === 'cool';
      // a method not recommended says why first, with a button to use it anyway (OakBarn Brewery, 2026-11-08); for cooling it is the red
      // short-cycling pop-up (2026-12-16), asked once for each line and method (one warning only)
      if (why && !(d.override ?? []).includes(k)) {
        if (!await ask(`${methodName(page.kind, k)} is not recommended for ${cool ? 'cooling' : `a ${page.one}`}`, `<p>${esc(why)}</p><p>You can still use it if you know your ${esc(cool ? 'cooling system' : page.one)} needs it.</p>`, 'Use it anyway', 'OK, leave it', cool)) { t.value = controlOf(d); return; }
        (d.override ??= []).push(k);
      }
      d.primary = k; d.methods = k === 'onoff' ? ['onoff'] : ['onoff', k];
      if (HEAT_KINDS.includes(page.kind) || page.kind === 'burner') d.onoffOnly = k === 'onoff';
      saveProgress(); return;
    }
    const f = t.dataset?.f; if (!f) return;
    d[f] = t.value;
    // Comes in as (2026-12-19): the item is made again, so its Skynet Name shows DO@Valve_Sgas or DO@H_Element at once
    if ((page.kind === 'burner' || page.kind === 'gchiller') && f === 'as') {
      if (ev.type !== 'change') return;
      // Duty Cycle switches a compressor in short windows: the red short-cycling pop-up first, once (Rule 6.19, 2026-12-16)
      if (page.kind === 'gchiller' && methodWhy(t.value, 'cool') && !(d.override ?? []).includes(t.value)) {
        if (!await ask(`${methodName('fermcool', t.value)} is not recommended for cooling`, `<p>${esc(methodWhy(t.value, 'cool'))}</p><p>You can still use it if you know your cooling system needs it.</p>`, 'Use it anyway', 'OK, leave it', true)) { d[f] = 'onoff'; t.value = 'onoff'; saveProgress(); return; }
        (d.override ??= []).push(t.value);
      }
      saveProgress(); return goStep(stepAt());
    }
    // a Direction change redraws the Primary Control marks (Cooling: Hysteresis Recommended, 2026-12-16); a method now not recommended
    // for cooling asks once, on the red pop-up
    if (page.kind === 'heater' && f === 'source') {
      if (ev.type !== 'change') return;
      const k = controlOf(d), why = whyNot(d, page.kind, k);
      if (why && !(d.override ?? []).includes(k)) {
        if (await ask(`${methodName(page.kind, k)} is not recommended for cooling`, `<p>${esc(why)}</p><p>Keep it only if you know your cooling system needs it.</p>`, `Keep ${methodName(page.kind, k)}`, 'Use Hysteresis', true)) (d.override ??= []).push(k);
        else { d.primary = 'hysteresis'; d.methods = ['onoff', 'hysteresis']; d.onoffOnly = false; }
      }
      p = draw(); saveProgress(); return;
    }
    // a pump model made for one voltage fills in its Power
    if (page.kind === 'pump' && f === 'model' && onePower(t.value)) { d.power = onePower(t.value); p = draw(); saveProgress(); return; }
    // a type that needs a box (Rule 18.33) makes it mandatory, one that does not greys it; the line goes straight to the first
    // blank box it now needs (a Tilt to its Color, a Hall effect meter to its Pulses)
    const needs = page.fields.filter(x => x.need);
    if (needs.length && !needs.some(x => x.k === f)) {
      const key = t.dataset.x != null ? `[data-x="${t.dataset.x}"]` : `[data-i="${CSS.escape(t.dataset.i)}"]`;
      p = draw(); saveProgress();
      const c = needs.map(x => box.querySelector(`[data-f="${x.k}"]${key}`)).find(c => c && !c.disabled && c.dataset.blank && !String(c.value).trim());
      if (c) c.focus();
      return;
    }
    if (t.tagName === 'SELECT' && (t.value === 'user' || t.nextElementSibling?.classList.contains('pfUser'))) p = draw();      // User defined: its words box
    saveProgress();
  };
  // leaving a mandatory box blank (a Tilt's Color, the Pulses of a Hall effect meter ..., Rule 18.33): a pop-up says so, then back to that box
  box.onfocusout = async ev => {
    const t = ev.target;
    if (!t?.dataset?.blank || !t.isConnected || t.disabled || String(t.value).trim() || $('#ask').open || !document.hasFocus()) return;      // not when the window itself loses the focus
    await ask(t.dataset.f === 'color' ? 'Pick a Color' : 'This box is needed', `<p>${esc(t.dataset.blank)}</p><p>Fill it in, or leave the page with Back.</p>`, 'OK', null);
    if (t.isConnected) t.focus();
  };
  watchBlanks(box);
  state.movedBack = null;      // only the moves made on this page, this time
  state.accept = async () => {      // first row: every Label filled in
    if (!noBlanks(box)) return;
    const moved = state.movedBack ?? []; state.movedBack = null;
    if (!moved.length) return forward();
    await bluePop('Back to the first item page', `<p>${moved.map(([n, pg]) => `<b>${esc(n)}</b> was moved to <b>${esc(pg)}</b>`).join(', ')}, a page you have already accepted.</p>
      <p>The Importer starts again at <b>${esc(stepName(steps().find(([x]) => x === 'parts')))}</b>, so you see ${moved.length === 1 ? 'it' : 'them'} on ${moved.length === 1 ? 'its' : 'their'} page. Nothing you picked is lost: on each page just press <b>Accept</b>.</p>`);
    goStep(steps().findIndex(([x]) => x === 'parts'));
  };
}
// PR 965 test run, item 11 (OakBarn Brewery, 2026-12-22: "We could leave it for the end with a Blue Pop Up for 7 seconds that it will be
// fixed later"; "Maybe the Popup when the Dialog loads saying fix here or later"): an item page
// that has two items with the same Label shows a blue note for 7 seconds the first time it opens. Accept is not held: the Voice Commands
// table in Skynet settles them (Rule 15.5). A Future Use item counts too.
function dupLabelNote(page) {
  if (state.voiceUse !== true || (state.dupShown ??= {})[page.kind]) return;      // only with Voice Commands Yes; the suggested name is made regardless (2026-12-28)
  const { found } = partState(page), seen = new Map();
  for (const e of found) { if (skipOf(e)) continue; const l = String(labelOf(e) ?? '').trim(), k = l.toLowerCase(); if (k) seen.set(k, [...(seen.get(k) ?? []), l]); }
  const dups = [...seen.values()].filter(v => v.length > 1).map(v => v[0]);
  if (!dups.length) return;
  state.dupShown[page.kind] = true; saveProgress();
  const words = dups.length === 1 ? `${dups[0]} is duplicated.` : `${dups.slice(0, -1).join(', ')} and ${dups.at(-1)} are duplicated.`;
  let n = $('#dupNote'); if (!n) { n = document.createElement('div'); n.id = 'dupNote'; n.setAttribute('role', 'status'); document.body.append(n); }
  // OakBarn Brewery, 2026-12-28: "Just say that they are Duplicated and that a suggested Voice Command will be created (and only if they said
  // Yes to Voice Commands ...). The suggested name will be created regardless of their answer"
  n.textContent = `${words} A suggested Voice Command will be created for each one.`;
  n.classList.add('show'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('show'), 7000);
}
// what the item pages send to the Schema: per kind, each found item by its Skynet name with its details, and the empty slots
function partsToSave() {
  if (!state.parts || !state.r) return {};
  const out = {};
  for (const page of PART_PAGES) {
    const p = state.parts[page.kind]; if (!p) continue;
    const items = pageItems(page.kind).map(e => ({ name: e.name, ...p.items[itemKey(e)] }));
    out[page.kind] = { count: items.length, items, extras: [] };      // no extra lines any more (2026-12-15)
  }
  return out;
}
// ---- The order of the small steps on page 5 (OakBarn Brewery, 2026-11-08): the Interfaces, the IDs, the Tabs, the Widget pages,
// the items on each Interface, the item pages, the Vessels and the summary. Back and Next (Accept) walk them.
// Two rows (OakBarn Brewery markup, 2026-12-15): the first row is what the simple import into Skynet needs, so its Labels must be
// filled in; the second row starts with the Skip page, and each of its pages can be skipped to the Summary. "Note the order of the
// dialogs": Interfaces, IDs, Widgets, Assign, the item pages (Vessels after Floats), Graphs, Other items, Interface/Ports; then Skip,
// Tabs, Inspectors, Switches, Timers, Alarms, Summary.
// A category with nothing found is skipped, Next goes straight past it with nothing asked (OakBarn Brewery, 2026-12-15: "In the importer,
// if none are found in a category skip and go to next dialog without asking"); the Summary lists them. The page you are on stays, even
// when Belongs To just moved its last item away. Vessels stays (➕ Add a vessel).
const emptyKinds = () => (state.r ? PART_PAGES.map(p => p.kind).filter(k => !pageItems(k).length) : []);
function steps() {
  const wp = state.r ? widgetPages() : [], pg = k => ['parts', PART_PAGES.findIndex(p => p.kind === k)];
  const empty = new Set(emptyKinds()), here = k => state.sub5 === 'parts' && PART_PAGES[state.partPage ?? 0]?.kind === k;
  // the Igniters are a section of the Gas Burners page (OakBarn Brewery, 2026-12-31: "Maybe add the ignitors here in their own section as
  // they go with the valves"), not a page of their own: that page shows when it has burners or igniters
  const kinds = PART_PAGES.map(p => p.kind).filter(k => k !== 'other' && k !== 'igniter');
  if (!empty.has('igniter')) empty.delete('burner');
  const parts = kinds.flatMap(k => [...(k === 'ph' ? [['vessels']] : []), ...(empty.has(k) && !here(k) ? [] : [pg(k)])]);
  const assign = !empty.has('other') || state.sub5 === 'assign' ? [['assign']] : [];
  const graphs = wp.includes('Graphs') ? [['widgets', wp.indexOf('Graphs') + 1]] : state.sub5 === 'graphs' ? [['graphs']] : [];
  // the Skynet page ends the Importer (OakBarn Brewery markup, 2026-12-16: "Skynet" after Interface/Ports; "all of the skipped Dialogs
  // need to go into a sandbox as we will use them later in Skynet or a separate program to transfer the BruControl Workspaces and Scripts
  // to Skynet"): the second row (Skip, Tabs, Inspectors, Switches, Timers, Alarms, Summary) is no longer walked. Their code stays for that
  // later use (Skynet_Private Sandbox/Importer/Later_Pages.md); what they would have set keeps the Importer's first guesses
  // Review (OakBarn Brewery, 2026-12-21: "after this dialog [Assign] we need to list all the Devices found with their assigned category
  // for a user to look over and re assign as needed"): every Device on a Port, always shown, right after Assign
  const review = (state.r?.portItems ?? []).length ? [['review']] : [];
  return [['if'], ['id'], ['widgets', 0], ...assign, ...review, ...parts, ...graphs, ...(empty.has('other') && !here('other') ? [] : [pg('other')]), ['items'], ['skynet']];      // the Voice Commands page is in Skynet now (Rule 15.5)
}
const skippable = () => false;
const stepAt = () => steps().findIndex(([s, i]) => s === state.sub5 && (i == null || i === (s === 'parts' ? state.partPage ?? 0 : state.wPage ?? 0)));
// go to a step; when a Label or a Show box changed since the last convert, the names are made again first
function goStep(n) {
  const l = steps(); if (n < 0) return show(4);
  if (state.sub5 === 'voices' && state.voicesBad && n > stepAt()) return;      // no way past the Voice Commands page while a row is red
  if (n > stepAt() && state.blankCheck?.().length) return;      // nor past a page with a box still blank
  const [s, i] = l[Math.min(l.length - 1, n)];
  if (s === 'parts') state.partPage = i;
  if (s === 'widgets') state.wPage = i;
  const sig = JSON.stringify(picksSent());
  if (sig !== state.sentSig && ['items', 'parts', 'vessels', 'sum', 'skynet'].includes(s)) return convert({ to: s });
  sub5(s);
}
const forward = () => goStep(stepAt() + 1);
// The small steps of Boards and Tabs, at the top of the page, to jump to (OakBarn Brewery, 2026-11-08): any step already reached
const stepName = ([s, i]) => s === 'if' ? 'Interfaces' : s === 'id' ? 'IDs' : s === 'tabs' ? 'Tabs' : s === 'widgets' ? (i ? pageWord(widgetPages()[i - 1]) : 'Widgets')
  : s === 'items' ? 'Interface/Ports' : s === 'parts' ? PART_PAGES[i].title : s === 'vessels' ? 'Vessels' : s === 'assign' ? 'Assign' : s === 'review' ? 'Review' : s === 'skip' ? 'Skip'
  : s === 'graphs' ? pageWord('Graphs') : s === 'skynet' ? 'Skynet' : s === 'voices' ? 'Voice Commands' : 'Summary';
function drawJump5() {
  const nav = $('#jump5'); if (!nav) return;
  if (state.sub5 === 'busy' || !state.r) { nav.innerHTML = ''; return; }
  const at = stepAt(); state.max5 = Math.max(state.max5 ?? 0, at);
  const l = steps();
  // blue = a page you have already reached (click to go back to it), plain = not reached yet (OakBarn Brewery, 2026-12-15)
  const link = (st, n) => n === at ? `<b class="now" title="The page you are on">${esc(stepName(st))}</b>`
    : n <= state.max5 ? `<a href="#" data-n="${n}" title="Already reached: click to go to this page">${esc(stepName(st))}</a>` : `<span class="muted" title="Not reached yet: use Next to get here">${esc(stepName(st))}</span>`;
  nav.title = 'Blue pages are ones you have already reached: click one to go back to it. Plain pages are not reached yet.';
  nav.innerHTML = `<div class="jumpRow">${l.map((st, n) => link(st, n)).join('')}</div>`;
}
$('#jump5').onclick = e => { const a = e.target.closest('a[data-n]'); if (!a) return; e.preventDefault(); goStep(Number(a.dataset.n)); };
// ESP32 boards: WROOM or WROVER (OakBarn Brewery, 2026-12-17: "a warning about ports 16 and 17 and WROOM?", and his markup of the ID page:
// "the WROOM and WROVER in the LEFT Explanations if ESP_32 Are the type of any of the BruControl Interfaces"). Shown on the Interfaces page
// and in the left box of the ID page. A board that already ran a Device on GPIO16 or GPIO17 in BruControl is a WROOM (module WROOM).
// The ESP32 Module drop-down on the ID page (OakBarn Brewery, 2026-12-20: "add a ddlb for WROOM or WROVER and set WROOM For any know one
// (used port 16 or 17 in BruControl. If Not used Unkown"): Unsure (Not Known) (one warning on GPIO16 / GPIO17 in Skynet), WROOM (no warning) or WROVER
// (GPIO16 and GPIO17 not offered), the same three as the Panel's Interface (boards.js). It starts on WROOM for a board that ran a Device on GPIO16 or GPIO17 in BruControl, else on Unsure (Not Known).
// the Interface Connection list (coordinator, 2026-12-24): BruControl's file says only "TCP" or "Serial", so the Connection Skynet picked
// (Ethernet on a Mega, Grand Central, Due or Uno; WiFi on an ESP32, ESP8266 or Feather M0) is shown in a list of that board's choices
const linkOfIf = d => (state.ifLinks ?? {})[d.name] ?? d.link ?? '';
const LINK_TIP = 'How this board connects to the Brain in Skynet. The file only says TCP (network) or Serial (USB), so Skynet picked one from the board. Change it if your board uses the other.';
function linkCell(d) {
  if (!(d.links ?? []).length) return esc(d.connection || '');
  const v = linkOfIf(d);
  return `<select class="ifLink" data-name="${esc(d.name)}" title="${esc(LINK_TIP)}" aria-label="Connection for ${esc(d.name)}">${d.links.map(([k, l]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${d.connection && !/^Serial/.test(d.connection) ? `<div class="small greyId">${esc(d.connection.replace(/^TCP: /, ''))}</div>` : ''}`;
}
const moduleOfIf = d => d.board !== 'esp32' ? '' : (state.ifModules ?? {})[d.name] ?? (d.module === 'WROOM' ? 'WROOM' : '');
const moduleOfIfSafe = d => { const m = moduleOfIf(d); return m === 'WROVER' && d.module === 'WROOM' ? 'WROOM' : m; };      // a board that ran GPIO 16/17 is never WROVER
// PR 965 test run, item 5 (OakBarn Brewery, 2026-12-22: "WROOM or WROVER DDLB?"; "Unsure (Not Known) and the method look at the chip with
// a Graphic of which chip"; "Both"): the ESP32 Module drop-down is on the Interfaces page too (one answer per board, shared with the ID
// page), with a Skynet drawing of where to look. The paragraphs that named each board are gone. A board that ran a Device on GPIO16 or
// GPIO17 in BruControl must be a WROOM, so WROVER is not offered for it (it would leave those Devices on Ports that can't be used).
// OakBarn Brewery, 2026-12-24 ("graphics not updated"): the two Skynet board drawings he approved for Help 206 (PR 973), side by side,
// not the older flat drawing. The Importer serves them from media/help_pictures.
const ESP32_CHIP_PICTURE = `<div class="esp32Pics" role="group" aria-label="Two ESP32 boards: read WROOM or WROVER on the metal cover of the module">
  <img src="/media/help_pictures/ESP32_WROOM_Board.svg" alt="WROOM: Ports 16 and 17 are safe to use" width="720" height="460">
  <img src="/media/help_pictures/ESP32_WROVER_Board.svg" alt="WROVER: never use Ports 16 and 17" width="720" height="460"></div>`;
const ranOn1617 = d => d.module === 'WROOM';
const moduleSelect = d => d.board !== 'esp32' ? '' : `<select class="ifModule" data-name="${esc(d.name)}" title="${esc(MODULE_TIP)}" aria-label="ESP32 Module for ${esc(d.name)}">${ESP32_MODULES.map(([v, t]) =>
  `<option value="${v}"${moduleOfIfSafe(d) === v ? ' selected' : ''}${v === 'WROVER' && ranOn1617(d) ? ' disabled title="Not possible: this board ran a Device on GPIO\u00a016 or GPIO\u00a017 in BruControl, so it is a WROOM"' : ''}>${t}</option>`).join('')}</select>`;
function esp32Note(list, here = 'if', pics = true) {
  if (!list.some(d => d.board === 'esp32')) return '';
  return `<div class="tabNote esp32Note${here === 'if' ? ' ifNote' : ''}"><div class="esp32Words"><p><b>ESP32 boards: WROOM or WROVER?</b> Look at the chip: the name is printed on the metal cover of the module.</p>
    <ul><li><b>WROOM</b>: GPIO\u00a016 and GPIO\u00a017 are normal Ports, safe to use. No warning.</li>
      <li><b>WROVER</b>: inside the module, GPIO\u00a016 and GPIO\u00a017 run its extra memory (PSRAM), so Skynet keeps them off the Port lists.</li>
      <li><b>Unsure (Not Known)</b>: one warning when you put a Device on GPIO\u00a016 or GPIO\u00a017 in Skynet, to check the chip first.</li></ul>
    <p class="small">${ESP32_WROOM_WORDS}</p></div>
    ${pics ? ESP32_CHIP_PICTURE : ''}</div>`;
}
// the line under the ESP32 list, the same on the Interfaces page and the ID page (OakBarn Brewery, 2026-12-24, his words; "it is not
// mandatory as they will get a warning if they try to use GPIO 17 or 16")
const ESP32_WROOM_WORDS = 'An ESP32 board that already ran an Element on GPIO\u00a016 or GPIO\u00a017 in BruControl is a WROOM version and is marked as such. '
  + 'For any other ESP32 board, look at the chip on the board and set it here. It isn\'t a must: left on Unsure, Skynet warns you if you put a Device on GPIO\u00a016 or GPIO\u00a017.';
const stepTitle = which => which === 'if' ? 'The Interfaces (boards) we found' : which === 'id' ? 'The ID column: new in Skynet' : which === 'tabs' ? 'Your Tabs (workspaces)'
  : which === 'widgets' ? ((state.wPage ?? 0) ? `${widgetPages()[state.wPage - 1] === 'Inspectors' ? 'BruControl Inspectors' : widgetPages()[state.wPage - 1] === 'Graphs' ? 'Your Graphs (Charts)' : `Your Widgets: ${widgetPages()[state.wPage - 1]}`} (${state.wPage} of ${widgetPages().length})` : 'Your Widgets (BruControl Application Elements)')
  : which === 'vessels' ? 'Your vessels' : which === 'items' ? 'Interface/Ports: the items on each Interface' : which === 'assign' ? 'Assign: the items Skynet did not know'
  : which === 'review' ? 'Review: every Device and its category'
  : which === 'skip' ? 'Skip' : which === 'skynet' ? 'Skynet' : which === 'voices' ? 'Voice Commands: what you say to Alexa, Google Home or Siri' : which === 'graphs' ? 'Your Graphs (Charts)' : which === 'sum' ? 'Summary'
  : which === 'parts' ? (() => { const l = steps().filter(([x]) => x === 'parts'), n = l.findIndex(([, i]) => i === (state.partPage ?? 0)); return `Your ${PART_PAGES[state.partPage ?? 0].title} (${n + 1} of ${l.length})`; })() : 'Boards and Tabs';
function sub5(which) {
  $('#convBody').oninput = null; $('#convBody').onchange = null;
  state.sub5 = which; state.voicesBad = false; state.blankCheck = null; for (const t of document.querySelectorAll('.fillRedFirst')) t.hidden = true; for (const id of ['#next5', '#next5a']) { const b = $(id); if (b) b.textContent = b.textContent.replace(/^⛔\s*/, ''); }      // a new page shows the box and the ⛔ only if its own check stops Accept
  for (const id of ['#next5', '#next5a']) $(id).disabled = false;
  document.body.classList.toggle('wideStep', ['vessels', 'parts', 'items', 'widgets', 'assign', 'review', 'voices'].includes(which));      // the wide tables get the whole window
  // the page's own Back and Next walk the small steps; on the ID step Next is Accept
  for (const id of ['#next5', '#next5a']) { $(id).classList.toggle('hidden', which === 'busy'); $(id).textContent = which === 'sum' ? 'Export ▶' : ACCEPTS.includes(which) && !NEXT_ONLY.includes(which) && !(which === 'widgets' && (!(state.wPage ?? 0) || widgetPages()[state.wPage - 1] === 'Inspectors')) ? 'Accept ▶' : 'Next ▶'; }      // the first Widgets page only informs, and the Inspectors page may be skipped: Next
  // Skip ▶ (OakBarn Brewery markup, 2026-12-15: "All the Dialogs on the second line get a Skip button except Summary where the skip
  // ends at"): goes straight to the Summary; the answers given so far are kept, and the pages skipped keep their first guesses
  const sk = $('#skip5a'); sk.classList.toggle('hidden', which === 'busy' || !skippable());
  sk.title = 'Skip the rest of these pages and go to the Summary';
  sk.onclick = () => goStep(steps().findIndex(([x]) => x === 'sum'));
  $('#next5a').classList.toggle('hidden', which === 'busy' || which === 'items');      // the items page: Accept at the bottom, after the Labels
  $('#step5 h1').textContent = stepTitle(which);
  drawJump5(); pageTools();
  if (which === 'busy') return;
  saveProgress();
  setTimeout(focusLabel);      // after the page is drawn: its first Label has the focus
  const r = state.r, box = $('#convBody');
  if (which === 'if') {
    // the Import box: every Interface starts ticked, one with no items too (OakBarn Brewery, 2026-12-29: "They should be as they are
    // connected and ready to deploy even if they currently have no function ... so we should just set the default to import"); any can be changed.
    // The Interfaces are all settled here, at the start (the summary no longer asks about them).
    state.keepIfs ??= new Set(r.interfaces.map(d => d.name));
    const espIf = r.interfaces.some(d => d.board === 'esp32');
    // the chip pictures stand beside the table and its words, so the page fits the window (OakBarn Brewery, 2026-12-25: no scrolling)
    box.innerHTML = `<div class="card${espIf ? ' ifCard' : ''}"><div class="ifLeft"><p>These are the Interfaces (boards) in your BruControl config file. Every Interface starts
      <b>ticked</b> to import, even one with no items: it is connected and ready for your own reasons. You can tick or untick any of them: an unticked Interface is not imported,
      with its items. The <b>ID</b> column is new in Skynet and is explained on the next page.</p>
      <table class="ifTable"><tr><th title="${esc(BRU_IFACE_TIP)}">Interface</th><th title="${esc(ID_TIP)}">ID</th><th>Items</th><th>Interface Type</th><th>Interface Connection</th><th>Enabled</th><th>Import</th>${r.interfaces.some(d => d.board === 'esp32') ? `<th title="${esc(MODULE_TIP)}">ESP32 Module</th>` : ''}</tr>
      ${r.interfaces.map(d => row([esc(d.name), `<span class="greyId">${esc(d.id)}</span>`, d.items, esc(d.typeName || ''), linkCell(d), d.enabled ? '✓' : '✗',
        `<input type="checkbox" class="keepIf" data-name="${esc(d.name)}"${state.keepIfs.has(d.name) ? ' checked' : ''} title="Ticked: this Interface (board) is imported with its items. Unticked: it is left out." aria-label="Import ${esc(d.name)}">`, ...(r.interfaces.some(x => x.board === 'esp32') ? [moduleSelect(d)] : [])], ['', '', 'n', '', '', 'c', 'c', ''])).join('')}</table>
      ${esp32Note(r.interfaces, 'if', false)}</div>${espIf ? `<div class="esp32PicCol">${ESP32_CHIP_PICTURE}</div>` : ''}</div>`;
    state.ifModules ??= {};
    box.onchange = e => {
      if (e.target.classList.contains('keepIf')) { if (e.target.checked) state.keepIfs.add(e.target.dataset.name); else state.keepIfs.delete(e.target.dataset.name); saveProgress(); }
      if (e.target.classList.contains('ifModule')) { state.ifModules[e.target.dataset.name] = e.target.value; saveProgress(); }
      if (e.target.classList.contains('ifLink')) { (state.ifLinks ??= {})[e.target.dataset.name] = e.target.value; saveProgress(); }
    };
    return;
  }
  if (which === 'id') {
    // the Skynet Interface Name column (OakBarn Brewery markup, 2026-12-17): the name the Interface has in the Skynet Panel; one called
    // BruControl starts as its ID + _Skynet ("BruControl if found changed to the ID + _Skynet"), as the Panel never shows that word (Rule 11.3)
    state.ifNames ??= {};
    state.ifModules ??= {};
    const on = r.interfaces.filter(d => ifOn(d.name)), nameOf = d => state.ifNames[d.name] ?? skynetIfaceName(d.name, (state.ids ?? {})[d.name] || d.id);
    const espOn = on.some(d => d.board === 'esp32'), modCell = moduleSelect;
    box.innerHTML = `<div class="cards two idCards"><div class="card"><table class="ifTable"><tr><th title="${esc(BRU_IFACE_TIP)}">Interface</th><th title="${esc(ID_TIP)}">ID</th><th>Skynet Interface Name</th>${espOn ? `<th title="${esc(MODULE_TIP)}">ESP32 Module</th>` : ''}</tr>
      ${on.map(d => row([esc(d.name), `<input class="ifId" data-name="${esc(d.name)}" value="${esc(d.id)}" maxlength="4" size="5" spellcheck="false" title="Up to 4 letters or numbers, starting with a letter; 2 is best. Once the Schema is saved it never changes." aria-label="ID for ${esc(d.name)}">`,
        `<input class="ifName" data-name="${esc(d.name)}" value="${esc(nameOf(d))}" maxlength="40" size="22" spellcheck="false" title="The name this Interface (board) has in the Skynet Panel. You may change it." aria-label="Skynet Interface Name for ${esc(d.name)}">`, ...(espOn ? [modCell(d)] : [])])).join('')}</table>
      <p class="small" id="idNote"></p>${esp32Note(on, 'id', false)}</div>
      <div class="card idHelp"><p><b>The ID column is something new in Skynet.</b> Skynet gives every Interface (board) a short <b>ID</b> of up to
        four letters or numbers. The ID becomes the first part of the <b>suggested Skynet name</b> of every Device on that board, so you can tell at a
        glance which board a Device is wired to.</p>
        <p>The suggested Skynet name is always unique, and it is built from five parts, with one <code>_</code> between them:</p>
        <ol><li><b>Interface ID</b>: the board, for example <code>MP</code> for Main Panel.</li>
          <li><b>Port</b>: the pin it is wired to, for example <code>45</code> or <code>A0</code>.</li>
          <li><b>Type ID</b>: what kind of Device it is, for example <code>DO</code> (a digital output), <code>H_Element</code> (a Heating Element), <code>10KNTC</code> (a probe).</li>
          <li><b>Label</b>: your own name for it, the BruControl Display Name. A space becomes <code>~</code>, so <i>Mash Tun</i> is <code>Mash~Tun</code>.</li>
          <li><b>Tab ID</b>: the ID of the Tab (old Workspace) it is on, for example <code>BD</code> for the Brew Day Tab.</li></ol>
        <!-- OakBarn Brewery's own text for this page, 2026-12-28 (his picture; typing slips corrected) -->
        <p>Each Port has only one Device, so two suggested names can never come out the same.</p>
        <p>For example <code>MP_25_DO@Pump_Pump~1_BD</code> is a Pump wired to the MP (Main Panel) Interface, wired to Port 25, with a Label of
        Pump 1, on the BD (Brew Day) Tab. And if you need to type that in a Process (BruControl Script), simply typing <code>MP_25</code> pops up
        the whole name. And the name is dynamic: if you move a Device to a different Tab, the Tab ID in the name changes, so you can generally
        find a Device or Widget by its name.</p>
        <p>And Skynet actually tracks Devices and Widgets by a hidden key. Names are really a display item and how you interact with Skynet, so
        name changes do not affect Skynet operations. Name changes were very difficult, if not impossible, in BruControl.</p>
        <p>As an aside, changing the type of Interface connection in BruControl was not allowed. You could not switch from USB to WiFi or
        Ethernet, or the other way. You can in Skynet.</p>
        <p><b>The Importer chose these IDs for you.</b> You may change them now: up to four letters or numbers, starting with a letter, but <b>two
        are preferred</b>, because a short ID keeps every name short. Each ID must be different. Accept them, or change them and then Accept,
        before going on. An Admin can change an ID later. Type IDs are set, in fairly plain, understandable language. The Label is for you to put
        what you want. Tab IDs work the same way as Interface IDs.</p>
        <p>And something to be aware of: API calls and Puts from external programs like Node-RED should be made with the Voice Command rather
        than a Device name. Voice Commands generally do not change once set, while Device names in Skynet are dynamic. And as at any time, if you
        change what ties an API to Skynet, it will break that link. And because the BeerXML import, CSV exports of Graphs and Voice Commands are
        built in, there is less need for the API.</p></div>
      </div>
`;      // no WROOM / WROVER pictures here: they are on the Interfaces page just before (OakBarn Brewery, 2026-12-28: "get rid of the graphic as they are on the previous dialog")
    const check = () => {
      const vals = [...box.querySelectorAll('.ifId')].map(i => i.value.trim().toUpperCase());
      const bad = vals.some(v => !ID_RE.test(v)), dup = new Set(vals).size !== vals.length, long = vals.some(v => v.length > 2);
      const nms = [...box.querySelectorAll('.ifName')].map(i => i.value.trim());
      const nameBad = nms.map((n, k) => !n ? 'Give every Interface a Skynet Interface Name.' : /[<>:"/\\|?*]/.test(n) ? `The Skynet Interface Name "${esc(n)}" can't have < > : " / \\ | ? or * in it.`
        : nms.some((o, j) => j !== k && o.toLowerCase() === n.toLowerCase()) ? `Two Interfaces can't both be called ${esc(n)}.` : '').find(Boolean);
      $('#idNote').innerHTML = bad ? `<span class="note">Use ${ID_RULE}, no spaces.</span>` : dup ? '<span class="note">Each ID must be different.</span>'
        : nameBad ? `<span class="note">${nameBad}</span>` : long ? 'An ID longer than 2 characters is allowed; 2 keep the names shorter.' : '';
      for (const id of ['#next5', '#next5a']) $(id).disabled = bad || dup || !!nameBad;
    };
    box.oninput = e => {
      if (e.target.classList.contains('ifId')) {
        e.target.value = e.target.value.toUpperCase();
        // a name still on its first guess follows a new ID (BR_Skynet becomes MB_Skynet)
        const nm = box.querySelector(`.ifName[data-name="${CSS.escape(e.target.dataset.name)}"]`);
        if (nm && !(e.target.dataset.name in state.ifNames)) nm.value = skynetIfaceName(e.target.dataset.name, e.target.value);
      }
      if (e.target.classList.contains('ifName')) { state.ifNames[e.target.dataset.name] = e.target.value; saveProgress(); }
      if (e.target.classList.contains('ifModule')) { state.ifModules[e.target.dataset.name] = e.target.value; saveProgress(); }
      check();
    };
    check();
    state.accept = () => {
      const ids = {}; let changed = false;
      for (const i of box.querySelectorAll('.ifId')) { const v = i.value.trim().toUpperCase(); ids[i.dataset.name] = v; if (v !== r.interfaces.find(d => d.name === i.dataset.name)?.id) changed = true; }
      for (const i of box.querySelectorAll('.ifName')) state.ifNames[i.dataset.name] = i.value.trim();
      for (const i of box.querySelectorAll('.ifModule')) state.ifModules[i.dataset.name] = i.value;
      state.wPage = 0;      // the next page is Widgets (the page order of 2026-12-15)
      if (changed) { state.ids = ids; convert({ to: 'widgets' }); } else sub5('widgets');
    };
    return;
  }
  if (which === 'tabs') {
    box.innerHTML = tabsHtml(r);
    box.onchange = () => { state.keepTabs = new Set([...box.querySelectorAll('.keepTab:checked')].map(c => c.dataset.name)); saveProgress(); };
    state.accept = () => { state.keepTabs = new Set([...box.querySelectorAll('.keepTab:checked')].map(c => c.dataset.name)); state.wPage = 0; forward(); };
    return;
  }
  if (which === 'items') {
    box.innerHTML = itemsHtml(r);
    bluePop('Interface/Ports: a Final Review', ITEMS_POP.map(t => `<p>${t}</p>`).join(''));      // each time the page is entered
    state.itemPicks ??= {};
    box.oninput = pickInput;
    // the Import tick moves an item between its board's table and the Do Not Import section (item 13): the page again, where it was
    box.onchange = ev => { pickInput(ev); if (ev.target.classList?.contains('itemImport')) { const y = window.scrollY; box.innerHTML = itemsHtml(r); window.scrollTo(0, y); } };
    // Accept: no Label may be blank (on the Tabs being imported); then the names are made again with the Labels
    watchBlanks(box);
    state.accept = () => { if (noBlanks(box)) forward(); };
    return;
  }
  if (which === 'widgets') { widgetsPage(box); return; }
  // Assign (OakBarn Brewery markup, 2026-12-15: "The assign are the other items but I only want # BruControl name, Display Name and
  // Belongs To, on the assign dialog so that the categories are set by the user for ones it did not know")
  if (which === 'assign') {
    const list = pageItems('other');
    // the note beside the table (OakBarn Brewery markup, 2026-12-15), typos corrected; the list is the pages an item can belong on
    const pages = PART_PAGES.filter(pg => pg.kind !== 'other');
    const note = `<div class="tabNote"><p>When you change <b>Belongs To</b> to a different category, the item leaves here and jumps to that list
        immediately. Sometimes something like a valve or a pump is listed here when it should be on a different list:</p>
      <ol>${pages.map(pg => `<li>${esc(pg.title)}</li>`).join('')}</ol>
      <p>Notice that Vessels are not on the list. BruControl had nothing that could match that.</p>
      <p>If an item does not match one of the categories above, leave it as Other items.</p></div>`;
    box.innerHTML = `<div class="card"><p>These items are on your Interface Ports, but Skynet could not tell from their names what they are. Pick the
        page each one <b>Belongs To</b>, and it is asked about there. Leave one on <b>Other items</b> when none fits. Tick <b>Do Not Import</b>
        to leave an item out of the import altogether.</p>
      <div class="tabRow">${list.length ? `<table class="itemTable"><tr><th>#</th><th>BruControl name</th><th>BruControl Display Name</th><th>Belongs To</th><th class="tickHead" title="Ticked: this item is left out of the import altogether">Do Not Import</th>${noteCol(list, false) ? NOTE_HEAD : ''}</tr>
      ${list.map((e, n) => row([`${n + 1}`, esc(e.bru), e.noDisplay ? `<span class="noDisplay">${esc(e.bru)}</span>` : esc(shownName(e)),
        `<select class="pBelongs" data-i="${esc(itemKey(e))}" title="The page this item belongs to: it moves there as soon as you pick it" aria-label="Belongs To">${belongsOptions(e, 'other')}</select>`,
        `<input type="checkbox" class="noImport" data-item="${esc(itemKey(e))}"${skipOf(e) ? ' checked' : ''} title="Ticked: this item is not imported" aria-label="Do not import ${esc(e.bru)}">`, ...noteCells(list, e, false)], ['n', '', '', '', 'c'])).join('')}</table>`
        : '<p>Skynet knew every item. Press <b>Next</b>.</p>'}${note}</div></div>`;
    box.onchange = e => {
      const t = e.target;
      // Do Not Import (OakBarn Brewery markup, 2026-12-15): the same as unticking Import on the item's page
      // the Label stays the Display Name (2026-12-31: it was left blank, so an item ticked back in had no Label)
      if (t.classList.contains('noImport')) {
        state.itemPicks ??= {}; const x = allItems().find(y => itemKey(y) === t.dataset.item);
        const p = state.itemPicks[t.dataset.item] ??= { label: x ? shownName(x) : '' };
        p.skip = t.checked; if (t.checked) p.from = 'assign'; else delete p.from;
        saveProgress(); return;
      }
      if (!t.classList.contains('pBelongs')) return;
      (state.kindOf ??= {})[t.dataset.i] = t.value; saveProgress(); sub5('assign');      // it leaves this list at once
    };
    state.accept = forward;
    return;
  }
  if (which === 'review') { reviewPage(box); return; }
  // the Skip page (OakBarn Brewery markup, 2026-12-15: "Create a SKIP Dialog ... it basically explains that all the next dialogs can be
  // skipped"); its words are to come
  // Voice Commands (OakBarn Brewery markup, 2026-12-18: "Check for Duplicate Labels and allow right here a different Voice Command or a
  // different Dialog that follows with Voice Command with the Tick Boxes and for any Duplicates Highlight in Red with Tick Box Off"; he
  // picked its own dialog after Interface/Ports): every item and Widget being imported, its Voice Command (made from its Label) in a box
  // and a tick. A Voice Command on two rows is red on both, and the later row starts unticked; unticked = no Voice Command (Rule 6.18)
  if (which === 'voices') { voicesPage(box); return; }
  // the Skynet page (OakBarn Brewery markup, 2026-12-16), the last page: his words; Next exports the file
  if (which === 'skynet') {
    box.innerHTML = `<div class="card skipText skynetText">${SKYNET_TEXT}</div>`;
    state.accept = () => toExport(5);
    return;
  }
  if (which === 'skip') {
    box.innerHTML = `<div class="card skipText">${SKIP_TEXT}</div>`;
    state.accept = forward;
    return;
  }
  if (which === 'graphs') {
    box.innerHTML = '<div class="card"><p>No BruControl Graphs (Charts) were found on the Tabs you are importing. Press <b>Next</b>.</p></div>';
    state.accept = forward;
    return;
  }
  if (which === 'parts') { partsPage(box); return; }
  if (which === 'vessels') {
    box.innerHTML = vesselsHtml();
    box.onchange = e => {
      const t = e.target;
      if (t.classList.contains('vUnits')) { setUnits(t.value); state.connect.vv = (state.connect.vv ?? 0) + 1; box.innerHTML = vesselsHtml(); return; }
      if (!t.classList.contains('vd')) return;
      const v = state.connect.parts.vessels.find(x => x.key === t.dataset.v); if (!v) return;
      state.connect.vv = (state.connect.vv ?? 0) + 1;          // the Connect page picks up the change
      if (t.dataset.k === 'name') { v.name = t.value.trim() || v.name; return; }
      if (t.dataset.k === 'side') { v.side = t.value === 'cold' ? 'cold' : 'hot'; box.innerHTML = vesselsHtml(); return; }
      // one tick per group: ticking one unticks the others in its row; unticking leaves it blank
      if (t.classList.contains('vTick')) {
        for (const o of box.querySelectorAll(`.vTick[data-v="${CSS.escape(t.dataset.v)}"][data-k="${t.dataset.k}"]`)) if (o !== t) o.checked = false;
        v.details = { ...(v.details ?? {}), [t.dataset.k]: t.checked ? t.dataset.val : (t.dataset.k === 'heat' ? 'none' : '') };
        if (t.dataset.k === 'heat' && v.details.found?.heatScript) { v.details.found = { ...v.details.found, heatScript: false }; box.innerHTML = vesselsHtml(); }
        return;
      }
      const val = t.type === 'checkbox' ? (t.checked ? 'yes' : 'no') : t.dataset.k === 'probe' ? (state.connect.probes ?? []).find(x => x.id === t.value) ?? null
        : t.dataset.k === 'heater' ? (state.connect.heaters ?? []).find(x => x.id === t.value) ?? null : t.value;
      v.details = { ...(v.details ?? {}), [t.dataset.k]: val };
    };
    // nothing else on the page until the Units are picked: a red pop-up (OakBarn Brewery, 2026-12-26)
    const guard = e => { if (state.unitsPicked || state.sub5 !== 'vessels' || e.target.closest?.('.vUnits, .unitsAsk')) return;
      if (!e.target.closest?.('input, select, button, textarea')) return; e.preventDefault(); e.target.blur?.(); UNITS_FIRST(); };
    if (box._unitsGuard) { box.removeEventListener('pointerdown', box._unitsGuard, true); box.removeEventListener('focusin', box._unitsGuard, true); }
    box._unitsGuard = guard; box.addEventListener('pointerdown', guard, true); box.addEventListener('focusin', guard, true);
    box.onclick = e => {
      if (!state.unitsPicked && !e.target.closest('.unitsAsk')) { if (e.target.closest('button')) e.preventDefault(); return; }
      const vs = state.connect.parts.vessels;
      if (e.target.closest('#vAdd')) {
        let n = vs.length + 1; while (vs.some(v => v.key === 'V' + n)) n++;
        vs.push({ key: 'V' + n, name: 'Vessel ' + n, side: 'hot', details: { use: '', outlet: 'low', outletValve: 'mballElbow', tangential: 'none', tangentialValve: '', heat: 'none', sparge: 'none', steam: 'none', herms: 'none', motorValve: '', heater: null, probe: null, found: {} } });
      } else if (e.target.closest('.vDel')) {
        // 🗑 Discard asks first, and Ctrl+Z brings it back with all its answers (OakBarn Brewery, 2026-12-29, his Your vessels picture:
        // "I delete but could not get it back so either CTRL Z works or ... a Nanny to confirm. And change this to a Discard Button and move
        // [the] column to the last one"; "Go ahead and add the Confirm nanny")
        const key = e.target.closest('.vDel').dataset.v, i = vs.findIndex(v => v.key === key); if (i < 0) return;
        ask('Discard this vessel?', `<p><b>${esc(vs[i].name)}</b> is left out of the import. <b>Ctrl+Z</b> brings it back with its answers.</p>`, '🗑 Discard', 'Keep it').then(yes => {
          if (!yes) return; const j = vs.findIndex(v => v.key === key); if (j < 0) return;
          (state.vUndo ??= []).push({ v: vs[j], at: j }); vs.splice(j, 1);
          state.connect.vv = (state.connect.vv ?? 0) + 1; box.innerHTML = vesselsHtml(); saveProgress();
        });
        return;
      } else return;
      state.connect.vv = (state.connect.vv ?? 0) + 1;
      box.innerHTML = vesselsHtml();
    };
    state.vUndoApply = () => {      // Ctrl+Z: the last vessel discarded comes back where it was
      const u = state.vUndo?.pop(); if (!u) return false; const vs = state.connect.parts.vessels;
      if (!vs.some(v => v.key === u.v.key)) vs.splice(Math.min(u.at, vs.length), 0, u.v);
      state.connect.vv = (state.connect.vv ?? 0) + 1; box.innerHTML = vesselsHtml(); saveProgress(); toast(`${u.v.name} is back.`); return true;
    };
    state.accept = () => { if (!state.unitsPicked) { UNITS_FIRST(); return; } box.onchange = null; box.onclick = null; state.vUndo = null; state.vUndoApply = null; forward(); };      // the page is settled: its Ctrl+Z list is let go (OakBarn Brewery, 2026-12-29: "clean memory stacks during an interview when no longer needed")
    return;
  }
  for (const id of ['#next5', '#next5a']) $(id).disabled = false;
  {
    box.innerHTML = `<div class="card"><p>Import Copy: <code>${esc(r.copy)}</code></p>
        <p>Names: <b>${r.names === 'bru' ? 'your BruControl names (kept after two warnings)' : 'Skynet names'}</b>.
        <b>${r.items}</b> items on a board port come in. <b>${r.placeholders}</b> other items are a <b>Placeholder</b> on their Tab, where
        BruControl had them, until the next steps bring them in. Tab backgrounds are left out for now.</p>
        ${(() => { const l = [...emptyKinds().filter(k => k !== 'other').map(k => PART_PAGES.find(p => p.kind === k).title), ...(widgetPages().includes('Graphs') ? [] : [pageWord('Graphs')])];
          return l.length ? `<p>None found, so these pages were skipped: <b>${l.map(esc).join(', ')}</b>. If you have any, they are easy to add in Skynet.</p>` : ''; })()}
        ${r.graphs ? `<p><b>${r.graphs}</b> BruControl Graph(s) (Chart) are now Skynet <b>Graph Widgets</b>, with the same span, refresh, grid lines, colors and channels.</p>` : ''}</div>
      <div class="cards two"><div><h3>Interfaces (boards)</h3><table><tr><th title="${esc(BRU_IFACE_TIP)}">Interface</th><th title="${esc(ID_TIP)}">ID</th><th>Items</th><th>Import</th></tr>
        ${r.interfaces.map(d => row([esc(d.name), esc(d.id), d.items, state.keepIfs?.has(d.name) ? '✓' : '✗'], ['', '', 'n', 'c'])).join('')}</table>
        <p class="small">✓ is imported, ✗ is left out: you chose this on the first step (The Interfaces we found).</p></div>
      <div><h3>Placeholders</h3><table><tr><th>BruControl kind</th><th>How many</th></tr>
        ${Object.entries(r.byKind).map(([k, n]) => row([esc(k), n], ['', 'n'])).join('') || row(['(none)', ''])}</table></div></div>
      ${r.globals?.length ? `<div class="card"><h3>Your BruControl Globals (${r.globals.length}): listed only</h3><p class="small">They are not
        part of this first setup. If you later bring in your own BruControl Tabs and Processes in the Skynet Panel (☰ Menu &gt; Import my
        Tabs and Processes), Skynet converts them for you. If not, you don't need them.</p>
        <details><summary>Show the list</summary><table><tr><th>Global</th><th>Tab</th></tr>${r.globals.map(g => row([esc(g.name), esc(g.tab)])).join('')}</table></details></div>` : ''}
      ${r.look ? `<p>Look (theme): <b>Skynet ${esc(r.look.name)}</b> was chosen as it most closely matched ${r.look.bru ? `the <b>${esc(r.look.bru)}</b> theme set in BruControl` : 'BruControl\'s own Office 2019 theme (your BruControl theme was not found)'}.
        BruControl themes do not work in browsers, so Skynet has its own small set of Skynet Themes. You can also build your own User Theme
        in Skynet if none of ours do what you want. A new Skynet Theme for a Tab (old Workspace) can be chosen at any time, and that screen
        will use that theme.</p>` : ''}
      <p>Tabs: <b>${r.tabs.filter(t => state.keepTabs?.has(t.name)).length}</b> of ${r.tabs.length} are imported (picked on the Tabs step).</p>
      ${r.media.pictures + r.media.sounds ? `<h3>Pictures and Sounds</h3><p><b>${r.media.pictures}</b> pictures and <b>${r.media.sounds}</b> sounds are imported by their path.
        ${r.media.copy ? 'They were <b>copied</b> to <code>media\\Images\\User</code> and <code>media\\sounds\\User</code>; the originals stay where they were.'
          : 'The files stay where they were, so BruControl keeps working.'}${r.media.missing.length ? ` <b>${r.media.missing.length}</b> are not on this computer; their path is kept.` : ''}</p>
        ${r.media.missing.length ? `<details><summary>Not on this computer (${r.media.missing.length})</summary><table><tr><th>Kind</th><th>Path</th></tr>
        ${r.media.missing.map(x => row([x.kind === 'sound' ? 'Sound' : 'Picture', esc(x.from)])).join('')}</table></details>` : ''}` : ''}
      ${r.renames.length ? `<details><summary>New names (${r.renames.length})</summary><table><tr><th>BruControl</th><th>Skynet</th></tr>
        ${r.renames.map(x => row([esc(x.from), esc(x.to)])).join('')}</table></details>` : ''}
      ${r.warnings.length ? `<h3>Notes for the report</h3><ul>${r.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}`;
  }
}
// Next with answers kept from last time never wipes them out by itself (OakBarn Brewery, 2026-11-08: "insure that a fresh Start does not
// wipe out the ... saved data"): it asks whether to carry on, and starting again asks once more before the kept answers are cleared
for (const id of ['#next4', '#next4a']) $(id).onclick = async () => {
  if (state.resume?.ownRun) return convert({ restore: REVIEW(state.resume) });      // this run's own answers go on, with no question
  if (state.resume) {
    // the same three choices as on the Welcome page (OakBarn Brewery, 2026-12-15: "No next here either")
    const a = await ask3('Carry on where you left off?', '<p>Your answers for this file were kept from last time. Carry on where you left off, <b>Next</b> to review your answers from the first page, or start again from the first guesses?</p>', '▶ Go to where I left off', 'Next ▶ (review my answers)', 'Start again');
    if (a === 'yes') return convert({ restore: state.resume });
    if (a === 'mid') return convert({ restore: REVIEW(state.resume) });
    if (a !== 'no') return;
    if (!await ask('Start again?', '<p>Your answers kept for this file are cleared, and the Import starts again from its first guesses.</p>', 'Yes, start again', 'No, keep them')) return;
    state.resume = null; $('#resume').classList.add('hidden');
    await api('POST', '/api/progress', { file: state.sel, clear: true }).catch(e => toast(e.message));
    forgetExport();
  }
  convert();
};
// ---- Voice Commands page (Rule 15.4; Rule 6.18: a Voice Command is unique across Devices and Widgets) ----
const voiceItems = () => {
  const keep = state.keepTabs ?? new Set((state.r?.tabs ?? []).map(t => t.name));
  return [...(state.r?.portItems ?? []).filter(e => ifOn(e.device) && (!e.tab || keep.has(e.tab))), ...(state.r?.appItems ?? []).filter(e => keep.has(e.tab))].filter(e => !skipOf(e));
};
const voiceOf = e => { const v = pickOf(e)?.voice; return typeof v === 'string' ? v : voiceFromLabel(labelOf(e)); };
// first visit: a Voice Command already on an earlier row starts unticked (the first one keeps it), a bad one too
function voiceStart(list) {
  const seen = new Set();
  for (const e of list) {
    const p = (state.itemPicks ??= {})[itemKey(e)] ??= { label: labelOf(e) };
    const k = apiNameKey(voiceOf(e));
    if (typeof p.voiceOn !== 'boolean') p.voiceOn = !!k && !seen.has(k) && !apiNameProblem(voiceOf(e));
    if (p.voiceOn && k) seen.add(k);
  }
}
// red: a Voice Command on two rows (ticked or not), or one Skynet can't use; returns the ticked rows still clashing or bad
function voiceMarks(box) {
  const rows = [...box.querySelectorAll('tr[data-item]')], count = new Map(), bad = [];
  const val = r => r.querySelector('.itemVoice').value, on = r => r.querySelector('.itemVoiceOn').checked;
  for (const r of rows) { const k = apiNameKey(val(r)); if (k) count.set(k, (count.get(k) ?? 0) + 1); }
  for (const r of rows) {
    const k = apiNameKey(val(r)), prob = val(r).trim() ? apiNameProblem(val(r)) : null, dup = k && count.get(k) > 1;
    r.classList.toggle('voiceDup', !!(dup || prob));
    r.querySelector('.voiceWhy').textContent = prob ? prob.replace(/^API_Name:?\s*/, '') : dup ? 'Same as another row: change one' : on(r) && !k ? 'Blank: type one or untick Voice' : '';
    if (prob || dup || (on(r) && !k)) bad.push(r);      // every red row, and a ticked blank one (OakBarn Brewery, 2026-12-18: "You should not get off the left dialog until all fixed")
  }
  // Accept stays greyed while a row is red, and a line says how many are left: no pop-up at Accept ("We need no last minute warnings")
  state.voicesBad = bad.length > 0;
  for (const id of ['#next5', '#next5a']) $(id).disabled = state.voicesBad;
  for (const n of box.querySelectorAll('.voiceLeft')) n.textContent = bad.length ? `${bad.length} red row${bad.length === 1 ? '' : 's'} left. Accept goes on when none is red.` : '';
  return bad;
}
// The rows that share a Voice Command side by side (OakBarn Brewery markup, 2026-12-18: "Put Offending Rows together so I can see them
// side by side to decide"): each group of duplicates at the top of the table, one group after the other, the other rows after them in
// their own order. Sorted when the page opens; rows don't jump while you type
function voiceOrder(list) {
  const byKey = new Map();
  for (const e of list) { const k = apiNameKey(voiceOf(e)); if (k) byKey.set(k, [...(byKey.get(k) ?? []), e]); }
  const groups = [...byKey.values()].filter(g => g.length > 1), inGroup = new Set(groups.flat());
  const rest = list.filter(e => !inGroup.has(e));
  return { rows: [...groups.flat(), ...rest], groups: groups.length, first: new Set(groups.map(g => g[0])), restTop: groups.length ? rest[0] : null };
}
// PR 965 test run, new items 2 and 6: each row's BruControl name (two COOL rows: which is which), a ▶ on every row that says what is in
// the box now, and on a row whose words may be hard to say a suggestion with [Use "..."] and its own ▶ (never put in by itself, never
// blocks Accept). Fixed rules and a word list only (public/voicecheck.js): Skynet has no AI
const VOICE_KIND = { probe: 'probe', burner: 'burner', fermcool: 'fermcool', fermheat: 'fermheat' };
function voiceSuggestions(list, box) {
  const byName = new Map((state.r?.portItems ?? []).map(e => [e.name, e]));
  const val = e => box?.querySelector(`.itemVoice[data-item="${CSS.escape(itemKey(e))}"]`)?.value ?? voiceOf(e);
  return suggestAll(list.map(e => ({ id: itemKey(e), text: val(e), side: sideOf(e), span: e.span, alt: e.bru ?? '',
    kind: e.type === 'graph' ? 'graph' : VOICE_KIND[kindOfItem(e)] ?? (e.type === 'temperature' ? 'probe' : ''),
    lines: (e.channels ?? []).map(n => byName.has(n) ? labelOf(byName.get(n)) : String(n).replace(/^[A-Za-z0-9]+_\d+_[^_]+_/, '').replace(/_[A-Z0-9]+$/, '').replace(/~/g, ' ')) })));
}
function voiceHints(box, list) {
  const sug = voiceSuggestions(list, box);
  for (const r of box.querySelectorAll('tr[data-item]')) {
    const k = r.dataset.item, cell = r.querySelector('.voiceHint'), s = sug.get(k) || '', words = r.querySelector('.itemVoice').value;
    const why = hardReasons(words);
    cell.innerHTML = s ? `<span class="hardSay" title="${esc(HARD_TIP)}">${why.length ? 'Hard to say?' : 'Easier to say:'}</span> <button type="button" class="useSay" data-item="${esc(k)}" data-say="${esc(s)}" title="Put these words in the Voice Command box">Use "${esc(s)}"</button> <button type="button" class="sayBtn" data-say="${esc(s)}" title="${esc(SAY_TIP)}" aria-label="Hear ${esc(s)}">▶</button>`
      : why.length ? `<span class="hardSay" title="${esc(why.join(', '))}">Hard to say? (${esc(why.join(', '))})</span>` : '';
  }
}
function voicesPage(box) {
  const all = voiceItems(); voiceStart(all); saveProgress();
  const { rows: list, groups, first, restTop } = voiceOrder(all);
  const where = e => e.device ? `${esc(e.device)} ${esc(String(e.port ?? ''))}` : 'Widget';
  box.innerHTML = `<div class="card"><p>Each item and Widget you are importing, with its <b>Voice Command</b>: the words you say to Alexa, Google Home
      or Siri, as in "Turn on Red Pump". It starts as the item's Label. Change it here if you like, or untick <b>Voice</b> so the item has none.</p>
    <p>Each Voice Command must be <b>Unique</b>. One that is on two rows is shown in <span class="voiceRedWord">red</span>, on both rows. Give one of
      them its own words (the row is ticked for you). <b>Accept</b> goes on only when no row is red. You can change them all later in Skynet.</p>
    <p class="voiceCaveat">${esc(VOICE_CAVEAT)}</p>
    ${groups ? `<p class="voiceGroupNote"><b>${groups} Voice Command${groups === 1 ? ' is' : 's are'} on more than one row.</b> Those rows are together at the top of the table, side by side, so you can decide.</p>` : ''}
    <p class="voiceLeft voiceRedWord"></p>
    <table class="itemTable voiceTable"><tr><th>#</th><th>Label</th><th title="The item's name in BruControl">BruControl Name</th><th title="${esc(IFACE_PORT_TIP)}">Interface and Port</th><th>Skynet Name</th>
      <th title="The words you say to Alexa, Google Home or Siri for this item">Voice Command${colNote('Starts as the Label; change it if you like')}</th><th title="${esc(SAY_TIP)}">▶</th>
      <th class="tickHead" title="Ticked: the item gets this Voice Command. Unticked: it has none">Voice</th><th></th></tr>
    ${list.map((e, n) => { const k = esc(itemKey(e)); return `<tr data-item="${k}"${first.has(e) && n ? ' class="voiceGroupTop"' : e === restTop ? ' class="voiceRestTop"' : ''}><td class="n">${n + 1}</td><td>${esc(labelOf(e))}</td><td>${esc(e.bru ?? '')}</td><td class="nowrap">${where(e)}</td><td>${nameCell(e)}</td>
      <td><input type="text" class="itemVoice" data-item="${k}" maxlength="${API_NAME_MAX}" value="${esc(voiceOf(e))}" aria-label="Voice Command of ${esc(labelOf(e))}" title="The words you say for this item. Letters, numbers and spaces."></td>
      <td class="c"><button type="button" class="sayBtn sayNow" title="${esc(SAY_TIP)}" aria-label="Hear the Voice Command of ${esc(labelOf(e))}">▶</button></td>
      <td class="c"><input type="checkbox" class="itemVoiceOn" data-item="${k}"${pickOf(e)?.voiceOn ? ' checked' : ''} aria-label="${esc(labelOf(e))} has a Voice Command" title="Ticked: it has this Voice Command. Unticked: it has none."></td>
      <td class="small"><div class="voiceWhy"></div><div class="voiceHint"></div></td></tr>`; }).join('')}</table><p class="voiceLeft voiceRedWord"></p></div>`;
  voiceMarks(box); voiceHints(box, list);
  box.oninput = box.onchange = ev => {
    const t = ev.target, p = t.dataset?.item && state.itemPicks?.[t.dataset.item]; if (!p) return;
    if (t.classList.contains('itemVoice')) { p.voice = t.value; const c = t.closest('tr')?.querySelector('.itemVoiceOn'); if (c && t.value.trim() && !c.checked) { c.checked = true; p.voiceOn = true; } }      // new words: it gets them (ticked)
    if (t.classList.contains('itemVoiceOn')) p.voiceOn = t.checked;
    voiceMarks(box); if (t.classList.contains('itemVoice') && ev.type === 'change') voiceHints(box, list); saveProgress();
  };
  box.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.classList.contains('sayNow')) return sayIt(b.closest('tr').querySelector('.itemVoice').value);
    if (b.classList.contains('sayBtn')) return sayIt(b.dataset.say);
    if (b.classList.contains('useSay')) {
      const inp = box.querySelector(`.itemVoice[data-item="${CSS.escape(b.dataset.item)}"]`); if (!inp) return;
      inp.value = b.dataset.say; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  // Accept: greyed while a row is red (voiceMarks); no pop-up (OakBarn Brewery, 2026-12-18: "We need no last minute warnings")
  state.accept = () => { const bad = voiceMarks(box); if (bad.length) return bad[0].querySelector('.itemVoice').focus(); forward(); };
}
// what the Export sends: each imported item's Voice Command by its key ('' = none)
const voicesSent = () => Object.fromEntries(voiceItems().filter(e => typeof pickOf(e)?.voiceOn === 'boolean').map(e => [itemKey(e), pickOf(e).voiceOn ? cleanApiName(voiceOf(e)) : '']));
const ACCEPTS = ['id', 'tabs', 'widgets', 'items', 'voices', 'parts', 'vessels', 'assign', 'review', 'skip', 'graphs', 'skynet'];
const NEXT_ONLY = ['assign', 'review', 'skip', 'graphs', 'skynet'];
// the Skip page's words: the slot for OakBarn Brewery's text (2026-12-15: "I will provide the text for the skip dialog later after it is
// built so just add a slot for the text"); until then a short stand-in
// his words, word for word, spelling corrected (OakBarn Brewery, 2026-12-16); the side by side sentences rewritten (OakBarn Brewery, 2026-12-22:
// "all reference to run BruControl Side by side need to be rewritten so that while it is possible to revert to BruControl, Steps need to be taken")
const SKYNET_TEXT = `<p>Since Skynet has pre-built Processes (BruControl Scripts) that can do things BruControl did not do or were difficult to do,
  you need to try the Skynet Way first. You can have both Skynet and BruControl on the same computer. Once your boards have the Skynet firmware,
  BruControl can't use them: going back to BruControl is possible, but steps need to be taken to do that (they are on the BruControl and
  Skynet page). Or buy new boards for Skynet and keep your BruControl boards as they are, so going back is a swap of boards. Hopefully, with all the improvements in Skynet, it will become your preferred one. The hardware that you can purchase from BruControl will
  continue to work and generally any additional equipment hardware from BruControl would work as well. Skynet does treat electric heating
  elements somewhat differently in that there is a single Port instance in Skynet where you could have several in BruControl. You have the same
  control in Skynet, just a different way of accessing the method (Hysteresis, Duty Cycle, PID...). If after trying the Skynet way, you can bring
  over your brewery almost the same as it was in BruControl, but that is done in the Skynet Panel and not here. All your other BruControl Data
  (Workspaces, Scripts) are saved in the import file and there is a method to bring those over later and re-create the limited BruControl look
  and feel, but you will lose many of the improved features of Skynet. In addition, it will require you to edit the Processes to ensure that
  your scripts work in Skynet. Those improvements can be added by editing your own Processes (old BruControl Scripts), but we all know what a
  chore that is. That being said, Skynet's coding is much easier and you can also modify the Standard Processes of Skynet yourself as well.</p>
  <p>The idea is to get you Brewing with Skynet as soon as possible. In all the years OakBarn Brewery used BruControl, we never ever got it quite
  finished. My Scripts were too many because I wanted it to really be a total Brew Day. I wanted Voice Control. I wanted to import a BeerSmith
  Recipe. Some I was able to do, but since a brew day between your Brewery and mine are not that different, I wanted to get anyone using Skynet
  to start Brewing and not coding!</p>
  <p><b>Don't Worry, Be Happy!</b></p>`;
const SKIP_TEXT = `<p>Everything the simple import into Skynet needs is done. The pages after this one (Tabs, Inspectors, Switches, Timers
  and Alarms) can all be skipped: press <b>Skip ▶</b> to go straight to the Summary, or <b>Next ▶</b> to go through them. Anything skipped
  keeps the Importer's first guesses, and each item's Display Name is used for its Label.</p>`;      // they only inform or move items: Next, not Accept
for (const id of ['#back5', '#back5a']) $(id).onclick = () => state.sub5 === 'if' || state.sub5 === 'busy' ? show(4) : goStep(stepAt() - 1);
for (const id of ['#next5', '#next5a']) $(id).onclick = () => {
  if (state.sub5 === 'if') return forward();
  if (ACCEPTS.includes(state.sub5)) return state.accept();
  if (!state.converted) return toast('The config file is not converted yet. Go back to Names and click Next.');
  // after the Summary, the file is exported (OakBarn Brewery, 2026-12-15: "after the summary export the file"): Export goes straight to
  // the Export page; Connect your brewery (the pipes) is not asked now, its first guesses ride in the file as they are
  toExport(5);
};
function toExport(from) {
  const f = state.files.find(x => x.path === state.sel);
  $('#schemaName').value = schemaNameFor(f);
  nameCheck();
  $('#importDir').textContent = state.start?.importFolder ?? '';
  $('#saveResult').classList.add('hidden'); exportShown(true);
  state.exportFrom = from;
  show(8);
}
for (const id of ['#back6', '#back6a']) $(id).onclick = () => show(5);
for (const id of ['#next6', '#next6a']) $(id).onclick = () => toExport(6);
for (const id of ['#back8', '#back8a']) $(id).onclick = () => show(state.exportFrom === 6 ? 6 : 5);
// the Vessels step answers ride with each vessel (by its key) into the Schema file
function withDetails(c) {
  if (!c) return c;
  const d = new Map((state.connect?.parts?.vessels ?? []).map(v => [v.key, v.details]));
  return { ...c, vessels: c.vessels.map(v => (d.get(v.key) ? { ...v, details: d.get(v.key) } : v)) };
}
// Once the file is exported, Export the file goes away (OakBarn Brewery, 2026-12-18: "file was exported but the export file button still
// there"); it comes back when the Schema name is changed or the page is opened again, to export another copy
// the frozen bars follow the window's width (the top bar and the step strip wrap onto more lines when it is narrow)
window.addEventListener('resize', () => { for (const [v, id] of [['--headH', '#top'], ['--stepsH', '#steps']]) document.documentElement.style.setProperty(v, `${$(id)?.offsetHeight ?? 0}px`); });
function exportShown(on) { $('#saveBtn').closest('.buttons').classList.toggle('hidden', !on); }
// BruControl's default config (OakBarn Brewery, 2026-12-25: "90 % will likely have default.bak as the latest file and we need to save it
// to something other than default"): the Schema name starts blank, and Export waits for a name of the brewer's own that is not "default"
const isDefaultName = n => /^default(_Backup_\d{4}-\d\d-\d\d)?$/i.test(String(n ?? '').trim());
function schemaNameFor(f) {
  const n = (f?.base || f?.name || 'Imported_Schema').replace(/\.(brucfg|config)$/i, '').replace(/\.\d{8}\.bak$/i, '').replace(/\s+/g, '_');
  return isDefaultName(n.replace(/_Backup_\d{4}-\d\d-\d\d$/, '')) ? '' : n;
}
function nameCheck() {
  const v = $('#schemaName').value.trim(), bad = !v || isDefaultName(v);
  $('#schemaName').classList.toggle('blankField', bad);
  $('#schemaName').placeholder = 'Your brewery\'s name, for example';
  $('#nameNote').classList.toggle('hidden', !bad);
  $('#saveBtn').disabled = bad;
  return !bad;
}
$('#schemaName').addEventListener('input', () => { exportShown(true); nameCheck(); });
$('#saveBtn').onclick = async () => {
  const b = $('#saveBtn'); b.disabled = true; b.textContent = 'Exporting…';
  try {
    const r = await api('POST', '/api/save', { file: state.sel, units: state.units, name: $('#schemaName').value, connect: withDetails(connectState() ?? { vessels: state.connect?.parts?.vessels ?? [], chains: state.connect?.chains ?? [], fermenters: state.connect?.fermenters ?? [], places: {} }),
      keepIfs: [...(state.keepIfs ?? new Set(state.r.interfaces.map(d => d.name)))],
      ifNames: Object.fromEntries(state.r.interfaces.map(d => [d.name, state.ifNames?.[d.name] ?? skynetIfaceName(d.name, (state.ids ?? {})[d.name] || d.id)])),
      ifModules: Object.fromEntries(state.r.interfaces.filter(d => d.board === 'esp32').map(d => [d.name, moduleOfIfSafe(d)])),
      ifLinks: Object.fromEntries(state.r.interfaces.filter(d => (d.links ?? []).length).map(d => [d.name, linkOfIf(d)])),
      keepTabs: [...(state.keepTabs ?? [])], tabsPicked: !!state.keepTabs, parts: partsToSave(), ...(state.voiceUse === false ? {} : { voices: voicesSent() }), ...(typeof state.voiceUse === 'boolean' ? { voiceUse: state.voiceUse } : {}) });
    const box = $('#saveResult');
    box.innerHTML = `<p>✅ Exported <b>${esc(r.file)}</b> in <code>${esc(r.folder)}</code>, and the same file as <b>${esc(r.latest)}</b> (the Setup Interview opens ${esc(r.latest)} by itself).</p>
      <p>${r.interfaces} Interfaces, ${r.tabs} Tabs, ${r.items} items on a board port, ${r.placeholders} Placeholders${r.warnings ? `, ${r.warnings} notes for the report` : ''}.</p>
      <p>Connect your brewery: ${r.links} connection(s) kept${r.loose ? `, ${r.loose} pump(s) or valve(s) not joined yet` : ''}. The pipes and hoses are drawn when the Vessels are built (a later Import step).</p>
      ${r.scripts || r.bruElements ? `<p>${r.scripts} BruControl Script(s) and ${r.bruElements} Element(s) are carried in the file as they were, ready to be turned into Processes in a later step.</p>` : ''}
      ${r.vessels?.length ? `<p>Vessels found: ${r.vessels.length} (${r.vessels.map(esc).join(', ')}). The Setup Interview can start from them.</p>` : ''}
      <p>Pictures and sounds: ${r.mediaFiles} copied into <b>${esc(r.mediaFile)}</b> (and <b>${esc(r.mediaLatest)}</b>)${r.mediaMissing ? `, ${r.mediaMissing} not found on this computer` : ''}${r.mediaTooBig ? `, ${r.mediaTooBig} left out (too big for one file)` : ''}. Open it the same way in the Skynet Panel to put them in its pictures and sounds folders.</p>
      <p class="launchRow"><span>Next: <b>Launch Skynet</b> to open the Skynet Panel (the Importer closes).</span> <button type="button" class="launchBtn" id="launchSkynet2"><img src="/favicon.svg" alt=""> Launch Skynet</button></p>`;
    $('#launchSkynet2').onclick = launchSkynet;
    box.classList.remove('hidden');
    exportShown(false);
    // no pop-up about Voice Commands here (OakBarn Brewery, 2026-12-18: "The red pop up should never happen"): the Voice Commands page
    // lets you leave only when every one is fixed, and the Export uses it as it is
  } catch (e) { toast(e.message); }
  finally { b.disabled = false; b.textContent = '💾 Export the file'; }
};
$('#closeBtn').onclick = async () => {
  if (!confirm('Close the Importer? Nothing has been changed.')) return;
  try { await api('POST', '/api/close'); } catch { /* it is closing */ }
  document.body.innerHTML = '<main><h1>The Importer is closed.</h1><p>You can close this window.</p></main>';
};
// ---- Clear Page (now Restore Page to Import: OakBarn Brewery, 2026-12-19 "Restore Page to Import instead of clear page") and Restart Fresh, at the top of every page (OakBarn Brewery, 2026-11-09: "At the Top of the Every Page in the Importer
// Program a Clear Page that will reset all the answers on that page only and a Restart Fresh that will take you back to the Intro Page
// and clear all data. A second Chance with both before doing it."). Each asks first; No changes nothing.
const NOTHING = 'There are no answers on this page to restore';
function pageClearable() {
  const n = state.page;
  if (n === 3) return !!state.sel;
  if (n === 4 || n === 8) return true;
  if (n === 5) return !!state.r && !['busy', 'sum'].includes(state.sub5);
  if (n === 6) return !!state.connect;
  return false;
}
function pageTools() {
  const b = $('#clearPage'); if (!b) return;
  b.disabled = !pageClearable();
  b.title = b.disabled ? NOTHING : 'Puts every answer on this page back to what the import gave it. The other pages keep theirs.';
}
// the items and Widgets shown on this step, by their key (their Label, tick and Show are answers on this page)
function keysOnStep() {
  const s = state.sub5, r = state.r;
  if (s === 'items') return (r.portItems ?? []).filter(e => ifOn(e.device)).map(itemKey);
  if (s === 'widgets') { const page = widgetPages()[(state.wPage ?? 1) - 1]; return (r.appItems ?? []).filter(e => e.page === page).map(itemKey); }
  if (s === 'parts') return pageItems(PART_PAGES[state.partPage ?? 0].kind).map(itemKey);
  return [];
}
async function clearPage() {
  if (!pageClearable()) return;
  const title = state.page === 5 ? stepTitle(state.sub5) : document.querySelector(`#steps li[data-step="${state.page}"]`)?.textContent ?? 'this page';
  if (!await ask('Restore this page to the import?', `<p>Every answer on <b>${esc(title)}</b> goes back to what the import gave it. The answers on the other pages are kept.</p>`, 'Yes, restore this page', 'No, keep my answers')) return;
  const n = state.page;
  if (n === 3) { state.sel = ''; $('#peek').classList.add('hidden'); for (const tr of document.querySelectorAll('#files tbody tr[data-i]')) { tr.classList.remove('sel'); tr.querySelector('input').checked = false; } setNext(); }
  if (n === 4) {
    for (const r of document.querySelectorAll('input[name=units]')) r.checked = r.value === state.unitsGuess;
    for (const r of document.querySelectorAll('input[name=names]')) r.checked = r.value === 'skynet';
  }
  if (n === 8) { const f = state.files.find(x => x.path === state.sel); $('#schemaName').value = schemaNameFor(f); nameCheck(); }
  if (n === 6) { resetConnect(state.connect, { toast }); state.buildPage = 0; drawBuildPages(); }
  if (n === 5) {
    const s = state.sub5;
    for (const k of keysOnStep()) delete state.itemPicks?.[k];
    if (s === 'if') state.keepIfs = null;
    if (s === 'tabs') state.keepTabs = null;
    if (s === 'parts') {
      const kind = PART_PAGES[state.partPage ?? 0].kind;
      delete state.parts?.[kind];
      for (const [k, v] of Object.entries(state.kindOf ?? {})) if (v === kind) delete state.kindOf[k];      // moved here with Belongs To: back to its own page
    }
    // Assign (OakBarn Brewery, 2026-12-19: "Clear Page did not restore this one"): every item the import put on Other items comes back
    // here (a Belongs To pick is undone, wherever it moved to) and its Do Not Import tick is taken off; its other answers are kept
    if (s === 'assign') {
      const keep = state.keepTabs ?? new Set(state.r.tabs.map(t => t.name));
      for (const e of state.r.portItems ?? []) {
        if (e.kind !== 'other' || !keep.has(e.tab) || !ifOn(e.device)) continue;
        const k = itemKey(e);
        if (state.kindOf) delete state.kindOf[k];
        if (state.itemPicks?.[k]) delete state.itemPicks[k].skip;
      }
    }
    // Review: every Device goes back to the category the import gave it, and its Do Not Import tick is taken off
    if (s === 'review') for (const e of reviewItems()) {
      const k = itemKey(e);
      if (state.kindOf) delete state.kindOf[k];
      if (state.itemPicks?.[k]) { delete state.itemPicks[k].skip; delete state.itemPicks[k].side; }
    }
    if (s === 'vessels' && state.connect?.parts) { state.connect.parts.vessels = structuredClone(state.firstVessels ?? []); state.connect.vv = (state.connect.vv ?? 0) + 1; }
    if (s === 'id' && state.ids) { state.ids = null; saveProgress(); return convert({ to: 'id' }); }
    sub5(s);
  }
  saveProgress();
  toast('This page is restored to the import.');
}
async function restartFresh() {
  clearTimeout(saveTimer);
  // only the config file being worked on (OakBarn Brewery, 2026-11-09: "Clear and Start Fresh, Only on the one you are working On").
  // Before a file is picked (pages 1 to 3, as when the Importer was just opened) that is the one the Welcome page offers to carry on
  // with, and whatever file is picked next starts fresh too: page 3 picks the newest backup by itself (OakBarn Brewery, 2026-12-27)
  const file = state.sel || state.leftOff?.file || '';
  if (!await ask('Restart Fresh?', '<p>Every answer you gave for this config file, on every page, is cleared, and you go back to the first page (Welcome). Your BruControl config file, the answers kept for your other config files and any Schema you saved are not touched.</p>', 'Yes, restart fresh', 'No, keep my answers')) return;
  clearTimeout(saveTimer);
  RUN = newRun();      // a save still on its way belongs to the old run
  if (file) await api('POST', '/api/progress', { file, clear: true }).catch(e => toast(e.message));
  await forgetExport();
  Object.assign(state, { sel: '', resume: null, leftOff: null, freshNext: true, r: null, connect: null, converted: false, keepIfs: null, keepTabs: null, ids: null, ifNames: null, ifModules: null, ifLinks: null, itemPicks: null, parts: null, kindOf: null,
    samePick: null, voiceUse: null, unitsPicked: false, partPage: 0, wPage: 0, max5: 0, sub5: null, savedConnect: null, sentSig: null, buildPage: 0, reached: 1, firstVessels: null });
  resetConnect(null);
  for (const id of ['#resume', '#leftOff', '#peek', '#saveResult']) $(id).classList.add('hidden');
  for (const r of document.querySelectorAll('input[name=names]')) r.checked = r.value === 'skynet';
  $('#convBody').innerHTML = '';
  show(1);
  toast('Every answer is cleared. The Import starts fresh.');
}
$('#clearPage').onclick = clearPage;
$('#restartFresh').onclick = restartFresh;
init();

// The Build Tab pages (OakBarn Brewery, 2026-11-08: "Build Page is actually a Build Tab Page. So we would need to build for every
// Workspace (Tab), in order as they are in BruControl ... Only ones that are Ticked to Import"; "a good explanation ... about the choices
// on a Build Tab first for the user to read and then a Popup that shows Hover Help. Also about Adding the Manual things into a
// Manifold"). One page per ticked Tab, in BruControl order; each opens the Panel's Build Tab on that Tab.
const buildTabs = () => { const keep = state.keepTabs; return (state.r?.tabs ?? []).filter(t => !keep || keep.has(t.name)); };
function drawBuildPages() {
  const tabs = buildTabs(), box = $('#buildPages'); if (!box) return;
  if (!tabs.length) { box.innerHTML = '<p class="small muted">No Tabs are ticked to import, so there is nothing to build.</p>'; return; }
  state.buildPage = Math.min(state.buildPage ?? 0, tabs.length - 1);
  const t = tabs[state.buildPage];
  box.innerHTML = `<div class="cnPager"><button id="bpPrev"${state.buildPage ? '' : ' disabled'}>◀ Previous Tab</button>
      <b>Build Tab page ${state.buildPage + 1} of ${tabs.length}: ${esc(t.name)} (${esc(t.id)})</b>
      <button id="bpNext"${state.buildPage < tabs.length - 1 ? '' : ' disabled'}>Next Tab ▶</button></div>
    <h3>Before you build: the choices on a Build Tab</h3>
    <p>Press the yellow <b>Edit layout</b> button (next to Menu) to see them. The top row <b>adds things</b>: <b>Add Device</b> and its
      shortcuts (<b>Pumps</b>, <b>Valves</b>, <b>Probe</b>, <b>Heating Element</b>, <b>PWM</b>) for things wired to a board, a <b>Vessel</b>,
      a <b>Clone</b> of a Device on another Tab, and <b>Add Widget</b>, <b>Picture</b>, <b>Text</b>, <b>Manual Valve</b>, <b>Value</b>,
      <b>Time</b> and more for things on the screen only. The second row <b>joins and arranges</b>: <b>▬ Pipe</b>, <b>〰 Hose</b>,
      <b>Draw QD hose</b>, <b>Elbows, Tees ...</b>, <b>Add equipment</b> (chillers, coils, RIMS tube), <b>Put back</b>, <b>Lock</b>, and
      <b>Tab settings</b>. A new thing is made on the 🔨 <b>Build Tab</b> first; <b>Save Build</b> puts it on this Tab. <b>Save layout</b>
      keeps your work. Double-click anything for its Properties.</p>
    <p><button id="bpHover">❓ Show every Build Tab choice and its hover help</button></p>
    <h3>Build your manifold as it really is</h3>
    <p>BruControl only had the parts wired to a board. <b>You can (and should) build your manifold the way it is in your brewery</b>,
      and add the parts you turn or move by hand:</p>
    <ul><li><b>Manual valves</b>: <b>Manual Valve ➕</b> (a ball or butterfly valve you turn by hand).</li>
      <li><b>Tees and elbows</b>: <b>Elbows, Tees ...</b>, then join them with <b>▬ Pipe</b> or <b>〰 Hose</b>.</li>
      <li><b>Quick Disconnect hoses</b>: <b>Draw QD hose</b>; the free end is moved to a vessel or another QD.</li>
      <li><b>Manual pumps</b> and other things done by hand: these become <b>Confirmation Widgets</b>: Skynet
        asks you to do it by hand and confirm. They are coming in the Panel; for now add the pump with <b>Pumps</b> and leave its board
        port empty.</li></ul>
    <p class="small muted">Your Vessels and the items on this Tab will be placed for you once the Vessel Templates are built (the Vessel
      Device Builder, the next Importer step). For now this Tab shows its items where they were in BruControl.</p>
    <p><button class="primary" id="openBuild">🔨 Open the Build Tab for ${esc(t.name)}</button> <span id="buildNote" class="small muted"></span></p>`;
  $('#bpPrev').onclick = () => { state.buildPage--; drawBuildPages(); };
  $('#bpNext').onclick = () => { state.buildPage++; drawBuildPages(); };
  $('#bpHover').onclick = async () => {
    let list = []; try { list = await api('GET', '/api/build/buttons'); } catch { /* shown empty */ }
    tell('The Build Tab choices', `<p class="small">This is the hover help each one shows in the Panel (rest the mouse on it).</p>
      <table class="hoverList">${list.map(x => `<tr><th>${esc(x.label)}</th><td>${esc(x.help)}</td></tr>`).join('')}</table>`);
  };
  $('#openBuild').onclick = async () => {
    const b = $('#openBuild'); b.disabled = true; $('#buildNote').textContent = 'Starting the Build Tab…';
    try {
      const r = await api('POST', '/api/build/open', { keepTabs: [...(state.keepTabs ?? [])], tabsPicked: !!state.keepTabs });
      const w = window.open(`${r.url}&tab=${encodeURIComponent(t.name)}`, 'skynetBuild');
      $('#buildNote').textContent = w ? 'Open in its own window. Close it when you are done; your work is kept.' : 'Your browser blocked the window: allow pop-ups for the Importer, then click again.';
    } catch (e) { $('#buildNote').textContent = e.message; } finally { b.disabled = false; }
  };
}

// hover help on every bold word in the list (OakBarn Brewery, 2026-11-08: "Hover Help on Bold"), now and on every page drawn later
glossBold(document.body);
new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) glossBold(n.parentElement ?? n); })
  .observe(document.body, { childList: true, subtree: true });
// the example name on the differences page: made up until a config file is converted, then one of your own Heating Elements
// (an HLT one first) (OakBarn Brewery, 2026-11-08: "pull the Element names of the associated HLT items if they were available")
function exampleName() {
  const items = state.r?.portItems ?? [], hlt = e => /(^|[^a-z])hlt([^a-z]|$)/i.test(`${e.bru} ${e.label}`);
  const heaters = items.filter(e => e.kind === 'heater' || e.subtype === 'element');
  const e = heaters.find(hlt) ?? heaters[0];
  const ifc = e ? state.r.interfaces.find(d => d.name === e.device)?.id : '';
  const tab = e ? state.r.tabs.find(t => t.name === e.tab)?.id : '';
  // e.name is the Skynet suggested name the Importer gave it (a plain BruControl name such as Pump 1 in, the Skynet name out; OakBarn
  // Brewery, 2026-12-24: "Fix any references to a BruControl name that is not plain text"). Its parts are read from the item itself,
  // never split out of a name: a Type such as DO@H_Element has a _ of its own
  const parts = e && e.name.split('_');
  const x = parts && parts.length >= 5 ? { name: e.name, ifc: ifc || parts[0], port: String(e.port ?? parts[1]), label: e.label || e.display || e.bru, tab: tab || parts.at(-1) }
    : { name: 'MB_42_DO@H_Element_HLT~Heat_BH', ifc: 'MB', port: '42', label: 'HLT Heat', tab: 'BH' };
  for (const n of document.querySelectorAll('.exName')) { n.textContent = n.dataset.ex === 'method' ? x.name + '.PID' : x.name; n.dataset.help = GLOSSARY['suggested skynet names']; n.classList.add('gloss'); }
  const put = (sel, v, help) => { for (const n of document.querySelectorAll(sel)) { n.textContent = v; n.dataset.help = help; n.classList.add('gloss'); } };
  put('.exIf', x.ifc, `${x.ifc}: the ID of the Interface (board) this Device is on (the first part of its name).`);
  put('.exPort', x.port, `${x.port}: the Port (Pin) on that Interface (the second part of its name).`);
  put('.exLabel', x.label, `${x.label}: its Label (BruControl Display Name), the fourth part of its name, with ~ for each space.`);
  put('.exTab', x.tab, `${x.tab}: the ID of the Tab (BruControl Workspace) it is on (the last part of its name).`);
}
exampleName();

// A box or dropdown never shows hover help over itself (Rule 2.38, OakBarn Brewery, 2026-11-08: "The Hover Help for Connection covers
// the DDLB so no Choice can be made"), so a table column whose heading has no help of its own takes the help of the boxes under it
function headHelp(root) {
  for (const table of root.querySelectorAll('table')) {
    const heads = table.querySelector('tr')?.children ?? [];
    [...heads].forEach((th, n) => {
      if (th.tagName !== 'TH' || th.title) return;
      for (const tr of [...table.querySelectorAll('tr')].slice(1)) {
        const f = tr.children[n]?.querySelector('select[title], input[title]:not([type=checkbox])');
        if (f) { th.title = f.title.replace(/: tick it.*$/, ''); break; }
      }
    });
  }
}
new MutationObserver(() => headHelp($('#convBody'))).observe($('#convBody'), { childList: true, subtree: true });
// Launch Skynet, in the top bar on every page (OakBarn Brewery, 2026-12-16: "rather than open the Folder, an Icon to launch Skynet" ...
// "move that icon to the menu bar at the top and not after the export")
// Launch Skynet (at the top, and beside Next on the Export page) also closes the Importer (OakBarn Brewery, 2026-12-17: "Launching
// Skynet Panel should close the Importer as well")
async function launchSkynet() {
  let r; try { r = await api('POST', '/api/launch-skynet'); } catch (e) { return toast(e.message); }
  const url = `${location.protocol}//${location.hostname}:${r.port}`, t0 = Date.now();
  document.body.innerHTML = `<main><h1>Skynet is starting.</h1><p>This page opens the Skynet Panel as soon as it answers, and the Importer
    is closed. Your answers are kept.</p><p id="waitSec" class="muted">Still starting… 0 s</p><p id="openLink" class="hidden">It is taking
    longer than usual: <a href="${url}/?from=importer">Open the Skynet Panel</a></p></main>`;
  const tick = async () => {
    const s = Math.round((Date.now() - t0) / 1000);
    $('#waitSec').textContent = `Still starting… ${s} s`;
    if (s >= 30) $('#openLink').classList.remove('hidden');
    // the Panel is another port, so the answer can't be read: that it answers at all is enough
    try { await fetch(`${url}/favicon.svg`, { mode: 'no-cors', cache: 'no-store' }); location.href = `${url}/?from=importer`; return; } catch { /* not yet */ }
    // the Importer says when the Panel did not start, and why
    try {
      const st = await api('GET', '/api/launch-skynet');
      if (st.state === 'failed') {
        document.querySelector('main').innerHTML = `<h1>Skynet did not start.</h1><p>The Importer is still running, and your answers are kept.
          Double-click the <b>Skynet Panel</b> shortcut to try it that way. What the Brain wrote last:</p><pre class="card">${esc(st.text || '(nothing was written)')}</pre>`;
        return;
      }
    } catch { /* the Importer has stopped: the Panel started */ }
    setTimeout(tick, 1000);
  };
  tick();
}
$('#launchSkynet').onclick = launchSkynet;
$('#launchSkynet1').onclick = launchSkynet;      // the Not importing box on the Welcome page (2026-12-19)
// A closed drop-down ignores the mouse wheel (PR 965 test run, item 12: a Glycol chiller's "Comes in as" was found on Hysteresis with no
// pick that anyone remembers; the wheel over a drop-down that has the focus changes it in some browsers). The wheel scrolls the page
// instead: the drop-down gives up the focus, so its choice stays as it was. An open list still scrolls as usual.
document.addEventListener('wheel', ev => { const t = ev.target; if (t instanceof HTMLSelectElement && document.activeElement === t) t.blur(); }, { capture: true, passive: true });
// Rule 2.89 (OakBarn Brewery, 2026-12-23: "When possible, no word wrap of data in a field"): every table's data stays on one line, and
// only a table that would then be wider than its page wraps its cells (.fitWrap), so there is never a sideways scroll bar (Rule 2.84).
// Checked after any page change and when the window is resized.
const FIT_TABLES = 'table.itemTable, table.ifTable, table.vesTable, table.tabTable';
// The Interface/Ports tables (OakBarn Brewery, 2026-12-23: "All the sections same size so the same columns line up"): the tables marked
// .sameCols on a page have the same columns, so each column gets the width of its widest one in any of them
function fitOne(t) {
  const room = (t.closest('.vesWrap') ?? t.parentElement)?.clientWidth || 0;
  return room && t.scrollWidth > room + 1;
}
// The Interface/Ports tables (OakBarn Brewery, 2026-12-23: "All the sections same size so the same columns line up"): the tables marked
// .sameCols on a page have the same columns. Each column's width is the widest it needs in any of them (one line each, Rule 2.89), and
// every table is laid out with those widths. When that is wider than the page, first the narrower Label box (.fitNarrow); when it is
// still wider, the cells wrap (.fitWrap) and each column gets its share of the page
function sameCols(tabs) {
  const heads = t => [...(t.rows[0]?.cells ?? [])];
  const room = Math.min(...tabs.map(t => (t.closest('.vesWrap') ?? t.parentElement)?.clientWidth || 0));
  let w = [];
  for (const stage of ['', 'fitNarrow', 'fitWrap']) {
    for (const t of tabs) {
      t.classList.remove('fitNarrow', 'fitWrap'); if (stage) t.classList.add('fitNarrow'); if (stage === 'fitWrap') t.classList.add('fitWrap');
      t.style.tableLayout = ''; t.style.width = 'max-content'; for (const th of heads(t)) th.style.width = '';
    }
    if (stage === 'fitWrap') break;      // the widths of the stage before, shared out
    w = [];
    for (const t of tabs) heads(t).forEach((th, i) => { w[i] = Math.max(w[i] ?? 0, th.getBoundingClientRect().width); });
    if (w.reduce((a, b) => a + b, 0) <= room) break;
  }
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  if (sum <= room) {
    for (const t of tabs) { t.style.tableLayout = 'fixed'; t.style.width = `${Math.ceil(sum)}px`; heads(t).forEach((th, i) => { th.style.width = `${(100 * (w[i] ?? 0) / sum).toFixed(3)}%`; }); }
    return;
  }
  // too wide: a column of dropdowns, boxes or ticks can't wrap, so it keeps the width its widest one needs, and only the columns of
  // words share what is left (OakBarn Brewery, 2026-12-29 picture of the Interface/Ports tables: "scroll bars???": a share smaller
  // than its dropdown pushed the dropdown out of its column, and each table got a sideways scroll bar)
  const fixed = [];
  for (const t of tabs) for (const tr of t.rows) [...tr.cells].forEach((td, i) => {
    const ctl = [...td.querySelectorAll('select, input, button')].filter(e => e.offsetParent);
    if (!ctl.length) return;
    const cs = getComputedStyle(td), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    fixed[i] = Math.max(fixed[i] ?? 0, Math.ceil(Math.max(...ctl.map(e => e.getBoundingClientRect().width)) + pad + 1));
  });
  // a fixed column is never narrower than the longest word of its heading (Show, Import), so the headings don't run into each other
  const ruler = document.createElement('canvas').getContext('2d');
  // and no column of words is narrower than its longest word (a Port number, Workspace), so a word is never cut or run into the next
  const least = [], wordOf = el => { const cs = getComputedStyle(el); ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return Math.ceil(Math.max(0, ...el.textContent.split(/\s+/).map(x => ruler.measureText(x).width)) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 2); };
  for (const t of tabs) heads(t).forEach((th, i) => { const h = wordOf(th); if (fixed[i]) fixed[i] = Math.max(fixed[i], h); else least[i] = Math.max(least[i] ?? 0, h); });
  for (const t of tabs) for (const tr of [...t.rows].slice(1)) [...tr.cells].forEach((td, i) => { if (!fixed[i] && !td.querySelector('code')) least[i] = Math.max(least[i] ?? 0, wordOf(td)); });
  const fixedSum = fixed.reduce((a, b) => a + (b ?? 0), 0), free = Math.max(0, room - fixedSum);
  const wordSum = w.reduce((a, b, i) => a + (fixed[i] ? 0 : b), 0) || 1;
  let px = w.map((x, i) => fixed[i] ? fixed[i] : Math.max(least[i] ?? 0, Math.floor(free * x / wordSum)));
  // what the longest words took is taken back from the columns that still have more than their least
  let over = px.reduce((a, b) => a + b, 0) - room;
  if (over > 0) {
    const spare = px.map((x, i) => fixed[i] ? 0 : Math.max(0, x - (least[i] ?? 0))), spareSum = spare.reduce((a, b) => a + b, 0);
    if (spareSum > 0) px = px.map((x, i) => x - Math.ceil(Math.min(over, spareSum) * spare[i] / spareSum));
  }
  // a very narrow window: still too wide, so the columns of words shrink to fit and a long word breaks (.fitBreak) rather than the
  // table getting a sideways scroll bar (Rule 2.84)
  over = px.reduce((a, b) => a + b, 0) - room;
  const brk = over > 0;
  if (brk) { const ws = px.reduce((a, b, i) => a + (fixed[i] ? 0 : b), 0) || 1; px = px.map((x, i) => fixed[i] ? x : Math.max(20, Math.floor(x - over * x / ws) - 1)); }
  for (const t of tabs) t.classList.toggle('fitBreak', brk);
  const total = px.reduce((a, b) => a + b, 0);
  for (const t of tabs) {
    t.style.tableLayout = 'fixed'; t.style.width = `${Math.max(total, 1)}px`;
    heads(t).forEach((th, i) => { th.style.width = `${px[i] ?? 0}px`; });
  }
}
function fitTables() {
  const same = [...document.querySelectorAll('table.sameCols')].filter(t => t.offsetParent);
  if (same.length > 1) sameCols(same);
  for (const t of document.querySelectorAll(FIT_TABLES)) {
    if (!t.offsetParent || (same.length > 1 && same.includes(t))) continue;
    t.classList.remove('fitNarrow', 'fitWrap', 'fitOneWordBreak');
    if (fitOne(t)) t.classList.add('fitNarrow');      // a narrower Label box first
    if (fitOne(t)) t.classList.add('fitWrap');      // then the words wrap
    // ... but a name of one long word (MB_62_Analog_Big_Mac_Volume_Sensor_B1) has no place to wrap: it keeps its whole width on one line
    // (Rule 2.89), the other columns wrap around it, and only when the table is still too wide does it break, inside its own column. It
    // never runs over the column beside it (OakBarn Brewery, 2026-12-31, Volume Meters page: "brucontrol name word wrap")
    if (t.classList.contains('fitWrap')) {
      for (const td of t.querySelectorAll('td')) td.classList.toggle('oneWord', !td.querySelector('input, select, textarea, button') && /^\S{13,}$/.test(td.textContent.trim()));
      if (fitOne(t)) t.classList.add('fitOneWordBreak');
    }
  }
}
let fitQueued = false;
const fitSoon = () => { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitTables(); }); };
new MutationObserver(fitSoon).observe(document.body, { childList: true, subtree: true });
window.addEventListener('resize', fitSoon);
