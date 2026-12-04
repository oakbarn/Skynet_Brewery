// Brewing lists and sums shared by the browser and the Brain (lib/equipment.js and lib/profiles.js import this file too).

// Equipment Profile settings: [key, label, US unit, Metric unit, US default, Metric default]
// (Fritz, 2026-10-20: batch size and top up water belong to the Recipe, boil time and boil off to the Boil Profile,
//  sizes and dead space to each vessel, fermenter trub loss to the fermenter)
export const EQUIP_FIELDS = [
  ['trubChillerLoss', 'System Loss (Trub, Chiller Manifold and Hoses)', 'gal', 'L', 0.5, 2],
  ['coolingShrinkage', 'Cooling shrinkage', '%', '%', 4, 4],
  ['grainAbsorption', 'Grain absorption', 'gal/lb', 'L/kg', 0.12, 1],
  ['brewhouseEfficiency', 'Brewhouse efficiency', '%', '%', 72, 72],
  ['hopUtilization', 'Hop utilization', '%', '%', 100, 100],
  // Strike Offset (Panel Updates entry 14, OakBarn Brewery: "Equipment Profile, not recipe"; "15 is to set a default on a tab based on the
  // Equipment. I have 2 Breweries in esscence. I set one at 10 and the other at 0"): degrees added to the Strike Temperature. A temperature
  // DIFFERENCE, so °F to °C is x 5/9 with no 32 (kept in °C, Rule 2.59). 0 for an All In One (the grain goes into the vessel that heated the water).
  ['strikeOffset', 'Strike offset', '°F', '°C', 0, 0],
  // Maximum Brew Length (OakBarn Brewery, 2026-12-03: "a lot of brewers have only one equipment profile so are limited to a Maximum batch
  // size. Add a field in the Equipment Profile for the Maximum Beer Length and give the warnings based on that"): the biggest batch into
  // the fermenter this equipment brews, kept in liters. Empty = no limit (no warning). A Recipe's Brew Length over it gets one warning on
  // Brew Day, and a new Recipe is brewed on the smallest Tab it fits (Rule 17.25).
  ['maxBatch', 'Maximum Brew Length', 'gal', 'L', null, null],
];
// a temperature difference in °C from a number in the Units given (the Strike offset)
export const deltaC = (v, units) => !Number.isFinite(+v) || v === '' || v === null ? 0 : units === 'Metric' ? +v : +v * 5 / 9;
export const UNIT_SYSTEMS = { US: 'US (gallons, pounds, °F)', Metric: 'Metric (liters, kilograms, °C)' };
export const volUnit = units => units === 'Metric' ? 'L' : 'gal';
export const tempUnit = units => units === 'Metric' ? '°C' : '°F';

// Vessel types and the heat sources each one can have (Fritz, 2026-10-20)
export const HEAT_KINDS = { gas: 'Gas', electric: 'Electric', rims: 'RIMS', herms: 'HERMS', other: 'Other', unheated: 'Unheated' };
export const VESSEL_TYPES = {
  HLT: ['gas', 'electric', 'other'],
  'Brew Kettle': ['gas', 'electric', 'other'],
  'Mash Tun': ['gas', 'electric', 'rims', 'herms', 'other', 'unheated'],
  'All In One': ['electric', 'gas', 'rims', 'other'],      // heats the water, mashes and boils in one vessel (Fritz, 2026-11-07)
  RIMS: ['gas', 'electric', 'other'],
  HERMS: ['gas', 'electric', 'other'],
  Fermenter: [],
  Other: ['gas', 'electric', 'rims', 'other', 'unheated'],
  MLT: ['gas', 'electric', 'rims', 'herms', 'other', 'unheated'],        // older names, kept for vessels made before
  Whirlpool: ['gas', 'electric', 'other', 'unheated'],
};
export const heatKindsFor = vtype => VESSEL_TYPES[vtype] ?? VESSEL_TYPES.Other;
export const REPORT_UNITS = { min: 'Minutes', hr: 'Hours', day: 'Days' };
// what a valve carries (a gas valve can be a heat source)
export const VALVE_SERVICE = { gas: 'Gas', room: 'Room Temperature Liquid', hot: 'High Temperature Liquid (Stainless Steel)' };
export const SPARGE = { fly: 'Fly sparge', batch: 'Batch sparge (with a rest time)', none: 'No sparge (full volume)' };
export const MASH_STEPS = 4;

const n = v => Number.isFinite(+v) ? +v : 0;
const r2 = v => Math.round(v * 100) / 100;

