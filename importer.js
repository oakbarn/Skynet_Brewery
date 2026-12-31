// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Skynet BruControl Importer (Rule 15.4, Fritz 2026-11-06). The second door of the same Skynet program: it uses the Panel's
// own code, Templates, pictures and Rules, so what it makes matches the Panel exactly. It runs on Windows, on the computer
// that has BruControl, opens in its own clean window and needs no Brain, boards or sign-in.
// Step 1 Welcome, step 2 pick the BruControl config file. The import steps come next.
// It only READS BruControl's files and never changes them. It listens on this computer only (127.0.0.1).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { defaultFolders, findConfigs, BACKUP_FOLDER, summarize, settingsFile, loadSettings, saveSettings, pickFolderScript, pickFileScript, isConfigName, isBackupName, resolveFolder, importFolder, importFileName, IMPORT_LATEST, buildSchemaFile, makeImportCopy, findBruControlTheme, readClues, dropEmptyInterfaces, dropEmptyTabs, renameInterfaces, ifaceNameProblem, applyModules, applyLinks } from './lib/importer.js';
import { ALARM_SOUND_KEYS } from './public/owntypes.js';
import { panelKind, findParts, itemKind, guessPartDetails, cleanPartDetails, PART_PAGES, findVesselDetails, findProbes, findHeaters, guessFermenters, guessChains, connectReport, fermentorNumbers, OPENINGS, COOLING, HEATING, AI_SITES } from './public/importer/connect.js';
import { bruThemeToLook, themeOf, newTabLook } from './public/themes.js';
import { CHILLER_AS_KEYS, BURNER_AS_KEYS, GENERIC_TYPE } from './public/importer/connect.js';
import { openAppWindow, closeAppWindow, importerProfileDir, openInDefaultBrowser } from './lib/appwindow.js';
import { startBrain, brainJob } from './lib/startbrain.js';
import { readVersion } from './lib/version.js';
import { importBruControl } from './lib/bruimport.js';     // the NEW import function, built step by step (Fritz, 2026-11-06)
import { isHeatElem, isCoolPump, HEAT_KEYS, PUMP_METHOD_KEYS } from './public/heatmethod.js';
import { HYDRO_MODELS } from './public/hydrometer.js';
import { buildMediaFile, mediaFileName } from './lib/importmedia.js';
import { vesselsFromFile, pageVessels, fermControls, applyPageVoices, applyHiddenVoices, connInfoText } from './public/importports.js';
import { POT_VALVES, POT_OUTLET, POT_TANGENTIAL, POT_HEAT, POT_SPARGE, POT_STEAM, POT_HERMS, VESSEL_USES } from './public/vesselpot.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PORT = Number(process.env.IMPORTER_PORT ?? 8095);
const WIN = process.platform === 'win32';
const SETTINGS = settingsFile();
const MAX_CONFIG = 100 * 1024 * 1024;
const IMPORT_DIR = importFolder(ROOT);     // C:\Brewing\Import (Fritz, 2026-11-06)
const MEDIA_DIR = process.env.SKYNET_MEDIA_DIR || path.join(ROOT, 'media');     // the Panel's media folder (copies go to Images\User, sounds\User)

