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

// ---- The jobs a vessel's role can't tell, filled from the brewery once it is built (OakBarn Brewery, 2026-12-29, after the Abenaki import
// check: "yes" to filling the wrong and blank Devices). The pumps come from the transfer rows (Rule 16.15), which already know which pump
// moves what out of which vessel: the Mash Tun's outlet pump recirculates the mash and sends the wort to the kettle, the Hot Liquor Tank's
// sends the sparge water, the Boil Kettle's whirlpools, chills and transfers (Abenaki: PUMP 1 on the HLT rows, PUMP 2 on the Mash Tun and
// Boil Kettle rows; Pump 1 for the mash was wrong). The fly sparge float and the two flow meters come by their words (name, Label, the
// name they were imported with): a float or level switch with Grant in it is the Wort Grant float, else the mash tun float (the only one,
// or the one that says Sparge, Mash or Tun); a flow meter that says Sparge is the sparge meter, one that says Lauter, Wort, Runoff, Kettle or
// BK the wort meter (Sparge FM and Wort FM, SPARGE FLOW and LAUTER RATE). Fixed word rules, no AI. A job it can't tell stays as it was.
// Pure: cfg = the Schema (elements, graphics, transfers). Returns { job: Device name }.
const words = e => [e?.name, e?.label, e?.bru?.name, e?.bru?.display, e?.apiName].filter(Boolean).join(' ')
  .replace(/[_~@.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
const said = (e, re) => re.test(words(e));
export function brewJobsFromBuild(cfg) {
  const els = cfg?.elements || [], byName = new Map(els.map(e => [e?.name, e])), o = {};
  const vessels = (cfg?.graphics || []).filter(g => g?.kind === 'vessel' && g.vtype);
  const roleNames = role => new Set(vessels.filter(v => v.vtype === role).map(v => v.name));
  const HLT = roleNames('HLT'), MT = roleNames('Mash Tun'), BK = roleNames('Brew Kettle'), FV = new Set(vessels.filter(v => /^ferment/i.test(v.vtype)).map(v => v.name));
  const pumpOf = r => (r?.open || []).map(n => byName.get(n)).find(e => e?.type === 'digitalOut' && e.subtype === 'pump')?.name || '';
  const rows = (cfg?.transfers || []).filter(r => r && pumpOf(r));
  const pick = (from, to) => { const r = rows.find(x => from.has(x.from) && (!to || to.has(x.to))); return r ? pumpOf(r) : ''; };
  const one = (j, n) => { if (n) o[j] = n; };
  const mtPump = pick(MT, BK) || pick(MT), bkPump = pick(BK, FV) || pick(BK), hltPump = pick(HLT, MT);
  one('Mash_Pump', mtPump); one('Wort_Pump', pick(MT, BK));
  if (hltPump && hltPump !== o.Wort_Pump) one('Sparge_Pump', hltPump);      // one pump can't send the sparge water and the wort at once
  for (const j of ['Whirlpool_Pump', 'Chill_Pump', 'Transfer_Pump']) one(j, bkPump);
  // the floats and meters of the Hot Side (never a fermentor's)
  const hot = e => !said(e, /\b(ferm\w*|fv\d*)\b/i);
  const floats = els.filter(e => e?.type === 'digitalIn' && hot(e) && said(e, /\b(float|level)\b/i));
  const grant = floats.filter(e => said(e, /\bgrant\b/i)), mash = floats.filter(e => !grant.includes(e));
  one('Grant_Float', grant.length === 1 ? grant[0].name : '');
  const tun = mash.filter(e => said(e, /\b(sparge|mash|tun|mlt|mt)\b/i));
  one('Sparge_Float', tun.length === 1 ? tun[0].name : mash.length === 1 ? mash[0].name : '');
  // the HERMS coil's probe (2026-12-29): the only temperature probe that says HERMS; the HLT heater heats the mash by it (Rule 16.1)
  // an External HERMS's own pick (13A. Exchanger Wort Out probe, 2026-12-31): the probe of that name (its imported name or its Label) first
  const ext = vessels.find(v => HLT.has(v.name) && v.hermsExternal && v.hermsProbe), lc = x => String(x ?? '').trim().toLowerCase();
  const own = ext ? els.find(e => e?.type === 'temperature' && [e.name, e.label, e.bru?.name, e.bru?.display].some(x => x && lc(x) === lc(ext.hermsProbe))) : null;
  const herms = els.filter(e => e?.type === 'temperature' && said(e, /\bherms\b/i));
  if (own) one('HERMS_Probe', own.name);
  else if (herms.length === 1) one('HERMS_Probe', herms[0].name);
  // an External HERMS on an HLT (13., 2026-12-31: "HLT Pump"): the HLT's pump moves its water through the exchanger during the mash, when it is
  // not also the pump that moves the mash
  // (with no HERMS probe yet too: the Mash then says the probe is missing, instead of running without the HERMS and saying nothing)
  if (vessels.some(v => HLT.has(v.name) && v.hermsExternal) && hltPump && hltPump !== mtPump) one('HERMS_Bath_Pump', hltPump);
  const meters = els.filter(e => e?.type === 'flowMeter' && hot(e));
  const sp = meters.filter(e => said(e, /\bsparge\b/i)), wo = meters.filter(e => !sp.includes(e) && said(e, /\b(lauter\w*|wort|run\s*off|kettle|bk)\b/i));
  if (sp.length === 1) one('Sparge_Flow', sp[0].name);
  if (wo.length === 1) one('Wort_Flow', wo[0].name);
  else if (!wo.length && sp.length === 1 && meters.length === 2) one('Wort_Flow', meters.find(e => e !== sp[0]).name);      // two meters, one says Sparge: the other is the wort's
  return o;
}
