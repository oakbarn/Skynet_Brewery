// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Mash Delta and the Fermentor Deltas on the Brain (Rule 2.90, public/mashdelta.js). A Value Widget with Temperature Delta On and a
// Delta Probe gets its value from the Brain every second: the probe's reading minus the Setpoint, in °C (Processes work in °C). The
// Setpoint is the Widget's own .setpoint (a Brew Day sets it at each mash step and sets it to NULL when the mash is over), else the
// Setpoint of a Fermentor Control or heater that holds the probe while it is ON (OakBarn Brewery, 2026-12-23: "Fermnetors Good as
// well"). Nothing to subtract (no Setpoint, or no reading, a FAULT): the value is NULL and the Widget shows --- on grey.
// The Floor and Roof follow what holds the probe while it is ON (OakBarn Brewery, 2026-12-23: "Below and above the Hysteresis Floor and
// Roof"; "Above the Cool Roof (or Cool Floor) where it turn on"): a Hysteresis heater's or cooler's Offset, a Fermentor's Heat and Cool
// Offsets; the Brain sends them with the value (.floor, .roof, °C) so every screen colors alike.
//
// The Mash Delta box is put on, once (Brain start, Schema or sample load), wherever a Tab has a Start Brew Day button and a mash tun
// with a probe, and the Brew Day's own lines go into a BrewDay_Flow as Skynet shipped it. Each Fermentor Control gets its own
// Fermentor Delta box, once. A box the brewer deleted is not put back (the item is marked).
import { isTempDelta, deltaLines, DELTA_BAND_C } from '../public/mashdelta.js';
import { isProcessWidget } from '../public/processwidget.js';
import { roleVessel, roleProbe, isRoleName } from '../public/vesselroles.js';
import { isHeatElem, isCoolPump, heatMethodKey } from '../public/heatmethod.js';
import { isFermentor } from '../public/fermentor.js';

export const MASH_ROLE = 'skn_Mash~Tun_1';
const FLOW = 'BrewDay_Flow', STOP = 'BrewDay_Stop', GAP = 10, W = 170, H = 60;
const isC = u => /c/i.test(String(u ?? '')) && !/f/i.test(String(u ?? ''));
const toC = (v, u) => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : isC(u) ? Number(v) : (Number(v) - 32) * 5 / 9;
const dToC = (v, u) => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : isC(u) ? Number(v) : Number(v) * 5 / 9;
const r3 = x => x === null ? null : Math.round(x * 1000) / 1000;

// the probe a Delta Widget follows: a probe's name, or a Skynet vessel role (skn_Mash~Tun_1) for its vessel's probe
export function deltaProbeOf(config, el) {
  const p = String(el?.deltaProbe ?? '').trim();
  if (!p) return null;
  if (isRoleName(p)) return roleProbe(config, roleVessel(config, p));
  return (config?.elements ?? []).find(e => e.name === p && e.type === 'temperature') ?? null;
}
const get = (store, n, p) => { try { return store.getProp(n, p); } catch { return undefined; } };
// what holds this probe and is ON now: { sp (°C), offsets [°C] }, or null
function holderNow(store, probe) {
  const els = store.config?.elements ?? [], u = probe.units || '°F';
  for (const t of els.filter(e => e.input === probe.name && (isFermentor(e) || isHeatElem(e) || isCoolPump(e) || ['hysteresis', 'pid', 'deadband'].includes(e.type)))) {
    const on = isFermentor(t) || isHeatElem(t) || isCoolPump(t) ? !!get(store, t.name, 'state') : !!get(store, t.name, 'enabled');
    if (!on) continue;
    const sp = toC(get(store, t.name, 'target'), u), offsets = [];
    if (isFermentor(t)) {
      if (t.heat !== false) offsets.push(dToC(get(store, t.name, 'heatoffset') ?? t.heatOffset ?? -1, u));
      if (t.cool !== false) offsets.push(dToC(get(store, t.name, 'cooloffset') ?? t.coolOffset ?? 1, u));
    } else if (t.type === 'hysteresis' || heatMethodKey(get(store, t.name, 'method')) === 'hysteresis') offsets.push(dToC(get(store, t.name, 'onoffset') ?? t.onOffset, u));
    return { sp, offsets: offsets.filter(x => x !== null) };
  }
  return null;
}
// One look at every Delta Widget: its value, Floor and Roof. Returns the names changed.
export function deltaTick(store) {
  const out = [];
  for (const el of store.config?.elements ?? []) {
    if (!isTempDelta(el) || !el.deltaProbe) continue;
    const r = store.rt?.get(el.name); if (!r) continue;
    const probe = deltaProbeOf(store.config, el);
    const h = probe ? holderNow(store, probe) : null;
    let sp = r.setpoint ?? null, d = null;
    if (sp === null && h) sp = h.sp;
    if (probe && sp !== null && !get(store, probe.name, 'fault')) { const pv = toC(get(store, probe.name, 'value'), probe.units || '°F'); if (pv !== null) d = r3(pv - Number(sp)); }
    const { floor, roof } = deltaLines(el.deltaBand ?? DELTA_BAND_C, h?.offsets ?? []);
    for (const [k, v] of [['floor', r3(floor)], ['roof', r3(roof)]]) if (r[k] !== v) { r[k] = v; store.emit('change', el.name, k, v, 'control'); }
    if (r.value !== d) { store.setProp(el.name, 'value', d, 'control'); out.push(el.name); }
  }
  return out;
}

