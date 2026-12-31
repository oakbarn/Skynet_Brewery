// Switch Manual Valves to Motorized, many at once (OakBarn Brewery, 2026-12-31: "a quick method to switch out manual valves to motorized
// one and the Brew day to pick that up"; Rule 6.62, Help 273). One table lists every Manual Valve of the Schema (a Manual Valve Widget, or a
// valve Device with Valve type Manual); each row ticked is made a Motorized Valve Device on the same spot, Tab, Label and pipes, wired to
// the Interface and Port picked: one Port (a valve that opens on power and closes when it goes off, or a reverse polarity valve through a
// relay), or an Open Port and a Close Port (Dual Throw, Rule 6.22: a valve with its own Open and Close circuits). The layout save names
// each swap (old name -> new name), so every Process, Manifold Set, Transfer row and Brew Process job that named the Manual Valve names
// the Motorized one, and the Brew Day then turns it by itself instead of asking for it by hand. A valve left unticked stays Manual and is
// still asked for by hand, so some valves can be switched and the rest later. This is the many-at-once way of 🔁 Make it Motorized (Rule 5.29).
// Pure functions here (used by public/app.js and test/valveswitch.test.js); the dialog is valveSwitchDialog in public/app.js.
import { applyDeviceTemplate, deviceFixed } from './templates.js';

// the Skynet Motorized valve Templates a Manual Valve can become, in the order the row's list shows them
export const MOTOR_LOOKS = [
  ['Skynet_Motorized_Ball_Valve_H', 'Ball, level'],
  ['Skynet_Motorized_Ball_Valve_VL', 'Ball, upright'],
  ['Skynet_Motorized_Ball_Valve_Front', 'Ball, front view'],
  ['Skynet_Motorized_Butterfly_Valve_H', 'Butterfly, level'],
  ['Skynet_Motorized_Butterfly_Valve_VL', 'Butterfly, upright'],
  ['Skynet_Motorized_Butterfly_Valve_Front', 'Butterfly, front view'],
  ['Skynet_Motorized_Butterfly_Valve_Front_Elbow', 'Butterfly, front elbow']];
const LOOK_WORDS = new Map(MOTOR_LOOKS);
export const lookWords = t => LOOK_WORDS.get(t) || t;
// the side of the Valve Standard (Rule 5.29) a look draws: its IPs stay on the same spots as the Manual Valve's, so the pipes stay joined
const FRONT_ELBOW = 'Skynet_Motorized_Butterfly_Valve_Front_Elbow';

// a Manual Valve Widget (never a Hose Bib: its tap water has its own valve kinds, Rule 18.45), or a valve Device set to Manual
export const isHoseBib = g => /Tap_Water_Valve_Hose_Bib\.svg$/.test(String(g?.image ?? ''));
export const isMvWidget = g => g?.kind === 'ip' && g.fitting === 'manualValve' && !isHoseBib(g);
export const isManualDevice = e => e?.type === 'digitalOut' && e.subtype === 'valve' && e.valveType === 'manual' && !e.gasValve;

// what a Manual Valve looks like now: { view: 'h' | 'v' | 'front' | 'fe', bfly }
export function manualView(it) {
  const pic = String(it?.image ?? it?.imageOff ?? '');
  const bfly = /Butterfly/i.test(pic);
  if (/Front_Elbow/i.test(pic)) return { view: 'fe', bfly };
  if (/Front/i.test(pic)) return { view: 'front', bfly };
  const o = it?.mvOrient || it?.orientation;
  const up = o ? /^v/i.test(o) : Math.round(+it?.rotate || 0) % 180 !== 0 || /_V(_L|_R|L|R)?\.svg$|Vertical/i.test(pic);
  return { view: up ? 'v' : 'h', bfly };
}
// the Motorized look a row starts on: the same view and the same kind of valve. A Manual Ball Valve on a front elbow has no Motorized Ball
// picture on a front elbow, so it starts on the Motorized Butterfly front elbow: the only one with the same two IP spots (Rule 5.29)
export function startLook(it) {
  const { view, bfly } = manualView(it), kind = bfly ? 'Butterfly' : 'Ball';
  if (view === 'fe') return FRONT_ELBOW;
  if (view === 'front') return `Skynet_Motorized_${kind}_Valve_Front`;
  return `Skynet_Motorized_${kind}_Valve_${view === 'v' ? 'VL' : 'H'}`;
}
// the words for what a Manual Valve is now (its column is headed Manual Valve)
export function manualWords(it) {
  const { view, bfly } = manualView(it);
  return `${bfly ? 'Butterfly' : 'Ball'}, ${{ h: 'level', v: 'upright', front: 'front view', fe: 'front elbow' }[view]}`;
}

