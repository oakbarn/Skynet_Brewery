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
import { wiringKind } from './wiring.js';
import { oneWirePort, owCircuitOf } from './naming.js';

// the Importer's own file kind (lib/importer.js SCHEMA_FILE_KIND), or a plain Skynet Schema
const schemaOf = obj => obj && typeof obj === 'object' ? (Array.isArray(obj.schema?.elements) ? obj.schema : obj) : null;
const str = v => String(v ?? '').trim();

// An Interface of the file as the Setup Interview keeps one (setupinterview.js ifaceClean): Name, Interface ID, Board, Connection, and its
// USB Port (only for USB) or Network address. A board the Panel does not list starts on Mega, as Add Interface does.
export function ifaceFromFile(d) {
  const board = BOARDS.some(([b]) => b === d?.board) ? d.board : 'mega';
  const conn = connChoices(board).some(([c]) => c === d?.connection) ? d.connection : connChoices(board)[0][0];
  const usb = conn === 'serial' && /^(COM\d+|\/dev\/\S+)$/i.test(str(d?.port)) ? str(d.port) : '';
  return { name: str(d?.name), id: str(d?.id).toUpperCase(), board, connection: conn, port: usb, host: conn === 'serial' ? '' : str(d?.host) };
}

// What the file holds: { ifaces: [Interface], items: [{ key, name, display, type, iface, port, probeIndex, owCircuit, words }] }.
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
    const name = str(e.bru?.name) || str(e.name), display = e.bru ? str(e.bru.display) : (str(e.label) !== name ? str(e.label) : '');
    const it = { name, display, type: e.type, ...(e.sensor ? { sensor: e.sensor } : {}), iface: e.device,
      ...(one ? { probeIndex: +e.probeIndex, owCircuit: owCircuitOf(e) } : { port: str(e.channel) }) };
    let key = `${it.iface}|${one ? `1w${it.owCircuit}_${it.probeIndex}` : it.port}`;
    for (let i = 2; keys.has(key); i++) key = `${key}#${i}`;
    keys.add(key); it.key = key;
    items.push(it);
  }
  return { ifaces, items };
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
export const itemFits = (kind, it) => (FITS[kind] || ['digitalOut']).includes(it?.type);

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

// The picks kept on the answers (brewDefaults.importPorts): { file, items, picks: { id on the Device list: item key } }; a pick of an
// item no longer in the file goes, and two Devices never keep one item (the first one keeps it)
export function importPortsClean(v) {
  if (!v || typeof v !== 'object' || !Array.isArray(v.items)) return null;
  const items = v.items.filter(it => it && typeof it.key === 'string' && str(it.iface)), keys = new Set(items.map(it => it.key)), seen = new Set(), picks = {};
  for (const [id, k] of Object.entries(v.picks && typeof v.picks === 'object' ? v.picks : {})) if (keys.has(k) && !seen.has(k)) { picks[id] = k; seen.add(k); }
  return { file: str(v.file), items, picks };
}
// the item picked for a Device of the list, or null
export const pickedItem = (ip, id) => { const k = ip?.picks?.[id]; return k ? ip.items.find(it => it.key === k) ?? null : null; };
// The Device a ⚙ Set opens with when an item was picked for it: on its Interface and Port (or 1-Wire Index), and its Label from the item's
// Display Name, else its name. e: the Device as the Add Device dialog starts it, changed in place.
export function startFromItem(e, it) {
  if (!e || !it) return e;
  e.device = it.iface;
  if (it.probeIndex) { e.probeIndex = it.probeIndex; e.owCircuit = it.owCircuit || 1; delete e.channel; }
  else { e.channel = it.port; delete e.probeIndex; }
  const label = (it.display || it.name).slice(0, 40);
  if (label) e._ivBox = { ...(e._ivBox || {}), label };
  return e;
}
