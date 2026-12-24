// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Gas Burner (OakBarn Brewery, 2026-12-21: "I think that Gas Burner as sort of a bundled Skynet Device type (that cannot be un bundled
// is the way to go"; Rule 6.49). ONE Skynet-made Bundle of Devices (Rule 1.12a) that is never un-bundled: its Gas Valve (the Device on the
// Burner's own Port, DO@Valve_Sgas), its Igniter (an Electronic igniter on a Port of its own, built into the Burner) and its Temperature
// Probe. It replaced the Gas Valve (the Burner), which had the valve rows but no Method, and the Heating Element's Gas burner switch, which
// had a Method but no valve rows. Shared by the Brain, the Panel and the BruControl Importer, so all three mean the same thing.
// No imports: the Importer serves this file as it is.

// The Burner's pictures (Skynet pictures): off, and the flame while its gas is open. A Pilot burner shows its pilot, an Integrated one its
// own ignition built in (the older Standing Pilot and Electronic Ignition valve pictures)
const OE = 'Images/Skynet/Other_Equipment/';
export const BURNER_PICS = [OE + 'Burner No Flame.svg', OE + 'Burner_Jet_Flame.svg'];
export const PILOT_BURNER_PICS = [OE + 'Burner_Pilot_Off.svg', OE + 'Burner_Pilot_On.svg'];
export const INTEGRATED_BURNER_PICS = [OE + 'Burner_Ignition_Off.svg', OE + 'Burner_Ignition_On.svg'];
export const BURNER_PIC_SET = new Set([...BURNER_PICS, ...PILOT_BURNER_PICS, ...INTEGRATED_BURNER_PICS]);
// the pictures a Burner gets by its kind and Igniter (a picture of the user's own stays: only a Skynet burner picture is changed)
export const burnerPicsOf = el => isIntegratedBurner(el) ? INTEGRATED_BURNER_PICS : igniterKind(el) === 'pilot' ? PILOT_BURNER_PICS : BURNER_PICS;

// First pick, Burner kind (OakBarn Brewery: "HIDE other if integrated"): Integrated (Control and Ignition) lights and controls itself, so
// it has no Method, Igniter or Gas Valve rows; its Port only turns it On and Off. Separate parts: a Gas Valve, an Igniter and a Method.
export const BURNER_KINDS = [['separate', 'Separate parts (Gas Valve, Igniter and Method)'], ['integrated', 'Integrated (Control and Ignition)']];
export const burnerKind = el => el?.burnerKind === 'integrated' ? 'integrated' : 'separate';
export const isIntegratedBurner = el => burnerKind(el) === 'integrated';

// .method (OakBarn Brewery: "On/Off, Hysteresis, Duty Cycle"; no PID or Deadband for gas): the Heating Element's own keys (public/heatmethod.js)
export const GAS_METHOD_KEYS = ['onoff', 'hysteresis', 'dutyCycle'];
export const gasMethodKeys = el => isIntegratedBurner(el) || ignitionKey(el?.ignition) === 'hand' ? ['onoff'] : GAS_METHOD_KEYS;
// The vessel box's Method list (OakBarn Brewery, 2026-12-24: "On a Manual Burner, the Method Choice could be direct On or Off if a vessel
// had no probe but did have a gas valve, but if neither, then Manual Control as the choice"; "Again with a manual valve, Safety is up to the
// user and they should follow all Propane safety as provided by the Propane company"). Hysteresis and Duty Cycle shut and reopen the gas by
// themselves: with a Hand Lit burner nobody is there to light it again, so a Hand Lit burner is Direct only. No gas valve that Skynet runs
// (Skynet Control? unticked): Manual Control only. Hysteresis reads a probe, so without one it is not offered.
export const MANUAL_CONTROL = 'manual';
export const gasMethodChoices = ({ igniter, sky, probe } = {}) => ignitionKey(igniter) === INTEGRATED ? [] : !sky ? [MANUAL_CONTROL]
  : ignitionKey(igniter) === 'hand' ? ['onoff'] : probe ? GAS_METHOD_KEYS : GAS_METHOD_KEYS.filter(k => k !== 'hysteresis');
export const MANUAL_CONTROL_WORDS = ['Manual Control', 'you turn the gas on and off by hand'];
// the line under Manual Control, worded for the gas picked in 10A. Gas
export const manualGasLine = gas => { const [g, co] = gas === 'ng' ? ['natural gas', 'gas company'] : ['hplp', 'lplp'].includes(gas) ? ['propane', 'propane company'] : ['gas', 'gas supplier'];
  return `You, the end user, are solely responsible for safety. Follow all the ${g} safety instructions from your ${co}.`; };
// a method a gas burner cannot have (PID, Deadband, Precise, PWM: a gas valve is open or shut) comes in as Hysteresis, the nearest
export const gasMethodOf = k => GAS_METHOD_KEYS.includes(k) ? k : k ? 'hysteresis' : 'onoff';

