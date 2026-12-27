// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Brew Day step panel of the 3 Vessel 1 Pump sample (OakBarn Brewery, 2026-12-19, his drawing of the Brew House Tab; Rule 16.19).
// The left column of the Tab is the brew day, top to bottom:
//   - wgt_TXT_Step~Text~Top_<Tab>  what to do now (was wgt_TXT_Step~text_<Tab>), a tall box
//   - wgt_TXT_Step~Next_<Tab>      the question on a green bar (was wgt_TXT_Advance~label_<Tab>), the Advance lamp beside it
//   - wgt_TXT_Brew_<Tab>           the name of the brew (the Recipe name, set when the Brew Day starts)
//   - wgt_TXT_Step~Text~BTM_<Tab>  more words under it, Visible off until a Process shows it
//   - the Step timer, the Start Brew Day / Stop (all off) / New Brew Day row with Testing, then the Brew day timer, both full width.
// The alarms, the Override and the water items move to the free right side of the Tab.
// The sample ships that way. A Schema saved before (his own "Three Vessel Brewery") gets it once, when the Brain starts and when a
// Schema or a sample is loaded (server.js, beside the New Brew Day catch-up):
//   - the two Text Widgets are renamed on every Tab that has them, and in every Process (Processes are shared by every Schema), so a
//     Schema loaded later still finds its names;
//   - the new Text Widgets and the new places only on a Tab still laid out the way Skynet shipped it (each item at its shipped
//     place). An item the brewer moved stays where it is. The Tab is marked (stepPanel), so this is done once.
import { renameInProcesses } from './renames.js';
import { addKeys } from './keys.js';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

// The Brew Day Processes as Skynet shipped them before the step panel (after the renames): one still exactly like that is replaced
// by the 3 Vessel sample's own, which colors the panel (green / red / blue, the lamp, the Step timer only while it runs). One the
// brewer changed is left alone.
const SAMPLE_PROCESSES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples', 'configs', 'three-vessel-one-pump', 'processes');
export const SHIPPED_BEFORE = { BrewDay_Flow: 'a29db7d3ebdb6326', BrewDay_Stop: 'c650d2d3f547e780', BrewDay_New: '43c5246e4e7d26ea' };
// the Widget Type codes of 2026-12-20 (Rule 3.14) are read as the old ones, so a shipped Process whose Alarm names were brought up to
// them when its Schema loaded (lib/store.js) is still known as shipped
const oldCodes = t => t.replace(/\bwgt_ALM~(?:SB|USR|PH|HD)_/g, 'wgt_ALM_').replace(/\bwgt_MPmp_/g, 'wgt_MP_');
export const textStamp = t => crypto.createHash('sha256').update(oldCodes(String(t ?? '').replace(/\r\n?/g, '\n'))).digest('hex').slice(0, 16);

export const STEP_RENAMES = { 'wgt_TXT_Step~text': 'wgt_TXT_Step~Text~Top', 'wgt_TXT_Advance~label': 'wgt_TXT_Step~Next' };
const FLOW = 'BrewDay_Flow';
export const BREW_NAME_LINE = tab => `wgt_TXT_Brew_${tab} = skn_rcp_Name`;

