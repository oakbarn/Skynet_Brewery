// ---- The Vessel Device Builder (OakBarn Brewery, 2026-11-08, Rule 19.5, Help 166). It is the same interview in the Skynet Panel and
// in the BruControl Importer ("the end result will be the same look and feel Skynet Panel or Importer"), so the questions live here,
// with no screen code. First the Question Dialog; then the Build Tab shows the vessel with its Heating Element, Thermowell and HERMS
// coil, and the dialogs for what was chosen (the Heater and Probe pickers now; the Outlet, Tangential and Sparge pieces next).

export const VB_TEMPLATE = 'Skynet_Vessel_Widget';

// the General Type of the vessel; "Other" lets the user type one, kept in the list as "USER: Hop Pot Strainer"
export const VB_GENERAL = ['HLT', 'Mash Tun', 'Brew Kettle', 'All In One', 'Whirlpool', 'Fermentor', 'Bright Tank'];
export const vbUserType = t => { const s = String(t ?? '').trim().replace(/^user:\s*/i, ''); return s ? 'USER: ' + s : ''; };

// Pick (OakBarn Brewery, 2026-11-09, Rule 5.31 changed, only during the initial build): double-click the spot on a blank vessel. Near a
// preset IP it takes that IP; anywhere else it makes a User IP on this vessel. A picked spot is kept as 'ip:<its IP key>'.
export const VB_PICK = ['pick', 'Pick (double-click the spot on the vessel)'];
export const VB_DRAIN = [['none', 'None'], ['cOutlet', 'Front Low Center'], ['cBottomOutlet', 'Bottom Drain'], VB_PICK];
export const VB_TANGENTIAL = [['none', 'None'], ['left', 'Front Low Left'], ['right', 'Front Low Right'], VB_PICK];
export const VB_SPARGE = [['none', 'None'], ['right', 'Front High Right'], ['left', 'Front High Left'], VB_PICK];
// where the Thermowell / Probe and the Heating Element go. They make no IP of their own; on an IP they close it like an End Cap.
export const VB_PROBE_SPOTS = [['none', 'None'], ['center', 'Front Mid Low Center'], ['left', 'Front Low Left'], ['right', 'Front Low Right'], ['backLeft', 'Back Mid Low Left'], ['backCenter', 'Back Mid Low Center'], ['backRight', 'Back Mid Low Right'], VB_PICK];
export const VB_HEAT_SPOTS = VB_PROBE_SPOTS.filter(([k]) => k !== 'center');
// HERMS Coil (no Pick); a crossed coil goes in on one side and out the other (OakBarn Brewery, 2026-11-09, Rule 5.31 changed)
export const VB_HERMS = [['none', 'None'], ['left', 'Left'], ['right', 'Right'], ['crossRL', 'Outlet Right & Inlet Left'], ['crossLR', 'Outlet Left & Inlet Right']];
const HERMS_IPS = { left: ['lHermsIn', 'lHermsOut'], right: ['rHermsIn', 'rHermsOut'], crossRL: ['lHermsIn', 'rHermsOut'], crossLR: ['rHermsIn', 'lHermsOut'] };
// the questions that can be Picked, with the name a new User IP gets
export const VB_PICKABLE = { drain: 'Picked Drain', tangential: 'Picked Tangential Inlet', sparge: 'Picked Sparge', probe: 'Picked Probe spot', heater: 'Picked Element spot', heater2: 'Picked Element spot 2' };
export const vbPicked = v => typeof v === 'string' && v.startsWith('ip:') ? v.slice(3) : '';
const SPOT_IP = { center: 'cProbe', left: 'lElement', right: 'rElement', backLeft: 'lBackElement', backCenter: 'cBackElement', backRight: 'rBackElement' };
const SIDE = { left: 'l', right: 'r' };
const spotWord = k => vbPicked(k) ? 'picked spot' : VB_PROBE_SPOTS.find(([x]) => x === k)?.[1] || k;