// The Gas Valve Type (OakBarn Brewery: "Solenoid or Thermocouple combination valve (24 VAC or 24 VDC)"; the Motorized Gas Ball Valve kept:
// it is no solenoid, and no choice a brewer has is dropped). [key, words, the power it usually opens on]
export const GAS_VALVE_TYPES = [['solenoid', 'Gas Solenoid Valve (Normally Closed)', '12vdc'],
  ['thermocouple', 'Thermocouple Combination Gas Valve (24 VAC or 24 VDC)', '24vac'],
  ['ballValve', 'Motorized Gas Ball Valve', '12vdc']];
export const GAS_VALVE_POWER = [['12vdc', '12V DC'], ['24vdc', '24V DC'], ['24vac', '24V AC'], ['120vac', '120V AC'], ['mv', 'Millivolt (thermopile)']];
// a Thermocouple combination valve opens on 24 VAC or 24 VDC (a millivolt one saved before keeps its own)
export const gasPowersOf = type => type === 'thermocouple' ? GAS_VALVE_POWER.filter(([k]) => ['24vac', '24vdc', 'mv'].includes(k)) : GAS_VALVE_POWER;
// the older Types: a Standing Pilot or Millivolt valve is a Thermocouple combination valve; an Electronic Ignition valve lit and ran itself (Integrated)
export const OLD_GAS_VALVE = { standingPilot: 'thermocouple', millivolt: 'thermocouple' };

// The Igniter and its flame safety: ONE list (OakBarn Brewery: "Ask only once"; Rule 6.33's Flame safety list folded in). [key, words,
// igniter kind, flame safety]. A Pilot stays lit (no Igniter Port); an Electronic igniter is on a Port and sparks each time the gas opens.
// Hand Lit has no igniter at all (a match or lighter, OakBarn Brewery, 2026-12-18).
export const IGNITIONS = [
  ['pilotTc', 'Pilot, Thermocouple gas valve safety (UL or CSA listed)', 'pilot', 'thermocouple'],
  ['pilotCut', 'Pilot, Flame-out cutoff (not listed)', 'pilot', 'cutoff'],
  ['pilot', 'Pilot (No Safety)', 'pilot', 'none'],
  ['elecCut', 'Electronic, Flame-out cutoff (not listed)', 'electronic', 'cutoff'],
  ['elec', 'Electronic (No Safety)', 'electronic', 'none'],
  ['hand', 'Hand Lit (No Safety)', 'hand', 'none'],
];
export const IGNITION_KEYS = IGNITIONS.map(i => i[0]);
// the Setup Interview's 10B. Igniter: the same list with Integrated in it (a tick choice, never a follow-up question)
export const INTEGRATED = 'integrated';
export const IGNITER_10B = [[INTEGRATED, 'Integrated (Control and Ignition)'], ...IGNITIONS.map(([k, w]) => [k, w])];
// the older 10B. Igniter and Igniter Device picks: Flat Plate (no Safety) was an electronic igniter; Pilot with Valve Control a pilot on a
// thermocouple valve; Pilot Light (No Safety) and Hand Lit stay what they were
export const OLD_IGNITION = { flat: 'elec', pilotValve: 'pilotTc', pilot: 'pilot', hand: 'hand' };
export const ignitionKey = k => IGNITION_KEYS.includes(k) || k === INTEGRATED ? k : OLD_IGNITION[k] ?? '';
export const ignitionOf = el => { const k = ignitionKey(el?.ignition); return IGNITION_KEYS.includes(k) ? k : 'elec'; };
export const igniterKind = el => isIntegratedBurner(el) ? 'integrated' : IGNITIONS.find(i => i[0] === ignitionOf(el))[2];
export const flameSafetyOf = el => isIntegratedBurner(el) ? 'none' : IGNITIONS.find(i => i[0] === ignitionOf(el))[3];
export const isElectronic = el => igniterKind(el) === 'electronic';
// an Electronic igniter has its own Device on a Port (the Igniter built into the Burner); a Pilot or Hand Lit burner has none
export const needsIgniterDevice = el => !isIntegratedBurner(el) && isElectronic(el);

// The words on the page and the one warning
// a plain caveat line on the page (OakBarn Brewery: "the end user is solely responsible for safety and wear and tear")
export const BURNER_CAVEAT = 'You, the end user, are solely responsible for the safety of this burner and for its wear and tear.';
// ONE warning pop-up, only for Duty Cycle or Hysteresis with an Electronic igniter (no warning with a Pilot)
export const RELIGHT_WARNING = 'Duty Cycle and Hysteresis turn the gas off and on again by themselves, and an Electronic igniter must relight the burner every time. '
  + 'Each relight is a safety risk (gas can flow before the flame lights) and wears out the igniter. A wider Hysteresis Offset, or a longer Duty Cycle, means fewer relights.';
