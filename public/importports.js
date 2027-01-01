// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Interfaces and Ports from the Importer's file (OakBarn Brewery, 2026-12-12: "I want to be able to access those interfaces and ports at
// the end of the interview where a user assigned the interfaces and ports. So a dialog to import interfaces and ports from that .json
// schema"; "Bring the name and the display name if any. Just that. The interfaces, the elements and their names and Display name and
// type"). The Importer saves a Skynet Schema file in the Brewing folder's Import subfolder (lib/importer.js). This reads only its
// Interfaces and the items on their Ports: each item's name, its Display Name (if it has one), its type, its Interface and its Port.
// Nothing else of the file is used. The Setup Interview's Match each Device to a Port page uses it (public/app.js, ivImportPorts).
// Pure functions: used by public/app.js, server.js and test/importports.test.js.
import { BOARDS, connChoices } from './links.js';
import { moduleOf } from './boards.js';
import { wiringKind } from './wiring.js';
import { FERM_TYPE, FERM_SETTINGS } from './fermentor.js';
import { oneWirePort, owCircuitOf, suggestName, tidyLabel as tidy0 } from './naming.js';
import { MG, MG_FILE_KEY, mgFromFile } from './manifoldgrid.js';
import { OWN_LOOKS, OWN_CODES } from './owntypes.js';
import { cleanApiName, apiNameKey, apiNameProblem, API_NAME_MAX, voiceFromLabel } from './apiname.js';
export const tidyLabel = s => tidy0(s).replace(/\s+/g, ' ');      // a Label: @ ~ become spaces, one space between words

const HEAT_TYPES = ['hysteresis', 'pid', 'dutyCycle', 'deadband'];
// the Importer's own file kind (lib/importer.js SCHEMA_FILE_KIND), or a plain Skynet Schema
const schemaOf = obj => obj && typeof obj === 'object' ? (Array.isArray(obj.schema?.elements) ? obj.schema : obj) : null;
const str = v => String(v ?? '').trim();
// Discard (OakBarn Brewery, 2026-12-14: "a choice to discard in the selection of things"): a Vessel parts Tick that leaves the item out of
// everything after it (On / Off, Names, Match each Device to a Port, the Manifold Grid). The file keeps it, so un-ticking brings it back.
export const DISCARD = 'discard';
export const keptItems = ip => (ip?.items || []).filter(it => ip?.roles?.[it.key] !== DISCARD && ip?.kinds?.[it.key] !== DISCARD);
// a Retired item: one the brewer no longer uses, named Old ... (old_MB_02_Duty80_BigMacElement2_Wo1, "Old Big Mac Duty Cyle", oldMB_15_...)
export const isRetired = it => /^(?:[Oo]ld|OLD|[Rr]etired|[Uu]nused)(?=[_\s~.-]|[A-Z]|\d|$)/.test(str(it?.name)) || /^(old|retired|unused)\b/i.test(str(it?.display));

// An Interface of the file as the Setup Interview keeps one (setupinterview.js ifaceClean): Name, Interface ID, Board, Connection, and its
// USB Port (only for USB) or Network address. A board the Panel does not list starts on Mega, as Add Interface does.
export function ifaceFromFile(d) {
  const board = BOARDS.some(([b]) => b === d?.board) ? d.board : 'mega';
  const conn = connChoices(board).some(([c]) => c === d?.connection) ? d.connection : connChoices(board)[0][0];
  const usb = conn === 'serial' && /^(COM\d+|\/dev\/\S+)$/i.test(str(d?.port)) ? str(d.port) : '';
  return { name: str(d?.name), id: str(d?.id).toUpperCase(), board, connection: conn, port: usb, host: conn === 'serial' ? '' : str(d?.host),
    ...(moduleOf({ ...d, board }) ? { module: d.module } : {}) };      // an ESP32's module from the Importer's ID page: WROOM (also when it ran a Device on GPIO16 or GPIO17 in BruControl) or WROVER
}

// What the file holds: { ifaces: [Interface], items: [{ key, name, display, type, iface, port, probeIndex, owCircuit, also }] }, one item per
// Interface Port (also: the other items BruControl had on that Port, now part of it).
// An item is a Device on a Port or a 1-Wire Index of one of the file's Interfaces. Its name and Display Name are the ones the Importer
// read (kept in .bru), else its Skynet Name and Label. A file that is not a Schema throws a plain message.
export function portsFromFile(obj) {
  const s = schemaOf(obj);
  if (!s || !Array.isArray(s.elements)) throw new Error('That is not a Skynet Schema file (it has no Devices).');
  const devs = (Array.isArray(s.devices) ? s.devices : []).filter(d => str(d?.name));
  const ifaces = devs.map(ifaceFromFile), names = new Set(ifaces.map(d => d.name)), items = [], keys = new Set();
  for (const e of s.elements) {
    const k = wiringKind(e); if (!k || k === 'fixed' || !names.has(e.device)) continue;
    const one = k === 'onewire';
    if (one ? !(+e.probeIndex >= 1) : str(e.channel) === '') continue;
    const name = str(e.bru?.name) || str(e.name), d0 = e.bru ? str(e.bru.display) : str(e.label), display = d0 !== name ? d0 : '';      // a Display Name the same as the name: none
    // a 1-Wire probe is never shared (OakBarn Brewery, 2026-12-12: "the one wire are different virtual Ports and not the same"): a file
    // that gave two probes the same Index (an older Importer did) gets the next free probe number on that circuit (Rule 6.37)
    let pi = +e.probeIndex;
    if (one) while (items.some(it => it.key === `${e.device}|1w${owCircuitOf(e)}_${pi}`)) pi++;
    const key = `${e.device}|${one ? `1w${owCircuitOf(e)}_${pi}` : str(e.channel)}`;
    // One Port, One Device (Rule 6.1; OakBarn Brewery, 2026-12-12: "we have the one interface one port rule so those shared ports from
    // Brucontrol become one"): the Importer already makes a heater's controls on one Port ONE Heating Element (.heatControls, Rule 6.19);
    // any other item on a Port already taken joins that one as well. .also lists the other items, with their type or heating method.
    const controls = Array.isArray(e.heatControls) ? e.heatControls.filter(c => str(c?.bruName || c?.name) && str(c.bruName || c.name) !== name).map(c => ({ name: str(c.bruName || c.name), method: str(c.method) })) : [];
    const had = items.find(it => it.key === key);
    if (had) { had.also.push({ name, type: e.type, ...(display ? { display } : {}) }, ...controls); continue; }
    // its Voice Command as the Importer's Voice Commands page left it (PR 965 test run, item 13: "a fix anywhere is a fix everywhere"):
    // the words kept there, or none when its Voice tick was taken off there (a file made with Use Voice Commands on, and no words)
    const voice = typeof e.apiName === 'string' ? { voice: cleanApiName(e.apiName).slice(0, API_NAME_MAX) } : obj?.voiceCommands === true ? { voice: '' } : {};
    items.push({ key, name, display, type: e.type, ...(e.brewSide === 'hot' || e.brewSide === 'cold' ? { side: e.brewSide } : {}), ...voice, ...(e.voiceFix && typeof e.voiceFix === 'object' ? { voiceFix: { ...e.voiceFix } } : {}), ...(e.sensor ? { sensor: e.sensor } : {}), ...(e.subtype ? { subtype: e.subtype } : {}), ...(e.subtype === 'alarmLight' && e.alarmSound ? { sound: str(e.alarmSound) } : {}), ...(e.igniter ? { igniter: true } : {}), ...(e.activeLow ? { invert: true } : {}), ...(e.futureUse ? { future: true } : {}), ...(e.gasBurner ? { gas: true } : {}), ...(e.type === 'digitalIn' && e.floatMount === 'movable' ? { movable: true } : {}), ...(e.input ? { input: e.input } : {}), ...(Number.isFinite(+e.target) && +e.target > 0 && HEAT_TYPES.includes(e.type) ? { target: +e.target } : {}), el: e.name, ...(e.heatMethod ? { method: str(e.heatMethod) } : {}), iface: e.device,
      ...(one ? { probeIndex: pi, owCircuit: owCircuitOf(e) } : { port: str(e.channel) }), ...(str(e.dualThrowChannel) !== '' && !one ? { close: str(e.dualThrowChannel) } : {}),
      ...placeOf(e), also: controls });
  }
  // a heater's probe (its .input, the Skynet Name of the probe it runs on): the key of that probe's item
  const byEl = new Map(items.map(it => [it.el, it.key]));
  // each Fermentor Control the Importer made from BruControl (Rule 6.30): its probe, heater and cooler as item keys, and its band and
  // delays, so the Setup Interview's control for that fermentor starts with them, not the defaults (PR 965 test run, item 9)
  const unitsOf = n => { const p = s.elements.find(x => x?.name === n); return p?.type === 'temperature' ? (p.units === '°C' ? '°C' : '°F') : p?.type === 'hydrometer' ? (p.tempUnits === '°C' ? '°C' : '°F') : '°F'; };
  const ferms = s.elements.filter(e => e?.type === FERM_TYPE).map(e => ({ name: str(e.label) || str(e.name), units: unitsOf(e.input), probe: byEl.get(e.input) ?? '', heat: byEl.get(e.heat) ?? '', cool: byEl.get(e.cool) ?? '',
    settings: Object.fromEntries(FERM_SETTINGS.map(([, k]) => [k, Number(e[k])]).filter(([, v]) => Number.isFinite(v))) })).filter(f => f.heat || f.cool);
  for (const it of items) { const k = it.input && byEl.get(it.input); delete it.input; delete it.el; if (k) it.probe = k; }
  return { ifaces, items, ...(ferms.length ? { ferms } : {}) };
}
// where the item sat in the old program: its Tab and its box there ({ at: { ws, x, y, w, h } }), and the Label the Importer gave it (lbl);
// the Manifold Grid puts the valves and pumps where they were (gridFromImport)
function placeOf(e) {
  const n = k => Number.isFinite(+e[k]) ? Math.round(+e[k]) : null, x = n('x'), y = n('y');
  return { ...(x !== null && y !== null ? { at: { ws: str(e.workspace), x, y, w: Math.max(1, n('w') ?? 50), h: Math.max(1, n('h') ?? 50) } } : {}), ...(str(e.label) ? { lbl: tidyLabel(e.label).slice(0, 40) } : {}) };
}
// an item's Port as words: Port 25, 1-Wire Index 1w1_2
export const itemPortWords = it => it?.probeIndex ? `1-Wire Index ${oneWirePort(it.probeIndex, it.owCircuit || 1)}` : `Port ${it?.port ?? '?'}`;

// The file's types that fit each kind of Device on the Interview's list (setupinterview.js PORT_DEVS). Every item can still be picked
// (Don't restrict users): the ones that fit come first, the rest after them.
export const FITS = {
  probe: ['temperature'],
  element: ['digitalOut', 'pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband'],
  pump: ['digitalOut', 'pwmOut'],
  valve: ['digitalOut'],
  relay: ['digitalOut', 'pwmOut', 'hysteresis', 'deadband'],
};
// A gas burner from the Importer's file fits a valve row whatever BruControl ran it by (OakBarn Brewery, 2026-12-19: his HLT GAS Cntl, a
// Hysteresis, "I want to change it on the confirmation page after it is selected. In Skynet"): picked on the Gas Burner Valve row, ⚙ Set
// makes it a Gas Valve on the same Port (the Gas Valve is the Burner, Rule 2.75)
export const itemFits = (kind, it) => (FITS[kind] || ['digitalOut']).includes(it?.type) || (kind === 'valve' && FITS.element.includes(it?.type) && isGas(it) && !isIgniter(it));


// The Interfaces of the file on the Interview (OakBarn Brewery, 2026-12-12: "User Choice"): Replace (the ticked ones are the Interview's
// Interfaces; none typed by hand stay) or Keep mine and add these (one with the same Interface ID, else the same Name, as an Interview
// Interface updates it; any other goes in the next empty slot, up to max). a: the answers (iface1 ... and interfaceCount), changed in
// place. Returns { added, updated, full, slots: the slot numbers set }.
export function putIfaces(a, picked, how = 'replace', max = 9) {
  const out = { added: [], updated: [], full: [], slots: [] }, slots = Array.from({ length: max }, (_, i) => i + 1);
  if (how === 'replace') { for (const n of slots) delete a[`iface${n}`]; a.interfaceCount = '0'; }
  const count = () => Math.max(0, Math.trunc(+a.interfaceCount) || 0), used = n => n <= count() && !!str(a[`iface${n}`]?.name);
  for (const d of picked) {
    const same = slots.find(n => used(n) && ((d.id && str(a[`iface${n}`].id).toUpperCase() === d.id) || str(a[`iface${n}`].name).toLowerCase() === d.name.toLowerCase()));
    if (same) { a[`iface${same}`] = { ...a[`iface${same}`], ...d }; out.updated.push(d.name); out.slots.push(same); continue; }
    const free = slots.find(n => !used(n));
    if (!free) { out.full.push(d.name); continue; }
    a[`iface${free}`] = { ...d }; if (free > count()) a.interfaceCount = String(free); out.added.push(d.name); out.slots.push(free);
  }
  return out;
}
// the Interfaces typed in the Interview so far (named, within How many Interfaces)
export const typedIfaces = (a, max = 9) => Array.from({ length: Math.min(max, Math.max(0, Math.trunc(+a?.interfaceCount) || 0)) }, (_, i) => a?.[`iface${i + 1}`]).filter(d => str(d?.name));

