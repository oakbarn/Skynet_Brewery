// The Standard Skynet Brew Process (Fritz, 2026-10-30; the list changed 2026-11-07, Rule 16.1): a brew day is a list of
// premade major steps (PreBrew, Heat Strike, Strike, Mash, Boil, Whirlpool and Chill, Chill, Transfer to Fermentor, Clean,
// Ferment; 2026-12-20: Clean is the last step of the Hot Side, and Ferment ends with its own Clean of the fermentor). The list can grow or shrink later: add a step to MAJOR_STEPS and its Skynet Process Template. Each step uses one
// Process Template, or is skipped:
//  - Skynet Process Templates come with Skynet (templates/process/<Step>/Skynet_*.txt) and are never changed by a user.
//  - User Process Templates are a user's own (config/process_templates/<Step>/<Name>.txt), most often a copy of a Skynet one.
// "Build the Brew Day" turns the picked Templates into Flow Processes, Brew_1_PreBrew, Brew_2_Heat_Strike ... (numbered
// over the steps used), each one starting the next. The brewer only picks which Device does each job (the Template's
// fields); nobody has to write code.
//
// A Template is a Process with a few build lines that never reach the Process:
//   {{HLT_Heater}}            the Device picked for that field on ☰ Menu > Brew Process
//   @if HLT_Heater ... @else ... @end      lines used only when that field has a Device picked (or not)
//   @each_mash_step ... @end  the lines once per possible mash step, {{n}} = 1, 2, 3 ...
// Recipe values (skn_rcp_Strike_Temp, skn_rcp_Boil_Time ...) are read when the Process runs, so a new Recipe needs no new build.
import { SALT_FIELDS, saltFieldValues, waterPlan } from '../public/waterbuild.js';
import fs from 'node:fs';
import { isBurnerDev, SKIP_JOB, NO_SKIP_JOBS } from '../public/heatmethod.js';
export { SKIP_JOB, NO_SKIP_JOBS };
import path from 'node:path';
import { TimeVal } from './values.js';
import { skynetConstant, skynetFunction } from '../public/skconst.js';
import { HOP_STANDS, hopStands, standOf, standReady } from '../public/brewcalc.js';
import { PUSH_L, blendWater, WATER_FIELDS, waterFieldValues, WATER_TARGET_FIELDS, targetWater, targetFieldValues, RECIPE_FIELDS as SKYNET_FIELDS, HOP_FIELDS, GRAIN_FIELDS, FERMENTABLE_FIELDS, ADJUNCT_FIELDS, YEAST_FIELDS, lineFieldEmpty, recipeFieldValues, recipeTotals, expectedGravity, lTo, kgTo, cTo, ratioTo, fToC, RECIPE_DEFAULTS, NEW_RECIPE, hopSchedule } from '../public/recipecalc.js';

// skip: true = left out until the brewer picks a Template for it. Whirlpool and Chill and Chill are two ways to do the same
// job: a Brew Day uses one of them (Chill to start).
export const MAJOR_STEPS = [
  { key: 'PreBrew', title: 'PreBrew', about: 'Load or check the Recipe, pumps off and every valve closed, the equipment checked and locked' },
  { key: 'Heat_Strike', title: 'Heat Strike', about: 'Fill the Hot Liquor Tank and heat the strike water' },
  { key: 'Strike', title: 'Strike', about: 'Strike water into the mash tun, then the grain (dough in)' },
  { key: 'Mash', title: 'Mash', about: 'Every mash step of the Recipe, the mash out and the sparge' },
  { key: 'Boil', title: 'Boil', about: 'Up to the boil, then the boil timer for the Recipe\'s boil time' },
  { key: 'Whirlpool_and_Chill', title: 'Whirlpool and Chill', about: 'Whirlpool the hot wort and chill it while it spins (a hop stand for the Whirlpool hops), then let the trub settle. Use this or Chill', skip: true },
  { key: 'Chill', title: 'Chill', about: 'Chill the wort to pitching temperature (a hop stand for the Whirlpool hops). Use this or Whirlpool and Chill' },
  { key: 'Transfer_to_Fermentor', title: 'Transfer to Fermentor', about: 'Move the wort into the fermentor, take a gravity reading, aerate, pitch the yeast and put the airlock on' },
  { key: 'Clean', title: 'Clean', about: 'Rinse, clean and rinse the brewery, then leave it ready for next time (the last step of the Hot Side)' },
];
// steps that were renamed or split (2026-11-07): old key -> new key
export const SKIP = '';
// the steps a Brew Process uses (a step set to SKIP is left out), and their Process names
export const usedSteps = setup => MAJOR_STEPS.filter(s => setup.templates[s.key] !== SKIP);
export const brewNames = setup => usedSteps(setup).map((s, i) => `Brew_${i + 1}_${s.key}`);
export const isBrewName = n => /^Brew_\d+_[A-Za-z_]+$/.test(String(n));
export const MAX_MASH_STEPS = 8;