// the Fermentor Control (OakBarn Brewery, 2026-11-10, Rule 6.30, public/fermentor.js): a Fermentor (or any vessel) may have Heat and
// Cooling held by one Setpoint. They sit outside the vessel (a heat mat or wrap, a freezer, a glycol pump), so they take no spot.
export const VB_FERM = [['none', 'None'], ['auto', 'Heat & Cool'], ['heat', 'Heat only'], ['cool', 'Cool only']];
// what the Build Tab still needs picked for its Fermentor Control: { heat: true, cool: true }
export const vbFermWant = w => !w.fctl || w.fctl === 'none' ? {} : { ...(w.fctl !== 'cool' ? { heat: true } : {}), ...(w.fctl !== 'heat' ? { cool: true } : {}) };
// a new interview's answers: a 10 gallon vessel (Rule 19.1) with nothing chosen yet but a Center Bottom Drain
export function vbStart(over = {}) {
  return { label: '', vtype: 'HLT', units: 'US', volume: 10, vheight: '', diameter: '', drain: 'cBottomOutlet', tangential: 'none', sparge: 'none',
    probe: 'none', heater: 'none', heater2: 'none', herms: 'none', fctl: 'none', ...over };
}
// the IP a spot is on
export const vbSpotIp = k => SPOT_IP[k] || vbPicked(k);
// Proportional unless both a Height and a Diameter are typed (Rule 19.2)
export const vbSizeMethod = w => +w.vheight > 0 && +w.diameter > 0 ? 'diameter' : 'proportional';
// what the Build Tab still needs picked for this vessel: { IP: 'element' | 'thermowell' | 'probe' }
export function vbWant(w) {
  const out = {};
  if (w.probe !== 'none' && vbSpotIp(w.probe)) out[vbSpotIp(w.probe)] = w.probe === 'center' || vbSpotIp(w.probe) === 'cProbe' ? 'probe' : 'thermowell';
  for (const k of [w.heater, w.heater2]) if (k && k !== 'none' && vbSpotIp(k) && !out[vbSpotIp(k)]) out[vbSpotIp(k)] = 'element';
  return out;
}
// the IPs that are Placed; every other spot is Not Placed (Rule 19.4)
export function vbPlaced(w) {
  const on = new Set(Object.keys(vbWant(w)));
  if (w.drain && w.drain !== 'none' && w.drain !== 'pick') on.add(vbPicked(w.drain) || w.drain);
  for (const [q, word] of [['tangential', 'Tangential'], ['sparge', 'Sparge']]) { const v = w[q]; if (SIDE[v]) on.add(SIDE[v] + word); else if (vbPicked(v)) on.add(vbPicked(v)); }
  for (const k of HERMS_IPS[w.herms] || []) on.add(k);
  return [...on];
}
// what is wrong (plain words), or [] when it can be built
export function vbProblems(w, { metric = w.units === 'Metric' } = {}) {
  const out = [], blank = v => v === undefined || v === null || String(v).trim() === '';
  if (blank(w.label)) out.push('Type its Label (for example HLT). The Label can not be blank.');
  if (blank(w.vtype) || w.vtype === '__add__') out.push('Pick its General Type.');
  if (!(+w.volume > 0)) out.push(`Type the Volume in ${metric ? 'Liters' : 'Gallons'} (more than 0).`);
  if ((+w.vheight > 0) !== (+w.diameter > 0)) out.push('Type both the Height and the Diameter, or leave both empty for the plain vessel shape.');
  if (w.probe !== 'none' && (w.probe === w.heater || w.probe === w.heater2)) out.push(`The Thermowell / Probe and a Heating Element are both on the ${spotWord(w.probe)}. Pick another spot for one of them.`);
  if (w.heater !== 'none' && w.heater === w.heater2) out.push(`Both Heating Elements are on the ${spotWord(w.heater)}. Pick another spot for the second one.`);
  if (w.heater === 'none' && w.heater2 !== 'none') out.push('Pick the first Heating Element before a second one.');
  if (w.fctl && w.fctl !== 'none' && (!w.probe || w.probe === 'none')) out.push('A Fermentor Control needs the Thermowell / Probe that reads the beer: pick its spot.');
  for (const k of Object.keys(VB_PICKABLE)) if (w[k] === 'pick') out.push('Double-click the spot for each Pick (choose Pick again to open the vessel).');
  const ipOf = k => { const v = w[k]; if (!v || v === 'none' || v === 'pick') return ''; if (vbPicked(v)) return vbPicked(v);
    return k === 'drain' ? v : k === 'tangential' || k === 'sparge' ? (SIDE[v] || '') + (k === 'sparge' ? 'Sparge' : 'Tangential') : vbSpotIp(v); };
  const used = Object.keys(VB_PICKABLE).map(ipOf).filter(Boolean);
  if (new Set(used).size < used.length && !out.some(t => /both on/i.test(t))) out.push('Two things are on the same spot. Pick another spot for one of them.');
  return out;
}
// one line for each thing chosen
export function vbSummary(w, { metric = w.units === 'Metric' } = {}) {
  const word = (list, k) => list.find(([x]) => x === k)?.[1] || k, L = [];
  L.push(`${w.label || '(no Label)'}: ${w.vtype}, ${+w.volume || 0} ${metric ? 'Liters' : 'Gallons'}` +
    (vbSizeMethod(w) === 'diameter' ? `, ${w.diameter} ${metric ? 'cm' : 'in'} across and ${w.vheight} ${metric ? 'cm' : 'in'} high` : ', the plain vessel shape'));
  const say = (list, k) => vbPicked(k) ? 'a picked spot' : word(list, k);
  if (w.drain !== 'none') L.push(`Drain: ${say(VB_DRAIN, w.drain)}`);
  if (w.tangential !== 'none') L.push(`Tangential Inlet: ${say(VB_TANGENTIAL, w.tangential)}`);
  if (w.sparge !== 'none') L.push(`Sparge Arm / Steam Slayer: ${say(VB_SPARGE, w.sparge)}`);
  if (w.probe !== 'none') L.push(`${w.probe === 'center' ? 'Probe' : 'Thermowell'}: ${spotWord(w.probe)}`);
  for (const k of [w.heater, w.heater2]) if (k !== 'none') L.push(`Heating Element: ${spotWord(k)}`);
  if (w.herms !== 'none') L.push(`HERMS Coil: ${word(VB_HERMS, w.herms)}`);
  if (w.fctl && w.fctl !== 'none') L.push(`Fermentor Control: ${word(VB_FERM, w.fctl)}`);
  return L;
}