// Brew day volumes, from the batch size back to the pre-boil volume (as BeerSmith does).
// b: { batchSize, topUpKettle, topUpFermenter, fermenterLoss } from the Recipe and fermenter, boilTime and boilOffRate from the
// Boil Profile, trubChillerLoss (System Loss) and coolingShrinkage from the Equipment Profile, kettleVolume from the kettle.
export function brewVolumes(b = {}) {
  const intoFermenter = n(b.batchSize) - n(b.topUpFermenter);
  const shrink = Math.min(Math.max(n(b.coolingShrinkage), 0), 50) / 100;
  const postBoil = (intoFermenter + n(b.trubChillerLoss)) / (1 - shrink);
  const boilOff = n(b.boilOffRate) * n(b.boilTime) / 60;
  const preBoil = postBoil + boilOff - n(b.topUpKettle);
  const bottling = n(b.batchSize) - n(b.fermenterLoss);
  const out = { intoFermenter: r2(intoFermenter), postBoil: r2(postBoil), boilOff: r2(boilOff), preBoil: r2(preBoil), bottling: r2(bottling) };
  const warnings = [];
  if (n(b.kettleVolume) && preBoil > n(b.kettleVolume)) warnings.push(`The pre-boil volume (${out.preBoil}) is more than the kettle holds (${n(b.kettleVolume)}).`);
  if (n(b.fermenterVolume) && n(b.batchSize) > n(b.fermenterVolume)) warnings.push(`The batch (${n(b.batchSize)}) is more than the fermenter holds (${n(b.fermenterVolume)}).`);
  if (intoFermenter <= 0) warnings.push('The batch size must be more than the fermenter top up water.');
  return { ...out, warnings };
}
// the kettle and fermenter of an Equipment Profile (their sizes go into the sums above)
export const firstOfType = (p, ...types) => (p?.equipment || []).find(e => types.includes(e.vtype));

// Three Hop Stands (OakBarn Brewery, 2026-11-13: "3 different Hop Stand and Times Hop Stand High with time, Hop Stand Middle with
// Time and Hop Stand Low with Time"; "Middle 154"; "low around Pitch"; "make BOTH temperature AND time user settable"). The chill
// stops at each stand that has Whirlpool hops, highest first, and the cooling water is off for its time. Kept in °C and minutes.
// Each comes from: the Recipe's own, else its Boil Profile's, else nothing (empty).
// No Defaults (OakBarn Brewery, 2026-11-16, Panel Updates entry 13: "Hop Questions to ask if a Hop is added to a Recipe that is
// Whirlpool. No Defaults. The help can be with the question and what is common"; built 2026-11-19, Rule 17.14): Default settings no
// longer has Hop Stand boxes and Skynet fills in no numbers. The numbers below are only the common ones, shown in the Hover Help.
// Low has no common temperature: it is about the Recipe's pitch temperature.
export const HOP_STANDS = [['High', 'High', (180 - 32) / 1.8, 10], ['Middle', 'Middle', (154 - 32) / 1.8, 20], ['Low', 'Low', null, 30]];
export const PITCH_DEFAULT_C = 20;
const hsNum = v => v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : +v;
// bp: a Boil Profile (hsHighTemp in its own units, hsHighMin); rc: the Recipe (rc.hopStands = { High: { tempC, min } ... }).
// The second argument (Default settings) is no longer read (2026-11-19). Returns [{ key, label, tempC, min }]; null = not answered.
export function hopStands(rc = null, _d = {}, bp = null) {
  const bpC = v => hsNum(v) === null ? null : bp?.units === 'Metric' ? +v : Math.round((+v - 32) / 1.8 * 100) / 100;
  return HOP_STANDS.map(([key, label]) => {
    const own = rc?.hopStands?.[key] || {};
    const t = hsNum(own.tempC) ?? bpC(bp?.[`hs${key}Temp`]);
    const m = hsNum(own.min) ?? hsNum(bp?.[`hs${key}Min`]);
    return { key, label, tempC: t ?? null, min: m ?? null };
  });
}
// a stand the chill stops at: both its temperature and its time answered
export const standReady = s => !!s && s.tempC !== null && s.min !== null;
// the stand a temperature is nearest to (stands with no temperature are left out)
export const nearestStand = (tempC, stands) => { const st = stands.filter(s => s.tempC !== null); return st.length ? st.reduce((a, s) => Math.abs(s.tempC - tempC) < Math.abs(a.tempC - tempC) ? s : a, st[0]).key : standByTemp(tempC); };
// the stand a whirlpool temperature fits (an imported whirlpool hop with its own temperature goes there, 2026-11-19):
// High at 170 °F (76.7 °C) and above, Middle from 140 °F (60 °C), Low below that
export const standByTemp = tempC => tempC >= (170 - 32) / 1.8 ? 'High' : tempC >= (140 - 32) / 1.8 ? 'Middle' : 'Low';
// the stand of a Whirlpool hop: its own pick, else the one its temperature fits, else '' (not picked yet: no Defaults, 2026-11-19)
export const standOf = (hop, _stands) => HOP_STANDS.some(([k]) => k === hop.stand) ? hop.stand : hsNum(hop.wpTempC) !== null ? standByTemp(+hop.wpTempC) : '';