// The jobs a Template can ask a Device for. Only Devices and Widgets of the listed types can be picked for a field.
const HEATERS = ['pid', 'hysteresis', 'dutyCycle', 'deadband'];
export const FIELDS = {
  HLT_Heater: { title: 'Hot Liquor Tank heater', types: HEATERS },
  HLT_Probe: { title: 'Hot Liquor Tank temperature probe', types: ['temperature'] },
  Mash_Heater: { title: 'Mash heater (RIMS, HERMS or direct fire)', types: HEATERS },
  Mash_Probe: { title: 'Mash temperature probe', types: ['temperature'] },
  // a HERMS (OakBarn Brewery, 2026-12-29, way A): the HLT heater heats the mash by this probe on the coil's wort out, only while the mash pump runs
  HERMS_Probe: { title: 'HERMS coil wort out probe (the HLT heater heats the mash by it)', types: ['temperature'] },
  // an External HERMS (OakBarn Brewery, 2026-12-31: a Counterflow on the Manifold, "The Hot water from the HLT runs through the outer tube while the
  // wort goes through the inner tube"; it is moved by the "HLT Pump"): the pump that moves the HLT water through it during the mash
  HERMS_Bath_Pump: { title: 'HERMS Bath pump: moves the HLT water through an External HERMS during the mash (the HLT Pump most often)', types: ['digitalOut'] },
  Mash_Pump: { title: 'Mash recirculation pump', types: ['digitalOut'], subtype: 'pump' },
  Mash_Timer: { title: 'Mash timer', types: ['timer'] },
  // fly sparge (OakBarn Brewery, 2026-12-20: "Use both 2 pump and Float. That is where a wort grant would also be handy"): the sparge water
  // in from the Hot Liquor Tank (a pump or a valve), the mash tun float, the wort out to the kettle, and the Wort Grant float
  Sparge_Pump: { title: 'Fly sparge: pump or valve for the sparge water into the mash tun', types: ['digitalOut'] },
  Sparge_Float: { title: 'Fly sparge: mash tun float (made = water high enough)', types: ['digitalIn'] },
  Wort_Pump: { title: 'Fly sparge: pump for the wort to the boil kettle', types: ['digitalOut'], subtype: 'pump' },
  Grant_Float: { title: 'Fly sparge: Wort Grant float (made = wort in the Grant)', types: ['digitalIn'] },
  // the fly sparge flow meters (OakBarn Brewery, 2026-12-23: "Stop the Lauter for a Fly Sparge", Rule 16.23): Low Flow, Light the Boil Kettle, Stop the Lauter
  Wort_Flow: { title: 'Fly sparge: flow meter on the wort to the boil kettle', types: ['flowMeter'] },
  Sparge_Flow: { title: 'Fly sparge: flow meter on the sparge water into the mash tun', types: ['flowMeter'] },
  Boil_Heater: { title: 'Boil kettle heater', types: HEATERS },
  Boil_Probe: { title: 'Boil kettle temperature probe', types: ['temperature'] },
  Boil_Timer: { title: 'Boil timer (hop alerts run on it)', types: ['timer'] },
  Chill_Pump: { title: 'Pump through the chiller', types: ['digitalOut'], subtype: 'pump' },
  Wort_Probe: { title: 'Chilled wort temperature probe', types: ['temperature'] },
  Chill_Water: { title: 'Chiller cooling water (valve or relay)', types: ['digitalOut'] },
  Hop_Infuser_Valve: { title: 'Valve that sends the wort through the Hop Infuser', types: ['digitalOut'], subtype: 'valve' },
  Whirlpool_Pump: { title: 'Whirlpool pump (boil kettle)', types: ['digitalOut'], subtype: 'pump' },
  Transfer_Pump: { title: 'Pump to the fermentor', types: ['digitalOut'], subtype: 'pump' },
  Clean_Pump: { title: 'Cleaning pump', types: ['digitalOut'], subtype: 'pump' },
};
// a heater job also takes a Heating Element (a digitalOut Element, its heating method picked on it, Rule 6.19)
export const fieldFits = (f, el) => !!el && !!FIELDS[f] && ((FIELDS[f].types.includes(el.type) && (!FIELDS[f].subtype || el.subtype === FIELDS[f].subtype))
  || (FIELDS[f].types === HEATERS && el.type === 'digitalOut' && el.subtype === 'element')
  // a Gas Burner's Gas Valve is its vessel's heater (2026-12-24, his 6.8 picture: the HLT heater was "by hand" with HLT GAS Cntl on a Port);
  // a Hand Lit one opens only after the brewer confirms the lighter (Rule 6.57)
  || (FIELDS[f].types === HEATERS && isBurnerDev(el)));

