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
    `ask "How much water into the ${l}? Type it in " + skn_rcp_Volume_Units + ", then press Done." gV_Fill_Volume`,
    'vVFill = gV_Fill_Volume',
    'if skn_rcp_Volume_Units == "gal"', '\tvVFill = gV_Fill_Volume * skn_const_L_p_Gal', 'endif',
    `transfer "${say(r.name)}", vVFill`, ''].join('\n');
}

// The Vessel to Vessel grid (OakBarn Brewery, 2026-12-19, Interview 5.6: "Water Tab. This Creates a grid for Vessel to Vessel transfer
// were you can provide a time for the transfer to take place"): a button for each From vessel (row) and To vessel (column), each on
// that pair's Transfer Profile row. Water Tab only: it asks the minutes and runs that long (transfer_time). Water Tab and SPG Tab: it
// asks how much and the SPG sets the time (transfer), like a Fill button.
export const moveProcName = (a, b) => `Manifold_Move_${word(labelOf(a)) || word(a.name)}_to_${word(labelOf(b)) || word(b.name)}`;
export function moveProcText(a, b, rows, pick) {
  const r = a !== b && rowOf(rows, a.name, b.name); if (!r) return null;
  const n = moveProcName(a, b), la = say(labelOf(a)), lb = say(labelOf(b)), row = say(r.name);
  if (wantsSpg(pick)) return [`//${n}`, ...HEAD,
    `//The "${la} to ${lb}" button on the Water Tab's Vessel to Vessel grid (Rule 16.15): it asks how much, in your Units, then moves it`,
    `//by time with the Transfer Profile row "${r.name}": the volumes are confirmed, the manifold is set, the flow is timed by its SPG, and the Measured Volume is asked after.`,
    'new value vVMove = 0',
    `ask "How much to move from the ${la} to the ${lb}? Type it in " + skn_rcp_Volume_Units + ", then press Done." gV_Fill_Volume`,
    'vVMove = gV_Fill_Volume',
    'if skn_rcp_Volume_Units == "gal"', '\tvVMove = gV_Fill_Volume * skn_const_L_p_Gal', 'endif',
    `transfer "${row}", vVMove`, ''].join('\n');
  return [`//${n}`, ...HEAD,
    `//The "${la} to ${lb}" button on the Water Tab's Vessel to Vessel grid (Rule 16.15): it asks how many minutes, then runs the`,
    `//Transfer Profile row "${r.name}" for that long: the manifold is set and checked, the flow runs the time you typed, then it is all turned off.`,
    `ask "How many minutes to run ${la} to ${lb}? Type the minutes, then press Done." gV_Transfer_Minutes`,
    `transfer_time "${row}", gV_Transfer_Minutes`, ''].join('\n');
}