const box = e => [e?.x, e?.y, e?.w, e?.h].every(v => Number.isFinite(Number(v))) ? { x: +e.x, y: +e.y, w: +e.w, h: +e.h } : null;
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// under the probe first (where a vessel's heater sits), then beside it, then further down; a vessel picture does not count as taken
export function deltaPlace(config, tab, ref, width = 1920) {
  const taken = [...(config.elements ?? []), ...(config.graphics ?? []).filter(g => g.kind !== 'vessel')].filter(e => e.workspace === tab).map(box).filter(Boolean);
  const free = b => b.x >= 0 && b.y >= 0 && b.x + b.w <= width && !taken.some(t => hits(b, t));
  const tries = [{ x: ref.x, y: ref.y + ref.h + 11 }, { x: ref.x + ref.w + GAP, y: ref.y }, { x: ref.x - W - GAP, y: ref.y }];
  for (let i = 1; i < 12; i++) tries.push({ x: ref.x, y: ref.y + ref.h + 11 + (H + GAP) * i }, { x: ref.x + (W + GAP) * i, y: ref.y + ref.h + 11 });
  for (const t of tries) { const b = { ...t, w: W, h: H }; if (free(b)) return b; }
  return { x: ref.x, y: ref.y + ref.h + 11, w: W, h: H };
}
const LOOK = { readOnly: true, precision: 1, dataType: 'value', initial: null, tempDelta: true, deltaBand: DELTA_BAND_C, nameAlign: 'TopCenter' };
export const mashDeltaName = id => `wgt_VAL_Mash~Delta${id ? '_' + id : ''}`;

// The Brew Day's lines (Rule 2.90): the Setpoint at each mash step, NULL when the mash is over. Put only into a BrewDay_Flow that has
// the exact lines Skynet shipped, after each one; a flow that names the Mash Delta already is left alone.
export const MASH_DELTA_LINES = [
  ['recipe_steps "Mash", "start"', 'skn_rcp_Mash_Step_1_Temp'],
  ['step 1.00012 "Raise_To_Mash_Step_2"', 'skn_rcp_Mash_Step_2_Temp'],
  ['step 1.00014 "Raise_To_Mash_Step_3"', 'skn_rcp_Mash_Step_3_Temp'],
  ['step 1.00015 "Mash Steps Done"', 'NULL'],
];
export function mashDeltaFlow(text, name = mashDeltaName('BH')) {
  const t = String(text ?? '').replace(/\r\n?/g, '\n');
  if (t.includes(name)) return t;
  const lines = t.split('\n');
  if (!MASH_DELTA_LINES.every(([a]) => lines.includes(a))) return t;
  // the first of each only: the Extract path's Steep (in the kettle, not the mash tun) has its own recipe_steps "Mash" line
  const done = new Set();
  return lines.flatMap(l => { const m = MASH_DELTA_LINES.find(([a]) => a === l && !done.has(a)); if (m) done.add(m[0]); return m ? [l, `${name}.setpoint = ${m[1]}`] : [l]; }).join('\n');
}
// BrewDay_Stop: the Mash Delta goes blank with everything else
export function mashDeltaStop(text, name = mashDeltaName('BH')) {
  const t = String(text ?? '').replace(/\r\n?/g, '\n');
  if (t.includes(name) || !/^stop "BrewDay_Flow"$/m.test(t)) return t;
  return t.replace(/^stop "BrewDay_Flow"$/m, `stop "BrewDay_Flow"\n${name}.setpoint = NULL`);
}