// ---- Recipe values in a Process: skn_rcp_ names, read only. They come from the loaded Recipe (config.recipe, the Recipe
// Tab), and while none is loaded from the ☰ Menu > Default tab: its Mash Profile, Boil Profile and brewing defaults.
export const RECIPE_FIELDS = {
  skn_rcp_Loaded: 'true when a Recipe is loaded',
  skn_rcp_Name: 'the Recipe name',
  skn_rcp_Batch_Volume: 'batch size into the fermentor',
  skn_rcp_Boil_Volume: 'volume at the start of the boil',
  skn_rcp_Total_Grain_Weight: 'all the grain together',
  skn_rcp_Strike_Temp: 'strike water temperature',
  skn_rcp_Strike_Volume: 'strike water volume',
  skn_rcp_Mash_Steps: 'how many mash steps',
  skn_rcp_Mash_Out_Temp: 'mash out temperature (0 = no mash out)',
  skn_rcp_Sparge_Temp: 'sparge water temperature',
  skn_rcp_Boil_Time: 'boil time (hh:mm:ss)',
  skn_rcp_Boil_Start_Temp: 'temperature the boil counts as started',
  skn_rcp_Push_Volume: 'water from the HLT that pushes the wort left in the Manifold into the Boil Kettle after the last runnings (Default settings; 0 = no push)',
  skn_rcp_Hop_Stand: 'true when the Recipe has Whirlpool (aroma) hops in a Hop Stand with its temperature and time: the chill stops for it',
  ...Object.fromEntries(HOP_STANDS.flatMap(([k]) => [[`skn_rcp_Hop_Stand_${k}`, `true when Hop Stand ${k} has Whirlpool hops: the chill stops there`],
    [`skn_rcp_Hop_Stand_${k}_Temp`, `Hop Stand ${k} temperature: the chill stops here and its Whirlpool hops go in`],
    [`skn_rcp_Hop_Stand_${k}_Minutes`, `how long Hop Stand ${k} holds, cooling water off`]])),
  // the hops that go in outside the boil, as one line of text for a message ("28 g Magnum, 1 oz Cascade"); empty when none.
  // Each hop keeps its own unit (Rule 2.59). The boil and Whirlpool alerts themselves come from start_hop_alerts (Rule 17.4).
  skn_rcp_Mash_Hops: 'the Top of Mash hops, as text for a message',
  skn_rcp_First_Wort_Hops: 'the 1st Wort hops, as text for a message',
  skn_rcp_Whirlpool_Hops: 'the Whirlpool hops, as text for a message',
  skn_rcp_Dry_Hops: 'the Dry Hop and Secondary hops, as text for a message',
  skn_rcp_Hop_Infuser: 'true when a Whirlpool hop goes through the Hop Infuser (Hop Rocket on the Hops tab)',
  skn_rcp_Ferment_Temp: 'fermentation (and pitching) temperature',
  skn_rcp_Yeast_Name: 'the yeast',
  skn_rcp_Temp_Units: '°F or °C (the panel\'s units)',
  skn_rcp_Volume_Units: 'gal or L',
  skn_rcp_Weight_Units: 'lb or kg',
  // the Waters tab: the picked Water Profile's minerals after the distilled cut (0 when none is picked)
  ...Object.fromEntries(WATER_FIELDS.map(([k, what]) => [k, what])),
  // the Target water (Rule 17.28): its minerals (Tap Water when none is picked)
  ...Object.fromEntries(WATER_TARGET_FIELDS.map(([k, what]) => [k, what])),
  // the salts Skynet works out for a Target that is not Tap Water (grams for the strike + sparge water)
  ...Object.fromEntries(SALT_FIELDS.map(([k, what]) => [k, what])),
  skn_rcp_Water_Built: 'Waters: true when the Brew Day builds the Target water at Set Waters (the tap water fill of the HLT is skipped)',
  // every Skynet_Field on the Recipe tab can be read too (public/recipecalc.js)
  ...Object.fromEntries(SKYNET_FIELDS.filter(([k]) => !/^skn_rcp_(Name|Batch_Volume|Boil_Volume|Total_Grain_Weight|Strike_Temp|Strike_Volume|Sparge_Temp)$/.test(k)).map(([k, what]) => [k, what])),
};
const MASH_STEP_FIELD = /^skn_rcp_Mash_Step_(\d+)_(Name|Temp|Time)$/i;
export const isRecipeName = n => /^skn_rcp_/i.test(String(n));
const recipeKey = n => Object.keys(RECIPE_FIELDS).find(k => k.toLowerCase() === String(n).toLowerCase());
// the lines of the Hops, Grain, Fermentable, Adjuncts and Yeast tabs: skn_rcp_Hop_Count, skn_rcp_Hop_1_Name, skn_rcp_Grain_1_Name ... (no limit)
export const isKnownRecipeName = n => !!recipeKey(n) || MASH_STEP_FIELD.test(String(n)) || lineFieldEmpty(n) !== undefined;
export const recipeNames = () => [...Object.keys(RECIPE_FIELDS), ...['Name', 'Temp', 'Time'].map(k => `skn_rcp_Mash_Step_1_${k}`),
  'skn_rcp_Hop_Count', ...HOP_FIELDS.map(([k]) => `skn_rcp_Hop_1_${k}`), 'skn_rcp_Grain_Count', ...GRAIN_FIELDS.map(([k]) => `skn_rcp_Grain_1_${k}`),
  'skn_rcp_Fermentable_Count', ...FERMENTABLE_FIELDS.map(([k]) => `skn_rcp_Fermentable_1_${k}`), 'skn_rcp_Adjunct_Count', ...ADJUNCT_FIELDS.map(([k]) => `skn_rcp_Adjunct_1_${k}`),
  'skn_rcp_Yeast_Count', ...YEAST_FIELDS.map(([k]) => `skn_rcp_Yeast_1_${k}`)];

