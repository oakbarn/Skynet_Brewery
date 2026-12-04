// The Water Tab and the SPG Tab (OakBarn Brewery, 2026-12-04: "the whole water thing needs to be optional and if water chosen a second
// option for SPG"; "Water is Option in setup interview then on Hamburger Menu"; "If you create a water Tab then the Option SPG, create a
// new tab just for SPG that will house all the g Globals and maybe some of the switches or buttons for testing and setting up"; Rule 16.15).
// Only the words of the Processes and where things go are here; public/app.js puts them in the open Schema (makeWaterTabs).
import { TAP, rateGlobalNames, isTank } from './transfers.js';

export const WATER_TAB = 'Water', SPG_TAB = 'SPG';
// the Setup Interview's Tick Boxes and the ☰ Menu's choice: no Water, Water, or Water and SPG (SPG only with Water)
export const WATER_PICKS = [['none', 'No Water Tab', 'fill by hand or with your own Processes'], ['water', 'Water Tab', 'a Fill button for each vessel'],
  ['spg', 'Water Tab and SPG Tab', 'and the fill rates (SPG) to view, set and calibrate']];
export const waterPick = v => (WATER_PICKS.some(([k]) => k === v) ? v : 'none');
export const wantsWater = v => ['water', 'spg'].includes(waterPick(v));
export const wantsSpg = v => waterPick(v) === 'spg';

const HEAD = ['// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.', '//MIT License Granted for all Scripts and Configurations',
  '//Copyright © OakBarn Brewery 2026'];
