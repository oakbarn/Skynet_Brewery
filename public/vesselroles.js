// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Skynet vessel roles (OakBarn Brewery, 2026-12-21, Rule 1.18; thread "Add Extract and All in One paths to Brew Day"): "we assign the Mash,
// HLT and Brew Kettle to the position with a number at the end"; "skn_Brew~Kettle_1 ... if there was more than a single Brew Kettle, the
// second one became skn_Brew~Kettle_2"; "there needs to be branches in the Brew Process for how Burners are lit and whether Skynet
// controlled or Manual and take the appropriate Section and skip any that do not apply for any vessels". He picked A: the roles are read
// while the Process runs, so ONE Brew Day Process fits any brewery and a vessel change needs no new build.
//
// skn_HLT_1, skn_Mash~Tun_1, skn_Brew~Kettle_1 (then _2, _3 ...) are the vessels with that General Type (vtype), numbered in the order
// they are on the Tabs. An All in One is all three _1 (one pot does every job). A Process reads:
//   .heat     how it is heated: Electric, Gas Integrated, Gas Electronic, Gas Pilot, Gas Hand Lit, Manual (it heats itself, set by
//             hand: a Brewzilla, a DigiBoil, a Grainfather ...), or None (not heated, or no such vessel)
//   .control  Skynet (its heater is on an Interface Port), Manual (a person heats it), or None (not heated, or no such vessel)
//   .label    its Label on the Tab ("" when there is none)
//   .temp     its temperature probe's reading (NULL when it has no probe)
//   .grain    what holds its grain, in Brew Day words: "BIAB bag", "malt pipe" or "grain basket" (an All in One's Grain Holder,
//             Rule 5.52; a Bag is BIAB, OakBarn Brewery 2026-12-24: "Lift and Drain the BIAB Bag versus Drain the Malt Pipe").
//             Not set: "grain basket", the words the Brew Day always had. None: "none" (the grain is loose in it: no lift or drain step)
//   .panel    where its temperature is read and set, in Brew Day words (OakBarn Brewery, 2026-12-24: "the Text says change either by the Rapt
//             App or on the Brewzilla Control Panel versus set on the All in One Control Panel"): "the RAPT App or the BrewZilla Control
//             Panel" (a Gen 4), "the Brewzilla 65 L screen" (a Gen 3 or DigiBoil), "the Grainfather Control Panel" (any other All in One),
//             "its temperature controller" (a Separate controller), "your thermometer" (nothing to read it on)
// and sets:
//   .setpoint = 66     its heater's Setpoint; no heater on a Port: a pop-up asks a person to set it (a Brewzilla or DigiBoil says which
//                      button, Rule 5.39; any other vessel names itself: "Set the strike temperature on your Grainfather")
//   .heater = on       its heater on or off, the same way (a gas burner lights as it always does, Rule 2.75)
//   .spigot = open     its Spigot (or .pumpOut, its Pump out valve): the valve built into it (a hand valve asks), else a person is asked
//                      when the Outlet is ticked, else the line is skipped (Rule 5.52)
//   .boil = on         the boil is reached (a vessel with no Boil Probe, set by hand): an All in One's Boil switches from now on
//   .pump = on         an All in One's own pump, by hand; an External pump (Rule 5.52) picked in its Properties: a pump on a Port is turned
//                      On and Off by Skynet, a Manual Pump Widget or none picked asks a person ("Turn the pump beside your BrewZilla ON.")
// skn_All_In_One is true when one vessel is the Brew Kettle and the Mash Tun (an All in One).
// Pure functions: used by the Brain (lib/engine.js) and the Process editor's words.

import { isBurnerDev } from './heatmethod.js';
import { igniterKind } from './gasburner.js';
import { isAppliance, APPLIANCES } from './appliance.js';
import { isPortPump, isHandPump } from './aio.js';