// The Ports that had more than one item (Rule 6.1): [{ item, names: every name on it }]
export const sharedPorts = items => (items || []).filter(it => it.also?.length).map(it => ({ item: it, names: [it.name, ...it.also.map(x => x.name)] }));
// its Hysteresis: the item itself when it is one, else the Hysteresis control that joined it (the Hys column of Vessel parts)
export const hysName = it => it?.type === 'hysteresis' ? '✔' : it?.also?.find(x => x.type === 'hysteresis' || /hysteresis/i.test(x.method || ''))?.name || '';

// ---- Vessel parts (OakBarn Brewery, 2026-12-12, his markup: "Only Certain Types would be parts of vessels. Temperature, Heaters, some
// valves, so a list of all Ports (by Imported Name) and maybe tickbox for Each Category including none"; "Yes HLT"): one Tick per Port
// Fermentors (OakBarn Brewery, 2026-12-18, his 6.3 picture: "add Fermentors with a DDLB of which One to select. And if only one a Tick Box")
export const VESSEL_ROLES = [['bk', 'BK'], ['hlt', 'HLT'], ['bkhlt', 'BK&HLT'], ['mlt', 'Mash Tun'], ['fv', 'Fermentors'], ['other', 'Other'], ['none', 'None'], ['discard', 'Discard']];
// the vessel columns (a vessel tick), in order; the rows ticked on one of them come first
export const PART_ROLES = ['bk', 'hlt', 'bkhlt', 'mlt', 'fv'];
const HEAT_LOOPS = ['hysteresis', 'pid', 'dutyCycle', 'deadband'];
// the items that can be part of a vessel: a probe, a heater (a heating control), an output (a valve or a plain heater)
export const vesselPartItems = items => (items || []).filter(it => ['temperature', 'digitalOut', 'pwmOut', ...HEAT_LOOPS].includes(it.type) && it.subtype !== 'pump');
// Skynet's guesses for the Vessel parts ticks (OakBarn Brewery, 2026-12-12: no Scripts needed; later the same day, his markup: "Default
// almost all to none. Look at Heaters for a Vessel and then the Input for a Temp Probe for a Heater"): only a HEATER is guessed, from a
// vessel word in its name or Display Name (HLT; Mash, MT, MLT, MTun, HERMS, RIMS; BK, Boil, Kettle), else a boil Target; then the probe
// it runs on (its Input) takes the same tick. Every other row starts on None. Only rows with no tick yet; { item key: role }
const ROLE_WORDS = [['hlt', /\b(hlt|hot\s*liquor)\b/i], ['mlt', /\b(mash|mt|mlt|mtun|herms|rims)\b/i], ['bk', /\b(bk|boil|kettle)\b/i]];
// The vessels of the Interview by their Label and use ([{ label, role }]): an item named after one (BigMac: the vessel Big Mac) is part of
// it (OakBarn Brewery, 2026-12-13, his markup at MB_57_10kBigMac_B1: "not enough to guess this is an HLT?")
export function vesselNames(a) {
  const n = Math.trunc(+a?.vesselCount) || 0, out = [];
  for (let i = 1; i <= n; i++) { const role = a?.[`v${i}Use`], label = str(a?.[`v${i}Label`]); if (label && ['hlt', 'mlt', 'bk', 'bkhlt'].includes(role)) out.push({ label, role }); }
  return out;
}
const squash = s => str(s).toLowerCase().replace(/[^a-z0-9]+/g, '');
// the vessel an item is named after: the one vessel whose Label (squashed: Big Mac = bigmac) is in its name or Display Name; none or two: null
const namedVessel = (it, vessels) => { const t = squash(it?.name) + ' ' + squash(it?.display);
  const hit = [...new Set((vessels || []).filter(v => squash(v.label).length >= 3 && t.includes(squash(v.label))).map(v => v.role))]; return hit.length === 1 ? hit[0] : null; };
