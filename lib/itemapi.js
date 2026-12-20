// .database and .API on every Device and Widget (Fritz, 2026-10-30).
//   .database: when its readings go to the brew database (lib/logger.js), { frequency, every, interval, at, process, attribute }
//   .API:      off (default), get (outside programs may read it) or getput (they may read and change it)
//   .apiName:  API_Name (Fritz, 2026-11-06, Rule 6.18): what a Voice Command says; Unique; blank = none. Wherever a <name> is
//              below, its API_Name works too.
// The web API for outside programs (Home Assistant, a spreadsheet, a phone app ...):
//   GET  /api/items                 every item whose .API is on, with its main value
//   GET  /api/items/<name>          one item: its main value and every attribute
//   GET  /api/items/<name>/<attr>   one attribute
//   PUT  /api/items/<name>          its main value (or { "attr": value, ... }), only when .API is Get and Put
//   PUT  /api/items/<name>/<attr>   one attribute, only when .API is Get and Put
//   POST /api/items                 { name: value, ... } several main values at once
// Readings that come from a board (a probe's temperature, an input) are never changed from outside. A Manual Valve Widget (only a click
// turns it, Rule 5.15) set from outside is asked for by hand, the same as a Process line (Rule 18.49). The name, Tab, Interface and port are settings, not attributes, so they never are.
import { plain } from './values.js';
import { cleanName, clockTimeOnly, API_MODES, apiOf, mainProp, attrsOf, INPUT_PROPS } from './store.js';
import { hasSetpoint } from '../public/heatmethod.js';
import { LOG_MODES } from './logger.js';
import { controlledName, hasDeviceControlled, isWidgetLink } from '../public/semi.js';
import { cleanApiName, apiNameKey } from '../public/apiname.js';

// Only the known settings are kept, so nothing else can ride in with a layout save
export function cleanDatabase(el) {
  if (!el || typeof el !== 'object') return el;
  if (!API_MODES.includes(el.api) || el.api === 'off') delete el.api;
  { const n = cleanApiName(el.apiName); if (n) el.apiName = n; else delete el.apiName; }      // API_Name (Rule 6.18)
  const d = el.database;
  if (!d || typeof d !== 'object' || !LOG_MODES.includes(d.frequency) || d.frequency === 'none') { delete el.database; return el; }
  const out = { frequency: d.frequency };
  // Database Groups: the keys of the Groups it is in (a Device or Widget can be in more than one)
  const groups = [...new Set((Array.isArray(d.groups) ? d.groups : []).filter(g => typeof g === 'string' && /^grp_[A-Za-z0-9]{1,40}$/.test(g)))];
  if (groups.length) out.groups = groups;
  const every = Math.round(Number(d.every));
  if (Number.isFinite(every) && every >= 1) out.every = every;
  for (const k of ['interval', 'at', 'process']) if (typeof d[k] === 'string' && d[k].trim()) out[k] = d[k].trim().slice(0, 200);
  if (typeof d.attribute === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(d.attribute.trim())) out.attribute = d.attribute.trim().toLowerCase();
  el.database = clockTimeOnly(out);
  return el;
}

// Too many wrong API keys from one address in 10 minutes: that address is shut out for 15 minutes
export class ApiGuard {
  constructor({ tries = 10, windowMs = 600_000, blockMs = 900_000 } = {}) { this.o = { tries, windowMs, blockMs }; this.bad = new Map(); }
  wrong(ip, now = Date.now()) {
    const b = this.bad.get(ip) ?? { n: 0, since: now, until: 0 };
    if (now - b.since > this.o.windowMs) { b.n = 0; b.since = now; }
    if (++b.n >= this.o.tries) b.until = now + this.o.blockMs;
    this.bad.set(ip, b);
  }
  blocked(ip, now = Date.now()) {
    const b = this.bad.get(ip);
    if (!b) return false;
    if (b.until && now < b.until) return true;
    if (b.until || now - b.since > this.o.windowMs) this.bad.delete(ip);
    return false;
  }
}

const err = (status, msg) => Object.assign(new Error(msg), { status });
// an item by its Name, or else by its API_Name (Rule 6.18: capitals and extra spaces don't count)
export function byApiName(store, name) {
  const el = store.get(cleanName(name)); if (el) return el;
  const k = apiNameKey(String(name ?? '').replace(/_/g, ' ')), k2 = apiNameKey(name);
  if (!k2) return null;
  return [...store.list(), ...(store.manualValves?.() ?? [])].find(e => e.apiName && (apiNameKey(e.apiName) === k2 || apiNameKey(e.apiName) === k)) ?? null;
}
const reach = (store, name) => { const el = byApiName(store, name); return el && apiOf(el) !== 'off' ? el : null; };
const mainOf = (store, el) => { const a = mainProp(el); if (!a) return undefined; try { return plain(store.getProp(el.name, a)); } catch { return undefined; } };