// [the name's role word, the vtype it means]
export const ROLES = [['HLT', 'HLT'], ['Mash~Tun', 'Mash Tun'], ['Brew~Kettle', 'Brew Kettle']];
export const ROLE_PROPS = ['heat', 'control', 'label', 'temp', 'setpoint', 'heater', 'pump', 'safeVolume', 'grain', 'panel', 'spigot', 'pumpOut', 'boil', 'fermRow', 'fillRow', 'hose', 'pushRow'];
export const ROLE_READ_ONLY = ['heat', 'control', 'label', 'temp', 'safeVolume', 'grain', 'panel', 'fermRow', 'fillRow', 'hose', 'pushRow'];
export const HEAT_WORDS = ['Electric', 'Gas Integrated', 'Gas Electronic', 'Gas Pilot', 'Gas Hand Lit', 'Manual', 'None'];
const RX = /^skn_(HLT|Mash~Tun|Brew~Kettle)_(\d+)$/i;
export const isAioType = t => /^all\s*in\s*one$/i.test(String(t ?? '').trim());
// a BIAB vessel (OakBarn Brewery, 2026-12-27, its own General Type): like an All in One it does all three jobs, and its grain is in a Bag
export const isBiabType = t => /^biab$/i.test(String(t ?? '').trim());
const isOneVesselType = t => isAioType(t) || isBiabType(t);
export const AIO_NAME = 'skn_All_In_One';
export const isAioName = n => String(n ?? '').toLowerCase() === AIO_NAME.toLowerCase();

// skn_Brew~Kettle_2 -> { role: 'Brew~Kettle', vtype: 'Brew Kettle', n: 2, name: 'skn_Brew~Kettle_2' }; anything else -> null
export function roleOf(name) {
  const m = RX.exec(String(name ?? '').trim());
  if (!m || +m[2] < 1) return null;
  const r = ROLES.find(([w]) => w.toLowerCase() === m[1].toLowerCase());
  return { role: r[0], vtype: r[1], n: +m[2], name: `skn_${r[0]}_${+m[2]}` };
}
export const isRoleName = n => !!roleOf(n);

const vesselsOf = cfg => (cfg?.graphics || []).filter(g => g?.kind === 'vessel');
// the vessels with that role, in Tab order (an All in One counts for all three)
export function roleVessels(cfg, vtype) {
  return vesselsOf(cfg).filter(v => v.vtype === vtype || isOneVesselType(v.vtype));
}
export function roleVessel(cfg, name) {
  const r = roleOf(name);
  return r ? roleVessels(cfg, r.vtype)[r.n - 1] || null : null;
}
export const allInOne = cfg => vesselsOf(cfg).some(v => isOneVesselType(v.vtype));

const HEAT_TYPES = ['pid', 'hysteresis', 'dutyCycle', 'deadband'];
const isElectric = e => e?.type === 'digitalOut' && e.subtype === 'element' || HEAT_TYPES.includes(e?.type);
// the Devices built into a vessel
const builtIn = (cfg, v) => (cfg?.elements || []).filter(e => e && v && e.integratedIn === v.id);
// its heater: a hand-set appliance (Brewzilla, DigiBoil), a Gas Burner, or a Heating Element built into it
export function roleHeater(cfg, v) {
  const els = builtIn(cfg, v);
  return els.find(e => e.type === 'manual' && isAppliance(e.appliance)) || els.find(isBurnerDev) || els.find(isElectric) || null;
}
export const roleProbe = (cfg, v) => builtIn(cfg, v).find(e => e.type === 'temperature') || null;

