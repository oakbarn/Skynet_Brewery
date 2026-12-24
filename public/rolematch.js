// Brew Process jobs filled from the vessel roles (OakBarn Brewery, 2026-12-11: "because there are keys to what a vessel is (BK, Mash Tun,
// HLT) these could update the processes with the value from the interview. If more than a single vessel was an HLT, there could be a
// question for each instance in the process on which interface port to use"; "That way, when a User Makes his vessels, the processes will
// largely be set up for their own Brewery with very little user help"). Each vessel knows its role (its General Type, vtype), and the
// Devices built into it know their vessel (integratedIn). A Brew Process job (lib/brewprocess.js FIELDS) that belongs to one role takes
// the Device of that kind on the one vessel with that role; when two or more vessels have the role, the brewer is asked once for that job.
// Pure functions (used by public/app.js and test/rolematch.test.js).
import { portKeys } from './naming.js';
import { isBurnerDev } from './heatmethod.js';

// job -> [vessel role, kind of Device on it]
export const ROLE_JOBS = {
  HLT_Heater: ['HLT', 'heater'], HLT_Probe: ['HLT', 'probe'],
  Mash_Heater: ['Mash Tun', 'heater'], Mash_Probe: ['Mash Tun', 'probe'],
  Boil_Heater: ['Brew Kettle', 'heater'], Boil_Probe: ['Brew Kettle', 'probe'],
};
const HEAT_LOOPS = ['pid', 'hysteresis', 'dutyCycle', 'deadband'];
const kindOf = e => e?.type === 'temperature' ? 'probe' : (e?.type === 'digitalOut' && e.subtype === 'element') || HEAT_LOOPS.includes(e?.type) || isBurnerDev(e) ? 'heater' : '';      // a Gas Burner's valve is its heater (2026-12-24)

// For each job: the vessels with its role, each with the Devices of the right kind built into it.
// { job: [{ vessel: { id, label }, devices: [name ...] }] }
export function roleCandidates(cfg) {
  const vessels = (cfg?.graphics || []).filter(g => g?.kind === 'vessel' && g.vtype);
  const out = {};
  for (const [job, [role, kind]] of Object.entries(ROLE_JOBS)) {
    out[job] = vessels.filter(v => v.vtype === role).map(v => ({ vessel: { id: v.id, label: v.label || v.name }, devices: (cfg.elements || []).filter(e => e.integratedIn === v.id && kindOf(e) === kind).map(e => e.name) }))
      .filter(x => x.devices.length);
  }
  return out;
}

// What the match does with the jobs as they are now (fields: the Brew Process's picks):
// { set: { job: name } filled without asking (one vessel, one Device), ask: [{ job, choices: [{ name, vessel }] }] two or more to pick from,
//   kept: [job] already picked by the brewer (only refill: true changes them) }
export function roleMatch(cfg, fields = {}, { refill = false } = {}) {
  const c = roleCandidates(cfg), set = {}, ask = [], kept = [];
  for (const [job, list] of Object.entries(c)) {
    if (!list.length) continue;
    if (!refill && String(fields[job] ?? '').trim()) { kept.push(job); continue; }
    const choices = list.flatMap(x => x.devices.map(name => ({ name, vessel: x.vessel.label })));
    if (choices.length === 1) set[job] = choices[0].name; else ask.push({ job, choices });
  }
  return { set, ask, kept };
}

// A job the Setup Interview saved ({ name, type, ports }) and its Device now (OakBarn Brewery, 2026-12-12: "at the end of a build after you
// finish build, I did not see any update of Processes"): by the Name it was built with, else the Device of the same type on the same
// Interface and Port (✅ Finish Build ... > Move to Tab adds the Tab ID to a suggested name, Rule 3.1), else '' (left to pick).
export function brewJobDevice(elements, x) {
  if (!x?.name) return '';
  const els = elements || [];
  if (els.some(e => e?.name === x.name)) return x.name;
  const want = new Set(x.ports || []);
  return want.size ? els.find(e => e && (!x.type || e.type === x.type) && portKeys(e).some(k => want.has(k)))?.name || '' : '';
}