// ---- Step 2: the pieces on each opening (OakBarn Brewery, 2026-11-08, Rule 19.5). Drain and Tangential: up to 3 pieces running out
// from the vessel, None, Valve, Elbow, Tee or Priming Tee (a Tangential has no Priming Tee); None ends the chain, so the next choice is
// greyed out. Sparge Arm: drawn inside the vessel, opposite its IP, with its own chain outside (no Priming Tee).
export const VB_PIECES = [['none', 'None'], ['valve', 'Valve'], ['elbow', 'Elbow'], ['tee', 'Tee'], ['primingTee', 'Priming Tee']];
export const VB_PIECE_TPL = { elbow: 'Elbow_90', tee: 'Tee', primingTee: 'Priming_Tee' };
export const VB_OPENING_WORD = { drain: 'Drain', tangential: 'Tangential Inlet', sparge: 'Sparge Arm' };
export const vbPieceList = opening => opening === 'drain' ? VB_PIECES : VB_PIECES.filter(([k]) => k !== 'primingTee');
// the openings that get pieces: { IP: 'drain' | 'tangential' | 'sparge' }
export function vbOpenings(w) {
  const out = {}, ipOf = (q, word) => { const v = w[q]; return vbPicked(v) || (q === 'drain' ? v : SIDE[v] ? SIDE[v] + word : ''); };
  for (const [q, word] of [['drain', ''], ['tangential', 'Tangential'], ['sparge', 'Sparge']]) { const k = w[q] && w[q] !== 'none' && w[q] !== 'pick' ? ipOf(q, word) : ''; if (k) out[k] = q; }
  return out;
}
// the pieces kept: up to 3, ending at the first None
export function vbChainClean(list) {
  const out = [];
  for (const p of (list || []).slice(0, 3)) { if (!p || p === 'none') break; out.push(p); }
  return out;
}
// which way each piece runs: 'v' (up and down) or 'h' (level); an Elbow turns it. The Priming Tee always points up, so its run is level.
export function vbChainProblems(pieces, start, opening) {
  const out = []; let dir = start;
  for (const [i, p] of vbChainClean(pieces).entries()) {
    if (!vbPieceList(opening).some(([k]) => k === p)) out.push(`Piece ${i + 1}: a ${VB_OPENING_WORD[opening]} can not have a ${p === 'primingTee' ? 'Priming Tee' : p}.`);
    if (p === 'primingTee' && dir !== 'h') out.push(`Piece ${i + 1}: the Priming Tee always points up, so it only goes in a level run. Put an Elbow before it.`);
    if (p === 'elbow') dir = dir === 'v' ? 'h' : 'v';
  }
  return out;
}
// ---- The BruControl Import (OakBarn Brewery, 2026-11-09: "go ahead and create it in the Importer"; "When updating the Vessel Device
// builder do both unless I say only for Importer or Only for Skynet"). The Importer's Vessels step opens this same builder on its Build
// page, starting from what the import found for that vessel. Its Heating Element and Probe are the imported ones (heaterPart, probePart:
// their Skynet names), picked first in the pickers. BruControl does not know which side a Tangential Inlet is on, or where the Heating
// Element and Probe sit, so those start on a usual spot and are changed in the questions.
const IMPORT_TYPE = { HLT: 'HLT', MLT: 'Mash Tun', BK: 'Brew Kettle', FV: 'Fermentor' };
const IMPORT_DRAIN = { none: 'none', low: 'cOutlet', bottom: 'cBottomOutlet' };
const IMPORT_HERMS = { left: 'left', right: 'right', outLeftInRight: 'crossLR', outRightInLeft: 'crossRL' };
export function vbFromImport(v, units) {
  const d = v?.details || {}, name = String(v?.name ?? '').trim();
  const w = vbStart({ label: name, vtype: IMPORT_TYPE[v?.key] || (VB_GENERAL.includes(name) ? name : 'HLT'), units: units === 'Metric' ? 'Metric' : 'US' });
  for (const k of ['volume', 'vheight', 'diameter']) if (+d[k] > 0) w[k] = +d[k];
  if (IMPORT_DRAIN[d.outlet]) w.drain = IMPORT_DRAIN[d.outlet];
  if (d.tangential === 'yes') w.tangential = 'right';
  if (d.sparge === 'left' || d.sparge === 'right') w.sparge = d.sparge;
  w.herms = IMPORT_HERMS[d.herms] || 'none';
  if (d.heater?.id) Object.assign(w, { heater: 'backCenter', heaterPart: String(d.heater.id) });
  if (d.probe?.id) Object.assign(w, { probe: 'left', probePart: String(d.probe.id) });
  return w;
}
// the real volume a vessel holds from its Diameter and Height (OakBarn Brewery, 2026-11-09: "Advertized gallons could also be wrong. Easy
// to calculate the real Volume based on the height and diameter"): a cylinder, in US gallons (231 cubic inches each); 0 when either is
// missing. Metric: both in cm. A Diameter vessel is drawn by this, never by the Gallons typed (Rule 19.2).
export function vbRealGallons(diameter, height, metric = false) {
  const k = metric ? 1 / 2.54 : 1, d = +diameter * k, hh = +height * k;
  return d > 0 && hh > 0 ? Math.PI / 4 * d * d * hh / 231 : 0;
}