const GAS_WORDS = { integrated: 'Gas Integrated', electronic: 'Gas Electronic', pilot: 'Gas Pilot', hand: 'Gas Hand Lit' };
// .heat: how the vessel is heated
export function heatOf(cfg, v) {
  if (!v) return 'None';
  const h = roleHeater(cfg, v);
  if (h?.type === 'manual') return 'Manual';
  if (h && isBurnerDev(h)) return GAS_WORDS[igniterKind(h)] || 'Gas Electronic';
  if (h) return 'Electric';
  // an All in One with no heater on a Port heats itself, set by hand
  return isAioType(v.vtype) || isAppliance(v.appliance) ? 'Manual' : 'None';
}
// .control: Skynet when its heater is on an Interface Port, Manual when a person heats it
export function controlOf(cfg, v) {
  if (!v || heatOf(cfg, v) === 'None') return 'None';
  const h = roleHeater(cfg, v);
  return h && h.type !== 'manual' ? 'Skynet' : 'Manual';
}
// skn_Mash~Tun_1.panel: where its temperature is read and set (Rule 5.52)
export function panelOf(cfg, v) {
  if (!v) return 'your thermometer';
  const h = roleHeater(cfg, v), who = modelOf(cfg, v);
  if (h?.type === 'manual' && APPLIANCES[h.appliance]?.rapt) return `the RAPT App or the ${who} Control Panel`;
  if (h?.type === 'manual') return `the ${who} screen`;
  if (v.aioController === 'separate') return 'its temperature controller';
  if (isAioType(v.vtype) && heatOf(cfg, v) === 'Manual') return `the ${who} Control Panel`;
  return 'your thermometer';
}
// skn_Mash~Tun_1.spigot / .pumpOut: the valve built into it, or null
export const OUTLET_OF = { spigot: ['av:spigot', 'aioSpigot', 'Spigot'], pumpout: ['av:pumpOut', 'aioPumpOut', 'Pump out valve'] };
export const roleOutlet = (cfg, v, p) => (cfg?.elements || []).find(e => v && e?.integratedIn === v.id && e.integratedAs === OUTLET_OF[p]?.[0]) || null;
// skn_Mash~Tun_1.grain: the Grain Holder's words (Rule 5.52)
export const GRAIN_WORDS = { bag: 'BIAB bag', maltPipe: 'malt pipe', basket: 'grain basket' };
export const grainOf = v => v?.aioGrain === 'none' ? 'none' : GRAIN_WORDS[v?.aioGrain] || (isBiabType(v?.vtype) ? GRAIN_WORDS.bag : GRAIN_WORDS.basket);
export const labelOf = v => v ? String(v.label || v.name || '') : '';
// the model words for a hand ask: the appliance's own name, else the vessel's Label
export const modelOf = (cfg, v) => { const h = roleHeater(cfg, v); return h?.type === 'manual' && APPLIANCES[h.appliance] ? (v?.label || APPLIANCES[h.appliance].name) : labelOf(v) || 'vessel'; };

// an All in One's External pump (Rule 5.52; OakBarn Brewery, 2026-12-24: "Could have a Manual or automatic pump"): the pump Device
// on a Port (Skynet runs it) or the Manual Pump Widget picked as its "Pump run by", or null (by hand, nothing picked)
export function rolePump(cfg, v) {
  if (v?.aioPump !== 'external' || !v.aioPumpDev) return null;
  const e = (cfg?.elements || []).find(x => x?.name === v.aioPumpDev);
  return isPortPump(e) || isHandPump(e) ? e : null;
}
// what a pop-up asks when nothing on a Port can do it (the generic step, OakBarn Brewery: "all other would have a Step that says Strike
// Temperature Set on your Grainfather")
export function roleAsk(who, prop, value, shownTemp) {
  const p = String(prop).toLowerCase();
  if (p === 'setpoint') return `Set the temperature on your ${who} to ${shownTemp}.`;
  if (p === 'pump') return `Turn the pump on your ${who} ${value ? 'ON' : 'OFF'}.`;
  if (p === 'pumpbeside') return `Turn the pump beside your ${who} ${value ? 'ON' : 'OFF'}.`;
  return value ? `Turn the heat on your ${who} ON.` : `Turn the heat on your ${who} OFF.`;
}
// the hand-set props an appliance's .heater = on / off turns (Brewzilla: power, both heaters, Run; DigiBoil: power and heater)
export function applianceHeatProps(app, on) {
  const a = APPLIANCES[app]; if (!a) return [];
  const sw = a.switches.map(([k]) => k).filter(k => /^heat\d*$/.test(k) && k !== 'heat3');
  if (!on) return sw;
  return [...(a.switches.some(([k]) => k === 'power') || a.screen.onOff ? ['power'] : []), ...sw, ...(a.screen.run ? ['run'] : [])];
}