// Heat at a time (OakBarn Brewery, 2026-12-19: "a Delay of when to start but only for an electric heater to start"; picked a clock time and
// a Water Tab button): a Heat button for each vessel with an electric element built in. It asks the time of day and the temperature,
// waits until then (wait_until), then sets the element's setpoint and turns it on.
export const electricOf = (v, elements) => (elements ?? []).find(e => e?.integratedIn === v.id && e.type === 'digitalOut' && e.subtype === 'element') ?? null;
export const heatProcName = v => `Heat_At_Time_${word(labelOf(v)) || word(v.name)}`;
export function heatProcText(v, elements) {
  const e = electricOf(v, elements); if (!e) return null;
  const n = heatProcName(v), l = say(labelOf(v)), dev = `${v.name}.${e.name}`;
  return [`//${n}`, ...HEAD,
    `//The "Heat ${l}" button on the Water Tab (Rule 16.15): it asks the time of day to start and the temperature, waits until then`,
    `//(tomorrow if that time has passed today), then sets the ${l}'s electric element to that temperature and turns it on.`,
    `//Override starts it now. It stays on until you or a Process turn it off.`,
    `ask "What time of day should the ${l} start heating? Type it 24 hour as hh:mm:ss (05:30:00 is 5:30 AM), then press Done." gT_Heat_Start`,
    `ask "Heat the ${l} to what temperature? Type it in " + skn_rcp_Temp_Units + ", then press Done." gV_Heat_Temp`,
    'wait_until gT_Heat_Start',
    `${dev}.setpoint = gV_Heat_Temp`,
    `${dev} = on`,
    `print "${l}: heating to " + gV_Heat_Temp + " " + skn_rcp_Temp_Units`, ''].join('\n');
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
  // the Vessel to Vessel grid, right of the Fill buttons: a row per From vessel, a column per To vessel, blank where a vessel meets
  // itself. Each button's Override is under the grid, all in one spot: it shows only while its own transfer runs (Rule 16.11)
  // under everything already on the Water Tab (and the Fill buttons just added), from the left
  const placed = [...els, ...gfx, ...add.elements, ...add.graphics].filter(q => q.workspace === WATER_TAB && Number.isFinite(+q.y) && Number.isFinite(+q.h) && !['Vessel to Vessel', 'Heat at a time'].includes(q.label) && !/^(Manifold_Move_|Heat_At_Time_)/.test(q.process ?? ''));
  const cw = 190, rh = 100, grid = vessels.some(a => vessels.some(b => a !== b && rowOf(rows, a.name, b.name))), gx = 30, gy = Math.max(30, ...placed.map(q => +q.y + +q.h)) + 60;
  if (grid && !gfx.some(g => g.kind === 'text' && g.workspace === WATER_TAB && g.label === 'Vessel to Vessel')) add.graphics.push({ kind: 'text', workspace: WATER_TAB, x: gx, y: gy - 45, w: 360, h: 36,
    label: 'Vessel to Vessel', text: 'Vessel to Vessel (From row, To column)', fontSize: 18, bold: true, color: '#ffffff', align: 'Left' });
  // only the vessels that have a row: a From vessel with no row out, or a To vessel with no row in, leaves no empty row or column
  const pair = (a, b) => a !== b && rowOf(rows, a.name, b.name), froms = vessels.filter(a => vessels.some(b => pair(a, b))), tos = vessels.filter(b => vessels.some(a => pair(a, b)));
  froms.forEach((a, i) => tos.forEach((b, j) => {
    if (!pair(a, b)) return;
    const p = procName(moveProcName(a, b)), label = `${labelOf(a)} to ${labelOf(b)}`;
    if (!onTab(WATER_TAB, e => e.type === 'processWidget' && (e.process === p || e.label === label))) add.elements.push({ workspace: WATER_TAB, type: 'processWidget', label, process: p,
      x: gx + j * cw, y: gy + i * rh, w: 178, h: 88, backColor: '#b5e61d', foreColor: '#000000', nameAlign: 'TopCenter', nameBg: '#e6b9b8', nameColor: '#000000', group: 'Water' });
    if (!gfx.some(g => g.kind === 'override' && g.process === p)) add.graphics.push({ kind: 'override', workspace: WATER_TAB, x: gx, y: gy + froms.length * rh + 10, w: 245, h: 60,
      label: `${label} Override`, fontSize: 20, bold: true, color: '#ffffff', backColor: '#c0392b', align: 'Center', process: p, showWhen: 'wait' });
  }));
  // the Heat buttons (electric vessels only), in a column right of the grid, each with its Override in one spot under them
  const hv = vessels.filter(v => electricOf(v, els));
  if (hv.length) {
    const hx = grid ? gx + Math.max(tos.length, 2) * cw + 40 : gx, hy = gy;
    if (!gfx.some(g => g.kind === 'text' && g.workspace === WATER_TAB && g.label === 'Heat at a time')) add.graphics.push({ kind: 'text', workspace: WATER_TAB, x: hx, y: hy - 45, w: 360, h: 36,
      label: 'Heat at a time', text: 'Heat at a time', fontSize: 18, bold: true, color: '#ffffff', align: 'Left' });
    hv.forEach((v, j) => {
      const p = procName(heatProcName(v)), label = `Heat ${labelOf(v)}`;
      if (!onTab(WATER_TAB, e => e.type === 'processWidget' && (e.process === p || e.label === label))) add.elements.push({ workspace: WATER_TAB, type: 'processWidget', label, process: p,
        x: hx, y: hy + j * rh, w: 178, h: 88, backColor: '#ffaec9', foreColor: '#000000', nameAlign: 'TopCenter', nameBg: '#e6b9b8', nameColor: '#000000', group: 'Water' });
      if (!gfx.some(g => g.kind === 'override' && g.process === p)) add.graphics.push({ kind: 'override', workspace: WATER_TAB, x: hx, y: hy + hv.length * rh + 10, w: 245, h: 60,
        label: `${label} Override`, fontSize: 20, bold: true, color: '#ffffff', backColor: '#c0392b', align: 'Center', process: p, showWhen: 'wait' });
    });
    if (!els.some(e => e.name === 'gT_Heat_Start')) add.elements.push({ name: 'gT_Heat_Start', type: 'gGlobal', kind: 'time', initial: '05:30:00' });
    if (!els.some(e => e.name === 'gV_Heat_Temp')) add.elements.push({ name: 'gV_Heat_Temp', type: 'gGlobal', kind: 'value', initial: 0 });
  }
  if (grid && !wantsSpg(pick) && !els.some(e => e.name === 'gV_Transfer_Minutes')) add.elements.push({ name: 'gV_Transfer_Minutes', type: 'gGlobal', kind: 'value', initial: 0 });
  if (!els.some(e => e.name === 'gV_Fill_Volume')) add.elements.push({ name: 'gV_Fill_Volume', type: 'gGlobal', kind: 'value', initial: 0 });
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
