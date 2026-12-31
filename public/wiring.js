// The Wiring Table (OakBarn Brewery, 2026-12-11: "I want a Dialog Built where I can add Interfaces and set ports on all devices in 3
// Vessel Sample to match my existing wiring"; Rule 6.43, Help 253). One table lists every Device of the Schema that sits on an Interface
// Port: its Tab, Label and Device Type, its Interface and its Port (or 1-Wire Index), and its Name. Each row picks another Interface and
// Port from the free ones; ➕ Add Interface uses the same Add Interface pop-up as everywhere else. A Device whose Name is its Suggested
// Name keeps following it (the Port is part of the Name, Rule 3.1); the brewer sees the new Name and can untick it.
// Pure functions here (used by public/app.js and test/wiring.test.js); the dialog itself is in public/app.js (wiringDialog).
import { shieldWarning } from './unishield.js';
import { cleanApiName, apiNameKey, apiNameProblem } from './apiname.js';
import { tidyLabel } from './naming.js';
import { isLinkLaterWarning, isDevice, portClash, busCheck, rtdPinError, ethernetPinError, lowVoltWarning, freePins, oneWirePort, oneWireId, oneWireCircuits, owCircuitOf, uniqueName, portKeys } from './naming.js';

const isOneWire = e => e?.type === 'temperature' && (!e.sensor || e.sensor === 'ds18b20');
const ANALOG_TEMP = ['ntc', 'lm35', 'tmp36'];
// the kind of Port a Device has here: 'pin' (picked from the free pins), 'onewire' (a 1-Wire Index), 'fixed' (set in its own Properties:
// a scale's DT pins, a stepper's pins, an ADS1115 channel, an Integrated Instance that shares its Device's Port), or '' (not wired: a
// Hydrometer, an Externally Controlled Device, a control loop with no Port)
export function wiringKind(e) {
  if (!isDevice(e) || e.type === 'hydrometer' || e.external) return '';
  if (isOneWire(e)) return 'onewire';
  if (e.instanceOf || e.type === 'scale' || e.type === 'stepper' || (e.type === 'analogIn' && e.adc === 'ads1115')) return 'fixed';
  if (!e.device && (e.channel === undefined || e.channel === '')) return ['hysteresis', 'pid', 'deadband', 'dutyCycle'].includes(e.type) ? '' : 'pin';
  return 'pin';
}
// A Sample Interface (OakBarn Brewery, 2026-12-11: "those are not real ports in a sample with a real interface. They are sorta pseudo
// Ports in the samples and it is only a means to update to a real world one. So there is an exception for Sample Ports Interfaces
// only"): a pretend board (Simulator connection, no real board yet), as a sample Schema or a Schema Template has. Its Ports are pseudo
// Ports, so the Wiring Table may change them. A Device saved on a Port of a real Interface keeps it (Rule 18.35): locked here too.
export const isSampleIface = d => !!d && d.connection === 'simulator';
export const portLocked = (e, devices) => { const d = (devices || []).find(x => x.name === e?.device); return !!d && !isSampleIface(d) && portKeys(e).length > 0; };
// the pins a Device's Port list draws from: analog for an analog sensor, else digital (the board's list does PWM / counters first)
export const pinPool = e => e.type === 'analogIn' || ANALOG_TEMP.includes(e.sensor) ? 'analog' : 'digital';

// The rows of the table: every wired Device, by Tab, then Interface, then Port number
export function wiringRows(cfg) {
  const tabs = (cfg?.workspaces || []).map(w => w.name), num = e => { const p = String(e.channel ?? e.probeIndex ?? ''); const m = /\d+/.exec(p); return m ? +m[0] : 9999; };
  return (cfg?.elements || []).filter(e => wiringKind(e)).sort((a, b) => (tabs.indexOf(a.workspace) - tabs.indexOf(b.workspace)) || String(a.device ?? '').localeCompare(String(b.device ?? '')) || (isOneWire(b) - isOneWire(a)) || num(a) - num(b) || a.name.localeCompare(b.name));
}