export const relightWarns = (method, el) => ['hysteresis', 'dutyCycle'].includes(method) && !isIntegratedBurner(el) && isElectronic(el);

// The Temperature Probe (OakBarn Brewery: "It controls in Hysteresis and is read only otherwise"; Flame Out keeps watching it in every Method)
export const probeControls = method => method === 'hysteresis';

// A saved Gas Burner in today's words (no old ways before Production; Rule 6.49). Changes el in place; returns true when anything changed.
// - the older Gas Valve Types: Standing Pilot / Millivolt -> Thermocouple combination valve (and Pilot on a thermocouple valve);
//   Electronic Ignition -> Integrated
// - its Igniter and Flame safety -> one .ignition (from its Igniter Device's Type, else its Flame safety)
// - a Heating Element with Gas burner On -> a Gas Burner (DO@Valve_Sgas) on the same Port, its Method kept (PID, Deadband ... -> Hysteresis)
export function burnerToday(el, igniterOf = () => null, pics = BURNER_PICS) {
  if (!el || el.type !== 'digitalOut') return false;
  const before = JSON.stringify(el);
  if (el.subtype === 'element' && el.gasBurner === true) {
    Object.assign(el, { subtype: 'valve', typeCode: 'Valve_Sgas', gasValve: 'solenoid', gasPower: el.gasPower || '12vdc', tap: 'toggle', hideValue: true });
    el.heatMethod = gasMethodOf(el.heatMethod);
    if (pics && (!el.imageOff || /Element/i.test(el.imageOff))) [el.imageOff, el.imageOn] = pics;
    delete el.switchedBy; delete el.pwm; delete el.heaterPlace;
  }
  if (!(el.gasValve || el.typeCode === 'Valve_Sgas')) { delete el.gasBurner; return JSON.stringify(el) !== before; }
  delete el.gasBurner;
  if (!el.gasValve) el.gasValve = 'solenoid';
  if (el.gasValve === 'ignition') { el.burnerKind = 'integrated'; el.gasValve = 'solenoid'; }
  if (OLD_GAS_VALVE[el.gasValve]) { if (!el.ignition) el.ignition = 'pilotTc'; el.gasValve = OLD_GAS_VALVE[el.gasValve]; }
  if (!el.burnerKind) el.burnerKind = 'separate';
  if (!IGNITION_KEYS.includes(el.ignition)) {
    const ig = igniterOf(el.flameIgniter);
    el.ignition = ig ? (ignitionKey(ig.igniter) || 'elec') : el.flameSafety === 'thermocouple' ? 'pilotTc' : el.flameSafety === 'cutoff' ? 'elecCut' : el.flameIgniter ? 'elec' : 'hand';
    if (el.flameSafety === 'cutoff' && el.ignition === 'elec') el.ignition = 'elecCut';
    if (el.flameSafety === 'cutoff' && el.ignition === 'pilot') el.ignition = 'pilotCut';
    if (el.flameSafety === 'thermocouple' && /^pilot/.test(el.ignition)) el.ignition = 'pilotTc';
  }
  el.flameSafety = flameSafetyOf(el);
  el.heatMethod = isIntegratedBurner(el) || el.ignition === 'hand' ? 'onoff' : gasMethodOf(el.heatMethod);      // Hand Lit: Direct only (2026-12-24)
  for (const k of ['pid', 'deadband', 'precise', 'pwm']) delete el['methodSpot_' + k];
  if (isIntegratedBurner(el)) delete el.methodSpot_hysteresis, delete el.methodSpot_dutyCycle;
  return JSON.stringify(el) !== before;
}
// every Gas Burner of a saved Schema's elements (the Brain on load, the Panel on open); true when one changed
export function burnersToday(elements, pics = BURNER_PICS) {
  if (!Array.isArray(elements)) return false;
  const by = n => n ? elements.find(e => e?.name === n) : null;
  let changed = false;
  for (const el of elements) if (burnerToday(el, by, pics)) changed = true;
  return changed;
}

// an Equipment Profile or User Template saved before Rule 6.49 (lib/equipment.js, lib/templates.js): every gas burner in it, at any
// depth, is brought up the same way as a Schema's, when the file is read (new standards everywhere, no old ways kept)
export function burnersDeep(obj, pics = BURNER_PICS) {
  let changed = false;
  const seen = new Set();
  const walk = o => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { if (o.some(x => x?.type === 'digitalOut') && burnersToday(o, pics)) changed = true; o.forEach(walk); return; }
    if (o.type === 'digitalOut' && (o.gasBurner === true || o.gasValve || o.typeCode === 'Valve_Sgas') && burnerToday(o, () => null, pics)) changed = true;
    for (const v of Object.values(o)) walk(v);
  };
  walk(obj);
  return changed;
}