const num = v => Number.isFinite(+v) && v !== '' && v !== null ? +v : null;
const minutes = m => new TimeVal((num(m) ?? 0) * 60);
// Panel Update 12, item 3 (OakBarn Brewery, 2026-11-23: "Add Comment at top comment Block Second Line after Process Name"): his words,
// the second line of every Process (the same line as newProcessText in public/app.js and every sample Process)
export const RISK_LINE = '// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.';
// Strike water temperature (Palmer): T = (k / R) x (mash temperature - grain temperature) + mash temperature,
// k = 0.2 with R in quarts per pound (°F), 0.41 with R in liters per kilogram (°C)
export function strikeTemp(mashTemp, grainTemp, ratio, metric) {
  if (num(mashTemp) === null || !(num(ratio) > 0)) return null;
  const t = ((metric ? 0.41 : 0.2) / ratio) * (mashTemp - (num(grainTemp) ?? (metric ? 20 : 68))) + +mashTemp;
  return Math.round(t * 10) / 10;
}

// every skn_rcp_ value, in the panel's units. profiles = { mash: [...], boil: [...] } (lib/profiles.js lists)
// The Recipe is the Skynet Recipe (lib/recipe.js: kg, L and °C); with none loaded, the Default tab's profiles and defaults.
// kept (what a Process reads, Rule 2.59; OakBarn Brewery, 2026-11-20, picked "Metric inside, Units in messages": "it follows the
// Rule"): the numbers are metric (°C, L, kg, L/kg) whatever Units says, so a setpoint or a wait on a probe is right in US too. The
// _Units words still name the Units, because a message shows the number in the Units (recipeShow, lib/engine.js). Recipe items in
// their own unit (a hop's oz or g, a fermentable's Measurement, an adjunct such as Irish Moss or Yeast Nutrient, a yeast's Packs)
// are never turned: they are only for the brewer to read.
// The Brew Day water plan of the loaded Recipe (Rule 17.28 pt 6; public/waterbuild.js waterPlan), or null with a Tap Water Target
export function recipeWaterPlan(config = {}, waterList = []) {
  const r = config.recipe && typeof config.recipe === 'object' ? config.recipe : null;
  if (!r?.waterTarget) return null;
  const your = (waterList || []).find(x => x.id === r.waterProfile) ?? (waterList || []).find(x => x.tap) ?? null;
  return waterPlan(config.graphics, r, { your, target: targetWater(r, waterList || []), transfers: config.transfers });
}
export function recipeValues(config = {}, profiles = {}, { kept = false } = {}) {
  const d0 = { ...NEW_RECIPE, ...(config.brewDefaults || {}) }, shownMetric = d0.units === 'Metric';
  const d = kept ? { ...d0, units: 'Metric' } : d0, metric = d.units === 'Metric';
  const r = config.recipe && typeof config.recipe === 'object' ? config.recipe : null;
  const u = { volumeUnit: metric ? 'L' : 'gal', grainUnit: metric ? 'kg' : 'lb', tempUnit: metric ? 'C' : 'F', ratioUnit: metric ? 'L/kg' : 'qt/lb' };
  const pick = (list, id) => (list || []).find(x => x.id === id) || null;
  const r2 = v => v === null || v === undefined ? null : Math.round(v * 100) / 100;
  // a Mash Profile keeps its own units: its temperatures turn into the panel's
  const profTemp = (p, v) => num(v) === null ? null : p.units === 'Metric' ? r2(cTo(+v, u.tempUnit)) : r2(cTo(fToC(+v), u.tempUnit));
  const mp = pick(profiles.mash, r ? r.mashProfile : d.mashProfile);
  const dmp = pick(profiles.mash, d.mashProfile);      // the Default settings Mash Profile: what a Recipe leaves out comes from it
  const steps = (mp ? mp.steps.map(s => ({ name: s.name, temp: profTemp(mp, s.temp), time: num(s.time) }))
    : (r?.mash?.steps || []).filter(s => !/mash ?out/i.test(s.name)).map(s => ({ name: s.name, temp: r2(cTo(s.tempC, u.tempUnit)), time: num(s.min) })))
    .filter(s => s.temp !== null).slice(0, MAX_MASH_STEPS);
  const out_ = (r?.mash?.steps || []).find(s => /mash ?out/i.test(s.name));
  const boil = r ? { boilTime: r.boilTime } : pick(profiles.boil, d.boilProfile) || {};
  const tt = r ? recipeTotals(r, d, mp) : null;
  const wps = (r?.ingredients?.hops || []).filter(h => h.use === 'whirlpool');
  const stands = hopStands(r, d, pick(profiles.boil, r?.boilProfile || d.boilProfile));
  const ratio = ratioTo(r ? r.waterToGrain : num(d.waterToGrain) ?? 2.6, u.ratioUnit);     // the Default tab keeps it in L/kg
  const grain = r ? r2(kgTo(r.grainKg ?? tt.grainKg, u.grainUnit)) : 0;
  const out = {
    // no Recipe loaded: every Recipe tab name still reads, as 0 or empty, so a Process never stops on one (Brew Day, 2026-11-25:
    // skn_rcp_Whirlpool_Minutes stopped BrewDay_Flow at the Whirlpool with no Recipe loaded)
    ...recipeFieldValues(r ? { ...r, expectedSG: expectedGravity(r, profiles.eff) } : null, { units: d.units, eff: profiles.eff }),      // Rule 17.13: the Brew on Tab's Efficiency as it is now
    skn_rcp_Loaded: !!r,
    skn_rcp_Name: String(r?.name ?? ''),
    skn_rcp_Batch_Volume: r2(lTo(r ? r.volumes?.batchLiters : num(d.batchL) ?? NEW_RECIPE.batchL, u.volumeUnit)) ?? 0,
    skn_rcp_Boil_Volume: r2(lTo(r?.volumes?.boilLiters, u.volumeUnit)) ?? 0,
    skn_rcp_Total_Grain_Weight: grain || 0,
    skn_rcp_Strike_Temp: r2(cTo(r?.strikeTempC ?? tt?.strikeC, u.tempUnit)) ?? strikeTemp(steps[0]?.temp, r2(cTo(r ? r.grainTempC : RECIPE_DEFAULTS.grainTempC, u.tempUnit)), ratio, metric) ?? 0,
    skn_rcp_Strike_Volume: r2(lTo(r?.strikeLiters ?? tt?.strikeL, u.volumeUnit)) ?? 0,
    skn_rcp_Mash_Steps: steps.length,
    skn_rcp_Mash_Out_Temp: mp ? profTemp(mp, mp.mashOutTemp) ?? 0 : r2(cTo(out_?.tempC, u.tempUnit)) ?? 0,
    // the Recipe's own, else its Mash Profile's, else the Default settings Mash Profile's (Rule 2.42): never 0, which set the HLT to
    // 32 °F after strike when an imported Recipe had no sparge temperature (3 Vessel sample video, 2026-11-29)
    skn_rcp_Sparge_Temp: r?.spargeTempC !== null && r?.spargeTempC !== undefined ? r2(cTo(r.spargeTempC, u.tempUnit))
      : (mp ? profTemp(mp, mp.spargeTemp) : null) ?? (dmp ? profTemp(dmp, dmp.spargeTemp) : null) ?? 0,
    skn_rcp_Boil_Time: minutes(boil.boilTime ?? 60),
    // the Manifold push (Rule 17.32): Default settings Manifold Push Water, kept in litres; not set = 1 L
    skn_rcp_Push_Volume: r2(lTo(num(d.pushL) ?? PUSH_L, u.volumeUnit)) ?? 0,
    skn_rcp_Boil_Start_Temp: num(d.boilStartTempC) !== null ? r2(cTo(+d.boilStartTempC, u.tempUnit)) : (metric ? 99 : 210),      // kept in °C (Rule 2.59)
    // the Hop Stands (Fritz, 2026-11-07; three of them 2026-11-13): Whirlpool hops are dropped when the chill reaches their stand's
    // temperature, then the cooling water is off for that stand's time. Each stand: the Recipe's own, else its Boil Profile's,
    // else empty: no Defaults (Panel Updates entry 13, 2026-11-19). A stand with no temperature or time is not stopped at (the hop's
    // dialog gave one warning); its Temp and Minutes read 0.
    skn_rcp_Hop_Stand: stands.some(s => standReady(s) && wps.some(h => standOf(h, stands) === s.key)),
    skn_rcp_Hop_Infuser: wps.some(h => !!h.hopRocket),
    ...hopTexts(r, d0, pick(profiles.boil, r?.boilProfile || d.boilProfile)),
    ...Object.fromEntries(stands.flatMap(s => [[`skn_rcp_Hop_Stand_${s.key}`, standReady(s) && wps.some(h => standOf(h, stands) === s.key)],
      [`skn_rcp_Hop_Stand_${s.key}_Temp`, s.tempC === null ? 0 : r2(cTo(s.tempC, u.tempUnit))], [`skn_rcp_Hop_Stand_${s.key}_Minutes`, s.min ?? 0]])),
    skn_rcp_Ferment_Temp: r2(cTo(r?.pitchTempC, u.tempUnit)) ?? (num(d.fermentTempC) !== null ? r2(cTo(+d.fermentTempC, u.tempUnit)) : null) ?? (metric ? 19 : 66),
    skn_rcp_Yeast_Name: String(r?.ingredients?.yeasts?.[0]?.name ?? ''),
    skn_rcp_Temp_Units: shownMetric ? '°C' : '°F', skn_rcp_Volume_Units: shownMetric ? 'L' : 'gal', skn_rcp_Weight_Units: shownMetric ? 'kg' : 'lb',
    ...waterFieldValues(pick(profiles.water, r ? r.waterProfile : d.waterProfile) ?? (profiles.water || []).find(x => x.tap) ?? null),     // none picked: Tap Water (Rule 17.12)
    ...targetFieldValues(targetWater(r, profiles.water || [])),
    ...saltFieldValues(r?.waterTarget ? blendWater(pick(profiles.water, r.waterProfile) ?? (profiles.water || []).find(x => x.tap) ?? {}) : null,
      r?.waterTarget ? targetWater(r, profiles.water || []) : null, r ? (+r.strikeLiters || 0) + (r.spargeType === 'none' ? 0 : +r.spargeLiters || 0) : 0),
    skn_rcp_Water_Built: !!recipeWaterPlan(config, profiles.water || []),
  };
  for (const [k, v] of Object.entries(out)) if (v === null || v === undefined) out[k] = typeof SKYNET_FIELDS.find(f => f[0] === k)?.[2]({}, u) === 'string' ? '' : 0;
  for (let i = 1; i <= MAX_MASH_STEPS; i++) {
    const s = steps[i - 1];
    out[`skn_rcp_Mash_Step_${i}_Name`] = String(s?.name ?? '');
    out[`skn_rcp_Mash_Step_${i}_Temp`] = num(s?.temp) ?? 0;
    out[`skn_rcp_Mash_Step_${i}_Time`] = minutes(s?.time ?? 0);
  }
  // a hop or fermentable line with no unit of its own reads in the Units (its Measurement says which), kept or not
  if (kept && r && !shownMetric) {
    const own = recipeFieldValues({ ...r, expectedSG: expectedGravity(r, profiles.eff) }, { units: d0.units, eff: profiles.eff });
    for (const [k, v] of Object.entries(own)) if (OWN_UNIT_FIELD.test(k)) out[k] = v;
  }
  return out;
}
// skn_rcp_Mash_Hops ...: the hop schedule's groups outside the boil, as text (the Units shown, each hop in its own unit)
function hopTexts(r, d, bp = null) {
  const groups = (r?.ingredients?.hops || []).length ? hopSchedule(r, d, bp).groups : [];
  // a group is named when it has days, or when there is more than one ("Dry Hop: 1 oz Spalter, Dry Hop (5 days): ...", "Hop Stand High (174 °F, 10 min): ...")
  const of = (...phases) => { const gs = groups.filter(g => phases.includes(g.phase)); return gs.map(g => g.days || gs.length > 1 ? `${g.label}: ${g.what}` : g.what).join(', '); };
  return { skn_rcp_Mash_Hops: of('mash'), skn_rcp_First_Wort_Hops: of('first wort'), skn_rcp_Whirlpool_Hops: of('whirlpool'), skn_rcp_Dry_Hops: of('dry hop', 'secondary') };
}
const OWN_UNIT_FIELD = /^skn_rcp_(Hop|Fermentable)_\d+_(Amount|Calc_Amount|Measurement)$/;
// which skn_rcp_ numbers are a temperature (t), volume (v), weight (w) or water to grain ratio (r): kept metric, shown in the Units
export function recipeUnitKind(name) {
  const n = String(name ?? '');
  if (!/^skn_rcp_/i.test(n)) return null;
  if (/_Temp$/i.test(n)) return 't';
  if (/^skn_rcp_(Batch|Boil|Strike|Sparge)_Volume$|^skn_rcp_Yeast_\d+_Starter_Size$/i.test(n)) return 'v';
  if (/^skn_rcp_Total_Grain_Weight$|^skn_rcp_Grain_\d+_Amount$/i.test(n)) return 'w';
  if (/^skn_rcp_Grain_Ratio$/i.test(n)) return 'r';
  return null;
}
// a kept (metric) skn_rcp_ number as a message shows it in the Units: a temperature 1 decimal, the rest 2. Skynet Constants do the turning.
export function recipeShow(name, v, units) {
  const kind = recipeUnitKind(name);
  if (!kind || units === 'Metric' || typeof v !== 'number' || !Number.isFinite(v)) return v;
  const K = c => skynetConstant(c), r = (x, dp) => Math.round(x * 10 ** dp) / 10 ** dp;
  if (kind === 't') return r(skynetFunction('toF')(v), 1);
  if (kind === 'v') return r(v * K('skn_const_Gal_p_L'), 2);
  if (kind === 'w') return r(v * K('skn_const_Lb_p_Kg'), 2);
  return r(v * K('skn_const_Qt_p_L') * K('skn_const_Kg_p_Lb'), 2);      // L/kg to qt/lb
}
export function recipeValue(values, name) {
  const k = recipeKey(name) ?? Object.keys(values).find(x => x.toLowerCase() === String(name).toLowerCase());
  // a Hops, Grain or Fermentable line the Recipe does not have (past its Count) reads as empty
  if ((!k || !(k in values)) && lineFieldEmpty(name) !== undefined) return lineFieldEmpty(name);
  if (!k || !(k in values)) throw new Error(`${name} is not a Recipe value (they are: ${Object.keys(RECIPE_FIELDS).join(', ')}, skn_rcp_Mash_Step_1_Temp ..., skn_rcp_Hop_1_Name ..., skn_rcp_Grain_1_Name ..., skn_rcp_Fermentable_1_Name ..., skn_rcp_Yeast_1_Name ...)`);
  return values[k];
}