const word = t => String(t ?? '').trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '');
const say = t => String(t ?? '').replace(/"/g, "'");
const labelOf = v => v.label || v.name;
// the Transfer Profile row from -> to (Tap Water or a vessel's name)
const rowOf = (rows, from, to) => (rows ?? []).find(r => r.from === from && r.to === to) ?? null;

// the vessels a Water Tab fills: the Schema's vessels on a Tab, left to right
export const waterVessels = graphics => (graphics ?? []).filter(g => isTank(g) && g.workspace).sort((a, b) => (+a.x || 0) - (+b.x || 0));

export const fillProcName = v => `Manifold_Fill_${word(labelOf(v)) || word(v.name)}`;
export function fillProcText(v, rows) {
  const r = rowOf(rows, TAP, v.name); if (!r) return null;
  const n = fillProcName(v), l = say(labelOf(v));
  return [`//${n}`, ...HEAD,
    `//The "Fill ${l}" button on the Water Tab (Rule 16.15): it asks how much, in your Units, then fills the ${l} by time with the`,
    `//Transfer Profile row "${r.name}": the volumes are confirmed, the manifold is set, the flow is timed by its SPG, and the Measured Volume is asked after.`,
    'new value vVFill = 0',
    `ask "How much water into the ${l}? Type it in " + skn_rcp_Volume_Units + ", then press Done." gblV_Fill_Volume`,
    'vVFill = gblV_Fill_Volume',
    'if skn_rcp_Volume_Units == "gal"', '\tvVFill = gblV_Fill_Volume * skn_const_L_p_Gal', 'endif',
    `transfer "${say(r.name)}", vVFill`, ''].join('\n');
}

// SPG Calibrate (OakBarn Brewery, 2026-12-04, "SPG Steps in Order": 1. Tap Water into each vessel, 2. each vessel to all the others):
// half the Stated Vol from the tap, then each vessel to each other one, never more than half of the one it goes into. A vessel empty
// when its turn comes is filled from the tap first.
export const SPG_CAL = 'SPG_Calibrate';
export function spgCalText(vessels, rows, name = SPG_CAL) {
  const vs = vessels.filter(v => rowOf(rows, TAP, v.name)), out = [`//${name}`, ...HEAD,
    '//Sets up the fill rates (SPG) of the Transfer Profile, in OakBarn Brewery\'s order (2026-12-04, "SPG Steps in Order"):',
    '//  1. Tap Water into each vessel, then 2. each vessel to the others.',
    '//Each transfer with no rate yet starts with the First fill (1 minute, 30 s into a vessel of 5 gal or less), asks the Measured',
    '//Volume and keeps that rate. Off by more than 0.049 offers Save or Keep; closer says the SPG is good (Rule 16.15).',
    'new value vVMove = 0',
    'ask "SPG Calibrate: empty every vessel, then press Done."'];
  if (!vs.length) return null;
  for (const v of vs) out.push(`${v.name}.volume = 0`);
  out.push('', '// 1. Tap Water into each vessel');
  for (const v of vs) out.push(`transfer "${say(rowOf(rows, TAP, v.name).name)}", ${v.name}.capacity / 2`);
  out.push('', '// 2. each vessel to the others');
  for (const a of vs) for (const b of vs) {
    const r = a !== b && rowOf(rows, a.name, b.name); if (!r) continue;
    out.push(`ask "Next: ${say(labelOf(a))} to ${say(labelOf(b))}. Empty the ${say(labelOf(b))} (keep the water in the ${say(labelOf(a))}), then press Done."`,
      `${b.name}.volume = 0`,
      `if ${a.name}.volume <= 0`, `\ttransfer "${say(rowOf(rows, TAP, a.name).name)}", ${a.name}.capacity / 2`, 'endif',
      `vVMove = ${a.name}.volume`,
      `if vVMove > ${b.name}.capacity / 2`, `\tvVMove = ${b.name}.capacity / 2`, 'endif',
      `transfer "${say(r.name)}", vVMove`);
  }
  out.push(`print "SPG Calibrate done. The rates are on ☰ Menu > Default settings > Transfer Profile and on the SPG Tab."`, '');
  return out.join('\n');
}

// a free Process name: the name itself when it is free or already holds the same words, else name_2, name_3 ... (Processes are shared
// by every Schema, so another Schema's Process of the same name is never written over)
export function freeProcName(name, text, exists) {
  for (let i = 1; i < 100; i++) { const n = i === 1 ? name : `${name}_${i}`, t = exists(n); if (t === null || t === undefined || same(t, text, name, n)) return n; }
  return null;
}
const body = (t, n) => String(t ?? '').replace(/\r/g, '').trim().replace(new RegExp(`^//${n}\\n`), '');
const same = (t, text, name, n) => body(t, n) === body(text, name);

// where each new thing goes on the Water and SPG Tabs. have: the Schema's elements and graphics (nothing already there is added again)
export function waterPlan({ vessels, rows, pick, have = {}, procName = (n => n) }) {
  const els = have.elements ?? [], gfx = have.graphics ?? [], add = { elements: [], graphics: [], tabs: [] };
  if (!wantsWater(pick)) return add;
  const onTab = (t, f) => els.some(e => e.workspace === t && f(e));
  add.tabs.push(WATER_TAB);
  let y = 70;
  for (const v of vessels) {
    if (!rowOf(rows, TAP, v.name)) continue;
    const p = procName(fillProcName(v)), label = `Fill ${labelOf(v)}`;
    if (onTab(WATER_TAB, e => e.type === 'processWidget' && (e.process === p || e.label === label))) { y += 100; continue; }      // its own Fill button is kept as it is
    add.elements.push({ workspace: WATER_TAB, type: 'processWidget', label, process: p, x: 30, y, w: 178, h: 88,
      backColor: '#ffc9ff', foreColor: '#000000', nameAlign: 'TopCenter', nameBg: '#e6b9b8', nameColor: '#000000', group: 'Water' });
    // its Override, on the Tab where the fill starts, only while the water flows (Rule 16.11)
    if (!gfx.some(g => g.kind === 'override' && g.process === p)) add.graphics.push({ kind: 'override', workspace: WATER_TAB, x: 230, y: y + 14, w: 245, h: 60, label: `${labelOf(v)} Override`,
      fontSize: 20, bold: true, color: '#ffffff', backColor: '#c0392b', align: 'Center', process: p, showWhen: 'water' });
    y += 100;
  }
  if (!els.some(e => e.name === 'gblV_Fill_Volume')) add.elements.push({ name: 'gblV_Fill_Volume', type: 'gGlobal', kind: 'value', initial: 0 });
  if (!wantsSpg(pick)) return add;
  // the SPG Tab: each path's gGlobal (Rule 1.19: only to view it or set it by hand), Tap Water first, then each vessel's transfers
  add.tabs.push(SPG_TAB);
  const lbl = n => labelOf(vessels.find(v => v.name === n) ?? { name: n }), names = rateGlobalNames(rows, lbl), cols = new Map();
  for (const r of rows ?? []) {
    const n = names.get(r); if (!n) continue;
    const col = cols.get(r.from) ?? cols.set(r.from, { i: cols.size, n: 0 }).get(r.from), x = 40 + col.i * 300, yy = 70 + col.n++ * 90;
    const e = els.find(q => q.name === n);
    if (e && e.workspace) continue;
    add.elements.push(e ? { ...e, workspace: SPG_TAB, x, y: yy, w: 280, h: 70, _place: true } : { name: n, type: 'gGlobal', kind: 'value', initial: 0, workspace: SPG_TAB, x, y: yy, w: 280, h: 70 });
  }
  const cal = procName(SPG_CAL);
  if (!onTab(SPG_TAB, e => e.type === 'processWidget' && e.process === cal)) add.elements.push({ workspace: SPG_TAB, type: 'processWidget', label: 'SPG Calibrate', process: cal,
    x: 40 + Math.max(cols.size, 1) * 300, y: 70, w: 178, h: 88, backColor: '#00a2e8', foreColor: '#000000', nameAlign: 'TopCenter', nameBg: '#e6b9b8', nameColor: '#000000', group: 'Water' });
  return add;
}