// The free Ports a row can pick on Interface `iface`, given the other rows as they are now (`elements`, its own left out), with its own
// Port first when it is still free there. A 1-Wire probe: the 1-Wire Indexes ('1_2' = circuit 1, probe 2) not used on that Interface,
// up to one past the highest used on each circuit.
export function portChoices(e, iface, elements, devices, { all = false } = {}) {
  const others = (elements || []).filter(x => x.name !== e.name);
  if (isOneWire(e)) {
    const d = (devices || []).find(x => x.name === iface), cs = oneWireCircuits(d).map(c => +c.n);
    const used = new Set(others.filter(x => isOneWire(x) && x.device === iface && x.probeIndex).map(x => `${owCircuitOf(x)}_${+x.probeIndex}`));
    const out = [];
    for (const c of cs.length ? cs : [1]) {
      const top = Math.max(0, ...others.filter(x => isOneWire(x) && x.device === iface && owCircuitOf(x) === c).map(x => +x.probeIndex || 0), e.device === iface && owCircuitOf(e) === c ? +e.probeIndex || 0 : 0);
      for (let i = 1; i <= top + 1; i++) if (!used.has(`${c}_${i}`)) out.push(`${c}_${i}`);
    }
    return out;
  }
  if (!iface) return [];
  // all (the Wiring Table): every free Port that can do the job, the best ones first (OakBarn Brewery, 2026-12-31: "change the sample
  // ports and interfaces to mine"): wiring already made may use a PWM or counter pin for a plain relay; the row then shows the heads-up
  return freePins({ ...e, device: iface, name: '\0new' }, others, devices, pinPool(e) === 'analog', { all }).map(String);
}
// a 1-Wire choice ('1_2') shown as its Index ID (BM_1wire_1x2; with no Interface ID just 1x2)
export const owChoiceText = (v, ifaceId = '') => { const [c, i] = String(v).split('_'); const id = oneWireId(ifaceId, oneWirePort(+i, +c)); return ifaceId ? id : id.replace(/^OneWire_/, ''); };
export const owChoiceOf = e => e?.probeIndex ? `${owCircuitOf(e)}_${+e.probeIndex}` : '';

// A Device put on another Interface or Port: a new copy of it
export function wiredAs(e, iface, port) {
  const w = { ...e, device: iface };
  if (isOneWire(e)) { const [c, i] = String(port ?? '').split('_'); if (+i >= 1) { w.probeIndex = +i; if ((+c || 1) !== 1 || e.owCircuit !== undefined) w.owCircuit = +c || 1; } else delete w.probeIndex; }
  else if (wiringKind(e) === 'pin') w.channel = port === undefined || port === null ? '' : String(port);
  return w;
}

// What is wrong with a row as it is now: { error } stops Save (a Port used twice, a bus pin, an RTD or Ethernet pin), { warn } is the
// one warning shown in the row (a few-of-a-kind pin, a 3.3 V board), or null
export function rowProblem(e, elements, devices) {
  const kind = wiringKind(e); if (!kind || kind === 'fixed') return null;
  if (!e.device) return { error: 'Pick its Interface' };
  if (!(devices || []).some(d => d.name === e.device)) return { error: `There is no Interface called ${e.device}` };
  if (!portKeys(e).length) return { error: kind === 'onewire' ? 'Pick its 1-Wire Index' : 'Pick its Port' };
  const others = (elements || []).filter(x => x.name !== e.name), c = portClash(e, others);
  if (c) return { error: `Port ${c.pin} is used by ${c.other}` };
  const rtd = rtdPinError(e, devices); if (rtd) return { error: rtd };
  const eth = ethernetPinError((devices || []).find(x => x.name === e.device), [e]); if (eth) return { error: eth };
  const b = busCheck(e, others, devices); if (b?.error) return { error: b.error };
  const later = isLinkLaterWarning(b?.warn);      // the switch-later heads-up (Rule 6.51) gives way to the 3.3 V and shield warnings
  const warn = (later ? null : b?.warn) || lowVoltWarning(e, devices) || shieldWarning(e, devices) || b?.warn;      // a BruControl MEGA UniShield driver output (Rule 6.47)
  return warn ? { warn } : null;
}