// ---- Templates: the build lines
// fields = { HLT_Heater: 'MB_A1_PID_HLT__HS', ... }. Returns the Process text, or throws on a broken Template.
export function expand(text, fields = {}) {
  const lines = String(text).split(/\r?\n/), out = [];
  const has = f => !!String(fields[f] ?? '').trim() && fields[f] !== SKIP_JOB, skipped = f => fields[f] === SKIP_JOB;      // skipped: neither the @if nor the @else lines
  let i = 0;
  const block = (vars, keep, stopAt) => {
    while (i < lines.length) {
      const ln = lines[i], t = ln.trim(), at = t.match(/^@(\w+)\s*(\w*)\s*$/);
      if (at) {
        const [, cmd, arg] = at, line = i + 1;
        if (stopAt.includes(cmd.toLowerCase())) return cmd.toLowerCase();
        i++;
        if (cmd.toLowerCase() === 'if') {
          if (!FIELDS[arg]) throw new Error(`Line ${line}: @if needs a field name (${Object.keys(FIELDS).join(', ')})`);
          const end = block(vars, keep && has(arg), ['else', 'end']);
          if (end === 'else') { i++; if (block(vars, keep && !has(arg) && !skipped(arg), ['end']) !== 'end') throw new Error(`Line ${line}: @if has no @end`); }
          else if (end !== 'end') throw new Error(`Line ${line}: @if has no @end`);
          i++;
        } else if (cmd.toLowerCase() === 'each_mash_step') {
          const from = i;
          for (let n = 1; n <= MAX_MASH_STEPS; n++) { i = from; if (block({ ...vars, n }, keep, ['end']) !== 'end') throw new Error(`Line ${line}: @each_mash_step has no @end`); }
          i++;
        } else throw new Error(`Line ${line}: unknown build line @${cmd}`);
        continue;
      }
      if (keep) {
        out.push(ln.replace(/\{\{(\w+)\}\}/g, (m, k) => {
          if (k in vars) return String(vars[k]);
          if (!FIELDS[k]) throw new Error(`Line ${i + 1}: {{${k}}} is not a field (${Object.keys(FIELDS).join(', ')})`);
          if (!has(k)) throw new Error(`Line ${i + 1}: {{${k}}} is used, but no ${FIELDS[k].title} is picked (put the line inside @if ${k})`);
          return fields[k];
        }));
      }
      i++;
    }
    return null;
  };
  const end = block({}, true, []);
  if (end) throw new Error(`@${end} without @if`);
  return out.join('\n');
}
// the fields a Template uses (so ☰ Menu > Brew Process only asks for those)
export function usedFields(text) {
  const s = new Set();
  for (const m of String(text).matchAll(/\{\{(\w+)\}\}|^\s*@if\s+(\w+)/gm)) { const f = m[1] || m[2]; if (FIELDS[f]) s.add(f); }
  return [...s];
}