// Adds what is missing. Returns { widgets: [names], processes: [names] }
// lines false: only the boxes (before catchUpFlow, so a shipped flow it replaces checks clean); then again after it for the lines
export function catchUpDeltas(store, engine, { lines = true } = {}) {
  const c = store.config, out = { widgets: [], processes: [] };
  const els = [...(c.elements ?? [])], names = new Set(els.map(e => e.name));
  const uniq = base => { let n = base, i = 2; while (names.has(n)) n = `${base}~${i++}`; names.add(n); return n; };
  const layerOf = ref => Number.isFinite(ref.layer) ? ref.layer : undefined;
  let changed = false;
  // the Mash Delta: a Tab with a Start Brew Day button and the mash tun's probe on it
  const probe = roleProbe(c, roleVessel(c, MASH_ROLE));
  for (const start of els.filter(e => isProcessWidget(e) && String(e.process ?? '').trim() === FLOW)) {
    const ws = (c.workspaces ?? []).find(w => w.name === start.workspace);
    if (!ws || ws.mashDelta || !probe || probe.workspace !== ws.name) continue;
    ws.mashDelta = true; changed = true;
    if (els.some(e => isTempDelta(e) && e.deltaProbe === MASH_ROLE && e.workspace === ws.name)) continue;
    const name = uniq(mashDeltaName(ws.id));
    els.push({ workspace: ws.name, name, type: 'valueWidget', label: 'Mash Delta', ...LOOK, deltaProbe: MASH_ROLE,
      ...deltaPlace({ ...c, elements: els }, ws.name, box(probe) ?? { x: 0, y: 0, w: W, h: H }, ws.width || 1920), ...(layerOf(probe) !== undefined ? { layer: layerOf(probe) } : {}) });
    out.widgets.push(name);
  }
  // a Fermentor Delta for each Fermentor Control, beside its probe
  for (const f of els.filter(e => isFermentor(e) && !e.fermDelta)) {
    const p = els.find(e => e.name === f.input && e.type === 'temperature');
    if (!p) continue;
    f.fermDelta = true; changed = true;
    if (els.some(e => isTempDelta(e) && e.deltaProbe === p.name)) continue;
    const ws = (c.workspaces ?? []).find(w => w.name === p.workspace), name = uniq(`wgt_VAL_${String(f.label || 'Fermentor').replace(/[^A-Za-z0-9]+/g, '~').replace(/^~|~$/g, '')}~Delta${ws?.id ? '_' + ws.id : ''}`);
    els.push({ workspace: p.workspace, name, type: 'valueWidget', label: `${f.label || 'Fermentor'} Delta`, ...LOOK, deltaProbe: p.name,
      ...deltaPlace({ ...c, elements: els }, p.workspace, box(p) ?? { x: 0, y: 0, w: W, h: H }, ws?.width || 1920), ...(layerOf(p) !== undefined ? { layer: layerOf(p) } : {}) });
    out.widgets.push(name);
  }
  if (out.widgets.length) store.saveLayout({ workspaces: c.workspaces, elements: els });
  else if (changed) store.writeConfig();
  if (!lines) return out;
  // the Brew Day's lines, once its Mash Delta is there
  const md = (store.config.elements ?? []).find(e => isTempDelta(e) && e.deltaProbe === MASH_ROLE && e.name === mashDeltaName('BH'));
  if (md && engine?.exists?.(FLOW)) {
    const old = engine.read(FLOW), now = mashDeltaFlow(old, md.name);
    if (now !== old.replace(/\r\n?/g, '\n') && !engine.check?.(now).errors.length) { engine.backup?.(FLOW); engine.write(FLOW, now); out.processes.push(FLOW); }
  }
  if (md && engine?.exists?.(STOP)) {
    const old = engine.read(STOP), now = mashDeltaStop(old, md.name);
    if (now !== old.replace(/\r\n?/g, '\n') && !engine.check?.(now).errors.length) { engine.write(STOP, now); out.processes.push(STOP); }
  }
  return out;
}