// name (without _<Tab>) -> [shipped place, new place, settings that come with the new place]
const B = (x, y, w, h) => ({ x, y, w, h });
export const STEP_PANEL_MOVES = {
  'wgt_TXT_Step~Text~Top': [B(0, 0, 520, 140), B(0, 0, 520, 320), { fontSize: 24 }],
  'wgt_TXT_Step~Next': [B(0, 148, 380, 60), B(0, 328, 450, 60), { backColor: '#27ae60', color: '#111111', bold: true, fontSize: 28, align: 'Center' }],
  'wgt_SW_Advance': [B(425, 148, 60, 60), B(458, 328, 60, 60)],
  'wgt_TMR_Step~timer': [B(0, 216, 250, 104), B(0, 532, 520, 130), { valueFont: { size: 44 }, nameFontSize: 22, nameBold: true, backColor: '#fafafa', nameBg: '#fafafa', nameColor: '#111111', valueColor: '#e01b1b' }],
  'wgt_PSW_Start~Brew~Day': [B(0, 480, 125, 80), B(0, 736, 125, 80)],
  'wgt_PSW_Stop~all~off': [B(132, 480, 125, 80), B(132, 736, 125, 80)],
  'wgt_PSW_New~Brew~Day': [B(264, 480, 125, 80), B(264, 736, 125, 80)],
  // the blue Override shows under the Step timer while a timed wait runs
  'wgt_OVR_Override': [B(130, 330, 245, 60), B(137, 668, 245, 60), { backColor: '#2e86de', color: '#fafafa' }],
  'wgt_SW_Testing': [B(0, 400, 120, 72), B(396, 736, 124, 80)],
  'wgt_TMR_Brew~day': [B(265, 216, 255, 104), B(0, 824, 520, 190), { valueFont: { size: 60 }, nameFontSize: 22, nameBold: true, backColor: '#fafafa', nameBg: '#fafafa', nameColor: '#111111', valueColor: '#e01b1b' }],
  // the right side of the Tab, past the Boil kettle (moved right 2026-12-27 to make room for the Skynet Manifold for 3 vessels and 1 pump)
  'wgt_ALM~HD_Hop~Alerts': [B(390, 400, 240, 120), B(1660, 50, 240, 120)],
  'wgt_TM_Set~Timer': [B(180, 900, 170, 62), B(1660, 185, 170, 62)],
  'BM_32_DI@Float_Force~floats': [B(400, 890, 120, 120), B(1840, 180, 75, 75)],
  'wgt_ALM~SB_Warning': [B(130, 400, 120, 72), B(1620, 395, 120, 72)],
  'wgt_ALM~SB_Step~alarm': [B(260, 400, 120, 72), B(1750, 395, 120, 72)],

  'wgt_TXT_Water~message': [B(0, 570, 560, 120), B(1710, 557, 205, 100)],
  'wgt_TMR_Water~timer': [B(0, 700, 250, 104), B(1710, 667, 205, 104)],
  'wgt_ALM~SB_Fire~Hose~warning': [B(0, 815, 120, 72), B(1670, 880, 120, 72)],
  'wgt_ALM~SB_Manifold~warning': [B(130, 815, 120, 72), B(1795, 880, 120, 72)],
  'wgt_OVR_Water~Override': [B(260, 815, 245, 60), B(1670, 962, 245, 60)],
  'wgt_TMR_Water~delay': [B(260, 700, 250, 90), B(1345, 880, 250, 90)],
  'wgt_TMR_Water~elapsed': [B(0, 970, 250, 60), B(1345, 975, 250, 60)],
};
// these must all be at their shipped place for the Tab to be laid out again (the 3 Vessel Brew House as Skynet shipped it)
const SHAPE = ['wgt_TXT_Step~Text~Top', 'wgt_TXT_Step~Next', 'wgt_TMR_Step~timer', 'wgt_TMR_Brew~day', 'wgt_PSW_Start~Brew~Day', 'wgt_PSW_Stop~all~off', 'wgt_PSW_New~Brew~Day'];
// the two new Text Widgets
export const newStepTexts = (tab, workspace) => [
  { id: `t_brew_${tab}`, kind: 'text', workspace, x: 0, y: 396, w: 520, h: 50, text: 'Name of Brew', name: `wgt_TXT_Brew_${tab}`, label: 'Brew', fontSize: 26, bold: true, color: '#fafafa', backColor: '#000000', align: 'Center', labelVisible: false, layer: 92 },
  { id: `t_stepbtm_${tab}`, kind: 'text', workspace, x: 0, y: 454, w: 520, h: 70, text: '', name: `wgt_TXT_Step~Text~BTM_${tab}`, label: 'Step text bottom', fontSize: 20, color: '#fafafa', backColor: '#000000', labelVisible: false, visible: false, layer: 93 },
];

const same = (e, b) => ['x', 'y', 'w', 'h'].every(k => Math.round(+e?.[k]) === b[k]);
const all = c => [...(c.elements ?? []), ...(c.graphics ?? [])];