// Is Port `port` of Interface `iface` free for this Device (no other Device on it, no bus or board rule stopping it)? A Port it already
// had in the old wiring (the Importer's file) is offered even when the Port lists would hold it back for a Device that needs it more
// (a PWM pin for a valve, Rule 4.2): the brewer's wires are already there.
export const portFree = (e, iface, port, elements, devices) => !!iface && String(port ?? '') !== '' && !rowProblem(wiredAs(e, iface, port), (elements || []).filter(x => x.name !== e.name), devices)?.error;

// Save: the Devices with their new Interface and Port, renamed where the Name is to follow the Suggested Name.
// cfg: the Schema config; picks: Map name -> { iface, port, rename } (rename: use the new Suggested Name);
// suggest(el): the Suggested Name of a Device before it is made unique (Rule 3.1); tabOf(el): its Tab ID (a _2 goes before it).
// Returns { elements, graphics, renames: Map old -> new, changed: [names] }. Pictures, pipes and Clones that name a renamed Device follow it;
// Processes follow on the Brain (the hidden key, Rule 3.6).
export function applyWiring(cfg, picks, suggest, tabOf = () => '') {
  const elements = (cfg?.elements || []).map(e => ({ ...e })), graphics = (cfg?.graphics || []).map(g => ({ ...g }));
  const changed = [], renaming = [], edited = [];
  for (const [i, e] of elements.entries()) {
    const p = picks.get(e.name); if (!p || portLocked(e, cfg.devices)) continue;      // a real Interface's Port stays (Rule 18.35)
    const w = wiredAs(e, p.iface, p.port);
    if (w.device !== e.device || String(w.channel ?? '') !== String(e.channel ?? '') || owChoiceOf(w) !== owChoiceOf(e)) { elements[i] = w; changed.push(e.name); }
    // its Label and Voice Command, typed in the table too (OakBarn Brewery, 2026-12-31: "allow the user in a dialog to also change the
    // Label, add or change the voice command"); a blank Label is never saved (Rule 18.28)
    const lab = typeof p.label === 'string' ? tidyLabel(p.label) : null, voice = typeof p.voice === 'string' ? cleanApiName(p.voice) : null;
    if (lab && lab !== (e.label ?? '')) { elements[i] = { ...elements[i], label: lab }; if (!edited.includes(e.name)) edited.push(e.name); }
    if (voice !== null && voice !== cleanApiName(e.apiName)) { const x = { ...elements[i] }; if (voice) x.apiName = voice; else delete x.apiName; elements[i] = x; if (!edited.includes(e.name)) edited.push(e.name); }
    if (p.rename) renaming.push(i);
  }
  // the new names: each made unique against every name that stays and every new name given before it
  const renames = new Map(), keep = new Set(elements.filter((_, i) => !renaming.includes(i)).map(e => e.name.toLowerCase()));
  for (const g of graphics) if (g.kind === 'text' && g.name) keep.add(String(g.name).toLowerCase());
  for (const i of renaming) {
    const e = elements[i], raw = portKeys(e).length ? suggest(e) : '';      // no Port yet: no new Name
    if (!raw) { keep.add(e.name.toLowerCase()); continue; }
    const n = uniqueName(raw, x => keep.has(x.toLowerCase()), tabOf(e));
    keep.add(n.toLowerCase());
    if (n !== e.name) { renames.set(e.name, n); e.name = n; }
  }
  if (renames.size) {
    for (const e of elements) refsFollow(e, renames);
    for (const g of graphics) {
      refsFollow(g, renames);
      for (const k of ['from', 'to']) { const m = typeof g[k] === 'string' && /^dev:(.*):([^:]*)$/.exec(g[k]); if (m && renames.has(m[1])) g[k] = `dev:${renames.get(m[1])}:${m[2]}`; }
      const parent = g.of && [...renames.values()].includes(g.of) && [...renames].find(([, to]) => to === g.of)?.[0];      // a Clone follows its parent (Rule 3.5)
      if (parent && typeof g.name === 'string' && g.name.startsWith(parent + '_Clone_')) {
        const was = g.name; g.name = g.of + g.name.slice(parent.length);
        for (const x of graphics) for (const k of ['from', 'to']) if (typeof x[k] === 'string' && x[k].startsWith(`dev:${was}:`)) x[k] = x[k].replace(`dev:${was}:`, `dev:${g.name}:`);
      }
    }
  }
  return { elements, graphics, renames, changed, edited };
}
// every setting that names a renamed Device (follow, input, heater, a Clone's of ...), never its own name, Label or text
const OWN = new Set(['name', 'displayName', 'label', 'text', 'description', 'units', 'unit']);
function refsFollow(o, map, top = true) {
  if (Array.isArray(o)) { o.forEach((v, i) => { if (typeof v === 'string' && map.has(v)) o[i] = map.get(v); else if (v && typeof v === 'object') refsFollow(v, map, false); }); return; }
  for (const k of Object.keys(o)) {
    if (top && OWN.has(k)) continue;
    const v = o[k];
    if (typeof v === 'string' && map.has(v)) o[k] = map.get(v);
    else if (v && typeof v === 'object') { o[k] = Array.isArray(v) ? [...v] : { ...v }; refsFollow(o[k], map, false); }
  }
}