// ---- where the Templates are kept
const SAFE = /^[A-Za-z][A-Za-z0-9_-]{0,59}$/;
export class ProcessTemplates {
  constructor(skynetDir, userDir) { this.skynetDir = skynetDir; this.userDir = userDir; }
  _read(dir, step, cls) {
    const d = path.join(dir, step);
    if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d).filter(f => f.endsWith('.txt')).sort().map(f => ({ name: f.slice(0, -4), step, cls, file: path.join(d, f) }));
  }
  list() {
    return MAJOR_STEPS.flatMap(s => [...this._read(this.skynetDir, s.key, 'skynet'), ...this._read(this.userDir, s.key, 'user')])
      .map(({ file, ...t }) => { const text = fs.readFileSync(file, 'utf8'); return { ...t, about: (text.match(/^\/\/\s*About:\s*(.*)$/m) || [])[1] || '', fields: usedFields(text) }; });
  }
  find(step, name) {
    for (const [dir, cls] of [[this.skynetDir, 'skynet'], [this.userDir, 'user']]) {
      const f = path.join(dir, step, name + '.txt');
      if (SAFE.test(name) && MAJOR_STEPS.some(s => s.key === step) && fs.existsSync(f)) return { name, step, cls, text: fs.readFileSync(f, 'utf8') };
    }
    return null;
  }
  // a User Process Template: never a Skynet name, and never over a Skynet one (Rule 5.16)
  saveUser(step, name, text) {
    if (!MAJOR_STEPS.some(s => s.key === step)) throw new Error(`No major step "${step}"`);
    if (!SAFE.test(name)) throw new Error('A Template name starts with a letter and has only letters, digits, _ and - (no spaces), up to 60');
    if (/^skynet/i.test(name)) throw new Error('Names starting with Skynet are kept for Skynet Process Templates');
    expand(text, Object.fromEntries(Object.keys(FIELDS).map(k => [k, k])));     // a broken build line is caught now
    fs.mkdirSync(path.join(this.userDir, step), { recursive: true });
    fs.writeFileSync(path.join(this.userDir, step, name + '.txt'), String(text));
  }
  deleteUser(step, name) {
    const f = path.join(this.userDir, step, name + '.txt');
    if (!SAFE.test(name) || !fs.existsSync(f)) throw new Error(`No User Process Template "${name}"`);
    fs.unlinkSync(f);
  }
}