// The rows: every Manual Valve of the Schema, by Tab then Label
export function switchRows(cfg) {
  const tabs = (cfg?.workspaces || []).map(w => w.name);
  const rows = [...(cfg?.graphics || []).filter(isMvWidget).map(item => ({ key: 'g:' + item.id, kind: 'widget', item })),
    ...(cfg?.elements || []).filter(isManualDevice).map(item => ({ key: 'e:' + item.name, kind: 'device', item }))];
  return rows.filter(r => r.item.workspace !== '🔨 Build' && !r.item.buildTo).sort((a, b) => (tabs.indexOf(a.item.workspace) - tabs.indexOf(b.item.workspace)) || String(a.item.label || a.item.name).localeCompare(String(b.item.label || b.item.name)));
}

// A Skynet Device Template as a new Device starts on it (the same as a valve placed from its Add box: its fixed attributes copied once,
// Rule 2.62). t: the Template (with its Master's attributes)
export const presetOf = t => t ? applyDeviceTemplateOnce({ type: t.type || 'digitalOut', ...JSON.parse(JSON.stringify(t.props || {})), template: t.name, templateCls: 'skynet' }, t) : null;
function applyDeviceTemplateOnce(el, t) { applyDeviceTemplate(el, t); el.tplFixed = [...deviceFixed(t)]; el.tplUser = [...(t.userFields || [])]; return el; }

const blank = v => v === undefined || v === null || String(v).trim() === '';
const pinVal = v => /^\d+$/.test(String(v)) ? +v : String(v);
// what a pick is missing: '' when it can be switched
export function pickProblem(p) {
  if (!p?.on) return '';
  if (!p.look) return 'Pick the Motorized valve';
  if (blank(p.iface)) return 'Pick its Interface';
  if (blank(p.open)) return 'Pick its Port';
  if (!blank(p.close) && String(p.close) === String(p.open)) return 'The Close Port must be another Port';
  return '';
}

// The Motorized Valve Device one row becomes. it: the Manual Valve (a Widget or a Device); p: { look, iface, open, close, delay, run };
// preset: the look's Template preset (presetOf). Its spot, box, Tab, Label, Layer and the vessel's place it is in stay (the box keeps its
// size, so a valve on a vessel stays in proportion to it, Rule 5.29); the name is set after (switchValves)
export function motorizedOf(it, p, preset, widget) {
  const keep = widget
    ? { workspace: it.workspace, label: it.label || '', x: it.x, y: it.y, w: it.w, h: it.h }
    : Object.fromEntries(Object.entries(it).filter(([k]) => !['valveType', 'confirmation', 'template', 'templateCls', 'tplFixed', 'tplUser', 'imageOn', 'imageOff', 'imageOverlay', 'typeCode', 'orientation', 'tap', 'ipIn', 'ipOut', 'look', 'service'].includes(k)));
  const e = { ...JSON.parse(JSON.stringify(preset)), ...keep, type: 'digitalOut', subtype: 'valve', valveType: 'electric' };
  for (const k of ['layer', 'pmSpot', 'vk', 'locked', 'visibility', 'hidden', 'rotate']) if (widget && it[k] !== undefined) e[k] = JSON.parse(JSON.stringify(it[k]));
  if (widget && it.labelVisible === false) e.hideName = true;
  e.w = Math.round((+e.w || 75) * 100) / 100; e.h = Math.round((+e.h || 75) * 100) / 100;
  e.device = p.iface; e.channel = pinVal(p.open);
  if (!blank(p.close)) { e.dualThrowChannel = pinVal(p.close); e.dualThrowDelay = Math.max(0, Math.round(+p.delay || 0)); if (!blank(p.run) && +p.run > 0) e.runTime = +p.run; }
  else { delete e.dualThrowChannel; delete e.dualThrowDelay; delete e.runTime; }
  e.typeCode = 'Valve_E';
  return e;
}