// Save asks for the Schema's name (OakBarn Brewery, 2026-12-12: "when you change the Wiring Tab changes and save, pop up name of new
// schema and always save from a sample to new schema"; Rule 6.45). active: the loaded Schema's name; fromSample: it came in from a
// Sample Schema (config.sample, Rule 10.6); names: every Schema's name. A sample's copy is never saved over: it always goes to a new
// Schema. Your own Schema starts on its own name (Save writes over it) and any other free name makes a new one.
// The first name shown: your own Schema's name, or for a sample the first free "<name> #2", "#3" ... (the Name #2 rule, Rule 9.13)
export function saveAsStart(active, fromSample, names = []) {
  if (!fromSample) return active;
  // a sample loaded twice is already "<name> #2": the next free number of the plain name, never "<name> #2 #2"
  const taken = new Set([active, ...names].map(n => String(n).toLowerCase())), base = String(active ?? '').replace(/ #\d+$/, '');
  for (let i = 2; ; i++) { const n = `${base} #${i}`; if (!taken.has(n.toLowerCase())) return n; }
}
// { error } stops Save; { same: true } saves into the loaded Schema; { fresh: true } makes a new Schema with this name
export function saveAsCheck(name, { active, fromSample, names = [] }) {
  const n = String(name ?? '').trim(), low = n.toLowerCase();
  if (!n) return { error: 'Give the Schema a name.' };
  if (low === String(active ?? '').toLowerCase()) return fromSample ? { error: 'This Schema came from a sample. Give the new Schema its own name, so the sample stays as it is.' } : { same: true };
  if (names.some(x => String(x).toLowerCase() === low)) return { error: `There is already a Schema called "${n}".` };
  return { fresh: true };
}

// A Label or Voice Command typed in the Wiring Table: '' when it is fine, else what is wrong (shown in its row, Save waits).
// items: every item that has a Voice Command, as the table shows them now (its own row is skipped by name)
export function labelProblem(label) { return tidyLabel(label) ? '' : 'The Label cannot be blank.'; }
export function voiceProblem(v, selfName, items = []) {
  const n = cleanApiName(v); if (!n) return '';
  const bad = apiNameProblem(n); if (bad) return bad.replace(/^API_Name:?\s*/, 'Voice Command: ');
  const k = apiNameKey(n), o = items.find(x => x && x.name !== selfName && apiNameKey(x.apiName) === k);
  return o ? `The Voice Command must be Unique: "${n}" is already used by ${o.label || o.name}.` : '';
}