// ---- The Build page (OakBarn Brewery, 2026-11-08: "Connect to your Brewery will use the same Build page as in Skynet Panel"; "The
// Only thing I see is the Process Icon needs to be greyed Out"). The Importer starts the Skynet Panel itself (server.js) on its own
// port and its own folder, Brewing\Import\build, with SKYNET_IMPORT_BUILD=1: no board is connected and Processes are greyed out. The
// imported Tabs, Devices and Widgets are put in that folder first; what is built there comes back into the Schema when it is saved.
const BUILD_PORT = Number(process.env.IMPORTER_BUILD_PORT ?? PORT + 1);
const BUILD_DIR = path.join(IMPORT_DIR, 'build');
const PROGRESS = path.join(IMPORT_DIR, 'progress.json');      // the answers so far, by config file (come back later)
function readProgress() { try { const j = JSON.parse(fs.readFileSync(PROGRESS, 'utf8')); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }
const BUILD_CONFIG = path.join(BUILD_DIR, 'config', 'brewery.json');
const build = { child: null, key: '' };
const SCHEMA_KEYS = ['devices', 'workspaces', 'elements', 'graphics', 'probes', 'autostart'];
function readBuild(copy) {
  try { const c = JSON.parse(fs.readFileSync(BUILD_CONFIG, 'utf8')); return c.importFor === copy ? c : null; } catch { return null; }
}
function writeBuild(conv, copy) {
  fs.mkdirSync(path.dirname(BUILD_CONFIG), { recursive: true });
  const c = { title: 'BruControl Importer: Build page', port: BUILD_PORT, mediaRoots: [MEDIA_DIR], theme: conv.theme, units: conv.units, importFor: copy };
  for (const k of SCHEMA_KEYS) c[k] = conv[k] ?? [];
  fs.writeFileSync(BUILD_CONFIG, JSON.stringify(c, null, 2));
}
const buildUp = () => new Promise(ok => { const r = http.get({ host: '127.0.0.1', port: BUILD_PORT, path: '/login.html', timeout: 1000 }, x => { x.resume(); ok(true); }); r.on('error', () => ok(false)); r.on('timeout', () => { r.destroy(); ok(false); }); });
async function startBuild() {
  if (build.child && build.child.exitCode === null && await buildUp()) return;
  build.key = crypto.randomBytes(32).toString('hex');
  build.child = spawn(process.execPath, ['--no-warnings', path.join(ROOT, 'server.js')], { cwd: ROOT, stdio: 'ignore', windowsHide: true,
    env: { ...process.env, SKYNET_IMPORT_BUILD: '1', SKYNET_IMPORT_KEY: build.key, PORT: String(BUILD_PORT), SKYNET_WINDOW: 'none', SKYNET_MINIMIZE: '',
      BREWPANEL_CONFIG: BUILD_CONFIG, BREWPANEL_DATA: path.join(BUILD_DIR, 'data'), BREWPANEL_PROCESSES: path.join(BUILD_DIR, 'processes') } });
  build.child.on('error', () => {});
  for (let i = 0; i < 60; i++) { if (await buildUp()) return; await new Promise(r => setTimeout(r, 250)); }
  throw new Error('The Build page did not start. Close the Importer and try again.');
}
// the Edit layout bar of the Panel's Build Tab, each choice with its own hover help (the Panel's text, so they always match)
const BAR_NAMES = { devKind: 'Device Type', devAdd: 'Add Device', vesselPick: 'Vessel', cloneDev: '⧉ Clone Device', wgtKind: 'Widget Type',
  wgtAdd: 'Add Widget', addBoolean: 'Boolean ➕', addIpType: 'Elbows, Tees ...', addVesselType: 'Add equipment ➕' };
function buildButtons() {
  let html = ''; try { html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8'); } catch { return []; }
  const a = html.indexOf('id="editBar"'), b = html.indexOf('id="editInfo"', a);
  if (a < 0 || b < 0) return [];
  const out = [], seg = html.slice(a, b), re = /<(button|select)\b([^>]*)>([\s\S]*?)<\/\1>/g, attr = (s, k) => (new RegExp(`\\b${k}="([^"]*)"`).exec(s) ?? [])[1] ?? '';
  for (let x; (x = re.exec(seg));) {
    const at = x[2], title = attr(at, 'title'); if (!title) continue;
    const id = attr(at, 'id'), head = attr(at, 'data-head');
    const label = BAR_NAMES[id] || head || x[3].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    if (label) out.push({ label, help: title.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&') });
  }
  return out;
}
const stopBuild = () => { try { build.child?.kill(); } catch { /* already gone */ } build.child = null; };
process.on('exit', stopBuild);

// Windows' real Documents folder (it may have been moved to OneDrive or another drive)
function documentsFolder() {
  if (!WIN) return '';
  try {
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "[Console]::Out.Write([Environment]::GetFolderPath('MyDocuments'))"], { encoding: 'utf8', timeout: 8000, windowsHide: true });
    return r.status === 0 ? r.stdout.trim() : '';
  } catch { return ''; }
}
const CANDIDATES = defaultFolders(process.env, documentsFolder());
const settings = loadSettings(SETTINGS);
let boxOpen = false;      // a Windows Open or Browse For Folder box is showing
// Launch Skynet: starting, started (the Importer then stops) or failed (with why)
let launch = { state: 'idle', text: '' };
let converted = null;      // the last converted Import Copy: { file, copy, conv, report }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
function sendFile(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const body = req => new Promise((ok, bad) => {
  let s = ''; req.on('data', d => { s += d; if (s.length > 1e6) { bad(new Error('Too much')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { bad(new Error('Bad request')); } });
});
const isConfig = p => typeof p === 'string' && path.isAbsolute(p) && isConfigName(path.basename(p));

// the Windows Open box for the config file itself (Fritz, 2026-11-06)
function pickFile(start) {
  return new Promise(ok => {
    if (!WIN) return ok({ picked: '', none: true });
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-Command', pickFileScript(start)], { windowsHide: true });
    let out = ''; ps.stdout.on('data', d => { out += d; });
    ps.on('error', () => ok({ picked: '', none: true }));
    ps.on('close', () => ok({ picked: out.trim() }));
  });
}
function pickFolder(start) {
  return new Promise(ok => {
    if (!WIN) return ok({ picked: '', none: true });
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-Command', pickFolderScript(start)], { windowsHide: true });
    let out = ''; ps.stdout.on('data', d => { out += d; });
    ps.on('error', () => ok({ picked: '', none: true }));
    ps.on('close', () => ok({ picked: out.trim() }));
  });
}

// The brewer's Connect your brewery answers, checked against the parts this import found: only known vessels, pumps and valves,
// only the known end kinds; anything else is dropped (a missing answer leaves the item loose, never a wrong pipe)
// the Vessels page answers (OakBarn Brewery, 2026-11-08): yes or no for each part, a manual valve kind, the heaters and probe found
function vesselDetails(d) {
  const yn = x => (x === 'yes' ? 'yes' : 'no'), id = x => (x && typeof x.id === 'string' ? { id: x.id.slice(0, 120), label: String(x.label ?? x.id).slice(0, 80) } : null);
  const size = x => { const n = Number(x); return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 1000) / 1000 : undefined; };
  const of = (list, x, none = 'none') => (list.some(([k]) => k === x) ? x : none);
  return { volume: size(d.volume), use: of(VESSEL_USES, d.use, ''), ...(typeof d.heatScript === 'string' ? { heatScript: d.heatScript.slice(0, 160) } : {}), ...(d.handLit === true ? { handLit: true } : {}), outlet: of(POT_OUTLET, d.outlet), outletValve: of(POT_VALVES, d.outletValve, ''),
    tangential: of(POT_TANGENTIAL, d.tangential), tangentialValve: of(POT_VALVES, d.tangentialValve, ''), heat: of(POT_HEAT, d.heat),
    sparge: of(POT_SPARGE, d.sparge), steam: of(POT_STEAM, d.steam), herms: of(POT_HERMS, d.herms),
    motorValve: typeof d.motorValve === 'string' ? d.motorValve.slice(0, 120) : '',
    heaters: (Array.isArray(d.heaters) ? d.heaters : []).map(id).filter(Boolean).slice(0, 8), heater: id(d.heater), probe: id(d.probe) };
}
function connectAnswers(sent, found) {
  const parts = found?.parts ?? { vessels: [], pumps: [], valves: [] };
  if (!sent || typeof sent !== 'object') return { parts, chains: found?.chains ?? [], fermenters: found?.fermenters ?? [], places: {} };
  const vessels = Array.isArray(sent.vessels) ? sent.vessels.filter(v => v && /^[\w ~#-]{1,40}$/.test(v.key) && typeof v.name === 'string')
    .map(v => ({ key: v.key, name: v.name.slice(0, 40), side: v.side === 'cold' ? 'cold' : 'hot',
      ...(typeof v.template === 'string' && /^[\w-]{1,80}$/.test(v.template) ? { template: v.template } : {}),
      ...(v.details && typeof v.details === 'object' ? { details: vesselDetails(v.details) } : {}) })) : parts.vessels;
  const p2 = { ...parts, vessels };
  const ids = new Set([...parts.pumps, ...parts.valves].map(i => i.id)), keys = new Set(vessels.map(v => v.key)), ats = new Set(OPENINGS.map(([k]) => k));
  const end = e => {
    if (!e || typeof e !== 'object') return null;
    if (e.kind === 'vessel') return keys.has(e.key) && ats.has(e.at) ? { kind: 'vessel', key: e.key, at: e.at } : null;
    if (e.kind === 'pump') return ids.has(e.id) ? { kind: 'pump', id: e.id, side: e.side === 'in' ? 'in' : 'out' } : null;
    if (e.kind === 'valve') return ids.has(e.id) ? { kind: 'valve', id: e.id } : null;
    if (e.kind === 'qd') return { kind: 'qd', sex: e.sex === 'female' ? 'female' : 'male', shut: !!e.shut, n: Math.max(1, Math.min(99, Number(e.n) || 1)) };
    if (e.kind === 'manifold') return { kind: 'manifold', n: Math.max(1, Math.min(99, Number(e.n) || 1)) };
    if (e.kind === 'tee') return { kind: 'tee', n: Math.max(1, Math.min(999, Number(e.n) || 1)) };
    return ['tap', 'drain', 'none'].includes(e.kind) ? { kind: e.kind } : null;
  };
  const src = s => ['name', 'script', 'picture', 'ai', 'you', 'guess'].includes(s) ? s : 'you';
  const chains = (Array.isArray(sent.chains) ? sent.chains : []).map(c => ({ start: end(c?.start),
    steps: (Array.isArray(c?.steps) ? c.steps : []).map(s => ({ to: end(s?.to), by: s?.by === 'hose' ? 'hose' : 'pipe', source: src(s?.source), ...(s?.ok ? { ok: true } : {}),
      ...(s?.by !== 'hose' && (s?.dir === 'left' || s?.dir === 'right') ? { dir: s.dir } : {}), ...(s?.fit === 'elbow' || s?.fit === 'tee' ? { fit: s.fit } : {}) })).filter(s => s.to) }))
    .filter(c => c.start && c.steps.length);
  const one = v => (typeof v === 'string' && v.length < 200 ? v : '');
  const fermenters = (Array.isArray(sent.fermenters) ? sent.fermenters : []).filter(f => keys.has(f?.vessel)).map(f => ({ vessel: f.vessel,
    cooling: one(f.cooling), heating: one(f.heating), feed: one(f.feed), ret: one(f.ret), coolPump: one(f.coolPump), warmPump: one(f.warmPump),
    probe: one(f.probe), pressure: one(f.pressure), source: f.source === 'you' ? 'you' : 'guess' }));
  const places = {};
  for (const [k, v] of Object.entries(sent.places && typeof sent.places === 'object' ? sent.places : {})) if (Number.isFinite(v?.x) && Number.isFinite(v?.y)) places[String(k).slice(0, 120)] = { x: Math.round(v.x * 1000) / 1000, y: Math.round(v.y * 1000) / 1000 };
  return { parts: p2, chains, fermenters, places };
}

// the item pages' answers, kept only when they make sense (OakBarn Brewery, 2026-11-08)
function partsAnswers(parts, conv) {
  const names = new Set((conv.elements ?? []).map(e => e.name)), out = {};
  for (const page of PART_PAGES) {
    const a = parts?.[page.kind]; if (!a || typeof a !== 'object') continue;
    const items = (Array.isArray(a.items) ? a.items : []).filter(i => names.has(i?.name)).slice(0, 500).map(i => ({ name: i.name, ...cleanPartDetails(page.kind, i) }));
    const extras = (Array.isArray(a.extras) ? a.extras : []).slice(0, 100).map((x, n) => ({ name: String(x?.name ?? '').trim().slice(0, 40) || `${page.one} ${items.length + n + 1}`, ...cleanPartDetails(page.kind, x) }));
    out[page.kind] = { count: items.length + extras.length, items, extras };
  }
  return out;
}
// the Control Type columns (OakBarn Brewery, 2026-11-08): a Heating Element (Rule 6.19) or a Cool / Warm Pump (Rule 6.21) starts with
// its Primary method, and every other method ticked gets its one-click spot; the rest are kept in itemDetails for the record
function applyMethods(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  // a heater or cooler a Fermentor Control runs (heats and cools on one probe) stays as the Fermentor needs it: the Dead Band is its control
  const inFerm = new Set((elements ?? []).filter(e => e.type === 'fermentor').flatMap(e => [e.heat, e.cool]));
  for (const kind of ['heater', 'fermheat', 'fermcool', 'burner', 'pump']) for (const it of details?.[kind]?.items ?? []) {
    const el = by.get(it.name); if (!el || !Array.isArray(it.methods) || inFerm.has(el.name)) continue;
    const keys = isHeatElem(el) ? HEAT_KEYS : isCoolPump(el) ? PUMP_METHOD_KEYS : null; if (!keys) continue;
    if (keys.includes(it.primary)) el.heatMethod = it.primary;
    // Heats or Cools reaches Skynet as the Hysteresis Offset's sign (Rule 6.19, Direction: minus heats, plus cools)
    if (typeof el.onOffset === 'number' && el.onOffset !== 0 && (it.source === 'cool' || it.source === 'electric' || kind !== 'heater')) el.onOffset = (it.source === 'cool' || kind === 'fermcool' ? 1 : -1) * Math.abs(el.onOffset);
    for (const k of keys) if (k !== 'onoff') { if (it.methods.includes(k)) el['methodSpot_' + k] = true; else delete el['methodSpot_' + k]; }
  }
}
// each vessel's probes with their Probe Type (the Probe page's answer, in the Panel's words), the probe its heater runs on first, so the
// Setup Interview's vessel starts on it (OakBarn Brewery, 2026-12-16: "Not enough info with the scripts to tie these to the HLT vessel?"
// ... "It was Choose, I picked the One wire which is wrong"): a vessel's probe is found by its Interface and Port
function vesselProbeTypes(vessels, elements, details) {
  const byKey = new Map((elements ?? []).filter(e => e.device != null && e.channel != null).map(e => [`${e.device}|${e.channel}`, e]));
  const answer = new Map((details?.probe?.items ?? []).map(it => [it.name, it.probe]));
  for (const v of vessels ?? []) {
    if (!Array.isArray(v.probes) || !v.probes.length) continue;
    const inputs = new Set((v.heaters ?? []).map(h => byKey.get(h.key)?.input).filter(Boolean));
    for (const p of v.probes) { const el = byKey.get(p.key); if (!el || el.type !== 'temperature') continue;
      const words = answer.get(el.name) || guessPartDetails(el, 'probe').probe; if (words) p.probeType = words;
      if (inputs.has(el.name)) p.heaterProbe = true; }
    v.probes.sort((a, b) => (b.heaterProbe ? 1 : 0) - (a.heaterProbe ? 1 : 0));
  }
}
// the Hydrometers page (Rule 6.25): a BruControl Hydrometer Input is a Skynet Hydrometer Device; the Template, Tilt Color and Hardware
// ID picked on the page go onto it (the Panel's Properties show the same three)
function applyHydros(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  for (const it of details?.hydro?.items ?? []) {
    const el = by.get(it.name); if (el?.type !== 'hydrometer') continue;
    // the Hydrometer type and Tilt Color reach the Panel's hydrometer Device (OakBarn Brewery, 2026-12-16: "Make sure Type and Color are
    // updated in the Skynet Panel"): a typed User defined kind is the Panel's Other hydrometer; a Color only on a Tilt, a Hardware ID only on the others
    const model = HYDRO_MODELS[it.hydro] ? it.hydro : it.hydro ? 'other' : '';
    if (model) { el.model = model; el.connection = HYDRO_MODELS[model].conns[0]; el.precision = HYDRO_MODELS[model].decimals; el.avgWeight = HYDRO_MODELS[model].smooth; }
    const tilt = HYDRO_MODELS[el.model]?.idBy === 'color';
    if (tilt && it.color) el.color = it.color;
    if (!tilt) delete el.color;
    if (!tilt && it.hwId) el.hwId = it.hwId;
    if (tilt) delete el.hwId;
  }
}
// the Floats page (OakBarn Brewery, 2026-12-16: "Make sure that the Float Type and Contact are updated in Skynet Panel"): a Float is the
// Panel's Float / level switch (a Digital In shown as a switch, FULL / LOW), and its Contact is its Active Low: Normally Closed = Active Low
const FLOAT_LOOK = { mode: 'switch', onText: 'FULL', offText: 'LOW', onDelay: 2, offDelay: 2 };
// the other item pages (OakBarn Brewery, 2026-12-16: "Make sure that all answers in the import interview are transferred to Skynet"): a
// Panel kind picked (Probe Type, Device type) sets what the Panel's Add menu sets for it, on an item of that kind of Device
function applyPanelKinds(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  const kindOn = (el, words) => { const k = panelKind(words); if (!k || k[1] !== el.type) return false;
    // a probe kept the same kind keeps BruControl's own calibration (an NTC's Steinhart-Hart numbers); another kind starts on the Panel's settings
    if (el.type === 'temperature') { if (k[3]?.sensor === el.sensor && (el.sensor !== 'ntc' || !el.beta || el.beta === k[3].beta)) return true;
      for (const x of ['sensor', 'tcType', 'r0', 'beta', 'series', 'wires', 'shA', 'shB', 'shC']) delete el[x]; }
    Object.assign(el, structuredClone(k[3] ?? {})); return true; };
  for (const it of details?.probe?.items ?? []) { const el = by.get(it.name); if (el && it.probe) kindOn(el, it.probe); }
  for (const it of details?.din?.items ?? []) { const el = by.get(it.name); if (el && it.input) kindOn(el, it.input); }
  for (const it of details?.ph?.items ?? []) { const el = by.get(it.name); if (el && it.signal) kindOn(el, it.signal); }
  for (const [page, key, most] of [['pressure', 'sensor', 'range'], ['volume', 'meter', 'most']]) for (const it of details?.[page]?.items ?? []) {
    const el = by.get(it.name); if (!el) continue;
    if (it[key]) kindOn(el, it[key]);
    if (el.type === 'analogIn' && Number.isFinite(it[most]) && it[most] > 0) el.rangeHigh = it[most];
  }
  for (const it of details?.valve?.items ?? []) { const el = by.get(it.name); if (el?.subtype === 'valve' && ['electric', 'manual'].includes(it.valve)) el.valveType = it.valve; }      // a Manual Valve keeps its Port, as in the Panel (Help 29)
  for (const it of details?.flow?.items ?? []) { const el = by.get(it.name); if (el?.type === 'flowMeter' && Number.isFinite(it.pulses) && it.pulses > 0) el.pulsesPerUnit = it.pulses; }
}
function applyFloats(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  for (const it of details?.float?.items ?? []) {
    const el = by.get(it.name); if (el?.type !== 'digitalIn') continue;
    for (const [k, v] of Object.entries(FLOAT_LOOK)) if (el[k] === undefined) el[k] = v;
    if (it.contact === 'nc') el.activeLow = true; else if (it.contact === 'no') el.activeLow = false;
    if (it.mount === 'movable') el.floatMount = 'movable'; else if (it.mount === 'fixed') el.floatMount = 'fixed';      // Fixed or Movable (Rule 6.59)
  }
}
// the Gas Burners page (OakBarn Brewery, 2026-12-15): as in the Panel the Gas Valve IS the Burner (Rule 2.75); its Gas Type, Flame Out
// and Igniter (found by its BruControl name) go onto it
function applyBurners(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  const byBru = new Map((elements ?? []).filter(e => e.bru?.name).map(e => [e.bru.name, e]));
  for (const it of details?.burner?.items ?? []) {
    const el = by.get(it.name); if (!el) continue;
    el.gasBurner = true;
    if (el.type === 'digitalOut' && el.subtype !== 'element' && !el.gasValve) el.gasValve = 'solenoid';      // a Heating Element with Gas burner On is not a Gas Valve
    if (it.gas) el.gasType = it.gas;
    if (it.flameOut) el.flameOut = it.flameOut;
    const ig = it.igniter ? byBru.get(it.igniter) : null;
    if (ig && ig.name !== el.name) el.flameIgniter = ig.name;
  }
}
// the Igniters page (OakBarn Brewery, 2026-12-31: "The ignitors need their own category as they are DO@Igniter"): each igniter becomes the
// built-in Igniter of the Gas Burner picked for it (Rule 6.49: it keeps its own Port, .burnerOf = the Burner's Name), and the Burner's
// Igniter is it. A Burner already given an igniter keeps the first one
function applyIgniters(elements, details) {
  const by = new Map((elements ?? []).map(e => [e.name, e]));
  const byBru = new Map((elements ?? []).filter(e => e.bru?.name).map(e => [e.bru.name, e]));
  for (const it of details?.igniter?.items ?? []) {
    const ig = by.get(it.name), b = it.burner ? byBru.get(it.burner) : null;
    if (!ig?.igniter || !b?.gasValve || b === ig) continue;
    if (b.flameIgniter && b.flameIgniter !== ig.name && by.get(b.flameIgniter)?.burnerOf === b.name) continue;
    ig.burnerOf = b.name; b.flameIgniter = ig.name;
    if (!b.ignition || b.ignition === 'hand') b.ignition = 'elec';
  }
}
async function api(req, res, p, q) {
  const m = req.method;
  if (p === '/api/ping' && m === 'GET') return json(res, 200, { ok: true });     // the window checks the Importer is still running
  if (p === '/api/start' && m === 'GET') {
    // Always Documents\BruControl first (Fritz, 2026-11-06); the person points elsewhere when their config is not there
    const home = CANDIDATES[0] ?? '';
    // the page starts in BruControl's Config Backup folder (OakBarn Brewery, 2026-12-25: "Default to Documents\BruControl\Backup because
    // that is what BruControl does"), Documents\BruControl when there is none
    let backups = ''; try { const d = fs.readdirSync(home, { withFileTypes: true }).find(e => e.isDirectory() && BACKUP_FOLDER.test(e.name)); if (d) backups = path.join(home, d.name); } catch { /* no folder */ }
    // a file already exported (PR 965 test run, new item 14): its time, for the big red box on the Welcome page
    let exported = null; try { exported = fs.statSync(path.join(IMPORT_DIR, IMPORT_LATEST)).mtimeMs; } catch { /* none yet */ }
    if (exported && exported <= (settings.exportForgot ?? 0)) exported = null;      // forgotten by a fresh start; a new export shows again
    return json(res, 200, { exported, version: readVersion(ROOT).version || '', windows: WIN, importFolder: IMPORT_DIR, defaultFolder: home, backupFolder: backups, folder: backups || home, lastFolder: settings.folder ?? '', file: settings.file ?? '', safetyAck: settings.safetyAck ?? '' });
  }
  // a fresh start (OakBarn Brewery, 2026-12-27: "If I start afresh, I want to start afresh"): the Welcome page's red "You already
  // exported a file" box is forgotten. Only the Importer's memory of it: the exported file itself and the Panel's Schemas are not touched
  if (p === '/api/fresh' && m === 'POST') {
    try { settings.exportForgot = fs.statSync(path.join(IMPORT_DIR, IMPORT_LATEST)).mtimeMs; saveSettings(SETTINGS, settings); } catch { /* no export yet */ }
    return json(res, 200, { ok: true });
  }
  // the Safety First pop-up was acknowledged on this computer (OakBarn Brewery, 2026-12-21): kept with its date, never asked again
  if (p === '/api/safety' && m === 'POST') { settings.safetyAck = new Date().toISOString(); try { saveSettings(SETTINGS, settings); } catch { /* asked again next time */ } return json(res, 200, { ok: true }); }
  // an outside link (an AI site, a Help link) opens in the default browser, not in the Importer's own clean window (public/extlinks.js);
  // the Importer only listens on this computer, so the page is always on it
  if (p === '/api/openlink' && m === 'POST') { let url = ''; try { url = String((await body(req))?.url ?? ''); } catch { /* nothing to open */ } return json(res, 200, { opened: openInDefaultBrowser(url) }); }
  if (p === '/api/configs' && m === 'GET') return json(res, 200, findConfigs(resolveFolder(q.get('folder') ?? '')));
  if (p === '/api/folder' && m === 'POST') {
    const { folder } = await body(req);
    if (typeof folder !== 'string' || !folder.trim()) return json(res, 400, { error: 'No folder given.' });
    const list = findConfigs(resolveFolder(folder));
    // only a folder that is there is remembered; a settings file that cannot be written never stops the Look
    if (list.exists) { settings.folder = list.folder; try { saveSettings(SETTINGS, settings); } catch { /* not remembered */ } }
    return json(res, 200, list);
  }
  // One Windows box at a time: a second click while one is open says so, instead of opening another one behind it
  if ((p === '/api/pick-file' || p === '/api/pick-folder') && m === 'POST') {
    const { start } = await body(req);
    if (boxOpen) return json(res, 200, { picked: '', busy: true });
    boxOpen = true;
    try { return json(res, 200, p === '/api/pick-file' ? await pickFile(resolveFolder(start) || CANDIDATES[0] || '') : await pickFolder(resolveFolder(start ?? ''))); }
    finally { boxOpen = false; }
  }
  // the boards' connection information as text (OakBarn Brewery, 2026-12-29; "It should read the one imported"): the file being imported
  // (the page sends it once picked), else the one page 3 starts on: the newest BruControl backup (.bak) of the config BruControl used last,
  // else the first config file there; none: { pick: true } and the page opens the Windows Open box
  if (p === '/api/conninfo' && m === 'POST') {
    let { file } = await body(req); file = String(file ?? '');
    if (!file) { const home = CANDIDATES[0] ?? ''; let start = home;
      try { const d = fs.readdirSync(home, { withFileTypes: true }).find(e => e.isDirectory() && BACKUP_FOLDER.test(e.name)); if (d) start = path.join(home, d.name); } catch { /* no folder */ }
      const files = (() => { try { return findConfigs(start).files; } catch { return []; } })();
      file = (files.find(f => f.isBackup) ?? files[0])?.path ?? ''; }
    if (!file) return json(res, 200, { pick: true });
    if (!isConfig(file) || !fs.existsSync(file)) return json(res, 400, { error: 'Pick a BruControl config file (.brucfg) or backup (.bak).' });
    if (fs.statSync(file).size > MAX_CONFIG) return json(res, 400, { error: 'That file is too big to be a BruControl config file.' });
    try {
      const { conv } = importBruControl(fs.readFileSync(file, 'utf8')), base = path.basename(file);
      const items = (conv.elements ?? []).filter(e => e.device).map(e => ({ iface: e.device }));
      const name = `BruControl_Connection_Information_${base.replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '_')}.txt`;
      return json(res, 200, { file, name, text: connInfoText(base, conv.devices ?? [], items, new Date().toLocaleString()) });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }
  if (p === '/api/peek' && m === 'GET') {
    const file = q.get('file') ?? '';
    if (!isConfig(file)) return json(res, 400, { error: 'That is not a BruControl config file (.brucfg) or backup (.bak).' });
    try {
      const st = fs.statSync(file);
      if (st.size > MAX_CONFIG) return json(res, 400, { error: 'That file is too big to be a BruControl config file.' });
      return json(res, 200, summarize(fs.readFileSync(file, 'utf8')));
    } catch (e) { return json(res, 400, { error: e.code === 'ENOENT' ? 'That file is not there any more.' : e.message }); }
  }
  if (p === '/api/choose' && m === 'POST') {
    const { file } = await body(req);
    if (!isConfig(file) || !fs.existsSync(file)) return json(res, 400, { error: 'Pick a BruControl config file (.brucfg) or backup (.bak) from the list.' });
    settings.file = file; saveSettings(SETTINGS, settings);
    return json(res, 200, { ok: true, file });
  }
  // Make the Import Copy of the config file and convert the copy (Fritz, 2026-11-06). The first pass brings in the items on a
  // board port and the Tabs; everything else is a Placeholder on its Tab. names: 'skynet' (default) or 'bru' (Rule 15.1).
  if (p === '/api/convert' && m === 'POST') {
    const { file, names, copyMedia, ids, units, labels, shows, styles, links, skips, kinds, ownTypes, future, burnerAs, chillerAs, chillerProbe, sides, skyTabs, newTabs, generic } = await body(req);
    if (!isConfig(file) || !fs.existsSync(file)) return json(res, 400, { error: 'Pick a BruControl config file (.brucfg) or backup (.bak) first.' });
    if (fs.statSync(file).size > MAX_CONFIG) return json(res, 400, { error: 'That file is too big to be a BruControl config file.' });
    // any .bak can be picked, so check it really is a BruControl config file inside before the Import Copy is made
    if (isBackupName(file) && !/<Configuration[\s>]/.test(fs.readFileSync(file, 'utf8').slice(0, 4096))) return json(res, 400, { error: 'That backup (.bak) is not a BruControl config file inside.' });
    const copy = makeImportCopy(file, IMPORT_DIR);
    // Pictures and sounds (Fritz, 2026-11-06): their paths are imported and the files stay where they were, so BruControl keeps
    // working. Each one is also COPIED, never moved (always, OakBarn Brewery 2026-11-08: "just make the copies"), to media\Images\User or media\sounds\User, for a
    // move to a Pi or another computer. A copy already there is kept, never written over.
    const media = (from, to) => {
      try {
        if (!fs.statSync(from).isFile()) return false;
        if (!to) return true;
        const dest = path.join(MEDIA_DIR, ...to.split('/'));
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (!fs.existsSync(dest)) fs.copyFileSync(from, dest, fs.constants.COPYFILE_EXCL);
        return true;
      } catch { return false; }
    };
    const r = importBruControl(fs.readFileSync(copy, 'utf8'), { names: names === 'bru' ? 'bru' : 'skynet', copy: copyMedia !== false, media,
      ids: ids && typeof ids === 'object' ? Object.fromEntries(Object.entries(ids).filter(([k, v]) => typeof v === 'string' && /^[A-Za-z]{1,4}$/.test(v.trim())).slice(0, 50)) : {},
      // the user's own Labels from the items page, by BruControl element ID (OakBarn Brewery, 2026-11-08)
      labels: labels && typeof labels === 'object' ? Object.fromEntries(Object.entries(labels).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, v.trim().slice(0, 40)]).slice(0, 2000)) : {},
      // the Show boxes (OakBarn Brewery, 2026-11-08): ticked = the Label is shown on the Tab, by BruControl element ID
      shows: shows && typeof shows === 'object' ? Object.fromEntries(Object.entries(shows).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'boolean').slice(0, 2000)) : {},
      // a Boolean Widget's Style and Linked Device from the Switches page (Rule 1.20), by BruControl element ID
      styles: styles && typeof styles === 'object' ? Object.fromEntries(Object.entries(styles).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'string' && /^\w{1,20}$/.test(v)).slice(0, 2000)) : {},
      links: links && typeof links === 'object' ? Object.fromEntries(Object.entries(links).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'string' && /^[\w-]{1,64}$/.test(v)).slice(0, 2000)) : {},
      // the items left out on the Importer pages (Import tick unticked, 2026-12-15), by BruControl element ID
      skips: Array.isArray(skips) ? skips.filter(k => typeof k === 'string' && /^[\w-]{1,64}$/.test(k)).slice(0, 5000) : [],
      // Pumps, Valves or Igniters, the page each one is on (Belongs To, 2026-12-31), by BruControl element ID: a pick there changes the Device
      kinds: kinds && typeof kinds === 'object' ? Object.fromEntries(Object.entries(kinds).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'string' && /^[a-z]{1,12}$/.test(v)).slice(0, 5000)) : {},
      // Fans, Contactors and Alarm Lights (Rule 6.63), by BruControl element ID: the kind, a Contactor's heater (its BruControl name), what comes on with an Alarm Light
      ownTypes: ownTypes && typeof ownTypes === 'object' ? Object.fromEntries(Object.entries(ownTypes).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && ['fan', 'contactor', 'alight'].includes(v?.kind)).slice(0, 5000)
        .map(([k, v]) => [k, { kind: v.kind, ...(v.kind === 'contactor' ? { which: v.which === 'relay' ? 'relay' : 'contactor', ...(typeof v.feeds === 'string' && v.feeds.length <= 80 ? { feeds: v.feeds } : {}) } : {}), ...(v.kind === 'alight' ? { sound: ALARM_SOUND_KEYS.includes(v.sound) ? v.sound : 'none' } : {}) }])) : {},
      // Future Use: No Hardware Yet on the Review page (PR 965 test run, item 6), by BruControl element ID
      future: Array.isArray(future) ? future.filter(k => typeof k === 'string' && /^[\w-]{1,64}$/.test(k)).slice(0, 5000) : [],
      // what each gas burner comes in as on the Gas Burners page (2026-12-19): only 'element' is sent, a Gas Valve is the start
      burnerAs: burnerAs && typeof burnerAs === 'object' ? Object.fromEntries(Object.entries(burnerAs).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && BURNER_AS_KEYS.includes(v)).slice(0, 500)) : {},
      // how each glycol chiller comes in on the Glycol Chillers page (Rule 6.48): a Ferment Chiller by a method, a Manual one, or a plain output
      chillerAs: chillerAs && typeof chillerAs === 'object' ? Object.fromEntries(Object.entries(chillerAs).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && CHILLER_AS_KEYS.includes(v)).slice(0, 500)) : {},
      // the glycol probe a Hysteresis chiller is run by (PR 965 test run, item 12), by BruControl element ID: the probe's BruControl name
      chillerProbe: chillerProbe && typeof chillerProbe === 'object' ? Object.fromEntries(Object.entries(chillerProbe).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && typeof v === 'string' && v.length <= 80).slice(0, 500)) : {},
      // Hot Side (Brewery) or Cold Side (Fermentation) of each Device, from the Review page (2026-12-21), by BruControl element ID
      sides: sides && typeof sides === 'object' ? Object.fromEntries(Object.entries(sides).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && (v === 'hot' || v === 'cold')).slice(0, 5000)) : {},
      // the Skynet Tab picked on Interface/Ports (2026-12-28), by BruControl element ID
      // the three Skynet Tabs, or a Tab of the brewer's own made with + Add Tab ('tab:' and its ID, its Name in newTabs; 2026-12-31)
      skyTabs: skyTabs && typeof skyTabs === 'object' ? Object.fromEntries(Object.entries(skyTabs).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && (['hot', 'ferm', 'hold'].includes(v) || /^tab:[A-Z][A-Z0-9]{0,3}$/.test(v))).slice(0, 5000)) : {},
      newTabs: Array.isArray(newTabs) ? newTabs.filter(t => t && /^[A-Z][A-Z0-9]{0,3}$/.test(t.id) && typeof t.name === 'string' && /^[\w .'&()-]{1,30}$/.test(t.name.trim())).map(t => ({ name: t.name.trim(), id: t.id })).slice(0, 50) : [],
      // the plain Panel type an item was put on (Belongs on, 2026-12-21), by BruControl element ID
      generic: generic && typeof generic === 'object' ? Object.fromEntries(Object.entries(generic).filter(([k, v]) => /^[\w-]{1,64}$/.test(k) && Object.hasOwn(GENERIC_TYPE, v)).slice(0, 5000)) : {} });
    // the Look (Rule 2.39): the Skynet Look closest to the BruControl theme, Office Black when it is not found
    const bt = findBruControlTheme([...CANDIDATES, path.dirname(file)]);
    const look = themeOf(bruThemeToLook(bt?.theme));
    r.conv.theme = look.key;
    for (const w of r.conv.workspaces ?? []) if (!w.color && !w.style) Object.assign(w, newTabLook(look.key));     // each Tab is new: the Look's Tab colors
    // the item pages (Pumps, Heaters, Probes, Valves, Flow Meters, Other): each item's kind and first guesses (OakBarn Brewery, 2026-11-08)
    { const byName = new Map([...(r.conv.elements ?? []), ...(r.leftOut ?? [])].map(e => [e.name, e]));      // a left-out item keeps its page
      for (const it of r.report.portItems ?? []) { const el = byName.get(it.name); it.kind = itemKind(el, it.fermSide);      // a Fermentor Control's heater or cooler: its Ferment page (2026-12-20)
       it.guess = guessPartDetails(el ?? {}, it.kind); } }
    r.conv.units = units === 'Metric' ? 'Metric' : 'US';      // asked at the start (OakBarn Brewery, 2026-11-08)
    r.report.units = r.conv.units;
    r.report.look = { bru: bt?.theme || '', file: bt?.file || '', key: look.key, name: look.name };
    // Connect your brewery (Fritz, 2026-11-07): the parts, and the first guesses from the names, the Scripts and the pictures
    const clues = readClues(fs.readFileSync(copy, 'utf8'));
    const parts = findParts(r.conv, clues.scripts);
    const details = findVesselDetails(r.conv, clues.scripts, parts.vessels);
    for (const v of parts.vessels) v.details = details[v.key];
    const fermenters = guessFermenters(parts, r.conv, clues.scripts);
    const pics = Object.fromEntries(Object.entries(clues.backgrounds).filter(([, b]) => { try { return fs.statSync(b.path).isFile(); } catch { return false; } }));
    const chains = guessChains(parts, { backgrounds: pics, fermenters });
    const connect = { parts, probes: findProbes(r.conv), heaters: findHeaters(r.conv), fermenters, chains, pictures: Object.fromEntries(Object.entries(pics).map(([t, b]) => [t, { w: b.w, h: b.h }])),
      tabs: (r.conv.workspaces ?? []).map(w => ({ name: w.name, width: w.width, height: w.height })), openings: OPENINGS, cooling: COOLING, heating: HEATING, aiSites: AI_SITES };
    converted = { file, copy, ...r, clues: { ...clues, backgrounds: pics }, connect };
    return json(res, 200, { copy, ...r.report, warnings: r.conv.warnings, connect });
  }
  // The answers so far (OakBarn Brewery, 2026-11-08: "Make the user's answers and settings persistent, so they can close and come back
  // later"): kept in Brewing\Import\progress.json by config file, and offered again when that file is picked
  // The Panel's own settings on this computer (OakBarn Brewery, 2026-11-09: "both the Installer and the Skynet Panel will be on the same
  // Windows Machine, they can share some of the files so we don't need to duplicate entries"): its Default settings (Rule 2.42) give the
  // units, the Default pipe size and the Hover Delay (Rule 2.38), read only, so the brewer does not type them twice. Nothing of the
  // Panel's is changed.
  if (p === '/api/panel-defaults' && m === 'GET') {
    let d = {};
    try { d = JSON.parse(fs.readFileSync(process.env.BREWPANEL_CONFIG ?? path.join(ROOT, 'config', 'brewery.json'), 'utf8')).brewDefaults ?? {}; } catch { /* no Panel settings yet */ }
    return json(res, 200, { units: d.units === 'Metric' || d.units === 'US' ? d.units : '', pipeSize: /^\d+(\.\d+)?$/.test(String(d.defPipeSize ?? '')) ? String(d.defPipeSize) : '', hoverDelay: d.hoverDelay ?? '' });
  }
  if (p === '/api/progress' && m === 'GET') {
    const all = readProgress(), f = q.get('file') ?? '';
    // the newest one, offered on the Welcome page (OakBarn Brewery, 2026-12-15: "in the beginning you could go to where you left off or
    // start over"); only a config file that is still there
    if (q.get('latest')) {
      const [key, v] = Object.entries(all).sort((a, b) => String(b[1].saved).localeCompare(String(a[1].saved))).find(([k, x]) => x?.data && fs.existsSync(typeof x.file === 'string' ? x.file : k)) ?? [];      // kept before 2026-12-15: by its key (Windows names ignore case)
      return json(res, 200, key ? { file: typeof v.file === 'string' ? v.file : key, saved: v.saved, data: v.data } : {});
    }
    return json(res, 200, all[f.toLowerCase()] ?? {});
  }
  if (p === '/api/progress' && m === 'POST') {
    const { file, data, clear } = await body(req);
    if (typeof file !== 'string' || !isConfig(file)) return json(res, 400, { error: 'No config file given.' });
    const all = readProgress(), key = file.toLowerCase();
    if (clear) delete all[key];
    else if (data && typeof data === 'object') all[key] = { saved: new Date().toISOString(), file, data };
    // only the 20 newest are kept
    const keep = Object.entries(all).sort((a, b) => String(b[1].saved).localeCompare(String(a[1].saved))).slice(0, 20);
    const text = JSON.stringify(Object.fromEntries(keep));
    if (text.length > 8e6) return json(res, 400, { error: 'The answers are too big to keep.' });
    fs.mkdirSync(IMPORT_DIR, { recursive: true });
    fs.writeFileSync(PROGRESS, text);
    return json(res, 200, { ok: true });
  }
  // The Units picked on the Vessels page (OakBarn Brewery, 2026-12-26): the converted file follows the new pick
  if (p === '/api/units' && m === 'POST') {
    const { file, units } = await body(req);
    if (!converted || converted.file !== file) return json(res, 400, { error: 'Go back to Names and click Next first, so the config file is converted.' });
    converted.conv.units = converted.report.units = units === 'Metric' ? 'Metric' : 'US';
    return json(res, 200, { units: converted.conv.units });
  }
  // Every Skynet vessel format (the Vessel Templates), for "which template matches your vessel the best" (OakBarn Brewery, 2026-11-08)
  if (p === '/api/vessel-templates' && m === 'GET') {
    const dir = path.join(ROOT, 'templates', 'vessel'), out = [];
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
      try {
        const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        if ((t.vesselType || 'vessel') !== 'vessel') continue;             // vessels only, not chillers, coils or filters
        out.push({ id: f.slice(0, -5), name: f.slice(0, -5).replace(/_/g, ' '), image: t.image ? '/media/' + t.image : '', vtype: t.vtype || '',
          electric: /electric/i.test(f) || !!t.integrated, integrated: !!t.integrated, widget: !!t.vwidget });
      } catch { /* a broken Template is left out */ }
    }
    return json(res, 200, out);
  }
  // The guide picture for Connect your brewery: the background picture BruControl had on that workspace (it stays where it is)
  if (p === '/api/picture' && m === 'GET') {
    const b = converted?.clues?.backgrounds?.[q.get('tab') ?? ''];
    if (!b) return json(res, 404, { error: 'That Tab had no background picture.' });
    return sendFile(res, b.path);
  }
  // Save the Schema into Brewing\Import, for the Panel to open (Schema.json > Open a Schema file)
  if (p === '/api/save' && m === 'POST') {
    const { file, name, connect, keepEmpty, keepTabs, tabsPicked, parts, keepIfs, ifNames, ifModules, ifLinks, voices, voiceUse, units } = await body(req);
    if (!converted || converted.file !== file) return json(res, 400, { error: 'Go back to Names and click Next first, so the config file is converted.' });
    if (units === 'Metric' || units === 'US') converted.conv.units = converted.report.units = units;      // the Vessels page's Units (2026-12-26)
    // a Schema is never named default (OakBarn Brewery, 2026-12-25): BruControl's default config gets a name of the brewer's own
    if (!String(name ?? '').trim() || /^default(_Backup_\d{4}-\d\d-\d\d)?$/i.test(String(name).trim())) return json(res, 400, { error: 'Give the Schema a name of your own. It can\'t be called default.' });
    // an Interface (board) with no items comes in only when its tick box was ticked (Fritz, 2026-11-08)
    // what was built on the Build page comes back in (its Tabs, Devices and Widgets), when it was made from this same Import Copy
    const built = readBuild(converted.copy);
    const base = built ? { ...converted.conv, ...Object.fromEntries(SCHEMA_KEYS.map(k => [k, built[k] ?? []])) } : converted.conv;
    const { conv: conv1, dropped } = Array.isArray(keepIfs) ? dropEmptyInterfaces(base, keepIfs, { all: true }) : dropEmptyInterfaces(base, keepEmpty);
    // a Tab with no items comes in only when ticked; its Placeholders stay out with it (Fritz, 2026-11-08)
    // and since 2026-11-08 every Tab has an Import Tab box (empty ones start unticked), so an unticked Tab with items stays out too
    const { conv, dropped: tabsOut, holdersDropped, itemsDropped } = dropEmptyTabs(conv1, keepTabs, { all: tabsPicked === true });
    const out = buildSchemaFile(conv, { name: name || path.basename(file), source: path.basename(file), draft: true, version: readVersion(ROOT).version || '' });
    out.importCopy = path.basename(converted.copy);
    out.importReport = { stage: 'new import, step 1: Interfaces, Tabs, items on a board port and Placeholders', names: converted.report.names, renames: converted.report.renames };
    // Connect your brewery: what is connected to what, kept in the file for the step that builds the Vessels and draws the pipes
    const cn = connectAnswers(connect, converted.connect);
    out.connect = connectReport(cn);
    out.connect.units = converted.conv.units || 'US';
    // the item pages' answers (OakBarn Brewery, 2026-11-08): per kind, how many, each found item's details, and the empty slots added
    out.itemDetails = partsAnswers(parts, conv);      // US or Metric, asked at the start: the vessels' sizes use it
    applyMethods(out.schema.elements, out.itemDetails);
    applyHydros(out.schema.elements, out.itemDetails);
    applyBurners(out.schema.elements, out.itemDetails);
    applyIgniters(out.schema.elements, out.itemDetails);
    applyFloats(out.schema.elements, out.itemDetails);
    applyPanelKinds(out.schema.elements, out.itemDetails);
    // the Voice Commands page, as it is (2026-12-18); an older page set without it: each from its Label, a duplicate made blank
    // "Will you use Voice Commands?" (2026-12-19): Not now = each one made behind the curtain, a clash numbered and marked voiceFix; the
    // answer goes in the file (voiceCommands) for the Skynet Panel's Use Voice Commands default
    if (typeof voiceUse === 'boolean') out.voiceCommands = voiceUse;
    // the Voice Commands page moved to Skynet (OakBarn Brewery, 2026-12-23: "this goes on the BruControl Setup in Skynet, not the original
    // Import"; Rule 15.5): with no answers from it, every item gets one from its Label behind the curtain, a repeat numbered (as Not now),
    // and they are set in Skynet (☰ Import my Workspaces and Scripts > Load it now > Voice Commands). Answers kept from the old page still count
    const answered = voices && typeof voices === 'object' && Object.keys(voices).length > 0;
    const voicesBlank = voiceUse === false || !answered ? (applyHiddenVoices(out.schema.elements), []) : (applyPageVoices(out.schema.elements, voices), []);
    if (voicesBlank.length) out.warnings = [...out.warnings, `${voicesBlank.length} Voice Command(s) made blank, because another item has the same one: ${voicesBlank.map(c => `${c.label} (${c.voice})`).join(', ')}.`];
    const nLinks = out.connect.links.length, nLoose = out.connect.loose.length;
    if (tabsOut.length) out.warnings = [...out.warnings, `${tabsOut.length} Tab(s) were left unticked and not imported${itemsDropped ? `, with their ${itemsDropped} item(s)` : ''}${holdersDropped ? `${itemsDropped ? ' and' : ', with their'} ${holdersDropped} Placeholder(s)` : ''}: ${tabsOut.join(', ')}.`];
    if (dropped.length) out.warnings = [...out.warnings, `${dropped.length} Interface(s) (board(s)) with no items were not imported: ${dropped.join(', ')}.`];
    out.warnings = [...out.warnings, `Connect your brewery: ${nLinks} connection(s) between ${cn.parts.vessels.length} vessel(s), pumps and valves are kept in this file${nLoose ? `; ${nLoose} pump(s) or valve(s) are not joined yet` : ''}. The pipes and hoses are drawn when the Vessels are built (a later Import step).`];
    // the vessels the file shows (OakBarn Brewery, 2026-12-14: "In the json, figure out how many vessels it sees"), for the Setup Interview
    try { out.vessels = vesselsFromFile(out); } catch { out.vessels = []; }
    // the brewer's own Vessels page wins (OakBarn Brewery, 2026-12-15: "Importer was 3, Skynet is 2"): the guess above finds a vessel only by
    // a heater or probe on a Port, so a Not Heated Boil Kettle was left out. Every row of the Vessels page, with its name, Side, Used for and
    // Heated, the heaters and probes the guess found for a vessel of the same name kept
    if (cn.parts.vessels.length) out.vessels = pageVessels(cn.parts.vessels, out.vessels, converted.conv.units);
    vesselProbeTypes(out.vessels, out.schema.elements, out.itemDetails);
    fermControls(out.vessels, out.schema.elements, fermentorNumbers);      // a Heat and a Cool on one probe: Dead Band (2026-12-18)
    if (out.vessels.length) out.warnings = [...out.warnings, `${out.vessels.length} vessel(s) found: ${out.vessels.map(v => `${v.label}${v.source === 'scripts' ? ' (only named in the Scripts, nothing on a Port)' : ''}${v.retired ? ' (Retired)' : ''}`).join(', ')}.`];
    // the ESP32 Module picks from the ID page (OakBarn Brewery, 2026-12-20), by the name in the config file, before the renames
    applyModules(out.schema.devices, ifModules);
    applyLinks(out.schema.devices, ifLinks);
    // the Skynet Interface Names from the ID page (OakBarn Brewery markup, 2026-12-17); a name the Panel would refuse stops the Export with why
    if (ifNames && typeof ifNames === 'object') {
      const names = out.schema.devices.map(d => String(ifNames[d.name] ?? d.name).trim());
      const bad = names.map((n, k) => ifaceNameProblem(n, names.filter((_, j) => j !== k))).find(Boolean);
      if (bad) return json(res, 400, { error: `${bad}${/[.!?]$/.test(bad) ? '' : '.'} Go back to the ID page (Boards and Tabs) and change it.` });
      renameInterfaces(out, ifNames);
    }
    fs.mkdirSync(IMPORT_DIR, { recursive: true });
    const fname = importFileName(out.schema.name);
    fs.writeFileSync(path.join(IMPORT_DIR, fname), JSON.stringify(out, null, 2));
    fs.writeFileSync(path.join(IMPORT_DIR, IMPORT_LATEST), JSON.stringify(out, null, 2));      // the same file under the plain name the Panel looks for first
    // the Media file (OakBarn Brewery, 2026-12-14): a copy of every picture and sound the Schema uses, read where BruControl keeps it
    // (never moved), for the Panel to put in its media folder; beside both Schema files
    const mf = buildMediaFile(converted.conv.mediaFiles, { source: path.basename(file), schemaFile: fname });
    const mediaText = JSON.stringify(mf);
    fs.writeFileSync(path.join(IMPORT_DIR, mediaFileName(fname)), mediaText);
    fs.writeFileSync(path.join(IMPORT_DIR, mediaFileName(IMPORT_LATEST)), mediaText);
    return json(res, 200, { folder: IMPORT_DIR, file: fname, latest: IMPORT_LATEST, name: out.schema.name, tabs: out.schema.workspaces.length, items: out.schema.elements.length,
      interfaces: out.schema.devices.length, placeholders: out.schema.graphics.length, warnings: out.warnings.length, links: out.connect.links.length, loose: out.connect.loose.length,
      scripts: out.bru?.scripts.length ?? 0, bruElements: out.bru?.elements.length ?? 0,
      mediaFile: mediaFileName(fname), mediaLatest: mediaFileName(IMPORT_LATEST), mediaFiles: mf.files.length, mediaMissing: mf.missing.length, mediaTooBig: mf.tooBig.length,
      vessels: out.vessels.map(v => v.label), voicesBlank });
  }
  // launch the Skynet Panel (OakBarn Brewery, 2026-12-16: "rather than open the Folder, an Icon to launch Skynet"): the same as the Skynet
  // Panel shortcut (lib/startbrain.js): the Brain starts in the Background when it is not running, then its window opens in the default browser
  // The Importer itself runs with SKYNET_WINDOW=none (its starter opens its window), so the Panel's window is opened with that taken
  // off (OakBarn Brewery, 2026-12-16: "Skynet Command Prompt started to load but skynet never loaded from the importer")
  // Launching the Skynet Panel closes the Importer as well (OakBarn Brewery, 2026-12-17). The Importer's own window goes on to the
  // Panel once it answers (2026-12-18: "How long should this take?": a tab of the default browser can't be closed by a program, so the
  // page itself moves on, with a count while it waits): no second window is opened. Once the Panel has started (or was already
  // running), the Importer stops. Its answers are already kept.
  // If the Panel does not start, the Importer stays running and the page shows why (the last lines of data\brain.log), so it never
  // just waits (2026-12-18: "Been about a minute and Skynet Panel not up").
  if (p === '/api/launch-skynet' && m === 'POST') {
    json(res, 200, { ok: true, port: brainJob(ROOT).port });
    if (launch.state === 'starting') return;
    launch = { state: 'starting', text: '' };
    const lines = [];
    startBrain(ROOT, { log: t => lines.push(t), open: () => 'page' }).catch(e => { lines.push(e.message); return 1; })
      .then(code => {
        if (code === 0) { launch = { state: 'started', text: '' }; setTimeout(() => { stopBuild(); process.exit(0); }, 5000); }
        else launch = { state: 'failed', text: lines.join('\n').trim() };
      });
    return;
  }
  if (p === '/api/launch-skynet' && m === 'GET') return json(res, 200, launch);
  // open the Build page: the imported Tabs, Devices and Widgets in the Skynet Panel's own Build page (kept while the same file is imported)
  if (p === '/api/build/open' && m === 'POST') {
    if (!converted) return json(res, 400, { error: 'Go back to Names and click Next first, so the config file is converted.' });
    const { keepTabs, tabsPicked } = await body(req);
    if (!readBuild(converted.copy)) {
      const { conv } = dropEmptyTabs(converted.conv, keepTabs, { all: tabsPicked === true });
      stopBuild(); writeBuild(conv, converted.copy);
    }
    await startBuild();
    return json(res, 200, { url: `http://localhost:${BUILD_PORT}/import-build?key=${build.key}` });
  }
  // the Build Tab buttons and their hover help, read from the Panel's own page (public/index.html), for the pop-up on each Build Tab page
  if (p === '/api/build/buttons' && m === 'GET') return json(res, 200, buildButtons());
  if (p === '/api/close' && m === 'POST') {
    json(res, 200, { ok: true });
    setTimeout(() => { stopBuild(); closeAppWindow({ profile: importerProfileDir() }); process.exit(0); }, 300);
    return;
  }
  json(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  // This computer only, and only this window: another web page cannot use it (the custom header needs our own page)
  const host = String(req.headers.host ?? '').replace(/:\d+$/, '');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) { res.writeHead(403); return res.end('Forbidden'); }
  const u = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(u.pathname);
  try {
    if (p.startsWith('/api/')) {
      if (req.headers['x-skynet-importer'] !== '1') return json(res, 403, { error: 'Forbidden' });
      return await api(req, res, p, u.searchParams);
    }
    if (p === '/' || p === '/index.html') return sendFile(res, path.join(PUBLIC, 'importer', 'index.html'));
    if (p.startsWith('/importer/') && /^[\w./-]+$/.test(p) && !p.includes('..')) return sendFile(res, path.join(PUBLIC, p));
    // the Panel's own look, icon and hover help (one source, Rules 15.4 and 2.38), and every Panel file its page imports (a missing one
    // stops the whole page: Next did nothing, OakBarn Brewery 2026-12-14; test/importerfiles.test.js checks the list)
    // the Connect your brewery song and rhyme (Fritz's own files, free to use) from the Panel's media\sounds\Skynet
    // the Skynet drawings of a vessel, a pump and a valve for the picture screen (read only, Skynet's own pictures)
    if (/^\/media\/Images\/Skynet\/[\w-]+\/[\w.-]+\.(svg|png)$/.test(p)) return sendFile(res, path.join(ROOT, ...p.slice(1).split('/')));
    if (/^\/media\/help_pictures\/ESP32_(WROOM|WROVER)_Board\.svg$/.test(p)) return sendFile(res, path.join(ROOT, ...p.slice(1).split('/')));      // the ESP32 board drawings (Help 206)
    if (/^\/sounds\/Skynet\/[\w.-]+\.mp3$/.test(p)) return sendFile(res, path.join(ROOT, 'media', ...p.slice(1).split('/')));
    if (['/style.css', '/favicon.svg', '/favicon.ico', '/hoverhelp.js', '/naming.js', '/owntypes.js', '/semi.js', '/links.js', '/heatmethod.js', '/devicekinds.js', '/hydrometer.js', '/themes.js', '/themeboot.js', '/extlinks.js', '/processwidget.js', '/letters.js', '/boards.js', '/vesselpot.js', '/apiname.js', '/flameout.js', '/gasburner.js', '/safetyfirst.js', '/futureuse.js', '/colwidth.js', '/voicecheck.js', '/blockedpop.js'].includes(p)) return sendFile(res, path.join(PUBLIC, p.slice(1)));
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
  } catch (e) { json(res, 500, { error: e.message }); }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`Skynet BruControl Importer running:  ${url}`);
  const how = openAppWindow(url, { port: PORT, profile: importerProfileDir() });
  if (how === 'app') console.log('Opened the Importer in its own window.');
  else if (how === 'browser') console.log('Opened the Importer in your default browser.');
  else console.log(`Open ${url} in a browser.`);
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.log(`The Importer is already running on port ${PORT}. Opening its window again.`);
    openAppWindow(`http://localhost:${PORT}`, { port: PORT, profile: importerProfileDir(), list: () => [] });
    setTimeout(() => process.exit(0), 1500);
  } else { console.error(e.message); process.exit(1); }
});