export const apiList = store => [...store.list(), ...(store.manualValves?.() ?? [])].filter(e => apiOf(e) !== 'off').map(e => ({
  name: e.name, ...(e.apiName ? { apiName: e.apiName } : {}), type: e.type, ...(e.kind ? { kind: e.kind } : {}), api: apiOf(e), value: mainOf(store, e), units: e.units ?? '',
}));

// One item (or one attribute of it), or null when outside programs may not read it
export function apiItem(store, name, attr) {
  const el = reach(store, name); if (!el) return null;
  if (attr) {
    try { return { name: el.name, attribute: attr, value: plain(store.getProp(el.name, attr)) }; } catch (e) { throw err(404, e.message); }
  }
  return { name: el.name, ...(el.apiName ? { apiName: el.apiName } : {}), type: el.type, ...(el.kind ? { kind: el.kind } : {}), api: apiOf(el), value: mainOf(store, el), units: el.units ?? '', attributes: store.snapshotOne(el.name) };
}

// What an outside program may change: the main value and the item's own attributes, never a reading from a board or a picture path
function canSet(el, attr) {
  let a = String(attr).toLowerCase();
  if (a === 'target' && hasSetpoint(el)) a = 'setpoint';   // the older name of the Setpoint (Rule 6.19)
  if ((INPUT_PROPS[el.type] ?? []).includes(a) || (a === 'value' && (INPUT_PROPS[el.type] ?? []).includes(mainProp(el)))) return false;
  if (/^image|^backpath|^background$/.test(a)) return false;
  if (a === 'device_controlled') return false;          // picked in its Properties only
  return a === 'value' || a === mainProp(el) || attrsOf(el).map(x => x.toLowerCase()).includes(a);
}

// Gravity points (OakBarn Brewery, 2026-12-02: "set OG to ... 1,052"; "I like the 52"; "KISS"): a voice assistant may not hear
// "one point zero five two", so an SG item takes points: 52 is kept as 1.052, and 1052 too. Only for an SG item (Units SG, or a
// Hydrometer in SG); a real SG such as 1.052 is kept as it is.
export function gravityPoints(el, attr, v) {
  const a = String(attr || mainProp(el) || 'value').toLowerCase();
  const sg = el?.units === 'SG' || (el?.type === 'hydrometer' && ['og', 'sg', 'value'].includes(a) && (el.gravityUnits || 'SG') === 'SG');
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v.trim().replace(',', '')) : v;
  if (!sg || typeof n !== 'number' || !Number.isFinite(n)) return v;
  if (n >= 2 && n <= 200) return Math.round((1000 + n) * 10) / 10000;      // 52 -> 1.052
  if (n >= 980 && n <= 1200) return Math.round(n * 10) / 10000;
  return n;
}

// Change it (value: one value, or { attr: value ... } when no attribute is named). Returns what it is now.
export function apiPut(store, name, attr, value) {
  const el = byApiName(store, name);
  if (!el || apiOf(el) === 'off') throw err(404, `No item named "${cleanName(name)}" that outside programs may reach`);
  if (apiOf(el) !== 'getput') throw err(403, `"${el.name}" is Read Only: outside programs may read it but not change it (its .API setting)`);
  const pairs = !attr && value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [[attr || mainProp(el) || 'value', value]];
  for (const [a] of pairs) if (!canSet(el, a)) throw err(403, `"${el.name}".${a} can't be changed from outside`);
  // a Switch, Push Button, Pulse Button or LED with a Device controlled: changing it from outside switches that Device, so the
  // Device's own .API must be Get and Put too (Rule 6.14: a bot never gets around a Device's setting)
  const dc = controlledName(el), lk = dc && hasDeviceControlled(el) && store.get(dc), dev = lk && !isWidgetLink(el, lk) && lk;      // an LED following a Widget changes only itself
  if (dev && apiOf(dev) !== 'getput') throw err(403, `"${el.name}" switches the Device "${dev.name}", which outside programs may not change (its .API is not Read & Control)`);
  const out = {};
  for (const [a, v] of pairs) { store.setProp(el.name, a, gravityPoints(el, a, v), 'api'); out[a] = plain(store.getProp(el.name, a)); }
  return { name: el.name, ...(pairs.length === 1 ? { attribute: pairs[0][0], value: Object.values(out)[0] } : { set: out }) };
}