// The Brew Process of the loaded Schema: config.brewProcess = { templates: { PreBrew: 'Skynet_PreBrew', Whirlpool_and_Chill: '', ... },
// fields: { HLT_Heater: ... } }. A template of '' (SKIP) leaves that step out.
export const DEFAULT_TEMPLATE = step => `Skynet_${step}`;
export function brewSetup(config) {
  const b = config.brewProcess || {}, old = { ...(b.templates || {}) };
  const pick = s => s.key in old && typeof old[s.key] === 'string' ? old[s.key] : s.skip ? SKIP : DEFAULT_TEMPLATE(s.key);
  return { templates: Object.fromEntries(MAJOR_STEPS.map(s => [s.key, pick(s)])), fields: { ...(b.fields || {}) } };
}
// The Brew Day's Processes' text, one for each step used. elements = the Schema's Devices and Widgets (to check each field's pick).
// refOf(name): the name a Process calls the Device by: a Device built into a Vessel Device is VesselName.DeviceName (Rule 5.31; OakBarn
// rehearsal, 2027-01-01: every Setup Interview vessel has its probe and heater built in, and Brew_2_Heat_Strike stopped on its first
// line naming the Brew Kettle probe alone)
export function buildBrewDay(setup, templates, elements, refOf = n => n) {
  const byName = new Map(elements.map(e => [e.name, e]));
  const fields = {};
  for (const [f, n] of Object.entries(setup.fields)) {
    if (!n) continue;
    if (!FIELDS[f]) continue;
    if (n === SKIP_JOB) { if (!NO_SKIP_JOBS.includes(f)) fields[f] = SKIP_JOB; continue; }      // a heating job or its probe: done by hand instead
    if (!fieldFits(f, byName.get(n))) throw new Error(`${FIELDS[f].title}: "${n}" is not a ${FIELDS[f].types.join(' or ')}${FIELDS[f].subtype ? ' ' + FIELDS[f].subtype : ''} in this Schema`);
    fields[f] = refOf(n) || n;
  }
  const steps = usedSteps(setup), names = brewNames(setup);
  if (!steps.length) throw new Error('Every step is skipped: pick a Process Template for at least one step');
  return steps.map((s, i) => {
    const t = templates.find(s.key, setup.templates[s.key]);
    if (!t) throw new Error(`${s.title}: no Process Template "${setup.templates[s.key]}"`);
    let text;
    try { text = expand(t.text, fields); } catch (e) { throw new Error(`${s.title} (${t.name}): ${e.message}`); }
    // Panel Update 12, item 3: line 2 of every Process is OakBarn Brewery's own risk line, so a built one has it there too (once)
    text = text.replace(RISK_LINE + '\n', '');
    const head = `//${names[i]}\n${RISK_LINE}\n//Made by ☰ Menu > Brew Process from the ${t.cls === 'skynet' ? 'Skynet' : 'User'} Process Template ${t.name}. Build the Brew Day again after changing a pick.\n`;
    const next = i + 1 < steps.length ? `\nstart ${names[i + 1]}\n` : '\n';
    return { name: names[i], text: head + text.replace(/\s+$/, '') + '\n' + next };
  });
}