// an item's own name words, the words that only say what kind of part it is dropped: BigMac for MB_57_10kBigMac_B1 and MB_05_Hys_BigMac_H
const PART_WORDS = /^(k|ntc|temp|temperature|probe|sensor|f|c|°f|°c|°|burner|gas|cntl|control|controller|ign(i|e)t(o|e)r|spark|valve|solenoid|out|in)$/;
export const nameStem = it => [...new Set(tokens(`${it?.name ?? ''} ${it?.display ?? ''}`.replace(/\d+/g, ' ')).filter(w => !PART_WORDS.test(w)))];      // Ferm2Cool: ferm cool
// two items named alike (OakBarn Brewery, 2026-12-13: "a name is a hint"): every stem word of one is in the other's
const alike = (p, q) => { const a = nameStem(p), b = new Set(nameStem(q)); return a.length > 0 && b.size > 0 && (a.every(w => b.has(w)) || [...b].every(w => a.includes(w))); };
export function roleGuesses(items, roles = {}, vessels = []) {
  const out = {}, parts = vesselPartItems(items), has = k => roles[k] || out[k];
  // a Retired item (OakBarn Brewery, 2026-12-14: "the retired is a good way to put it. Also a choice to discard"): it starts on Discard
  for (const it of parts) if (!has(it.key) && isRetired(it)) out[it.key] = DISCARD;
  const word = it => { const t = `${it?.name ?? ''} ${it?.display ?? ''}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const hit = ROLE_WORDS.filter(([, re]) => re.test(t)); return hit.length === 1 ? hit[0][0] : null; };
  // the heater's own name, else the name of the probe it runs on
  for (const it of parts) { if (has(it.key) || !isHeater(it) || isContactor(it)) continue; const w = word(it) || (it.probe && roles[it.probe]) || word(parts.find(x => x.key === it.probe)); if (w && w !== 'none') out[it.key] = w; }
  // a heater's saved Target as a weak clue (OakBarn Brewery, 2026-12-12: "Maybe for heaters the target attribute"): only a boil Target (200
  // or more, °F) ticks BK, and only when its name gave nothing; a Target is often whatever the last brew left
  // named after one of the Interview's vessels (BigMac: Big Mac, the HLT): a heater or a probe takes that vessel's use
  for (const it of parts) { if (has(it.key) || isContactor(it) || isIgniter(it) || !(isHeater(it) || it.type === 'temperature')) continue; const r = namedVessel(it, vessels); if (r) out[it.key] = r; }
  for (const it of parts) if (!has(it.key) && isHeater(it) && !isContactor(it) && it.target >= 200) out[it.key] = 'bk';
  // the heater's Input probe follows the heater (a probe the brewer ticked: the heater follows it)
  for (const it of parts) { if (!it.probe) continue; const p = parts.find(x => x.key === it.probe); if (!p) continue;
    const live = k => has(k) && has(k) !== DISCARD;      // a Discarded heater does not take its probe with it (Old Big Mac Duty Cycle and Big Mac °F)
    if (live(it.key) && !has(p.key)) out[p.key] = has(it.key); else if (live(p.key) && !has(it.key)) out[it.key] = has(p.key); }
  // a probe named like a heater (MB_57_10kBigMac_B1 and MB_05_Hys_BigMac_H; Brew Kettle °F and BrewKettleBurner) goes with it, when the
  // heaters it is named like are all on one vessel use (OakBarn Brewery, 2026-12-13: "a name is a hint"); a heater with no tick the same way
  // from a probe
  const heaters = parts.filter(it => isHeater(it) && !isContactor(it) && !isIgniter(it)), probes = parts.filter(it => it.type === 'temperature');
  const byName = (it, others) => { const l = [...new Set(others.filter(o => has(o.key) && has(o.key) !== 'none' && has(o.key) !== DISCARD && alike(it, o)).map(o => has(o.key)))]; return l.length === 1 ? l[0] : null; };
  for (const p of probes) if (!has(p.key)) { const r = byName(p, heaters); if (r) out[p.key] = r; }
  for (const it of heaters) if (!has(it.key)) { const r = byName(it, probes); if (r) out[it.key] = r; }
  // the Igniter follows its Gas Valve
  for (const [ig, v] of Object.entries(followLeaders(items))) if (has(v) && !roles[ig]) out[ig] = has(v);
  return out;
}
// The rows in vessel order (OakBarn Brewery, 2026-12-12: "Go by Order of BK if more than 1", "or Mash Tun or HLT order if more than one"):
// the ticked rows by the order of the columns (BK, HLT, BK&HLT, Mash Tun), each heater with the probe it runs on right under it, two
// heaters of one vessel one after the other. Then the rest (OakBarn Brewery, 2026-12-13, his markup: "List all the Heaters and temp probes
// at the top, then any solenoid valves or valves that have gas"; "Try to list like named items together, RedPump, a name is a hint"):
// the heaters, each with its probe (its Input, else the probe named like it) and the Igniter or Contactor that follows it, then the other
// probes, then the gas and solenoid valves, then everything else; in each, items named alike next to each other
const isGasValve = it => /\b(gas|solenoid|propane|lp)\b/i.test(words(it));
export function vesselPartOrder(parts, roles = {}) {
  const rank = it => { const i = VESSEL_ROLES.findIndex(([r]) => r === (roles[it.key] || 'none')); return i < 0 ? VESSEL_ROLES.length : i; };
  const byRank = [...parts].map((it, i) => ({ it, i })).sort((a, b) => rank(a.it) - rank(b.it) || a.i - b.i).map(x => x.it);
  const out = [], done = new Set(), igv = followLeaders(parts);
  const put = it => { if (!it || done.has(it.key)) return; out.push(it); done.add(it.key); };
  const followersOf = k => Object.keys(igv).filter(f => igv[f] === k).map(f => parts.find(x => x.key === f));
  for (const it of byRank) {
    if (rank(it) >= PART_ROLES.length) break;
    if (igv[it.key] && !done.has(igv[it.key]) && rank(parts.find(x => x.key === igv[it.key]) || it) < PART_ROLES.length) continue;      // comes under its Gas Valve or heater
    if (done.has(it.key)) continue;
    const mate = h => !done.has(h.key) && rank(h) === rank(it) && isHeater(h) && !isContactor(h) && !isIgniter(h);
    if (it.type === 'temperature' && byRank.some(h => mate(h) && (h.probe === it.key || (!h.probe && alike(it, h))))) continue;      // comes under its heater
    put(it);
    put(byRank.find(x => x.key === it.probe && rank(x) === rank(it)));
    for (const f of followersOf(it.key)) put(f);      // an Igniter right under its Gas Valve
    if (!it.probe && isHeater(it)) put(byRank.find(x => x.type === 'temperature' && !done.has(x.key) && rank(x) === rank(it) && alike(x, it)));
  }
  // the rest: one kind after another, items named alike together (each next item is the one named most like the last, else the first left)
  const left = byRank.filter(it => !done.has(it.key)), shared = (p, q) => { const b = new Set(nameStem(q)); return nameStem(p).filter(w => b.has(w)).length; };
  const chain = list => { const l = [...list], o = []; while (l.length) { const last = o[o.length - 1]; let k = 0, best = 0;
    if (last) l.forEach((x, n) => { const s = shared(last, x); if (s > best) { best = s; k = n; } }); o.push(...l.splice(k, 1)); } return o; };
  const heaters = left.filter(it => isHeater(it) && !isContactor(it) && !isIgniter(it)), probes = left.filter(it => it.type === 'temperature');
  for (const it of chain(heaters)) { if (done.has(it.key)) continue;
    // the heaters on one probe together (a fermentor's Heat and Cool), then that probe, then an Igniter or Contactor, else the probe named like it
    const mine = it.probe ? heaters.filter(h => h.probe === it.probe && !done.has(h.key)) : [it];
    for (const h of mine) { put(h); for (const f of followersOf(h.key)) put(f); }
    put(left.find(x => x.key === it.probe) || probes.find(p => !done.has(p.key) && alike(p, it) && !left.some(h => h.probe === p.key))); }
  for (const it of chain(probes.filter(p => !done.has(p.key)))) put(it);
  for (const it of chain(left.filter(it => !done.has(it.key) && isGasValve(it)))) put(it);
  for (const it of chain(left.filter(it => !done.has(it.key)))) put(it);
  return out;
}
// a heater: a heating control, or an output the Importer made a Heating Element (a heater's controls on one Port, Rule 6.19)
export const isHeater = it => HEAT_LOOPS.includes(it?.type) || it?.subtype === 'element' || !!it?.method || !!it?.gas      // a Gas Valve from the Importer is the Burner (Rule 2.75)
  || (['digitalOut', 'pwmOut'].includes(it?.type) && !/ign(i|e)t(o|e)r/i.test(`${it?.name} ${it?.display}`) && !['valve', 'pump'].includes(it?.subtype) && /burner|element|heater|\bheat\b|\bhtr\b/i.test(`${it?.name} ${it?.display}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')));
// Only these can be part of a vessel on Vessel parts (OakBarn Brewery, 2026-12-12: "I think we need to limit what can be associated with a
// vessel"; his pick: Probes, heaters, gas valve, igniter, as the 3 Vessel sample bundles a vessel's probe and heater): every other row (a valve,
// pump, light, float ...) has its vessel ticks greyed and goes to None, then What each On / Off Port runs
const words = it => `${it?.name ?? ''} ${it?.display ?? ''}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
export const isIgniter = it => ['digitalOut', 'pwmOut'].includes(it?.type) && /ign(i|e)t(o|e)r|\bspark\b/i.test(words(it));
export const vesselTickable = it => it?.type === 'temperature' || isIgniter(it) || isHeater(it) || isContactor(it);
// the Fermentors column is open on those and on every plain output too (OakBarn Brewery, 2026-12-24, his Vessel parts picture: "why are not
// Ferm 2 Cool and Ferm 1 Cool associated with a Fermentor? Could that not be deduced with the .brucfg on its own"; "And do not enter???? This
// is where a user could change it manually"): a fermentor's cooler is often a plain DO (Ferm1Cool), and a plain DO can be anything, so a
// wrong guess can always be fixed there
export const fermTickable = it => vesselTickable(it) || (['digitalOut', 'pwmOut'].includes(it?.type) && (!it?.subtype || ['valve', 'fermChiller'].includes(it.subtype)));
export const roleTickable = (it, r) => r === 'fv' ? fermTickable(it) : vesselTickable(it);
// each Igniter and the Gas Valve (burner) it lights, by the words left in their names once burner, igniter and the like are dropped
// (BrewKettleIgnitor and BrewKettleBurner); an Igniter "just follows the valve" (OakBarn Brewery, 2026-12-12). { igniter key: valve key }
export function igniterValves(items) {
  const core = it => words(it).toLowerCase().replace(/\b(ign(i|e)t(o|e)r\w*|spark|burner|gas|valve|do|di|b\d|wo\d|on|mb|vgc|\d+)\b/g, ' ').split(/\s+/).filter(Boolean).filter((w, i, l) => l.indexOf(w) === i).sort().join(' ');
  const valves = (items || []).filter(it => !isIgniter(it) && isHeater(it) && isGas(it)), out = {};
  for (const ig of (items || []).filter(isIgniter)) { const c = core(ig); if (!c) continue; const hit = valves.filter(v => core(v) === c); if (hit.length === 1) out[ig.key] = hit[0].key; }
  return out;
}
// Each Contactor and the Heating Element it powers (OakBarn Brewery, 2026-12-12: "What about contactors associated with a Heating Element?";
// "Yes" to following the element as an Igniter follows its Gas Valve): its name words (else its Display Name's), with contactor, heat, do, the
// board and number parts dropped, all found in one heater's; two heaters fit: the one with the fewest other words; still a tie: none.
// { contactor key: heater key }
const NOISE = /^(contactor|contactors|heat|heater|heating|element|elements|do|di|ai|mb|vgc|old|hys|hysteresis|hystersis|duty|dutycycle|cycle|pid|pwm|h|on|b|wo|the)$/;
const tokens = s => s.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/\s+/).map(w => w.replace(/\d+/g, '')).filter(w => w && !NOISE.test(w));
export const isContactor = it => ['digitalOut', 'pwmOut'].includes(it?.type) && /contactor/i.test(`${it?.name ?? ''} ${it?.display ?? ''}`);
export function heaterContactors(items) {
  const heaters = (items || []).filter(it => isHeater(it) && !isContactor(it) && !isIgniter(it)), out = {};
  for (const c of (items || []).filter(isContactor)) {
    let best = null, tie = false, extra = Infinity;
    for (const src of [c.name, c.display]) {
      const need = [...new Set(tokens(src || ''))]; if (!need.length) continue;
      for (const h of heaters) { const have = new Set([...tokens(h.name || ''), ...tokens(h.display || '')]); if (!need.every(w => have.has(w))) continue;
        const x = have.size - need.length; if (x < extra) { best = h.key; extra = x; tie = false; } else if (x === extra && best !== h.key) tie = true; }
      if (best) break;
    }
    if (best && !tie) out[c.key] = best;
  }
  return out;
}
// the rows whose ticks follow another row: an Igniter its Gas Valve, a Contactor its Heating Element. { key: leader key }
export const followLeaders = items => ({ ...heaterContactors(items), ...igniterValves(items) });
// a gas burner by what the Importer says, else by its name
const isGas = it => !!it?.gas || /\b(gas|burner|propane|lp)\b/i.test(`${it?.name} ${it?.display}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'));
// Model vessels from the import (OakBarn Brewery, 2026-12-12: "Can we build a model vessels off what we have"; earlier "have Skynet set the
// number of vessels and Build them as a proposal in the beginning of the interview"): one vessel for each use ticked on Vessel parts (HLT,
// Mash Tun, BK, BK and HLT, in brewing order), heated the way its heater says (a gas burner, else an Internal Electric Element; no heater:
// left for the brewer), Skynet Control when it has a heater, and a Label from its probe's Display Name (HLT °F -> HLT) else the use. A
// proposal only: the brewer sees each page and changes any of it (Rule 10.14). [{ use, heat, sky, label, heater, probe }]
export const PROPOSAL_ORDER = ['hlt', 'mlt', 'bk', 'bkhlt'];
const USE_WORDS = { hlt: 'HLT', mlt: 'Mash Tun', bk: 'Boil Kettle', bkhlt: 'BK and HLT' };
export function vesselProposal(items, roles = {}) {
  const parts = vesselPartItems(items), out = [];
  for (const use of PROPOSAL_ORDER) {
    const mine = parts.filter(it => roles[it.key] === use); if (!mine.length) continue;
    const heaters = mine.filter(isHeater), heater = heaters[0] ?? null;
    const probe = (heater?.probe && mine.find(it => it.key === heater.probe)) || mine.find(it => it.type === 'temperature') || null;
    const words = str(probe?.display || '').replace(/°\s*[FC]\b/gi, '').replace(/\b(temp(erature)?|probe)\b/gi, '').replace(/\s+/g, ' ').trim();
    out.push({ use, heat: heater ? (isGas(heater) ? 'gasburner' : 'element') : '', sky: !!heater, label: (words || USE_WORDS[use]).slice(0, 40),
      heater: heater?.key ?? null, probe: probe?.key ?? null, heaters: heaters.length });
  }
  return out;
}
// The proposal as Setup Interview answers: { vesselCount, then per vessel its Heat, Skynet, Use and Label } (one vessel: vesselHeat ...; it
// has no Use question)
export function proposalAnswers(list) {
  const n = list.length; if (!n) return {};
  if (n === 1) { const v = list[0]; return { vesselCount: '1', ...(v.heat ? { vesselHeat: v.heat, vesselSkynet: v.sky } : {}), vesselLabel: v.label }; }
  const o = { vesselCount: String(n) };
  list.forEach((v, i) => { const p = `v${i + 1}`; Object.assign(o, { [p + 'Use']: v.use, [p + 'Label']: v.label }, v.heat ? { [p + 'Heat']: v.heat, [p + 'Skynet']: v.sky } : {}); });
  return o;
}
// a vessel's use on the Interview (vesselUse, v1Use ...); the one vessel matches any role
const useOf = (a, t) => t === 'vessel' ? 'one' : a?.[`${t}Use`];
// The picks Skynet makes from the Vessel parts ticks: a Device of a vessel (not a pump or fermentor) with no pick yet takes the one item
// ticked for its vessel's use that fits it and is not taken; two or more that fit: no pick (the brewer picks). Returns new picks.
export function rolePicks(a, list, ip, used = null) {
  const picks = { ...(ip?.picks || {}) }, roles = ip?.roles || {}, taken = new Set(Object.values(picks));
  // a use two vessels share: only the rows picked for that vessel (no vessel picked: the brewer picks it on the Match page)
  const reps = pickLists(a), mineOf = (it, t) => !reps[roles[it.key]] || ip?.vessels?.[it.key] === t;
  for (const x of list || []) {
    if (picks[x.id] || (ip?.none || []).includes(x.id)) continue;
    // a fermentor's Device (2026-12-18): the rows ticked Fermentors for it; a heat Port takes the Heat, a cooling Port the Cool
    if (/^f\d+$/.test(x.t)) {
      // also an item named for this fermentor that is no hot side vessel's part (OakBarn Brewery, 2026-12-20, his Fermentor 2 Glycol Valve:
      // "I thought this would be Ferment 2 Cool?"): a Cool output can't be ticked on Vessel parts, so Ferm2Cool stays None there
      const ownByName = it => fermNumOf(it) === +x.t.slice(1) && [undefined, 'none', 'other'].includes(roles[it.key]) && ip?.kinds?.[it.key] !== DISCARD;
      const fit = (ip?.items || []).filter(it => !taken.has(it.key) && (!used || used.has(it.iface)) && ((roles[it.key] === 'fv' && mineOf(it, x.t)) || ownByName(it)) && itemFits(x.kind === 'probe' ? 'probe' : 'relay', it));      // a glycol valve takes a Cool output or its Hysteresis
      const best = FERM_HEAT_KS.includes(x.k) ? fit.filter(it => it.type !== 'temperature' && isHeatWord(it) && !isCoolWord(it))
        : FERM_COOL_KS.includes(x.k) ? fit.filter(it => it.type !== 'temperature' && isCoolWord(it) && !isHeatWord(it)) : fit.filter(it => it.type === 'temperature');
      if (best.length === 1) { picks[x.id] = best[0].key; taken.add(best[0].key); }
      continue;
    }
    if (!/^(vessel|v\d+)$/.test(x.t)) continue;
    const u = useOf(a, x.t);
    const fit = (ip?.items || []).filter(it => !taken.has(it.key) && (!used || used.has(it.iface)) && roles[it.key] && !['none', 'other'].includes(roles[it.key])
      && (u === 'one' || roles[it.key] === u) && (u === 'one' || mineOf(it, x.t)) && itemFits(x.kind, it));
    // a Gas Burner Valve takes the gas heater, an Igniter the igniter, a Heating Element a heater (never the igniter)
    const best = x.k === 'igniter' ? fit.filter(isIgniter) : x.k === 'burner' ? fit.filter(it => isHeater(it) && !isIgniter(it))
      : x.kind === 'element' ? ((h => h.length ? h : fit.filter(it => it.subtype !== 'valve' && !isIgniter(it) && !isContactor(it)))(fit.filter(it => isHeater(it) && !isContactor(it))))
      // a Contactor row takes a Contactor; a valve row never takes a Contactor, heater, igniter or pump (OakBarn rehearsal, 2027-01-01: the
      // Mash Tun's RIMs Contactor, ticked Mash Tun on Vessel parts, was its one DO and became the Mash Tun's Outlet Motorized Ball Valve)
      : x.k === 'contactor' ? fit.filter(it => isContactor(it) || it.subtype === 'contactor' || ip?.kinds?.[it.key] === 'contactor')
      : x.kind === 'valve' ? fit.filter(it => !isContactor(it) && !isHeater(it) && !isIgniter(it) && !['contactor', 'pump', 'igniter'].includes(it.subtype) && [undefined, 'valve'].includes(ip?.kinds?.[it.key])) : fit;
    if (best.length === 1) { picks[x.id] = best[0].key; taken.add(best[0].key); }
  }
  return picks;
}

// The Interview's vessels of each use, only for a use two or more vessels share (OakBarn Brewery, 2026-12-12: "Maybe if More than one
// BK, Pop up BK1 (with Vessel Name) and BK2 (with Vessel Name)"): { bk: [{ t: 'v1', n: 1, label: 'Kettle' }, { t: 'v3', n: 2, ... }] }
export function repeatedUses(a) {
  const count = Math.trunc(+a?.vesselCount) || 0, by = {}; if (count < 2) return {};
  for (let i = 1; i <= count; i++) { const u = a?.[`v${i}Use`]; if (!PROPOSAL_ORDER.includes(u)) continue;
    (by[u] ||= []).push({ t: `v${i}`, n: by[u].length + 1, label: str(a?.[`v${i}Label`]).trim() || `Vessel ${i}` }); }
  return Object.fromEntries(Object.entries(by).filter(([, l]) => l.length > 1));
}
// Which one of two or more vessels of one use a row is (OakBarn rehearsal, 2027-01-01: Big Mac and Little Mac are both HLTs, and their
// heater, probe, gas valve, igniter and contactor rows were ticked HLT but left on a blank, red drop down): the one vessel of that use whose
// Label is in the item's name or Display Name (MB_57_10kBigMac_B1: Big Mac). None or two: no pick, the brewer picks. { item key: 'v1' }
export function namedVesselPicks(items, roles = {}, a = null, have = {}) {
  const reps = repeatedUses(a), out = {};
  for (const it of items || []) { const l = reps[roles[it?.key]]; if (!l || have[it.key]) continue;
    const t = squash(it?.name) + ' ' + squash(it?.display), hit = l.filter(v => squash(v.label).length >= 3 && t.includes(squash(v.label)));
    if (hit.length === 1) out[it.key] = hit[0].t; }
  return out;
}
// a vessel of a repeated use in words: BK 2 (Kettle); a fermentor: Fermentor 2 (Conical)
export const repeatedWords = (role, v) => `${role === 'fv' ? 'Fermentor' : VESSEL_ROLES.find(([r]) => r === role)?.[1] || role} ${v.n} (${v.label})`;
// The Interview's fermentors: [{ t: 'f1', n: 1, label }] (Number of Fermentors, each one's Label, else Fermentor n)
export function fermentorsOf(a) { const c = Math.trunc(+a?.fermentorCount) || 0;
  return Array.from({ length: Math.max(0, Math.min(c, 9)) }, (_, i) => ({ t: `f${i + 1}`, n: i + 1, label: str(a?.[`f${i + 1}Label`]).trim() || `Fermentor ${i + 1}` })); }
// The columns of Vessel parts that pick which one (OakBarn Brewery, 2026-12-18: "IF BK, HLT or MLT is more than One a DDLB to select which
// one"; Fermentors with 2 or more): { use: [its vessels] }, only for a use with 2 or more
export function pickLists(a) { const f = fermentorsOf(a); return { ...repeatedUses(a), ...(f.length > 1 ? { fv: f } : {}) }; }
// Each numbered fermentor's parts by fixed rules, no AI (OakBarn Brewery, 2026-12-18: "It all needs to be independent of AI"): a probe or
// heater (a Heat or a Cool) whose name has Ferm, Fermentor, Fermentor, FV, Conical or Unitank and a number (Ferm1Heat, Ferm1Cool,
// Ferm1TempProbe, FV 2) is part of that fermentor, when the Interview has it. Only rows on None or with no tick yet. { roles, vessels }
const FERM_NUM = /(?<![a-z0-9])(?:ferm(?:ent(?:er|or))?|fv|conical|unitank)[ _-]?([1-9])(?![0-9])/gi;
export function fermGuesses(items, roles = {}, a = null) {
  const fs = fermentorsOf(a), out = { roles: {}, vessels: {} }; if (!fs.length) return out;
  const byKey = new Map((items || []).map(it => [it?.key, it]));
  for (const it of vesselPartItems(items)) { if (!fermTickable(it) || (roles[it.key] && roles[it.key] !== 'none')) continue;
    const n = fermNumOf(it); if (!n || n > fs.length) continue;
    // the probe it runs on (when the file has one) must say the same fermentor: else it is left for the brewer to pick (2026-12-24)
    const pr = it.probe ? byKey.get(it.probe) : null; if (pr && fermNumOf(pr) && fermNumOf(pr) !== n) continue;
    out.roles[it.key] = 'fv'; if (fs.length > 1) out.vessels[it.key] = `f${n}`; }
  return out;
}
// the one fermentor number an item's name or Display Name gives (Ferm2Cool: 2), else 0
export const fermNumOf = it => { const ns = [...new Set([...`${it?.name ?? ''} ${it?.display ?? ''}`.matchAll(FERM_NUM)].map(m => +m[1]))]; return ns.length === 1 ? ns[0] : 0; };
// a fermentor Device's kind by its key: a heat Port, a cooling Port, or a probe
const FERM_HEAT_KS = ['fermHeat', 'chamberHeat', 'peltierHeat'], FERM_COOL_KS = ['glycol', 'chamber', 'peltier'];
const fwords = it => words(it).replace(/(\d)([A-Za-z])/g, '$1 $2');      // Ferm1Cool: Ferm1 Cool
const isCoolWord = it => /\b(cool\w*|chill\w*|glycol|freez\w*|fridge|cold)\b/i.test(fwords(it)), isHeatWord = it => /\b(heat\w*|warm\w*|lamp|belt|wrap|pad)\b/i.test(fwords(it));
// The picks kept on the answers (brewDefaults.importPorts): { file, items, picks: { id on the Device list: item key }, roles: { item key:
// Vessel parts tick } }; a pick of an
// item no longer in the file goes, and two Devices never keep one item (the first one keeps it)
export function importPortsClean(v) {
  if (!v || typeof v !== 'object' || !Array.isArray(v.items)) return null;
  const items = v.items.filter(it => it && typeof it.key === 'string' && str(it.iface)), keys = new Set(items.map(it => it.key)), seen = new Set(), picks = {};
  for (const [id, k] of Object.entries(v.picks && typeof v.picks === 'object' ? v.picks : {})) if (keys.has(k) && !seen.has(k)) { picks[id] = k; seen.add(k); }
  const roles = {}; for (const [k, r] of Object.entries(v.roles && typeof v.roles === 'object' ? v.roles : {})) if (keys.has(k) && VESSEL_ROLES.some(([x]) => x === r)) roles[k] = r;
  // only a probe, heater, gas valve or igniter keeps a vessel tick (OakBarn Brewery, 2026-12-12)
  for (const it of items) if (PART_ROLES.includes(roles[it.key]) && !roleTickable(it, roles[it.key])) roles[it.key] = 'none';      // the Fermentors column: any plain output too (2026-12-24)
  const kinds = {}; for (const [k, r] of Object.entries(v.kinds && typeof v.kinds === 'object' ? v.kinds : {})) if (keys.has(k) && onOffKindOk(r)) kinds[k] = r;
  const labels = {}; for (const [k, l] of Object.entries(v.labels && typeof v.labels === 'object' ? v.labels : {})) if (keys.has(k) && typeof l === 'string') labels[k] = tidyLabel(l).slice(0, 40);
  // which vessel of a repeated use a row was picked for: { item key: 'v2' }, only with a vessel tick
  const vessels = {}; for (const [k, t] of Object.entries(v.vessels && typeof v.vessels === 'object' ? v.vessels : {})) if (keys.has(k) && ((PROPOSAL_ORDER.includes(roles[k]) && /^v\d+$/.test(t)) || (roles[k] === 'fv' && /^f\d+$/.test(t)))) vessels[k] = t;
  const voices = {}; for (const [k, t] of Object.entries(v.voices && typeof v.voices === 'object' ? v.voices : {})) if (keys.has(k) && typeof t === 'string') voices[k] = cleanApiName(t).slice(0, API_NAME_MAX);
  // the rows the brewer set to no Existing Port (none, or ➕ Add a new ...): never filled again by Skynet
  const none = [...new Set((Array.isArray(v.none) ? v.none : []).filter(id => typeof id === 'string' && id && !picks[id]))];
  const ferms = (Array.isArray(v.ferms) ? v.ferms : []).filter(f => f && typeof f === 'object' && [f.heat, f.cool].some(k => keys.has(k)))
    .map(f => ({ name: str(f.name), units: f.units === '°C' ? '°C' : '°F', probe: keys.has(f.probe) ? f.probe : '', heat: keys.has(f.heat) ? f.heat : '', cool: keys.has(f.cool) ? f.cool : '',
      settings: Object.fromEntries(FERM_SETTINGS.map(([, k]) => [k, Number(f.settings?.[k])]).filter(([, x]) => Number.isFinite(x))) }));
  return { file: str(v.file), ...(str(v.path) ? { path: str(v.path) } : {}), items, picks, roles, kinds, labels, vessels, voices, none, ...(ferms.length ? { ferms } : {}) };
}
// The band and delays of the imported Fermentor Control for the Interview's Devices ids (its cooler, heater, probe): the one whose cooler or
// heater was picked for them (else its probe); null when none. Only the settings the Importer had.
// They are in the imported probe's units: own = the units the Interview's probe keeps (°F or °C) turns them, a Setpoint with the full
// formula and an Offset by 9/5 only (Rule 2.59)
const FERM_TEMP_KEYS = { target: 'abs', heatOffset: 'diff', coolOffset: 'diff' };
export function importedFermSettings(ip, ids, own = '') {
  const keys = ids.map(id => ip?.picks?.[id]).filter(Boolean); if (!keys.length || !ip?.ferms?.length) return null;
  const f = ip.ferms.find(x => keys.includes(x.cool) || keys.includes(x.heat)) ?? ip.ferms.find(x => x.probe && keys.includes(x.probe));
  if (!f || !Object.keys(f.settings).length) return null;
  const out = { ...f.settings }, from = f.units === '°C' ? '°C' : '°F', to = own === '°C' || own === '°F' ? own : from;
  if (from !== to) for (const [k, kind] of Object.entries(FERM_TEMP_KEYS)) if (Number.isFinite(out[k])) {
    const x = out[k], v = to === '°C' ? (kind === 'abs' ? (x - 32) * 5 / 9 : x * 5 / 9) : (kind === 'abs' ? x * 9 / 5 + 32 : x * 9 / 5);
    out[k] = Math.round(v * 100) / 100;
  }
  return out;
}
// the item picked for a Device of the list, or null
// The Imported Port drop down of ⚙ Set (Rule 2.85 exception): each item as the Interface and Port it sets (a 1-Wire probe: its Index and
// circuit), and the one a Device is on now
export const importPortOptions = items => (items || []).filter(it => it?.key && it.iface).map(it => ({ key: it.key, device: it.iface,
  ...(it.probeIndex ? { probeIndex: it.probeIndex, owCircuit: it.owCircuit || 1 } : { channel: it.port }) }));
export const itemOfPort = (opts, e) => !e?.device ? null : (opts || []).find(o => o.device === e.device
  && (o.probeIndex ? String(o.probeIndex) === String(e.probeIndex ?? '') && (+o.owCircuit || 1) === (+e.owCircuit || 1) : o.channel !== undefined && String(o.channel) === String(e.channel ?? ''))) ?? null;
export const pickedItem = (ip, id) => { const k = ip?.picks?.[id]; return k ? ip.items.find(it => it.key === k) ?? null : null; };
// The Device a ⚙ Set opens with when an item was picked for it: on its Interface and Port (or 1-Wire Index), and its Label from the item's
// Display Name, else its name. e: the Device as the Add Device dialog starts it, changed in place.
// voiceFromLabel lives in public/apiname.js (the Importer page uses it too, and loads only that file)
export { voiceFromLabel };
// a blank Voice Command kept beside a blank Label (saved before the Label was filled) follows the Label again
// (typed in the Names pop-up, else the one the Importer's Voice Commands page left it with, else from the Label)
export const startVoice = (it, labels = {}, voices = {}) => typeof voices[it.key] === 'string' && (voices[it.key].trim() || ownLabel(it, labels)) ? voices[it.key]
  : typeof it.voice === 'string' ? it.voice : voiceFromLabel(startLabel(it, labels));
// What is wrong with the Voice Commands of the Names pop-up: { item key: message } (blank is fine; a reserved word, a bad character or two
// rows with the same one are not)
export function voiceProblems(voices) {
  const out = {}, seen = new Map();
  for (const [k, v] of Object.entries(voices || {})) {
    const bad = apiNameProblem(v); if (bad) { out[k] = bad.replace(/^API_Name/, 'Voice Command'); continue; }
    const key = apiNameKey(v); if (!key) continue;
    if (seen.has(key)) { out[k] = out[seen.get(key)] = `Voice Command "${cleanApiName(v)}" is on two rows: each must be Unique`; } else seen.set(key, k);
  }
  return out;
}
// Duplicates cleared (OakBarn Brewery, 2026-12-12: "We need to protect a user when that happens with a Red Pop Up and remove the offending
// data in the field"): in the order of keys, the first keeps its Voice Command; a later one the same, a reserved one or a bad one is made
// blank. Returns { voices, cleared: [{ key, voice, why }] }
export function clearVoiceClashes(keys, voices) {
  const out = { ...(voices || {}) }, seen = new Map(), cleared = [];
  for (const k of keys || []) {
    const v = cleanApiName(out[k]); if (!v) continue;
    const bad = apiNameProblem(v), key = apiNameKey(v);
    if (bad || seen.has(key)) { cleared.push({ key: k, voice: v, why: bad ? bad.replace(/^API_Name: /, '') : seen.get(key) }); out[k] = ''; continue; }
    seen.set(key, k);
  }
  return { voices: out, cleared };
}
// Every Device and Widget gets its Voice Command (API_Name, Rule 6.18) from its Label, the same way as the Setup Interview's Names pop-up
// (voiceFromLabel: a °F said as Temperature); a second item with the same one is made blank (OakBarn Brewery, 2026-12-18: "Skynet ensures
// that each Voice Command is unique and will make one of a duplicate blank"). The first one, in the file's order, keeps it.
// Returns the ones made blank: [{ label, voice, keptBy }]
export function applyVoices(elements) {
  const els = (elements ?? []).filter(e => e?.name), byName = new Map(els.map(e => [e.name, e]));
  const voices = Object.fromEntries(els.map(e => [e.name, e.apiName || voiceFromLabel(e.label || '')]));
  const { voices: v, cleared } = clearVoiceClashes(els.map(e => e.name), voices);
  for (const e of els) { if (v[e.name]) e.apiName = v[e.name]; else delete e.apiName; }
  return cleared.map(c => ({ label: byName.get(c.key)?.label || c.key, voice: c.voice, keptBy: byName.get(c.why)?.label || c.why }));
}
// The Importer's Voice Commands page (OakBarn Brewery, 2026-12-18): what the brewer set there is used as it is, by the item's BruControl
// ID (voices: { id: words, '' = none }); the page lets him leave only when no two are the same. An item not on the page (a Placeholder ...)
// gets one from its Label only when it is free; else it has none, quietly ("The red pop up should never happen"). Use it in place of
// applyVoices when the page was answered.
export function applyPageVoices(elements, voices) {
  if (!voices || typeof voices !== 'object') return;
  const els = (elements ?? []).filter(e => e?.name), onPage = new Set(), taken = new Set();
  for (const e of els) {
    const id = e.bru?.id; if (!id || !Object.hasOwn(voices, id)) continue;
    onPage.add(e);
    const v = cleanApiName(voices[id]), k = apiNameKey(v);
    if (v && !apiNameProblem(v) && !taken.has(k)) { e.apiName = v; taken.add(k); } else delete e.apiName;
  }
  for (const e of els) {
    if (onPage.has(e)) continue;
    const v = cleanApiName(e.apiName || voiceFromLabel(e.label || '')), k = apiNameKey(v);
    if (v && !apiNameProblem(v) && !taken.has(k)) { e.apiName = v; taken.add(k); } else delete e.apiName;
  }
}
// No Voice Commands now (OakBarn Brewery, 2026-12-19: "Maybe a Question early about using Voice Control as it can always be set up much
// later"; "if the answer is no, Just take care of any issues internally by making duplicates unique with a Number at the end"; "a hidden
// attribute that Voice Command was an import issue not solved"): every Device and Widget still gets one, from its Label, behind the
// curtain. One that clashes (the same as one before it, a reserved Skynet Voice Command, or one that can't be made) gets the first free
// number at the end (" 2", " 3" ...) and a hidden voiceFix { was, why: duplicate | reserved | import } that the Panel lists when Voice
// Commands are turned on later. Returns how many were numbered.
export function applyHiddenVoices(elements) {
  const els = (elements ?? []).filter(e => e?.name && e.type !== 'gGlobal'), taken = new Set();      // a gGlobal has no Voice Command (Rule 1.33)
  let fixed = 0;
  for (const e of els) {
    delete e.voiceFix;
    const was = cleanApiName(voiceFromLabel(e.label || '') || voiceFromLabel(e.name));
    const prob = !was ? 'import' : /Skynet Voice Command/.test(apiNameProblem(was)) ? 'reserved' : apiNameProblem(was) ? 'import' : taken.has(apiNameKey(was)) ? 'duplicate' : '';
    if (!prob) { e.apiName = was; taken.add(apiNameKey(was)); continue; }
    const base = (was && !/characters/.test(apiNameProblem(was)) ? was : cleanApiName(voiceFromLabel(e.name)) || 'Item');
    let v = '';
    for (let k = 2; k < 1000 && !v; k++) {
      const c = `${base.slice(0, API_NAME_MAX - String(k).length - 1).trim()} ${k}`;
      if (!apiNameProblem(c) && !taken.has(apiNameKey(c))) v = c;
    }
    if (v) { e.apiName = v; taken.add(apiNameKey(v)); } else delete e.apiName;
    e.voiceFix = { was, why: prob }; fixed++;
  }
  return fixed;
}
export function startFromItem(e, it, own, voice) {      // own: the Skynet Label typed on the Names pop-up; voice: its Voice Command
  if (!e || !it) return e;
  e.device = it.iface;
  if (it.probeIndex) { e.probeIndex = it.probeIndex; e.owCircuit = it.owCircuit || 1; delete e.channel; }
  else { e.channel = it.port; delete e.probeIndex; }
  const label = (typeof own === 'string' && own.trim() ? own : (it.lbl || it.display || it.name || '')).slice(0, 40);
  if (label) e._ivBox = { ...(e._ivBox || {}), label };
  if (typeof voice === 'string' && !apiNameProblem(voice)) e.apiName = cleanApiName(voice);
  if (voice === '') { e.apiName = ''; e._voiceNone = true; }      // its Voice tick taken off in the Importer: no Voice Command, not the Label
  // the Importer's hidden mark: a Voice Command it numbered or could not sort out (Rule 6.18), for the user to fix once Use Voice Commands is Yes
  if (it.voiceFix && typeof it.voiceFix === 'object') e.voiceFix = { ...it.voiceFix };
  return e;
}

// ---- What each On / Off Port runs (OakBarn Brewery, 2026-12-12: "All The DO types could be valves, lights, Pumps are any thing On Off.
// Sometime the name might give a hint but the next dialog should be all the 'None' with Check Boxes for common things"; "Pumps, Valve,
// Light, Siren, Horn, Motor and so on"): after Vessel parts, every On / Off output left on None (or Other), with one Tick per row
// A Contactor or Safety Relay and an Igniter have their own columns too (OakBarn Brewery, 2026-12-31, his picture of this pop-up: his RIMS
// Contactor and Little Mac Ignitor had no column), started from what the Importer found
export const ONOFF_KINDS = [['pump', 'Pump'], ['valve', 'Valve'], ['light', 'Light'], ['siren', 'Siren'], ['horn', 'Horn'], ['motor', 'Motor'], ['fan', 'Fan'], ['contactor', 'Contactor or Safety Relay'], ['igniter', 'Igniter'], ['solenoid', 'Solenoid'], ['gchiller', 'Glycol Chiller'], ['other', 'Other'], ['discard', 'Discard']];
// Light may be ticked with Siren or with Horn (OakBarn Brewery, 2026-12-31: "For a light with a siren or horn, could pick Both Light and Siren or
// Light and Horn Or just Light. A Horn or Siren Ticked by itself is only that"): one Alarm Light on one Port (Rule 6.63). Every other row: one Tick
export const ONOFF_COMBOS = ['light+siren', 'light+horn'];
export const onOffKindOk = k => ONOFF_KINDS.some(([x]) => x === k) || ONOFF_COMBOS.includes(k);
// true when kind (a tick, or Light with Siren or Horn) has the Tick k
export const kindHas = (kind, k) => typeof kind === 'string' && kind.split('+').includes(k);
// the kind the ticks of one row make, from the ticked columns in ONOFF_KINDS order ('' for none)
export const kindOfTicks = ticks => { const l = ONOFF_KINDS.map(([k]) => k).filter(k => ticks.includes(k)); const v = l.join('+'); return onOffKindOk(v) ? v : l[l.length - 1] || ''; };
// the other Ticks of the row a new Tick k takes off: Light keeps a Siren or Horn, a Siren or Horn keeps the Light (never both Siren and Horn)
export const ticksOff = (k, ticked) => ticked.filter(x => x !== k && !((k === 'light' && ['siren', 'horn'].includes(x)) || (['siren', 'horn'].includes(k) && x === 'light')));
// an Alarm Light by its name (the same words as the Importer's Alarm Lights page)
const ALARM_NAME = /alarm|beacon|strobe|stack ?light|warning ?light/i;
// the Device Type ID each one gets in its Skynet Suggested Name (DO@Pump ...)
export const KIND_CODES = { pump: 'Pump', valve: 'Valve_E', light: 'Light', siren: 'Siren', horn: 'Horn', motor: 'Motor', fan: 'Fan', contactor: 'Cntctr', igniter: 'Igniter', solenoid: 'Solenoid', gchiller: 'FChill', 'light+siren': 'ALight', 'light+horn': 'ALight' };
const itemWords = it => `${it?.name ?? ''} ${it?.display ?? ''}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
// the Type ID of a kind for this item: Light alone on an item named for an alarm (or one the Importer made an Alarm Light) is an Alarm Light, Light Only
export const kindCode = (it, kind) => kind === 'light' && (it?.subtype === 'alarmLight' || ALARM_NAME.test(itemWords(it))) ? 'ALight' : KIND_CODES[kind];
// A Glycol Chiller tick (OakBarn Brewery, 2026-12-20: "Here a slot for Glycol Chiller"): the Port runs a Ferment Chiller Device (Rule 6.48),
// its Suggested Name DO@FChill; a wort chiller (plate, counterflow, immersion) is a pipe and never runs from a Port (Rule 5.41)
const KIND_WORDS = [['pump', /\bpump\b(?!\s*valve)/i], ['valve', /\b(valve|mbv|isolation|drain|fill|supply|manifold)\b/i], ['light', /\b(light|lamp|led|lite)\b/i], ['siren', /\bsiren\b/i],
  ['gchiller', /^(?![\s\S]*\b(wort|plate|counter\s*flow|immersion|pump|valve)\b)[\s\S]*\b(glycol|chiller)\b/i], ['horn', /\b(horn|buzzer|beeper)\b/i], ['motor', /\b(motor|mill|stir|stirrer|auger)\b/i], ['fan', /\b(fan|vent|exhaust)\b/i], ['solenoid', /\bsolenoid\b/i]];
export const onOffItems = (items, roles = {}) => (items || []).filter(it => roles[it.key] !== DISCARD && ['digitalOut', 'pwmOut'].includes(it.type) && !it.method && !it.gas && it.subtype !== 'element' && (['none', 'other', undefined].includes(roles[it.key]) || isContactor(it)));      // a Contactor that follows its heater too: it is its own Device
// Skynet's guesses (shaded): what the Importer already knows (a pump, a valve made from an Open and Close pair), else one word in its name
export function kindGuesses(items, roles = {}, kinds = {}) {
  const out = {};
  for (const it of onOffItems(items, roles)) {
    if (kinds[it.key]) continue;
    if (isRetired(it)) { out[it.key] = DISCARD; continue; }      // a Retired item starts on Discard
    if (it.subtype === 'pump' || it.subtype === 'valve') { out[it.key] = it.subtype; continue; }
    if (it.subtype === 'fermChiller') { out[it.key] = 'gchiller'; continue; }      // the Importer's Glycol Chillers page made it a Ferment Chiller
    // the Importer's Alarm Lights page: Light, with the Siren or Horn it said comes on with it, so it is not asked twice
    if (it.subtype === 'alarmLight') { out[it.key] = /Siren$/.test(it.sound || '') ? 'light+siren' : /Horn$/.test(it.sound || '') ? 'light+horn' : 'light'; continue; }
    if (it.subtype === 'contactor' || isContactor(it)) { out[it.key] = 'contactor'; continue; }      // its Contactors page, or its name
    if (it.subtype === 'fan') { out[it.key] = 'fan'; continue; }
    if (it.igniter || isIgniter(it)) { out[it.key] = 'igniter'; continue; }      // its Igniters page, or its name
    const t = `${it.name} ${it.display}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const hit = KIND_WORDS.filter(([, re]) => re.test(t)); if (hit.length === 1) out[it.key] = hit[0][0];
    else if (!hit.length && ALARM_NAME.test(t)) out[it.key] = 'light';      // a Manual Alarm: an Alarm Light, Light Only, to start
  }
  return out;
}
// The Device an On / Off Tick makes, on the copy of the file's Device the build puts on a Tab (buildLeftovers). el: changed in place.
// Light with Siren or Horn: one Alarm Light on its one Port, starting on the Integral one (an External one the Importer set is kept); he can
// change it in its dialog (Rule 6.63). Light alone: an Alarm Light, Light Only, when its name says alarm (or the Importer made it one), else a
// plain light. Siren or Horn alone is only that. Contactor or Safety Relay, Fan: that Device; Igniter: the Electronic igniter (Rule 6.49).
// A Fan, Contactor or Alarm Light the Importer made, ticked as something else, is a plain output again. Pump, Valve and Glycol Chiller stay
// as the Importer made them (the Interview's rows and the Glycol Chillers page set those).
export function onOffLook(el, kind) {
  if (!el || !onOffKindOk(kind) || !['digitalOut', 'pwmOut'].includes(el.type)) return el;
  const own = sub => { const keep = { type: el.type, tap: el.tap === 'none' ? 'none' : undefined, safetyKind: el.safetyKind };
    if (el.subtype !== sub) { for (const k of ['imageOff', 'imageOn', 'imageOverlay', 'valveType', 'igniter', 'igniterLook', 'igniterGlow']) delete el[k];
      Object.assign(el, { ...OWN_LOOKS[sub], type: keep.type }); if (keep.tap) el.tap = keep.tap; }
    else { el.typeCode = OWN_CODES[sub]; if (sub === 'contactor' && keep.safetyKind) el.safetyKind = keep.safetyKind; } };
  const plain = code => { if (['fan', 'contactor', 'alarmLight'].includes(el.subtype)) { const pics = Object.values(OWN_LOOKS).flatMap(l => [l.imageOff, l.imageOn]);
      for (const k of ['subtype', 'safetyKind', 'alarmSound', 'typeCode']) delete el[k]; for (const k of ['imageOff', 'imageOn']) if (pics.includes(el[k])) delete el[k]; }
    if (kind !== 'igniter') for (const k of ['igniter', 'igniterLook', 'igniterGlow']) delete el[k];
    if (code) el.typeCode = code; };
  const words = `${el.label ?? ''} ${el.bru?.name ?? ''} ${el.bru?.display ?? ''} ${el.name ?? ''}`.replace(/[_~.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  if (kind === 'light+siren' || kind === 'light+horn') { const was = el.subtype === 'alarmLight' ? el.alarmSound : '', want = kind === 'light+siren' ? 'Siren' : 'Horn';
    own('alarmLight'); el.alarmSound = /^(int|ext)/.test(was || '') && was.endsWith(want) ? was : 'int' + want; }
  else if (kind === 'light' && (el.subtype === 'alarmLight' || ALARM_NAME.test(words))) { own('alarmLight'); el.alarmSound = 'none'; }
  else if (kind === 'contactor') { own('contactor'); el.safetyKind ??= 'contactor'; }
  else if (kind === 'fan') own('fan');
  else if (kind === 'igniter') { plain('Igniter'); if (!el.igniter) Object.assign(el, { igniter: 'flat', igniterLook: 'integrated', igniterGlow: 'orange' }); }
  else if (['light', 'siren', 'horn', 'motor', 'solenoid'].includes(kind)) plain(KIND_CODES[kind]);
  else if (kind === 'other') plain('');
  return el;
}
// ---- Names (OakBarn Brewery, 2026-12-12: "a third Dialog with Label with the imported Name and Display name with explanation of Skynet
// Suggested Names"; "the SkyNet Label with the import Display name if not blank"): each item's Skynet Label starts on its Display Name
// A Label is never blank (Rule 18.15; OakBarn Brewery, 2026-12-17: "many of the labels did not import"): no Display Name (or one the same as
// the name), or a blank Label kept from an earlier Save, starts on the imported Name
const ownLabel = (it, labels) => typeof labels?.[it.key] === 'string' && tidyLabel(labels[it.key]) ? labels[it.key] : null;
// The Label set in the Importer (its Skynet Label, kept as .lbl) comes first (OakBarn Brewery, 2026-12-21: "Skynet Labels did not come over
// as I set in Importer but as they were before I changed any"); a file with none starts on the Display Name, else the Name
export const startLabel = (it, labels = {}) => ownLabel(it, labels) ?? tidyLabel(it.lbl || it.display || it.name || '').slice(0, 40);
// its Skynet Suggested Name (Rule 3.1), without the Tab ID (added when it is placed on a Tab): Interface ID_Port_Type_Label
export function importSuggested(it, ifaceId, label, kind) {
  const port = it.probeIndex ? oneWirePort(it.probeIndex, it.owCircuit || 1) : str(it.port);
  const code = it.type === 'temperature' ? (it.sensor === 'ntc' ? '10KNTC' : it.sensor === 'pt1000' ? 'PT1000' : it.sensor === 'pt100' ? 'RTD' : '') : kindCode(it, kind) || (it.gas && it.subtype === 'valve' ? 'Valve_Sgas' : it.subtype === 'valve' ? 'Valve_E' : it.subtype === 'pump' ? 'Pump' : '');
  return suggestName({ iface: ifaceId, port, code, type: it.type, label: str(label), tab: '' });
}

// The Existing Port choices of one Device row on Match each Device to a Port (OakBarn Brewery, 2026-12-13: "Need to be able to choose
// from available Probes, as these were on the previous page, and if not, add Probe option"). x: the row ({ id, k, kind, owner: the
// vessel's name }); taken: a Map item key -> row id that picked it; here: the Interview's Interface names; kinds: the On / Off tick of each
// item. Free = fits, not taken by another row, on an Interface in use. Returns { best: the free ones of the row's own sort (every probe for
// a probe; a heater for a Heating Element; a gas valve, igniter, pump or valve for those), the ones sharing a word with the vessel's name
// first; free: the other free ones that fit; busy: the taken ones that fit; rest: the items that do not fit }.
export function matchChoices(x, items, taken = new Map(), here = new Set(), kinds = {}) {
  // a Temperature Probe only ever reads a temperature item (a probe on an On / Off output can't read anything): no Other items for it
  const all = items || [], fit = all.filter(it => itemFits(x?.kind, it)), rest = x?.kind === 'probe' ? [] : all.filter(it => !itemFits(x?.kind, it));
  const isFree = it => here.has(it.iface) && (!taken.has(it.key) || taken.get(it.key) === x?.id);
  // its On / Off tick, else what the Importer found, else one word of its name (Red Pump; never a Pump Valve)
  const kd = it => (kinds || {})[it.key] || it.subtype || kindGuesses([it])[it.key];
  const sort = x?.k === 'igniter' ? (it => isIgniter(it) || kd(it) === 'igniter') : x?.k === 'contactor' ? (it => isContactor(it) || kd(it) === 'contactor') : x?.k === 'burner' ? (it => isGas(it) && !isIgniter(it))
    : x?.kind === 'element' ? (it => isHeater(it) && !isContactor(it) && !isIgniter(it) && (!isGas(it) || !!it.method)) : x?.kind === 'pump' ? (it => kd(it) === 'pump')
    // a valve row's own sort is never a Gas Burner or heater (OakBarn rehearsal, 2027-01-01: the Brew Kettle's Gas Burner was the best
    // pick for its Outlet Motorized Ball Valve)
    : x?.kind === 'valve' ? (it => (kd(it) === 'valve' || it.subtype === 'valve') && !isHeater(it) && !isGas(it) && !isIgniter(it) && !isContactor(it)) : () => true;
  // a fermentor's row (OakBarn Brewery, 2026-12-20, his Fermentor 2 Glycol Valve): a cooling row's own sort is a Cool output (or a valve),
  // a heat row's a Heat output (a Glycol Chiller is its own Device, Rule 6.48, never a fermentor's valve); an item named for another
  // fermentor (Ferm1Cool on Fermentor 2) is never of its own sort
  const fn = /^f\d+$/.test(x?.t ?? '') ? +x.t.slice(1) : 0, out = it => it.type !== 'temperature';
  const fsort = !fn ? sort : FERM_COOL_KS.includes(x?.k) ? (it => out(it) && !isHeatWord(it) && kd(it) !== 'gchiller' && it.subtype !== 'fermChiller' && (isCoolWord(it) || sort(it)))
    : FERM_HEAT_KS.includes(x?.k) ? (it => out(it) && !isCoolWord(it) && (isHeatWord(it) || isHeater(it))) : sort;
  const own = it => fsort(it) && (!fn || [0, fn].includes(fermNumOf(it)));
  const sc = matchScore(x), ranked = fit.filter(isFree).map((it, i) => ({ it, i, s: sc(it) })).sort((p, q) => q.s[0] - p.s[0] || q.s[1] - p.s[1] || p.i - q.i).map(o => o.it);
  return { best: ranked.filter(own), free: ranked.filter(it => !own(it)), busy: fit.filter(it => !isFree(it)), rest, score: sc };
}
// how well an item's words fit a row: [the vessel's (or pump's) Label words and the row's own words (Sparge Return ...) it has, minus the
// words of its Display Name (else its name) that are in neither]. Brew Kettle °F fits Brew Kettle's probe better than Brew Kettle Out °F
const MATCH_PLAIN = new Set(['temperature', 'temp', 'probe', 'sensor', '°f', '°c', 'f', 'c', 'k', 'gas', 'burner', 'valve', 'igniter', 'ignitor', 'pump', 'motorized', 'ball', 'additional', 'fermentation', 'chamber', 'cooling']);
// A number standing on its own in the Label counts as a word too (OakBarn Brewery, 2026-12-16: "Pump 1 = ? How about Pump 1! How was that
// not matched"): Pump 1 fits PUMP 1 better than PUMP 2 (a number inside a name, B1 or the Port in MB_36_..., is not one)
const numWords = s => (s.replace(/[_~.-]+/g, ' ').match(/(?<![\w])\d+(?![\w])/g) || []).map(n => `#${+n}`);
// A fermentor's number counts the same way (Ferm2Cool, FV 2: #2 for Fermentor 2, whatever its Label is)
const matchScore = x => { const want = new Set([...tokens(str(x?.owner)), ...numWords(str(x?.owner)), ...tokens(str(x?.words)).filter(w => !MATCH_PLAIN.has(w)), ...(/^f\d+$/.test(x?.t ?? '') ? [`#${+x.t.slice(1)}`] : [])]);
  return it => { const fnum = fermNumOf(it), all = new Set([...tokens(str(it.name)), ...tokens(str(it.display)), ...numWords(str(it.name)), ...numWords(str(it.display)), ...(fnum ? [`#${fnum}`] : [])]), shown = tokens(str(it.display) || str(it.name)).filter(w => !MATCH_PLAIN.has(w));
    // an Isolation valve is its vessel's outlet valve (OakBarn rehearsal, 2027-01-01: BigMac_Isolation and BigMacTangental tied for Big
    // Mac's Outlet Motorized Ball Valve, so neither was picked)
    if (all.has('isolation')) all.add('outlet'); if (all.has('tangental')) all.add('tangential');      // Tangental: a common spelling
    return [[...want].filter(w => all.has(w)).length, -shown.filter(w => !want.has(w)).length]; }; };
// Fill each row still empty from the names (OakBarn Brewery, 2026-12-13: "Fill all as I can't go forward with these things missing"): the
// free item of the row's own sort whose words fit it best (Mash Tun's probe: Mash Tun Out °F; White Pump: White Pump), only when one fits
// better than every other; the brewer checks each with ⚙ Set. labelOf(t): the vessel's or pump's Label. Returns the picks with the new ones.
export function namePicks(list, ip, here, labelOf = () => '') {
  const picks = { ...(ip?.picks || {}) };
  for (const x of list || []) {
    if (picks[x.id] || (ip?.none || []).includes(x.id)) continue;
    const taken = new Map(Object.entries(picks).map(([id, k]) => [k, id]));
    const { best, score } = matchChoices({ ...x, owner: labelOf(x.t) || '' }, keptItems(ip), taken, here, ip?.kinds);
    if (!best.length) continue;
    const [p, q] = best.map(score);
    if (p[0] > 0 && (!q || p[0] > q[0] || (p[0] === q[0] && p[1] > q[1]))) picks[x.id] = best[0].key;
  }
  return picks;
}

// ---- The Manifold Grid from the import (Rule 5.48; OakBarn Brewery, 2026-12-13: "Since a BruControl config has position of elements could
// the import put the elements on the manifold grid"; "Add to part of import"; "The ddlb could also be filled as it is known"). Each
// motorized valve and pump of the file (BruControl had no pipes, so no lines) becomes an EV or P circle where it sat on its Tab: the Tab
// with the most of them, spread over the whole grid width, and its rows (centres within 20 px) spread evenly over rows 2 to 9 (rows 0
// and 1 stay free for the vessel circles); two that land
// on one point: the second takes the nearest free point. Those on another Tab, or with no place, go on the free points of the bottom rows.
// The vessels go on row 0 over the probe ticked for each on Vessel parts (no tick: no vessel circle; the brewer puts it).
// Each circle keeps its Label and starts on its Interface and Port (and a Dual Throw valve's second Port) in the Ports pop-up after 🔨 Build.
// Returns { file (a Manifold Grid file), placed, left (the Labels with no free point) }.
export const gridKindOf = (it, kinds = {}) => {
  const k = kinds[it?.key] || (it?.subtype === 'valve' ? 'valve' : it?.subtype === 'pump' ? 'pump' : '');
  return ['digitalOut', 'pwmOut'].includes(it?.type) && (k === 'valve' || k === 'pump') ? k : '';
};
// a gas valve (its vessel's Gas Burner Valve) or an item named for a fermentor (its Glycol Valve, on the Fermentor Tab) is never a Manifold circle
// (OakBarn Brewery, 2026-12-20: "These should have been on the fermentor tab but also were Ferment Cool 1 and Ferment Cool 2")
export const gridItems = ip => keptItems(ip).filter(it => gridKindOf(it, ip?.kinds || {}) && !it.gas && !fermNumOf(it));
export function gridFromImport(ip, { top = 2 } = {}) {
  const list = gridItems(ip), labels = ip?.labels || {}, kinds = ip?.kinds || {};
  const count = {}; for (const it of list) if (it.at) count[it.at.ws] = (count[it.at.ws] || 0) + 1;
  const ws = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
  const mid = it => [it.at.x + it.at.w / 2, it.at.y + it.at.h / 2];
  const on = list.filter(it => it.at && it.at.ws === ws), rest = list.filter(it => !on.includes(it));
  const xs = on.map(it => mid(it)[0]), ys = on.map(it => mid(it)[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const cols = MG.cols - 1, rows = MG.rows - 1 - top;
  // the rows go by the old picture's rows, not its height: centres within 20 px are one row, and the rows are spread evenly, so a
  // valve far above the others does not squeeze all the rest onto two grid rows
  const ladder = [...new Set(ys)].sort((a, b) => a - b), starts = ladder.filter((y, i) => !i || y - ladder[i - 1] > 20), bands = starts.length;
  const bandOf = y => starts.filter(s => s <= y).length - 1;
  const taken = new Set(), key = (c, r) => `${c},${r}`;
  const nearest = (c, r) => {
    let best = null;
    for (let cc = 0; cc < MG.cols; cc++) for (let rr = top; rr < MG.rows; rr++) {
      if (taken.has(key(cc, rr))) continue;
      const d = Math.hypot(cc - c, (rr - r) * 1.01) + cc * 1e-6;      // the same distance: the one on the same row, then the one to the left
      if (!best || d < best.d) best = { c: cc, r: rr, d };
    }
    return best;
  };
  const circles = [], left = [], used = {};
  const add = (it, c, r) => {
    const code = gridKindOf(it, kinds) === 'pump' ? 'P' : 'EV';
    used[code] = (used[code] || 0) + 1;
    const label = (typeof labels[it.key] === 'string' && labels[it.key]) || it.lbl || tidyLabel(it.display || '') || tidyLabel(it.name);
    circles.push({ name: `${code}${used[code]}`, code, col: c, row: r, ...(label ? { label: label.slice(0, 40) } : {}),
      ...(it.port ? { port: { iface: it.iface, port: it.port, ...(it.close ? { close: it.close } : {}) } } : {}) });
    taken.add(key(c, r));
  };
  // top to bottom, left to right, so the ones in the old picture's rows keep their order
  for (const it of [...on].sort((a, b) => mid(a)[1] - mid(b)[1] || mid(a)[0] - mid(b)[0])) {
    const [x, y] = mid(it), c = x1 > x0 ? Math.round((x - x0) / (x1 - x0) * cols) : Math.round(cols / 2), k = bandOf(y), r = top + (bands > 1 ? Math.round(k / (bands - 1) * rows) : Math.round(rows / 2));
    const p = nearest(c, r); if (p) add(it, p.c, p.r); else left.push(it);
  }
  for (const it of rest) { const p = nearest(0, MG.rows - 1); if (p) add(it, p.c, p.r); else left.push(it); }
  // the vessels on row 0, each over where its Temperature Probe sat (the probes ticked on Vessel parts): HLT, MT or BK, one per vessel
  const roles = ip?.roles || {}, seen = new Set(), vc = { hlt: 'HLT', mlt: 'MT', bk: 'BK', bkhlt: 'BK' };
  const probes = (ip?.items || []).filter(it => it.type === 'temperature' && vc[roles[it.key]] && it.at && it.at.ws === ws).sort((a, b) => mid(a)[0] - mid(b)[0]);
  for (const it of probes) {
    const one = `${roles[it.key]}|${ip?.vessels?.[it.key] || ''}`; if (seen.has(one)) continue; seen.add(one);
    const code = vc[roles[it.key]], x = mid(it)[0], c0 = x1 > x0 ? Math.max(0, Math.min(cols, Math.round((x - x0) / (x1 - x0) * cols))) : 0;
    let c = c0; for (let d = 0; d < MG.cols && taken.has(key(c, 0)); d++) c = [c0 + d, c0 - d].find(q => q >= 0 && q < MG.cols && !taken.has(key(q, 0))) ?? c;
    if (taken.has(key(c, 0))) continue;
    used[code] = (used[code] || 0) + 1; taken.add(key(c, 0));
    const label = (typeof labels[it.key] === 'string' && labels[it.key]) || it.lbl || '';
    circles.push({ name: `${code}${used[code]}`, code, col: c, row: 0, ...(label ? { label: label.replace(/\s*°[FC]\s*$/i, '').slice(0, 40) } : {}) });
  }
  const file = { [MG_FILE_KEY]: 1, cols: MG.cols, rows: MG.rows, circles, lines: [] };
  return { file, placed: circles.length, left: left.map(it => it.lbl || it.name), tab: ws || '' };
}
// the grid read from it, checked by the grid's own rules (mgFromFile)
export const gridModelFromImport = ip => { const g = gridFromImport(ip); return { ...g, ...mgFromFile(g.file) }; };

// ---- The vessels the Importer's file shows (OakBarn Brewery, 2026-12-14: "In the json, figure out how many vessels it sees"; he
// confirmed the 7 it found in his file, "and the retired is a good way to put it"). Read only, for the import branch of the Setup
// Interview. On the Ports: each heater (an element, a gas burner, a RIMS) is one vessel, joined with the other heaters named like it
// (Big Mac Hysteresis and Old Big Mac Duty Cycle) or running on the same probe (Radiator Duty Cycle and Quadzilla PID), with the probes it
// runs on or is named like, and its Igniter and Contactor. In the Scripts: a numbered vessel menu ("1 = Radiator\n2 = Big Mac\n3 =
// Brewzilla ...") whose other entries name vessels with nothing on a Port (run by hand). A vessel whose heaters are all Retired is Retired.
// [{ n, label, role, source: 'ports' | 'scripts', heat, retired, heaters, probes, igniters, contactors }]
const RIMS = /\b(rims|herms)\b/i;
const MENU_NOT = /\b(not|none|choice|choose|cancel|exit|quit|skip|other|all|both|back|yes|no)\b/i;
const VESSEL_LABEL_DROP = /°\s*[FC]\b|\b(temp(erature)?|probe|out|return|body)\b/gi;
const titled = l => l.map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
export function vesselsFromFile(obj) {
  const { items } = portsFromFile(obj);
  const probes = items.filter(it => it.type === 'temperature');
  // a RIMS (or HERMS) heater by its name: its PWM, control or heat output (not a valve named after it, HermsWort_On)
  const isRims = it => RIMS.test(words(it)) && (it.type === 'pwmOut' || isHeater(it) || /\b(control|cntl|pwm|heat)\b/i.test(words(it))) && !['valve', 'pump'].includes(it.subtype);
  const heaters = items.filter(it => (isHeater(it) || isRims(it)) && it.type !== 'temperature' && !isContactor(it) && !isIgniter(it) && it.subtype !== 'pump');
  // join heaters: named alike, or the same probe
  const group = new Map(heaters.map(h => [h.key, h.key]));
  const top = k => { while (group.get(k) !== k) k = group.get(k); return k; };
  const join = (a, b) => { const x = top(a), y = top(b); if (x !== y) group.set(y, x); };
  // a RIMS joins only the other RIMS parts (RIMS_Radiator_Control is the RIMS, not the Radiator)
  // the same word with two different numbers is two vessels (Ferm1Heat and Ferm2Cool)
  const nums = it => { const m = new Map(); for (const [, w, d] of words(it).matchAll(/([A-Za-z]{2,})(\d+)/g)) if (!/^(wo|b|h|v|mb|vgc|duty|k)$/i.test(w)) m.set(w.toLowerCase(), d); return m; };
  const numsClash = (a, b) => { const x = nums(a), y = nums(b); return [...x].some(([w, d]) => y.has(w) && y.get(w) !== d); };
  const near = (a, b) => alike(a, b) && !numsClash(a, b);
  const like = (a, b) => isRims(a) || isRims(b) ? isRims(a) && isRims(b) : near(a, b);
  for (const a of heaters) for (const b of heaters) if (a.key < b.key && ((a.probe && a.probe === b.probe) || like(a, b))) join(a.key, b.key);
  const sets = new Map(); for (const h of heaters) { const t = top(h.key); sets.set(t, [...(sets.get(t) ?? []), h]); }
  const roleOf = list => { if (list.some(isRims)) return 'mlt'; const t = list.map(words).join(' '); if (/\b(ferm\w*|fv|conical|unitank)\b/i.test(t.replace(/(\D)(\d)/g, '$1 $2'))) return 'fv';
    const hit = ROLE_WORDS.filter(([, re]) => re.test(t)); return hit.length === 1 ? hit[0][0] : ''; };
  // each Igniter and Contactor goes with ONE vessel: the one whose heater it is named like, else the RIMS it is named for
  const lists = [...sets.values()], ownerOf = new Map();
  for (const it of items.filter(x => isContactor(x) || isIgniter(x))) {
    const byName = lists.filter(l => l.some(h => !isRims(h) && near(it, h))), byRims = lists.filter(l => l.some(isRims) && RIMS.test(words(it)));
    const pick = byName.length === 1 ? byName[0] : byName.length ? null : byRims.length === 1 ? byRims[0] : null;
    if (pick) ownerOf.set(it.key, pick);
  }
  const usedProbes = new Set(), out = [];
  for (const list of lists) {
    const role = roleOf(list);
    const rims = list.some(isRims);
    const mine = probes.filter(p => !usedProbes.has(p.key) && (list.some(h => h.probe === p.key) || (!rims && list.some(h => near(p, h))) || (role === 'mlt' && /\b(mash|mlt|mt)\b/i.test(words(p)))));
    for (const p of mine) usedProbes.add(p.key);
    const others = items.filter(it => ownerOf.get(it.key) === list);
    const own = mine.find(p => list.some(h => h.probe === p.key || near(p, h))) || mine[0];
    const fromProbe = str(own?.display || (/[_]/.test(str(own?.name)) ? '' : str(own?.name).replace(/([a-z0-9])([A-Z])/g, '$1 $2')) || '').replace(VESSEL_LABEL_DROP, '').replace(/\s+/g, ' ').trim();
    const label = (rims ? 'Mash Tun' : fromProbe || titled(nameStem(list.find(h => !isRetired(h)) || list[0]))).slice(0, 40);
    const brief = it => ({ key: it.key, name: it.name, ...(it.display ? { display: it.display } : {}), ...(isRetired(it) ? { retired: true } : {}) });
    out.push({ label, role, source: 'ports', heat: rims ? 'rims' : role === 'fv' ? 'fermentor' : list.some(isGas) ? 'gasburner' : 'element', retired: list.every(isRetired),
      heaters: list.map(h => ({ ...brief(h), ...(h.method ? { method: h.method } : {}) })), probes: mine.map(brief),
      igniters: others.filter(isIgniter).map(brief), contactors: others.filter(isContactor).map(brief) });
  }
  // the Scripts' numbered vessel menus: a menu is a vessel menu when two or more of its entries are vessels found on the Ports
  const known = new Set(out.flatMap(v => [squash(v.label), ...v.heaters.map(h => squash(nameStem(h).join('')))]).filter(Boolean));
  const extra = new Map();
  for (const sc of obj?.bru?.scripts ?? []) {
    for (const line of String(sc?.text ?? '').split('\n')) {
      const entries = [...line.matchAll(/(?:^|\\n|")\s*\d{1,2}\s*=\s*([A-Za-z][A-Za-z0-9 ]{1,24}?)\.?\s*(?=\\n|"|$)/g)].map(m => m[1].trim());
      if (entries.length < 3 || entries.filter(e => known.has(squash(e))).length < 2) continue;
      for (const e of entries) if (!MENU_NOT.test(e) && e.split(/\s+/).length <= 3 && !known.has(squash(e)) && !extra.has(squash(e))) extra.set(squash(e), { label: e.slice(0, 40), script: sc.name });
    }
  }
  for (const v of extra.values()) out.push({ label: v.label, role: '', source: 'scripts', script: v.script, heat: '', retired: false, heaters: [], probes: [], igniters: [], contactors: [] });
  return out.map((v, i) => ({ n: i + 1, ...v }));
}
// the Vessels page rows as the file's vessels list (the Setup Interview counts and names them): a Cold Side row is a fermentor; Used for
// and Heated as ticked (Gas -> gasburner, Electric -> element, Not Heated -> none); the guessed vessel of the same name gives its heaters and probes
export function pageVessels(rows, guessed = [], units = 'US') {
  const low = x => String(x ?? '').trim().toLowerCase();
  return (rows || []).filter(v => v && String(v.name ?? '').trim()).map(v => {
    // the guessed vessel of the same name, else the only one of the same role by its words (OakBarn Brewery, 2026-12-31: his "Boil Kettle" row and
    // his items named Brew Kettle, MB_23 and MB_55_10K_Brew_Kettle_B1, are one vessel, as BK is); names that say no role (Little Mac, Big Mac)
    // are never guessed: the brewer picks
    const roleOf = x => ROLE_WORDS.find(([, re]) => re.test(String(x ?? '').replace(/[_~]/g, ' ')))?.[0] || '';
    const d = v.details || {}, cold = v.side === 'cold', same = (guessed || []).find(x => low(x?.label) === low(v.name));
    const want = cold ? '' : d.use || roleOf(v.name), byRole = want ? (guessed || []).filter(x => roleOf(x?.label) === want || x?.role === want) : [];
    const g = same || (byRole.length === 1 && !(rows || []).some(r => r !== v && low(r?.name) === low(byRole[0].label)) ? byRole[0] : undefined);
    const heat = cold ? 'fermentor' : d.heat === 'gas' ? 'gasburner' : d.heat === 'element' ? 'element' : 'none';
    // under Skynet Control only when a heater (a gas valve, an element) or an Igniter of it is on a Port (OakBarn Brewery, 2026-12-17, his
    // 4.17 picture: "This should have been known that it is NOT skynet control from the importer"): nothing on a Port = run by hand
    const onPorts = !!((Array.isArray(d.heaters) && d.heaters.length) || d.heater || g?.heaters?.length || g?.igniters?.length);
    return { label: String(v.name).trim(), role: cold ? 'fv' : d.use || g?.role || '', source: 'you', heat,
      ...(heat === 'gasburner' || heat === 'element' ? { skynet: onPorts } : {}), ...(heat === 'gasburner' && d.handLit === true ? { handLit: true } : {}),
      ...(Number.isFinite(d.volume) && d.volume > 0 ? { volume: d.volume, volumeUnits: units === 'Metric' ? 'Metric' : 'US' } : {}), heaters: g?.heaters ?? [], ...(g ? { probes: g.probes ?? [] } : {}) };      // no guessed vessel: its probes are not known (2026-12-28)
  });
}

// Each imported fermentor's control, by fixed rules only (no AI; OakBarn Brewery, 2026-12-18: "is there are a Heat and Cool like Abenaki,
// pre select Dead Band for the user", "It all needs to be independent of AI"): a Fermentor Control the import made (a heating and a cooling
// Hysteresis on the same probe, Rule 6.30) is that fermentor's Dead Band, under Skynet Control. Matched by the fermentor's number in the
// names (Ferm1, FV 2), else in order. Marks the fermentor rows { deadband: true, skynet: true }; returns them.
export function fermControls(vessels, elements, numbersOf) {
  const els = Array.isArray(elements) ? elements : [], by = new Map(els.map(e => [e?.name, e]));
  const ctrls = els.filter(e => e && e.type === 'fermentor' && e.heat && e.cool && by.has(e.heat) && by.has(e.cool));
  const cold = (Array.isArray(vessels) ? vessels : []).filter(v => v && (v.role === 'fv' || v.heat === 'fermentor'));
  if (!ctrls.length || !cold.length) return cold;
  const words = e => [e, by.get(e.input), by.get(e.heat), by.get(e.cool)].filter(Boolean).map(x => `${x.name ?? ''} ${x.label ?? ''} ${x.bru?.name ?? ''} ${x.bru?.display ?? ''}`).join(' ');
  const nums = t => numbersOf(t).filter(Boolean);      // fermentorNumbers says [0] for none
  const left = [...ctrls], mark = v => { v.deadband = true; v.skynet = true; };
  for (const v of cold) { const n = nums(v.label)[0]; if (!n) continue;
    const i = left.findIndex(c => nums(words(c)).includes(n)); if (i >= 0) { mark(v); left.splice(i, 1); } }
  const open = cold.filter(v => !v.deadband);
  if (left.length && left.length <= open.length && left.every(c => !nums(words(c)).length || open.length === 1)) left.forEach((_, i) => mark(open[i]));
  return cold;
}

// ---- Every imported item gets built (OakBarn Brewery, 2026-12-23: "Floats and flow meters go where the Pumps go. Hydrometers on the
// Fermentor Tab. Anything associated with chilling or heating a Fermentor go on the Fermentor Tab. Anything left goes on a Hold Tab but
// needs a method for the User to move to other tabs"; then "I should have said Brew Pumps so Hot Side ... These are Items in a Manifold so
// they do need to go on the hot side. A glycol Pump on the Fermentor tab. Anything to do with fermentation goes on the Fermentor tab").
// 🔨 Save and Build all builds only what the Setup Interview has a page for. Every other Device of the Importer's file (a float switch, a
// flow meter, a Tilt, a glycol chiller, an ambient probe ...) is built too, on its Tab: hot (the Hot Side Tab), ferm (the Fermentor Tab)
// or hold (the Hold Tab, where the brewer moves it to the Tab it belongs on).
export const LEFTOVER_TABS = { hot: 'Brew House', ferm: 'Fermentor', hold: 'Hold' };
const elWords = e => `${e?.bru?.name ?? ''} ${e?.bru?.display ?? ''} ${e?.label ?? ''} ${e?.name ?? ''}`.replace(/[_~.@-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\d)([A-Za-z])/g, '$1 $2');
const FERM_WORDS = /\b(ferm\w*|fv|glycol|tilt\w*|hydrometer|ispindel|rapt|pill|fridge|kegerator|keezer|chamber|lager\w*|cold\s*crash|conical|carboy|unitank|brite)\b/i;
const HOT_WORDS = /\b(pump|valve|float|level|flow|sparge|lauter|wort|mash|herms|rims|hlt|kettle|boil|manifold)\b/i;
// which Tab an imported Device goes on: anything to do with fermentation on the Fermentor Tab (a Hydrometer, a glycol chiller or pump, an
// item the Importer's Review page set to Cold Side, or one on a fermentation Tab in the old program); the manifold items (pumps, valves,
// float switches, flow meters) on the Hot Side; the rest on the Hold Tab. kind: its pick on What each On / Off Port runs, if any
export function leftoverTabOf(e, kind = '') {
  if (['hot', 'ferm', 'hold'].includes(e?.skyTab)) return e.skyTab;
  // a Tab of the brewer's own, made with the Importer's + Add Tab (2026-12-31): 'own:' and its Name (buildLeftovers makes the Tab, with its ID)
  if (e?.skyTab === 'own' && str(e.skyTabName)) return 'own:' + str(e.skyTabName);      // the Skynet Tab the brewer picked in the Importer (2026-12-28: "make the Skynet Tab a DDLB")
  const w = elWords(e), ws = str(e?.workspace);
  if (e?.type === 'hydrometer' || e?.subtype === 'fermChiller' || kind === 'gchiller' || e?.brewSide === 'cold' || FERM_WORDS.test(w) || FERM_WORDS.test(ws.replace(/([a-z])([A-Z])/g, '$1 $2'))) return 'ferm';
  if (['flowMeter', 'flow'].includes(e?.type) || ['pump', 'valve'].includes(e?.subtype) || ['pump', 'valve', 'solenoid'].includes(kind) || /\b(valve|pump)\b/i.test(str(e?.typeCode))
    || (e?.type === 'digitalIn' && /\b(float|level)\b/i.test(w)) || (['valve3'].includes(e?.subtype))
    // a vessel's Volume or Level sensor (OakBarn Brewery, 2026-12-31: his Big Mac Volume Sensor was going to the Hold Tab), as the Importer shows
    // a burner's Igniter goes with its Gas Burner (2026-12-31: his Little Mac Ignitor was headed for Hold while its burner was on the Brew House)
    || e?.igniter || kind === 'igniter' || str(e?.typeCode) === 'Igniter'
    || kind === 'volume' || ((e?.type === 'analogIn' || e?.type === 'scale') && (/\b(vol(ume)?|level)\b/i.test(w) || ['Vol', 'Level'].includes(e?.typeCode)))) return 'hot';
  if (e?.brewSide === 'hot' && HOT_WORDS.test(w)) return 'hot';
  // a Temperature Probe with no vessel (the ambient or the control box) goes on the Brew House too, in a Gauge Area place (buildLeftovers
  // gaugeLater), not on the Hold Tab (OakBarn Brewery, 2026-12-28: "BR1w1_2_Ambient~Temp_HO why on Hold?"; "Also the CTRL Box Temp")
  if (e?.type === 'temperature') return 'hot';
  return 'hold';
}
// The Devices of the Importer's file that the build has not made: { el (a copy of the file's Device), key, tab (hot / ferm / hold), it (its
// item, or null for a Hydrometer) }, in the file's order. ip: the import kept on the answers (importPortsClean); taken(el): true when
// a Device built already sits on its Interface and Port. Left out: an item picked for a Device of the Interview (the brewer saved, or left
// out, that Device there), a Discarded one, and a part built into a vessel by the old program. ifaces: the file's Interfaces these are on.
export function leftoverDevices(obj, ip, taken = () => false) {
  const s = schemaOf(obj); if (!s || !Array.isArray(s.elements) || !ip) return { devices: [], ifaces: [] };
  const files = new Set((Array.isArray(s.devices) ? s.devices : []).filter(d => str(d?.name)).map(d => d.name));
  const items = new Map((ip.items || []).map(it => [it.key, it])), used = new Set(Object.values(ip.picks || {}));
  const gone = k => ip.roles?.[k] === DISCARD || ip.kinds?.[k] === DISCARD;
  const out = [], seen = new Set();
  for (const e of s.elements) {
    if (!e || !files.has(e.device) || e.instanceOf || e.integratedIn) continue;
    let key = '';
    if (e.type === 'hydrometer') key = `${e.device}|h${str(e.channel) || str(e.color) || str(e.name)}`;
    else { const k = wiringKind(e); if (!k) continue; const one = k === 'onewire';
      if (one ? !(+e.probeIndex >= 1) : str(e.channel) === '') continue;
      let pi = +e.probeIndex; if (one) while (seen.has(`${e.device}|1w${owCircuitOf(e)}_${pi}`) && !items.has(`${e.device}|1w${owCircuitOf(e)}_${pi}`)) pi++;
      key = `${e.device}|${one ? `1w${owCircuitOf(e)}_${pi}` : str(e.channel)}`; }
    if (seen.has(key)) continue; seen.add(key);      // One Port, One Device (Rule 6.1): the first one on a Port, as on the Interview's list
    if (used.has(key) || gone(key) || taken(e)) continue;
    const el = JSON.parse(JSON.stringify(e));
    out.push({ el, key, it: items.get(key) ?? null, tab: leftoverTabOf(e, ip.kinds?.[key] || '') });
  }
  const ifaces = [...new Set(out.map(x => x.el.device))].map(n => s.devices.find(d => d.name === n)).filter(Boolean).map(d => JSON.parse(JSON.stringify(d)));
  return { devices: out, ifaces };
}

// ---- Import hints (OakBarn Brewery, 2026-12-24: "Try to match a Users Brewery so give him the option to add the coil when there is a Hint
// like the HERMs Temp"): an imported item whose name hints at a part the Interview asks about. Fixed word rules, no AI. A hint only offers:
// the Interview shows a line naming the item beside the question, None stays a pick, and nothing is added until the brewer picks it.
// herms: a HERMS coil (13. HERMS Coil, the HLT); sparge: a Sparge Return (11., the Mash Tun); float: a float or level switch (8. Float/Level,
// the vessel its name says, else every vessel); whirlpool: a Tangential Inlet (5., the Boil Kettle); rims and chiller: a RIMS tube or a wort
// chiller in the manifold (a circle on the Manifold Grid). Only Hot Side items: nothing to do with fermentation (a glycol chiller is not a
// wort chiller), nothing Discarded.
export const HINT_WORDS = {
  herms: /\bherms\b/i, sparge: /\bsparge\b/i, whirlpool: /\bwhirl\s*pool\b|\bwhirlpool\b|\bwhirl\b/i, rims: /\brims\b/i,
  chiller: /\b(chill\w*|counter\s*flow|plate\s*chiller|immersion\s*chiller|wort\s*chill\w*|cfc)\b/i };
export const hintLabel = it => { const n = str(it?.name), d = str(it?.display) || str(it?.lbl); return n ? (d && d !== n ? `${n} (${d})` : n) : d; };      // its name, as on Match each Device to a Port: Sparge FM (SPARGE FLOW)
const hintWords = it => `${it?.name ?? ''} ${it?.display ?? ''} ${it?.lbl ?? ''}`.replace(/[_~.@-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\d)([A-Za-z])/g, '$1 $2');
export const isFloatItem = it => it?.type === 'digitalIn' && /\b(float|level)\b/i.test(hintWords(it));
export function importHints(ip) {
  const out = { herms: [], sparge: [], float: [], whirlpool: [], rims: [], chiller: [] };
  for (const it of keptItems(ip)) {
    const w = hintWords(it);
    if (it.type === 'hydrometer' || it.subtype === 'fermChiller' || it.brewSide === 'cold' || ip?.kinds?.[it.key] === 'gchiller' || FERM_WORDS.test(w)) continue;
    const lab = hintLabel(it); if (!lab) continue;
    for (const k of ['herms', 'sparge', 'whirlpool', 'rims']) if (HINT_WORDS[k].test(w) && !(k === 'sparge' && isFloatItem(it))) out[k].push(lab);      // a float named Sparge is a float
    if (isFloatItem(it) && !it.movable) out.float.push(lab);      // a Movable float is on no vessel: no hint (Rule 6.59)
    if (HINT_WORDS.chiller.test(w) && it.type !== 'temperature') out.chiller.push(lab);
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])];
  return out;
}
// the hint's items in words: "SPARGE FLOW", "SPARGE FLOW and Sparge Pump", "A, B and C"
export const hintNames = l => l.length < 2 ? (l[0] || '') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;

// The Interfaces' connection information as a plain text file (OakBarn Brewery, 2026-12-29: "I want a text file of the connection
// information so a BruControl Brewer can print or download it during the interview"): Windows line ends, so Notepad shows it as is
export function connInfoText(file, ifaces, items = [], when = '') {
  const L = [], board = d => BOARDS.find(([b]) => b === d.board)?.[1] || d.board || '(not known: pick the board)';
  const link = d => connChoices(d.board).find(([c]) => c === d.connection)?.[1] || (d.connection === 'serial' ? 'USB (Serial)' : d.connection || '');
  L.push('Skynet Panel: Interface Connection Information', '');
  L.push(`From the BruControl file: ${file || '(not named)'}`); if (when) L.push(`Made: ${when}`);
  L.push(`Interfaces: ${ifaces.length}`, '');
  // the words at the top (OakBarn Brewery, 2026-12-29, his own text, spelling corrected: "Replace the text at the top with this")
  L.push('Keep this while you set up Skynet. Each Interface is a board BruControl talked to, with its connection information.',
    'This is also handy information if you restore the BruControl Firmware to your Interfaces.',
    'Skynet Panel uses the same connections to talk to the same boards the same way.', '');
  L.push('FIRMWARE', '',
    'Firmware (Skynet or BruControl) must be loaded via USB. To restore the BruControl Firmware, follow the instructions',
    'from BruControl. Skynet was only designed for BruControl Firmware 46 and below. Loading Skynet also requires that the',
    'firmware be uploaded via a USB cable first. Skynet only uploads its firmware when you decide to load it, and it is',
    'very easy to do:', '',
    '1. Connect your Interfaces via a USB cable to the same computer (a hub may or may not work).',
    '   You can do them one at a time if necessary.',
    '2. Tell Skynet Panel to update the firmware on the Interfaces: Menu > Interfaces > Switch every board...',
    '3. Confirm the overwrite. Any firmware (including BruControl\'s) will be replaced. BruControl will no longer connect.',
    '4. That\'s it. No external terminal program needed.', '',
    'If you have screw shields and can replace the Interfaces with new ones, you can keep BruControl on the old Interfaces',
    'and put Skynet on the new ones. No rewiring or restoring BruControl, as you can simply swap the Interfaces.', '',
    'Any change of wiring made after the transfer affects both BruControl and Skynet: neither one magically sets the other',
    'correct.', '',
    'When Skynet loads its firmware, it tries to keep a copy of the firmware already on each board, and it can attempt to',
    'restore it (Menu > Interfaces > Put the old firmware back...), but this is not guaranteed.', '', 'YOUR INTERFACES', '');
  ifaces.forEach((d, i) => {
    const n = items.filter(it => it.iface === d.name).length, serial = (d.connection || 'serial') === 'serial';
    L.push(`Interface ${i + 1}: ${d.name || '(no name)'}`);
    if (d.id) L.push(`  Interface ID:        ${d.id}`);
    if (d.bru?.typeName) L.push(`  BruControl board:    ${d.bru.typeName}`);
    L.push(`  Board:               ${board(d)}`);
    L.push(`  Connection:          ${link(d)}`);
    if (d.bru?.interface) L.push(`  BruControl link:     ${d.bru.interface}`);
    if (serial) L.push(`  USB (COM) Port:      ${d.port || '(not set)'}`);
    else { L.push(`  IP Address:          ${d.host || '(not set)'}`); L.push(`  Network Port:        ${d.port || '(not set)'}`); }
    if (d.answerSec) L.push(`  Answer within:       ${d.answerSec} seconds`);
    L.push(`  Enabled:             ${d.enabled === false ? 'No' : 'Yes'}`);
    L.push(`  Items on its Ports:  ${n}`, '');
  });
  L.push('A network board\'s WiFi name and password are not in the BruControl file:', 'the Skynet firmware asks for them when it is loaded.');

  return L.join('\r\n') + '\r\n';
}
