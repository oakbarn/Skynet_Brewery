// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// What Emergency Off stops (OakBarn Brewery, 2026-12-23, Rule 6.41 changed: "WE need to give the User the Option on the Emergency Off to
// be hot side only or both and an option to only stop ticked items with a list and all defaulted to ticked"; "No list to read. If the
// User sets Emergency off by the List, only the ticked items are closed"; "Yes Default to everything"). Emergency Off stays one click,
// no pop-up: the choice is made ahead of time on ☰ Menu > Default settings, kept with the Schema (config.emergencyOff):
//   all  = Everything (the start, as before)
//   hot  = Hot Side only: the Fermentation items and the Processes that only drive them keep running
//   list = By the List: only the ticked items stop; every item starts ticked, a new one too (only the unticked are kept, in .keep)
// Anything not plainly Fermentation is Hot Side, so it stops. Shared by the Brain (lib/hardware.js, server.js) and the Panel (public/app.js).
import { FERM_TYPE } from './fermentor.js';
import { isFermChiller } from './heatmethod.js';

export const EOFF_SCOPES = [['all', 'Everything'], ['hot', 'Hot Side only'], ['list', 'By the List']];
export const eoffScopeOf = config => EOFF_SCOPES.some(([k]) => k === config?.emergencyOff?.scope) ? config.emergencyOff.scope : 'all';
export const eoffKeep = config => new Set(eoffScopeOf(config) === 'list' ? (config.emergencyOff?.keep ?? []).map(String) : []);
const MANUAL_GLYCOL = 'manualGlycol', MANUAL_VALVE = 'manualValve';

// what Emergency Off switches (the same kinds as lib/hardware.js emergencyOff): every output, control and moving part. Manual valves are
// turned by hand, so they are not on it; nor are probes, Timers, Alarms and sounds.
const OUT_TYPES = ['digitalOut', 'pwmOut', 'analogOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband', 'stepper', 'switch', 'pushButton', 'pulseButton', 'led', FERM_TYPE];
export const eoffSwitches = el => !!el && OUT_TYPES.includes(el.type) && !(el.type === 'digitalOut' && el.subtype === 'valve' && el.valveType === 'manual');

// the Fermentation Tabs: a Tab named Ferment... (the Fermentor Tab the Setup Interview builds), or one that holds a Fermentor Control
// or a fermentor vessel
export function fermTabs(config) {
  const tabs = new Set((config?.workspaces ?? []).filter(w => /ferment/i.test(String(w.name ?? ''))).map(w => w.name));
  for (const e of config?.elements ?? []) if (e.type === FERM_TYPE && e.workspace) tabs.add(e.workspace);
  for (const g of config?.graphics ?? []) if (g.kind === 'vessel' && /ferment/i.test(String(g.vtype ?? '')) && g.workspace) tabs.add(g.workspace);
  return tabs;
}
// a Fermentation item: on a Fermentation Tab, a Fermentor Control or its Heat / Cooling, a Ferment Chiller or Manual Glycol Chiller, or a
// part built into a fermentor. Everything else is Hot Side.
export function fermItems(config) {
  const tabs = fermTabs(config), els = config?.elements ?? [], out = new Set();
  for (const e of els) {
    if (e.type === FERM_TYPE) { out.add(e.name); for (const k of ['heat', 'cool']) if (e[k]) out.add(e[k]); }
    if (isFermChiller(e) || e.type === MANUAL_GLYCOL || /^fv:/.test(String(e.integratedAs ?? '')) || (e.workspace && tabs.has(e.workspace))) out.add(e.name);
  }
  return out;
}
export const eoffSide = (el, config, ferm = fermItems(config)) => ferm.has(el?.name) ? 'ferm' : 'hot';

// the items Emergency Off leaves alone with this Schema's choice (a Set of names)
export function eoffSpared(config) {
  const sc = eoffScopeOf(config);
  if (sc === 'all') return new Set();
  if (sc === 'hot') return fermItems(config);
  const keep = eoffKeep(config);
  return new Set((config?.elements ?? []).filter(e => keep.has(e.name)).map(e => e.name));
}

// ---- Processes ----
// the commands that switch things a Process does not name, so a Process using one always stops
export const EOFF_BROAD = ['all_heaters_off', 'all_pumps_off', 'close_all_valves', 'open_all_valves', 'set_manifold', 'transfer', 'transfer_time', 'lock_equipment', 'unlock_equipment', 'place_chiller', 'remove_chiller'];
const code = text => String(text ?? '').split(/\r?\n/).map(l => l.replace(/\/\/.*$/, '')).join('\n');
const has = (t, word) => new RegExp(`(^|[^\\w@~])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w@~])`).test(t);
// the items a Process names (by Name; its API Name too); all = probes and readings too, not only what Emergency Off switches
export function processNames(text, config, all = false) {
  const t = code(text);
  return (config?.elements ?? []).filter(e => (all || eoffSwitches(e)) && [e.name, e.apiName].some(n => n && has(t, String(n)))).map(e => e.name);
}
// May this Process keep running? Only when it names at least one item, every item it switches is left running, it uses none of the
// broad commands, every Process it starts may keep running too, and: Hot Side only, every item it names (a probe too) is Fermentation;
// By the List, it is unticked itself. Otherwise it stops: a Process left running must never switch back on something Emergency Off
// just turned off, and a Process that names nothing is unclear, so it stops.
export function processSpared(name, config, readText, procNames = [], spared = eoffSpared(config), seen = new Set()) {
  const sc = eoffScopeOf(config);
  if (sc === 'all' || seen.has(name)) return false;
  seen.add(name);
  if (sc === 'list' && !eoffKeep(config).has('proc:' + name)) return false;
  let text; try { text = readText(name); } catch { return false; }
  const t = code(text);
  if (EOFF_BROAD.some(w => has(t, w))) return false;
  const all = processNames(text, config, true), ferm = sc === 'hot' ? spared : null;
  if (!all.length || processNames(text, config).some(n => !spared.has(n)) || (ferm && all.some(n => !ferm.has(n)))) return false;
  const starts = [...t.matchAll(/(^|\n)\s*(?:start|restart)\s+"?([^\s"]+)"?/g)].map(m => m[2]).filter(n => n !== name);
  const procs = new Set(procNames);
  for (const p of starts) if (procs.has(p) && !processSpared(p, config, readText, procNames, spared, seen)) return false;
  return true;
}