// Save: the Schema's elements and graphics with every ticked row switched. picks: Map row key -> pick; presets: Map look -> preset;
// name(e, taken): the new Device's name (its Suggested Name made Unique against `taken`, a Set of lower case names).
// Returns { elements, graphics, swaps: [{ from, to }], done: [labels], errors: [[label, problem]] }. Nothing is switched when a row has a
// problem. A Widget's pipe ends (eq:<id>:in / out) go on the Device's IPs of the same end (dev:<name>:in / out): every look keeps the Manual
// Valve's two IP spots in the same box (the Valve Standard), so the pipes stay joined.
export function switchValves(cfg, picks, presets, name) {
  const elements = (cfg?.elements || []).map(e => ({ ...e })), graphics = (cfg?.graphics || []).map(g => ({ ...g }));
  const rows = switchRows(cfg).filter(r => picks.get(r.key)?.on), errors = [];
  for (const r of rows) { const bad = pickProblem(picks.get(r.key)) || (presets.get(picks.get(r.key).look) ? '' : 'That Motorized valve is not in the Templates'); if (bad) errors.push([r.item.label || r.item.name, bad]); }
  const pins = new Map();      // every Port asked for here, so two rows never get the same one
  for (const r of rows) { const p = picks.get(r.key); for (const v of [p.open, p.close].filter(x => !blank(x))) { const k = `${p.iface} ${v}`; if (pins.has(k)) errors.push([r.item.label || r.item.name, `Port ${v} is picked for ${pins.get(k)} too`]); else pins.set(k, r.item.label || r.item.name); } }
  if (errors.length) return { elements: cfg?.elements || [], graphics: cfg?.graphics || [], swaps: [], done: [], errors };
  const gone = new Set(rows.map(r => r.item.name).filter(Boolean).map(n => n.toLowerCase()));
  const taken = new Set([...elements, ...graphics].map(x => String(x?.name ?? '').toLowerCase()).filter(n => n && !gone.has(n)));
  const swaps = [], done = [];
  for (const r of rows) {
    const p = picks.get(r.key), widget = r.kind === 'widget', e = motorizedOf(r.item, p, presets.get(p.look), widget);
    e.name = name(e, taken) || r.item.name; taken.add(e.name.toLowerCase());
    if (widget) {
      const i = graphics.findIndex(g => g.id === r.item.id); graphics.splice(i, 1);
      for (const g of graphics) if (g.kind === 'pipe') for (const k of ['from', 'to']) { const m = typeof g[k] === 'string' && /^eq:(.*):(in|out)$/.exec(g[k]); if (m && m[1] === r.item.id) g[k] = `dev:${e.name}:${m[2]}`; }
      delete e._ref;      // a new item: the save names the swap
      elements.push(e);
      if (r.item.name && r.item.name !== e.name) swaps.push({ from: r.item.name, to: e.name });
    } else {
      const i = elements.findIndex(x => x.name === r.item.name); elements[i] = e;      // the same Device (its hidden key), renamed: the save follows it
      for (const g of graphics) if (g.kind === 'pipe') for (const k of ['from', 'to']) { const m = typeof g[k] === 'string' && /^dev:(.*):([^:]*)$/.exec(g[k]); if (m && m[1] === r.item.name) g[k] = `dev:${e.name}:${m[2]}`; }
    }
    done.push(r.item.label || r.item.name);
  }
  return { elements, graphics, swaps, done, errors };
}

// What the Brew Day does with the valves after a switch: the Manual Valves still left (asked for by hand) and the Motorized ones
export function brewDayValves(cfg) {
  const manual = switchRows(cfg).map(r => r.item.name);
  const motor = (cfg?.elements || []).filter(e => e.type === 'digitalOut' && e.subtype === 'valve' && e.valveType !== 'manual' && !e.gasValve).map(e => e.name);
  return { manual, motor };
}

// Is a valve named by the Brew Day: in a Manifold Set or a Transfer row, or on a line of a Process (texts)? A Manual Valve that nothing
// names is left as the brewer turned it; once Motorized nothing opens it, so the table warns of it (add it to its Manifold Sets first)
export function brewDayUses(cfg, texts, name) {
  if (!name) return false;
  const inList = JSON.stringify([cfg?.manifoldSets || [], cfg?.transfers || []]).includes(JSON.stringify(name));
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp(`(?<![A-Za-z0-9_~@°.])${esc}(?![A-Za-z0-9_~@°])`);
  return inList || (texts || []).some(t => re.test(String(t)));
}