// The renames for a config: old full name -> new full name, for every Tab that still has the old Text Widgets
export function stepRenames(c) {
  const map = new Map(), names = new Set(all(c).map(e => e?.name).filter(Boolean));
  for (const n of names) for (const [from, to] of Object.entries(STEP_RENAMES)) {
    const m = n.startsWith(from + '_') && n.slice(from.length + 1);
    if (m && /^[A-Za-z0-9]+$/.test(m) && !names.has(`${to}_${m}`)) map.set(n, `${to}_${m}`);
  }
  return map;
}

// Lays out one Tab (config changed in place). Returns the names moved or added, or null when the Tab is not as shipped.
export function layOutStepPanel(c, ws) {
  const tab = ws.id, by = new Map(all(c).filter(e => e.workspace === ws.name).map(e => [String(e.name ?? ''), e]));
  const get = base => by.get(`${base}_${tab}`);
  if (!SHAPE.every(b => get(b) && same(get(b), STEP_PANEL_MOVES[b][0]))) return null;
  const done = [];
  for (const [base, [from, to, set]] of Object.entries(STEP_PANEL_MOVES)) {
    const e = get(base);
    if (!e || !(same(e, from) || base === 'wgt_SW_Advance' && same(e, B(390, 148, 130, 60)))) continue;      // moved by the brewer: stays
    Object.assign(e, to, set ?? {}); done.push(e.name);
  }
  for (const t of newStepTexts(tab, ws.name)) if (!by.has(t.name)) {
    while (all(c).some(g => g.id === t.id)) t.id += '_2';
    (c.graphics ??= []).push(t); done.push(t.name);
  }
  return done;
}

// BrewDay_Flow shows the Recipe name in wgt_TXT_Brew_<Tab> when the Brew Day starts (after the Recipe is asked for)
export function addBrewNameLine(text, tab) {
  const line = BREW_NAME_LINE(tab);
  if (text.includes(line)) return text;
  const lines = text.split('\n'), at = lines.findIndex(l => l.trim() === 'ask_recipe');
  if (at < 0) return text;
  lines.splice(at + 1, 0, line);
  return lines.join('\n');
}

// store: lib/store.js, engine: lib/engine.js. Returns { renamed: [[from, to]], tabs: { <Tab>: [names] }, processes: [names] }
export function catchUpStepPanel(store, engine) {
  const c = store.config, out = { renamed: [], tabs: {}, processes: [] };
  let dirty = false;
  const map = stepRenames(c);
  if (map.size) {
    for (const e of all(c)) if (map.has(e.name)) { e.name = map.get(e.name); dirty = true; }
    out.renamed = [...map];
    out.processes.push(...renameInProcesses(engine, map).map(p => p.name));
  }
  for (const ws of c.workspaces ?? []) {
    if (!ws?.id || ws.stepPanel) continue;
    if (!all(c).some(e => e.workspace === ws.name && e.name === `wgt_TXT_Step~Text~Top_${ws.id}`)) continue;
    const done = layOutStepPanel(c, ws);
    ws.stepPanel = true; dirty = true;
    if (done) out.tabs[ws.id] = done;
  }
  if (!dirty) return out;
  addKeys(c); store.writeConfig();
  store._addTexts?.();      // the Brain knows the Text Widgets by their new names at once
  for (const tab of Object.keys(out.tabs)) if (engine.exists(FLOW)) {
    const t = engine.read(FLOW), n = addBrewNameLine(t, tab);
    if (n !== t && !engine.check(n).errors.length) { engine.backup?.(FLOW); engine.write(FLOW, n); if (!out.processes.includes(FLOW)) out.processes.push(FLOW); }
  }
  if (out.tabs.BH) for (const [name, stamp] of Object.entries(SHIPPED_BEFORE)) {
    if (!engine.exists(name) || textStamp(engine.read(name)) !== stamp) continue;
    let text; try { text = fs.readFileSync(path.join(SAMPLE_PROCESSES, name + '.txt'), 'utf8'); } catch { continue; }
    if (engine.check(text).errors.length) continue;
    engine.backup?.(name); engine.write(name, text); if (!out.processes.includes(name)) out.processes.push(name);
  }
  return out;
}
