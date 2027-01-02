// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Setup Interview (Rule 2.75, OakBarn Brewery, 2026-11-26: "Start the no Skynet settings interview first so that the Skynet
// settings can be set with a skip button. First question (that cannot be skipped) US or Metric"; Skynet_Private Plans
// 2026-11-23_Brewer_Levels_and_PreBrew_Interview.md section 1A). On a new installation (no Skynet settings saved yet) an Admin is asked
// one question at a time. Every question but the ones marked `must` has a Skip button: Skip keeps Skynet's own answer (no reminder
// later). Every answer is saved on ☰ Menu > Default settings too (Rule 2.42). Data stays metric; Units only change what shows (Rule 2.59).
//
// THE QUESTIONS ARE DATA (OakBarn Brewery, 2026-11-26: "We may change the order and have other mandatory but I have to see in practice
// and what we need for the program to work"): to change the order, move a row; to make one mandatory, set must: true; to add one, add
// a row. Nothing else needs to change. public/app.js only shows them; test/setupinterview.test.js checks them.
//
// A row:  id     the answer's name (and the saved default's name when `save` is 'defaults')
//         step   which of the 7 steps (SETUP_STEPS) the row is in: the word lit in the steps strip at the top
//         ask    the question, plain English; why  the explanation under it
//         kind   'pick' (one click, a dropdown when there are more than 6 choices, Rule 2.6) · 'text' · 'num' · 'yesno' ·
//                'info' (a page to read, nothing to answer: Next ▶ goes on) ·
//                'branch' (the first page of a branch: it says what the branch asks; its Skip skips the whole branch)
//         choices  [[value, words, explanation?], ...] or ctx => that list
//         start  ctx => Skynet's own answer (what Skip keeps, and what the box starts on)
//         save   'defaults' (☰ Menu > Default settings) · 'boil' (the boil temperature place) · 'browser' (this browser only) · 'none'
//         must   true: no Skip button (it must be answered)
//         show   (answers, ctx) => false leaves the question out (optional)
//         when   { answerId: value, ... }: the question shows only when each of those answers is that value (optional; OakBarn Brewery,
//                2026-11-26: "I might add small item like the Piped Manifold as further questions will branch on it"). For example
//                when: { pipedManifold: true } asks it only of a brewery with a Piped Manifold. A value may be a list: any of them.
//         note   a warning shown on that page (optional);  more  ctx => a plain line under the answers (optional)
//         byUnits  true: its start is worked out again when US or Metric is picked

// the Brewer Levels (Plans section 1): what you brew ON, from the simplest stove top to All Grain Plus. Each level has everything the
// one below has, and a brewer may always pick a lower one (OakBarn Brewery, 2026-11-17)
import { GAS_VALVE_TYPES, GAS_VALVE_POWER, IGNITER_10B, INTEGRATED, ignitionKey, burnerPicsOf } from './gasburner.js';
import { potStart, POT_TEMP_PICK, TEMP_READ, isHeaterPlace, heaterOther, VESSEL_USES, steamPickOf, spargeTeeProbe, potSpots, potFitMotor } from './vesselpot.js';
import { TEMP_PROBE_KINDS } from './devicekinds.js';
import { SAFETY_TEXT, SAFETY_BIG } from './safetyfirst.js';
import { vbUserType } from './vesselbuilder.js';
import { BOARDS, connChoices } from './links.js';
import { moduleOf } from './boards.js';
import { shieldOf, shieldName, UNISHIELD } from './unishield.js';
import { WATER_PICKS, waterPick } from './watertabs.js';
export { MF_OPTS } from './premanifold.js';
import { premadeSvg, premadeLayout, valvesOnPlaces, premadeFits, mfOptsClean, MF_OPTS, mfShared, PREMADE_MAX_VESSELS, PREMADE_MAX_PUMPS, planNoRet } from './premanifold.js';
import { SKIP_JOB } from './heatmethod.js';
import { mgSvg, mgFromFile } from './manifoldgrid.js';

export const BREWER_LEVELS = [
  ['1', '1 Stove Top, One Pot, No Outlet', 'One kettle on the stove. You pour or siphon. No pump.'],
  ['2', '2 Stove Top, One Pot, Manual Outlet', 'One kettle on the stove, with a ball valve low on the side.'],
  ['3', '3 Stove Top with Pump', 'A stove top kettle with one pump (whirlpool, transfer or chiller).'],
  ['4', '4 All In One', 'One electric vessel with a basket and a pump built in (BrewZilla, Grainfather, Foundry ...).'],
  ['5', '5 Two Vessel, One Pump', 'A Mash Tun (it may be a cooler) and a Kettle, one pump.'],
  ['6', '6 Two Vessel, Two Pumps', 'A Mash Tun and a Kettle, two pumps.'],
  ['7', '7 Three Vessel', 'HLT, Mash Tun and Kettle, one pump (like the 3 Vessel 1 Pump sample).'],
  ['8', '8 Three Vessel, Recirculating', 'HLT, Mash Tun and Kettle, HERMS or RIMS, two pumps, motorized valves.'],
  ['9', '9 All Grain Plus', 'Three or more vessels, controlled fermentors, motorized valves, a tap water Supply Manifold.'],
];
export const BREWER_LEVEL_DEFAULT = '7';
// Brewery Vessels (OakBarn Brewery, 2026-11-26, Default settings markup: Brewer Level "New Section of Brewery Vessels and with be
// questions not a DDLB"): a few plain questions about the vessels work out the Brewer Level, kept as brewerLevel as before
export const PUMP_COUNTS = [['1', 'One pump (or none)'], ['2', 'Two pumps']];
// Number of Hot Side vessels (OakBarn Brewery, 2026-11-27: "Number of Hot Side vessels needs to be a Box and you can enter a number.
// The number can be from 1 - 10"; "Then Branch depending on the number entered"): a whole number 1 to 10 (null: not a good one).
// The branches: 1, 2, and 3 or more (VESSELS_3UP)
// (2026-11-27 later: "Maybe 7 vessels could fit on the entire screen of a Tab at the 1920 x 1440 resolution and still be able to read
// the Gauges, and no room for text and other widgets, so maybe limit Hot Side to 6 and Fermentors to 6"): 1 to 6
// up to 8 Hot Side vessels (OakBarn Brewery, 2026-12-01, his 4.1 picture: "From 1 to 8 maximum"; it was 6)
// 7 (OakBarn Brewery, 2026-12-27: "We need to raise the limit to 7 because that is how many will fit on a screen"; the Gauge Area has 7 places)
export const VESSELS_MIN = 1, VESSELS_MAX = 7;
export const vesselCountOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= VESSELS_MIN && n <= VESSELS_MAX ? n : null; };
export const VESSELS_3UP = Array.from({ length: VESSELS_MAX - 2 }, (_, i) => String(i + 3));
// how one vessel is heated (OakBarn Brewery, 2026-11-27): the Tick Boxes of the one vessel branch, and the list on Default settings
// None first, No Boil Brewer gone (OakBarn Brewery, 2026-11-30: "do away with no Boil"): one vessel with None is the plain pot No Boil was
export const VESSEL_HEATS = [['noheat', 'None'], ['electricstove', 'Electric Stove Top'], ['gasstove', 'Gas Stove Top'], ['hotplate', 'Hot Plate'],
  ['turkeyfryer', 'Turkey Fryer'], ['gasburner', 'Brewery Gas Burner'], ['element', 'Internal Electric Element'],
  // (OakBarn Brewery, 2026-11-28: "add Bottom Heater", an element under the floor of the vessel, out of the wort)
  ['bottom', 'Bottom Heater'],
  // an All in One in two kinds (OakBarn Brewery, 2026-11-29: "On the Interview on how heated we need to add All in One in 2 flavors (manual
  // like a Gen3.1 Brewzilla or DigiBoil) and Controllable like the Brewzilla gen 4.1)"): only for one vessel. Manual: you set it by hand on
  // its own screen and Skynet tells you what to set (like the Brewzilla 3 sample). Controllable: Skynet runs its heater and reads its probe.
  ['aiomanual', 'All in One (Manual)', 'Set by hand, like a BrewZilla Gen 3.1 or DigiBoil'],
  ['aiocontrol', 'All in One (Controllable)', 'Skynet runs its heater from a Port']];
// the All in One kinds (one vessel only)
export const AIO_HEATS = ['aiomanual', 'aiocontrol'];
// no Skynet Control of an All in One for now (OakBarn Brewery, 2026-12-27: "For now, there can be no control of an all in one. A BIAB is sort
// of a Skynet Controlled All In One"): one vessel is never offered All in One (Controllable), and an All in One among several is never run
// from a Port. The Controllable kind stays in the code for later.
export const ONE_HEATS = VESSEL_HEATS.filter(([k]) => k !== 'aiocontrol');
// the blue pop-up when All in One is ticked (OakBarn Brewery, 2026-12-27: "We probably need a Dialog about an All in One and how it
// integrates into the process (Steps of the Brew Day to talk you through and all in Brew Day, but you have to manually set the All in One)")
export const AIO_POP = { title: 'An All in One with Skynet', lines: [
  'Skynet\'s Brew Day talks you through every step: heating the water, the mash steps, mash out, sparge, the boil and hop drops, chilling and the transfer, with its timers, alarms and Recipe.',
  'You set the All in One yourself, on its own controls. At each step Skynet tells you what to set (for example "Set your All in One to 152 °F"), then waits until you click Done.',
  'A BIAB pot you heat by hand follows the exact same Brew Day steps.',
  'Skynet does not run an All in One\'s heater or pump. If you want Skynet to run the heat in one vessel, a BIAB pot with an Internal Electric Element is the way.'] };
// a Tick Box list that grows (users add to it) is a Drop Down list past this many (Rule 2.6, case by case)
export const GROW_TICK_MAX = 8;
// OakBarn Brewery's song "The Brewery Construction Rap" (Treblo, 2026-11-29: "add this song to play once when you start to build the first
// vessel in the setup interview"): it plays once, when the first vessel's first page shows (How is the vessel heated? for one vessel, How
// is Vessel 1 heated? for more), only while the Sound icon is on (Rule 2.69)
export const BUILD_SONG = 'sounds/Skynet/Songs/Skynet_Brewery_Construction_Rap.mp3';
export const BUILD_SONG_AT = ['vesselHeat', 'v1Use'];
// the heading and what the build adds, by how the one vessel is heated (every VESSEL_HEATS answer has its own branch). No Vessel Templates:
// the vessel is built from the answers (OakBarn Brewery, 2026-11-28: "Remove any connection to a Vessel Template as we are building our own")
export const ONE_VESSEL_HEATS = { noheat: { head: 'Single Vessel Brewer' }, electricstove: { head: 'Electric Stove Top Brewer' },
  gasstove: { head: 'Gas Stove Top Brewer' }, hotplate: { head: 'Hot Plate Brewer' }, turkeyfryer: { head: 'Turkey Fryer Brewer' },
  gasburner: { head: 'Brewery Gas Burner Brewer', adds: ['burner', 'igniter'] },
  element: { head: 'Internal Electric Element Brewer', adds: ['element', 'probe'] },
  bottom: { head: 'Bottom Heater Brewer', adds: ['element', 'probe'] },
  // Manual: nothing for Skynet to wire (Brew Day pop-ups say what to set on its screen); Controllable: its built-in element and probe
  aiomanual: { head: 'All in One Brewer (Manual)' }, aiocontrol: { head: 'All in One Brewer (Controllable)', adds: ['element', 'probe'] }
};
// The size of the one vessel (OakBarn Brewery, 2026-11-27: "ask the Height and Diameter of a Vessel so the brewery could be drawn
// inside Skynet"; "also ask the Purported Volume and the Dead Space if Known. And in an electric vessel save Volume height so the
// element is submerged"; "Apply this to all the previous ones as well"): asked after the vessel is picked, for every way to heat it.
// The same field names as a Vessel's Properties (Rule 19.2), in the Units picked: Diameter and Height in inches or cm, the rest in
// gallons or liters. Skynet works the Volume out from Diameter and Height (a cylinder) and draws the vessel by it.
// [key, words, 'len' or 'vol', only for these heats]
export const VESSEL_SIZE_FIELDS = [['diameter', 'Inside Diameter', 'len'], ['vheight', 'Inside Height', 'len'],
  // the Dead Space from the top first, then in gallons or liters (OakBarn Brewery, 2026-11-30, his Size picture: "Order Change")
  ['volume', 'Purported Volume (what it is sold as)', 'vol'], ['deadDepth', 'Dead Space: top of the vessel down to what stays in it', 'len'],
  ['deadspace', 'Dead Space: what stays in it (worked out)', 'vol'],
  ['elementDepth', 'Top of the vessel down to the top of the element', 'len', ['element']]];
// each box's hover help, with a picture of how to measure it (OakBarn Brewery, 2026-11-28: "Hover Help show instructions with a Graphic
// on how to measure"; the element's: "this calculates a Volume so that the Element is covered, but it is the User's responsibility to
// not Dry Fire an Element and this is an aid, not a Safety")
export const VESSEL_SIZE_TIPS = {
  diameter: 'Measure straight across the inside of the vessel, from wall to wall, through the middle.⟪img:help_pictures/Measure_Inside_Diameter.svg⟫',
  vheight: 'Measure the inside, from the bottom up to the top edge.⟪img:help_pictures/Measure_Inside_Height.svg⟫',
  volume: 'The size the vessel is sold as, for example 10 gal. Skynet works out the real Volume from the Diameter and Height.',
  deadspace: 'What stays in the vessel after it is drained or pumped out. Skynet works it out from the Dead Space measure above, so it can not be typed here.⟪img:help_pictures/Measure_Dead_Space.svg⟫',
  deadDepth: 'Drain or pump the vessel out, then measure from the top edge down to what stays in it. Skynet works out the Dead Space volume from it.⟪img:help_pictures/Measure_Dead_Space.svg⟫',
  elementDepth: 'Measure from the top edge down to the top of the element. Skynet works out a Volume so that the element is covered (plus 1 in), but it is your responsibility to never Dry Fire an element: this is an aid, not a Safety.⟪img:help_pictures/Measure_Element_Depth.svg⟫' };
// the same in Metric Units: cm and L (OakBarn Brewery, 2026-12-28: "And if Metric the 3 in has to change to cm")
export const VESSEL_SIZE_TIPS_METRIC = { ...VESSEL_SIZE_TIPS,
  volume: 'The size the vessel is sold as, for example 40 L. Skynet works out the real Volume from the Diameter and Height.',
  elementDepth: VESSEL_SIZE_TIPS.elementDepth.replace('(plus 1 in)', '(plus 2.5 cm)') };
export const sizeTipOf = (k, units) => (units === 'Metric' ? VESSEL_SIZE_TIPS_METRIC : VESSEL_SIZE_TIPS)[k] || '';
// the numbers have 3 decimals at most (OakBarn Brewery, 2026-11-28: "2 decimals"; 2026-12-13, his 4.7 picture: "fields go to precision 3",
// so 22 3/8 in is 22.375); the drawing rounds them to 1 ("Round to 1 to Draw")
export const SIZE_DECIMALS = 3;
const SIZE_R = 10 ** SIZE_DECIMALS;
// fractions of an inch as decimals, shown above the Size boxes in US Units and in Help 248 (OakBarn Brewery, 2026-12-13, his 4.7 picture)
export const INCH_FRACTIONS = [['1/8', '.125'], ['1/4', '.25'], ['3/8', '.375'], ['1/2', '.5'], ['5/8', '.625'], ['3/4', '.75'], ['7/8', '.875']];
export const sizeTyped = t => { const s = String(t ?? '').replace(',', '.').replace(/[^\d.]/g, ''), i = s.indexOf('.');
  return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, SIZE_DECIMALS); };
// the Dead Space two ways (OakBarn Brewery, 2026-11-28: "Dead Space Two entries (Gals) or (Inches from Top). Make them interact. Change
// one change the other."): what stays in it, or from the top down to it. Needs the Diameter and Height; '' when it cannot be worked out.
const num = x => x !== undefined && x !== null && String(x).trim() !== '' && Number.isFinite(+x) ? +x : null;
export function deadDepthOf(v, units) {
  const d = num(v?.diameter), hh = num(v?.vheight), ds = num(v?.deadspace); if (!(d > 0 && hh > 0) || ds === null) return '';
  const gal = units === 'Metric' ? ds / L_PER_GAL : ds, k = units === 'Metric' ? 2.54 : 1, dIn = d / k;
  const depth = hh - gal * 231 / (Math.PI / 4 * dIn * dIn) * k;
  return Math.round(Math.min(hh, Math.max(0, depth)) * SIZE_R) / SIZE_R;
}
export function deadSpaceOf(v, units) {
  const d = num(v?.diameter), hh = num(v?.vheight), dd = num(v?.deadDepth); if (!(d > 0 && hh > 0) || dd === null) return '';
  const k = units === 'Metric' ? 2.54 : 1, dIn = d / k, liq = Math.max(0, (hh - Math.min(hh, dd)) / k);
  const gal = Math.PI / 4 * dIn * dIn * liq / 231;
  return Math.round((units === 'Metric' ? gal * L_PER_GAL : gal) * SIZE_R) / SIZE_R;
}
// the element (OakBarn Brewery, 2026-11-27: "rather than Volume, Height from Top to Top of Element so we can calculate the safe volume";
// "and add 1 in to give a buffer"): Skynet works out the Safe Element Volume (safeVolume, Rule 19.2) from the height of liquid that
// covers the element, plus 1 inch (2.54 cm)
export const ELEMENT_BUFFER_IN = 1;
export const sizeFieldsOf = (a, heatKey = 'vesselHeat') => VESSEL_SIZE_FIELDS.filter(f => !f[3] || f[3].includes(a?.[heatKey]));
export const sizeUnit = (kind, units) => kind === 'len' ? (units === 'Metric' ? 'cm' : 'in') : (units === 'Metric' ? 'L' : 'gal');
// the Volume worked out from Diameter and Height, in gallons or liters (0 when either is missing)
export function sizeVolume(v, units) {
  const k = units === 'Metric' ? 1 / 2.54 : 1, d = +v?.diameter * k, hh = +v?.vheight * k;
  const gal = d > 0 && hh > 0 ? Math.PI / 4 * d * d * hh / 231 : 0;
  return Math.round((units === 'Metric' ? gal * L_PER_GAL : gal) * 100) / 100;      // 2 decimals (OakBarn Brewery, 2027-01-01: "Volume worked out 2 decimals please")
}
// the Safe Element Volume: the liquid up to the top of the element plus the buffer, in gallons or liters (0 when it cannot be worked out)
export function sizeSafe(v, units) {
  const k = units === 'Metric' ? 2.54 : 1, top = +v?.vheight - +v?.elementDepth;
  if (!(+v?.diameter > 0 && +v?.vheight > 0) || v?.elementDepth === undefined || v?.elementDepth === '' || v?.elementDepth === null || !(top >= 0)) return 0;
  return sizeVolume({ diameter: v.diameter, vheight: Math.min(+v.vheight, top + ELEMENT_BUFFER_IN * k) }, units);
}
// a saved size in other Units (the Units answer changed)
export function sizeIn(v, units) {
  if (!v || typeof v !== 'object') return {};
  const from = v.units === 'Metric' ? 'Metric' : 'US';
  if (from === units) return { ...v };
  const out = { units };
  for (const [k, , kind] of VESSEL_SIZE_FIELDS) if (v[k] !== undefined && v[k] !== '' && v[k] !== null) {
    const f = kind === 'len' ? 2.54 : L_PER_GAL;
    out[k] = Math.round((units === 'Metric' ? +v[k] * f : +v[k] / f) * SIZE_R) / SIZE_R;
  }
  return out;
}
const oneHeat = a => ONE_VESSEL_HEATS[a?.vesselHeat] || ONE_VESSEL_HEATS.noheat;

// ---- Two vessels (OakBarn Brewery, 2026-11-27: "start the two Vessel, First Vessel with How Heated. No Boil only for a 1 vessel
// system"; "and ask what the vessel is used for. BK, HLT, BK & HLT, MLT in the 2 vessel"; "And ask Tangential, Steam Slayer or Sparge
// Arm, and Sight Glass so we can give the proper choice of vessels starting with 2 vessels"; "If you do in Tick Box format they can pick
// more than 1 and ask where on vessel"). The same questions for each vessel, one after the other (vesselRows), so 3 or more can use
// them later.
// (2026-11-27: a two vessel Mash Tun is often a cooler: "Yes, Maybe a No Heat Tick Box")
// None first (a cooler Mash Tun); the last is All in One in place of Bottom Heater, with its Skynet Control? Tick Box (OakBarn Brewery,
// 2026-12-02, his 4.2 picture: "Change to All In One"; "All in One chosen: Vessel Layout disappears and the Skynet Control Check Box appears")
export const MULTI_HEATS = [...VESSEL_HEATS.filter(([k]) => !AIO_HEATS.includes(k) && k !== 'bottom'), ['aio', 'All in One']];
// an All in One among several vessels: Skynet Control? ticked, Skynet runs its heater and reads its probe from Ports (a BrewZilla Gen 4.1 is
// set by hand like a Gen 3: its RAPT app gives Skynet little more than its temperature, OakBarn Brewery 2026-12-11), so none of its other pages
// are asked: Next ▶ goes on to the next vessel ("Goes to Next Vessel")
export const isAioVessel = (a, v) => a?.[v + 'Heat'] === 'aio';
// How is Vessel n heated? follows Used for (OakBarn Brewery, 2026-12-27: "If a vessel is chosen as an All in One then its heat is a moot
// question, and if a vessel is something else, its heating method cannot be All In One"): an All in One shows only All in One (ticked,
// ); any other use never shows All in One. With Used for not answered yet (the words of a saved answer) all are listed.
// A BIAB is heated by something Skynet can run or a stove, never None (OakBarn Brewery, 2026-12-27: "A BIAB is sort of a Skynet Controlled
// All In One"; "Dynamic dependent on choice as to what type of vessel. And BIAB needs to be a choice as well")
export const heatChoicesOf = (a, v) => !a?.[v + 'Use'] ? MULTI_HEATS : a[v + 'Use'] === 'aio' ? MULTI_HEATS.filter(([k]) => k === 'aio')
  : a[v + 'Use'] === 'biab' ? MULTI_HEATS.filter(([k]) => k !== 'aio' && k !== 'noheat') : MULTI_HEATS.filter(([k]) => k !== 'aio');      // Used for not answered yet: all
// All in One and Other (OakBarn Brewery, 2026-12-02, his 4.3 picture): Other has its own words (v<n>UseOther), never blank
export { VESSEL_USES };      // the list lives in public/vesselpot.js, shared with the BruControl Importer (Rule 15.4)
// the interview's Used for: All in One is back on it, as Used for is now each vessel's first page (OakBarn Brewery, 2026-12-14, 804 test
// 4.3 picture: "change order this becomes 4.2 and 4.2 becomes 4.3"; picked "Add All in One to Used for"); ticking it ticks All in One on
// How is it heated too, and the other way round (was 2026-12-02: All in One only on How is it heated)
export const IV_USES = VESSEL_USES;
// What is Vessel n used for? starts on the use the other vessels still need (OakBarn Brewery, 2026-12-10, his 4.17 picture):
// 2 vessels: Vessel 1 BK, HLT or BK and HLT -> Vessel 2 Mash Tun; Vessel 1 Mash Tun -> BK and HLT.
// 3 vessels: Vessel 3 = the one of HLT, Mash Tun, BK that Vessels 1 and 2 left (HLT + BK -> Mash Tun, Mash Tun + BK -> HLT,
// HLT + Mash Tun -> BK); Vessel 2 = the one Vessel 1 and its BK and HLT leave (BK and HLT -> Mash Tun). A combination not found,
// Vessel 2 of 3 otherwise, and Vessel 4 and on: nothing ticked. Vessel 1 keeps its saved default (null).
export function useDefaultOf(a, n) {
  if (n <= 1) return null;
  const c = +a?.vesselCount || 0, us = Array.from({ length: n - 1 }, (_, i) => a?.[`v${i + 1}Use`] ?? '');
  if (n > 3 || c < n || !us.every(u => ['hlt', 'mlt', 'bk', 'bkhlt'].includes(u)) || new Set(us).size !== us.length) return '';
  const has = new Set(us.flatMap(u => u === 'bkhlt' ? ['bk', 'hlt'] : [u])), left = ['hlt', 'mlt', 'bk'].filter(k => !has.has(k));
  if (c === 2) return us[0] === 'mlt' ? 'bkhlt' : 'mlt';      // 2 vessels: BK, HLT or BK and HLT -> Mash Tun; Mash Tun -> BK and HLT
  if (n === 2) return left.length === 1 ? left[0] : '';      // Vessel 2 of 3 or more: only when Vessel 1 is BK and HLT
  return left.length === 1 ? left[0] : '';      // Vessel 3: the one of HLT, Mash Tun, BK still missing
}
// a vessel's use in a few words: Other is its typed words
export const useWords = (a, v) => { const u = a?.[v + 'Use']; return u === 'other' ? String(a?.[v + 'UseOther'] ?? '').trim() : { mlt: 'MLT', hlt: 'HLT', bk: 'BK', bkhlt: 'BK and HLT', aio: 'All in One', biab: 'BIAB' }[u]; };
// the parts asked about, each with where it is on the vessel
// (2026-11-27 later: "Add Bottom Drain with skirt to questions"; "and Temperature Probe")
export const VESSEL_PARTS = [['tangential', 'Tangential Inlet'], ['steamSlayer', 'Steam Slayer'], ['sparge', 'Sparge Arm'], ['sight', 'Sight Glass'],
  ['skirt', 'Bottom Drain with Skirt'], ['probe', 'Temperature Probe'],
  // where the element is (OakBarn Brewery, 2026-11-28: "Where is the Internal Heater Located?"): only asked of an Internal Electric Element
  ['element', 'Heating Element'],
  // a second element, and a vessel fitting that is open (OakBarn Brewery, 2026-11-28, his parts picture: "Note Additional Heater and
  // Open Fittings"): the first element's place is asked under the Heat Tick Boxes
  ['element2', 'Additional Heating Element'],
  // a vessel fitting that is closed (OakBarn Brewery, 2026-11-28: "add endcap as a way of terminating an IP ... sometimes it is a vessel
  // fitting but closed")
  ['endcap', 'End Cap (closed fitting)'], ['openfit', 'Open Fitting (hole)'],
  // a door to dig the grain out, on a Mash Tun only (OakBarn Brewery, 2026-12-31: "we need to add a clean out door to the mash tun as
  // well"): a door, not an IP
  ['cleanout', 'Cleanout Door']];
// the parts the interview's parts question ticks: the first element is placed under the Heat Tick Boxes instead
// in his order, six to a row, the Bottom Drain with Skirt called Drain (OakBarn Brewery, 2026-11-30, his Vessel # 1 picture)
export const PARTS_ORDER = ['skirt', 'probe', 'tangential', 'sight', 'sparge', 'steamSlayer', 'endcap', 'openfit', 'element2', 'cleanout'];
const PARTS_WORDS = { skirt: 'Drain' };
// the parts follow what the vessel is used for (OakBarn Brewery, 2026-12-27: "Dynamic dependent on choice as to what type of vessel"): a
// Steam Slayer only on a vessel that boils (not an HLT or a Mash Tun)
export const PARTS_BY_USE = { hlt: ['steamSlayer'], mlt: ['steamSlayer'] };
// a part only some uses have: the Cleanout Door only on a Mash Tun (2026-12-31)
export const PARTS_ONLY = { cleanout: ['mlt'] };
export const partOk = (k, use) => !(PARTS_BY_USE[use] || []).includes(k) && (!PARTS_ONLY[k] || PARTS_ONLY[k].includes(use));
export const PARTS_ASKED = (heat, use) => partsFor(heat).filter(([k]) => k !== 'element' && partOk(k, use)).sort(([x], [y]) => PARTS_ORDER.indexOf(x) - PARTS_ORDER.indexOf(y)).map(([k, w]) => [k, PARTS_WORDS[k] || w]);
// the parts asked of a vessel heated this way (the Heating Element only with an Internal Electric Element)
export const partsFor = heat => VESSEL_PARTS.filter(([k]) => k !== 'element' || heat === 'element');
// where on the vessel (OakBarn Brewery, 2026-11-27, his Vessel Layout picture): the same 10 places on the Front and on the Back;
// "Sight Glass left or Right only". [key, words, x, y] with x and y from 0 to 1 across and down the vessel, as on his picture (the
// left of the drawing is Right, as he drew it)
// Left and Right as you face the vessel (OakBarn Brewery, 2026-11-27: "Left as you face it"): Left places on the left of the picture
export const LAYOUT_PLACES = [['hl', 'High Left', 0.06, 0.07], ['hr', 'High Right', 0.94, 0.07], ['ml', 'Middle Left', 0.06, 0.5],
  ['mr', 'Middle Right', 0.94, 0.5], ['mll', 'Mid Low Left', 0.22, 0.72], ['mlc', 'Mid Low Center', 0.5, 0.79], ['mlr', 'Mid Low Right', 0.8, 0.72],
  ['ll', 'Low Left', 0.06, 0.95], ['lc', 'Low Center', 0.5, 0.95], ['lr', 'Low Right', 0.94, 0.95]];
export const LAYOUT_SIDES = [['f', 'Front'], ['b', 'Back']];
export const VESSEL_SPOTS = LAYOUT_SIDES.flatMap(([s, sw]) => LAYOUT_PLACES.map(([k, w]) => [s + k, `${sw} ${w}`]));
export const SIGHT_SPOTS = [['left', 'Left'], ['right', 'Right']];
// a Bottom Drain with Skirt is always under the vessel, in the center: nothing to pick
// the Drain: only these, Center Low first and the default (OakBarn Brewery, 2026-11-30: "The choice under drain are a DDLB that includes
// Bottom on Skirt"; "Have Center Low as the top selection and Default then Bottom on Skirt the mid low Center, Low Right, Low Left, and then
// Back Low Center, Back Low Right, Back Low Left"; "No other choices for the drain")
// Bottom Drain (no skirt) then Bottom on Skirt just below it (OakBarn Brewery, 2026-12-02: "On Outlet change Bottom on Skirt to Bottom Drain and
// just Below Bottom on Skirt")
// with Front in its name, as on the Vessel Layout (OakBarn Brewery, 2026-12-05, Rule 2.80: "Front and Back become Part of the Choice list")
export const SKIRT_SPOTS = [['flc', 'Front Low Center'], ['drain', 'Bottom Drain'], ['bottom', 'Bottom on Skirt'], ...['fmlc', 'flr', 'fll', 'blc', 'blr', 'bll'].map(k => VESSEL_SPOTS.find(([x]) => x === k))];
// the places in the element's drop down (OakBarn Brewery, 2026-12-01, his 4.2 picture): Mid Low and Middle at the top as the most likely,
// then Low, and the High places in their own section at the bottom. [section, [key, words] ...]
export const ELEMENT_SPOT_GROUPS = [['Mid Low and Middle', ['mll', 'mlc', 'mlr', 'ml', 'mr']], ['Low', ['ll', 'lc', 'lr']], ['High', ['hl', 'hr']]]
  .map(([g, ks]) => [g, LAYOUT_SIDES.flatMap(([sd]) => ks.map(k => VESSEL_SPOTS.find(([x]) => x === sd + k)))]);
// the Temperature Probe's drop down (OakBarn Brewery, 2026-12-02, his Vessel Temperature Order picture): the most likely places first with
// no heading (the Mid Low Center and the Middle, Front then Back), then the rest of the Front, then the rest of the Back, High last in each
const spotList = (sd, ks) => ks.map(k => VESSEL_SPOTS.find(([x]) => x === sd + k));
export const PROBE_SPOT_GROUPS = [['', [...spotList('f', ['mlc', 'ml', 'mr']), ...spotList('b', ['mlc', 'ml', 'mr'])]],
  ['Front', spotList('f', ['mll', 'mlr', 'll', 'lc', 'lr', 'hl', 'hr'])], ['Back', spotList('b', ['mll', 'mlr', 'll', 'lc', 'lr', 'hl', 'hr'])]];
// the Tangential Inlet (OakBarn Brewery, 2026-12-02, his parts picture): Front Low Left and Front Low Right first, then the Front, then the Back
export const TANGENTIAL_SPOT_GROUPS = [['', spotList('f', ['ll', 'lr'])], ['Front', spotList('f', ['mlr', 'mll', 'lc', 'mlc', 'ml', 'mr', 'hl', 'hr'])],
  ['Back', spotList('b', ['ml', 'mr', 'mll', 'mlc', 'mlr', 'll', 'lc', 'lr', 'hl', 'hr'])]];
// the Sparge Arm and the Steam Slayer: the High places only (his parts picture)
export const HIGH_SPOT_GROUPS = [['Front', spotList('f', ['hl', 'hr'])], ['Back', spotList('b', ['hl', 'hr'])]];
// a part's drop down in sections, when it has its own order (and its own places: the High ones for the Sparge Arm and Steam Slayer)
export const SPOT_GROUPS = { element: ELEMENT_SPOT_GROUPS, probe: PROBE_SPOT_GROUPS, tangential: TANGENTIAL_SPOT_GROUPS, sparge: HIGH_SPOT_GROUPS, steamSlayer: HIGH_SPOT_GROUPS };
// one place, one IP (OakBarn Brewery, 2026-12-02: "if a Vessel IP Location is Used, it is locked out so no other thing can be placed as that
// IP. You can Daisy Chain off of the IP But a Drain and Temperature Probe IP on a Vessel cannot share the same IP"): the part already at
// this place, other than this one (the Sight Glass has its own two sides)
export const spotTakenBy = (parts, spot, self) => Object.entries(parts || {}).find(([k, s]) => k !== self && k !== 'sight' && s === spot)?.[0] || null;
// where a part starts when it is ticked: its own start place, or the first one still free
export const freeSpot = (parts, part) => { const all = spotsOf(part).map(([s]) => s), own = PART_SPOT[part];
  return [own, ...all].find(s => s && all.includes(s) && (part === 'sight' || !spotTakenBy(parts, s, part))) || all[0]; };
export const partWord = k => PARTS_WORDS[k] || VESSEL_PARTS.find(([x]) => x === k)?.[1] || k;
export const spotsOf = part => SPOT_GROUPS[part] ? SPOT_GROUPS[part].flatMap(([, l]) => l) : part === 'sight' ? SIGHT_SPOTS : part === 'skirt' ? SKIRT_SPOTS : VESSEL_SPOTS;
// where a part starts when it is ticked
export const PART_SPOT = { cleanout: 'flr', tangential: 'fll', steamSlayer: 'fhr', sparge: 'fhl', sight: 'left', skirt: 'flc', probe: 'fmlc', element: 'bmlr', element2: 'bmll', endcap: 'bmlc', openfit: 'fmll' };
export const partsClean = v => { const o = {}; for (const [k] of VESSEL_PARTS) if (v?.[k] && spotsOf(k).some(([s]) => s === v[k])) o[k] = v[k]; return o; };
export const partsWords = v => { const o = partsClean(v), w = VESSEL_PARTS.filter(([k]) => o[k]).map(([k, t]) => `${PARTS_WORDS[k] || t} (${spotsOf(k).find(([s]) => s === o[k])[1]})`); return w.length ? w.join(', ') : 'None of these'; };
// the Vessel Layout sample (OakBarn Brewery, 2026-11-27: "Create a Vessel Sample for Layout that a User can Pop Up"): his picture drawn
// by Skynet, the Front, the Back and the Sight Glass; the places of the parts ticked are filled in. An SVG string, colors from the page
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// the Vessel Layout pop-up's title from the vessel's heading on its page ("Vessel 2 of 3 (Mash Tun)"), so the title says which vessel it is, its Label first (OakBarn
// Brewery, 2026-12-29: "Vessel Label at the top"): Vessel Layout: Mash Tun (Vessel 2 of 3); just the number while the Label is blank
export const layoutTitle = head => { const m = /^(Vessel \d+ of \d+) \((.+)\)$/.exec(String(head || '')); return m ? `Vessel Layout: ${m[2]} (${m[1]})` : head ? `Vessel Layout: ${head}` : 'Vessel Layout'; };
export function vesselLayoutSvg(parts = {}) {
  const on = partsClean(parts), used = new Map(VESSEL_PARTS.filter(([k]) => on[k]).map(([k, t]) => [on[k], t]));
  const W = 220, Hh = 300, M = 120, PW = W + 2 * M, top = 50, out = [];
  const panel = (i, title, color, spots) => {
    const x0 = i * PW + M;
    out.push(`<text x="${x0 + W / 2}" y="${top - 18}" text-anchor="middle" font-weight="700" font-size="19" fill="currentColor">${esc(title)}</text>`,
      `<rect x="${x0}" y="${top}" width="${W}" height="${Hh}" fill="none" stroke="currentColor" stroke-width="3"/>`);
    for (const [key, w, x, y, la] of spots) {
      const cx = x0 + x * W, cy = top + y * Hh, part = used.get(key);
      out.push(`<circle cx="${cx}" cy="${cy}" r="8" stroke="${color}" stroke-width="3" fill="${part ? color : 'none'}"><title>${esc(part ? `${part}: ${w}` : w)}</title></circle>`);
      // Mid Low Left and Mid Low Right: their names kept inside the vessel, from its own side (OakBarn Brewery, 2026-12-29: Mid Low Right ran
      // across the vessel's right edge)
      const [tx, ty, an] = la === 'none' ? [] : x < 0.15 ? [x0 - 12, cy + 4, 'end'] : x > 0.85 ? [x0 + W + 12, cy + 4, 'start'] : w.endsWith('Mid Low Left') ? [x0 + 8, cy - 14, 'start'] : w.endsWith('Mid Low Right') ? [x0 + W - 8, cy - 14, 'end'] : w.includes('Mid Low Center') ? [cx, cy + 24, 'middle'] : y > 0.9 ? [cx, top + Hh + 18, 'middle'] : [cx, cy - 14, 'middle'];
      // the place's name only (OakBarn Brewery's picture, 2026-11-30: a part's name beside it was cut off at the edge or ran into the next
      // label); bold when a part ticked is there, the part's name in its hover and in the Match picture under it
      if (tx !== undefined) out.push(`<text x="${tx}" y="${ty}" text-anchor="${an}" font-size="15" fill="currentColor"${part ? ' font-weight="700"' : ''}>${esc(w)}</text>`);
    }
  };
  LAYOUT_SIDES.forEach(([s, sw], i) => panel(i, sw, i ? '#a050c8' : '#e03c3c', LAYOUT_PLACES.map(([k, w, x, y]) => [s + k, w, x, y])));
  // the Sight Glass: a tube from high to low, on the Right or the Left only
  const x2 = 2 * PW + M;
  for (const [k, w] of SIGHT_SPOTS) { const x = x2 + (k === 'left' ? 0.2 : 0.8) * W; out.push(`<line x1="${x}" y1="${top + 0.12 * Hh}" x2="${x}" y2="${top + 0.85 * Hh}" stroke="${on.sight === k ? '#e03c3c' : 'currentColor'}" stroke-opacity="${on.sight === k ? 1 : 0.35}" stroke-width="4"/>`); }
  panel(2, 'Sight Glass: Left or Right only', '#e03c3c', SIGHT_SPOTS.flatMap(([k, w]) => [[k, w, k === 'left' ? 0.2 : 0.8, 0.12, 'none'], [k, w, k === 'left' ? 0.2 : 0.8, 0.85, 'none']]));
  for (const [k, w] of SIGHT_SPOTS) out.push(`<text x="${x2 + (k === 'left' ? 0.2 : 0.8) * W}" y="${top + 0.5 * Hh}" text-anchor="middle" font-size="15" fill="currentColor"${on.sight === k ? ' font-weight="700"' : ''}>${esc(w)}</text>`);
  // the Bottom (OakBarn Brewery, 2026-12-05: "Add Bottom" to the Vessel Layout, Rule 2.80): the vessel seen from under it, the Bottom Drain
  // through the center of the bottom and the Bottom on Skirt in its skirt (only a Drain goes there)
  const x3 = 3 * PW + M, cy3 = top + Hh / 2;
  out.push(`<ellipse cx="${x3 + W / 2}" cy="${cy3}" rx="${W / 2}" ry="${W / 2}" fill="none" stroke="currentColor" stroke-width="3"/>`,
    `<ellipse cx="${x3 + W / 2}" cy="${cy3}" rx="${W / 2 - 14}" ry="${W / 2 - 14}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>`);
  panel(3, 'Bottom: Drain only', '#e03c3c', [['drain', 'Bottom Drain', 0.5, 0.5, 'none'], ['bottom', 'Bottom on Skirt', 0.5, 0.5 + (W / 2 - 14) / Hh, 'none']]);
  out.splice(out.findIndex(t => t.startsWith('<rect') && t.includes(`x="${x3}"`)), 1);      // no square around the round bottom
  out.push(`<text x="${x3 + W / 2}" y="${cy3 - 16}" text-anchor="middle" font-size="15" fill="currentColor"${on.skirt === 'drain' ? ' font-weight="700"' : ''}>Bottom Drain</text>`,
    `<text x="${x3 + W / 2}" y="${top + Hh / 2 + W / 2 + 18}" text-anchor="middle" font-size="15" fill="currentColor"${on.skirt === 'bottom' ? ' font-weight="700"' : ''}>Bottom on Skirt</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${4 * PW} ${top + Hh + 30}" width="100%" role="img" aria-label="Vessel Layout">${out.join('')}</svg>`;
}
// the Match picture under the Vessel Layout (OakBarn Brewery's picture, 2026-11-30: the parts ticked "=" a vessel with only those places):
// the Front, and the Back when a part is there, each part ticked a filled circle with its name; a Drain on its skirt under the center;
// a Sight Glass a tube on its side. An SVG string, colors from the page
// a Drain under the vessel: through its bottom, or in its skirt
const under = s => s === 'bottom' || s === 'drain';
export const SKIRT_DEPTH = 32;      // how far the skirt reaches below the vessel's bottom in the Vessel Layout picture
export function vesselMatchSvg(parts = {}) {
  const on = partsClean(parts), place = Object.fromEntries(LAYOUT_PLACES.map(([k, , x, y]) => [k, [x, y]]));
  // names large enough to read in the Vessel Layout pop-up (OakBarn Brewery, 2026-12-28: the names were very small)
  const W = 150, Hh = 200, M = 175, top = 40, FS = 20, sides = LAYOUT_SIDES.filter(([s], i) => !i || VESSEL_PARTS.some(([k]) => on[k]?.[0] === s && k !== 'sight' && !under(on[k]))), out = [];      // a Drain under the vessel ('bottom' starts with b) is not on the Back
  sides.forEach(([s, sw], i) => {
    const x0 = M + i * (W + 2 * M), color = i ? '#a050c8' : '#e03c3c';
    out.push(`<text x="${x0 + W / 2}" y="${top - 14}" text-anchor="middle" font-weight="700" font-size="${FS + 2}" fill="currentColor">${esc(sw)}</text>`,
      `<rect x="${x0}" y="${top}" width="${W}" height="${Hh}" fill="none" stroke="currentColor" stroke-width="2.5"/>`);
    // a Drain on the skirt: the skirt drawn, the vessel's walls carried on below its bottom (OakBarn Brewery, 2026-12-29: "Draw the skirt is
    // bottom drain with skirt picked")
    if (on.skirt === 'bottom') out.push(`<path d="M${x0} ${top + Hh} v${SKIRT_DEPTH} M${x0 + W} ${top + Hh} v${SKIRT_DEPTH}" fill="none" stroke="currentColor" stroke-width="2.5"><title>Skirt</title></path>`);
    if (!i && on.sight) { const x = x0 + (on.sight === 'left' ? 0.12 : 0.88) * W;
      out.push(`<line x1="${x}" y1="${top + 0.12 * Hh}" x2="${x}" y2="${top + 0.85 * Hh}" stroke="${color}" stroke-width="4"><title>Sight Glass</title></line>`); }
    VESSEL_PARTS.filter(([k]) => on[k] && k !== 'sight' && (under(on[k]) ? !i : on[k][0] === s)).forEach(([k, t0]) => { const t = PARTS_WORDS[k] || t0;
      const [x, y] = on[k] === 'bottom' ? [0.5, 1.09] : on[k] === 'drain' ? [0.5, 1.03] : place[on[k].slice(1)], cx = x0 + x * W, cy = top + y * Hh;
      const [tx, an] = x < 0.15 ? [x0 - 10, 'end'] : x > 0.85 ? [x0 + W + 10, 'start'] : x < 0.4 ? [cx - 12, 'end'] : [cx + 12, 'start'];
      out.push(`<circle cx="${cx}" cy="${cy}" r="7" stroke="${color}" stroke-width="3" fill="${color}"><title>${esc(t)}</title></circle>`,
        `<text x="${under(on[k]) ? cx + 12 : tx}" y="${cy + 4}" text-anchor="${under(on[k]) ? 'start' : an}" font-size="${FS}" font-weight="700" fill="currentColor">${esc(t)}</text>`);
    });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sides.length * (W + 2 * M)} ${top + Hh + 44}" width="100%" role="img" aria-label="Your vessel's parts">${out.join('')}</svg>`;
}
// the IPs of a vessel drawn like OakBarn Brewery's picture (2026-11-28: "More like this and a Redo to take you back if a User forgot an
// IP"): the vessel seen from the front, a numbered red circle on each part ticked (dashed: on the Back), the list beside it. An SVG
// string, colors from the page. [number, words] of each part, in the order of VESSEL_PARTS
export const ipList = parts => { const on = partsClean(parts); let n = 0; const out = [];
  for (const [k, t] of VESSEL_PARTS) { if (!on[k]) continue; n++;
    if (k === 'sight') out.push([`${n}a`, `${t} (top)`], [`${n}b`, `${t} (bottom)`]);
    else out.push([String(n), `${PARTS_WORDS[k] || t}: ${spotsOf(k).find(([s]) => s === on[k])[1]}`]); }
  return out; };
export function ipLayoutSvg(parts = {}) {
  const on = partsClean(parts), W = 240, Hh = 300, x0 = 60, y0 = 50, out = [];
  out.push(`<rect x="${x0 - 12}" y="${y0 - 14}" width="${W + 24}" height="16" fill="currentColor" fill-opacity="0.35"/>`,
    `<rect x="${x0}" y="${y0}" width="${W}" height="${Hh}" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2"/>`);
  const place = Object.fromEntries(LAYOUT_PLACES.map(([k, , x, y]) => [k, [x, y]]));
  const ring = (x, y, label, back, big) => out.push(`<circle cx="${x0 + x * W}" cy="${y0 + y * Hh}" r="${big ? 11 : 8}" fill="none" stroke="#e03c3c" stroke-width="${big ? 5 : 4}"${back ? ' stroke-dasharray="4 3"' : ''}/>`,
    `<text x="${x0 + x * W + (x > 0.85 || x < 0.15 ? -16 : 14)}" y="${y0 + y * Hh + 5}" text-anchor="${x > 0.85 || x < 0.15 ? 'end' : 'start'}" font-size="15" font-weight="700" fill="currentColor">${esc(label)}</text>`);      // at the edges the number goes on the outside or inside so it never sits on another circle
  const list = ipList(parts); let i = 0;
  for (const [k] of VESSEL_PARTS) {
    if (!on[k]) continue; const num = list[i][0]; i += k === 'sight' ? 2 : 1;
    if (k === 'sight') { const x = on.sight === 'left' ? 0.2 : 0.8; ring(x, 0.1, list[i - 2][0], false); ring(x, 0.93, list[i - 1][0], false); continue; }
    if (k === 'skirt' && under(on.skirt)) { ring(0.5, on.skirt === 'drain' ? 1 : 1.04, num, false); continue; }
    const s = on[k], [x, y] = place[s.slice(1)] || [0.5, 0.5]; ring(Math.min(0.92, Math.max(0.08, x)), Math.min(0.93, y), num, s[0] === 'b', k === 'element' || k === 'element2');
  }
  list.forEach(([nn, w], j) => out.push(`<text x="${x0 + W + 50}" y="${y0 + 18 + j * 24}" font-size="15" font-weight="700" fill="currentColor">${esc(`${nn}. ${w}`)}</text>`));
  if (!list.length) out.push(`<text x="${x0 + W + 50}" y="${y0 + 18}" font-size="15" fill="currentColor">No parts ticked</text>`);
  out.push(`<text x="${x0 + W + 50}" y="${y0 + Hh}" font-size="12" fill="currentColor" fill-opacity="0.75">Solid: on the Front. Dashed: on the Back.</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x0 + W + 420} ${y0 + Hh + 40}" width="100%" style="max-width:760px" role="img" aria-label="The IPs of your vessel">${out.join('')}</svg>`;
}
// the rows of vessel n: Used for, How heated (2026-12-14 swap), Parts, its size, the pictures. Asked when there are n or more vessels (2 to 6), each in the
// Vessel 1 format (OakBarn Brewery, 2026-11-28: "Vessel 2 follows vessel 1 format"; "Build the Interview for all vessels")
export function vesselRows(n) {
  const v = `v${n}`, when = { vesselCount: Array.from({ length: VESSELS_MAX - Math.max(2, n) + 1 }, (_, i) => String(Math.max(2, n) + i)) };
  const of = a => `Vessel ${n} of ${vesselCountOf(a?.vesselCount) ?? n}`, D = (ctx, k) => ctx.defaults?.[v + k];
  const ok = (list, x) => list.some(([k]) => k === x) ? x : '';
  return [
    // a must: Next ▶ and Skip are ⛔ until one is ticked (OakBarn Brewery, 2026-12-14, his 4.11 picture: "why was a user able to go next as
    // this should be mandatory, so the warning would never happen!"; was 2026-12-02: Skip and Next went on, Finish waited); the end check
    // stays for a page never opened (a step clicked in the strip); no Skip line; Other shows its box under it, never blank
    { id: v + 'Use', group: v + 'Q', lbl: v + 'Label', aioPair: v + 'Heat', step: 'Brewery', kind: 'pick', tick: true, ddlb: true,      // a drop down in place of its Tick Boxes (OakBarn Brewery, 2026-12-27: "I think I like the DDLB better than the tick boxes"; "they should almost be identical")
      save: 'defaults', ifSet: true, when, head: of, mustEnd: true, noSkipLine: true, endLbl: v + 'Label',
      other: { tick: 'other', key: v + 'UseOther' },
      // the vessel's first page, with its Label (OakBarn Brewery, 2026-12-14, 804 test 4.3 picture: "this becomes 4.2"); All in One is
      // back here (his pick "Add All in One to Used for"; it was "all in one gone" 2026-12-02, when How is it heated came first)
      ask: `What is Vessel ${n} used for?`, why: 'Tick what this vessel does on Brew Day.', choices: IV_USES, start: ctx => ok(IV_USES, D(ctx, 'Heat') === 'aio' ? 'aio' : D(ctx, 'Use')) },
    // which All in One it is, on its Used for page (OakBarn Brewery, 2026-12-27: "Brewzilla and All in ones are generally all fixed. If we
    // know, most are already answered. More like we need to know the model and if not in our data, the questions"): a picture of each one in
    // Default settings' All in Ones, and Not on our list, which asks its Size and Parts on the same page
    { id: v + 'Aio', group: v + 'Q', step: 'Brewery', kind: 'potpick', save: 'defaults', ifSet: true, when, head: of, show: a => a?.[v + 'Use'] === 'aio',
      ask: 'Which All in One is it?', why: 'Click its picture: Skynet already knows its size and fittings. New All in One asks its size and what it has.',
      choices: ctx => aioChoicesOf(ctx?.defaults), pics: ctx => aioPicsOf(ctx?.defaults), start: ctx => aioChoicesOf(ctx.defaults).some(([k]) => k === D(ctx, 'Aio')) ? D(ctx, 'Aio') : '' },
    // a New All in One: what it has, as the Build Tab's All in One pop-up asks it (OakBarn Brewery, 2026-12-27: "It is only one not on the
    // list that we would need Height Diameters and Purported Volume and all those things I listed for a Brewzilla"; "Would be a New All In One")
    { id: v + 'AioHas', group: v + 'Q', step: 'Brewery', kind: 'aiohas', save: 'defaults', ifSet: true, aioNew: true, when, head: of, show: a => a?.[v + 'Use'] === 'aio' && a?.[v + 'Aio'] === AIO_NOT_LISTED,
      ask: 'What does it have?', why: 'Set each one for your own All in One.', start: ctx => aioHasClean(D(ctx, 'AioHas')) || '' },
    // which BIAB it is, on its Used for page (2026-12-28): a known one fills in its Size; My own pot is measured
    { id: v + 'Biab', group: v + 'Q', step: 'Brewery', kind: 'potpick', save: 'defaults', ifSet: true, when, head: of, show: a => (a?.[v + 'Use'] === 'biab' || KETTLE_PICK_USES.includes(a?.[v + 'Use']))
        && biabChoicesOf(undefined, a?.[v + 'Use'], ownLiters(a, v), a?.[v + 'Biab']).length > 1,      // nothing close: the question is not asked
      ask: a => a?.[v + 'Use'] === 'biab' ? 'Which BIAB is it?' : 'Which kettle is it?', why: 'Click its picture: Skynet fills in its size. My own pot: measure it below.',
      choices: (ctx, a) => biabChoicesOf(ctx?.defaults, a?.[v + 'Use'], ownLiters(a, v), a?.[v + 'Biab']), pics: (ctx, a) => biabPicsOf(ctx?.defaults, a?.[v + 'Use']), sizeFrom: v + 'Size', heatFrom: v + 'Heat',
      ownKeep: v + 'OwnKeep',
      fill: (ctx, a, k) => biabSizeOf(ctx?.defaults, k, a?.units), liveStart: a => KETTLE_PICK_USES.includes(a?.[v + 'Use']) ? BIAB_OWN : '',
      start: ctx => { const use = D(ctx, 'Use'), list = biabChoicesOf(ctx.defaults, use); return list.some(([k]) => k === D(ctx, 'Biab')) ? D(ctx, 'Biab') : use && use !== 'biab' ? BIAB_OWN : ''; } },
    // How is Vessel n heated?, the second page (2026-12-14: was the first); All in One ticked here ticks it on Used for too
    { id: v + 'Heat', group: v + 'Q', aioPair: v + 'Use', noneTick: 'noheat', noSkipLine: true, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head: of,
      ask: `How is Vessel ${n} heated?`, why: 'Tick the one that heats this vessel.', choices: (ctx, a) => heatChoicesOf(a, v), place: { tick: 'element', parts: v + 'Parts', part: 'element' }, start: ctx => D(ctx, 'Use') === 'aio' ? 'aio' : ok(heatChoicesOf({}, v), D(ctx, 'Heat')),
      // an All in One's heat page is not asked: its heat is All in One, set by hand (no Skynet Control of an All in One for now)
      show: a => a?.[v + 'Use'] !== 'aio',
      sky: { ticks: [...MULTI_HEATS.map(([k]) => k).filter(k => k !== 'noheat' && k !== 'aio')], key: v + 'Skynet', use: v + 'Use', safety: v + 'Contactor', start: k => skyDefaultOf(k, HEAT_SKY_START[k]), tip: () => HEAT_SKY_TIP } },
    ...buildRows(v, `Vessel ${n}`, of, when, ctx => partsClean(D(ctx, 'Parts')), ctx => D(ctx, 'Size'))].map(q => ![v + 'Use', v + 'Aio', v + 'AioHas', v + 'Heat', v + 'Box'].includes(q.id) ? { ...q, aioOf: v, ...(q.id === v + 'Size' ? { aioNew: true } : {}) } : q);
}
// 🔨 Build a Vessel on the Build Tab (OakBarn Brewery, 2026-12-27: "the Interview process of a vessel build and the Build tab are the exact
// same except that it goes to the Build tab when you say build"; "replacing the Build Tab Vessel building should be the same code as the
// Interview"): the Interview's own rows of one vessel (its one dialog, then its box), with the vessel's own words in place of Vessel 1;
// the box's 🔨 Build puts it on the Build Tab. The pictures after the box are not asked: the Build Tab shows it
export const VESSEL_BUILD_LOOKS = ['Built', 'BuildTab'];
// a vessel's own answers, kept on the vessel it builds (2026-12-27): 📋 Rebuild opens the same pages with them, as Vessel 1 of 🔨 Build a Vessel
export const IV_KEEP_KEYS = ['Label', 'Use', 'Heat', 'Parts', 'Size', 'Box'];
export function ivKeep(a, v) {
  const o = { units: a?.units === 'Metric' ? 'Metric' : 'US' };
  for (const k of IV_KEEP_KEYS) { const x = a?.[v + k]; if (x !== undefined && x !== null && x !== '') o['v1' + k] = typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
  return o;
}
export function vesselBuildRows() {
  const own = t => typeof t === 'string' ? t.replace(/\bVessel 1 of \d+\b/g, 'Build a Vessel').replace(/\bVessel # 1\b/g, 'Build a Vessel').replace(/\bVessel 1\b/g, 'your vessel').replace(/^your/, 'Your') : t;
  return vesselRows(1).filter(q => !VESSEL_BUILD_LOOKS.some(k => q.id === 'v1' + k)).map(q => {
    const { when, ...r } = q;
    return { ...r, head: '', ask: typeof q.ask === 'function' ? x => own(q.ask(x)) : own(q.ask), why: own(q.why), vesselBuild: true };
  });
}
// the rows that build one vessel from the answers, after how it is heated (and what it is used for): IP Placements, its parts, The IPs
// drawn, its size, then the three pictures. v: the answers' prefix ('v1', or 'vessel' for one vessel); who: its name in the questions
// (Vessel 1, your vessel); of: the heading. No Vessel Templates (OakBarn Brewery, 2026-11-28: "Remove any connection to a Vessel
// Template as we are building our own")
// his words over the parts (OakBarn Brewery, 2026-11-30, his Vessel # 1 picture, typos fixed)
export const PARTS_INTRO = { paras: ['Simply Check any that are on the Screen. Check each one that you have. This needs to match a Physical Vessel.',
  'These create a hole in your vessel where you can flow into or out of, or mount a Sight Glass or Thermowell...',
  'Skynet calls these IPs for Initial Points. IPs can connect Vessels, Hoses, Thermowells and others together to make a manifold.',
  'Match your Physical Vessel:'] };
function buildRows(v, who, of, when, partsStart, sizeStart, partsShow) {
  const show = partsShow ? { show: partsShow } : {};
  // an All in One placed from its Vessel Template (its picture picked): no size and no pictures, the Template has them
  const notTpl = v === 'vessel' ? { show: a => !aioTemplateOf(a) } : {};
  return [
    // a new vessel (no parts of its own saved yet, or none ticked) starts on the one Hot Side Vessel Default (OakBarn Brewery, 2026-12-05: "No Vessel 1 - 8,
    // just Hot Side Vessel Default ... Applies to any new vessel")
    // the parts, with how Skynet places the IPs above them on the same page (OakBarn Brewery, 2026-11-28: "combine into 1", his words
    // in place of the IP Placements page)
    { id: v + 'Parts', group: v + 'Q', step: 'Brewery', kind: 'multi', save: 'defaults', when, ...show, head: `Vessel # ${v === 'vessel' ? 1 : v.slice(1)}`, intro: PARTS_INTRO, tickRow: 6, noWhy: true,
      ask: 'Does your vessel have any of these?', why: 'Tick every one it has (or none), and pick where it is on the vessel. Skynet builds the vessel from them.',
      choices: (ctx, a) => PARTS_ASKED((a ?? ctx?.answers)?.[v + 'Heat'], (a ?? ctx?.answers)?.[v + 'Use']),
      // an Internal Electric Element is one of the parts, where its Tick Box said it is
      start: (ctx, a) => { const o = { ...(!Object.keys(partsClean(ctx?.defaults?.[v + 'Parts'])).length ? partsClean(ctx?.defaults?.hsvParts) : {}), ...(partsStart(ctx, a) || {}) }; if (a?.[v + 'Heat'] === 'element') o.element = a?.[v + 'Parts']?.element || o.element || PART_SPOT.element; return o; } },
    // (the Hover Help page before Vessel 1's Size page is gone: its words are on the Size page, OakBarn Brewery, 2026-12-14, 804 test:
    // "4.6 and 4.7 should be one dialog. The text for the Hover Help should be on 4.7 and 4.6 deleted")
    // the size after the Tick Boxes, then straight to the pictures (OakBarn Brewery, 2026-11-28: "just go from Ticks to size"; the IPs
    // page deleted, the IPs explained picture shows them)
    { id: v + 'Size', group: v + 'Q', step: 'Brewery', kind: 'size', save: 'defaults', when, ...(v === 'vessel' ? { show: a => !aioTemplateOf(a) && !onePotPlan(a) } : {}), heat: v + 'Heat', head: `Size of ${who}`,
      ask: `Measure the inside of ${who}:`,
      // his words (OakBarn Brewery, 2026-12-27, his Build a Vessel picture, spelling and grammar checked)
      why: 'Type the inside Diameter and Height: Skynet works out the Volume and draws the vessel to size. Guesses are OK and can be changed later. The more precise, the better the drawing. Hint: most Front Drains on vessels leave about 3 in of dead space that cannot be reached unless the vessel is tipped. Measurements are not critical and are used for the scale of the vessel.',
      whyMetric: 'Type the inside Diameter and Height: Skynet works out the Volume and draws the vessel to size. Guesses are OK and can be changed later. The more precise, the better the drawing. Hint: most Front Drains on vessels leave about 7.5 cm of dead space that cannot be reached unless the vessel is tipped. Measurements are not critical and are used for the scale of the vessel.',
      start: (ctx, a) => sizeIn(sizeStart(ctx), a?.units === 'Metric' ? 'Metric' : 'US') },
    // the vessel's box, laid out as Build a Vessel on the Build Tab (OakBarn Brewery, 2026-11-30, his Setup Interview 3.5 picture: "IT should
    // go at 3.5 and then the old 3.5 becomes 3.6"; "The 3.1 to 3.4 stay and the new 3.5 is fed by 3.1 to 3.4"): every box starts from the
    // answers before it (how heated, used for, the parts); only what is changed here is kept (vesselBoxClean)
    { id: v + 'Box', step: 'Brewery', kind: 'vesselbox', save: 'defaults', ifSet: true, when, ...show, ...notTpl, ...(v === 'vessel' ? { show: a => !aioTemplateOf(a) && !onePotPlan(a) } : {}), vessel: v, head: `Vessel # ${v === 'vessel' ? 1 : v.slice(1)}`,
      ask: `${who[0].toUpperCase() + who.slice(1)}, as Skynet will build it:`, noWhy: true,
      why: 'The same boxes as Build a Vessel on the Build Tab, filled in from your answers so far. Change any that are not right.',
      start: ctx => vesselBoxClean(ctx.defaults?.[v + 'Box']) || '' },
    // the vessel built from the answers, in place of picking a Template (OakBarn Brewery, 2026-11-28: "the Template selection will be
    // replaced by the 3 pictures of the built, explained outlet side by side and final side by side. All 3 get to start over or Redo
    // in case a fitting or Device is missing")
    ...POT_LOOKS.map(([k, ask, why]) => ({ id: v + k, step: 'Brewery', kind: 'potlook', look: k, save: 'none', when, ...notTpl, head: `Vessel # ${v === 'vessel' ? 1 : v.slice(1)}`, vessel: v, parts: v + 'Parts', restart: v + 'Heat',
      ask: ask.replace('{0}', who[0].toUpperCase() + who.slice(1)), why, ...(partsShow ? { redoTo: a => onePotPlan(a) ? 'vesselOnePot' : partsShow(a) ? v + 'Parts' : 'vesselAio' } : {}) }))];
}
// one vessel on a stove, a hot plate, a Turkey Fryer or not heated (None): a few simple pots Skynet draws, no Templates (OakBarn Brewery,
// 2026-11-28: "Right now keep the Plain Pot, the pot with an Outlet, Pot with outlet and Temp Probe and optional Gas or Electric Cook
// Top or Manual Turkey Fryer"; "No Automation at all temp probe would be analog Gauge"). Build it from parts goes to the parts questions.
export const SIMPLE_HEATS = ['noheat', 'electricstove', 'gasstove', 'hotplate', 'turkeyfryer'];
// "And only manual valve additional on outlet with elbow option (outlet will have IP but that is the only IP available)": the Outlet
// has a Manual Ball Valve, with or without an Elbow (a choice each, never a follow-up question); its IP is the only one
export const SIMPLE_POTS = [['plain', 'Plain Pot'], ['outlet', 'Pot with an Outlet and a Manual Valve'], ['outletElbow', 'Pot with an Outlet and a Manual Valve with Elbow'],
  ['outletProbe', 'Pot with an Outlet, a Manual Valve and a Temperature Probe (Analog Gauge)'], ['outletProbeElbow', 'Pot with an Outlet, a Manual Valve with Elbow and a Temperature Probe (Analog Gauge)'],
  ['build', 'Build it from parts']];
// the All in One pictures (OakBarn Brewery, 2026-11-29: "add the Grainfather, Brewzilla and Digiboil Pictures back as Templates and they all
// have IPs in the spigot outlets, the Brewzilla has a QD on the Pump Outlet Hose end"): an exception to "no Vessel Templates" (Rule 2.75).
// One click picks it; Build it from parts asks the parts as for any vessel. Manual uses the hand-set Templates where Skynet has them
// (Rule 5.39: its switches, screen and valves come with it); Controllable the electric ones (its element and probe go on the Ports list).
// BrewZilla Gen 4 (OakBarn Brewery, 2026-12-21: "Since I have access to a Brewzilla 3.11 and a Brewzilla 4, we can make the steps more specific"):
// its own hand-set Template (Rule 5.39), set on its controller or in the RAPT Portal
export const AIO_PICKS = [['brewzilla', 'BrewZilla'], ['brewzilla4', 'BrewZilla Gen 4'], ['grainfather', 'Grainfather'], ['digiboil', 'DigiBoil'], ['build', 'Build it from parts']];
export const AIO_PICS = { brewzilla: 'Images/Skynet/Vessels/Vessel_Brewzilla.svg', brewzilla4: 'Images/Skynet/Vessels/Vessel_Brewzilla.svg', grainfather: 'Images/Skynet/Vessels/Vessel_Grainfather.svg', digiboil: 'Images/Skynet/Vessels/Vessel_DigiBoil.svg' };
const AIO_MORE_PICS = { foundry: 'Images/Skynet/Vessels/Vessel_Foundry.svg', robobrew: 'Images/Skynet/Vessels/Vessel_Robobrew.svg', braumeister: 'Images/Skynet/Vessels/Vessel_Braumeister.svg',
  clawhammer: 'Images/Skynet/Vessels/Vessel_Clawhammer.svg', ebiab: 'Images/Skynet/Vessels/Vessel_eBIAB.svg' };
export const AIO_TEMPLATES = { aiomanual: { generic: 'Kettle_All_In_One', brewzilla: 'Kettle_Brewzilla_65L', brewzilla4: 'Kettle_Brewzilla_Gen4', grainfather: 'Kettle_Grainfather_Electric', digiboil: 'Kettle_DigiBoil', foundry: 'Kettle_Foundry_Electric' },
  aiocontrol: { brewzilla: 'Kettle_Brewzilla_Electric', brewzilla4: 'Kettle_Brewzilla_Electric', grainfather: 'Kettle_Grainfather_Electric', digiboil: 'Kettle_DigiBoil_Electric', foundry: 'Kettle_Foundry_Electric' } };
// the Vessel Template the one All in One is placed from ('' when it is built from the answers)
export const aioTemplateOf = (a, v = 'vessel') => v === 'vessel' ? vesselCountOf(a?.vesselCount) === 1 ? AIO_TEMPLATES[a?.vesselHeat]?.[a?.vesselAio] || '' : ''
  : isAioVessel(a, v) ? aioOwnModelOf(a, v)?.tpl || AIO_TEMPLATES.aiomanual[aioMakeOf(a, v)] || '' : '';      // by its make: a Gen 4 has its own (2026-12-27)
// an All in One among 2 or more vessels: its 15. Graphic (the All in One pictures; BrewZilla to start), on its vessel box page
// (OakBarn Brewery, 2026-12-02, his 4.5 picture: "All In One Skynet Pictures: Put Name here but have the Picture Picker come up the red Hexagon")
// the All in Ones in Default settings (OakBarn Brewery, 2026-12-03: "Create Default setting for the Brewzilla Gen 4 and put all the Height
// Diameter defaults there as well"; "Get rid of the clash as they will be set from the defaults"; "that Picture link will be one of the
// defaults"; Gen 4, Gen 3, DigiBoil, Grainfather; "a Way for a User to Add a new All in One"). Skynet's own until Default settings saves its
// own list (Rule 2.42). Each: a Meaningless Key id (never changes), its Name, Like (the Skynet Template it is placed from on the Build Tab,
// with its IPs: BrewZilla, Grainfather or DigiBoil), its Picture link, and its sizes: [id, size sold as (L), Diameter cm, Height cm, label].
// INSIDE sizes (OakBarn Brewery, 2026-12-28, replaces 2026-12-03 B, the maker's outside Height: "looks like most do not list that so shrink
// the diameter by 1/8 (for both walls) and adjust height to just above published by .2 L"): a real measured or listed inside size is kept;
// else inside() takes the listed Diameter less 1/8 in and the Height that holds the size it is sold as plus 0.5 L (INSIDE_EXTRA_L); a measured one's Height moves by up to 3/8 in (measured()).
// Gen 3 and Gen 4 have the same picture (OakBarn Brewery, 2026-12-03) and are taken as the same size. Stored metric (Rule 2.59)
// Placed as: one of the Skynet All in One Templates (its picture and IPs on the Build Tab), or pot: built from its Height and Diameter
// like any vessel (no Skynet Template for it yet)
export const AIO_LIKES = [['brewzilla', 'BrewZilla'], ['grainfather', 'Grainfather'], ['digiboil', 'DigiBoil'], ['foundry', 'Foundry'], ['pot', 'Built from its Height and Diameter']];
const WALLS_CM = 2.54 / 8, LIQ = g => Math.round(g * 3.785 * 10) / 10;
// the inside size from the listed (outside) Diameter in cm: less 1/8 in, then the Height (to 0.1 cm, rounded up) that holds vol + INSIDE_EXTRA_L
// out: the maker's published outside [Diameter, Height] in cm, kept for the drawing only (OakBarn Brewery, 2026-12-28: "The Outside dimensions
// could be used for proportional drawings. We could keep the published ones for that and just not worry about a User One")
// The extra over the size it is sold as: 0.5 L (OakBarn Brewery, 2026-12-28: "I would almost bet that as a minimum, any All in One would be
// about 0.5 L larger"; was 0.2 L)
export const INSIDE_EXTRA_L = 0.5;
export function inside(id, vol, listedDia, label, out) {
  const dia = Math.round((listedDia - WALLS_CM) * 10) / 10, height = Math.ceil((vol + INSIDE_EXTRA_L) * 1000 / (Math.PI / 4 * dia * dia) * 10) / 10;
  return { id, vol, dia, height, ...(label ? { label } : {}), ...(out ? { outDia: out[0], outHeight: out[1] } : {}) };
}
// a measured or listed inside size: its Diameter kept, its Height moved toward the size + 0.5 L by no more than 3/8 in (OakBarn Brewery,
// 2026-12-28: "adjust the heights as well as it is hard to get an accurate measurement within 3/8 of an inch"); target: the size aimed at
export const MEASURE_SLACK_CM = 2.54 * 3 / 8;
export function measured(z, target = z.vol) {
  const need = (target + INSIDE_EXTRA_L) * 1000 / (Math.PI / 4 * z.dia * z.dia), lo = z.height - MEASURE_SLACK_CM, hi = z.height + MEASURE_SLACK_CM;
  const height = need > hi ? Math.floor(hi * 10) / 10 : need < lo ? Math.ceil(lo * 10) / 10 : Math.ceil(need * 10) / 10;
  return { ...z, height, measured: true, measuredHeight: z.height };
}
// BrewZilla 65 L: measured inside on his own Gen 3 (OakBarn Brewery, 2026-12-28: 20 1/4 in high, 15 3/4 in across = 51.4 x 40 cm, 64.6 L)
// Outside: 35 L the maker's 83.2 cm less its recirculation arm (about 11 cm on the 65 L), 65 L 40.6 x 80.5, 100 L 52 x 70
const BZ_OUT = { 35: [31.8, 72], 65: [40.6, 80.5], 100: [52, 70] };
const BZ = l => l === 65 ? measured({ vol: 65, dia: 40, height: 51.4, outDia: 40.6, outHeight: 80.5 }) : inside('', l, BZ_OUT[l][0], '', BZ_OUT[l]);
const gal = (id, g, d, ht, out, alsoL) => measured({ id, vol: LIQ(g), dia: d, height: ht, label: `${g} gal`, outDia: out[0], outHeight: out[1], ...(alsoL ? { alsoL } : {}) }, alsoL || LIQ(g));
const galIn = (id, g, d, ht) => inside(id, LIQ(g), d, `${g} gal`, [d, ht]);
// pump: a pump built into it (OakBarn Brewery, 2026-12-14, 804 test: "add the Pump onto the Brewzilla and other all in ones that have a Pump";
// "since integral needs to be on the Brewzilla Vessel Dialog"; "any all in one that has integral pump"; "it is a manual Pump")
export const AIO_MODELS = [
  { id: 'bz4', name: 'BrewZilla Gen 4', like: 'brewzilla', pic: AIO_PICS.brewzilla, pump: true, sizes: [35, 65, 100].map(l => ({ ...BZ(l), id: `bz4_${l}` })) },
  { id: 'bz3', name: 'BrewZilla Gen 3', like: 'brewzilla', pic: AIO_PICS.brewzilla, pump: true, sizes: [35, 65, 100].map(l => ({ ...BZ(l), id: `bz${l}` })) },
  // DigiBoil 35 L = the KegLand Gen 2 sold in the US as 8 gallon. Picked as a kettle it is no All in One, so it fills in its INSIDE size
  // (OakBarn Brewery, 2026-12-28, measured on his own 110 V DigiBoil: 11 11/16 in across, 19 5/8 in high = 29.7 x 49.8 cm, about 9.1 gal;
  // the 27 in it had was the outside height, 13.2 gal). 65 L: a seller's inside figures, 40 cm x 51.4 cm, about 64.6 L (another seller
  // gives 39.5 cm). Its id stays db35 (Meaningless Key)
  { id: 'db', name: 'DigiBoil', like: 'digiboil', pic: AIO_PICS.digiboil, sizes: [gal('db35', 8, 29.7, 49.8, [30.5, 68.6], 35), measured({ id: 'db65', vol: 65, dia: 40, height: 51.4, outDia: 42, outHeight: 74 })] },
  // (OakBarn Brewery, 2026-12-03: "all the available All in ones including the old Robobrew. Add the graphics"): sizes from the maker's or a
  // retailer's page; inside() from the listed Diameter (Robobrew V3 35 L as the BrewZilla 35 L)
  { id: 'robobrew', name: 'Robobrew', like: 'brewzilla', pic: AIO_MORE_PICS.robobrew, pump: true, sizes: [inside('rb35', 35, 31.8, '', [31.8, 72])] },
  { id: 'foundry', name: 'Anvil Foundry', like: 'foundry', pic: AIO_MORE_PICS.foundry, sizes: [galIn('af6', 6.5, 31.8, 62.2), galIn('af10', 10.5, 31.8, 83.8)] },
  // Braumeister PLUS 20 L and 50 L: the maker's manual (OakBarn Brewery, 2026-12-27, Speidel's Braumeister PLUS manual): 60 cm x 40 cm and
  // 70 cm x 50 cm (outside, as the 10 L's 48 x 30); one heating coil (1200 W, 2000 W, 3200 W), a 27 W pump, a double jacket for cooling.
  // KEPT AS IT WAS (2026-12-28): its size is the finished beer, and the manual's Max filling (12, 25, 55 L) gives a pan (7 to 11 in high);
  // no pot volume is published, so it waits for a measured one
  { id: 'braumeister', name: 'Braumeister', like: 'pot', pic: AIO_MORE_PICS.braumeister, pump: true, has: { aioController: 'builtin', aioPump: 'builtin', aioGrain: 'maltPipe', aioSwitchN: '0', aioDrain: true }, sizes: [[10, 30, 48], [20, 40, 60], [50, 50, 70]].map(([l, d, ht]) => ({ id: `bm${l}`, vol: l, dia: d, height: ht, outDia: d, outHeight: ht })) },
  { id: 'gf', name: 'Grainfather', like: 'grainfather', pic: AIO_PICS.grainfather, pump: true, sizes: [inside('gf30', 30, 29.5 + WALLS_CM, 'G30', [31, 68.5]), { ...inside('gf40', 46, 43 + WALLS_CM, 'G40', [55.5, 72.5]), vol: 40 },
    measured({ id: 'gf70', vol: 70, dia: 43, height: 55.5, label: 'G70', outDia: 43, outHeight: 90 })] }];
// Grainfather (the maker's help page "G30, G40, G70v2 Dimensions", 2026-12-28): inside 295 mm across the G30, 430 mm the G40 (at its rim) and
// the G70, which is 555 mm high inside (80.6 L). The G30's height is not given: it holds its 30 L plus 0.5 L. The G40 (a wide, short boiler, cone below):
// its maximum boil volume, 46 L, is the size it holds. Outside: G30 310 mm across (the maker), G40 555 x 725 mm (a retailer's page);
// G70 43 x 90 cm as before (its outside Diameter is not given)
// BIAB systems are a BIAB and NOT an All in One (OakBarn Brewery, 2026-12-27: "All BIAB are only BIAB Category and NOT All in One"; the
// Ss Brewtech SVBS is the Ss Brewtech BIAB): kept here for a BIAB pick later, never on the All in One list (an older saved list drops them)
export const BIAB_MODELS = [
  // Clawhammer (OakBarn Brewery, 2026-12-27, the maker's listings): 10 gal 14.5 in x 17 in, 20 gal 18.5 in x 19 3/4 in; one element (1650 W
  // at 120 V, 5500 W at 240 V) on a separate PID or touchscreen controller, a pump beside it, a stainless grain basket, valves on its ports
  { id: 'clawhammer', name: 'Clawhammer', like: 'pot', pic: AIO_MORE_PICS.clawhammer, has: { aioController: 'separate', aioPump: 'external', aioGrain: 'basket', aioSwitchN: '0', aioSpigot: true }, sizes: [galIn('ch10', 10, 36.8, 43.2), galIn('ch20', 20, 47, 50.2)] },
  // Ss Brewtech SVBS (OakBarn Brewery, 2026-12-28: "should be listed as Ss Brewtech SVBS"; his specs: 12 gal / 45 L kettle, one Halo
  // element 4600 W at 240 V US, 3200 W EU; a retailer's EU listing gives 38.61 cm across; the maker's guide: a pump in its base, Recirc,
  // Whirlpool and Knockout valves, 3/4 in TC Knockout, a Mash Basket, at least 2 gal in it before the element is on): inside()
  { id: 'ssebiab', name: 'Ss Brewtech SVBS', like: 'pot', pic: AIO_MORE_PICS.ebiab, sizes: [inside('svbs45', 45, 38.6, '12 gal')] },
];
const BIAB_IDS = new Set(BIAB_MODELS.map(m => m.id));
// Which BIAB is it? (OakBarn Brewery, 2026-12-27/28: "All BIAB are only BIAB Category and NOT All in One"; "DigiBoil and the Kegland 40 L HLT
// could go there as well"): one picture for each size of each BIAB system and of the DigiBoil (one click, Rule 2.44), and My own pot.
// A picked one fills in the Size below it (still changed there); My own pot is measured as before
export const BIAB_OWN = 'own';
// pots with their own heater, like a DigiBoil (OakBarn Brewery, 2026-12-27: "Grainfather 40 L is like a DigiBoil"): the Grainfather Sparge
// Water Heater 40 L (the maker's manual: 40 L, 2300 W at 220-240 V, 1500 W US, 2.5 L dead space, on/off and a thermostat dial; the maker's
// page: body 330 mm across, 625 mm high without its lid, outside sizes). Picked for the 40 L HLT (a KegLand unit may have been meant)
// Its inside size: inside() from the maker's 33 cm
export const HEATED_POTS = [{ id: 'gfswh', name: 'Grainfather Heater', like: 'pot', pic: 'Images/Skynet/Vessels/Vessel_Kettle_Tall.svg', sizes: [inside('gfswh40', 40, 33, '', [33, 62.5])] }];
const biabModels = bd => [...BIAB_MODELS, ...aioModelsOf(bd).filter(m => m.like === 'digiboil'), ...HEATED_POTS];
// a pot with its own heater (the DigiBoil, the 40 L heater) is also an HLT or a Brew Kettle (OakBarn Brewery, 2026-12-24: "DigiBoil = an HLT,
// Brew Kettle or BIAB vessel"; 2026-12-27: "Or an HLT or BK"; the 40 L heater the same way is the coordinator's pick): those uses show
// Which kettle is it? with only those pots, My own pot first and picked to start (no click added for a plain kettle)
export const KETTLE_PICK_USES = ['hlt', 'bk', 'bkhlt'];
// only a ready-made one close to the brewer's own Purported Volume is offered (OakBarn Brewery, 2026-12-28: "if the purported Volume is not
// close to a different choice, do not even offer"; "try 10%"): within KETTLE_CLOSE of it either way, by the size it is sold as or its other
// size (alsoL: the DigiBoil 8 gal is also sold as 35 L). No volume: all of them. The one picked is never hidden; My own pot always offered
export const KETTLE_CLOSE = 0.10;
export const biabClose = (z, L) => !(L > 0) || [z.vol, ...(z.alsoL ? [z.alsoL] : [])].some(x => Math.abs(x - L) <= KETTLE_CLOSE * L);
// the brewer's own Purported Volume in liters: My own pot's Size box, or kept from it while a ready-made one is picked (null: none typed)
export function ownLiters(a, v) {
  const pick = a?.[v + 'Biab'], sz = pick && pick !== BIAB_OWN ? a?.[v + 'OwnKeep']?.Size : a?.[v + 'Size'], n = +sz?.volume;
  return n > 0 ? ((sz.units || a?.units) === 'Metric' ? n : n * 3.785411784) : null;
}
const biabTiles = (bd, use, L = null, picked = '') => (use && use !== 'biab' ? [...aioModelsOf(bd).filter(m => m.like === 'digiboil'), ...HEATED_POTS] : biabModels(bd))
  .flatMap(m => (m.sizes || []).map(z => ({ k: `${m.id}.${z.id}`, words: `${m.name} ${z.label || `${z.vol} L`}`, pic: m.pic, m, z })))
  .filter(t => t.k === picked || biabClose(t.z, L));
export const biabChoicesOf = (bd, use, L = null, picked = '') => use && use !== 'biab' ? [[BIAB_OWN, 'My own pot'], ...biabTiles(bd, use, L, picked).map(t => [t.k, t.words])]
  : [...biabTiles(bd, undefined, L, picked).map(t => [t.k, t.words]), [BIAB_OWN, 'My own pot']];
// what the brewer had set on My own pot, kept while a ready-made one is tried and put back when My own pot is picked again (OakBarn Brewery,
// 2026-12-28: "when you switch back to my pot, the purported size should revert to the interview, and if H and D had been entered, back to those
// along with any other things that were set while on my pot"): its Size (Purported Volume, Height, Diameter, Dead Space), How is it heated?,
// Skynet Control? and its parts and their places. null: it was not set (cleared again when put back)
export const OWN_KEEP_KEYS = ['Size', 'Heat', 'Skynet', 'Parts'];
export const ownKeepOf = (a, v) => Object.fromEntries(OWN_KEEP_KEYS.map(k => [k, a?.[v + k] === undefined || a?.[v + k] === '' ? null : JSON.parse(JSON.stringify(a[v + k]))]));
// what goes back on My own pot (OakBarn Brewery, 2026-12-28: "And back to my own pot the type of heat from the Importer"): first what the
// brewer had set on My own pot (kept), then what came from the import (its heat, Skynet Control?, probe), then the usual start (null).
// An element's place never stays behind on a vessel not heated by an element
export function ownBackOf(a, v, importList) {
  const keep = a?.[v + 'OwnKeep'] || {}, low = x => String(x ?? '').trim().toLowerCase(), mine = low(a?.[v + 'Label']);
  const iv = a?.potKind === 'import' && mine && /^v\d+$/.test(v) ? importHotVessels(importList).find(x => low(x.label) === mine) : null;
  const imp = iv ? importPickAnswers(iv, +v.slice(1), { ...a, [v + 'Parts']: undefined }) : {};
  const out = Object.fromEntries(OWN_KEEP_KEYS.map(k => [v + k, keep[k] ?? imp[v + k] ?? null]));
  if (out[v + 'Parts']?.element && out[v + 'Heat'] !== 'element') { const p = { ...out[v + 'Parts'] }; delete p.element; out[v + 'Parts'] = p; }
  return out;
}
export function ownKeepClean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  return { Size: isObj(o.Size) ? o.Size : null, Heat: typeof o.Heat === 'string' && o.Heat ? o.Heat.slice(0, 40) : null, Skynet: typeof o.Skynet === 'boolean' ? o.Skynet : null,
    Parts: isObj(o.Parts) ? partsClean(o.Parts) : null };
}
export const biabPicsOf = (bd, use) => ({ ...Object.fromEntries(biabTiles(bd, use).map(t => [t.k, t.pic])), [BIAB_OWN]: 'Images/Skynet/Vessels/Vessel_Kettle_Basic.svg' });
// the Size a picked BIAB fills in, in the Units: its Diameter and Height, and the size it is sold as (Purported Volume); null: My own pot
export function biabSizeOf(bd, k, units) {
  const t = biabTiles(bd).find(x => x.k === k); if (!t) return null;
  const u = units === 'Metric' ? 'Metric' : 'US', hd = aioSizeOf(t.m, t.z.id, u); if (!hd) return null;
  return sizeClean({ ...hd, volume: Math.round((u === 'Metric' ? t.z.vol : t.z.vol / 3.785411784) * 10) / 10 }, u);
}
// the maker's published outside size of a ready-made model picked for a vessel, in the Units, for its drawing only (OakBarn Brewery,
// 2026-12-28): Skynet's own data, by the model and size picked (a list saved in Default settings keeps no outside size; a User one has none,
// and My own pot is drawn by its own size). null: drawn by its Diameter and Height as before
export const AIO_BASE_IN = 7.375, AIO_BASE_CM = 18.7;
export function outsideOf(a, v, units) {
  const own = [...AIO_MODELS, ...BIAB_MODELS, ...HEATED_POTS], use = a?.[v + 'Use'];
  let z = null;
  const k = a?.[v + 'Biab'];
  if ((use === 'biab' || KETTLE_PICK_USES.includes(use)) && typeof k === 'string' && k !== BIAB_OWN) { const [mi, zi] = k.split('.'); z = own.find(m => m.id === mi)?.sizes.find(x => x.id === zi); }
  else if (use === 'aio' || a?.[v + 'Heat'] === 'aio') { const zi = vesselBoxClean(a?.[v + 'Box'])?.aioVol; z = own.find(m => m.id === a?.[v + 'Aio'])?.sizes.find(x => x.id === zi); }
  // a New All in One the brewer adds: its typed inside size, 7 3/8 in (18.7 cm) taller for its base (OakBarn Brewery, 2026-12-28: "Or add 6.5 in
  // to height for a User one for the outside dimension"; then "Make it 7 3/8 since we know that is a good figure for a real one"); My own pot has no base and is drawn at its own size
  if (!z && (use === 'aio' || a?.[v + 'Heat'] === 'aio') && a?.[v + 'Aio'] === AIO_NOT_LISTED) { const sz = a?.[v + 'Size'];
    if (!(+sz?.diameter > 0 && +sz?.vheight > 0)) return null; const t = sizeIn(sz, units === 'Metric' ? 'Metric' : 'US');
    return { diameter: +t.diameter, vheight: Math.round((+t.vheight + (units === 'Metric' ? AIO_BASE_CM : AIO_BASE_IN)) * 1000) / 1000, units: units === 'Metric' ? 'Metric' : 'US' }; }
  if (!(z?.outDia > 0 && z?.outHeight > 0)) return null;
  const f = units === 'Metric' ? 1 : 1 / 2.54, one = x => Math.round(x * f * 10) / 10;
  return { diameter: one(z.outDia), vheight: one(z.outHeight), units: units === 'Metric' ? 'Metric' : 'US' };
}
const posNum = x => { const n = +x; return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_]{1,24}$/.test(x);
// one All in One as saved: a bad box is dropped, never the All in One (its Name and Like must be there)
export function aioModelClean(m) {
  if (!m || typeof m !== 'object' || !idOk(m.id)) return null;
  const name = String(m.name ?? '').trim().slice(0, 40), like = AIO_LIKES.some(([k]) => k === m.like) ? m.like : 'brewzilla';
  if (!name) return null;
  const pic = typeof m.pic === 'string' && m.pic.trim() && !/^\s*(javascript|data):/i.test(m.pic) ? m.pic.trim().slice(0, 300) : AIO_PICS[like] || AIO_MORE_PICS[like] || AIO_PICS.brewzilla;
  const seen = new Set(), sizes = (Array.isArray(m.sizes) ? m.sizes : []).map(z => { if (!z || !idOk(z.id) || seen.has(z.id)) return null; const vol = posNum(z.vol); if (vol == null) return null; seen.add(z.id);
    const o = { id: z.id, vol }, d = posNum(z.dia), ht = posNum(z.height), l = String(z.label ?? '').trim().slice(0, 16);
    if (d != null) o.dia = d; if (ht != null) o.height = ht; if (l) o.label = l; return o; }).filter(Boolean);
  // a New All in One kept from the Setup Interview (2026-12-27: "It becomes a User Template Vessel"): its User Template and what it has
  const tpl = typeof m.tpl === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(m.tpl) ? m.tpl : '', has = aioHasClean(m.has);
  return { id: m.id, name, like, pic, ...(typeof m.pump === 'boolean' ? { pump: m.pump } : {}), ...(tpl ? { tpl } : {}), ...(has ? { has } : {}), sizes };
}
// the All in Ones: Default settings' list, else Skynet's own
export function aioModelsOf(bd) {
  const seen = new Set(), l = Array.isArray(bd?.aioModels) ? bd.aioModels.map(aioModelClean).filter(m => m && !seen.has(m.id) && seen.add(m.id)) : [];
  return l.length ? l : AIO_MODELS;
}
// an All in One not in Skynet's data: its Size and Parts are asked, and it is built from them (2026-12-27)
export const AIO_NOT_LISTED = 'build';
// not a DigiBoil: it is a single pot with its heat control and thermometer built in, not an All in One (OakBarn Brewery, 2026-12-27:
// "Digiboil is Not an all in one but like a single Pot with an external heat control and thermometer built in. Could be a choice for BIAB")
const aioModelsAsked = bd => aioModelsOf(bd).filter(m => m.like !== 'digiboil' && !BIAB_IDS.has(m.id));
export const aioChoicesOf = bd => [...aioModelsAsked(bd).map(m => [m.id, m.name]), [AIO_NOT_LISTED, 'New All in One']];
export const aioPicsOf = bd => Object.fromEntries(aioModelsAsked(bd).map(m => [m.id, m.pic]));
// an All in One among 2 or more vessels that is one Skynet knows (or one picked before the model was asked): no Size or Parts asked
export const aioKnown = (a, v) => isAioVessel(a, v) && a?.[v + 'Aio'] !== AIO_NOT_LISTED;
// a New All in One's What does it have? answer: the Build Tab All in One's keys (public/aio.js), only good values kept
const AIO_HAS_SELS = { aioController: ['builtin', 'separate'], aioPump: ['builtin', 'external', 'none'], aioGrain: ['maltPipe', 'basket', 'bag', 'none'], aioSwitchN: ['0', '1', '2', '3'] };
export const AIO_HAS_OUTLETS = ['aioSpigot', 'aioDrain', 'aioPumpOut', 'aioRecirc'];
export function aioHasClean(x) {
  if (!x || typeof x !== 'object') return null; const o = {};
  for (const [k, ok] of Object.entries(AIO_HAS_SELS)) if (ok.includes(String(x[k] ?? ''))) o[k] = String(x[k]);
  for (const k of AIO_HAS_OUTLETS) if (x[k] === true) o[k] = true;
  for (const i of [1, 2, 3]) { const w = +x['aioW' + i]; if (Number.isFinite(w) && w > 0 && i <= +(o.aioSwitchN || 0)) o['aioW' + i] = Math.round(w); }
  return Object.keys(o).length ? o : null; }
// what is still on Choose (each of these is a must)
export const aioHasMissing = x => Object.keys(AIO_HAS_SELS).filter(k => !aioHasClean(x)?.[k]);
// a vessel box's All in One: its aioModel, else the first one placed from its Graphic (BrewZilla to start)
export const aioModelOf = (models, id, graphic) => models.find(m => m.id === id) || models.find(m => m.like === (graphic || 'brewzilla')) || models[0] || null;
// the Volume list of an All in One: [size id, the size it is sold as] ('' first: not picked)
export const aioVolumes = m => [['', '(choose)'], ...(m?.sizes || []).map(z => [z.id, z.label || `${z.vol} L`])];
// a size's Height and Diameter, in the Units (inches or cm, one decimal); null for an unknown size
export function aioSizeOf(m, k, units) {
  const z = (m?.sizes || []).find(x => x.id === k); if (!z || z.dia == null || z.height == null) return null;
  const f = units === 'Metric' ? 1 : 1 / 2.54, one = x => Math.round(x * f * 10) / 10;
  return { vheight: one(z.height), diameter: one(z.dia) };
}
// its built-in pump (16. Pump), a Manual Pump: one All in One by its picture (a BrewZilla or Grainfather has one), else its box's 16. Pump
export const AIO_PUMP_LIKES = ['brewzilla', 'brewzilla4', 'grainfather'];
export const AIO_PUMP_MODEL = 'Pump_KegLand_MKII_Poly_Center_Inlet';
// a list saved before 16. Pump (no pump box): Skynet's own All in One with that id, else by its picture
export const aioHasPump = m => typeof m?.pump === 'boolean' ? m.pump : !!AIO_MODELS.find(x => x.id === m?.id)?.pump || AIO_PUMP_LIKES.includes(m?.like);
export const aioPumpOf = (a, v) => v === 'vessel' ? AIO_HEATS.includes(a?.vesselHeat) && AIO_PUMP_LIKES.includes(a?.vesselAio)
  : isAioVessel(a, v) && (() => { try { return interviewPot(a, v).aioPump === true; } catch { return false; } })();
export const aioGraphicOf = (a, v) => { const k = a?.[v + 'Aio']; if (k === AIO_NOT_LISTED) return 'pot';      // its model, picked on its Used for page (2026-12-27)
  const m = k ? aioModelsOf(a).find(x => x.id === k) : null; if (m) return m.like;
  const g = vesselBoxClean(a?.[v + 'Box'])?.graphic; return AIO_LIKES.some(([k]) => k === g) ? g : 'brewzilla'; };
// the make whose makers' data (public/aio.js) fills in an All in One: from its model (a BrewZilla Gen 4 is not a Gen 3), else its picture
const AIO_MAKE_OF_MODEL = { bz3: 'brewzilla', bz4: 'brewzilla4', robobrew: 'brewzilla', gf: 'grainfather', db: 'digiboil', foundry: 'foundry' };
export const aioMakeOf = (a, v) => { const k = a?.[v + 'Aio']; return k === AIO_NOT_LISTED || aioOwnModelOf(a, v) ? 'generic' : AIO_MAKE_OF_MODEL[k] || aioGraphicOf(a, v); };
// its model when it is one kept from a New All in One (it has its own User Template), else null
export const aioOwnModelOf = (a, v) => { const k = a?.[v + 'Aio']; const m = k && k !== AIO_NOT_LISTED ? aioModelsOf(a).find(x => x.id === k) : null; return m?.tpl ? m : null; };
// no simple pot picks any more (OakBarn Brewery, 2026-11-29: "just make all vessels with the exception of the all in Ones ... built from H
// and D"; "Keep only the all in one as they cannot be modified"): every vessel is built from its parts and Size
const simplePot = () => '';
// the three pictures: [row key, words, under them]
// one page for the vessel as Built (OakBarn Brewery, 2026-11-30: "revamp so only one dialog", "Delete Dialog 3.6 and 3.7"): the IPs
// numbered with their list on the left, Built on the right; then the Build Tab page
export const POT_LOOKS = [['Built', '{0}: as Built', 'This is how the vessel will look on Brew Day, built from your answers. On the left each IP (a red circle; dashed is on the Back), numbered as in the list: where pipes, hoses and parts join. A fitting or part missing? ↺ Redo goes back to the parts; ⟲ Start over goes back to how it is heated.'],
  // a 4th (OakBarn Brewery, 2026-11-28: "Add a 4th picture with the Built on the left (no pipes) on the right what it looks like on a Build Tab")
  ['BuildTab', '{0}: on the Build Tab', 'On the left as Built, with no pipes. On the right how it looks on a Build Tab: a red dot where another hose, fitting or pipe would join, at the open end of the last fitting on each IP. No dot where a part fills the IP, such as a Temperature Probe.']];
// a vessel's answers as the Stainless Pot's answers (public/vesselpot.js), to draw it: its size (a sample size when not typed), what it
// is used for, how it is heated and the parts ticked, each in its place. Left and Right as you face it.
export const POT_SAMPLE_SIZE = { US: { diameter: 16, vheight: 18 }, Metric: { diameter: 40, vheight: 45 } };
const acrossOf = place => LAYOUT_PLACES.find(([k]) => k === String(place).slice(1))?.[2] ?? 0.5;
const sideOfPlace = place => acrossOf(place) < 0.5 ? 'left' : 'right';
// 4d. Process on the vessel box: the Process that uses the vessel's temperature, from its General Type, 1 to 4 of each (OakBarn Brewery,
// 2026-11-30: "Based on General Type above BK, MLT, HLT"; "we are going to have extra skn_Boil_Temp_n, skn_Mash_Temp_n and skn_HLT_Temp_n,
// n from 1 to 4, all Process")
export const VESSEL_PROCESS = { 'Brew Kettle': 'skn_Boil_Temp', 'Mash Tun': 'skn_Mash_Temp', HLT: 'skn_HLT_Temp' };
export const vesselProcesses = vtype => VESSEL_PROCESS[vtype] ? [1, 2, 3, 4].map(n => `${VESSEL_PROCESS[vtype]}_${n}`) : [];
// the boxes of a vessel's box that are kept (what was changed from the answers before it): the parts, never its size or Label
export const VESSEL_BOX_KEYS = ['aioModel', 'aioPump', 'vtype', 'process', 'outlet', 'outletValve', 'falseBottom', 'tempKind', 'probeType', 'tempMount', 'probe', 'tangential', 'tangentialValve',
  'sight', 'volSensor', 'float1', 'float1Ht', 'float1Nc', 'float2', 'float2Ht', 'float2Nc', 'heat', 'heater', 'heaterHt', 'heaterMethod', 'heaterMethodPicked', 'heater2', 'heater2Ht', 'heater2Method', 'gas', 'igniter',
  'sparge', 'spargeShut', 'spargeTee', 'spargeProbeType', 'steam', 'steamIp', 'steamFit', 'steamReducer', 'herms', 'hermsMat', 'hermsIn', 'hermsProbe', 'graphic', 'processMash', 'processHlt', 'aioVol', 'probeMove', 'spargeProbeMove'];
const VESSEL_BOX_MAPS = ['extras', 'extraFits', 'extraNames'];
// a vessel's box as kept: only its known boxes, plain values (null: nothing changed)
export function vesselBoxClean(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = {};
  for (const k of VESSEL_BOX_KEYS) if (v[k] !== undefined && v[k] !== null && ['string', 'number', 'boolean'].includes(typeof v[k])) o[k] = v[k];
  if (o.igniter) o.igniter = ignitionKey(o.igniter) || o.igniter;      // the 10B. Igniter of before the Gas Burner (Rule 6.49): Flat Plate is Electronic ...
  for (const k of VESSEL_BOX_MAPS) if (v[k] && typeof v[k] === 'object' && !Array.isArray(v[k])) o[k] = Object.fromEntries(Object.entries(v[k]).filter(([, x]) => ['string', 'boolean'].includes(typeof x)));
  return Object.keys(o).length ? o : null;
}
// what a vessel's box changed from the vessel built from the answers before it (base): only those are kept
export function vesselBoxDiff(w, base) {
  const o = {};
  for (const k of VESSEL_BOX_KEYS) if (w[k] !== undefined && String(w[k]) !== String(base[k] ?? '')) o[k] = w[k];
  for (const k of VESSEL_BOX_MAPS) if (JSON.stringify(w[k] || {}) !== JSON.stringify(base[k] || {})) o[k] = w[k] || {};
  // a Gas Burner's 10A. Gas and 10B. Igniter are kept as picked, even when they are the Default: a later change of the Default never changes them
  if (w.heat === 'gas') for (const k of ['gas', 'igniter']) if (w[k]) o[k] = w[k];
  // 11A. Sparge Return and 12A. Steam Slayer IP (musts, 2026-12-19) are kept as picked too, so a pick that is the same as the start stays picked
  if (w.sparge && w.sparge !== 'none' && w.spargeShut) o.spargeShut = w.spargeShut;
  if (w.steam && w.steam !== 'none' && w.steamPick) { o.steamIp = w.steamIp; o.steamFit = w.steamFit; }
  return vesselBoxClean(o);
}
// the Process names (skn_Boil_Temp_n, skn_Mash_Temp_n, skn_HLT_Temp_n) a vessel uses: an All in One Skynet runs uses all three; any other
// vessel its 4D. Process when it has an Electronic probe
export const processNamesOf = (w, a, v) => processFieldsOf(w, a, v).map(([f]) => w[f]).filter(x => x && x !== 'none');
// the Process boxes a vessel has, each with the General Type its names are for: an All in One Skynet runs has all three (4C. Boil, 4D. Mash,
// 4E. HLT); any other vessel its 4C. Process when it has an Electronic probe and a Brew Kettle, Mash Tun or HLT General Type
export const PROCESS_ROLES = [['process', 'Brew Kettle', 'Boil'], ['processMash', 'Mash Tun', 'Mash'], ['processHlt', 'HLT', 'HLT']];
// the Process name a vessel is designated when its Used for is ticked, on a blue pop-up with ✔ Acknowledge, every time (OakBarn Brewery,
// 2026-12-14, 804 test 4.3 picture, typos fixed: "Since this is the first Brew Kettle vessel you are creating, it is assumed that this is
// your primary Brew Kettle and has been designated as such by default ..."; "Also comes up for HLTs and Mash Tuns"; "put in the correct
// nomenclature"; picked "Blue Pop-up"): one pop-up per job (BK and HLT: two), numbered by the vessels before it with that job
const DESIG_JOBS = { bk: [['Brew Kettle', 'Brew Kettles', 'Boil']], hlt: [['Hot Liquor Tank', 'Hot Liquor Tanks', 'HLT']], bkhlt: [['Brew Kettle', 'Brew Kettles', 'Boil'], ['Hot Liquor Tank', 'Hot Liquor Tanks', 'HLT']], mlt: [['Mash Tun', 'Mash Tuns', 'Mash']] };
const ORDINALS = ['first', 'second', 'third', 'fourth'];
export function designationPops(a, v, use) {
  const n = +String(v).replace(/^v/, ''); if (!(n >= 1) || !DESIG_JOBS[use]) return [];
  return DESIG_JOBS[use].map(([one, many, job]) => {
    const i = 1 + Array.from({ length: n - 1 }, (_, k) => a?.[`v${k + 1}Use`]).filter(u => DESIG_JOBS[u]?.some(([o]) => o === one)).length;
    const name = `skn_${job}_Temp_${i}`;
    if (i > 4) return { title: `${one} ${i}`, lines: [`This is ${one} ${i}. There are 4 ${job} Process names, skn_${job}_Temp_1 to skn_${job}_Temp_4, and the vessels before it use them.`,
      'Pick its Process name, or None, on Brewing Processes after the last vessel.'] };
    if (i === 1) return { title: `${one}: ${name}`, lines: [`Since this is the first ${one} vessel you are creating, it is assumed that this is your primary ${one} and it has been designated as such by default. It is used in Brew Day Processes as the "${one}". If you add any more ${many}, they will be designated as ${one} 2 and so on. You will be given an opportunity to change the order later if you add more ${many}.`,
      `The designation is ${name}. A second ${one} would be skn_${job}_Temp_2 ...`] };
    return { title: `${one} ${i}: ${name}`, lines: [`Since this is the ${ORDINALS[i - 1]} ${one} vessel you are creating, it has been designated as ${one} ${i} by default. You will be given an opportunity to change the order on Brewing Processes after the last vessel.`,
      `The designation is ${name}.`] };
  });
}
// the jobs an All in One does: a DigiBoil heats water only, so only an HLT Process name (OakBarn Brewery, 2026-12-14, 804 test 4.41 picture:
// "HLT Only"; the maker: "not designed for Brew In Bag or mashing directly in the unit")
export const AIO_HLT_ONLY = ['digiboil'];
export const aioRolesOf = w => AIO_HLT_ONLY.includes(w?.graphic) ? PROCESS_ROLES.filter(([f]) => f === 'processHlt') : PROCESS_ROLES;
export const processFieldsOf = (w, a, v) => w.aio ? (automateOff(a) || a?.[v + 'Skynet'] === false ? [] : aioRolesOf(w).map(([f, t]) => [f, t])) : w.oneAll ? PROCESS_ROLES.map(([f, t]) => [f, t])
  : w.tempKind === 'electronic' && VESSEL_PROCESS[w.vtype] ? [['process', w.vtype]] : [];
// the vessels that could do each job (a General Type: Brew Kettle, Mash Tun, HLT), as [vessel, its Process box]. Two or more for one job:
// every one of them starts on Choose, and the names are picked on Brewing Processes after the last vessel (OakBarn Brewery, 2026-12-14,
// his 4.39 Vessel # 6 picture, typos fixed: "If there is more than 1 possible BK then we need to be able to set the Boil Process, but it has
// to be at the end of the Vessel Build as there may only be one. So if more than one, all become Choose. Also true for extra Mash Tun (or
// All In One) and HLTs"). Only one: it keeps the first name free, as before
export function processCandidates(a) {
  const n = vesselCountOf(a?.vesselCount) || 0, out = Object.fromEntries(PROCESS_ROLES.map(([, t]) => [t, []]));
  if (n < 2) return out;
  for (let u = 1; u <= n; u++) { const k = 'v' + u; let w = null; try { w = interviewPot(a, k, true, new Set(), false); } catch { continue; }
    for (const [f, t] of processFieldsOf(w, a, k)) out[t].push([k, f]); }
  return out;
}
// the jobs (General Types) two or more vessels could do
export const processSharedOf = a => Object.entries(processCandidates(a)).filter(([, l]) => l.length > 1).map(([t]) => t);
// Brewing Processes, the page after the last vessel: for each job two or more vessels could do, a row for each of those vessels with its pick
// ('' = Choose, 'none' = None, or a name) and the names the other vessels of that job already have (⛔)
export function processPickRows(a) {
  const c = processCandidates(a);
  return PROCESS_ROLES.filter(([, t]) => c[t].length > 1).map(([, t, word]) => {
    const vs = c[t].map(([v, f]) => { let w = {}; try { w = interviewPot(a, v); } catch { }
      return { v, f, n: +v.slice(1), label: String(a?.[v + 'Label'] ?? '').trim() || `Vessel ${v.slice(1)}`, type: w.aio ? 'All in One' : w.vtype || t, value: w[f] ?? '' }; });
    for (const x of vs) x.taken = new Map(vs.filter(y => y !== x && y.value && y.value !== 'none').map(y => [y.value, y.n]));
    return { vtype: t, word, names: vesselProcesses(t), vessels: vs };
  });
}
// the vessels still on Choose on Brewing Processes: none left, Next ▶ goes on
export const processPickMissing = a => processPickRows(a).flatMap(r => r.vessels.filter(x => !x.value).map(x => ({ ...x, word: r.word })));
// one name, one vessel (OakBarn Brewery, 2026-12-03, his 4.5 picture: "once a skn_Boil_Temp_1 is used, it is locked and gets the Do Not
// Enter on any other Vessel"): the names the vessels before v use; a vessel not set by hand starts on the first one free
export function processTakenBefore(a, v) {
  const t = new Set(), n = /^v\d+$/.test(v) ? +v.slice(1) : 0;
  // a name picked by hand on a vessel after it is taken too
  for (let u = n + 1; n && u <= vesselCountOf(a?.vesselCount); u++) { const bx = vesselBoxClean(a?.[`v${u}Box`]) || {}; for (const f of ['process', 'processMash', 'processHlt']) if (bx[f]) t.add(bx[f]); }
  for (let u = 1; u < n; u++) { const k = 'v' + u, w = interviewPot(a, k, true, t); for (const x of processNamesOf(w, a, k)) t.add(x); }
  return t;
}
// every Process name another vessel uses, with that vessel's number (for the ⛔): the ones before it as they are, the ones after it only
// when picked by hand (a vessel after it not set by hand moves on to a free one)
export function processTakenBy(a, v) {
  const by = new Map(), n = /^v\d+$/.test(v) ? +v.slice(1) : 0, t = new Set();
  if (!n) return by;
  for (let u = 1; u <= vesselCountOf(a?.vesselCount); u++) { if (u === n) continue; const k = 'v' + u;
    if (u < n) { const w = interviewPot(a, k, true, new Set(t)); for (const x of processNamesOf(w, a, k)) { t.add(x); if (!by.has(x)) by.set(x, u); } continue; }
    const bx = vesselBoxClean(a?.[k + 'Box']) || {}, w = interviewPot(a, k);
    for (const f of ['process', 'processMash', 'processHlt']) if (bx[f] && processNamesOf(w, a, k).includes(bx[f]) && !by.has(bx[f])) by.set(bx[f], u); }
  return by;
}
// each Tick Box of the parts page and the box's drop down it opens (Rule 2.82); End Cap and Open Fitting open 14. Additional IP
export const TICK_FIELDS = [['skirt', 'outlet'], ['tangential', 'tangential'], ['sight', 'sight'], ['sparge', 'sparge'], ['steamSlayer', 'steam'], ['element2', '_h2']];
// General Type from What is Vessel n used for? (OakBarn Brewery, 2026-12-13, his 4.32 / 4.34 pictures: Other ticked and typed HERMS Bath,
// the vessel box still showed Brew Kettle and handed it skn_Boil_Temp_1): Other is the user's own General Type, USER: HERMS Bath (Rule
// 19.5), so it gets no Boil, Mash or HLT Process name (4C. Process None); Other with nothing typed is USER: Other
export const vesselTypeOfUse = (a, v) => { const use = a?.[v + 'Use'];
  return use === 'other' ? vbUserType(useWords(a, v) || 'Other') : { mlt: 'Mash Tun', hlt: 'HLT', biab: 'BIAB' }[use] || 'Brew Kettle'; };
export function interviewPot(a, v, box = true, taken = null, share = true) {
  const units = a?.units === 'Metric' ? 'Metric' : 'US', size = a?.[v + 'Size'] || {}, p = { ...partsClean(a?.[v + 'Parts']) }, heat = a?.[v + 'Heat'], use = a?.[v + 'Use'];
  const typed = +size.diameter > 0 && +size.vheight > 0, sz = typed ? sizeIn(size, units) : POT_SAMPLE_SIZE[units];
  for (const k of Object.keys(p)) if (!partOk(k, use)) delete p[k];      // a part its use does not have (a Steam Slayer on a Mash Tun, 2026-12-27; a Cleanout Door off a Mash Tun, 2026-12-31)
  const cleanout = p.cleanout || '';      // a door, not an IP: kept on the vessel for its Layout
  const vtype = vesselTypeOfUse(a, v), label = String(a?.[v + 'Label'] ?? '').trim() || { mlt: 'MLT', hlt: 'HLT', bk: 'BK', bkhlt: 'BK', biab: 'BIAB' }[use] || 'Vessel';      // the Label typed on its first page (2026-11-30)
  const simple = v === 'vessel' ? simplePot(a) : '', base = v === 'vessel' && SIMPLE_HEATS.includes(heat) && heat !== 'noheat' ? heat : '';
  if (simple) { for (const k of Object.keys(p)) delete p[k]; if (simple.startsWith('outletProbe')) p.probe = PART_SPOT.probe; }
  const probe = !p.probe ? 'none' : p.probe[0] === 'b' ? ({ 0: 'backLeft', 1: 'backRight' }[acrossOf(p.probe) < 0.4 ? 0 : acrossOf(p.probe) > 0.6 ? 1 : 2] || 'backCenter')
    : acrossOf(p.probe) < 0.4 ? 'left' : acrossOf(p.probe) > 0.6 ? 'right' : 'centerOut';
  const electric = heat === 'element' || heat === 'bottom' || heat === 'aio' || AIO_HEATS.includes(heat), gas = ['gasburner', 'turkeyfryer'].includes(heat);
  const w = potStart({ label, vtype, units, diameter: +sz.diameter, vheight: +sz.vheight, sample: !typed, base,
    outlet: simple === 'plain' ? 'none' : v === 'vessel' && a?.potKind === 'one' && p.skirt && ['spigot', 'ball'].includes(onePotClean(a?.onePot)?.outlet) ? 'spigot' : p.skirt === 'bottom' || p.skirt === 'drain' ? p.skirt : p.skirt === 'fmlc' ? 'midlow' : 'low', tempKind: !p.probe ? 'none' : simple || a?.automation === 'none' ? 'analog' : ['analog', 'external'].includes(a?.defTempKind) ? a.defTempKind : 'electronic',      // Temperature Defaults (2026-12-05); External (2026-12-06)
    ...(a?.defTempMount === 'direct' ? { tempMount: 'direct' } : {}), gas: ['ng', 'hplp', 'lplp'].includes(a?.defGas) ? a.defGas : '', igniter: IGNITER_PICKS.includes(ignitionKey(a?.defIgniter)) ? ignitionKey(a.defIgniter) : '',      // 10A and 10B start on Default settings' Gas Defaults, else Choose (OakBarn Brewery, 2026-12-18)
    tangential: p.tangential ? sideOfPlace(p.tangential) : 'none', sparge: p.sparge ? sideOfPlace(p.sparge) : 'none', spargeShut: '',      // 11A. Sparge Return starts on Choose, a must with a Sparge Arm (OakBarn Brewery, 2026-12-19)
    steam: p.steamSlayer ? sideOfPlace(p.steamSlayer) : 'none', sight: p.sight || 'none', probe,
    heat: electric || (p.element2 && !gas) ? 'element' : gas ? 'gas' : 'none', heater: isHeaterPlace(p.element || (!electric && p.element2)) ? (p.element || p.element2) : 'bmlr',      // where its parts page put it (2026-12-14)
    // no Manual Valve assumed on the Outlet or Tangential Inlet (OakBarn Brewery, 2026-11-30: "Do not assume a manual valve on an outlet.
    // We will ask later"): the openings are left open until the Manual Valve pages
    ...(simple ? { outletValve: simple.endsWith('Elbow') ? 'mballElbow' : 'mball', tangentialValve: 'none', simplePot: simple } : { outletValve: a?.hsvOutletValve || '', tangentialValve: a?.hsvTangentialValve || '' }) });      // Choose: nothing picked yet (OakBarn Brewery, 2026-12-05: "Why is this not Choose?")
  // what was changed on the vessel's box (its Height, Diameter and Label are its Size and Label answers); the Manual Valve pages after
  // it still set the valves
  if (w.tempKind === 'electronic' && !w.probeType && a?.defProbeType) w.probeType = a.defProbeType;      // Default settings' Probe Type (2026-12-02)
  // its Dead Space (typed, or worked out from the Dead Space from the top) and Safe Element Volume go on the vessel it builds (OakBarn
  // Brewery, 2026-12-10: "Dead space did not get set in the interview": the Size page kept them, the built vessel had them blank)
  if (typed) { const ds = num(sz.deadspace) ?? (deadSpaceOf(sz, units) === '' ? null : deadSpaceOf(sz, units)), sf = sizeSafe(sz, units);
    if (ds !== null) w.deadspace = ds; if (sf) w.safeVolume = sf; }
  // a box saved on Choose ('') picked nothing: the Hot Side Vessel Default (Vessel 1's, Rule 2.81) still fills it (OakBarn Brewery,
  // 2026-12-09, his 4.12 Vessel # 2 picture: "default saved on vessel 1. This is not defaulted")
  const bx = box ? vesselBoxClean(a?.[v + 'Box']) : null; if (bx) { for (const k of ['outletValve', 'tangentialValve']) if (bx[k] === '') delete bx[k]; Object.assign(w, bx); }
  // 12A. Steam Slayer IP: Choose until picked here or on the Manual Valves page, a must when the vessel has a Steam Slayer (OakBarn Brewery,
  // 2026-12-19: "Steam slayer Mandatory when there is one"); the build still has its 1.5 TC start
  w.steamPick = bx?.steamIp ? steamPickOf(w) : '';
  if (cleanout) w.cleanout = cleanout;      // where its Cleanout Door is (a Mash Tun, 2026-12-31)
  // a part not ticked on its parts page: its drop down on the box is None and locked (OakBarn Brewery, 2026-12-07, his 4.4 / 4.5 picture,
  // typos fixed: "If the Checkboxes are unchecked, the choices are not available in a DDLB. All in all dialogs of the Interview")
  if (!simple) { w._noPart = {};
    for (const [k, f] of TICK_FIELDS) if (!p[k]) { w._noPart[f] = k; w[f] = 'none'; }
    if (!p.element2 && w._noPart._h2) w.heater2 = 'none';
    if (!p.endcap && !p.openfit) { w._noPart.xp0 = 'endcap'; delete w.extras; delete w.extraFits; delete w.extraNames; } }
  // 11C. Sparge Probe: on the Default Probe Type, Vessel 1's, until picked (OakBarn Brewery, 2026-12-06: "Default this to the same default as
  // Vessel 1 Temperature Probe Default")
  if (!w.spargeProbeType && (a?.defProbeType || w.probeType)) w.spargeProbeType = a?.defProbeType || w.probeType;
  // 4d. Process: one of its General Type's; not set by hand, the first one no vessel before it uses
  // a job two or more vessels could do (Brewing Processes, 2026-12-14): in order until picked here or on Brewing Processes; None is a pick
  const shared = share && /^v\d+$/.test(v) ? processSharedOf(a) : [];
  w._procShared = shared;
  const tk = /^v\d+$/.test(v) ? taken || processTakenBefore(a, v) : new Set(), free = (k, l, t) => {
    // in order until picked (OakBarn Brewery, 2026-12-14, picked "Start in order, change at end" on his 804 test 4.3 markup): the first one
    // free, as with one vessel (more vessels than names: Choose); a pick here or on Brewing Processes (None too) is kept
    if (shared.includes(t)) { const x = bx?.[k]; w[k] = x === 'none' || l.includes(x) ? x : l.find(y => !tk.has(y)) || ''; return; }
    if (!(l.includes(w[k]) && bx?.[k] !== undefined)) w[k] = l.find(x => !tk.has(x)) || l[0] || ''; };
  free('process', vesselProcesses(w.vtype), w.vtype);
  // One Pot (one Hot Side vessel) with an Electronic probe does every job: a Boil, a Mash and an HLT Process name, as an All in One and a BIAB
  // (OakBarn Brewery, 2026-12-14, 804 test: "one pot gets all three Brew, HLT and Mash same as all in one and BIAB")
  // a BIAB does all three jobs in its one pot, as one vessel does (OakBarn Brewery, 2026-12-27: "A BIAB is sort of a Skynet Controlled All In One")
  const biab = w.vtype === 'BIAB';      // Used for BIAB, or BIAB picked as its General Type on its box
  if (biab) w.aioGrain = 'bag';
  if ((v === 'vessel' || biab) && w.tempKind === 'electronic' && !w.aio) { w.oneAll = true; for (const [k, t] of PROCESS_ROLES) free(k, vesselProcesses(t), t); }
  // an All in One among 2 or more vessels: its own box (OakBarn Brewery, 2026-12-02, his 4.5 picture): All in One, Center Low Outlet,
  // an Electronic probe inside it, Electric Heating Element(s), a Process name for each of Boil, Mash and HLT, and its Graphic
  // the model picked on its Used for page: its picture and size list; Not on our list: built from its Size and Parts answers (2026-12-27)
  const aioPick = heat === 'aio' && v !== 'vessel' ? a?.[v + 'Aio'] : undefined, own = aioPick === AIO_NOT_LISTED;
  if (heat === 'aio' && v !== 'vessel') { Object.assign(w, { aio: true, vtype: 'All in One', heat: 'element', skynet: false }, own ? { aioOwn: true, graphic: 'pot', aioModel: '' } : { outlet: 'low', tempKind: 'electronic' });
    const m = aioPick && !own ? aioModelsOf(a).find(x => x.id === aioPick) : null;
    // none is an open IP: each has a Manual Valve (OakBarn Brewery, 2026-12-27: "none are open IPs as they all have a Manual Valve"; a
    // BrewZilla's spigot points down), so its Outlet (a known one or a New All in One) starts on a Manual Ball Valve with Elbow until changed
    if ((m || own) && !bx?.outletValve) w.outletValve = 'mballElbow';
    if (m) { if (w.aioModel !== m.id) { w.aioModel = m.id; if (!(m.sizes || []).some(z => z.id === w.aioVol)) w.aioVol = ''; } w.graphic = m.like; }
    if (own) { delete w.aioVol; if (typeof bx?.aioPump !== 'boolean') w.aioPump = aioHasClean(a?.[v + 'AioHas'])?.aioPump === 'builtin'; }
    if (!AIO_LIKES.some(([k]) => k === w.graphic)) w.graphic = 'brewzilla';
    // 16. Pump: its built-in pump, a Manual Pump; ticked to start when the All in One has one (Default settings' All in Ones)
    if (typeof w.aioPump !== 'boolean') w.aioPump = aioHasPump(aioModelOf(aioModelsOf(a), w.aioModel, w.graphic));
    // a DigiBoil: its HLT name only (4.41 picture: "HLT Only"), no Boil or Mash name
    const roles = aioRolesOf(w); for (const [k] of PROCESS_ROLES) if (!roles.some(([f]) => f === k)) delete w[k];
    for (const [k, t] of roles) free(k, vesselProcesses(t), t); }
  // the Manual Valves picked on the Plan (VALVE_PAGES, one page a vessel): a Motorized one is kept as on the vessel's box; not asked leaves
  // the box's; a QD on the valve's end. The Sparge Return's is its Inlet Shutoff
  // (asked only on the Plan, New to IoT Arduino and Know IoT Brewery not Wired)
  if (['newiot', 'knowiot'].includes(automationOf(a))) for (const [k, , field, vf, choices] of VALVE_PLACES) { if (!vf || !w[field] || w[field] === 'none') continue; const x = a?.[`${v}${k}Valve`];
    if (choices.some(([m]) => m === x)) w[vf] = x;
    if (field !== 'sparge' && w[vf] && w[vf] !== 'none' && a?.[`${v}${k}ValveConn`] === 'qd') w[field + 'Qd'] = true;
    if (field !== 'sparge' && w[vf] && w[vf] !== 'none' && ['hose', 'pipe'].includes(a?.[`${v}${k}ValveConn`])) w[field + 'Conn'] = a[`${v}${k}ValveConn`]; }
  // the Steam Slayer's IP: what the Steam row put there, and its Reducer (2026-12-04)
  if (w.steam && w.steam !== 'none') { w.steamFit = steamFitOf(w, a?.[`${v}SteamValve`] || w.steamFit);      // the box's 12A or the Steam row, the last one set (2026-12-06)
     w.steamReducer = w.steamFit[0] === 'r' ? 'reducer' : 'none'; }
  // the Additional Heating Element: Heater 2, on the other side from Heater 1
  if (p.element2 && electric) w.heater2 = isHeaterPlace(p.element2) && p.element2 !== w.heater ? p.element2 : heaterOther(w.heater);
  // an End Cap is an Additional IP closed with an End Cap; an Open Fitting (hole) is one left open (Open IP). Its Fitting and IP Type
  // changed on the vessel's box are kept (OakBarn Brewery, 2026-12-13: "replace with fitting")
  for (const [k, f] of [[p.openfit, 'none'], [p.endcap, 'endcap']]) { if (!k) continue;
    if (!w.extras?.[k]) w.extras = { ...(w.extras || {}), [k]: 'TC 1.5' };
    if (w.extraFits?.[k] === undefined) w.extraFits = { ...(w.extraFits || {}), [k]: f }; }
  { const o = outsideOf(a, v, units); if (o) w.drawSize = o; }      // the maker's outside size, for its drawing only (2026-12-28)
  return w;
}
// ⧉ Copy: an exact copy of a vessel built before (how heated, used for, its parts, its size) into vessel `to`, then its questions start
// at the first one so anything can be changed (OakBarn Brewery, 2026-11-28: "a Copy Button to make an exact copy of a previous build but
// start at the first question of a vessel build so things can be changed"). Returns the answers copied.
// not what it is used for (OakBarn Brewery, 2026-12-15: "in copying a Vessel from another, the type does not need to be copied"; "It might
// have been filled in from the import so just leave it alone"): the vessel's own Used for stays as it is
export const VESSEL_COPY_KEYS = ['Heat', 'Parts', 'Box', 'Size'];
export function copyVessel(a, from, to) {
  const out = {};
  for (const k of VESSEL_COPY_KEYS) { const x = a?.[`v${from}${k}`]; if (x === undefined || x === null || x === '') continue; out[`v${to}${k}`] = typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
  return out;
}
// ⧉ Copy on a vessel's Size page and its parts page (Vessel 2 on, OakBarn Brewery, 2026-12-23: "a Copy Vessel Dimension option. The HLT and
// Brew Kettle will be the same"; "a Copy Vessel here as well"; "Similar to what we have when building your own vessels"): the same row of
// ⧉ Copy Vessel n buttons, but each copies only that page's answer (Size or Parts). A copy, not a link
export const VESSEL_PAGE_COPY = /^v(\d+)(Size|Parts)$/;
export function copyVesselPage(a, from, to, key) {
  const x = a?.[`v${from}${key}`]; if (x === undefined || x === null || x === '' || (typeof x === 'object' && !Object.keys(x).length)) return {};
  return { [`v${to}${key}`]: typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x };
}
// ⧉ Copy on a pump's first question (Pump 2 on), as for the vessels (OakBarn Brewery, 2026-11-30: "add copy of pump just like with the
// vessels"): its Pump Type, picture and box; not its Label or Voice Command (each pump has its own). Returns the answers copied.
export const PUMP_COPY_KEYS = ['Type', 'Model', 'Box'];
export function copyPump(a, from, to) {
  const out = {};
  for (const k of PUMP_COPY_KEYS) { const x = a?.[`p${from}${k}`]; if (x === undefined || x === null || x === '') continue;
    const c = typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; if (k === 'Box') { delete c.label; delete c.apiName; } out[`p${to}${k}`] = c; }
  return out;
}
// ⧉ Copy on a fermentor's first question (Fermentor 2 on), as for the vessels and pumps (OakBarn Brewery, 2026-12-24: "Copy Fermentor 1,
// 2, n"; "Type, control and Volume"): its kind, how it is cooled (Skynet Control? and a Chamber's Method of Control) and its size; never
// its Label, its Temperature, Probe Types or anything on a Port. Returns the answers copied.
export const FERM_COPY_KEYS = ['Type', 'Fits', 'Small', 'Shape', 'Cool', 'Skynet', 'ChMethod', 'Size', 'SizeL', 'Drain', 'DrainOf'];
export function copyFermentor(a, from, to) {
  const out = {};
  for (const k of FERM_COPY_KEYS) { const x = a?.[`f${from}${k}`]; if (x === undefined || x === null || x === '') continue; out[`f${to}${k}`] = typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x; }
  // Use Suggested ticked on the one copied: ticked here too, with this fermentor's own suggested name (OakBarn Brewery, 2026-12-29, his 4.17
  // picture: "copy should include having the use suggested button clicked if it was in the copied vessel"); a typed Label is never copied
  if (a?.[`f${from}Label`] === `Fermentor ${from}`) out[`f${to}Label`] = `Fermentor ${to}`;
  return out;
}
// the fermentor number of a fermentor's first question (f3Type: 3), or 0
export const fermentorOfType = id => { const m = /^f(\d)Type$/.exec(id || ''); return m ? +m[1] : 0; };
// the pump number of a pump's first question (p3Type: 3), or 0
export const pumpOfType = id => { const m = /^p(\d)Type$/.exec(id || ''); return m ? +m[1] : 0; };
// the vessel number of a vessel's first question (v3Use: 3, What is Vessel 3 used for?, since 2026-12-14), or 0
export const vesselOfFirst = id => { const m = /^v(\d)Use$/.exec(id || ''); return m ? +m[1] : 0; };
// every vessel of 2 to 6, Vessel 1 first
export const VESSEL_NUMS = Array.from({ length: VESSELS_MAX }, (_, i) => i + 1);
export const ALL_VESSEL_ROWS = VESSEL_NUMS.flatMap(n => vesselRows(n));
// ---- The Cold Side (OakBarn Brewery, 2026-11-27: "next PR Cold side, and Change to 9 Fermentors as the Manifolds are easier on the
// cold side"; "How cooled or Not. One Option is always a Fermentation Chamber for cooling. Peltier is another option for cooling,
// Manual Ice Bath also, Glycol"): Number of Fermentors, 1 to 9, then How is it cooled? for each fermentor
export const FERMENTORS_MIN = 1, FERMENTORS_MAX = 9;
export const fermentorCountOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= FERMENTORS_MIN && n <= FERMENTORS_MAX ? n : null; };
// Peltier: Externally Controlled is ticked to start, with no Interface or Port, like a Manual control; unticked, Skynet runs it from
// two Ports (below), and the wiring it needs shows (OakBarn Brewery, 2026-11-30: "Peltier Controls are normally external and more like
// Manual Valves. Just that they need to be set"; "Almost always external"; "the User must create the wiring to conform with how Skynet
// Deadband works so you will need an Instruction sheet on what wiring is needed"; "have the Interface and Port Do Not enter and defaulted
// to External Controlled Ticked")
// Not ticked, it heats and cools with two Ports (OakBarn Brewery, 2026-11-30: "since it both heats and cools, I would assume 2"; DIY
// Peltier builds swap its polarity with two relays): Peltier Cool and Peltier Heat, run by a Fermentor Control on the fermentor's probe,
// which never turns both on and waits between them
export const PELTIER_DB_POP = { title: 'Peltier run by Skynet: the wiring it needs', lines: [
  'Skynet runs it with two Ports: Peltier Cool and Peltier Heat. Its Fermentor Control and the Temperature Probe in this fermentor pick which one is on.',
  'Each Port drives a relay rated for the Peltier\'s current. The two relays are wired to swap the Peltier\'s + and -: Cool sends power one way, Heat the other way. A ready made H-bridge or polarity reversing relay module does the same.',
  'Skynet never turns both on together, and waits between them (the Changeover wait).',
  'The Peltier\'s own DC power supply (most are 12 V) goes through the relays, never through the Interface board. Keep its fans on whenever it has power.',
  'Its Setpoint and Offsets are set later, on its Fermentor Control on the Build Tab.'] };
// how it is cooled ("Glycol can be Coil or Jacket")
// a Peltier's Skynet Control? starts unticked: almost always external (OakBarn Brewery, 2026-11-30: "Almost always external")
export const PELTIER_SKYNET_START = false;
// Skynet Control? under every heat source and every way of cooling (OakBarn Brewery, 2026-12-04, his 4.2 picture: "need Options for Skynet
// Control. Unchecked becomes manual widget with confirmation"; his 4.25 picture: "All get this extra Check Box"; "Blue Pop-up Good but also
// one for Manual Control. All get the Blue Pop-up with Acknowledgement for Skynet or Manual"). One tick per vessel (v<n>Skynet) or fermentor
// (f<n>Skynet), shown under the one ticked; changing the heat or cooling puts it back to that one's start.
// ticked: Skynet runs it from a Port (a heater on a relay or SSR, a gas valve and igniter ...); unticked: a Manual Widget with a confirmation.
// an All in One (BrewZilla ...) starts Manual (OakBarn Brewery, 2026-12-13: "All in One Brewzilla are all manual items so do not need to be here"); tick
// Skynet Control? only when its heater and probe are on Interface Ports
export const HEAT_SKY_START = { element: true, gasburner: true, electricstove: false, gasstove: false, hotplate: false, turkeyfryer: false, bottom: true, aio: false };
export const COOL_SKY_START = { chamber: true, glycolcoil: true, glycoljacket: true };
// Skynet Control Defaults (OakBarn Brewery, 2026-12-05: "A New Default section dealing with Skynet Control. In that section: 1. Heating
// Elements, 2. Peltier Control (and all other Fermentation Cooling Type Controls)"): what a Skynet Control? tick starts as, set on Default
// settings; the Panel hands the saved defaults in (setSkyDefaults). Not set: the starts above
export const SKY_DEFAULTS = [['skyElement', 'Heating Elements', ['element', 'bottom'], true], ['skyChamber', 'Fermentation Chamber', ['chamber'], true],
  ['skyPeltier', 'Peltier', ['peltier'], false], ['skyGlycolCoil', 'Glycol Coil', ['glycolcoil'], true], ['skyGlycolJacket', 'Glycol Jacket', ['glycoljacket'], true]];
let skyDefs = () => ({});
export const setSkyDefaults = f => { skyDefs = typeof f === 'function' ? f : () => f || {}; };
export const skyDefaultOf = (k, base) => { const r = SKY_DEFAULTS.find(([, , ks]) => ks.includes(k)), d = r && (skyDefs() || {})[r[0]]; return typeof d === 'boolean' ? d : base; };
export const skyTicksOf = q => q?.sky ? (q.sky.ticks || [q.sky.tick]) : [];
export const skyStartOf = (q, tick, a) => typeof q?.sky?.start === 'function' ? q.sky.start(tick, a) : q?.sky?.start;
export const skyTipOf = (q, tick) => typeof q?.sky?.tip === 'function' ? q.sky.tip(tick) : q?.sky?.tip;
// Skynet Control? of a vessel or fermentor as answered (or its start)
export const skyOn = (a, key, tick, start) => automateOff(a) ? false : a?.[key] ?? start ?? true;
export const heatSkyOn = (a, v, heat) => heat === 'aio' ? false : skyOn(a, v + 'Skynet', heat, v === 'vessel' && a?.potKind === 'one' ? false : skyDefaultOf(heat, HEAT_SKY_START[heat]));
// a Contactor or Safety Relay ahead of an electric heat (Rule 6.63; OakBarn Brewery, 2026-12-31: "in the set up for each element ... if there
// is a Contactor or Relay Safety in addition to the On/Off of the heater"; "And a Relay can do the same as the contactor"): a Tick Box under
// Skynet Control? on the heat page, never a question of its own. Unticked to start (most brewers have none). Ticked: its own row on the
// Devices list, its Interface and Port set there like the heater's; one Contactor may power the heaters of several vessels
export const SAFETY_HEATS = ['element', 'bottom', 'electricstove', 'hotplate', 'aiocontrol'];
export const SAFETY_TICK_TIP = 'Ticked: a Contactor or Safety Relay must be on before this heat has power. A Process turns it on first and off again when no heater it powers is on. Its Interface and Port are set on the Devices list, and one Contactor can power the heaters of several vessels. Most breweries have none: leave it unticked.';
export const safetyShows = (a, v, heat) => SAFETY_HEATS.includes(heat) && heatSkyOn(a, v, heat);
export const safetyOn = (a, v, heat) => safetyShows(a, v, heat) && a?.[v + 'Contactor'] === true;
// a fermentor's Temperature (OakBarn Brewery, 2026-12-06: "When Peltier is chosen for a fermentor, the temperature gauge cannot be read by
// Skynet so total Manual control ... so always a choice, then no interface"): cooled under Skynet Control it is the Electronic probe Skynet
// reads; else its pick, starting on External (2026-12-06, his 4.27 picture: "Should be External if no Skynet Control")
export const fermSkyOn = (a, n) => { const c = a?.[`f${n}Cool`], dp = a?.devicePorts?.[`f${n}_peltier`];
  return automateOff(a) ? false : c === 'peltier' ? (a?.[`f${n}Skynet`] ?? (dp ? !dp.external : skyDefaultOf('peltier', PELTIER_SKYNET_START))) === true : !!c && c in COOL_SKY_START && coolSkyOn(a, `f${n}`, c); };      // a Manual Ice Bath is never Skynet Control (2027-01-01: it locked the Temperature on a probe)
// No temperature probe (OakBarn Brewery, 2026-12-31: "Not cooled and there is no temp probe. Should be a choice"): no Device, no Port
export const FERM_NO_PROBE = ['none', 'No temperature probe'];
// the one vessel's suggested Label (OakBarn Brewery, 2027-01-01, his 4.2 picture: "have the name My Brew Pot instead of Your Vessel")
export const ONE_VESSEL_SUG = 'My Brew Pot';
export const fermTempOf = (a, n) => { if (fermTempLocked(a, n)) return 'electronic'; const v = a?.[`f${n}Temp`]; if (POT_TEMP_PICK.some(([k]) => k === v) || v === FERM_NO_PROBE[0]) return v;
  // a small fermentor (Bucket, Carboy, Fermzilla ...) starts on No temperature probe, External Controlled only when picked (OakBarn Brewery,
  // 2027-01-01, his 4.8 picture: "Not Done, was asked about before"); a big one still starts on External Controlled
  return fermSkyOn(a, n) ? (POT_TEMP_PICK.some(([k]) => k === a?.defTempKind) ? a.defTempKind : 'electronic') : fermIsSmall(a?.[`f${n}Type`]) ? FERM_NO_PROBE[0] : 'external'; };
// A Fermentation Chamber has its own Temperature Gauge besides the fermentor's (OakBarn Brewery, 2026-12-06, his Fermzilla picture: "A
// fermentation Chamber would have its own Temperature Gauge in addition to one in Fermentor. The Fermentor could or could not have its own
// Temperature Gauge that Skynet could read ... If under Skynet Control DDLB Methods of control: Hysteresis, Dead Band (2 Ports) and a
// Temperature Gauge with Option to use one in a fermentor or a separate gauge. The list would be populated with all fermentors that are
// Fermentation Chamber"). Under Skynet Control its Fermentor Control runs on that probe: Hysteresis cools only (one Port), Dead Band
// heats and cools (two Ports, never both on)
// the words say what each does (OakBarn Brewery, 2026-12-15: "Hysteresis (cool only, 1 Port)" and "Dead Band (heat and cool, 2 Ports)" Yes)
export const CHAMBER_METHODS = [['hysteresis', 'Hysteresis (cool only, 1 Port)'], ['deadband', 'Dead Band (heat and cool, 2 Ports)']];
// every way of cooling under Skynet Control has a Method of Control, above its Temperature (OakBarn Brewery, 2026-12-07, his "For Fermentor
// Temp Control" picture): Hysteresis cools only (one Port); Dead Band (2 Ports) cools and heats, never both on, on the same one probe
// (2026-12-07: "so just adjust for the single probe"). A Peltier starts on Dead Band (it heats and cools, 2026-11-30), the others on Hysteresis
export const FERM_METHODS = CHAMBER_METHODS;
export const fermMethodOf = (a, n) => FERM_METHODS.some(([k]) => k === a?.[`f${n}ChMethod`]) ? a[`f${n}ChMethod`] : a?.[`f${n}Cool`] === 'peltier' ? 'deadband' : 'hysteresis';
export const fermDeadBand = (a, n) => fermSkyOn(a, n) && fermMethodOf(a, n) === 'deadband';
export const chamberMethodOf = fermMethodOf;
export const CHAMBER_OWN = 'own';
export const chamberOn = (a, n) => a?.[`f${n}Cool`] === 'chamber' && fermSkyOn(a, n);
// the Chamber Temperature list is the same as a vessel's 4. Probe Type, plus None (OakBarn Brewery, 2026-12-07: "Change DDLB to the same
// as on the Heater on a vessel but also None, so all the available probes, analog gauge, external and none"): a probe type is the chamber's
// own probe (a Port; the chamber runs on it, its type in f<n>ChProbeType); None, Analog Gauge and External give no Port, and the chamber
// runs on the fermentor's own probe
export const CHAMBER_NO_PORT = [['none', 'None'], ['analog', 'Analog Gauge'], ['external', 'External Controlled']];
export const chamberProbeOf = (a, n) => { const v = a?.[`f${n}ChTemp`]; return CHAMBER_NO_PORT.some(([k]) => k === v) ? v : CHAMBER_OWN; };
// a fermentor's Temperature is set for it (a probe Skynet reads): a Peltier or Glycol under Skynet Control reads it, and so does a
// Chamber without its own probe; a Chamber with its own probe leaves the fermentor's Temperature a free choice
export const fermTempLocked = (a, n) => fermSkyOn(a, n) && (a?.[`f${n}Cool`] !== 'chamber' || chamberProbeOf(a, n) !== CHAMBER_OWN);

export const coolSkyOn = (a, f, cool) => skyOn(a, f + 'Skynet', cool, skyDefaultOf(cool, cool === 'peltier' ? PELTIER_SKYNET_START : COOL_SKY_START[cool]));
const HEAT_SKY_TIP = 'Ticked: Skynet turns it on and off from a Port (a relay or SSR, or a gas valve and igniter). Unticked: a Manual control on the Tab; you turn it on and off by hand and press Done.';
const COOL_SKY_TIP = 'Ticked: Skynet turns the cooling on and off from a Port, from the fermentor\'s probe. Unticked: a Manual control on the Tab; you turn it on and off by hand and press Done.';
// the blue pop-up each time the tick is changed, with ✔ Acknowledge: what Skynet runs, or what is now yours to run
export const skyPop = (what, on) => on
  ? { title: `${what}: Skynet Control`, lines: [`Skynet turns the ${what} on and off from a Port on your Interface.`, 'You pick its Interface and Port on the Interface step (⚙ Set).'] }
  : { title: `${what}: Manual Control`, lines: [`The ${what} is a Manual control on the Tab. You turn it on and off by hand.`, 'When a Process needs it, a pop-up asks you to set it, and waits for your Done. Skynet can not watch it for you.'] };
export const PELTIER_SKY_TIP = 'Ticked: Skynet heats and cools it from two Ports, Peltier Cool and Peltier Heat, with a Deadband on the fermentor\'s probe. Unticked: you turn it on by hand, and you must watch it yourself; Skynet cannot.';
export const FERMENTOR_COOLS = [['none', 'Not Cooled'], ['chamber', 'Fermentation Chamber'], ['peltier', 'Peltier'], ['icebath', 'Manual Ice Bath'],
  ['glycolcoil', 'Glycol Coil'], ['glycoljacket', 'Glycol Jacket']];
// what kind (2026-11-27: "Type Conicals, Brew Bucket, Carboy, common fermentors sold" by a homebrew shop, "similar to what they sell as
// graphics"; "carboys can be glass or plastic and a Corny Keg is an option as I have fermented in them"). No shop or maker names.
// [key, words, the ways it can be cooled ("Might ask Type first as that can limit how cooled"; "One option is always a Fermentation
// Chamber")]
// no plain Plastic Bucket (OakBarn Brewery, 2026-11-28, crossed out on his picture): the white buckets with an airlock are its kinds
export const FERMENTOR_TYPES = [['conical', 'Conical', ['none', 'chamber', 'peltier', 'glycolcoil', 'glycoljacket']],
  ['unitank', 'Unitank', ['none', 'chamber', 'peltier', 'glycolcoil', 'glycoljacket']],
  ['brewbucket', 'Stainless Bucket', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['glasscarboy', 'Glass Carboy', ['none', 'chamber', 'peltier', 'icebath']],
  ['plasticcarboy', 'Plastic Carboy', ['none', 'chamber', 'peltier', 'icebath']], ['corny', 'Corny Keg', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  // no Other (OakBarn Brewery, 2026-11-28: "no Others Choose best for Fermentors"): tick the one most like it
  // a second row (2026-11-27: "On the Type add a second row (I know this violates the rule but here it makes sense). For a Conical
  // Stainless Bucket and the" plastic pressure fermentor "looking thing"): the one exception to 8 Tick Boxes on a line (Rule 2.6)
  ['ssconical', 'Stainless Conical Bucket', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['pressureconical', 'Plastic Pressure Conical', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['pressurefermentor', 'Plastic Pressure Fermentor', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],      // the rounder one, no cone
  // the 30 L flat-bottom FermZilla kind (OakBarn Brewery, 2026-12-28: "Plastic Fermentor"): round, flat bottom, an airlock, no pressure
  ['plasticfermentor', 'Plastic Fermentor', ['none', 'chamber', 'peltier', 'icebath']],
  ['crock', 'Ceramic Crock', ['none', 'chamber', 'peltier', 'icebath']],
  ['plasticjug', 'Plastic Jug with Tap', ['none', 'chamber', 'peltier', 'icebath']],
  // (OakBarn Brewery, 2026-11-28: "Missing many of the new depictions of plastic fermentors I sent early as a picture"): the tall plain
  // drum, the tall bucket with a tap and an airlock, and the bucket with a tap
  // the one plastic drum or bucket (OakBarn Brewery, 2026-12-31, his kinds picture: the Tall Plastic Bucket with Tap and Airlock and the
  // Plastic Bucket with Tap crossed out; "we have just plastic drum and user added by tick mark"): its Airlock and Drain are ticks
  ['plasticdrum', 'Plastic Drum', ['none', 'chamber', 'peltier', 'icebath']],
  // an open tub (OakBarn Brewery, 2026-12-31: "maybe open air Tub as a choice. with shape and size and optional drain and temp probe.
  // could be cylinder, rectangular or oval"): no lid, so no Airlock
  ['opentub', 'Open Air Tub', ['none', 'chamber', 'peltier', 'icebath']]];      // Peltier on every kind (2026-11-28)
// the two buckets taken off the list (2026-12-31): an answer or a built fermentor on one is a Plastic Drum with its Airlock and its tap
export const FERM_OLD_KINDS = { tallbucket: 'plasticdrum', buckettap: 'plasticdrum' };
export const FERM_OLD_SMALL = { airlock: true, drain: true, valve: 'spigot', pos: 'low' };
export const fermKindOf = t => FERM_OLD_KINDS[t] || t;
// the Open Air Tub's shape (2026-12-31)
export const FERM_TUB_SHAPES = [['cylinder', 'Cylinder'], ['rectangular', 'Rectangular'], ['oval', 'Oval']];
export const FERM_TUB_TIP = 'The shape of the tub, seen from above.';      // round jug, big screw cap with a carry handle      // 2026-11-27: "Ceramic Crock Fermentation Vessel"
// a fermentor's Drain, started by its kind (OakBarn Brewery, 2026-12-28: "Defaulted to Bottom Drain: Conical, Unitank, Stainless Conical
// Bucket, Plastic Pressure Conical. Defaulted Drain Front Low: Plastic Jug with Tap, Tall Plastic Bucket with Tap and Airlock, Stainless
// Bucket, Plastic Bucket with Tap. Default No Drain: Glass Carboy, Plastic Carboy, Corny Keg, Ceramic Crock, Plastic Drum"); the Plastic
// Fermentor is airlock only, no drain (OakBarn Brewery, 2026-12-28); the Plastic Pressure Fermentor
// (the rounder one, no cone) no drain (OakBarn Brewery, 2026-12-28: "ok no drain"). Picked on How is it cooled?, still changed there;
// a pick is kept only for the kind it was picked on (f<n>DrainOf), so a new kind starts on its own Drain
export const FERM_DRAINS = [['bottom', 'Bottom Drain'], ['frontlow', 'Front Low'], ['none', 'No Drain']];
export const FERM_DRAIN_START = { conical: 'bottom', unitank: 'bottom', ssconical: 'bottom', pressureconical: 'bottom',
  plasticjug: 'frontlow', brewbucket: 'frontlow',
  glasscarboy: 'none', plasticcarboy: 'none', corny: 'none', crock: 'none', plasticdrum: 'none', pressurefermentor: 'none', plasticfermentor: 'none', opentub: 'none' };
// ---- a small fermentor's Airlock and Drain (OakBarn Brewery, 2026-12-31, his 4.22 picture: "so for small fermentors AirLock default to
// ticked, Drain (Ball Valve, Ball Valve with Elbow, Elbow with Ball Valve, Spigot, Integral Valve with elbow) and Position Can be Low or
// Bottom"; "Drain can remain Unclicked"; "there may be some Carboys with spigots"; "for Carboys Unticked"; "Plastic Fermenter, Plastic Drum
// and Ceramic Crock all get drain unclicked"; his kinds picture: "Most get an Airlock default Ticked except Corny Keg, plastic drum and
// ceramic crock"). Every kind without a fittings page; the kind sets what starts ticked. Ticks beside the Drain's valve and place, which
// show only when the Drain is ticked
export const FERM_VALVES = [['ball', 'Ball Valve'], ['ballelbow', 'Ball Valve with Elbow'], ['elbowball', 'Elbow with Ball Valve'], ['spigot', 'Spigot'], ['integral', 'Integral Valve with elbow']];
export const FERM_DRAIN_POS = [['low', 'Low'], ['bottom', 'Bottom']];
export const FERM_NO_AIRLOCK = ['opentub'];      // no lid
export const FERM_SMALL_START = { brewbucket: { airlock: true, drain: true, valve: 'ball' }, plasticjug: { airlock: true, drain: true, valve: 'spigot' },
  glasscarboy: { airlock: true }, plasticcarboy: { airlock: true }, corny: {}, crock: {}, plasticdrum: {}, pressurefermentor: { airlock: true },
  plasticfermentor: { airlock: true }, opentub: {} };
export const fermIsSmall = t => !!t && !FERM_FITS_KINDS.includes(t) && FERMENTOR_TYPES.some(([k]) => k === t);
export const FERM_AIRLOCK_TIP = 'Ticked: it has an airlock in its lid or stopper. It is drawn on its picture.';
export const FERM_DRAIN_TICK_TIP = 'Ticked: it has a drain or tap. Pick its valve and where it is.';
export const FERM_VALVE_TIP = 'The valve or tap on its drain.';
export const FERM_POS_TIP = 'Low: on the side near the bottom. Bottom: in the bottom.';
// its answer { of, airlock, drain, valve, pos }, kept only for the kind it was answered on; a new kind starts on its own
export function fermSmallClean(v, t) {
  const st = FERM_SMALL_START[t] || {}, own = v && typeof v === 'object' && v.of === t ? v : null, x = own || st;
  return { of: t, airlock: !FERM_NO_AIRLOCK.includes(t) && !!x.airlock, drain: !!x.drain,
    valve: FERM_VALVES.some(([k]) => k === x.valve) ? x.valve : FERM_VALVES.some(([k]) => k === st.valve) ? st.valve : 'ball',
    pos: FERM_DRAIN_POS.some(([k]) => k === x.pos) ? x.pos : 'low' };
}
export const fermSmallOf = (a, n) => { const t = a?.[`f${n}Type`]; return fermIsSmall(t) ? fermSmallClean(a?.[`f${n}Small`], t) : null; };
// a Conical's or Unitank's Drain follows its Drain tick on its fittings page (2026-12-31): unticked is No Drain, ticked is never No Drain
export const fermDrainOf = (a, n) => { const t = a?.[`f${n}Type`], d = a?.[`f${n}Drain`];
  const own = FERM_DRAINS.some(([k]) => k === d) && a?.[`f${n}DrainOf`] === t ? d : FERM_DRAIN_START[t] || 'none', f = FERM_FITS_KINDS.includes(t) ? fermFitsOf(a, n) : null;
  if (fermIsSmall(t)) { const sm = fermSmallOf(a, n); return !sm.drain ? 'none' : sm.pos === 'bottom' ? 'bottom' : 'frontlow'; }      // a small one: its Drain tick (2026-12-31)
  return !f ? own : !f.on.drain ? 'none' : own === 'none' ? FERM_DRAIN_START[t] : own; };
// ---- a Conical's and a Unitank's fittings (OakBarn Brewery, 2026-12-31: "on this page we need a lot more fittings for a Conical and
// Unitank: Drain, Sample Valve, Racking Outlet, Thermometer, Carbonation Stone, Cleanout Door, Airlock/Spunding, Blowoff, Pressure release
// and also ask if pressure rated with a Tick box then add the pressure relief"; "I have one that has everything except a clean out door";
// "my top has a Large 6 in opening and two smaller 1.5"; on his two 1.5 in openings: "Airlock/Spunding and Blowoff"; the Pressure Relief:
// "they sit on the lid"). Their own page right after What kind of fermentor? (that page has no room left, Rule 2.6). Saved as
// f<n>Fits { of, on, pressure, big, small, at }, kept only for the kind it was answered for (of), so a new kind starts on its own.
// A Spunding Valve is not a Pressure Relief: they are separate ticks, and one never counts as the other
// every cone shaped kind gets the same full list (OakBarn Brewery, 2026-12-31: "the Plastic Conical are like conicals or unitanks"; "just
// the same, I don't know everything out there or what may come"): its kind only decides what starts ticked. A new kind is one line here,
// one in FERM_FITS_START and one in FERM_SHAPE
export const FERM_FITS_KINDS = ['conical', 'unitank', 'pressureconical', 'ssconical'];
export const FERM_FITS = [['drain', 'Drain'], ['sample', 'Sample Valve'], ['racking', 'Racking Outlet'], ['thermo', 'Thermometer'], ['stone', 'Carbonation Stone'],
  ['cleanout', 'Cleanout Door'], ['airlock', 'Airlock or Spunding Valve'], ['blowoff', 'Blowoff'], ['prv', 'Pressure Relief'],
  // one not on the list: the brewer types its Label and picks where it is (2026-12-31)
  ['other', 'Other fitting']];
export const FERM_FIT_TIPS = { drain: 'A valve at the bottom of the cone: the yeast and trub come out here.',
  sample: 'A small valve on the side to pour a sample.', racking: 'An arm or port above the yeast that the beer is moved out through.',
  thermo: 'A thermometer or thermowell in its side.', stone: 'A stone that puts gas into the beer to carbonate it.',
  cleanout: 'A door big enough to reach in and clean it.', airlock: 'Lets gas out on the top: an airlock, or a Spunding Valve that holds a set pressure.',
  blowoff: 'A tube from the top into a bucket, for a fast, foamy fermentation.', prv: 'Lets gas out if the pressure gets too high. A Spunding Valve is not a Pressure Relief.',
  other: 'A fitting that is not on this list: type its Label and pick where it is.' };
export const FERM_OTHER_PLACES = [['left', 'Lid Left'], ['back', 'Lid Back'], ['right', 'Lid Right'], ['front', 'Lid Front'], ['side', 'Side'], ['cone', 'Cone']];
export const FERM_OTHER_TIP = 'The Label of the fitting that is not on the list, as you call it.';
// the fittings that sit on the top: on its dome shaped Lid, Left, Back, Right or Front as you face it, or in the cap of the Large Top Opening
// in its center (OakBarn Brewery, 2026-12-31: "it is on the lid left side if looking from the front, so Left Back Right Front, but On the
// Lid which is dome shaped")
export const FERM_FIT_TOP = ['airlock', 'blowoff', 'prv'];
export const FERM_BIG_SIZES = [['none', 'None'], ['4', '4 in'], ['6', '6 in'], ['8', '8 in'], ['12', '12 in']];
export const FERM_LID_PLACES = [['left', 'Lid Left'], ['back', 'Lid Back'], ['right', 'Lid Right'], ['front', 'Lid Front']];
export const FERM_PRESSURE_TIP = 'Ticked: it is made to hold pressure. A fermentor that holds pressure needs a Pressure Relief, so ticking this ticks it.';
export const FERM_BIG_TIP = 'The big opening in the center of its lid, to fill and clean it, and its size.';
export const FERM_AT_TIP = 'Where this fitting sits on the lid, as you face the fermentor.';
// how each kind starts: a Unitank with everything but a Cleanout Door, pressure rated (as his own); a Conical not pressure rated, with no
// Carbonation Stone, Cleanout Door or Pressure Relief. Both a 6 in Large Top Opening and two 1.5 in openings (his)
const FERM_FITS_START = { unitank: { on: ['drain', 'sample', 'racking', 'thermo', 'stone', 'airlock', 'blowoff', 'prv'], pressure: true },
  conical: { on: ['drain', 'sample', 'racking', 'thermo', 'airlock', 'blowoff'], pressure: false },
  // the Plastic Pressure Conical: pressure rated, with a Pressure Relief, a bottom valve, a floating dip tube on its liquid post (its Racking
  // Outlet), a stick-on thermometer and an airlock; its lid is all one opening, so no Large Top Opening (the makers' manuals, 2026-12-27)
  pressureconical: { on: ['drain', 'racking', 'thermo', 'airlock', 'prv'], pressure: true, big: 'none' },
  // the Stainless Conical Bucket: a Drain, a Racking Outlet, a thermowell and an airlock, not pressure rated
  ssconical: { on: ['drain', 'racking', 'thermo', 'airlock'], pressure: false, big: 'none' } };
// where a top fitting starts: the Pressure Relief on the Lid's Left (his), the others where they do not meet it
const FERM_AT_START = { prv: 'left', airlock: 'right', blowoff: 'back' };
export const fermAtChoices = f => [...FERM_LID_PLACES, ...(f?.big && f.big !== 'none' ? [['big', `Cap of the ${f.big} in Opening`]] : [])];
// one clean fittings answer for kind t (null: a kind with no fittings page)
export function fermFitsClean(v, t) {
  if (!FERM_FITS_KINDS.includes(t)) return null;
  const st = FERM_FITS_START[t], same = v && typeof v === 'object' && v.of === t;
  const on = {}; for (const [k] of FERM_FITS) if (same ? !!v.on?.[k] : st.on.includes(k)) on[k] = true;
  const big = same && FERM_BIG_SIZES.some(([k]) => k === String(v.big)) ? String(v.big) : same ? 'none' : st.big || '6';
  const f = { of: t, on, pressure: same ? !!v.pressure : st.pressure, big, at: {} }, ok = new Set(fermAtChoices(f).map(([k]) => k));
  for (const k of FERM_FIT_TOP) if (on[k]) { const x = same ? v.at?.[k] : null; f.at[k] = ok.has(x) ? x : FERM_AT_START[k]; }
  if (on.other) { f.otherLabel = String(same ? v.otherLabel ?? '' : '').slice(0, 40); f.otherAt = FERM_OTHER_PLACES.some(([k]) => k === v?.otherAt) ? v.otherAt : 'side'; }
  return f;
}
export const fermFitsOf = (a, n) => fermFitsClean(a?.[`f${n}Fits`], a?.[`f${n}Type`]);
// what is not right, in plain words (shown on the page, never a block)
export function fermFitsProblems(f) {
  if (!f) return [];
  const out = []; if (f.on.other && !f.otherLabel.trim()) out.push('Type a Label for the Other fitting.');
  if (f.pressure && !f.on.prv) out.push('It is pressure rated but has no Pressure Relief ticked. A Spunding Valve is not a Pressure Relief.');
  const by = {}; for (const [k, at] of Object.entries(f.at)) (by[at] ||= []).push(k);
  for (const [at, ks] of Object.entries(by)) if (ks.length > 1) out.push(`${ks.map(k => FERM_FITS.find(([x]) => x === k)[1]).join(' and ')} are both on the ${fermAtChoices(f).find(([x]) => x === at)[1]}. Move one.`);
  return out;
}
// the fittings drawn on its picture (60 x 90, as FERMENTOR_PICS): [svg, ips], each IP [key, words, x, y] from 0 to 1 across and down
// each kind's picture: its sides (x0, x1), its lid line and how high its dome rises above it, where its cone starts, the bottom of the cone
// (tip, half as wide as tipW), and where its Drain's valve and end are. Its pictures are kept as they are (2026-12-31)
const FERM_SHAPE = { conical: { x0: 12, x1: 48, lid: 8, rise: 3, cone: 50, tip: 72, tipW: 0, drain: 76, end: 80 },
  unitank: { x0: 12, x1: 48, lid: 10, rise: 3.5, cone: 54, tip: 72, tipW: 0, drain: 76, end: 80 },
  ssconical: { x0: 14, x1: 46, lid: 12, rise: 4.5, cone: 50, tip: 66, tipW: 0, drain: 69, end: 72 },
  pressureconical: { x0: 14, x1: 46, lid: 18, rise: 9, cone: 48, tip: 60, tipW: 6, drain: 62.5, end: 72 } };
export function fermFitsDraw(t, f) {
  const sh = FERM_SHAPE[t]; if (!sh || !f) return ['', []];
  const coneX = (y, right) => { const u = (y - sh.cone) / (sh.tip - sh.cone), w = 30 - sh.tipW - sh.x0; return right ? sh.x1 - u * w : sh.x0 + u * w; };
  const half = (sh.x1 - sh.x0) / 2, domeY = x => sh.lid - sh.rise * (1 - ((x - 30) / half) ** 2);      // on the picture's own dome shaped lid
  const big = f.big !== 'none' ? { 4: 6, 6: 8, 8: 10, 12: 14 }[f.big] : 0, ips = [];
  const PX = { left: 30 - half * 0.72, right: 30 + half * 0.72, front: 25, back: 35, big: 30 };
  let svg = '';
  if (big) svg += `<path d="M${30 - big / 2} ${domeY(30) + 0.5}v-2.5h${big}v2.5" fill="#c3c3c3"/>`;
  const at = k => { const x = PX[f.at[k]] ?? 30; return [x, f.at[k] === 'big' ? domeY(30) - 2 : domeY(x)]; };
  if (f.on.airlock) { const [x, y] = at('airlock'); svg += `<path d="M${x} ${y}v-3.5m-2 0h4" stroke-width="1.5"/>`; }
  if (f.on.prv) { const [x, y] = at('prv'); svg += `<path d="M${x} ${y}v-1.5" stroke-width="1.5"/><circle cx="${x}" cy="${y - 3}" r="1.5" stroke-width="1.2"/>`; }
  if (f.on.blowoff) { const [x, y] = at('blowoff'); svg += `<path d="M${x} ${y}v-3.5" stroke-width="2"/>`; ips.push(['fermBlowoff', 'Blowoff', x / 60, Math.max(0, y - 3.5) / 90, `${t} ${f.at.blowoff}`]); }
  const ty = Math.round(sh.lid + (sh.cone - sh.lid) * 0.45), sy = sh.cone - 6;
  if (f.on.thermo) svg += `<path d="M${sh.x1} ${ty}h4" stroke-width="1.5"/><circle cx="${sh.x1 + 6.5}" cy="${ty}" r="2.5" stroke-width="1.2"/>`;
  if (f.on.sample) svg += `<path d="M${sh.x1} ${sy}h4v2.5" stroke-width="1.5"/>`;
  if (f.on.cleanout) svg += `<path d="M24 ${sh.cone - 16}h12v11H24z" stroke-width="1.2" stroke-dasharray="2 1.5"/>`;
  const ry = Math.round(sh.cone + (sh.tip - sh.cone) * 0.4), gy = Math.round(sh.cone + (sh.tip - sh.cone) * 0.6);
  if (f.on.racking) { const x = coneX(ry, false); svg += `<path d="M${x} ${ry}H6" stroke-width="2"/><circle cx="${(x + 6) / 2}" cy="${ry}" r="1.6" fill="#7f7f7f" stroke="none"/>`; ips.push(['fermRacking', 'Racking Outlet', 6 / 60, ry / 90, `${t} racking`]); }
  if (f.on.stone) { const x = coneX(gy, true); svg += `<path d="M${x} ${gy}h5" stroke-width="1.5"/><path d="M${x + 5} ${gy - 1.5}h3v3h-3z" stroke-width="1.2"/>`; }
  if (f.on.other) { const o = f.otherAt, x = o === 'side' ? sh.x0 - 3 : o === 'cone' ? coneX(gy, true) + 1 : PX[o], y = o === 'side' ? ty : o === 'cone' ? gy : domeY(x) - 3;
    svg += `<path d="M${x - 1.5} ${y - 1.5}h3v3h-3z" stroke-width="1.2"/>`; }
  if (f.on.drain) { svg += `<circle cx="30" cy="${sh.drain}" r="1.8" fill="#7f7f7f" stroke="none"/>`; ips.push(['fermDrain', 'Drain', 0.5, sh.end / 90, `${t} bottom`]); }
  return [svg, ips];
}
// every place a fermentor's IP can be, by port: [position, x, y] for the vessel's port list (a Conical or Unitank only)
export const FERM_IP_POS = (() => { const out = { fermDrain: [], fermRacking: [], fermBlowoff: [] }, seen = new Set();
  for (const t of FERM_FITS_KINDS) for (const at of ['left', 'back', 'right', 'front', 'big']) {
    const f = { ...fermFitsClean(null, t), big: '6', on: Object.fromEntries(FERM_FITS.map(([k]) => [k, true])) }; f.at = { airlock: 'x', prv: 'x', blowoff: at };
    for (const [k, , x, y, pos] of fermFitsDraw(t, f)[1]) if (!seen.has(pos)) { seen.add(pos); out[k].push([pos, x, y]); } }
  return out; })();

export const FERM_DRAIN_TIP = 'Where its beer comes out: a Bottom Drain (the cone or the bottom), a tap Front Low, or No Drain (siphoned or poured). It starts on what most of this kind have.';
export const FERMENTOR_TYPE_ROW = 7;      // the first row has 7, the second row the rest
// Peltier on every kind (OakBarn Brewery, 2026-11-28: "Missing Peltier on Fermentor Cooling Types")
export const coolsFor = type => { const t = FERMENTOR_TYPES.find(([k]) => k === type); return t ? FERMENTOR_COOLS.filter(([k]) => t[2].includes(k)) : FERMENTOR_COOLS; };
// the pictures over the Tick Boxes: simple drawings by Skynet (no shop pictures), colors from the page
const P = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 90" width="60" height="90" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">${body}</svg>`;
// colored pictures (his, 2026-11-28): their own colors, not the page's
const C = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 90" width="60" height="90" fill="none" stroke-linejoin="round">${body}</svg>`;
export const FERMENTOR_PICS = {
  conical: P('<path d="M12 8h36v42l-18 22-18-22z" fill="#c3c3c3"/><path d="M30 72v8M24 80h12M14 52l-6 30M46 52l6 30"/><path d="M12 8q18-6 36 0"/>'),
  unitank: P('<path d="M12 10h36v44l-18 18-18-18z" fill="#c3c3c3"/><path d="M12 10q18-7 36 0"/><path d="M12 18h36M12 28h36M12 38h36" stroke-dasharray="3 3"/><path d="M30 72v8M14 56l-6 26M46 56l6 26"/>'),
  brewbucket: P('<path d="M14 14h32l-3 60H17z" fill="#c3c3c3"/><path d="M12 14h36"/><path d="M14 14q16-10 32 0"/>'),
  // his picture (OakBarn Brewery, 2026-11-28): the crock filled light, grey outline
  crock: C('<path d="M10 34h-4v12h4M50 34h4v12h-4" stroke="#7f7f7f" stroke-width="2.5"/><path d="M14 22q-4 6-4 26t4 28q16 6 32 0 4-8 4-28t-4-26z" fill="#efefef" stroke="#7f7f7f" stroke-width="2.5"/><path d="M12 16h36v6H12z" fill="#efefef" stroke="#7f7f7f" stroke-width="2.5"/><path d="M24 10h12v6H24z" fill="#efefef" stroke="#7f7f7f" stroke-width="2.5"/><path d="M27 6h6v4h-6z" stroke="#7f7f7f" stroke-width="2.5"/>'),
  // the carboys: his colored drawing, the same for both (OakBarn Brewery, 2026-11-28: "In the real world 5 feet away and they look the same")
  glasscarboy: C('<path d="M25 6h10v9q14 5 14 20v38q0 9-9 9H20q-9 0-9-9V35q0-15 14-20z" fill="#262626" stroke="#7f7f7f" stroke-width="2.5"/><path d="M12.3 40h35.4v33q0 7.7-7.7 7.7H20q-7.7 0-7.7-7.7z" fill="#b97a57"/>'),
  plasticcarboy: C('<path d="M25 6h10v9q14 5 14 20v38q0 9-9 9H20q-9 0-9-9V35q0-15 14-20z" fill="#262626" stroke="#7f7f7f" stroke-width="2.5"/><path d="M12.3 40h35.4v33q0 7.7-7.7 7.7H20q-7.7 0-7.7-7.7z" fill="#b97a57"/>'),
  corny: P('<path d="M20 16h20v60H20z" fill="#c3c3c3"/><path d="M18 14h24v5H18zM18 73h24v5H18z"/><path d="M25 8h10v6H25z"/><path d="M22 14v-4M38 14v-4"/>'),
  ssconical: P('<path d="M14 12h32v38l-16 16-16-16z" fill="#c3c3c3"/><path d="M12 12h36"/><path d="M14 12q16-9 32 0"/><path d="M30 66v6M16 48l-4 32M44 48l4 32M12 70h36"/>'),
  // his colored drawing (OakBarn Brewery, 2026-11-28): the beer in it, light headspace, a ring under the cone, on a stand
  pressureconical: C('<path d="M15 48l-4 38M45 48l4 38M12 78h36" stroke="#7f7f7f" stroke-width="2.5"/><circle cx="30" cy="67" r="5" stroke="#7f7f7f" stroke-width="2.5"/><path d="M14 18q0-9 16-9t16 9v30l-10 12h-12l-10-12z" fill="#b97a57" stroke="#7f7f7f" stroke-width="2.5"/><path d="M15.3 18q0-7.7 14.7-7.7t14.7 7.7v4H15.3z" fill="#dff3f9"/><path d="M14 48h32" stroke="#7f7f7f" stroke-width="2"/><path d="M26 4h8v5h-8z" stroke="#7f7f7f" stroke-width="2"/>'),
  // his pictures (OakBarn Brewery, 2026-11-28): colored, the beer in it, on a stand with a ring
  pressurefermentor: C('<defs><clipPath id="pfTop"><rect x="0" y="0" width="60" height="15"/></clipPath></defs><path d="M17 58l-4 28M43 58l4 28M15 80h30" stroke="#7f7f7f" stroke-width="2.5"/><path d="M19 56h22l3 22H16z" fill="#222"/><circle cx="30" cy="70" r="5" stroke="#7f7f7f" stroke-width="2"/><ellipse cx="30" cy="34" rx="19" ry="26" fill="#b97a57" stroke="#7f7f7f" stroke-width="2.5"/><ellipse cx="30" cy="34" rx="17.8" ry="24.8" fill="#dff3f9" clip-path="url(#pfTop)"/><path d="M26 4h8v4h-8z" stroke="#7f7f7f" stroke-width="2"/>'),
  // the round plastic fermentor with a flat bottom (2026-12-28), drawn like the others: the beer and light headspace; rounder (OakBarn
  // Brewery, 2026-12-31: "The Plastic fermentor more rounded but a flat bottom close to my pix"); its Airlock is drawn when ticked
  plasticfermentor: C('<defs><clipPath id="plfTop"><rect x="0" y="0" width="60" height="44"/></clipPath></defs><path d="M25 14h10v8H25z" fill="#fafafa" stroke="#7f7f7f" stroke-width="2"/><path d="M15 82q-7-12-6-30q2-30 21-30t21 30q1 18-6 30z" fill="#b97a57" stroke="#7f7f7f" stroke-width="2.5"/><path d="M16.3 80.7q-6.4-11.3-5.5-28.7q2-28.7 19.2-28.7t19.2 28.7q.9 17.4-5.5 28.7z" fill="#dff3f9" clip-path="url(#plfTop)"/><path d="M10 82h40" stroke="#7f7f7f" stroke-width="2.5"/>'),
  // the jug: a red cap, dark headspace, the beer and a white tap at the bottom
  plasticjug: C('<path d="M20 8q0-5 10-5t10 5v3H20z" fill="#e8202a"/><path d="M19 11h22v8H19z" fill="#222" stroke="#7f7f7f" stroke-width="2"/><path d="M22 14h16" stroke="#7f7f7f" stroke-width="2"/><path d="M19 19q-7 3-7 12v44q0 6 6 6h24q6 0 6-6V31q0-9-7-12z" fill="#b97a57" stroke="#7f7f7f" stroke-width="2.5"/><path d="M13 31q0-9 7-11h20q7 2 7 11v3H13z" fill="#222"/>'),
  // a tall drum with a grey lid, the beer in it and white headspace
  plasticdrum: C('<path d="M15 14v64q0 6 6 6h18q6 0 6-6V14z" fill="#b97a57" stroke="#7f7f7f" stroke-width="3"/><path d="M16.5 15h27v13h-27z" fill="#fafafa"/><path d="M11 7h38v9H11z" fill="#5b5b5b" stroke="#7f7f7f" stroke-width="2"/><path d="M14 10h32" stroke="#444" stroke-width="2"/>'),
  // an open tub (2026-12-31): no lid, the beer in it
  opentub: C('<path d="M8 28v46a22 7 0 0 0 44 0V28" fill="#b97a57" stroke="#7f7f7f" stroke-width="2.5"/><ellipse cx="30" cy="28" rx="22" ry="7" fill="#d39b78" stroke="#7f7f7f" stroke-width="2.5"/><path d="M8 34h-3M52 34h3" stroke="#7f7f7f" stroke-width="2.5"/>') };
// where the top of each small kind's picture is (y in its 60 x 90 box), for its Airlock (2026-12-31)
const FERM_PIC_TOP = { conical: 5, unitank: 6, ssconical: 7, pressureconical: 9, brewbucket: 5, glasscarboy: 6, plasticcarboy: 6, corny: 8, crock: 16, pressurefermentor: 4, plasticfermentor: 14, plasticjug: 3, plasticdrum: 7, opentub: 21 };
// where a small kind's Drain goes (2026-12-31): [x of its right side, y of a Low drain, y of its bottom]
const FERM_PIC_DRAIN = { brewbucket: [43.4, 64, 74], glasscarboy: [49, 72, 82], plasticcarboy: [49, 72, 82], corny: [40, 68, 78], crock: [50, 66, 79],
  pressurefermentor: [46, 48, 60], plasticfermentor: [50, 72, 82], plasticjug: [48, 72, 81], plasticdrum: [45, 74, 84], opentub: [52, 70, 81] };
// its Drain drawn when ticked (OakBarn Brewery, 2026-12-31, his kinds picture): Low, a short pipe out of its right side; Bottom, down from
// the middle of its bottom; a Spigot drawn as a tap, the others as a valve with its handle
export function fermDrainSvg(t, sm) {
  const d = FERM_PIC_DRAIN[fermKindOf(t)]; if (!d || !sm?.drain) return '';
  const st = 'stroke="#7f7f7f" stroke-width="1.8" fill="none"', [rx, ly, by] = d;
  const [x, y, dx, dy] = sm.pos === 'bottom' ? [30, by, 0, 1] : [rx, ly, 1, 0], ex = x + dx * 4, ey = y + dy * 4;
  const valve = sm.valve === 'spigot' ? `<path d="M${ex} ${ey}h${dx ? 3 : 2.5}v3" ${st}/>` : `<circle cx="${ex + dx * 2}" cy="${ey + dy * 2}" r="2" fill="#c3c3c3" stroke="#7f7f7f" stroke-width="1.2"/><path d="M${ex + dx * 2} ${ey + dy * 2}${dx ? 'v-4' : 'h4'}" ${st}/>`;
  return `<path d="M${x} ${y}L${ex} ${ey}" ${st}/>${valve}`;
}
// a small kind's picture with its Drain when ticked, and its Airlock drawn on top when ticked: the kind is drawn a little smaller under it
export function fermSmallPic(t, sm) {
  const t2 = fermKindOf(t), base = FERMENTOR_PICS[t2]; if (!base) return base;
  const pic = base.replace(/<\/svg>$/, fermDrainSvg(t2, sm) + '</svg>'); if (!sm?.airlock || FERM_PIC_TOP[t2] == null) return pic;
  const sc = 0.84, top = 14 + FERM_PIC_TOP[t2] * sc;
  const al = `<rect x="26" y="1.5" width="8" height="9" fill="#99d9ea" stroke="#7f7f7f" stroke-width="1.3"/><path d="M28.4 8.5V5q1.6-1.6 3.2 0v3.5" stroke="#7f7f7f" stroke-width="1"/><path d="M30 10.5V${top.toFixed(1)}" stroke="#7f7f7f" stroke-width="1.6"/>`;
  return pic.replace(/(<svg[^>]*>)([\s\S]*)(<\/svg>)$/, (m, a, body, z) => `${a}<g transform="translate(${(30 * (1 - sc)).toFixed(1)} 14) scale(${sc})">${body}</g>${al}${z}`);
}
// the kinds page's pictures: each kind as it starts (its Airlock drawn when it starts ticked)
// a cone shaped kind with its Airlock where it starts, when it starts with one (his kinds picture, 2026-12-31)
const coneStartPic = k => fermFitsClean(null, k)?.on?.airlock ? fermSmallPic(k, { airlock: true }) : FERMENTOR_PICS[k];
export const FERMENTOR_START_PICS = Object.fromEntries(Object.keys(FERMENTOR_PICS).map(k => [k, fermIsSmall(k) ? fermSmallPic(k, fermSmallClean(null, k)) : FERM_FITS_KINDS.includes(k) ? coneStartPic(k) : FERMENTOR_PICS[k]]));
const upTo = n => Array.from({ length: FERMENTORS_MAX - n + 1 }, (_, i) => String(n + i));      // fermentor n shows when there are n or more
// for each fermentor: what kind first ("Might ask Type first as that can limit how cooled"), then how it is cooled (only the ways that
// fit that kind)
export const FERMENTOR_ROWS = Array.from({ length: FERMENTORS_MAX }, (_, i) => { const n = i + 1, when = { fermentorCount: upTo(n) },
    head = a => `Cold Side: Fermentor ${n} of ${fermentorCountOf(a?.fermentorCount) ?? n}`, typeId = `f${n}Type`, coolId = `f${n}Cool`;
  // its Label at the top, mandatory like a hot side vessel's (OakBarn Brewery, 2026-12-06: "Fermentors get mandatory labels")
  return [{ id: typeId, lbl: `f${n}Label`, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head, pics: FERMENTOR_START_PICS,
      ask: `What kind of fermentor is Fermentor ${n}?`, why: 'Tick the one that is most like it.', choices: FERMENTOR_TYPES.map(([k, w]) => [k, w]),
      tickRow: FERMENTOR_TYPE_ROW,
      start: ctx => FERMENTOR_TYPES.some(([k]) => k === fermKindOf(ctx.defaults?.[typeId])) ? fermKindOf(ctx.defaults[typeId]) : '' },      // an old bucket is a Plastic Drum (2026-12-31)
    // a Conical's or Unitank's fittings, on their own page right after its kind (2026-12-31)
    { id: `f${n}Fits`, step: 'Brewery', kind: 'fermfits', fits: n, save: 'defaults', when, head, show: a => FERM_FITS_KINDS.includes(a?.[typeId]),
      ask: `What fittings does Fermentor ${n} have?`, why: 'Tick each one it has. They are drawn on its picture, and the Drain, Racking Outlet and Blowoff become places to join a hose or pipe.',
      start: ctx => ctx.defaults?.[`f${n}Fits`] ?? null },
    { id: coolId, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head,
      // its size on the same page (OakBarn Brewery, 2026-11-30: "add Gallons Size field on same screen"): kept in liters (Rule 2.59)
      vol: `f${n}Size`, temp: `f${n}Temp`, drain: n,      // its Drain beside its Size (2026-12-28)      // its Temperature (2026-12-06): Electronic, Analog Gauge or External
      chamber: { method: `f${n}ChMethod`, temp: `f${n}ChTemp` },      // a Fermentation Chamber under Skynet Control: its Method of Control and its Temperature (2026-12-06)
      ask: `How is Fermentor ${n} cooled?`, why: 'Tick the one that cools this fermentor, or Not Cooled. Only the ways that fit its kind are here. Type its size too.',
      choices: (ctx, a) => a ? coolsFor(a[typeId]) : FERMENTOR_COOLS,
      // Skynet Control? under Peltier only (OakBarn Brewery, 2026-12-03, his 4.25 picture: "If Peltier is selected, the Skynet Control Check
      // Box is displayed. A Peltier under Skynet control gets two Pin/Ports for DeadBand Control. Skynet Control unchecked becomes manual to
      // turn on with acknowledgement and message to Monitor as Skynet cannot"): ticked = External Control not ticked on its Add box
      sky: { ticks: ['chamber', 'peltier', 'glycolcoil', 'glycoljacket'], key: `f${n}Skynet`, start: k => skyDefaultOf(k, k === 'peltier' ? PELTIER_SKYNET_START : COOL_SKY_START[k]), tip: k => k === 'peltier' ? PELTIER_SKY_TIP : COOL_SKY_TIP },
      start: ctx => FERMENTOR_COOLS.some(([k]) => k === ctx.defaults?.[coolId]) ? ctx.defaults[coolId] : '' }]; }).flat();
// ---- the Manifold Interview (OakBarn Brewery, 2026-11-29: "Starting with Pumps the start of a Manifold Interview and then the others
// can be added as they progress"; "Pumps by number the type and covers"; "We need to make them just as the Build Tab"): how many pumps,
// then for each pump the same pictures as Add Pump on the Build Tab (step 2. Pick the pump) and its Cover. Its Interface and Port are
// set on the Interface step's list, in the same Add Pump box as on the Build Tab
export const PUMPS_MIN = 0, PUMPS_MAX = 8;      // as many as an Equipment Profile holds
export const pumpTotalOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= PUMPS_MIN && n <= PUMPS_MAX ? n : null; };
export const PUMP_NUMS = Array.from({ length: PUMPS_MAX }, (_, i) => i + 1);
// Add Pump step 2 (Fritz's drawing, 2026-11-04): pick the pump. Each row has its picture; the pick is the Pump's Picture
// (one of the Skynet brew pump drawings, Help 104) and the Add box's title.
// The 90° inlet rows use the drawings with the motor body (OakBarn Brewery, 2026-11-17); the older head-only drawings stay in the
// picture lists so pumps already built keep their picture (media is add-only, Rule 9.12).
export const PUMP_MODELS = [['March 809: poly 90° inlet', 'Pump_March_809_Poly_90_Inlet_Motor'], ['March 809: stainless 90° inlet', 'Pump_March_809_SS_90_Inlet_Motor'],
  ['March 809: poly center inlet', 'Pump_March_809_Poly_Center_Inlet'], ['March 809: stainless center inlet', 'Pump_March_809_SS_Center_Inlet'],
  ['March 815: poly 90° inlet', 'Pump_March_815_Poly_90_Inlet_Motor'], ['March 815: stainless 90° inlet', 'Pump_March_815_SS_90_Inlet_Motor'],
  ['March 815: poly center inlet', 'Pump_March_815_Poly_Center_Inlet'], ['March 815: stainless center inlet', 'Pump_March_815_SS_Center_Inlet'],
  ['Chugger: 90° inlet (CPSS-IN)', 'Pump_Chugger_SS_90_Inlet_Motor'], ['Chugger: plastic 90° inlet (CPPS-IN)', 'Pump_Chugger_Poly_90_Inlet_Motor'],
  ['Chugger: center inlet (CPSS-CI)', 'Pump_Chugger_SS_Center_Inlet'],
  ['Blichmann Riptide', 'Pump_Riptide_SS_Center_Inlet'], ['Topsflo TD5', 'Pump_Topsflo_TD5_Poly_Center_Inlet'],
  ['KegLand MKII: poly head', 'Pump_KegLand_MKII_Poly_Center_Inlet'], ['KegLand MKII: stainless head', 'Pump_KegLand_MKII_SS_Center_Inlet']];
export const pumpPic = k => `Images/Skynet/Pumps/${k}.svg`;
// PUMP_PICS: every pump picture the interview shows (set after the Pump Type lists below)
export const PUMP_PICS = {};
// Pump Cover Overlays (Fritz, 2026-11-02; one per color since 2026-11-05, Rule 7.13): White is RGB 250 250 250 (Fritz, 2026-11-05)
export const PUMP_COVER_COLORS = { Red: '#d32f2f', Yellow: '#f6c21c', Blue: '#1e63c8', Green: '#2e9e44', Purple: '#7b3fa8', Orange: '#f57c00', White: '#fafafa' };
// the interview's Cover Tick Boxes: None and the Skynet colors (another color: User Add in the Add Pump box)
const pumpsUpTo = n => Array.from({ length: PUMPS_MAX - n + 1 }, (_, i) => String(n + i));      // pump n shows when there are n or more
// the Pump Type, first for each pump (OakBarn Brewery's picture, 2026-11-30): Skynet runs the top row from a Port; the Manual ones are
// switched by hand (a Manual Pump Widget, no Port). Laid out as his picture, in the six even columns of every Tick Box page: the Manual
// Brew Pump under the Brew Pump, the Manual Sump Pump under the Sump Pump. The same page starts Add Pump on the Build Tab
export const PUMP_TYPES = [['onoff', 'Brew Pump\nOn/Off\nSkynet'], ['pwm', 'Proportional Pump\n(PWM)\nSkynet'], ['analog', 'Proportional Pump\n(0-10v)\nSkynet'],
  ['sump', 'Sump Pump\nOn/Off\nSkynet'], ['manual', 'Brew Pump\nOn/Off\nManual'], ['sumpManual', 'Sump Pump\nOn/Off\nManual']];
export const PUMP_TYPE_SLOTS = [['onoff', 'pwm', 'analog', 'sump', null, null], ['manual', null, null, 'sumpManual', null, null]];
export const isSumpType = k => k === 'sump' || k === 'sumpManual';
export const isManualType = k => k === 'manual' || k === 'sumpManual';
// the pictures after the Pump Type (OakBarn Brewery, 2026-11-30: "this format to pick ... after the selection of Brew Pump On/Off. Do it
// for a Sump pump with stainless, green, Black and Red colored ones"; "For Proportional get some samples off the web and draw them"):
// Brew Pumps = PUMP_MODELS; Sump Pumps = four colors (an On and an Off picture each); Proportional = Skynet drawings of the kinds sold
export const SUMP_MODELS = [['Sump Pump: stainless', 'Pump_Sump_Stainless'], ['Sump Pump: green', 'Pump_Sump_Green'], ['Sump Pump: black', 'Pump_Sump_Black'], ['Sump Pump: red', 'Pump_Sump_Red']];
export const sumpPics = k => ({ imageOn: `Images/Skynet/Pumps/${k}_On.svg`, imageOff: `Images/Skynet/Pumps/${k}_Off.svg` });
export const PWM_MODELS = [['24 V DC brushless: stainless head', 'Pump_DC_Brushless_SS_Center_Inlet'], ['24 V DC brushless: plastic head', 'Pump_DC_Brushless_Poly_Center_Inlet'],
  ['Topsflo TD5 (24 V DC)', 'Pump_Topsflo_TD5_Poly_Center_Inlet']];
export const ANALOG_MODELS = [['Variable speed stainless: drive on the motor', 'Pump_VS_Drive_On_Motor_SS_Center_Inlet'], ['Variable speed stainless: drive box beside it', 'Pump_VS_Drive_Box_SS_Center_Inlet']];
export const pumpModelsOf = ty => isSumpType(ty) ? SUMP_MODELS : ty === 'pwm' ? PWM_MODELS : ty === 'analog' ? ANALOG_MODELS : PUMP_MODELS;
export const pumpModelPic = k => SUMP_MODELS.some(([, m]) => m === k) ? sumpPics(k).imageOff : pumpPic(k);
// a Cover fits every Skynet pump drawing (Rule 7.13, Covers/<pump>_Cover.svg), not a Sump Pump
export const hasCover = k => !SUMP_MODELS.some(([, m]) => m === k);
// the picked picture for pump n, or the first one of its Pump Type
// the Pump Type a pump is listed under (Manual first only when it is not a Skynet one): the Default Pump picks its Pump Type with it
export const pumpTypeOfModel = k => PUMP_TYPES.map(([t]) => t).find(t => pumpModelsOf(t).some(([, m]) => m === k)) || 'onoff';
export const ivPumpModel = (a, n) => { const ms = pumpModelsOf(pumpTypeOf(a, n)); return ms.some(([, m]) => m === a?.[`p${n}Model`]) ? a[`p${n}Model`] : ms[0][1]; };
export const ALL_PUMP_MODELS = [...PUMP_MODELS, ...SUMP_MODELS, ...PWM_MODELS.filter(([, k]) => !PUMP_MODELS.some(([, m]) => m === k)), ...ANALOG_MODELS];
// there is always a Default Pump, never "(not set)" (OakBarn Brewery, 2026-11-16, Rule 18.40: "We need to create a Default Pump"; 2026-12-04, his 5.2
// picture: "I repeat myself. This was already requested!"): Default settings' Pump, else Skynet's own, the Blichmann Riptide (the Default
// Pump Profile's picture)
export const DEFAULT_PUMP_MODEL = 'Pump_Riptide_SS_Center_Inlet';
export const defaultPumpOf = d => ALL_PUMP_MODELS.some(([, k]) => k === d?.pumpModel) ? d.pumpModel : DEFAULT_PUMP_MODEL;
for (const [, k] of ALL_PUMP_MODELS) PUMP_PICS[k] = pumpModelPic(k);
export const pumpWordsOf = (a, n) => ALL_PUMP_MODELS.find(([, m]) => m === ivPumpModel(a, n))?.[0] || '';
// what the pump's box keeps (the rest is set on the Interface step)
export const PUMP_BOX_KEYS = ['label', 'hideName', 'useProfile', 'cover', 'coverColor', 'tap', 'imageOverlay', 'flipH', 'flipV', 'pumpLink', 'pumpIn', 'pumpOut', 'pumpModel', 'ipTypeIn', 'ipTypeOut', 'pwm', 'speed', 'apiName', 'api', 'database'];      // its ⬢ Database and .API too (2026-12-11)      // its Voice Command too (2026-11-30)
export const pumpBoxClean = v => Object.fromEntries(PUMP_BOX_KEYS.filter(k => v?.[k] !== undefined).map(k => [k, v[k]]));
// pump n's box as set, and its Cover (a Cover only on a pump drawing with one: not a Sump Pump)
export const pumpBoxOf = (a, n) => a?.[`p${n}Box`] && typeof a[`p${n}Box`] === 'object' ? a[`p${n}Box`] : {};
export const pumpCoverOf = (a, n) => hasCover(ivPumpModel(a, n)) ? pumpBoxOf(a, n).cover || 'None' : 'None';
// Automation unticked: every pump is switched by hand (its Skynet answer kept for when Automation is ticked again, 2027-01-01)
export const manualPumpOf = (a, t) => (automateOff(a) || onePotBrewer(a)) && !isManualType(t) ? (isSumpType(t) ? 'sumpManual' : 'manual') : t;
export const pumpTypeOf = (a, n) => manualPumpOf(a, PUMP_TYPES.some(([k]) => k === a?.[`p${n}Type`]) ? a[`p${n}Type`] : 'onoff');
export const PUMP_ROWS = PUMP_NUMS.flatMap(n => { const when = { pumpTotal: pumpsUpTo(n) }, head = a => `Pump ${n} of ${pumpTotalOf(a?.pumpTotal) ?? n}`;
  // pair: the Pump is a drop down on the Pump Type page, under the Tick Boxes, not a page of pictures (OakBarn Brewery, 2026-12-02, his
  // 5.2 picture); both start from Default settings, and the user may change them
  return [{ id: `p${n}Type`, startTicked: true, step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head, tickSlots: PUMP_TYPE_SLOTS, noSkipLine: true, pair: `p${n}Model`, model: n,
      ask: 'Pump Type:', why: 'Tick the kind of pump. Skynet: Skynet turns it on and off from a Port. Manual: you switch it by hand.',
      // a new pump starts on Default settings' Pump Type (OakBarn Brewery, 2026-12-02)
      // Automation unticked: only the Manual pumps (no Skynet Control, 2027-01-01)
      choices: (ctx, a) => automateOff(a) || onePotBrewer(a) ? PUMP_TYPES.filter(([k]) => isManualType(k)) : PUMP_TYPES,
      start: (ctx, a) => manualPumpOf(a, [ctx.defaults?.[`p${n}Type`], ctx.defaults?.pumpType].find(t => PUMP_TYPES.some(([k]) => k === t)) || 'onoff') },
    // the pictures of its Pump Type; the Cover only for a pump with a Cover drawn (not a Sump Pump)
    { id: `p${n}Model`, step: 'Manifold', kind: 'potpick', pics: PUMP_PICS, save: 'defaults', ifSet: true, when, head,
      ask: `Choose the pump that matches Pump ${n}:`, why: 'Click the picture of your pump, then Next ▶.',
      choices: (ctx, a) => pumpModelsOf(pumpTypeOf(a, n)).map(([t, k]) => [k, t]), start: ctx => ALL_PUMP_MODELS.some(([, k]) => k === ctx.defaults?.[`p${n}Model`]) ? ctx.defaults[`p${n}Model`]
        : ctx.defaults?.[`p${n}Type`] && ctx.defaults[`p${n}Type`] !== ctx.defaults?.pumpType ? '' : defaultPumpOf(ctx.defaults) },      // or the Default Pump (Default settings' Pump, never not set)
    // the pump's own box, laid out as Add Pump on the Build Tab (OakBarn Brewery, 2026-11-30, his picture: "This one becomes more like the
    // existing Build Tab One"): its Cover, Toggle, Overlay, Orientation, Hose or Pipe, Fittings ... are set here; the Interface, Port, Tab,
    // Name, X, Y, Width and Height show ⛔, set once its Interface is set up (⚙ Set on the Interface step)
    { id: `p${n}Box`, step: 'Manifold', kind: 'pumpbox', pump: n, save: 'defaults', ifSet: true, when, head: a => `${head(a)}: ${pumpWordsOf(a, n)}`,
      // no words under it (OakBarn Brewery, 2026-12-02, his 5.3 picture: "TMI KISS JUST CONFUSE a NEW User. The User has never seen or used
      // the Build Tab")
      ask: 'Set it up as on the Build Tab:', noWhy: true,
      start: ctx => ctx.defaults?.[`p${n}Box`] && typeof ctx.defaults[`p${n}Box`] === 'object' ? pumpBoxClean(ctx.defaults[`p${n}Box`]) : '' }]; });
export const VESSEL_KEYS = ['vesselCount', 'allInOne', 'kettleOutlet', 'kettlePump', 'pumpCount', 'recirculate', 'allGrainPlus'];
// the Brewer Level (1 to 9) from the answers
export function brewerLevelOf(v) {
  const c = vesselCountOf(v?.vesselCount), n = c == null ? '' : c >= 3 ? '3' : String(c);
  if (n === '1') return v.allInOne || AIO_HEATS.includes(v.vesselHeat) ? '4' : v.kettlePump ? '3' : v.kettleOutlet ? '2' : '1';
  if (n === '2') return String(v.pumpCount) === '2' ? '6' : '5';
  if (n === '3') return v.allGrainPlus ? '9' : v.recirculate ? '8' : '7';
  return null;
}
// the answers that give a Brewer Level (a saved Level from before the questions, or Skynet's 7)
export function vesselAnswersOf(level) {
  const l = +level || +BREWER_LEVEL_DEFAULT;
  const a = { vesselCount: l <= 4 ? '1' : l <= 6 ? '2' : '3', allInOne: l === 4, kettleOutlet: l === 2 || l === 3, kettlePump: l === 3, pumpCount: l === 6 ? '2' : '1', recirculate: l >= 8, allGrainPlus: l === 9 };
  return a;
}
// the saved answers, or the ones from the saved Brewer Level
export const vesselStart = (d, k) => d?.[k] !== undefined ? d[k] : vesselAnswersOf(d?.brewerLevel)[k];
// the Level the New Schema Interview starts a Brewing Tab on (Rule 2.58), from the Brewer Level and the Brewer Type, when no Tab
// Level was picked before
export function nsiLevelOf(brewerLevel, brewerType) {
  const n = +brewerLevel || 0, grain = GRAIN_TYPES.includes(brewerType);
  if (!n) return null;
  if (n <= 4) return grain ? 'biab' : brewerType === 'partial' ? 'partial' : 'stove';
  return n <= 6 ? 'two' : 'mashtun';
}

const US_FT = 0.3048;      // feet to metres (the same factor the boil temperature place uses)

// the 6 steps of the strip (Panel Update 17, OakBarn Brewery, 2026-11-26: "1. Units 2. Help language 3. Brewer Type 4. Brewery
// 5. Recipes 6. Other Defaults"; "Skip Button Appears Not Available Before"; "These only pertain to the Skynet Panel Settings Defaults").
// (Before 2026-11-27: steps 1 to 3 must be answered.) Steps 3 to 5 are branches: each opens on a page that says what it asks; Skip there skips the whole
// branch, and inside it each question has its own Skip.
// The order and the mandatory steps changed (OakBarn Brewery, 2026-11-27, his picture of the first screen, picked "A": "1. Units 2. Brewer
// Type 3. Brewery 4. Other Defaults 5. Recipe Defaults 6. Help Language"; "Only the first two simple questions are mandatory"; "Skip will
// get the Do Not Enter on the mandatory questions"): steps 1 and 2 must be answered; 3 to 5 are branches; 6 is one question with a Skip.
// The Interface step (OakBarn Brewery, 2026-11-28: "we need the Interface Section Right after the Brewery Section"), and the Manifold
// step before it (2026-11-29: "Starting with Pumps the start of a Manifold Interview"): 8 steps, 1 Units 2 Brewer Type 3 Brewery
// 4 Manifold 5 Interface 6 Other Defaults 7 Recipe Defaults 8 Help Language
// the steps that build the Brewery Schema: locked when the interview is run again after it was finished, until 🆕 Start a new
// Brewery Schema (OakBarn Brewery, 2026-11-28: "Defaults and beyond always live")
export const BUILT_STEPS = ['Brewery', 'Manifold', 'Interface'];
export const BUILT_LOCK_TIP = 'Already built into your Brewery Schema: these answers cannot be changed here. To start over, use 🆕 Start a new Brewery Schema on the first Brewery page.';
// 6. Initial Build after the Interface, open only once every Device has its Interface and Port (OakBarn Brewery, 2026-12-01: "Add a 6. Initial
// Build after the Interface that would only be available when all the Devices are assigned Interfaces and Ports")
export const SETUP_STEPS = ['Units', 'Brewer Type', 'Brewery', 'Manifold', 'Interface', 'Initial Build', 'Other Defaults', 'Recipe Defaults', 'Help Language'];
// the first Interface question (OakBarn Brewery, 2026-11-28, his picture: "Interface First question", four Tick Boxes on one row;
// "Branch from Answer"; "No Automation, Skip Interface Interview"): every answer opens its own branch of Interface questions; No
// Automation skips the rest of the Interface Interview. [value, his words]
export const AUTOMATION_KINDS = [['none', 'No Automation'], ['newiot', 'New to IoT Arduino'], ['knowiot', 'Know IoT Brewery not Wired'], ['wired', 'Brewery Wired']];
// the answers that go on to more Interface questions (each its own branch, the questions still to come)
// the Plan, page 1 (OakBarn Brewery, 2026-11-29, his picture "plan 1": "Only Click One Box"): what kind of brewer, and how much
// Automation they want. His words (typo fixed: "wiried"); one Tick Box only. Saved as planKind (Default settings, New Build)
export const PLAN_KINDS = [['novice', 'I am a novice brewer and do not want or need automation.'], ['noviceplan', 'I am a novice brewer but want to plan a better system.'],
  ['aio', 'I am an All in One Brewer but do not need any Automation.'], ['aiolittle', 'I am an All in One Brewer and I want to add a little Automation.'],
  ['biab', 'I am a BIAB Brewer and do not need any Automation.'], ['biablittle', 'I am a BIAB Brewer and want to add a little Automation.'],
  ['grain', 'I am an All Grain Brewer but do not need any Automation.'], ['grainplan', 'I am an All Grain Brewer and want a Plan to Automate.'],
  ['grainwired', 'I am an All Grain Brewer and my Brewery is wired for IoT.']];
// the Plan pot pages, right after Brewer Type, before the Brewery questions (OakBarn Brewery, 2026-12-08, his Plan picture: One Pot Brewer,
// Two Pot Brewer, Three Pot Brewer, Multi Pot Brewer; "Need to add All in One"; "And BIAB"; picked "Move Plan before Brewery"). One Tick Box.
// the Hot Side vessels the Importer's file found (its vessels list: fermentors and Retired ones left out), and his words on the Number of
// Hot Side Vessels page when .brucfg Import was ticked (OakBarn Brewery, 2026-12-14, his 4.1 picture, spelling and grammar corrected:
// "Get Vessels imports the data and gets it ready but first figures the number of vessels")
// the fermentors an import found (OakBarn Brewery, 2026-12-16: "why only 1 fermentor, there is Ferm 1 and Ferm 2"): the Number of Fermentors starts on them
export const importFermVessels = list => (Array.isArray(list) ? list : []).filter(v => v && typeof v === 'object' && (v.role === 'fv' || v.heat === 'fermentor') && !v.retired && String(v.label ?? '').trim());
export const importHotVessels = list => (Array.isArray(list) ? list : []).filter(v => v && typeof v === 'object' && v.role !== 'fv' && v.heat !== 'fermentor' && !v.retired && String(v.label ?? '').trim());
// the pumps an import found (OakBarn Brewery, 2026-12-16: "Pumps did not import"): the Importer's items on an On / Off or PWM Port that
// it knows are pumps (Red Pump, PUMP 1; never a Pump Valve), in the file's order. The Number of Pumps starts on them, and each pump's Label
// (and its Cover, when its name has a Cover color) on the imported one of the same number, while blank; Match each Device to a Port then
// fills its Port from that Label
export const importPumpItems = items => (Array.isArray(items) ? items : []).filter(it => it && it.subtype === 'pump' && ['digitalOut', 'pwmOut'].includes(it.type));
export const importPumpLabel = it => String(it?.display || it?.name || '').trim().slice(0, 40);
// whose import (OakBarn Brewery, 2026-12-29, his 5.1 picture: the file name after "Your"): the file the Importer read, else plain .brucfg
// the words beside the Default Pump heading on page 5.1 (OakBarn Brewery, 2026-12-29, his 5.1 picture, spelling corrected)
export const DEF_PUMP_WHY = 'What is your most common Pump? This only sets the default choice.';
export const importYour = source => { const f = String(source ?? '').split(/[\\/]/).pop().trim().slice(0, 80); return `Your ${f || '.brucfg'} import`; };
export const importPumpWords = (items, source) => { const p = importPumpItems(items); if (!p.length) return '';
  return `${importYour(source)} found ${p.length} pump${p.length === 1 ? '' : 's'}: ${andList(p.map(importPumpLabel))}. You can also add more pumps. The number above `
    + 'is the total number of pumps, the imported ones included.'; };
// pump n's Label and Cover from the imported pump of the same number, or null (no imported pump n)
export const importPumpOf = (items, n) => { const it = importPumpItems(items)[n - 1]; if (!it) return null;
  const words = `${it.display || ''} ${String(it.name || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_~.-]+/g, ' ')}`;
  return { item: it, label: importPumpLabel(it), cover: Object.keys(PUMP_COVER_COLORS).find(x => new RegExp(`\\b${x}\\b`, 'i').test(words)) || '' }; };
// the motorized valves an import found (OakBarn Brewery, 2026-12-19, his 5.12 Manifold pictures: "This needs to be modified if an Import
// is made"): the Importer's valves on an On / Off or PWM Port (a Dual Throw valve, X_On + X_Off, is one valve), in the file's order. The
// vessels' own valves in the Interview are Manual Valves, so every imported motorized valve is a Manifold valve. The Motorized Valves page
// says how many it found and asks How many additional Motorized Valves? (the total kept = imported + additional), Does it have valves in
// the Manifold? starts on Yes, and How are the Motorized Valves operated? on 3 Wire on/off (2 Ports) when every one has its own Close Port
// Not a Manifold valve (OakBarn Brewery, 2026-12-20, his Ports for the new Manifold picture: Valve 1 and Valve 2 with no Port; "These should have
// been on the fermentor tab"): a gas valve (HLT GAS Cntl) is its vessel's Gas Burner Valve, and an item named for a fermentor (Ferm2Cool) is that
// fermentor's Glycol Valve or Heat, each on its own row of Match each Device to a Port
const FERM_NAMED = /(?<![a-z0-9])(?:ferm(?:ent(?:er|or))?|fv|conical|unitank)[ _-]?[1-9](?![0-9])/i;
export const notManifoldValve = it => !!it?.gas || FERM_NAMED.test(`${it?.name ?? ''} ${it?.display ?? ''}`);
export const importValveItems = items => (Array.isArray(items) ? items : []).filter(it => it && it.subtype === 'valve' && ['digitalOut', 'pwmOut'].includes(it.type) && !notManifoldValve(it));
export const importValveLabel = it => String(it?.lbl || it?.display || it?.name || '').trim().slice(0, 40);
export const importValveWords = items => { const n = importValveItems(items).length; if (!n) return '';
  // his words (OakBarn Brewery, 2026-12-19, his 5.12 picture, spelling corrected)
  return `The Importer found ${n} motorized valve${n === 1 ? '' : 's'}. You can add more, but they will also need to be physically wired into your system.`; };
// an import whose file was read and has no motorized valves (ctx.importRead: the Importer's file was read)
export const importNoValves = (a, ctx) => a?.potKind === 'import' && !!ctx?.importRead && !importValveItems(ctx.importValves).length;
export const importValveWiring = items => { const v = importValveItems(items); return v.length && v.every(it => String(it.close ?? '') !== '') ? 'separate' : ''; };
const ROLE_SAY = { bk: 'Brew Kettle', hlt: 'HLT', mlt: 'Mash Tun', bkhlt: 'Brew Kettle and HLT' };
const andList = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
export const importVesselWords = (list, source) => { const v = importHotVessels(list); if (!v.length) return '';
  const names = v.map(x => { const l = String(x.label).trim(), r = ROLE_SAY[x.role]; return r && !l.toLowerCase().includes(r.split(' ').pop().toLowerCase()) ? `${l} (${r})` : l; });      // Boil Kettle is a Brew Kettle: no (Brew Kettle) after it (2026-12-15)
  // (OakBarn Brewery, 2026-12-15, spelling corrected: "explain vessel can be created so the number of vessels includes the ones from an import,
  // but this needs to be the total number of Hot Side Vessels to be put on the TAB")
  return `${importYour(source)} found ${v.length} vessel${v.length === 1 ? '' : 's'}: ${andList(names)}. You can also create more vessels. The number above `
    + 'is the total number of Hot Side vessels to put on the Tab, the imported ones included.'; };
// Which imported vessel is Vessel n (OakBarn Brewery, 2026-12-15, his 4.2 picture, spelling corrected: "if a vessel is in the import file a
// DDLB pops up on which one to choose for vessel 1 and so on until all are chosen"): the Hot Side vessels not yet picked for another vessel
// (by Label), and the answers a pick fills in: its Label, Used for and how it is heated
export const importLeft = (a, list, n) => { const low = x => String(x ?? '').trim().toLowerCase(), c = vesselCountOf(a?.vesselCount) ?? 0;
  const taken = new Set(Array.from({ length: c }, (_, i) => i + 1).filter(i => i !== n).map(i => low(a?.[`v${i}Label`])).filter(Boolean));
  return importHotVessels(list).filter(v => !taken.has(low(v.label))); };
// which imported vessel to ask about on a page of Vessel n (OakBarn Brewery, 2026-12-17: "if a user goes back and not all three have been
// chosen (or how many there are), the Blue Pop Up comes up on any vessel dialog until all are chosen"): the imported vessels not picked
// yet, on any page of a Hot Side vessel whose Label is not one of them; [] once every imported vessel is picked or Vessel n is one
export const importAskFor = (a, list, id) => { const m = /^v(\d+)[A-Z]/.exec(String(id ?? '')); if (!m) return null;
  const n = +m[1]; if (n > (vesselCountOf(a?.vesselCount) ?? 0)) return null;
  const low = x => String(x ?? '').trim().toLowerCase(), mine = low(a?.[`v${n}Label`]);
  if (mine && importHotVessels(list).some(v => low(v.label) === mine)) return null;
  const left = importLeft(a, list, n).filter(v => low(v.label) !== mine);
  if (!left.length) return null;
  // must: no Close, no ✕ and no None while the vessels not yet matched to an import are no more than the imported vessels left
  // (OakBarn Brewery, 2026-12-19, his picture: "the Vessel # are same as the imported choices there can be no close. And if the remaining
  // vessel = imported choices not selected, then no close. Close only when there are more vessels than remaining import choices")
  const hot = new Set(importHotVessels(list).map(v => low(v.label)));
  const open = Array.from({ length: vesselCountOf(a?.vesselCount) ?? 0 }, (_, i) => low(a?.[`v${i + 1}Label`])).filter(l => !l || !hot.has(l)).length;
  return { n, left, must: open <= left.length }; };
// How is Vessel n heated? for a vessel from the import that a gas burner or an element heats (OakBarn Brewery, 2026-12-18: "a Blue Popup
// here telling the user to select Skynet Control if the interface will control it or unclicked if Manual Control. Have that with
// acknowledgement for each vessel added from the import"): the blue pop-up's words, or null
// the import's Skynet Control? pop-up once acknowledged for a vessel or fermentor is not shown again when the brewer comes back (OakBarn
// Brewery, 2026-12-29: "if ever acknowledged for this vessel skip if a user came back"): brewDefaults.skyAcked lists their page ids (v1Heat,
// f2Cool); a Start Over empties it
export const skyAckedOf = d => new Set(Array.isArray(d?.skyAcked) ? d.skyAcked.filter(x => /^(v\d+Heat|f\d+Cool)$/.test(x)) : []);
export const importSkyAsk = (a, list, id) => { const m = /^v(\d+)Heat$/.exec(String(id ?? '')); if (!m) return null;
  const n = +m[1]; if (n > (vesselCountOf(a?.vesselCount) ?? 0)) return null;
  const low = x => String(x ?? '').trim().toLowerCase(), mine = low(a?.[`v${n}Label`]);
  const v = mine ? importHotVessels(list).find(x => low(x.label) === mine) : null;
  if (!v || !['gasburner', 'element'].includes(v.heat)) return null;
  const found = v.skynet === true ? `The import found ${v.label}'s heater on a Port, so Skynet Control? starts ticked.`
    // a Manual Burner (OakBarn Brewery, 2026-12-19: "explain that a Burner was guessed and there were no associated controls with the Burner,
    // but that it was a total manual control and the Skynet Control is Unclicked (and the graphic should reflect That)")
    : v.skynet === false ? `The import guessed that ${v.label} is heated by ${v.heat === 'gasburner' ? 'a Burner' : 'an Electric Element'}, but found no controls for it on a Port (${v.heat === 'gasburner' ? 'no gas valve and no Igniter' : 'no element output'}). So it is total Manual Control and Skynet Control? starts unticked.` : '';
  // unticked: what Manual means, in the words of the pop-up when Skynet Control? is unticked (OakBarn Brewery, 2026-12-18: "explain if
  // manual selected like the Normal Pop Up when Skynet Control is unclicked")
  const what = MULTI_HEATS.find(([k]) => k === v.heat)?.[1]?.replace(/\n/g, ' ') || 'It';
  const manual = v.skynet === false ? skyPop(what, false).lines : [];
  // ticked: what Skynet controls, by the kind of heat (OakBarn Brewery, 2026-12-19, his HLT picture: "This means that Skynet can control the
  // HLT Burner by a Process (script)."; "Make the Popup smarter as to the type of Control (Burner, Electric, ...)")
  const means = v.skynet === true ? [skyMeans(v.label, IMPORT_CONTROL_WORDS[v.heat])] : [];
  return { n, tick: typeof v.skynet === 'boolean' ? v.skynet : null, text: `Vessel ${n} (${v.label}): tick Skynet Control? if the Interface will control it. Leave it unticked for Manual Control.`, paras: [...(found ? [found] : []), ...manual, ...means] }; };
// the kind of control Skynet Control? gives, in the ticked pop-up's last line: a vessel's heat, a fermentor's cooling
export const IMPORT_CONTROL_WORDS = { gasburner: 'Burner', element: 'Electric Element', chamber: 'Fermentation Chamber', peltier: 'Peltier', glycolcoil: 'Glycol Coil', glycoljacket: 'Glycol Jacket' };
// "This means that Skynet can control the HLT Burner by a Process (script)."; the Label alone when it already names the control (HLT Burner)
export const skyMeans = (label, ctrl) => { const l = String(label ?? '').trim(), c = ctrl || 'heating';
  return `This means that Skynet can control the ${l.toLowerCase().includes(c.toLowerCase()) ? l : `${l} ${c}`} by a Process (script).`; };
// How is Fermentor n cooled? for a fermentor from the import (OakBarn Brewery, 2026-12-18, his 4.25 picture: "Blue Pop Up Here as well about
// Skynet Control or manual and explanation of Dead Band Control in Skynet (2 Ports)"): the n-th imported fermentor; its answers from the
// import (Skynet Control? and Dead Band, only what the import found) and the blue pop-up's words. Fixed rules only, no AI.
export const DEAD_BAND_WORDS = 'Dead Band Control in Skynet (2 Ports): one Port cools and another Port heats, both run from the fermentor\'s one Temperature Probe. Skynet cools when it is above the Setpoint and heats when it is below; in between (the Dead Band) both stay off, and Skynet never turns both on together.';
export const importFermAsk = (a, list, id) => { const m = /^f(\d+)Cool$/.exec(String(id ?? '')); if (!m) return null;
  const n = +m[1]; if (n > (fermentorCountOf(a?.fermentorCount) ?? 0)) return null;
  const v = importFermVessels(list)[n - 1]; if (!v) return null;
  const fill = { ...(typeof v.skynet === 'boolean' ? { [`f${n}Skynet`]: v.skynet } : {}), ...(v.deadband ? { [`f${n}ChMethod`]: 'deadband' } : {}),
    // a Fermentation Chamber's Temperature starts on None (it runs on the fermentor's own probe) when the import found its cooling on a Port
    // and it has no answer yet (2026-12-24, the import walk: a BruControl Hysteresis cools from the fermentor's one probe, Ferm1Cool on Ferm1
    // Temp; on its own probe, Ferm1Cool waited for a Chamber probe the brewer does not have and Confirm all left it Not set yet)
    ...(v.skynet === true && a?.[`f${n}Cool`] === 'chamber' && !a?.[`f${n}ChTemp`] ? { [`f${n}ChTemp`]: 'none' } : {}) };
  const cool = FERMENTOR_COOLS.find(([k]) => k === a?.[`f${n}Cool`])?.[1];
  const found = [...(v.skynet === true ? [`The import found ${v.label}'s cooling on a Port, so Skynet Control? starts ticked.`] : v.skynet === false ? [`The import found nothing of ${v.label}'s cooling on a Port, so Skynet Control? starts unticked (Manual Control).`] : []),
    ...(v.deadband ? [`The import found a Heat and a Cool on the same probe, so Method of Control starts on Dead Band (heat and cool, 2 Ports).`] : [])];
  const manual = v.skynet === false ? skyPop(cool || 'cooling', false).lines : [];
  if (v.skynet === true) found.splice(1, 0, skyMeans(v.label, IMPORT_CONTROL_WORDS[a?.[`f${n}Cool`]] || 'cooling'));
  return { n, fill, tick: typeof v.skynet === 'boolean' ? v.skynet : null, text: `Fermentor ${n} (${v.label}): tick Skynet Control? if the Interface will control it. Leave it unticked for Manual Control.`, paras: [...found, ...manual, DEAD_BAND_WORDS] }; };
const IMPORT_HEAT = { gasburner: 'gasburner', element: 'element', none: 'noheat' };
export const importPickAnswers = (v, n, a) => { const p = `v${n}`, o = { [p + 'Label']: String(v?.label ?? '').trim().slice(0, 40) };
  if (VESSEL_USES.some(([k]) => k === v?.role)) o[p + 'Use'] = v.role;
  if (IMPORT_HEAT[v?.heat]) o[p + 'Heat'] = IMPORT_HEAT[v.heat];
  // Skynet Control? from the import (2026-12-17): ticked only when its heater is on a Port
  if (typeof v?.skynet === 'boolean' && (v.heat === 'gasburner' || v.heat === 'element')) o[p + 'Skynet'] = v.skynet;
  // its probe's Probe Type from the import (the probe its heater runs on first; OakBarn Brewery, 2026-12-16: "It was Choose, I picked the
  // One wire which is wrong"): the vessel box starts on it, an electronic probe
  const pt = (Array.isArray(v?.probes) ? v.probes : []).map(x => x?.probeType).find(x => TEMP_PROBE_KINDS.some(([l]) => l === x));
  if (pt) o[p + 'Box'] = { ...(vesselBoxClean(a?.[p + 'Box']) || {}), tempKind: 'electronic', probeType: pt };
  // a probe in the import for this vessel: Temperature Probe starts ticked on its parts page (2026-12-23, the full walk with the test import:
  // left unticked, the imported probe had no row on Match each Device to a Port and no Graph); only while its parts page has no answer
  // yet, and the brewer can untick it
  const pp = a?.[p + 'Parts'];
  if ((Array.isArray(v?.probes) && v.probes.length) && (!pp || !Object.keys(pp).length)) o[p + 'Parts'] = { probe: freeSpot({}, 'probe') };
  // no probe for this vessel in the import (OakBarn Brewery, 2026-12-28: "The Boil Kettle had No Probe ... None should have been the
  // value"): 4. Probe Type starts on None, and its parts page's Temperature Probe unticked; only while its parts page has no answer yet
  else if (Array.isArray(v?.probes) && !v.probes.length && (!pp || !pp.probe) && v.heat !== 'aio') {
    if (pp && Object.keys(pp).length) o[p + 'Parts'] = { ...pp }; o[p + 'Box'] = { ...(o[p + 'Box'] || vesselBoxClean(a?.[p + 'Box']) || {}), tempKind: 'none' }; }
  // a burner the Scripts say is lit by hand: 10B. Igniter starts on Hand Lit (No Safety) (2026-12-18)
  if (v?.handLit === true && v.heat === 'gasburner') o[p + 'Box'] = { ...(o[p + 'Box'] || vesselBoxClean(a?.[p + 'Box']) || {}), igniter: HAND_LIT };
  // its Volume from the Importer's Vessels page is the Purported Volume (OakBarn Brewery, 2026-12-16: "Make sure the purported gallons are
  // updated in Skynet"), in the units it was typed in (the size page turns it into the Interview's Units); the other size boxes are kept
  if (+v?.volume > 0) o[p + 'Size'] = { ...(a?.[p + 'Size'] || {}), ...(a?.[p + 'Size']?.units && a[p + 'Size'].units !== (v.volumeUnits === 'Metric' ? 'Metric' : 'US') ? sizeIn(a[p + 'Size'], v.volumeUnits === 'Metric' ? 'Metric' : 'US') : {}),
    units: v.volumeUnits === 'Metric' ? 'Metric' : 'US', volume: String(v.volume) };
  return o; };
// the Import Tick Box on the Plan page, shown only when the Import folder has an Importer's file (2026-12-14), and its words over it
export const POT_IMPORT = ['import', '.brucfg Import'];
// his words (OakBarn Brewery, 2026-12-14, his Brewer Type 3.2 picture, spelling and grammar corrected; "we can change to your brewing
// program but leave the .brucfg"), shown only to a brewer who has an Importer's file (Rule 11.3, one exception he picked)
export const IMPORT_PLAN_PARAS = [
  'You have exported a file from your .brucfg file. This brings over your wiring map and the possibility to import your scripts as Processes in Skynet.',
  'There are many new things in Skynet that were not available in your brewing program. Skynet has manual Widgets that are similar to your '
    + 'brewing program\'s Elements, but are manually controlled, and the Processes give you the ability to confirm that they have been turned off or on.',
  'Skynet will attempt to bring over the .brucfg file as best as possible, but because of the new items in Skynet, you will need to set those '
    + 'things up, and because of the way things were done in your brewing program, the import will need your assistance to make sure it is YOUR '
    + 'decision and not Skynet\'s. With Import ticked, just click Next to start the interview for an import. If you want to start from scratch, '
    + 'as if you had never used your brewing program, just choose a different Tick Box.'];
// at the bottom of the Plan page for every brewer, with Gristmark's icon and link before it (OakBarn Brewery, 2026-12-29, his 3.2 picture:
// "GristMark Icon and Link"; moved out of the import words, spelling corrected)
// replaced by his own paragraph (OakBarn Brewery, 2027-01-01, his 3.2 picture, typos fixed; "Replace"): "this link" opens Gristmark
export const PLAN_BEERXML = 'gristmark.com and programs like BeerSmith can create recipes to be imported by Skynet. A lot of Brew Day questions '
  + 'are settled by a recipe. Each Brew in Skynet starts with a recipe as the starting point, so one needs to be created, imported, or use a '
  + 'previous brew to start Skynet. It is fundamental that a recipe be the start point. Gristmark is a great choice and you can click this link '
  + 'to create a recipe right now.';
export const PLAN_LINK_WORDS = 'this link';
// the button on the .brucfg Import row (his 3.2 picture, 2026-12-29: "Start Over New Import")
export const START_OVER_IMPORT = '🔄 Start Over New Import';
export const POT_KINDS = [['one', 'One Pot Brewer'], ['two', 'Two Pot Brewer'], ['three', 'Three Pot Brewer'], ['multi', 'Multi Pot Brewer'],
  ['aio', 'All in One Brewer'], ['biab', 'BIAB Brewer']];
// his "Plan :One Pot Brewer" page (2026-12-08): one Tick Box on each row, the first one ticked to start. [key, words, choices, shown when]
// Pot Heated and its Internal Heating Element row are OFF the Plan page (OakBarn Brewery, 2027-01-01, "Yes" to asking the heat only once):
// the heat is picked on 4.2 How is the vessel heated?, with its Skynet Control? tick (unticked to start for a One Pot Brewer)
export const ONE_POT_ROWS = [['outlet', 'Pot Outlet', [['none', 'No Outlet'], ['spigot', 'Spigot'], ['ball', 'Ball Valve']]]];
export const onePotClean = v => { if (!v || typeof v !== 'object') return null; const o = {};
  for (const [k, , ch, when] of ONE_POT_ROWS) if ((!when || when(o)) && ch.some(([x]) => x === v[k])) o[k] = v[k];
  return Object.keys(o).length ? o : null; };
export const onePotStart = v => { const o = { ...(onePotClean(v) || {}) }; for (const [k, , ch] of ONE_POT_ROWS) if (!o[k]) o[k] = ch[0][0]; return o; };
// a One Pot Brewer with no Skynet Control (OakBarn Brewery, 2026-12-08: "For the One Pot Brews (except for Skynet Control, will skip those
// questions"; "a Modified Brewery Questions with some things filled in and Not changeable, But we would still like some answers about the
// Pot size"): the Plan's answers fill the Brewery questions, shown with the ⛔; the parts and the vessel box are left out (a branch, Rule
// 2.75), and one page asks the Size and the Temperature
// Skynet Control is the Skynet Control? tick on 4.2 (an All in One has its own pages)
export const onePotPlan = a => a?.potKind === 'one' && !!onePotClean(a?.onePot) && !AIO_HEATS.includes(a?.vesselHeat)
  && !(a?.vesselHeat && a.vesselHeat !== 'noheat' && heatSkyOn(a, 'vessel', a.vesselHeat));
// what the Plan fills in, by question (null: not filled)
// How is the vessel heated? is no longer filled in: the Plan's Pot Heated is only where its Tick Boxes start, and it is picked on 4.2
// (OakBarn Brewery, 2027-01-01, his 4.2 picture: "none of the tick boxes work ... No Set HERE!!!!!! KISS")
export const PLAN_FIXED = { vesselCount: a => a?.potKind === 'one' ? '1' : null };
export const PLAN_FIXED_TIP = 'Filled in from your Plan (One Pot Brewer): change it on the Plan page.';
// the One Pot answers into the Brewery answers (also with Skynet Control: there they are only where the questions start)
export function onePotFill(a) {
  const o = onePotClean(a?.onePot); if (a?.potKind !== 'one' || !o) return a;
  a.vesselCount = '1';
  const p = { ...partsClean(a.vesselParts) }; if (o.outlet === 'none') delete p.skirt; else p.skirt = p.skirt || PART_SPOT.skirt;
  a.vesselParts = p;
  // the Pot Outlet's valve: a Spigot or a Ball Valve is a Manual Ball Valve (no Spigot picture yet)
  const bx = { ...(vesselBoxClean(a.vesselBox) || {}) }; if (o.outlet === 'none') delete bx.outletValve; else bx.outletValve = 'mball';
  a.vesselBox = Object.keys(bx).length ? bx : '';
  return a;
}
// the four with no Automation (his red arrows, 2026-11-29): they get Plan page 2, Not every Brewer wants or needs Automation
export const PLAN_NO_AUTO = ['novice', 'aio', 'biab', 'grain'];
// Plan page 2, his words (typos fixed: durning, prehaps, msy); { line, smiley, after } a line with the embarrassed smiley near its end
export const PLAN_NO_AUTO_PAGE = [
  { line: 'Skynet can still help with a Brew day with some messages for heating water, running Timers, giving you reminders, ask if you turned on the stove (or any heat source). Skynet can be useful just to keep you on track during your Brew and perhaps even save a Brew because of an open valve (Not that I dumped 10 gallons of Stout because I forgot to close the Fermentor outlet after draining the Star San', smiley: true, after: ')' },
  'And if you add something like a valve or a pump, and want some automation later, it is easy to add one at a time. You are in control. It is YOUR Brewery.',
  'You will be asked about Manual Valves, Pumps, Stoves, Turkey Fryers, and Cooling Coils as even in a Manual Brewery at the simplest level may have at least one.'];
// Plan page 2b, every brewer (OakBarn Brewery, 2026-11-29: "All goto Plan 2b"), his words, typos fixed; Mike stays (OakBarn Brewery:
// "It is generic enough name it could be anybody")
export const PLAN_PUMPS_PAGE = [
  'OakBarn Brewery’s first brew was on a Turkey Fryer with a borrowed 10 gallon Blichmann Brew Kettle with an analog dial temperature gauge. It was the beer in a can type kit that had just Extract and Yeast. We boiled the extract and cooled by putting in a cowboy bath tub full of ice. We fermented in a 5 gallon Glass Carboy. We started Kegging right away as Mike had brewed before and hated washing the bottles. One Taste and I was on the road to my current madness.',
  'We grew slowly by adding another vessel and then valves and a stainless manifold. As we evolved, we came up with some Brewery Paradigms. #4 is that Pumps are Better. We had several and originally Sanitize was down the list. Today it is #1:',
  { list: ['Sanitize Sanitize Sanitize', 'See Rule # 1', '5 Ps', 'Pumps are Better', 'Don’t Aerate the WORT!!!!', 'And so on.'], ordered: true },
  'Every Brewery will evolve with some Paradigms even if you do not write down your own.',
  'And a Note: #5 Don’t Aerate the WORT!!!! was an early one from John Palmer’s Book on Home Brewing, but even he eventually agreed that it is a myth for home brewing. We yelled it at each other early on, so it became a habit, and was good fun later. That being said, there is a good following for low oxygen brewing…',
  'Regardless of YOUR Brew level, you may have at least that one manual valve on the outlet of a Pot. We will start there for all levels.'];
// Plan page 2c, every brewer, after Pumps are Better (OakBarn Brewery, 2026-11-29, his picture), his words, typos fixed (Both -> both); the voice
// commands as they are now (OakBarn Brewery, 2026-12-03: "We need the text to be updated with the correct voice commands")
export const PLAN_VALVES_PAGE = [
  'Although Skynet cannot move the valves for you, it can ask if you opened or closed the Valve. And if you go the Voice Route that is available with Skynet for MQTT, you can simply command Siri, Alexa, or Google Home with the “Done” or “Manual Valve Set” voice command to confirm you did it, once the real valve is turned. Or use your own words, set in an Alexa Routine (Help: MQTT and Voice).',
  'You may find it useful and if you save a brew only once, you can thank me later.',
  'You can add both Butterfly or Ball valves. They both act the same and nothing moves them, just the look on the computer screen.',
  'Load your Vessel(s)'];
// the Manual Valves on the vessels (OakBarn Brewery, 2026-11-29: "Choices are Manual Butterfly, Manual Butterfly with Elbow, Manual Ball
// Valve, Manual Ball Valve with Elbow, and the separate Check Box for QD"): the Build Tab pot builder's keys (vesselpot.js POT_VALVES)
// (OakBarn Brewery, 2026-12-03: "Elbow with ...": the Elbow on the IP, the valve after it, up and down)
export const MANUAL_VALVES = [['bfly', 'Manual Butterfly'], ['bflyElbow', 'Manual Butterfly with Elbow'], ['elbowBfly', 'Elbow with Manual Butterfly'], ['mball', 'Manual Ball Valve'], ['mballElbow', 'Manual Ball Valve with Elbow'],
  ['elbowMball', 'Elbow with Manual Ball Valve'],
  // (OakBarn Brewery, 2026-11-29: "Also add None"): no valve there, the opening left open (a Motorized Valve is added on the Build Tab);
  // called Open IP (OakBarn Brewery, 2026-12-05: "None becomes Open IP")
  ['none', 'Open IP']];
// what runs the Brain (the Setup Interview's Your Brain page)
// his words on the Your Brain page (OakBarn Brewery, 2026-11-30, his 5.17 picture; typos corrected)
export const BRAIN_PAGE = [
  'Skynet\'s Brain presently resides on this computer. Skynet\'s "Brain" can stay right here if you desire or can be moved later to a Pi or a different computer.',
  'The reason to move it off a Computer is for Remote Access and being awake. If you are fermenting and left for a trip out of town and took your laptop where the Brain resides, how is anything running the Fermentation? Nothing, because your "Brain" is with you. Even if you left the "Brain" on a computer at home, did you leave it running and set not to sleep? A Pi is a good choice because it just sits there and does not sleep. You do not pack it with you. Someone is not likely to turn it off.',
  'If your Pi is not set up, the "Brain" is fine right here. You can move the Brain anytime, but best when nothing is being done by the "Brain". If you only intend for Skynet to help on a Brew Day, and are not too worried about Remote Access (which you would have as long as this computer was on and connected to the internet), having the "Brain" here is a "No Brainer!"'];
// the blue pop-up when the Raspberry Pi is ticked (OakBarn Brewery, 2026-11-30: "Blue Pop up if user chooses PI about a Good Choice")
export const BRAIN_PI_POP = { title: 'A Raspberry Pi: a Good Choice', lines: ['A Pi just sits there and does not sleep, so your "Brain" keeps running your Fermentation while you are away.',
  'A Hydrometer can connect to the Raspberry Pi.', 'The "Brain" stays on this computer for now. At the end of the Interview, Skynet shows how to move it to your Pi.'] };
// the last page with the Raspberry Pi ticked (OakBarn Brewery, 2026-11-30: "at the end of the Interview instructions on how to move the
// 'Brain' from this computer to the Pi"): ☰ Menu > Move Brain (Help 119), the Pi set up first (Help 204)
export const BRAIN_MOVE_PAGE = [
  'Your "Brain" is still on this computer, and it is fine right here until your Pi is ready. Move it when nothing is being done by the "Brain" (no Brew Day or Fermentation running).',
  { ordered: true, list: ['Set up the Pi as a Brain: ? Help > Set Up a Pi Brain. Do the Admin setup on it.',
    'On this computer: ☰ Menu > Move Brain. Type a Move password twice and click ⬇ Make a Brain Move file. It goes to the Downloads folder.',
    'Open ☰ Menu > Move Brain on the Pi (from this computer, type the Pi\'s address, for example http://skynet-pi:8080). Pick the file, type the Move password, click ⬆ Bring in the file, then 🚚 Move in now.',
    'After about 15 seconds, reload the page and sign in with this computer\'s user name and password.',
    'On the Pi: change the USB ports to the Pi\'s names.'] },
  'More in Help: Move Brain.'];
export const BRAIN_KINDS = [['computer', 'Computer'], ['pi', 'Raspberry Pi']];
// how a Manual Valve's end is connected to the Manifold (OakBarn Brewery, 2026-11-30, his Manual Valves picture: "Choose how connected to
// the Manifold"): its own answer, <id>Conn; '' is Choose (not picked yet: Next ▶ waits). A Hose with Quick Disconnects puts a QD on its end
// a Hose or Pipe to connect to Manifold: a short hose or pipe on the valve's end, its far end open, joined on the Build Tab (OakBarn
// Brewery, 2026-12-03, his 6.14 picture: "Add Pipe or hose and leave the outlet as open IP Ready to connect in Build Tab")
// renamed Connected (OakBarn Brewery, 2026-12-04, his 6.14 picture with the Sample Manifold: "Hose Connected to Manifold")
export const VALVE_CONNS = [['qd', 'Hose with Quick Disconnects'], ['hose', 'Hose Connected to Manifold'], ['pipe', 'Pipe Connected to Manifold'], ['open', 'Leave as Open IP']];
export const valveConnOf = (bd, id) => { const c = bd?.[id + 'Conn']; return VALVE_CONNS.some(([k]) => k === c) ? c : ''; };
// a vessel's openings that can have one: [key in the answers, words, the pot's field]
export const VALVE_OPENINGS = [['Outlet', 'Drain', 'outlet'], ['Tangential', 'Tangential Inlet', 'tangential']];
// the vessel's short name in the questions: its use, as on the Build Tab (BK, HLT, MLT), else Vessel n
const valveWho = (a, v) => { const u = useWords(a, v);
  return v === 'vessel' ? 'Your vessel' : `Vessel ${v.slice(1)}${u ? ` (${u})` : ''}`; };
// the Manual Valves of a vessel, all on one page (OakBarn Brewery, 2026-12-03, his 6.14 picture: "Do all the Manual Valves on a Vessel on One
// Dialog. If a IP is not added earlier, it gets the Do Not Enter. If None is selected Pop up the Red Dialog warning"): one row each for its
// Outlet, Tangential Inlet, Sparge Return and Steam Slayer, a valve drop down and its Connection to Manifold. [key in the answers, words,
// the pot's field (where it is), the pot's valve field, the valves]. A row's answers: <v><key>Valve and <v><key>ValveConn; '' is as on the
// vessel's box (a Motorized one, set there). The Steam Slayer's valve (on its cold water) is kept, not built yet
export const SPARGE_VALVES = [['mball', 'Manual Ball Valve'], ['elbowMball', 'Elbow with Manual Ball Valve'], ['none', 'Open IP']];
// the Steam Slayer row's choices by its IP size (OakBarn Brewery, 2026-12-04, his Steam Slayer picture: "if IP = 2.0 TC" / "if IP = 1.5 TC";
// "None is Ok on a High IP"); its first is the vessel's own Steam Slayer
// the same words as the vessel box's 12A. Steam Slayer IP (OakBarn Brewery, 2026-12-06), without its IP size
// only the Steam Slayer itself (OakBarn Brewery, 2026-12-06: "On DDLBs take out Elbow with Steam Slayer and just have Steam Slayer and
// Reducer 1.5 Steam Slayer")
export const STEAM_CHOICES = { '2.0': [['rSlayer', 'Reducer 1.5 Steam Slayer']], '1.5': [['slayer', 'Steam Slayer']] };
export const steamChoicesOf = w => STEAM_CHOICES[w?.steamIp === '2.0' ? '2.0' : '1.5'];
// what is on the Steam Slayer's IP: the Steam row's answer when it fits the IP size, else the Steam Slayer (with its Reducer on a 2.0 TC IP,
// or as the vessel's box Reducer says on an older answer)
export const steamFitOf = (w, x) => { const l = steamChoicesOf(w); return l.some(([k]) => k === x) ? x : l[0][0]; };
export const VALVE_PLACES = [['Outlet', 'Drain', 'outlet', 'outletValve', MANUAL_VALVES], ['Tangential', 'Tangential Inlet', 'tangential', 'tangentialValve', MANUAL_VALVES],
  ['Sparge', 'Sparge Return', 'sparge', 'spargeShut', SPARGE_VALVES], ['Steam', 'Steam Slayer', 'steam', null, MANUAL_VALVES]];
// a vessel's rows: on (the vessel has it; not: ⛔), its answer ids, and the valve it starts on
export function valveRowsOf(a, v, defaults = null) {
  const bare = { ...a }; for (const [k] of VALVE_PLACES) delete bare[`${v}${k}Valve`];
  const w = interviewPot(bare, v);
  return VALVE_PLACES.map(([k, words, field, vf, choices]) => { const id = `${v}${k}Valve`, d = defaults?.[id] ?? defaults?.[`hsv${k}Valve`]; let b = vf ? w[vf] : '';
    if (k === 'Steam') { choices = steamChoicesOf(w); b = choices[0][0]; }      // the Steam Slayer's own list, by its IP size
    return { key: k, words, field, vf, choices, id, conn: id + 'Conn', on: !!w[field] && w[field] !== 'none', box: b,
      start: choices.some(([x]) => x === d) ? d : choices.some(([x]) => x === b) ? b : '' }; });
}
// the valve on a row now: its answer, else the vessel box's
export const rowValveOf = (a, r) => { const x = a?.[r.id]; return x && (r.key !== 'Steam' || r.choices.some(([k]) => k === x)) ? x : r.box || ''; };
// Next ▶ waits until each row with a valve has its Connection to Manifold chosen
export const valvesConnMissing = (a, v) => valveRowsOf(a, v).some(r => r.on && rowValveOf(a, r) && rowValveOf(a, r) !== 'none' && !VALVE_CONNS.some(([k]) => k === a[r.conn]));
// the rows set to None: the red warning (his words)
// a Sparge Return or Steam Slayer is a High IP: None is fine there, no warning (OakBarn Brewery, 2026-12-04: "None is Ok on a High IP")
export const valvesNone = (a, v) => valveRowsOf(a, v).filter(r => r.on && (rowValveOf(a, r) || 'none') === 'none' && !['Sparge', 'Steam'].includes(r.key));
// his words (OakBarn Brewery, 2026-12-10): "the Open IP must be fixed or Skynet will think the vessel is pouring out its contents on the brewery floor"
export const VALVE_NONE_WARN = words => `Open IP on the ${words}: it must be fixed, or Skynet will think the vessel is pouring out its contents on the brewery floor.`;
// the vessel's box page: the same red warning, only for an Outlet or a Tangential Inlet on the vessel with its valve None; a Sparge Return
// can be open and a Steam Slayer gets its own fittings (OakBarn Brewery, 2026-12-03, his 4.19 picture: "the Outlet is on the vessel, it
// needs something other than None, For the Outlet Valve, The same with a Tangential Inlet, warning if none. The steam slayer get a steam
// slayer and a Sparge Return can be open")
export const BOX_NONE_PLACES = ['Outlet', 'Tangential'];
export const boxValvesNone = w => VALVE_PLACES.filter(([k, , field, vf]) => BOX_NONE_PLACES.includes(k) && w?.[field] && w[field] !== 'none' && (!w[vf] || w[vf] === 'none')).map(([, words]) => words);      // Choose is an Open IP too (Rule 2.80 picture)
export const VALVE_PAGES = ['vessel', ...VESSEL_NUMS.map(n => `v${n}`)].map(v => ({
  id: `${v}Valves`, step: 'Interface', kind: 'valves', vessel: v, save: 'defaults', when: { automation: ['newiot', 'knowiot'] },
  // shown for a vessel with no Outlet or Inlet at all too, its rows ⛔ (OakBarn Brewery, 2026-12-04: "draw all the combinations, including a Pot
  // with no outlets at all"; no auto skip)
  show: a => buildTargets(a).includes(v) && !aioTemplateOf(a, v),
  head: a => `Manual Valves: ${valveWho(a, v)}`, ask: a => `Which Manual Valves are on ${valveWho(a, v).replace(/^Your/, 'your')}?`,
  // confirm the valves: they may have been set on the vessel's box already; if not, this is an easy way to set them (OakBarn Brewery, 2026-11-30)
  why: 'Confirm the valves: they may already be set on the vessel\'s box, earlier in the Brewery step; if not, this is an easy way to set them. Pick the one you have on each, and choose how it is connected to the Manifold. A place the vessel does not have shows ⛔.',
  start: () => true }));
export const AUTOMATION_BRANCHES = AUTOMATION_KINDS.map(([k]) => k).filter(k => k !== 'none');
// the choices 6.1 shows (OakBarn Brewery, 2027-01-01, his 6.1 picture: "No Automation, this is skipped"): the Automation Tick Box on
// 3.1 decides No Automation now, so 6.1 only shows when it is ticked and offers the other three
export const AUTOMATION_PICKS = AUTOMATION_KINDS.filter(([k]) => k !== 'none');
// the branches (OakBarn Brewery, 2026-11-28): "New to IoT: Read Me File and then Plan File"; "Know IoT: Plan"; "Wired Brewery: How many
// interfaces"; "all IoT get to how many interfaces eventually"; "Just wired gets to skip earlier interview"
// ---- New to IoT Arduino: the Read Me (OakBarn Brewery, 2026-11-29, his "Introduction to Arduino" document: "Break this into dialogs
// for a novice IoT part of the Setup Interview"). His words, typos fixed; { } in his document is an instruction (the electrical caveat
// is Rule 6.20's warning). Each page is one dialog, short enough to fit the screen with no scroll. A page's body: a string is a
// paragraph; { list } bullets; { table } a table (first row the heading); { code } a code box; { happy } his "Don't Worry, Be Happy!"
// line in big words; { warn } the red electrical warning; { img } one of his pictures (his own art, made with Adobe Firefly), put where
// its subject is first named (OakBarn Brewery, 2026-11-29: "insert these pictures when the first time the subject is mentioned and have
// the daisy chain at the end"); wide: the Daisy Chain picture, drawn wider; { confused } an "I do not understand!" line with the
// embarrassed smiley in front (Skynet's own drawing, help_pictures/iot/Embarrassed.svg; OakBarn Brewery, 2026-11-29: "thats a good one")
export const IOT_DIALOGS = [
  { head: 'Introduction to Arduino', body: [
    { img: 'help_pictures/iot/Arduino_Board.jpg', alt: 'An Arduino board' },
    'Arduino is an open-source electronics platform used to build interactive projects with simple hardware and code. An Arduino board reads inputs, such as buttons, sensors, or light levels, and controls outputs like LEDs, motors, displays, and speakers.',
    { table: [['What you need', 'Purpose'], ['Arduino Uno or compatible board', 'Runs your program'], ['USB cable', 'Connects the board to a computer'], ['Arduino IDE', 'Software for writing and uploading code'],
      ['Breadboard and jumper wires', 'Build temporary circuits'], ['LED and 220–330 Ω resistor', 'First output project'], ['Pushbutton or sensor', 'First input project']] },
    'Core concepts',
    { list: ['Sketch: An Arduino program.', 'Pin: A connection point on the board.', 'Digital input/output: Reads or writes HIGH / LOW values.', 'Analog input: Reads varying voltages, usually as values from 0 to 1023.',
      'PWM output: Simulates variable output strength, useful for dimming LEDs or controlling motor speed.'] },
    'Every sketch has two main functions:',
    { code: 'void setup() {\n  // Runs once when the board starts\n}\nvoid loop() {\n  // Runs repeatedly\n}' }] },
  { head: 'OK. You lost me!', body: [
    { confused: 'I do not understand this at all!' }, { happy: 'Don’t Worry, Be Happy!' },
    'All of the above are true but the Key points are the Core concepts. But that still is so much jargon.',
    { list: ['Sketch: An Arduino program.'] },
    { img: 'help_pictures/iot/Human_Machine.jpg', alt: 'Half man, half machine' },
    'Skynet does this all in the background. It is the HMI (Human Machine Interface) that allows you to interact with an Arduino.',
    { list: ['Pin: A connection point on the board.'] },
    'Pins/Ports are words used almost interchangeably on an Arduino. On an Arduino board there are places where wires can be connected. These wires run to the physical things like your motorized valves, pumps, heating element, and thermometers (and any other hardware you can use with the Arduino). The Pins/Ports are quite a bit more complicated than this and we will get into some details later about wiring an Arduino and Pin/Port Assignments, but one thing to remember is that a Pin/Port can only control one thing or receive data. Once it is used, it cannot be reused.',
    { happy: 'But Don’t Worry, Be Happy!' }, 'Skynet will not let you assign a Port to more than one piece of hardware. More on this later.'] },
  { head: 'Digital input/output', body: [
    { list: ['Digital input/output: Reads or writes HIGH / LOW values.'] },
    'These are simply control Protocols. A protocol can be thought of as a method of doing something. Your phone has 2 protocols to connect to the internet: 1. Data 2. WiFi. How do you heat soup? 3 protocols off the top of my head: 1. Stove Top 2. Microwave 3. Oven.',
    'Arduinos have 2 Protocols: 1. Active High 2. Active Low. What does that have to do with heating soup?',
    'You could set up an Arduino to heat your soup (and Skynet could automate it). If you had a Hot Plate with Your Soup in a Bowl, and the Hot Plate was plugged into an Electrical Outlet that the Arduino controlled, you could command the Hot Plate to turn on.',
    'There is a TRIGGER signal from the Arduino to the electrical outlet to turn on. That trigger comes in 2 Protocols:',
    { list: ['Active High: a small voltage (3.3 or 5 VDC) trigger is sent when the Pin/Port is commanded On.',
      'Active Low: there is no voltage on the Triggered device. Basically when off it is on. Who is on first? Basically when Active Low a small DC Voltage trigger is sent when the Pin/Port is off, and no voltage when On.'] },
    'It is much easier to understand the Active High and I would suggest using that unless you delve deeper into the Arduino world later and want to use Active Low, which is available in Skynet.',
    'This is a very simplistic explanation and it is more complex, but the general thought is here. We will get into wiring details later.'] },
  { head: 'Analog input and PWM output', body: [
    { list: ['Analog input: Reads varying voltages, usually as values from 0 to 1023.'] },
    'An Analog Input is another protocol and generally used to read things like temperatures and other sensors. It can also do pseudo PWM as an output.',
    { list: ['PWM output: Simulates variable output strength, useful for dimming LEDs or controlling motor speed.'] },
    'In Brewing this can be useful for controlling a Proportional Motorized Valve.'] },
  { head: 'OK. I am still totally confused!', body: [
    { happy: 'Don’t Worry. Be Happy!' },
    'In Skynet you are provided with a list of items that are available for purchase in the real world from many sources. You simply choose the type of device such as a One Wire Temperature Probe (likely listed as the Type You purchased), and Skynet will provide you with a list of available Appropriate Pins/Ports. Just think of it as buying a specific toy (like a One Wire Probe), then the seller presents you with the option to buy a battery. He only will give a choice of batteries that will work for that toy and not all battery types. The choice is easy.',
    'Note: Maybe a bad example as a One Wire Probe does not have a battery! But if you knew that, you are further along than a total novice.'] },
  { head: 'One limitation of Arduino Interfaces', body: [
    'They have a set amount of Pins/Ports (GPIO).',
    { table: [['Board', 'Digital GPIO', 'Analog inputs', 'PWM-capable pins', 'Logic level'], ['UNO R3 / UNO R4', '14', '6', '6', '5 V'], ['Nano (classic)', '14', '8', '6', '5 V'],
      ['Nano Every', '14', '8', '5', '5 V'], ['Mega 2560', '54', '16', '15', '5 V'], ['Due', '54', '12', '12', '3.3 V'], ['Leonardo / Micro', '20', '12', '7', '5 V'],
      ['Nano 33 BLE / BLE Sense', '14', '8', '14', '3.3 V'], ['Nano RP2040 Connect', '20', '8', '20*', '3.3 V'], ['GIGA R1 WiFi', '76*', '12', '12', '3.3 V']] },
    '*Some pins have board-specific limitations.'] },
  { head: 'Which board to get', body: [
    { confused: 'I still do not understand!' }, { happy: 'Don’t Worry! Be Happy!' },
    'Get a Mega 2560 as it has enough Pins/Ports to run a sophisticated Brewery and can easily grow as you grow in automation. Other lesser boards could work and the Mega could be overkill, but better to have too much rather than too little. And if you really grow, additional Boards can be attached.',
    { img: 'help_pictures/iot/Brain.jpg', alt: 'The Brain' },
    'Another board you might want is a Pi 4 or 5 or the “Brain”. The “Brain” can reside on a computer, but the “Brain” Pi is the way the program likes to eat. Having a Pi allows Skynet to work with Hydrometers like the Tilt or iSpindels (and others).'] },
  { head: 'Your Plan, and a word on wiring', body: [
    'But that brings up another quick thought for YOU! After reading this, you will be asked to complete a Plan interview. It basically asks YOU what you have now for YOUR brewery or future additional equipment or YOUR wish list.',
    { img: 'help_pictures/iot/Pump_Outlet.jpg', alt: 'A pump plugged into a wall outlet' },
    'And remember from above, wiring is more complex. As a general rule, the Arduino on its own does not have enough power to do anything other than send a small trigger signal. As an example, a Brew Pump uses normal 110 VAC power. It is simply plugged into a normal GFCI protected wall outlet.',
    { warn: '⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.' },
    { img: 'help_pictures/iot/SSR.jpg', alt: 'A Solid State Relay (SSR)' },
    'A device like an SSR (Solid State Relay) is needed. You can read about them on the Web, but you need an AC Type (there are AC and DC Types) since the Pump is 110 volts AC power. The SSR acts as an automatic switch that turns on when it gets the Trigger Signal from Skynet (via the Arduino Interface) because YOU told the “Brain” to turn on the Pump (and with Skynet you can simply say Turn on the Pump with Siri, Google Home or Alexa as an option).'] },
  { head: 'The Daisy Chain', body: [
    { confused: 'I still do not understand!' }, { happy: 'Don’t Worry! Be Happy!' },
    'The Good news is that you do not need to have much knowledge about an Arduino, its Pins/Ports, SSRs or how to program the Arduino IDE. Just have a Plan and a little primer on wiring a bit later.',
    { img: 'help_pictures/Pump_Daisy_Chain.png', alt: 'The Daisy Chain: Brain, Arduino, SSR, Pump', wide: true }] }];
// How many Interfaces: a whole number 0 to 9 (null: not a good one) (OakBarn Brewery, 2026-12-04, his 6.18 picture: "from zero to 9")
export const INTERFACES_MIN = 0, INTERFACES_MAX = 9;
export const interfaceCountOf = v => { const t = String(v ?? '').trim(), n = Number(t); return t !== '' && Number.isInteger(n) && n >= INTERFACES_MIN && n <= INTERFACES_MAX ? n : null; };
// each Interface set up the same as Add Interface in a Schema (OakBarn Brewery, 2026-11-28: "Yes the Boards need to be set up like
// adding a board in a schema"): its Name, Interface ID (empty: Skynet suggests one), the Board, the Connection (the Board's choices),
// and its USB Port or Network address. Kept in the answers (brewDefaults.ifaceN); made in the Schema when the brewery is built.
export const IFACE_START = () => ({ name: '', id: '', board: 'mega', connection: 'serial', port: '', host: '' });
export function ifaceClean(v) {
  const o = { ...IFACE_START(), ...(v && typeof v === 'object' ? v : {}) };
  for (const k of ['name', 'id', 'port', 'host']) o[k] = String(o[k] ?? '').trim();
  if (!BOARDS.some(([b]) => b === o.board)) o.board = 'mega';
  if (!connChoices(o.board).some(([c]) => c === o.connection)) o.connection = connChoices(o.board)[0][0];
  if (o.connection === 'serial') o.host = ''; else o.port = '';
  o.id = o.id.toUpperCase();
  if (shieldOf(o) === UNISHIELD) o.shield = UNISHIELD; else delete o.shield;      // a BruControl MEGA UniShield (Rule 6.47)
  if (!moduleOf(o)) delete o.module;      // an ESP32's module, WROOM or WROVER (the Importer's file or the Interface dialog)
  return o;
}
export const ifaceWords = v => { const o = ifaceClean(v); if (!o.name) return '(not set up)';
  return `${o.name}${o.id ? ` (${o.id})` : ''}: ${BOARDS.find(([b]) => b === o.board)?.[1] || o.board}${shieldOf(o) ? ` on a ${shieldName(o)}` : ''}, ${connChoices(o.board).find(([c]) => c === o.connection)?.[1] || o.connection}${o.port ? `, USB Port ${o.port}` : o.host ? `, ${o.host}` : ''}`; };
export const INTERFACES_WORDS = ['YOU set the number and types of Interfaces you want from zero to 9. Some Brewers might just want a very limited interface and not doing a lot of automation. In that case a board like an ESP32 may be all they want or need. On the other hand, OakBarn Brewery uses an ESP32 (for Tilt Hydrometers) and two Mega 2560 as the brewery has a lot to control with a motorized manifold with 22 ball valves that need two Ports each. Just for the valves is 44 Ports. Crazy I know, but once you have the automations bug.....',
  'You can grow and what you do today can be added to tomorrow (or later this afternoon if that package arrived...) Skynet is designed so that you can grow Skynet if you upgrade your Brewery. You are in Control, not Skynet.'];
export const IFACE_NUMS = Array.from({ length: INTERFACES_MAX }, (_, i) => i + 1);

// ---- Ports: every Device matched to an Interface Port (OakBarn Brewery, 2026-11-28: "after the Vessel and Interface are set up, need
// to match all vessel, devices etc to an interface Port. then Build the vessels"; "do port matching first"; "In a build it does it one at
// a time. I suggest a list of non matched Devices and a button to set and bring up the same Dialog but save only goes back to the list as
// saved so you can do the next one. After all are saved on the list, then save all to the Build tab"). After the Interfaces, one page
// lists every Device the vessels and fermentors need; ⚙ Set opens the same Add Device dialog as a build (Interface, Port, Tab, Name),
// and its save only puts it back on the list, Saved. Once all are saved, the Build Tab (the last step, to come) makes them.
// The Interfaces set up so far (named), each cleaned
export const ifacesOf = a => { const ic = interfaceCountOf(a?.interfaceCount); return !ic || !AUTOMATION_BRANCHES.includes(automationOf(a)) ? []
  : IFACE_NUMS.slice(0, ic).map(i => ifaceClean(a?.[`iface${i}`])).filter(o => o.name); };
// The Gas Burner (Rule 6.49, public/gasburner.js): its Gas Valve Types, its powers and its 10B. Igniter list (Integrated in it, a tick
// choice, never a follow-up question), the same words as the Build Tab
export { GAS_VALVE_TYPES, GAS_VALVE_POWER };
// a 10B. Igniter with no Igniter on a Port: a Pilot (it stays lit), Hand Lit, Integrated (it lights itself). Only an Electronic igniter has one
export const HAND_LIT = 'hand';
// lit by hand, no Igniter on a Port (✋ Lit by Hand on Match each Device to a Port): Pilot (No Safety) and Hand Lit (No Safety)
export const HAND_LITS = [HAND_LIT, 'pilot'];
export const igniterOnPort = k => ['elec', 'elecCut'].includes(ignitionKey(k));
// the 10B. Igniter picks: every one is a pick (OakBarn Brewery, 2026-12-18: "If 10 = gas Burner 10A and 10B mandatory")
export const IGNITER_PICKS = IGNITER_10B.map(([k]) => k);
// the burner's picture by its 10B. Igniter (a Pilot burner shows its pilot, Integrated its own ignition)
export const burnerPicsOfBox = k => burnerPicsOf({ burnerKind: ignitionKey(k) === INTEGRATED ? 'integrated' : 'separate', ignition: ignitionKey(k) });
// what each Device is: kind (element, probe, valve, relay) and its words
// heats Skynet can run once ticked: plugged in through a relay or SSR, or gas through a gas valve and an igniter
export const PLUG_HEATS = ['electricstove', 'hotplate'], GAS_HEATS = ['gasstove', 'turkeyfryer'];
export const PORT_DEVS = { pump: ['pump', 'Pump'], element: ['element', 'Heating Element'], element2: ['element', 'Additional Heating Element'], probe: ['probe', 'Temperature Probe'], contactor: ['relay', 'Contactor or Safety Relay'],
  burner: ['valve', 'Gas Burner'], igniter: ['relay', 'Igniter'], chamber: ['relay', 'Fermentation Chamber Cooling'], chamberHeat: ['relay', 'Fermentation Chamber Heat'], chamberProbe: ['probe', 'Fermentation Chamber Temperature Probe'], fermHeat: ['relay', 'Fermentor Heat'], peltier: ['relay', 'Peltier'], peltierHeat: ['relay', 'Peltier Heat'],
  glycol: ['valve', 'Glycol Valve'], spargeProbe: ['probe', 'Sparge Return Temperature Probe'],
  spargeValve: ['valve', 'Sparge Return Motorized Ball Valve'], steamValve: ['valve', 'Steam Slayer Motorized Ball Valve'],
  outletValve: ['valve', 'Outlet Motorized Ball Valve'], tangentialValve: ['valve', 'Tangential Inlet Motorized Ball Valve'] };
// a Motorized valve on a vessel's opening (Outlet, Tangential Inlet, an Additional IP): its row's key (an Additional IP's: x<place>Valve) and
// words, Ball or Butterfly as picked, named for the opening it is on (OakBarn Brewery, 2026-12-22: his HLT Tangential "Motorized Ball Valve
// with Elbow" had no row, so nothing was built; "Any Device.")
export const openingValveKey = k => k === 'outlet' ? 'outletValve' : k === 'tangential' ? 'tangentialValve' : `${k}Valve`;
export const isOpeningValve = k => /^(outlet|tangential|x\w+)Valve$/.test(String(k || ''));
const motorWords = f => /bfly/i.test(String(f || '')) ? 'Motorized Butterfly Valve' : 'Motorized Ball Valve';
// whose Devices: the one vessel, Vessels 1 to 6, Fermentors 1 to 9
export const PORT_TARGETS = ['vessel', ...VESSEL_NUMS.map(n => `v${n}`), ...PUMP_NUMS.map(n => `p${n}`), ...Array.from({ length: FERMENTORS_MAX }, (_, i) => `f${i + 1}`)];
export const targetWords = t => t === 'vessel' ? 'Your vessel' : t[0] === 'f' ? `Fermentor ${t.slice(1)}` : t[0] === 'p' ? `Pump ${t.slice(1)}` : `Vessel ${t.slice(1)}`;
// the Devices of one vessel or fermentor that need a Port, in order: [key, kind, words]
function portNeedsAny(a, t) {
  const out = [], put = k => { if (!out.some(([x]) => x === k)) out.push([k, ...PORT_DEVS[k]]); };
  // a pump of the Manifold Interview: the pump itself (its Add Pump box, as on the Build Tab)
  // (No Automation: no Ports, so no pumps on the list)
  // a Manual one (2026-11-30) has no Port: it is placed as a Manual Pump Widget when the brewery is built
  if (t[0] === 'p') { if (automationOf(a) !== 'none' && pumpTotalOf(a?.pumpTotal) >= +t.slice(1) && !isManualType(pumpTypeOf(a, t.slice(1)))) put('pump'); return out; }
  if (t[0] === 'f') {
    const n = +t.slice(1); if (!(fermentorCountOf(a?.fermentorCount) >= n)) return out;
    const c = a?.[`f${n}Cool`]; if (!coolsFor(a?.[`f${n}Type`]).some(([k]) => k === c)) return out;
    // not under Skynet Control (a Peltier or Fermentation Chamber on External Control too): a Manual control Widget on the Fermentor Tab,
    // never a Device, so not on this list (2026-12-04; OakBarn Brewery, 2026-12-06, his Peltier picture: "This is not a device but a widget.
    // All control is external and Skynet does not need to know. It should not even show on the Interface Page")
    if (c !== 'none' && !fermSkyOn(a, n)) { /* Manual */ }
    // a Peltier saved with External Control not ticked heats and cools: Peltier Cool and Peltier Heat, two Ports
    // its Method of Control (2026-12-07): Dead Band (2 Ports) adds the Heat Port, on the same one probe ("just adjust for the single probe")
    else if (c === 'peltier') { if (fermDeadBand(a, n)) out.push(['peltier', 'relay', 'Peltier Cool'], ['peltierHeat', ...PORT_DEVS.peltierHeat]); else put('peltier'); }
    // a Fermentation Chamber: its Cooling, its Heat with Dead Band, its own probe when its Chamber Temperature is a probe type (2026-12-06)
    else if (c === 'chamber') { put('chamber'); if (fermDeadBand(a, n)) put('chamberHeat'); if (chamberProbeOf(a, n) === CHAMBER_OWN) put('chamberProbe'); }
    else if (c === 'glycolcoil' || c === 'glycoljacket') { put('glycol'); if (fermDeadBand(a, n)) put('fermHeat'); } else return out;
    if (TEMP_READ(fermTempOf(a, n))) put('probe');      // only a probe Skynet reads has a Port (2026-12-06)
    return out;
  }
  const one = t === 'vessel', n = one ? 1 : +t.slice(1), count = vesselCountOf(a?.vesselCount);
  if (one ? count !== 1 : !(count >= 2 && count >= n)) return out;
  const heat = a?.[one ? 'vesselHeat' : `v${n}Heat`], parts = a?.[one ? 'vesselParts' : `v${n}Parts`] || {}, adds = ONE_VESSEL_HEATS[heat]?.adds || [];
  // an All in One among several: under Skynet Control its heater and probe on Ports, as one All in One (Controllable); else no Port
  if (heat === 'aio') { if (heatSkyOn(a, one ? 'vessel' : `v${n}`, heat)) { put('element'); put('probe'); } return out; }
  // Skynet Control? (2026-12-04): ticked, its heat gets Ports (a stove top or hot plate on a relay or SSR; a gas stove or turkey fryer
  // a gas valve and igniter); unticked, a Manual control on the Tab, no Port
  const sky = heatSkyOn(a, one ? 'vessel' : `v${n}`, heat);
  if (sky && (adds.includes('element') || PLUG_HEATS.includes(heat))) put('element');
  // the Igniter is its own Device only with a Gas Solenoid or Motorized Gas Ball Valve; a Standing Pilot or Electronic Ignition valve lights
  // itself (OakBarn Brewery, 2026-12-04, his Type of Gas Valve picture: "Ignition is separate device" for those two only)
  // 10B. Igniter Pilot Light (No Safety) is lit by hand (✋ Lit by Hand, OakBarn Brewery, 2026-12-17: "What about a manual no safety pilot"): no Igniter
  // Device, no Port; the Burner Lit? Alarm asks the brewer to light it
  const box = a?.[t + 'Box'] || {};
  if (sky && (adds.includes('burner') || GAS_HEATS.includes(heat))) { put('burner'); const ig = box.igniter ?? (() => { try { return interviewPot(a, t).igniter; } catch { return ''; } })(); if (!ig || igniterOnPort(ig)) put('igniter'); }      // only an Electronic igniter is on a Port (Rule 6.49); not picked yet: its row shows
  if (sky && parts.element2) put('element2');
  if (out.some(([k]) => k === 'element') && safetyOn(a, one ? 'vessel' : `v${n}`, heat)) put('contactor');      // its Contactor or Safety Relay, after its heaters (Rule 6.63)
  // only an Electronic probe is read by Skynet: an Analog Gauge or an External Temperature has no Device and no Port (2026-12-06)
  if (adds.includes('probe') || parts.probe) { let tk = 'electronic'; try { tk = interviewPot(a, t).tempKind; } catch { } if (TEMP_READ(tk) || (adds.includes('probe') && !['analog', 'external'].includes(tk) && box.tempKind !== 'none')) put('probe'); }      // ✋ No Probe: Temperature None (2026-12-17)
  // the Temperature Probe in the Sparge Return's Tee (OakBarn Brewery, 2026-12-06, his 4.12 picture: "Needed to be added to the Interface
  // portion to set port")
  try { const w = interviewPot(a, t); if (w.sparge && w.sparge !== 'none' && spargeTeeProbe(w.spargeTee)) put('spargeProbe');
    // a Motorized Ball Valve on the Sparge Return (11A) needs its Port too (2026-12-06: built in its chain on the Build Tab)
    if (w.sparge && w.sparge !== 'none' && /motor/i.test(w.spargeShut || '')) put('spargeValve');
    // (a Steam Slayer has no valve of its own on its IP: 12A. is only the Steam Slayer, or its Reducer and the Steam Slayer, 2026-12-06)
    // a Motorized valve on the Outlet, the Tangential Inlet or an Additional IP (2026-12-22): each its own row
    for (const p of potSpots(w)) { const f = p.part === 'outlet' ? w.outletValve : p.part === 'tangential' ? w.tangentialValve : p.part === 'extra' ? w.extraFits?.[p.key.slice(1)] : null;
      if (potFitMotor(f)) out.push([openingValveKey(p.key), 'valve', `${p.name} ${motorWords(f)}`]); } } catch { }
  return out;
}
// a vessel's or fermentor's Temperature first, then its heating or cooling (OakBarn Brewery, 2026-12-06, his 6.13 picture: "Change the
// Order so Temperature before Heating or Cooling of same vessel")
const TEMP_FIRST = ['probe', 'chamberProbe'];
// more Temperature Probes made with ➕ Create new Temperature Probe in a Heating Element's Temperature Probe list (OakBarn Brewery,
// 2026-12-07, his Heating Element picture: "This should be a list of Available Ported Gauges and a create new"): each one saved is on
// the list as Temperature Probe 2, 3 ..., right after its vessel's own probe (kept in devicePorts as <t>_probe2 ...)
export const extraProbesOf = (a, t) => Object.keys(a?.devicePorts || {}).map(id => id.match(new RegExp(`^${t}_probe(\\d+)$`))?.[1]).filter(Boolean).map(Number).sort((x, y) => x - y);
export const nextExtraProbe = (a, t) => { const l = extraProbesOf(a, t); return Math.max(1, ...l) + 1; };
export const portNeeds = (a, t) => { const l = portNeedsAny(a, t); if (!l.length) return l;
  const more = t[0] === 'p' ? [] : extraProbesOf(a, t).map(n => [`probe${n}`, 'probe', `Temperature Probe ${n}`]);
  return [...TEMP_FIRST.flatMap(x => l.filter(([k]) => k === x)), ...more, ...l.filter(([k]) => !TEMP_FIRST.includes(k))]; };
// every Device on the list: { id (v1_element ...), t, k, kind, words, owner }
// a Device under Skynet Control that runs on a temperature waits for its probe: its ⚙ Set is locked (⛔) until that probe is saved
// (OakBarn Brewery, 2026-12-07, his Initial Build picture: "When there is a combination where a heating element or a glycol pump or
// something under Skynet control, the temperature must be set first before you can even open the controlled device dependent on a
// temperature probe"). A Chamber with its own probe waits for that one
export const PROBE_DEPENDS = ['element', 'element2', 'burner', 'peltier', 'peltierHeat', 'chamber', 'chamberHeat', 'glycol', 'fermHeat'];
export const probeFirst = (list, x) => { if (!PROBE_DEPENDS.includes(x?.k)) return null;
  const own = (x.k === 'chamber' || x.k === 'chamberHeat') && list.some(y => y.t === x.t && y.k === 'chamberProbe');
  return list.find(y => y.t === x.t && y.k === (own ? 'chamberProbe' : 'probe')) || null; };
// ---- Premade Brew Processes in the interview (OakBarn Brewery, 2026-12-08: "For the pre made ones, a way to assign the Interface Port to the
// place in the pre made process during the interview (on the same page as assigning the Interface Port now, with something to update the
// premade process. Also need to make the premade process part of the new build as an option prior to the interface")
// the steps, as lib/brewprocess.js MAJOR_STEPS (a test keeps them the same)
export const BREW_STEPS = [['PreBrew', 'PreBrew'], ['Heat_Strike', 'Heat Strike'], ['Strike', 'Strike'], ['Mash', 'Mash'], ['Boil', 'Boil'],
  ['Whirlpool_and_Chill', 'Whirlpool and Chill'], ['Chill', 'Chill'], ['Transfer_to_Fermentor', 'Transfer to Fermentor'], ['Clean', 'Clean']];
// No Ferment step (OakBarn Brewery, 2026-12-28: "I think that a Fermentation needs to be on its own. It can last a long time and a brewer
// could not brew again till it was over"): each fermentor runs its own Fermentation Schedule, started at the end of Transfer to Fermentor
// (Rule 16.20)
export const CHILL_PAIR = ['Whirlpool_and_Chill', 'Chill'];
// page 5.15, Standard Brew Day Processes (OakBarn Brewery, 2026-12-29, his 5.15 picture, spelling corrected): his words, and his table
// (a row per kind of brew, '' = not a step of that brew, WHIRLPOOL = the one a user may set; unticked to start, his words say to tick it:
// "It could be unticked but the text needs to say if you whirlpool, tick the Box")
export const STD_PROCS_WORDS = 'These are the standard Brew Day Process Steps for a normal brew day. The only one a user may set is the Whirlpool: if you whirlpool, tick the Whirlpool box. '
  + 'The Processes that a Brew Day will use are based upon the Recipe selected, created or imported in the PreBrew Process. They use logic trees based on the Recipe, '
  + 'your Manifold (built shortly, if you have one), and some of your answers and equipment. If you find that something is missing or you need to remove something, '
  + 'the Processes can be modified, as they are code. If you do modify the code, run it in Simulation mode first to see if the new modified Process does what you '
  + 'think you made it do before going live.';
export const WHIRLPOOL = 'Whirlpool';
export const STD_PROC_ROWS = [
  ['No Boil', ['PreBrew', 'Sanitize', 'Add', 'Mix', '', '', '', 'Transfer to Fermentor', 'Clean']],
  ['Extract', ['PreBrew', 'Heat Water', 'Add', 'Mix', 'Boil', WHIRLPOOL, 'Chill', 'Transfer to Fermentor', 'Clean']],
  ['Grain', ['PreBrew', 'Heat Strike', 'Strike', 'Mash', 'Boil', WHIRLPOOL, 'Chill', 'Transfer to Fermentor', 'Clean']]];
export const WHIRLPOOL_TIP = 'Tick it if you whirlpool: the Brew Day uses Whirlpool and Chill. Unticked: Chill alone.';
// every standard step, with the Whirlpool as picked (Whirlpool and Chill when ticked, Chill alone when not)
export const stdBrewSteps = whirl => BREW_STEPS.map(([k]) => k).filter(k => k !== (whirl ? 'Chill' : 'Whirlpool_and_Chill'));      // two ways to do the same job: a Brew Day uses one of them
export const brewStepsClean = v => Array.isArray(v) ? BREW_STEPS.map(([k]) => k).filter(k => v.includes(k)) : null;
// Skynet's picks to start: every step but Whirlpool and Chill (Chill does that job)
export const brewStepsStart = () => BREW_STEPS.map(([k]) => k).filter(k => k !== 'Whirlpool_and_Chill');
// the Premade Process Template a step uses: its 1 or 2 vessel one when there is one, from the list of Templates (lib/brewprocess.js)
export const brewTemplateOf = (a, key, templates = []) => { const n = vesselCountOf(a?.vesselCount), v = `Skynet_${key}_${n}_Vessel`;
  return (n === 1 || n === 2) && templates.some(t => t.step === key && t.name === v) ? v : `Skynet_${key}`; };
// the kind of Device on the Port list that can do each job (a job with none, a timer or the Fermentor control, is not asked here)
export const BREW_JOB_KIND = { HLT_Heater: 'element', HLT_Probe: 'probe', Mash_Heater: 'element', Mash_Probe: 'probe', Mash_Pump: 'pump',
  Boil_Heater: 'element', Boil_Probe: 'probe', Chill_Pump: 'pump', Wort_Probe: 'probe', Chill_Water: 'valve', Hop_Infuser_Valve: 'valve',
  Whirlpool_Pump: 'pump', Transfer_Pump: 'pump', Clean_Pump: 'pump' };
// a Gas Burner Valve is no water valve, but it is its vessel's heater (2026-12-24: HLT GAS Cntl on a Port, and the HLT heater job said "by hand")
export const brewJobFits = (job, x) => !!x && (x.k === 'burner' ? BREW_JOB_KIND[job] === 'element' : x.kind === BREW_JOB_KIND[job]);
// Skynet's pick for each job, from what each vessel is used for: { job: id on the Device list }
const useOfTarget = (a, t) => t === 'vessel' ? 'one' : a?.[t + 'Use'];
export function brewJobsAuto(a, list) {
  const o = {}, put = (j, x) => { if (x && !o[j] && brewJobFits(j, x)) o[j] = x.id; }, devOf = (t, k) => list.find(x => x.t === t && x.k === k);
  // a vessel job two or more vessels can do (two HLTs ...): no pick, so the brewer is asked which one (OakBarn Brewery, 2026-12-11: "If more
  // than a single vessel was an HLT, there could be a question for each instance"); brewJobsAuto(...).ask lists those jobs
  const fits = {}, may = (j, x) => { if (x && brewJobFits(j, x)) (fits[j] ??= new Set()).add(x.id); };
  for (const t of buildTargets(a)) {
    const u = useOfTarget(a, t), heat = devOf(t, 'element') || devOf(t, 'burner'), probe = devOf(t, 'probe');
    if (['hlt', 'bkhlt', 'one'].includes(u)) { may('HLT_Heater', heat); may('HLT_Probe', probe); }
    if (['mlt', 'one', 'aio'].includes(u)) { may('Mash_Heater', heat); may('Mash_Probe', probe); }
    if (['bk', 'bkhlt', 'one', 'aio'].includes(u)) { may('Boil_Heater', heat); may('Boil_Probe', probe); }
  }
  const ask = Object.keys(fits).filter(j => fits[j].size > 1);
  for (const [j, ids] of Object.entries(fits)) if (ids.size === 1) o[j] = [...ids][0];
  Object.defineProperty(o, 'ask', { value: ask, enumerable: false });
  // one pump does every pump job; with two or more, Pump 1 recirculates the mash and cleans, Pump 2 does the kettle's jobs
  const pumps = list.filter(x => x.k === 'pump');
  if (pumps.length) { put('Mash_Pump', pumps[0]); put('Clean_Pump', pumps[0]); for (const j of ['Whirlpool_Pump', 'Chill_Pump', 'Transfer_Pump']) put(j, pumps[1] || pumps[0]); }
  return o;
}
// the jobs to build: Skynet's picks from the answers, then the brewer's own picks over them (a.brewJobs holds only what the brewer picked, so
// a change to a row above moves its job; 2026-12-24, his 6.8 picture: "Boil probe already answered"). list: the Devices not left out
export const brewJobsNow = (a, list, saved) => ({ ...brewJobsAuto(a, list), ...brewJobsClean(saved, list) });
// the answer: { job: id on the Device list, or '' for none (Skynet asks for it by hand) }; picks no longer on the list go
export const brewJobsClean = (v, list) => { const ids = new Set(list.map(x => x.id)), o = {};
  for (const [j, id] of Object.entries(v && typeof v === 'object' ? v : {})) if (BREW_JOB_KIND[j] && (id === '' || id === SKIP_JOB || ids.has(id))) o[j] = id;
  return o; };
// Pre-Made Processes and Pre-Made Manifolds (OakBarn Brewery, 2026-12-08, his page, typos corrected): the words on its first page, and
// the Manifold questions that lead to the best fit
export const PREMADE_PAGE = [
  'Skynet can provide pre-made Processes already written for a complete Brew Day. You can choose the ones you want individually or all of them. You can also do them one by one if you choose.',
  'Caution: These are set up for different levels of automation and are set to go with certain pre-made Manifolds. So they really come as a pair. You may not have or even want all of the control these pre-made Processes and Manifolds do, but they can be modified by you once they are built as part of the new Schema.',
  'Skynet needs further information to lead to the best fit for your brewery.'];
export const YES_NO_TICKS = [['yes', 'Yes'], ['no', 'No']];
export const MF_VALVES_MIN = 0, MF_VALVES_MAX = 30;
export const mfValvesOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= MF_VALVES_MIN && n <= MF_VALVES_MAX ? n : null; };
// how a Motorized Valve is run (OakBarn Brewery, 2026-12-12, his 5.15 markup): 2 Wire Reverse Polarity = one Port through a relay with NC and
// NO contacts (or an H-bridge on two Ports); 2 Wire Spring Return = one Port, a spring moves it back with the power off; 3 Wire on/off = a
// common, an Open and a Close wire, a Dual Throw valve (two Ports, Rule 6.22); 5 Wire Reverse Polarity = run like 2 Wire Reverse Polarity
export const MF_MOTOR_WIRING = [['reverse', '2 Wire\nReverse Polarity'], ['spring', '2 Wire\nSpring RTN'], ['separate', '3 Wire\non/off\n(2 Ports)'], ['reverse5', '5 Wire\nReverse Polarity']];
// the Ports each kind takes
export const MOTOR_WIRING_PORTS = { reverse: 1, spring: 1, separate: 2, reverse5: 1 };
// the big caveat where a Skynet Manifold is picked (OakBarn Brewery, 2026-12-26: "We add a big Caveat that the Manifold requires piping,
// hoses, fittings, and valves"): under the Tick Boxes, and a pop-up when one is ticked, before anything is built
// Fly Sparge with one pump (2026-12-27, the 3 vessel 1 pump Manifold): both streams would need the lower pipe at once
// an All in One's built-in pump is built with it, not counted here (2026-12-27): a line on Number of Pumps when a vessel is an All in One with one
export const AIO_PUMP_COUNT_LINE = "Don't count the built-in pump of your All in One. Count only separate pumps.";
export const aioPumpInAny = a => { const n = vesselCountOf(a?.vesselCount) ?? 1; return n === 1 ? !!aioPumpOf(a, 'vessel') : Array.from({ length: n }, (_, i) => `v${i + 1}`).some(v => aioPumpOf(a, v)); };
export const MF_FLY_ONE_PUMP = 'Fly Sparge needs 2 pumps with this Manifold: one for the hot water and one for the wort. With 1 pump it does Batch Sparge.';
// his words added (OakBarn Brewery, 2026-12-28, his 5.14 picture, spelling corrected)
export const MF_PARTS_CAVEAT = '⚠ A Skynet Manifold needs real piping, hoses, fittings and valves. Skynet draws it, but you must have the parts and build it to match. You can also add to or delete from a manifold on the Build Tab. It is only a Template for you to use or manipulate for your Brewery.';
// the pop-up says it is only a Template too (OakBarn Brewery, 2026-12-28: "Fix the Blue Dialog as well that it is just a Template and can be
// manipulated to match their brewery")
export const MF_PARTS_POP = { title: 'This Manifold needs real parts', lines: ['This Manifold needs real piping, hoses, fittings and valves. Skynet draws it, but you must have the parts and build it to match. It is only a Template: you can add to it, delete from it or change it on the Build Tab to match your brewery.',
  'Every valve place starts as a Manual Valve, and Skynet sets up the Manifold Sets your Processes use. A place with no valve can be made a pipe later in its Properties on the Build Tab.',
  'Not what you want? ↩ Choose a different Manifold is on the pages after this one, until Save and Build all.'] };
// the Manifolds to pick from (Draw my Own first); the sample Manifolds are added as they are made
// a line under each choice in plain words (OakBarn Brewery, 2027-01-01, his 5.8 picture: "We need to explain this one")
export const MF_PICKS = [['own', 'Draw my Own', 'draw your own on the Manifold Grid: any vessels, pumps and valves'],
  ['skynet', "Skynet's Pre-Made Manifold", 'your vessels joined on one manifold with your valves; each vessel also gets a QD hose back into its top'],
  ['skynetFerm', "Skynet's Pre-Made Manifold with a Fermentor outlet", 'the same, with a valve at the end that sends the wort to a fermentor'],
  ['skynetFermTap', "Skynet's Pre-Made Manifold with a Fermentor outlet and TAP Water Supply", 'the same, with a tap water valve to fill your vessels too']];
// One Pot only, first (2027-01-01: "the pot with just a single hose connected to a spigot needs to be there with the valve as the spigot";
// "with 1 Pot no automation a transfer pump may be in the mix")
export const MF_HOSE_PICKS = [['hose', 'Just a hose on the spigot', 'your pot, its spigot as the valve, and one hose'],
  ['hosePump', 'Hose, Transfer Pump, hose', 'a hose from the spigot to your Transfer Pump, and a hose from the pump on']];
// the choices that fit the answers so far (OakBarn Brewery, 2026-12-24: "This needs to be dynamic with some equipment choices earlier in the
// interview. 1 vessel 2 vessel, 3 vessel (no more standard vessel after 3) and pumps (0,1,2,3 only)"): more than 3 vessels or 3 pumps =
// Draw my Own only; 0 pumps = no Fermentor outlet (it is on a pump's outlet)
// no pump: the same choices as Gravity ones ("Gravity fill as an Option"): the vessels drain down the Outlet row, no pump
export const mfPicksFor = a => { const pl = mfPlanOf(a), hp = onePotBrewer(a) ? MF_HOSE_PICKS.filter(([k]) => k === (pl.pumps ? 'hosePump' : 'hose')) : [];
  if (!premadeFits(pl.vessels, pl.pumps)) return [...hp, ...MF_PICKS.filter(([k]) => k === 'own')];
  return [...hp, ...(pl.pumps ? MF_PICKS : MF_PICKS.map(([k, w, t]) => [k, w.replace("Pre-Made Manifold", 'Pre-Made Gravity Manifold'), k === 'skynet' && planNoRet(pl) ? MF_ONE_POT_GRAVITY_LINE : t]))]; };
// One Pot, no pump, no Tap Water: nothing goes back into the pot, so no QD hose (2027-01-01; the picture and the build match it)
export const MF_ONE_POT_GRAVITY_LINE = 'your pot drains through its spigot down the manifold to the Gravity outlet; nothing goes back into the pot';
// a One Pot answered No Outlet, then a Manifold that joins to its Spigot (OakBarn Brewery, 2027-01-01: "I probably said no drain then said
// manifold hose on spigot ... a blue pop up to which is correct"; "the no drain and manifold later is a user bug we need to take care of"):
// the brewer picks which answer is right (Rule 10.14); the last answer, a Spigot, is the suggested one
export const MF_NEEDS_OUTLET = ['hose', 'hosePump', 'skynet', 'skynetFerm', 'skynetFermTap'];
export const spigotClash = a => a?.potKind === 'one' && (onePotClean(a?.onePot)?.outlet ?? 'none') === 'none' && MF_NEEDS_OUTLET.includes(a?.mfPick);
export const SPIGOT_CLASH_YES = 'My pot has a Spigot', SPIGOT_CLASH_NO = 'No Outlet: pick another Manifold';
export const spigotClashWords = a => { const pick = mfPicksFor({ ...a, onePot: { ...a?.onePot, outlet: 'spigot' } }).find(([k]) => k === a?.mfPick)?.[1] || 'This Manifold';
  return { text: 'Which is correct?', paras: [`${ownerLabel(a, 'vessel') || 'Your pot'} was answered with No Outlet, but "${pick}" joins to a Spigot on the pot.`,
    `Pick "${SPIGOT_CLASH_YES}" and the pot gets its Spigot and valve, joined to the Manifold. Pick "No Outlet" and the pot keeps No Outlet, and you pick another Manifold: Draw my Own fits a pot with no outlet.`] }; };
// the answer picked: a Spigot (the pot's Outlet is set), or No Outlet (the Manifold pick is taken away)
export const spigotClashFix = (a, spigot) => { if (spigot) a.onePot = { ...(a.onePot || {}), outlet: 'spigot' }; else { delete a.mfPick; delete a.mfPickFor; } return a; };
// the vessels and pumps a Manifold was picked for (OakBarn Brewery, 2026-12-27): a vessel or pump added or taken away later means the brewer
// picks again for the new count; Skynet never carries the old pick over
export const mfCountKey = a => `${vesselCountOf(a?.vesselCount) ?? 1}x${mfPumpsRaw(a)}`;
export const mfPickStale = (a, from = a) => !!(from?.mfPickFor && from?.mfPick && from.mfPickFor !== mfCountKey(a));
export const MF_REPICK_LINE = 'Your vessels or pumps changed since your last pick, so pick your Manifold again.';
export const mfPickWords = a => { const pl = mfPlanOf(a);
  if (mfPumpsBig(a) && premadeFits(pl.vessels, pl.pumps)) return [...(mfBig(a) ? [MF_BIG_LINE(vesselCountOf(a?.vesselCount))] : []), MF_PUMPS_BIG_LINE(mfPumpsRaw(a))].join(' ');
  if (mfBig(a) && premadeFits(pl.vessels, pl.pumps)) return MF_BIG_LINE(vesselCountOf(a?.vesselCount));
  return premadeFits(pl.vessels, pl.pumps) ? (pl.pumps ? '' : 'You have no pump, so the Pre-Made Manifolds are Gravity ones: each vessel drains down into the Outlet row, and its Fermentor outlet is a valve at the bottom of it. Gravity only works when the vessel being drained sits higher than the one being filled.')
    // more than 3 vessels (OakBarn Brewery, 2026-12-27: "I am not going to provide standards for more than 3 vessels. Up to user to draw the
    // manifold"): only Draw my Own, and the page says so plainly
    : `Skynet's Pre-Made Manifolds are made for 1 to ${PREMADE_MAX_VESSELS} vessels and 0 to ${PREMADE_MAX_PUMPS} pumps. You have ${pl.vessels} vessel${pl.vessels === 1 ? '' : 's'} and ${pl.pumps} pump${pl.pumps === 1 ? '' : 's'}, so you draw your own Manifold: tick Draw my Own and the Manifold Grid opens.`; };
// the Manifold Skynet makes from the answers: the vessels, the pumps in the Manifold (or the pumps answered), the Fermentor outlet, the
// valves answered (OakBarn Brewery, 2026-12-08, his 3 vessel 1 pump pictures)
// the Tap Water Supply with no valve on it (no Manual or Motorized Valve left for its place): the hose bib is opened by hand. The words of
// the pop-up (OakBarn Brewery, 2026-12-24: "If there are no valves for the Water, simply a popup with required equipment minimum for a
// Tap water Connection (can be as simple as a hose connected to a Hose bib and then connected to the manifold (caveat about water
// departments may require a check valve (good idea regardless) so any back flow does not contaminate the tap water source")
export const TAP_MIN_TITLE = 'Tap Water Supply: the least you need';
export const TAP_MIN_LINES = ['• A drinking water safe hose from a hose bib (an outside tap) to the manifold\'s Tap Water inlet. That is enough.',
  '• A check valve or backflow preventer, so nothing can flow back and contaminate your tap water. It is a good idea anyway, and your water department may require one: many want an approved backflow preventer or a hose bib vacuum breaker, so ask yours.',
  '• With no valve that Skynet turns, you open and close the hose bib by hand. Skynet asks you when.',
  'You are responsible for complying with all local code requirements.'];
// the Water page (OakBarn Brewery, 2026-12-24: "add that the Water Tab and SPG are basically built behind the curtain and this is generally
// to display it and some user options"; "with no water tab, maybe the user inputs the time to transfer? And have water tab and spg as the
// default but explain if not found to work correctly it needs a tap water source and valve to control the flow")
// With Automation unticked, 5.2 asks only how long the hose takes to fill 1 gallon (4 liters) instead of the Water Tab picks (OakBarn
// Brewery, 2027-01-01, his 5.2 picture: "With no automation what is needed if filling by hose is time"). Saved as brewDefaults.hoseSpg in
// seconds per gallon (the SPG of Rule 16.15, filled and stopped by hand), blank = not set. No Water Tab is built without Automation
export const HOSE_FILL_WHY = 'You open and close the hose yourself: Skynet controls nothing. Time how long your hose takes to fill a gallon jug (or 4 liters) '
  + 'and type the seconds. Skynet uses it to work out how long each fill takes. Leave it blank if you don\'t know yet.';
// his caveat, large on the page (OakBarn Brewery, 2027-01-01, typos fixed: "with a big Caveat that they are responsible to watch the fill as
// the timing is only a "guesstimate" ... experience is the best value"); Brew Day shows the short one beside each fill time
export const HOSE_CAVEAT = 'You are responsible for watching the fill. The timing is only a "guesstimate" and not a true technically valid figure, '
  + 'because too many variables can change from day to day and affect those numbers. Experience is the best value.';
export const HOSE_CAVEAT_SHORT = 'Guesstimate only. Watch the fill.';
export const hoseSpgOf = (v, units) => { const n = +String(v ?? '').trim(); return String(v ?? '').trim() === '' || !(n > 0) ? null : Math.round((units === 'Metric' ? n * L_PER_GAL / 4 : n) * 10) / 10; };
// one pot: the One Pot plan, or a single Hot Side vessel
export const onePotBrewer = a => a?.potKind === 'one' || vesselCountOf(a?.vesselCount) === 1;
export const MANIFOLD_SIMPLE = 'A Manifold can be very simple. It can be anything from a hose connected to the spigot of a Brew Pot on a stove to a large '
  + 'automated system with 3 (or more) vessels, pumps and valves. Click Yes even if you only have a hose connected to a spigot.';
export const WATER_BEHIND = 'Skynet builds the water transfers (the Transfer Profile rows and their SPG gGlobals) by itself for the standard Brew Day, whatever you pick here. This choice decides if you see them on a Tab, with some options of your own, and how a transfer is timed.';
export const WATER_TAP_NOTE = 'Tap water fills need a tap water source and a valve to control the flow to work correctly. Your answers so far have none: until there is one, Skynet asks you to fill a vessel from the tap by hand. Vessel to vessel transfers are not affected.';
// an imported valve that looks like the tap water one (its name or label says tap, water or hose bib)
export const tapValveKnown = ctx => (Array.isArray(ctx?.importValves) ? ctx.importValves : []).some(it => /\b(tap|water|hose\s*bib|city)\b/i.test(`${it?.name ?? ''} ${it?.label ?? ''} ${it?.displayName ?? ''}`));
export const tapNoValve = a => { const pl = { ...mfPlanOf(a), fermenter: true, tap: true };
  return valvesOnPlaces(premadeLayout(pl.vessels, pl.pumps, pl), pl.manual, pl.motor).some(s => s.side === 'tap' && !s.valve); };
// where each vessel's Return line goes on Skynet's Pre-Made Manifold (OakBarn Brewery, 2026-12-26: "And for the return to a vessel in the
// manifolds. If a Tangential Inlet, to it. If a Sparge Arm, to it, If none, a QD Hose to the top"; then "Change order. Sparge Arm # 1"):
// the Sparge Arm first, then the Tangential Inlet, else a Quick Disconnect hose into the top. One Return line each, never two
export const RETURN_ORDER = ['sparge', 'tangential'];
export const returnKindOf = (a, v) => { const p = partsClean(a?.[v + 'Parts']); return RETURN_ORDER.find(k => p[k]) || 'qd'; };
// more than 3 vessels (OakBarn Brewery, 2026-12-27: "They could pick any as it is easier to modify than build from scratch"): a Skynet
// Manifold is a starting point. It is the 3 vessel one, joined to the HLT, Mash Tun and Boil Kettle that are #1 of their job ("we already
// sort the HLTs, Mash Tuns, and Brew Kettles if more than 1. The first one built is #1 and used first", as skn_HLT_1 and the others, in
// the order they are built: Order your vessels, else Vessel 1, 2, 3 ...). The other vessels are built with open ends
export const MF_JOBS = [['hlt', 'HLT'], ['mlt', 'Mash Tun'], ['bk', 'Boil Kettle']];
const mfBig = a => (vesselCountOf(a?.vesselCount) ?? 1) > PREMADE_MAX_VESSELS;
const mfBuiltOrder = a => { const n = vesselCountOf(a?.vesselCount) ?? 1, all = VESSEL_NUMS.slice(0, n).map(i => `v${i}`);
  const o = (a?.mfVesselOrder || []).map(x => String(x).toLowerCase()), at = t => { const i = o.indexOf(String(ownerLabel(a, t) || '').toLowerCase()); return i < 0 ? 1e3 : i; };
  return all.map((t, i) => [t, at(t), i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]); };
const mfDoes = (a, t, job) => a?.[t + 'Use'] === job || (a?.[t + 'Use'] === 'bkhlt' && job !== 'mlt');
// #1 of each job; a job no vessel is Used for takes the first vessel built that no other job took
export const mfJoinOf = a => { if (!mfBig(a) || !String(a?.mfPick || '').startsWith('skynet')) return null;
  const order = mfBuiltOrder(a), got = MF_JOBS.map(([k]) => order.find(t => mfDoes(a, t, k)) || '');
  got.forEach((t, i) => { if (!t || got.indexOf(t) !== i) got[i] = order.find(x => !got.includes(x)) || ''; });
  return got; };
export const MF_PUMPS_BIG_LINE = n => `Skynet's Pre-Made Manifolds are made for 0 to ${PREMADE_MAX_PUMPS} pumps. You have ${n}: pick one and tick the pumps that are in it; the others are still built, but not connected to the Manifold. Or tick Draw my Own and the Manifold Grid opens.`;
export const MF_BIG_LINE = n => `Skynet's Manifolds are made for 1 to ${PREMADE_MAX_VESSELS} vessels. You have ${n}: a Skynet Manifold is a starting point that joins your first HLT, Mash Tun and Boil Kettle, and your other vessels are yours to connect on the Build Tab. Or tick Draw my Own and the Manifold Grid opens.`;
const mfTags = a => { const n = vesselCountOf(a?.vesselCount) ?? 1, j = mfJoinOf(a);
  return j ? j.map((t, i) => t || `v${i + 1}`) : Array.from({ length: n }, (_, i) => n === 1 ? 'vessel' : `v${i + 1}`); };
// more than 3 pumps (OakBarn Brewery, 2026-12-31, his 5.20 picture: "allow 3 vessel 3 pump but with the caveat that the # of Pumps and or
// Vessels exceed what is Connected to the manifold"): a Pre-Made Manifold uses up to 3 of them, the ones ticked on its page (they start on
// the pumps whose names say a job, then the first ones); the others are still built with their Ports, beside the Manifold, not connected to it
export const mfPumpsRaw = a => a?.haveManifold === 'yes' && pumpTotalOf(a?.mfPumps) != null ? pumpTotalOf(a.mfPumps) : pumpTotalOf(a?.pumpTotal) ?? 1;
export const mfPumpsBig = a => mfPumpsRaw(a) > PREMADE_MAX_PUMPS;
const MF_PUMP_JOB = /\b(hlt|hot\s*liquor|liquor|sparge|mash|mlt|tun|wort|kettle|bk|boil|transfer|main|brew)\b/i;
export const mfPumpKeys = a => PUMP_NUMS.filter(n => (pumpTotalOf(a?.pumpTotal) ?? 0) >= n).map(n => `p${n}`);
export const mfPumpsInStart = a => { const ks = mfPumpKeys(a), job = ks.filter(k => MF_PUMP_JOB.test(manifoldLabel(a, k).replace(/[_~]/g, ' ')));
  return [...job, ...ks.filter(k => !job.includes(k))].slice(0, PREMADE_MAX_PUMPS); };
// the pumps in the Manifold, in the pumps' order: null when every pump fits
export const mfPumpsInOf = a => { if (!mfPumpsBig(a)) return null; const ks = mfPumpKeys(a);
  const got = Array.isArray(a?.mfPumpsIn) ? ks.filter(k => a.mfPumpsIn.includes(k)).slice(0, PREMADE_MAX_PUMPS) : [];
  return got.length ? got : mfPumpsInStart(a).sort((x, y) => ks.indexOf(x) - ks.indexOf(y)); };
export const mfPumpsCaveat = a => { const n = mfPumpsRaw(a), m = (mfPumpsInOf(a) || []).length, left = n - m;
  return `You have ${n} pumps. This Manifold uses ${m}: tick the ones that are in it. The other ${left} ${left === 1 ? 'is' : 'are'} still built with ${left === 1 ? 'its Port' : 'their Ports'}, beside the Manifold, but ${left === 1 ? "isn't" : "aren't"} connected to it.`; };
export const MF_PUMPS_IN_HEAD = `Pumps in this Manifold (up to ${PREMADE_MAX_PUMPS})`;
export const mfPlanOf = a => ({ vessels: mfBig(a) ? PREMADE_MAX_VESSELS : vesselCountOf(a?.vesselCount) ?? 1, join: mfJoinOf(a),
  pumps: mfPumpsBig(a) ? mfPumpsInOf(a).length : mfPumpsRaw(a), pumpsIn: mfPumpsInOf(a),
  fermenter: a?.mfPick === 'skynetFerm' || a?.mfPick === 'skynetFermTap', tap: a?.mfPick === 'skynetFermTap', fermQd: a?.fermManifold === 'no' && !onePotBrewer(a), fermRoom: a?.fermManifold === 'yes' && !onePotBrewer(a), onePot: onePotBrewer(a),      // One Pot: no Fermentor Room page, a plain hose (2027-01-01)
  manual: a?.haveManifold === 'yes' && a?.mfValves === 'yes' ? mfValvesOf(a?.mfManual) ?? 0 : 0,
  motor: a?.haveManifold === 'yes' && a?.mfValves === 'yes' && !automateOff(a) ? mfValvesOf(a?.mfMotor) ?? 0 : 0,      // none without Automation (2027-01-01)
  labels: mfTags(a).map(t => ownerLabel(a, t)), uses: mfTags(a).map(t => a?.[t + 'Use'] || ''),
  returns: mfTags(a).map(t => returnKindOf(a, t)),
  own: mfTags(a).map(t => ownValvesOf(a, t)),
  opts: mfOptsClean({ ...a?.mfOpts, ...(a?.flySparge === 'yes' || a?.flySparge === 'no' ? { fly: a.flySparge === 'yes' } : {}) }) });
// which of a vessel's lines already have its own valve (OakBarn Brewery, 2026-12-26: "just the vessel valves and two manual valves on the
// outputs of the pump"): its Outlet; its Return, a Tangential Inlet with its valve or a Sparge Return (always built with its shutoff valve)
const hasValve = v => !!v && v !== 'none';
export function ownValvesOf(a, v) {
  try { const w = interviewPot(a, v), r = returnKindOf(a, v);
    return { out: w.outlet !== 'none' && hasValve(w.outletValve), in: r === 'sparge' || (r === 'tangential' && !!w.tangential && w.tangential !== 'none' && hasValve(w.tangentialValve)) };
  } catch { return { out: false, in: false }; }
}
export const FUTURE_MANIFOLD_PAGE = [
  'A Pre-Made Manifold can be added at any time to an existing Schema.',
  'Or a Manifold may be drawn to exactly match YOUR existing Manifold on the Build Tab.'];
export const mfShowPick = a => a?.haveManifold === 'yes' || a?.mfPlanNow === 'yes';
export const deviceList = a => PORT_TARGETS.flatMap(t => portNeeds(a, t).map(([k, kind, words]) => ({ id: `${t}_${k}`, t, k, kind, words, owner: targetWords(t) })));
// the answer: { id: the Device as the Add Device dialog saved it (its Name, Interface, Port or 1-Wire Index, Tab ...) }; only Devices
// still on the list, each on one of the Interfaces
export function devPortsClean(v, a) {
  const ids = new Set(deviceList(a).map(x => x.id)), names = new Set(ifacesOf(a).map(x => x.name)), o = {};
  // an Externally Controlled one (a Peltier) has no Interface or Port
  for (const [id, e] of Object.entries(v && typeof v === 'object' ? v : {})) if (ids.has(id) && e && typeof e === 'object' && e.name && (names.has(e.device) || e.external)) o[id] = JSON.parse(JSON.stringify(e));
  // 🚫 Leave it out (OakBarn Brewery, 2026-12-20: "give a means for no port when one not found", picked A: leave it out of the build): done on
  // the list, never built; added on the Build Tab once a Port is free
    else if (ids.has(id) && e?.leftOut === true) o[id] = { leftOut: true };
  return o;
}
// the Devices the build makes: the ones left out (no free Port) are not built
export const devPortsBuilt = (v, a) => Object.fromEntries(Object.entries(devPortsClean(v, a)).filter(([, e]) => !e.leftOut));
// the Heating Element's Temperature Probe starts on its own vessel's probe from the list (OakBarn Brewery, 2026-12-04, his Heating Element
// picture: "When built, this has set a temperature probe most likely to control the element, so add this as the default"). Kept as this
// marker until the build, so it follows the probe even when the probe is Set (or its Name changed) after the Element
export const IV_VESSEL_PROBE = '\0vesselProbe';
export const vesselProbeId = t => `${t}_probe`;
// the build: each Element's marker becomes its vessel's probe Name (or nothing, when the vessel has no probe SAVED)
export function elemProbesResolve(devs, list) {
  for (const x of list) { const d = devs[x.id]; if (x.kind !== 'element' || !d || d.input !== IV_VESSEL_PROBE) continue;
    const p = devs[vesselProbeId(x.t)]; if (p?.name) d.input = p.name; else delete d.input; }
  // a Gas Burner Valve and its vessel's Igniter go together: the Burner Voice Command turns both on, Flame Out turns both off (OakBarn
  // Brewery, 2026-12-06: "Brew Kettle Burner which includes both the Gas Valve and any Igniter if needed")
  for (const x of list) { const d = devs[x.id]; if (x.k !== 'burner' || !d) continue; const ig = devs[`${x.t}_igniter`]; if (ig?.name) d.flameIgniter = ig.name; else delete d.flameIgniter; }
  // each heater names its vessel's Contactor or Safety Relay (Rule 6.63): the Contactor step turns it on before the heater
  for (const x of list) { const d = devs[x.id]; if (x.kind !== 'element' || !d) continue; const c = devs[`${x.t}_contactor`]; if (c?.name) d.safetyContactor = c.name; else delete d.safetyContactor; }
  // one Contactor for several vessels (saved on each vessel's row with the same Name): one Device, built once
  { const one = new Map(); for (const x of list) { const d = devs[x.id]; if (x.k !== 'contactor' || !d?.name) continue; if (one.has(d.name)) devs[x.id] = one.get(d.name); else one.set(d.name, d); } }
  return devs;
}
export const devPortWords = e => e?.leftOut ? 'Left out (no Port): not built. Add it on the Build Tab later' : e?.external ? `${e.name}: Externally Controlled` : e ? `${e.name}: ${e.device}, ${e.probeIndex ? `1-Wire Index ${e.probeIndex}` : `Port ${e.channel ?? '?'}`}` : 'Not set yet';
// ---- 🔨 Save and Build all (OakBarn Brewery, 2026-11-28: "we use the list to set the interface and port one at a time until all are saved
// then we save and build all at the end"; "Once all are SAVED we move them to the Build Tab"; "at the end of the build a new Schema or add to
// existing"; "Most common build new Schema"): the last Interface page. A new Schema (its name) or this Schema; the button saves the
// interview and builds it all on the 🔨 Build Tab (app.js buildBrewery).
// the hot side vessels to build, in order: the one vessel, or Vessels 1 to the number
export const buildTargets = a => { const n = vesselCountOf(a?.vesselCount); return n === 1 ? ['vessel'] : n >= 2 ? VESSEL_NUMS.slice(0, n).map(i => `v${i}`) : []; };
// a pot IP (vesselpot.js potSpots key) and the Device of the list on it
export const BUILD_SPOT_DEV = { element1: 'element', element2: 'element2', probe: 'probe' };
// order: the vessels left to right on the Build Tab (OakBarn Brewery, 2026-11-28: "After all Ports are saved, list the vessels and set
// the left to right order"); Vessel 1 on the left to start
// The order set before wins (OakBarn Brewery, 2026-12-21: "Order was set before and it did not come here"): ctx.setOrder = { order, mOrder }
// is the order of the Order your vessels pop-up / the Manifold Grid (app.js setOrderOf). It is used whenever it differs from the one seen
// last time (v.seen), so a later change there comes here too; ◀ ▶ on this page win until the grid's order changes again.
export const buildAllClean = (v, ctx, a) => { const all = buildTargets(a ?? ctx?.defaults), m = pumpSlots(manifoldItems(a ?? ctx?.defaults), all.length), pref = ctx?.setOrder || {}, seen = { ...(v?.seen || {}) };
  const pick = (key, list) => { const was = Array.isArray(v?.[key]) ? v[key].filter(t => list.includes(t)) : [], want = Array.isArray(pref[key]) ? pref[key].filter(t => list.includes(t)) : [];
    const sig = want.join(','); if (want.length > 1 && sig !== seen[key]) { seen[key] = sig; return [...new Set([...want, ...list])]; }
    return [...new Set([...was, ...list])]; };
  const order = pick('order', all), mOrder = pick('mOrder', m);
  // always a new Schema from the Setup Interview (OakBarn Brewery, 2026-11-30, his picture: only the name of the new Schema)
  return { how: 'new', name: String(v?.name ?? '').trim() || String(ctx?.defaults?.breweryName ?? '').trim() || 'My Brewery',
    order, mOrder, ...(Object.keys(seen).length ? { seen } : {}) }; };
// the Pumps row of Save and Build has a spot under every vessel (OakBarn Brewery, 2026-12-21, his 7.1 markup: "allow a spot under any
// vessel for a pump, able to move the no pump as well"): the pumps, then one empty spot (x1, x2 ...) for each vessel with no pump yet.
// An empty spot moves with ◀ ▶ like a pump; on the Build Tab the n-th spot sits under the n-th vessel. No pumps: no spots at all.
export const NO_PUMP_WORD = 'No pump';
export const isNoPump = k => /^x\d+$/.test(String(k));
export const pumpSlots = (pumps, nVessels) => pumps.length ? [...pumps, ...Array.from({ length: Math.max(0, nVessels - pumps.length) }, (_, i) => `x${i + 1}`)] : [];
// the grid's pumps put in the spot of the vessel they sit nearest to (vCols: the vessels' columns left to right; pumps: [key, col] left
// to right); a taken spot passes to the next free one; empty spots fill the rest
export const pumpSlotsFromCols = (vCols, pumps) => { const n = Math.max(vCols.length, pumps.length), out = Array(n).fill(null);
  for (const [k, c] of pumps) { let i = vCols.length ? vCols.reduce((b, vc, j) => Math.abs(vc - c) < Math.abs(vCols[b] - c) ? j : b, 0) : 0;
    for (let t = 0; t < n && out[i] !== null; t++) i = (i + 1) % n; out[i] = k; }
  let x = 0; return out.map(k => k ?? `x${++x}`); };
// a list of keys in the order of their Labels (labels left to right, any case); keys whose Label is not there keep their place at the end
export const orderByLabels = (keys, labelOf, labels = []) => { const o = labels.map(x => String(x ?? '').trim().toLowerCase()), at = k => { const i = o.indexOf(String(labelOf(k) ?? '').trim().toLowerCase()); return i < 0 ? 1e3 : i; };
  return keys.map((k, i) => [k, i]).sort((p, q) => at(p[0]) - at(q[0]) || p[1] - q[1]).map(([k]) => k); };
// 🔨 Save and Build all asks the new Schema's name in a pop-up (OakBarn Brewery, 2026-12-12: "It is not asking me the name of the
// Schema at the end of the interview"; Rule 2.75). The box starts on the name kept from last time (else the brewery's name, else My
// Brewery), or the first free "<name> #2", "#3" ... when a Schema already has it (the Name #2 rule, Rule 9.13).
export const buildNameStart = (want, names = []) => { const n = String(want ?? '').trim() || 'My Brewery', taken = new Set(names.map(x => String(x).toLowerCase()));
  if (!taken.has(n.toLowerCase())) return n; for (let i = 2; ; i++) { const m = `${n} #${i}`; if (!taken.has(m.toLowerCase())) return m; } };
// { error } keeps the pop-up open (a blank name, or one another Schema has: Schema names are unique); else { name }
export const buildNameCheck = (name, names = []) => { const n = String(name ?? '').trim(); if (!n) return { error: 'Give the new Schema a name.' };
  return names.some(x => String(x).toLowerCase() === n.toLowerCase()) ? { error: `There is already a Schema called "${n}".` } : { name: n }; };
// the Manifold Section of Save and Build (OakBarn Brewery, 2026-11-30, his picture: "Manifold Items: Use Labels"): the manifold items
// left to right under the vessels, each by its Label; the pumps for now (p1, p2 ...)
export const manifoldItems = a => PUMP_NUMS.filter(n => pumpTotalOf(a?.pumpTotal) >= n).map(n => `p${n}`);
export const manifoldLabel = (a, k) => { const n = +k.slice(1); return String(pumpBoxOf(a, n).label ?? '').trim() || `${isSumpType(pumpTypeOf(a, n)) ? 'Sump' : 'Pump'} ${n}`; };
// a vessel's words in the order list: Vessel 2 (HLT)
export const targetLabel = (a, t) => { const own = String(a?.[t + 'Label'] ?? '').trim(); if (own) return own;      // its Label (OakBarn Brewery, 2026-11-30: "Use The Label")
  const use = a?.[t === 'vessel' ? 'vesselUse' : `${t}Use`], u = use === 'other' ? useWords(a, t) : { bk: 'Boil Kettle', hlt: 'HLT', bkhlt: 'BK and HLT', mlt: 'Mash Tun', aio: 'All in One' }[use];
  // no Label: its Type (Boil Kettle, HLT ...), else Vessel n (OakBarn Brewery, 2026-12-02, his 7.1 picture: "Label > Type > Vessel #")
  return u || (t === 'vessel' ? 'Your vessel' : `Vessel ${t.slice(1)}`); };
// a pump's words in Save and Build's Manifold Section (OakBarn Brewery, 2026-12-02, his 7.1 picture: "if there is a label, use it. If no
// label, use cover color, if no cover, use Pump #"): Wort, Red Pump, Pump 2
export const pumpOrderLabel = (a, k) => { const n = +k.slice(1), own = String(pumpBoxOf(a, n).label ?? '').trim(); if (own) return own;
  const c = pumpCoverOf(a, n); return c && c !== 'None' ? `${c} Pump` : `Pump ${n}`; };
// the Label of a Device's vessel or pump on the Match each Device to a Port list, or '' when it has none (OakBarn Brewery, 2026-11-30, his
// picture: "Add Label so I know Who's on First")
export const ownerLabel = (a, t) => String((t[0] === 'p' ? pumpBoxOf(a, +t.slice(1)).label : a?.[t === 'vessel' ? 'vesselLabel' : `${t}Label`]) ?? '').trim();
// the Tabs of the new Schema (OakBarn Brewery, 2026-11-30: "Every Schema should have a Brew House Tab and if Fermentors a Fermentor Tab"):
// a Device of a fermentor goes on the Fermentor Tab, every other one on the Brew House Tab
export const interviewTabs = a => ['Brew House', ...(fermentorCountOf(a?.fermentorCount) ? ['Fermentor'] : [])];
export const interviewTabOf = (a, t) => t[0] === 'f' && interviewTabs(a).includes('Fermentor') ? 'Fermentor' : 'Brew House';
// the Devices of the list not SAVED yet
export const devicesLeft = a => { const o = devPortsClean(a?.devicePorts, a); return deviceList(a).filter(x => !o[x.id]); };
// the Brewer Types question 2 offers; All Grain Mill own Grain is All Grain (own Grain Mill)
const MILL = 'allgrainmill', GRAIN = 'allgrain', BIAB = 'biab', AIO = 'allinone';
// the Brewer Types that mash their own grain (they get the Mash Profile question)
export const GRAIN_TYPES = [BIAB, AIO, GRAIN, MILL];
// question 2's Tick Boxes, in Fritz's words (2026-11-27), each a Brewer Type (public/recipecalc.js BREWER_TYPES)
// (2026-11-27 later: "Add All in One Brewer and BIAB to brewer types")
// Under the Brewer Type ticks (OakBarn Brewery, 2026-12-29, his 3.1 picture: "the Low Oxygen pop up with BIAB, All In One, Both All Grains
// and Sparge area on Both all grains"): a Low Oxygen Tick Box for BIAB, All In One and both All Grains; a Sparge Method drop down for both
// All Grains only. Saved as brewDefaults.lowOxygen (true or left out) and brewDefaults.spargeMethod (batch / fly / none, the Recipe's
// Sparge Type values); not a must. The Recipe and Brew Day read them as their starting values.
export const LOW_OXYGEN_TYPES = [BIAB, AIO, GRAIN, MILL];
export const SPARGE_TYPES_FOR = [GRAIN, MILL];
export const SPARGE_METHODS = [['batch', 'Batch Sparge'], ['fly', 'Fly Sparge'], ['none', 'No Sparge']];
export const SPARGE_PICK = 'Most Used Sparge Method';
export const SPARGE_NOTE = 'You are not "locked" into a Sparge Method; this sets your default choice.';
export const LOW_OXYGEN_TIP = 'Tick if you brew Low Oxygen. It only sets your default; any brew can still be made either way.';
export const SPARGE_TIP = 'The sparge you use most. New Recipes start on it, and you can change it on any Recipe.';
export const lowOxygenShown = t => LOW_OXYGEN_TYPES.includes(t);
// Automation, asked early, under the Brewer Types on 3.1 (OakBarn Brewery, 2027-01-01, his 3.1 picture: "Ask about automation early (if
// BruControl import have it clicked). If unclicked all Tick Marks for Skynet Control not displayed"). Saved as brewDefaults.automate:
// false = every Skynet Control? tick is hidden and its item is set by hand (the answers are kept, not built from); left out (a Schema
// from before this) = as before. Starts ticked when the Import folder has an Importer's file, and .brucfg Import on 3.2 ticks it
export const AUTOMATE_WORDS = 'Tick Automation if you intend to automate your Brewery. This means that you will need an Interface (an Arduino, '
  + 'or a Pi 4 or newer). Skynet can guide you through a Brew Day with zero automation, and starting with no automation is recommended for '
  + 'novice brewers. Automating a brewery is a lot more than just buying an Arduino or Pi, as there are relays, pumps, valves and lots of '
  + 'other goodies that will be on your wish list once you start. And there is the wiring, which can be complex. There is a lot of help '
  + 'on the web (HomeBrewTalk for one). The great thing about Skynet is that if you grow in your brewing, Skynet can grow right along with '
  + 'you. Setting up a Brewery for automation includes electrical work, which should be done by a licensed professional.';
// his second paragraph (OakBarn Brewery, 2027-01-01, typos fixed: "an interface can start with something as simple as a single ESP-32 with one
// wire probes that control nothing but allow a brewer to track temperature ... a great place to start automation")
export const AUTOMATE_START = 'An Interface can be as simple as a single ESP32 with a few OneWire temperature probes. They control nothing, but they '
  + 'let you track your temperatures. The wiring and setup are inexpensive and not too complicated, so it is a great place to start automation. '
  + 'If you want that, tick Automation. The guide on it:';
export const AUTOMATE_GUIDE = 'esp32-temperature-probes.html';      // on oakbarnbrewery.com/brewing/ (public/brewguides.js)
export const AUTOMATE_TIP = 'Ticked: the Interview asks which items Skynet controls (the Skynet Control? ticks). Unticked: everything is set by hand.';
export const automateOff = a => a?.automate === false;
// Automation unticked: the Interface step is left out, and no Interface is set up or built (Fritz, 2027-01-01: "No Interface interview
// or set up"). One exception to NO AUTO SKIP. His rule for it (2027-01-01, typos fixed): "anything associated with a Skynet controlled item
// can be removed. If no Skynet control (manual) it can still be available": the Motorized Valve pages go too. He may name more pages:
// add their steps (or question ids) here
export const NO_AUTOMATE_SKIP = ['Interface', 'mfMotor', 'mfMotorWiring'];
export const NO_AUTOMATE_STEP_TIP = 'Not needed without Automation. Tick Automation on the Brewer Type page to set it up.';
export const noAutomateSkips = (q, a) => automateOff(a) && (NO_AUTOMATE_SKIP.includes(q.step) || NO_AUTOMATE_SKIP.includes(q.id));
// the Interface answer that counts: Automation unticked = No Automation (the answer itself is kept for when it's ticked again)
export const automationOf = a => automateOff(a) ? 'none' : a?.automation;
export const spargeShown = t => SPARGE_TYPES_FOR.includes(t);
export const BREWER_TICKS = [['noboilkit', 'No Boil Kit'], ['cankit', 'Extract Kit'], ['partial', 'Extract Brewer add Own Hops'], [BIAB, 'BIAB (Brew in a Bag)'], [AIO, 'All In One Brewer'], [GRAIN, 'All Grain'], [MILL, 'All Grain Mill own Grain']];
const L_PER_GAL = 3.785411784;
const round2 = n => Math.round(n * 100) / 100;

// the Welcome page: the first page of the interview, before question 1 (OakBarn Brewery, 2026-11-27, his picture of the first screen,
// spelling and grammar corrected). The blue box is the one phone and small screen note (it replaces the warning that was on question 1)
export const SETUP_WELCOME = {
  note: 'While Skynet can do many things, it cannot make a physical screen any larger. It can fill a screen, but a phone\'s screen is not very big for precise work. Skynet is much easier to design and manipulate on a computer. Skynet may be controlled from almost any device with a browser and internet connection, but finer details are hard to see on a small screen.',
  paras: [
    'This is an interview with questions to aid you in setting up YOUR Brewery. And don\'t worry, nothing is written in stone. Any answers you give now will guide you into setting up Skynet the first time, but any of these can easily be changed at any time by accessing the Default settings from the ☰ Menu. You can even redo this interview if you want to. As you go into more complex brewing or buy that shiny new stainless pot, Skynet can grow with you. If you need to take a break or call it a night, Skynet will keep your answers and even store them if you shut down your computer.',
    'Only the first two simple questions are mandatory. All other questions can be answered in any order. The longest (and most important) is your Brewery, where the physical brewery is duplicated on the Skynet screen as best it can. Skynet believes that a pump should look like a pump and not some odd icon. If your Brewery is simple, the questions are easy, but if you are an expert Brewer with a 3 Vessel piped Brewery, the questions take longer.',
  ],
  proceed: 'Click to proceed:',
  // the Sound icon under the two paragraphs (OakBarn Brewery, 2026-12-14, his Welcome picture: "You control the sound on or off with this
  // icon", centered between the Menu Bar with sound off and with sound on; sound is On to start with, Rule 2.69)
  sound: { where: 'Upper Right', line: 'You control the sound on or off with this icon.', click: 'CLICK' },
};

// Screen 2, the button guide (OakBarn Brewery, 2026-11-27, "Screen Interview 2", his picture, spelling and grammar corrected): after the
// Welcome page. Each row: the buttons as they look (no: true = with the ⛔ Do Not Enter sign) and what they do
// how many must questions there are, in words (a test checks it against SETUP_QUESTIONS)
export const MUST_COUNT_WORD = 'three';
export const SETUP_GUIDE = {
  intro: 'The Setup Interview has a button selection at the top of every screen.',
  rows: [
    [[['? Help']], 'Brings up the Help for the question. If you do not understand that, I cannot help!'],
    [[['◀ Back']], 'Returns to the previous screen.'],
    [[['Skip']], 'Allows you to skip the question. You can return later. Next will also work.'],
    [[['Next ▶', 'primary']], 'Goes to the next question. Skip and Next do very similar actions.'],
    [[['✖ Close'], ['✕']], 'Closes the interview.'],
    // the ⛔ on its own, and the rows after it (OakBarn Brewery, 2026-12-01, his 1.2 picture, spelling corrected)
    [[['⛔', 'sign']], 'Do Not Enter. This option is not available. Can be used on a Button or a Field.'],
    // the number of must questions, worked out (OakBarn Brewery, 2027-01-01, his 1.2 picture: "two mandatory questions"; there are three:
    // Units, Brewer Type and Use Voice Commands)
    [[['✖ Close', true], ['✕', true]], `Closing the interview is not available until ${MUST_COUNT_WORD} mandatory questions are answered.`],
    // resting on ☰ Hamburger Menu pops up the Menu picture: 1 click ☰ Menu, 2 click 🧭 Setup Interview (OakBarn Brewery, 2026-12-01,
    // his 1.2 picture: "Hamburger Help Pop up for hover help")
    [[], 'Once Close is available, either the Close or the ✕ will exit the Setup Interview. Your answers are saved, and when you open Skynet again, the Interview will jump to the first Open Question. You can also access the Setup Interview from the ☰ Hamburger Menu.', { menuPic: '☰ Hamburger Menu' }],
    // each with the normal button over its ⛔ one (OakBarn Brewery, 2027-01-01, his 1.2 picture, grammar fixed)
    [[['Skip'], ['Skip', true]], 'Skip may not be available until a needed answer is completed.', { col: true }],
    [[['Next ▶', 'primary'], ['Next ▶', true, 'primary']], 'Next may not be available until a needed answer is completed.', { col: true }],
  ],
};

// Screen 3, how to answer (OakBarn Brewery, 2026-11-27, "Screen 3", his picture, spelling and grammar corrected): the first method is a
// Tick Box, shown before and after a click
export const SETUP_TICK = {
  intro: 'Questions are answered in two methods. The first method is to check a Tick Box:',
  ask: 'Are you a morning person?',
  boxes: ['Yes', 'If 11:59 = morning', 'No'],
  ticked: 1,
  // beside the question, with an arrow pointing at it (OakBarn Brewery, 2026-12-06, his 1.3 picture, spelling corrected)
  hint: 'Hover Mouse Pointer here to see Hover Help, then Click so it comes up with a Close Button.',
  // a third row the user must try before going on (OakBarn Brewery, 2026-12-19, his "try click" 1.3 picture, spelling corrected):
  // the red arrow and words beside it, and the words beside the ⛔ Next ▶ at the bottom until one is ticked
  tryIt: 'Try it. Click YOUR choice',
  mustTry: 'Notice Next is greyed out and has the Do Not Enter. Trying is mandatory. Click Your Choice!',
  // under Try it, until one is ticked (OakBarn Brewery, 2026-12-28, his 1.3 picture, spelling corrected)
  mustWhy: 'Clicking one is Mandatory. Next will have Do Not Enter until you click one. In Skynet, some answers are required to proceed, but they are things you will likely know. You can skip some answers, but the better you answer, the better the Brewery will match you.',
  // the blue pop-up beside the rows once a Try it box is ticked, one per box (OakBarn Brewery, 2026-12-19, his "try click" 2 to 4
  // pictures, spelling corrected; his own pictures, made with Adobe Firefly): Acknowledge closes it, Next ▶ goes on
  pops: [
    { text: 'Early Bird gets the Worm. Click Acknowledge or Next to proceed.', pic: 'help_pictures/Robin_Early_Bird.jpg' },
    { text: 'Yes, I did get up before noon! Click Acknowledge or Next to advance.', pic: 'help_pictures/Robin_Tea_With_Worm.jpg' },
    { text: 'OK, but I still have time to Brew. Click Acknowledge or Next to advance.', pic: 'help_pictures/Robin_Wondering.jpg' },
  ],
  popTry: 'Try changing your Choice.',
};
// the Hover Help of the ⛔ Next ▶ and Skip on 1.3 until a Try it box is ticked (OakBarn Brewery, 2026-12-19)
export const SETUP_TRY_TIP = 'Not available until you tick one of the Try it boxes.';
// the sample question's Hover Help, like any question's (OakBarn Brewery, 2026-12-05: "Create some generic Hover Help about being a
// morning person. Have it show like normal hover help"): pointing at the question shows it; a click shows it until it is closed
export const SETUP_TICK_HELP = 'A sample question to try a Tick Box. Yes: you are up early and at your best before noon. No: you would rather sleep in. If 11:59 = morning: your morning lasts right up to noon. Nothing is saved: it is only practice.';

// Screen 4, how to answer (OakBarn Brewery, 2026-11-27, "next screen", his picture, spelling and grammar corrected): the second method is
// a Drop Down list, shown closed, open and with Chocolate picked (the first one can be tried)
export const SETUP_DROP = {
  intro: ['The second method is a Drop Down list box that limits your choices. Sometimes there might be an Other choice that allows you to use something not on the list, but if it is not there, you need to choose the best or closest answer.',
    'In the Ice Cream Question below, the Other is not available as the Skynet Shop only has these flavors available today.'],
  ask: 'Favorite Ice Cream?',
  choices: ['Vanilla', 'Chocolate', 'Strawberry', 'Mint', 'Cookie', 'Orange Sherbet'],
  arrow: 'Click the little down arrow to see your choices:',
  pick: 'Click to make your choice. Since my favorite is not available, I am choosing Chocolate.',
  picked: 1,
  done: 'Chocolate was selected.',
  // beside the last box, which can be tried (OakBarn Brewery, 2026-12-01, his 1.4 picture, spelling corrected)
  tryIt: 'Try it. Choose a different flavor: click the Down Arrow.',
  // trying is mandatory here too, like 1.3 (OakBarn Brewery, 2026-12-28: "make the try it mandatory and add the note like the early morning
  // person dialog"): under Try it, and beside the ⛔ Next ▶ at the bottom, until a flavor other than Chocolate is chosen
  // his own words (OakBarn Brewery, 2026-12-29, his 1.4 picture, spelling corrected)
  mustWhy: 'Trying it is Mandatory. Next will have Do Not Enter until you do. In Skynet, some answers are required to proceed, but they are things you will likely know. You can skip some answers, but the better you answer, the better the Brewery will match you.',
  mustTry: 'Notice Next is greyed out and has the Do Not Enter. Trying is mandatory. Choose a different flavor!',
};
// the Hover Help of the ⛔ Next ▶ and Skip on 1.4 until a different flavor is chosen (2026-12-28)
export const SETUP_DROP_TIP = 'Not available until you choose a different flavor in the Try it box.';

// Screen 5, Hot Spots (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected): the steps strip can be clicked to
// go to a step; the sample strip on the page can be tried (it shows below how that step's page looks)
export const SETUP_HOTSPOTS = {
  intro: 'We are almost ready to start the interview, but one last option is available on some screens.',
  spots: 'These are all Hot Spots. You can click them to navigate.',
  sample: 'Other Defaults',
  // {n}: the step's number in the strip now (it was 5 then 6; 7 since 6. Initial Build)
  click: 'Click {n}. Other Defaults and you are taken to the Setup Interview: Other Defaults',
};

// Screen 6, the words before question 1 (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected). Since 2026-12-29
// (his new 1.6 picture) they are on the same page as question 1, the Units: the first line is a heading, then his words, then "And now
// for that 1st Question:" over the Units words; Click to proceed: Next ▶ at the bottom as on every page
export const SETUP_START = {
  head: 'We are now going to start the interview with two easy questions.',
  paras: [
    'Answer the questions to the best of your knowledge; there are no bad answers. You will not be graded. These are only an aid to you, and if you do not know the answer or it just doesn\'t matter... Try to use the best answer or just take your best guess. But the more accurate you are, the more the Brewery will match your existing Brewery or the one you want. Skynet wants its screens to look like YOUR Brewery as much as the limitations of this program allow.',
    'Skynet has some standard Processes that allow for the flow of the Brew Day to help you brew. It can be as simple as Step by Step coaching, or an automated Brewery that controls Pumps and delivers hop warnings to the Brewer. It can be as simple or complicated as you want to make it. It can import a Beer.xml file with a simple browse to select the xml file (you have to provide the file). It automatically warns you of Hop Drops if you have them. Basically, Skynet can take you through a regular Brew Day, whether you are a brand new brewer or a sophisticated 3 Vessel IPA All Grain Brewer.',
    'The amount of automation and complexity of the Brewery is up to you. It can be very simple, like reading a step by step guide for you brewing one of those new No Boil kits, or a complex eight Hop, All Grain, Multi Step Mash, Fly Sparge brew, and the last Hop Drop in the whirlpool at 152°F (66.7°C) and held for 04:22. And it can do this without writing a single line of code.',
    'Fortunately, there is coding available if you want to create or modify a Process. Unfortunately, Process coding involves a learning curve. Hopefully, with the way it was designed, the standard samples, the error handling and the predictive text, the learning curve is a ladder and not a mountain. And you may never have to do it, but it is available.',
  ],
  first: 'And now for that 1st Question:',
};
// the screens before question 1, in Fritz's order (at -6 is the first)
// (the start page, 1.6, is the Units page since 2026-12-29: his 1.6 picture puts his start words and question 1 on one page)
export const SETUP_INTRO = ['welcome', 'guide', 'tick', 'drop', 'hot'];
// the number at the top of each intro page, given page by page (OakBarn Brewery, 2026-12-01: "Add the 1.1 at the Top and Renumber every Dialog
// in the interview. If it seems that it is a daughter Dialog use 1.1a"; "I will put the page numbers on 1 by 1")
export const SETUP_INTRO_NUMS = { welcome: '1.1', guide: '1.2', tick: '1.3', drop: '1.4', hot: '1.5' };
// question 1, the Units, is page 1.6 with the start words above it (OakBarn Brewery, 2026-12-29, his 1.6 picture)
export const UNITS_PAGE = '1.6';

export const SETUP_QUESTIONS = [
  // ---- 1 and 2: must be answered (Skip shows 🚫 Not allowed)
  // Question 1 (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected; "Have all the Next Do Not Enter until a tick
  // is made"): the words before the question (lead), then the question as Tick Boxes (tick: true); every Next ▶ has the ⛔ until one
  // is ticked
  { id: 'units', step: 'Units', kind: 'pick', tick: true, save: 'defaults', must: true,
    // his 1.6 picture (2026-12-29): the start words first (startWords: SETUP_START), then one paragraph; the Two Examples are gone
    startWords: true,
    lead: ['What Units do you prefer to work in? There are only two choices: US or Metric. This is only how your data and entries are handled. One is not more precise than the other, as the limitations of precision are more based on the physical nature of the hardware, like a Temperature Probe. All calculations and stored data are always kept as metric, and this choice only affects what you see or enter on the screen.'],
    head: 'US or Metric Units? Choose One.',
    noAsk: true,
    ask: 'US or Metric Units? Choose One.',
    why: '',
    choices: [['US', 'US', 'gallons, pounds, °F'], ['Metric', 'Metric', 'liters, kilograms, °C']],
    start: ctx => ctx.defaults?.units === 'Metric' ? 'Metric' : 'US' },
  // Question 2 (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected; "All on one screen so get rid of reference to
  // any follow-up question above as there are none. So it does become two simple questions"): the four Brewer Types as Tick Boxes, in
  // his words; All Grain, Mill own Grain is All Grain (own Grain Mill). (Before: a follow-up "Do you grind your own grain?" after All Grain.)
  { id: 'brewerType', step: 'Brewer Type', kind: 'pick', tick: true, save: 'defaults', must: true,
    lead: ['What type of Brewer are you now? Skynet can grow as you do when you step up to more complex brewing, and can aid you in doing that, but even a novice brewer could build a complicated automated system on Skynet, as tools are not restricted by brewer type. This is simply an aid to get the Skynet Panel to look like YOUR Brewery as much as possible. This will help steer the interview.',
      'Again, there is no wrong answer. Choose the one you think best fits you (or choose the next level if you are ready and want Skynet to be at that level).'],
    // his 3.1 picture (OakBarn Brewery, 2026-12-01, spelling corrected): the words before in a bigger font that fills the page, then two
    // bigger lines that stand out
    bigLead: true,
    // "Second Question:" over his two lines (OakBarn Brewery, 2026-12-29, his 3.1 picture)
    preHead: 'Second Question:',
    head: 'This only helps steer the Interview. All things are available in Skynet at all times.',
    ask: 'What is YOUR Highest Level of Brewing?',
    why: '',
    choices: ctx => BREWER_TICKS.filter(([k]) => ctx.brewerTypes.some(([t]) => t === k)),
    start: ctx => { const t = ctx.defaults?.brewerType; return ctx.brewerTypes.some(([k]) => k === t) ? t : ctx.brewerTypeDefault; } },
  // the Plan, right after Brewer Type (OakBarn Brewery, 2026-12-08, his Plan picture and "Move Plan before Brewery"): what kind of pot brewer,
  // then a page for that kind; One Pot first (his "Plan :One Pot Brewer" picture), the others to come
  // tickNear: each Tick Box right beside its name (OakBarn Brewery, 2026-12-14: "much further to the left next to the labels")
  { id: 'potKind', step: 'Brewer Type', plan: true, kind: 'pick', tick: true, tickCol: true, tickNear: true, startTicked: true, save: 'defaults', ifSet: true,
    // his words over the Tick Boxes (OakBarn Brewery, 2026-12-14, his 804 test "Brewer Type: 3.2" picture), in place of "Only Click One Box"
    head: 'Plan', ask: 'What is YOUR current setup?', noAsk: true, noWhy: true, why: '',
    paras: ['What is YOUR current setup? How do YOU brew? This helps guide the interview only and does not restrict any features in Skynet; '
      + 'it only sets up the Brewery to be the one you have now. Skynet can grow with you if you change, but to get brewing, choose YOUR '
      + 'mode now. If not sure, pick your best guess.'],
    // an Importer's file in the Import folder (C:\Brewing\Import): one more Tick Box FIRST, above the others, with his import words under it
    // (OakBarn Brewery, 2026-12-23: "Move the tick box up"), ticked to
    // start; with it ticked Next starts the interview for an import, another Tick Box starts from scratch (OakBarn Brewery, 2026-12-14, his
    // Brewer Type 3.2 picture: "This section Pops up if it discovers files in the c:\brewing\import sub folder")
    // the .brucfg Import Tick Box in the row, right after BIAB Brewer, each Tick Box in front of its words (OakBarn Brewery, 2027-01-01,
    // his 3.2 picture: "the Tick Boxes in front of the choice as the way it was was confusing"); his import words under the row
    tailParas: ctx => ctx.importFound ? IMPORT_PLAN_PARAS : [],
    // only when the Importer exported a file (OakBarn Brewery, 2027-01-01, his 3.2 picture: "only displays if Importer file exported";
    // picked "Hide it", Rule 11.3 changed): with none, the Importer is opened from its own Desktop or Start Menu shortcut
    choices: ctx => [...POT_KINDS, ...(ctx?.importFound ? [POT_IMPORT] : [])],
    start: ctx => ctx?.importFound && (!ctx.defaults?.potKind || ctx.defaults.potKind === 'import') ? 'import' : POT_KINDS.some(([k]) => k === ctx?.defaults?.potKind) ? ctx.defaults.potKind : '' },
  { id: 'onePot', step: 'Brewer Type', plan: true, kind: 'potplan', save: 'defaults', when: { potKind: 'one' }, rows: ONE_POT_ROWS,
    head: 'Plan: One Pot Brewer', ask: 'The one that fits you best. Your Plan is made from it.', noWhy: true,
    why: 'Tick the one that fits. How the pot is heated is asked on the Brewery step.',
    start: ctx => onePotStart(ctx.defaults?.onePot) },

  // Use Voice Commands (OakBarn Brewery, 2026-12-11: "a Check Box for Voice Commands that is in settings and the interview"; 2026-12-19:
  // "We could also put this early in the Skynet Panel"; "It could be a Default in the MQTT Section Use Voice Commands, If No, never show the
  // user anything about voice commands"; Rule 6.18): asked at the end of step 2, after Brewer Type and the Plan (2026-12-19: "That dialog is BEFORE
  // the import so it needs to be moved to after what type of Brewer"), before any box that has a Voice Command. With .brucfg Import ticked
  // on the Plan and the Importer's file holding its answer, it starts answered with it and Next goes past it (app.js importVoiceTake). The same tick as
  // Settings > MQTT and voice. Yes: every dialog shows its Voice Command, which starts the same as its Label. No: nothing about Voice
  // Commands shows; Skynet keeps each one (its Label's words, a number added when two are the same) behind the scenes.
  { id: 'voiceCommands', step: 'Brewer Type', kind: 'yesno', tick: true, save: 'defaults', must: true,
    ask: 'Will you use Voice Commands (Alexa, Google Home or Siri, through Home Assistant)?',
    why: 'Yes: each Device and Widget shows its Voice Command, which starts the same as its Label, and a new one starts with its .API at Read & Control, so the voice assistant can use it. No: Skynet shows nothing about Voice Commands and keeps them for you behind the scenes, and a new item starts with its .API Off. You can change it later in Settings > MQTT and voice.',
    start: ctx => ctx.defaults?.voiceCommands !== false },

  // ---- 3 Brewery: the Brewery Equipment Interview (Panel Update 17, items 5, 8, 9: "Equipment in the Brewery you have or Building
  // and we will expand this to several questions"; "Can skip"; Pipe size and Hose size "Under the Equipment Branch")
  // one page with its first question (OakBarn Brewery, 2026-11-28: "Make into one Dialog"): join: true
  { id: '_brewery', step: 'Brewery', kind: 'branch', save: 'none', join: true,
    ask: 'The Brewery Equipment Interview',
    why: 'A few questions about the equipment in the brewery you have, or the one you are building. Next ▶ starts it. Skip keeps Skynet\'s own answers for all of them; you can change each one any time on ☰ Menu > Default settings.' },
  // Brewery Vessels: the questions that work out the Brewer Level (from one pot on the stove, 1, to All Grain Plus, 9). Skynet uses the
  // Level to pick the Schema Template, the Level of a new Brewing Tab and the Brew Day steps that fit
  // the first Brewery question, for every Brewer Type (OakBarn Brewery, 2026-11-27: "Create the first brewery question which will be
  // for all brewers regardless of type. Number of Vessels"): Tick Boxes, like questions 1 and 2
  // (2026-11-27 later: a box to type a number in, 1 to 10, and the interview branches on it)
  { id: 'vesselCount', step: 'Brewery', kind: 'num', save: 'defaults', min: VESSELS_MIN, max: VESSELS_MAX,
    head: 'Number of Hot Side Vessels',
    ask: 'How many Hot Side vessels do you have (or are you building)?',
    // beside the number box (his 4.1 picture)
    after: `From ${VESSELS_MIN} to ${VESSELS_MAX} maximum`, noWhy: true,
    // his note beside it (OakBarn Brewery, 2026-12-14, his 4.1 picture, spelling corrected)
    afterNote: `(${VESSELS_MAX} maximum on the Hot Side, because of the screen size limits of a single Tab. More vessels can be created on a separate Tab.)`,
    why: 'For every Brewer Type. Count the Kettles, Mash Tuns and Hot Liquor Tanks (HLT), not the fermentors. The next questions depend on the number.',
    start: ctx => String(vesselStart(ctx.defaults, 'vesselCount')) },
  // one vessel: how is it heated? (OakBarn Brewery, 2026-11-27, his "1 vessel" page: "If one Vessel. Next question: How is the vessel
  // heated? 7 Tick Boxes"), his seven in his order
  // place: the Internal Electric Element asks where it is on the vessel, under its Tick Box on the same page (OakBarn Brewery, 2026-11-28:
  // "Still missing where on vessel"); it is the element of the vessel's parts
  // no "Skip keeps Skynet's answer" line under the heat Tick Boxes (OakBarn Brewery, 2026-11-30, his picture with it crossed out)
  { id: 'vesselHeat', group: 'vesselQ', lbl: 'vesselLabel', noneTick: 'noheat', noSkipLine: true, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { vesselCount: '1' }, place: { tick: 'element', parts: 'vesselParts', part: 'element' },
    ask: 'How is the vessel heated?', why: 'Tick the one that heats your vessel.',
    // a One Pot Brewer's Skynet Control? starts unticked (his Plan's Internal Heating Element row started on External Controller): ticked,
    // the Brewery questions are asked as usual
    sky: { ticks: Object.keys(HEAT_SKY_START), key: 'vesselSkynet', safety: 'vesselContactor', start: (k, a) => a?.potKind === 'one' ? false : skyDefaultOf(k, HEAT_SKY_START[k]), tip: () => HEAT_SKY_TIP },
    onPickPop: { aiomanual: AIO_POP }, tickRow: 5, choices: ONE_HEATS, start: ctx => { const h = ctx.defaults?.vesselHeat === 'aiocontrol' ? 'aiomanual' : ctx.defaults?.vesselHeat; return ONE_HEATS.some(([k]) => k === h) ? h : ''; } },      // an earlier Controllable pick is the hand-set All in One now
  // one All in One: pick its picture (a Vessel Template), or Build it from parts
  { id: 'vesselAio', step: 'Brewery', kind: 'potpick', pics: AIO_PICS, save: 'defaults', ifSet: true, when: { vesselCount: '1', vesselHeat: AIO_HEATS }, head: a => oneHeat(a).head,
    ask: 'Choose the All in One that matches yours:', why: 'Click its picture, then Next ▶. Not here? Build it from parts asks where each part is.',
    choices: AIO_PICKS, start: ctx => AIO_PICKS.some(([k]) => k === ctx.defaults?.vesselAio) ? ctx.defaults.vesselAio : '' },
  // a One Pot Brewer with no Skynet Control: the Size and the Temperature of the pot on one page, in place of its parts, box and size pages
  // (OakBarn Brewery, 2026-12-08: "we would still like some answers about the Pot size"; Label, Size, Height and Diameter, Temperature;
  // "ask the question in the same way in the One Pot, Two Pot Dialogs": the Temperature Probe Tick Box, then its Probe Type list)
  { id: 'vesselOnePot', step: 'Brewery', kind: 'onepotsize', save: 'defaults', when: { vesselCount: '1' }, show: a => onePotPlan(a), head: 'One Pot Brewer: your Pot',
    ask: 'The size of your pot and its Temperature:', noWhy: true, start: ctx => ctx.defaults?.vesselSize || '', why: 'Type the inside Height and Diameter: Skynet works out the Volume and draws the pot to size.' },
  // one vessel, built from the answers (its parts start with what its heat adds: an Internal Electric Element's element and probe)
  ...buildRows('vessel', 'your vessel', a => oneHeat(a).head, { vesselCount: '1', vesselHeat: Object.keys(ONE_VESSEL_HEATS) },
    (ctx, a) => ctx.defaults?.vesselParts ? partsClean(ctx.defaults.vesselParts)
      : Object.fromEntries((ONE_VESSEL_HEATS[a?.vesselHeat]?.adds || []).filter(k => PART_SPOT[k] && (k !== 'element' || a?.vesselHeat === 'element')).map(k => [k, PART_SPOT[k]])),
    ctx => ctx.defaults?.vesselSize, a => onePotPlan(a) ? false : AIO_HEATS.includes(a?.vesselHeat) ? a?.vesselAio === 'build' : true),
  // 2 to 6 vessels: the same questions for Vessel 1, then Vessel 2, and on to the last one
  ...ALL_VESSEL_ROWS,
  // Brewing Processes: after the last vessel, as only then is it known how many vessels could do each job (OakBarn Brewery, 2026-12-14, his
  // 4.39 Vessel # 6 picture: "it has to be at the end of the Vessel Build as there may only be one"; "I actually use both my DigiBoil and
  // BrewZilla for extra HLTs, or I have done a second batch at the same time as the primary batch"). Shown only when two or more vessels could
  // do one job; every one of them is on Choose until picked here (or on its vessel's box: the same pick, like a clone)
  { id: 'vesselProcs', step: 'Brewery', kind: 'procpick', save: 'defaults', noSkip: true, mustEnd: true, noWhy: true,
    when: { vesselCount: Array.from({ length: VESSELS_MAX - 1 }, (_, i) => String(i + 2)) }, show: a => processSharedOf(a).length > 0,
    head: 'Brewing Processes', ask: 'More than one vessel can do these. Pick the Process name each vessel uses:',
    why: 'A Process name is the Temperature that vessel\'s probe reads, in any Process line: wait skn_HLT_Temp_1 >= 168 waits until that vessel reads 168. Each name goes to one vessel only. Pick None for a vessel that does not do that job, for example a BrewZilla used only as an extra HLT.',
    start: () => true },
  // the Cold Side: for every Brewer Type, after the Hot Side
  { id: 'fermentorCount', step: 'Brewery', kind: 'num', save: 'defaults', min: FERMENTORS_MIN, max: FERMENTORS_MAX,
    head: 'Cold Side: Number of Fermentors',
    ask: `How many fermentors do you have (or are you building)? Type a number from ${FERMENTORS_MIN} to ${FERMENTORS_MAX}.`,
    why: 'Count the fermentors you brew into. The next questions ask about each one.',
    start: ctx => fermentorCountOf(ctx.defaults?.fermentorCount) ? String(ctx.defaults.fermentorCount) : '' },
  ...FERMENTOR_ROWS,
  { id: 'allInOne', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults', when: { vesselCount: '1' },
    ask: 'Is it an All In One?',
    why: 'One electric vessel with a basket and a pump built in (BrewZilla, Grainfather, Foundry ...).',
    start: ctx => vesselStart(ctx.defaults, 'allInOne') },
  { id: 'kettleOutlet', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults', when: { vesselCount: '1', allInOne: false },
    ask: 'Does your kettle have an outlet (a ball valve low on the side)?',
    why: 'No: you pour or siphon.',
    start: ctx => vesselStart(ctx.defaults, 'kettleOutlet') },
  { id: 'kettlePump', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults', when: { vesselCount: '1', allInOne: false },
    ask: 'Do you have a pump (whirlpool, transfer or chiller)?',
    why: 'A pump with your stove top kettle.',
    start: ctx => vesselStart(ctx.defaults, 'kettlePump') },
  { id: 'pumpCount', step: 'Brewery', held: true, kind: 'pick', save: 'defaults', when: { vesselCount: '2' },
    ask: 'How many pumps?', why: 'The pumps that move your wort and water between the two vessels.',
    choices: PUMP_COUNTS, start: ctx => String(vesselStart(ctx.defaults, 'pumpCount')) },
  { id: 'recirculate', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults', when: { vesselCount: VESSELS_3UP },
    ask: 'Do you recirculate the mash (HERMS or RIMS) with two pumps and motorized valves?',
    why: 'No: HLT, Mash Tun and Kettle with one pump, like the 3 Vessel sample.',
    start: ctx => vesselStart(ctx.defaults, 'recirculate') },
  { id: 'allGrainPlus', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults', when: { vesselCount: VESSELS_3UP },
    ask: 'Do you also have controlled fermentors, motorized valves and a tap water Supply Manifold?',
    why: 'Yes: All Grain Plus, the top Brewer Level.',
    start: ctx => vesselStart(ctx.defaults, 'allGrainPlus') },
  // Piped Manifold (OakBarn Brewery, 2026-11-26: "add a settings default Piped Manifold as a boolean"): Yes goes to the Branch Manifold: Pipe size and Hose size (Default settings markup, 2026-11-26: "Add Piped Manifold Question If Yes go to Branch Manifold")
  { id: 'pipedManifold', step: 'Brewery', held: true, kind: 'yesno', save: 'defaults',
    ask: 'Is your brewery a Piped Manifold?',
    why: 'Yes: your vessels and pumps are joined by fixed pipes and valves (a manifold), like the 3 Vessel sample. No: you move hoses by hand. Yes: Skynet asks about your pipes and hoses next.',
    start: ctx => ctx.defaults?.pipedManifold === true },

  { id: 'defPipeSize', step: 'Brewery', held: true, kind: 'pick', save: 'defaults', when: { pipedManifold: true },
    ask: 'What size are most of your pipes?',
    why: 'A new pipe on a Tab starts at this size. You can change any pipe later.',
    choices: ctx => ctx.pipeSizes,
    start: ctx => ctx.defaults?.defPipeSize || '0.5' },
  { id: 'defHoseSize', step: 'Brewery', held: true, kind: 'pick', save: 'defaults', when: { pipedManifold: true },
    ask: 'What size are most of your hoses?',
    why: 'A new hose on a Tab starts at this size. You can change any hose later.',
    choices: ctx => ctx.hoseSizes,
    start: ctx => ctx.defaults?.defHoseSize || '0.5' },

  // ---- 4 Manifold: the Manifold Interview, starting with the Pumps (OakBarn Brewery, 2026-11-29); Chillers, RIMS and the rest come
  // later. One page with its first question, like the Brewery
  { id: '_manifold', step: 'Manifold', kind: 'branch', save: 'none', join: true,
    ask: 'The Manifold Interview',
    why: 'The pumps that move your wort and water. Next ▶ starts it. Skip keeps Skynet\'s own answers; you can change each one any time on ☰ Menu > Default settings.' },
  { id: 'pumpTotal', step: 'Manifold', kind: 'num', save: 'defaults', min: PUMPS_MIN, max: PUMPS_MAX,
    head: a => onePotBrewer(a) ? 'Transfer Pump' : 'Number of Pumps', defPump: a => !onePotBrewer(a), under: a => aioPumpInAny(a) ? [AIO_PUMP_COUNT_LINE] : [],
    // the same look as the Number of Hot Side Vessels page (OakBarn Brewery, 2026-12-03, his 5.1 picture: "Just repeat the look though out
    // all the dialogs so they are consistent from one Dialog to the next. KISS and the same"): its range beside the box
    // a One Pot brewer (OakBarn Brewery, 2027-01-01, his 5.5 picture: "Reword this for a one pot brewer saying this is just in case they have
    // a manual transfer Pump. If they have none, just Skip"; "with 1 Pot no automation a transfer pump may be in the mix"): the only pump question
    ask: a => onePotBrewer(a) ? 'Do you have a manual Transfer Pump? How many?' : 'How many pumps do you have (or are you building)?',
    whyOnePot: 'This is just in case you have a pump that you switch on by hand to move wort or water. If you have none, just click Skip.',
    after: `From ${PUMPS_MIN} to ${PUMPS_MAX} maximum`, noWhy: true,
    why: 'Count the pumps that move wort and water: 0 for none. The next questions ask about each one.',
    // starts on 0, never blank (OakBarn Brewery, 2027-01-01, his 5.1 picture: "Why not defaulted to zero?"); an import still fills in its pumps
    start: ctx => pumpTotalOf(ctx.defaults?.pumpTotal) != null ? String(ctx.defaults.pumpTotal) : String(PUMPS_MIN) },
  ...PUMP_ROWS,
  // Water (OakBarn Brewery, 2026-12-04: "the whole water thing needs to be optional and if water chosen a second option for SPG"; "Water
  // is Option in setup interview then on Hamburger Menu"): one page of Tick Boxes, never a follow-up question. Made once the build is
  // saved (public/watertabs.js); later on ☰ Menu > Water and SPG Tabs
  { id: 'hoseFill', step: 'Manifold', kind: 'num', save: 'defaults', byUnits: true, min: 1, max: 3600, show: a => automateOff(a),
    head: 'Water', ask: a => `How long does your hose take to fill ${a?.units === 'Metric' ? '4 liters' : '1 gallon'} (seconds)?`,
    why: HOSE_FILL_WHY, caveat: HOSE_CAVEAT, safety: { text: SAFETY_TEXT, big: SAFETY_BIG },
    start: (ctx, a) => { const x = +ctx.defaults?.hoseSpg; return x > 0 ? String(Math.round((a?.units === 'Metric' ? x * 4 / L_PER_GAL : x) * 10) / 10) : ''; } },
  { id: 'waterTabs', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', show: a => !automateOff(a),
    head: 'Water', ask: 'Do you want a Water Tab to fill your vessels?',
    why: 'Water Tab: a Fill button for each vessel. It asks how much, sets the manifold and fills by time from its SPG (seconds per gallon), then asks what went in. SPG Tab: each fill rate to view or set by hand, and an SPG Calibrate button that times a fill of each vessel. Both are made when you save the build, and you can make them later on ☰ Menu > Water and SPG Tabs.',
    choices: WATER_PICKS, noWhy: true,
    // his words on the page under the Tick Boxes, spelling corrected (OakBarn Brewery, 2026-12-19, his 5.6 picture): first the red Safety
    // box, then what each choice means
    safety: { text: SAFETY_TEXT, big: SAFETY_BIG },
    belowTicks: [
      WATER_BEHIND,
      'No Water Tab: the Brew Day asks you how many minutes each transfer runs, instead of using an SPG. You can still watch the transfers, or set up your own or change the Standard Skynet Processes (scripts).',
      // changed 2026-12-29 (OakBarn Brewery: "Water Tab is the same Water Tab on the Water Tab and SPG"): the grid asks how much, not a time
      'Water Tab. A Fill button for each vessel and a grid for Vessel to Vessel transfers: each asks how much, and Skynet times it by the SPG behind the scenes.',
      'Water Tab and SPG Tab. The SPG is a Seconds per Gallon transfer rate. It is built by trial and error and can be updated on a regular basis based on actual transfers. It is set by a Setting Process or the first time a transfer is made. It constantly self-improves the rate (with your choice to update or not). It requires that the pumps and manifold be the same, or the rate may change. It also requires that the pressure of the tap water is the same for any tap water fills. A constant pressure reducer can be placed on the tap water outlet to maintain a constant pressure.',
      'You can change your choice under the ☰ Menu > Water and SPG Tabs.',
      'A Water Profile in a Recipe can have some effect on how vessels are filled or not.'],
    // Water Tab and SPG Tab to start (2026-12-24: "have water tab and spg as the default"); a saved answer is kept
    start: ctx => WATER_PICKS.some(([k]) => k === ctx.defaults?.waterTabs) ? ctx.defaults.waterTabs : 'spg',
    under: (a, ctx) => tapValveKnown(ctx) ? [] : [WATER_TAP_NOTE] },

  // Pre-Made Processes and Pre-Made Manifolds (OakBarn Brewery, 2026-12-08, his page): first the words, then the Manifold now; Yes: its
  // pumps and valves; No: plan one now or draw your own; then the Manifolds to pick from, then the Processes
  { id: 'premadeIntro', step: 'Manifold', kind: 'info', save: 'none', show: a => !onePotBrewer(a),      // One Pot: 5.8 explains each choice (2027-01-01)
    head: 'Brew Process', ask: 'Pre-Made Processes and Pre-Made Manifolds', readme: PREMADE_PAGE, why: 'Next ▶ goes on.' },
  { id: 'haveManifold', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true,
    head: 'Your Manifold', ask: 'Do you have a Manifold now?',
    // his paragraph under Yes and No (OakBarn Brewery, 2027-01-01, his 5.4 picture, grammar fixed)
    why: 'The pipes, hoses and valves that join your vessels and pumps.',
    belowTicks: [MANIFOLD_SIMPLE],
    choices: YES_NO_TICKS, start: ctx => ctx.defaults?.haveManifold || '' },
  { id: 'mfPumps', step: 'Manifold', kind: 'num', save: 'defaults', ifSet: true, min: PUMPS_MIN, max: PUMPS_MAX, when: { haveManifold: 'yes' },
    // a One Pot brewer (OakBarn Brewery, 2027-01-01, his 5.5 picture: "Reword this for a one pot brewer saying this is just in case they have
    // a manual transfer Pump. If they have none, just Skip")
    // not asked of a One Pot brewer: Number of Pumps asks about a manual Transfer Pump instead, and it is the Manifold's too (2027-01-01)
    show: a => !onePotBrewer(a),
    head: 'Your Manifold', ask: a => `According to your answers, you have ${pumpTotalOf(a?.pumpTotal) ?? 0} pumps now. How many Pumps do you want in the Manifold?`,
    after: `From ${PUMPS_MIN} to ${PUMPS_MAX} maximum`,
    why: 'Only the pumps in the Manifold, the ones that move wort and water between your vessels. A pump that is part of a vessel (an All in One) is already set with its vessel. It starts on the pumps you have now.',
    // his words and an electricity caveat under the hint (OakBarn Brewery, 2026-12-28, his 5.9 picture, spelling corrected)
    under: a => [...(automateOff(a) ? [] : ['Additional Pumps will be added as Manual Pumps. You can change them to Skynet Control once you have wired them to be controlled by Skynet.']),
      '⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.'],
    start: (ctx, a) => ctx.defaults?.mfPumps != null && ctx.defaults.mfPumps !== '' ? String(ctx.defaults.mfPumps) : String(pumpTotalOf((a ?? ctx.defaults)?.pumpTotal) ?? '') },
  { id: 'mfValves', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { haveManifold: 'yes' },
    head: 'Your Manifold', ask: 'Does it have valves in the Manifold?',
    why: 'Manual valves you turn by hand, or Motorized valves Skynet turns.', whyNoAuto: 'Manual valves you turn by hand.',
    // One Pot (2027-01-01: "They could add valves and have a more sophisticated brewery set up if they have been brewing for a while")
    whyOnePot: 'This is just in case you have added valves besides the pot\'s spigot. If you have none, just click Skip.',
    // his words under the hint (OakBarn Brewery, 2026-12-17, his 5.10 picture)
    under: ['These are other valves and do not include any added to a Vessel earlier.'],
    choices: YES_NO_TICKS, start: ctx => ctx.defaults?.mfValves || '' },
  { id: 'mfManual', step: 'Manifold', kind: 'num', save: 'defaults', ifSet: true, min: MF_VALVES_MIN, max: MF_VALVES_MAX, when: { haveManifold: 'yes', mfValves: 'yes' },
    head: 'Your Manifold', ask: 'How many Manual Valves?', after: `From ${MF_VALVES_MIN} to ${MF_VALVES_MAX} maximum`,
    why: 'The valves on the Manifold you turn by hand.',
    start: ctx => mfValvesOf(ctx.defaults?.mfManual) != null ? String(ctx.defaults.mfManual) : '' },
  { id: 'mfMotor', step: 'Manifold', kind: 'num', save: 'defaults', ifSet: true, min: MF_VALVES_MIN, max: MF_VALVES_MAX, when: { haveManifold: 'yes', mfValves: 'yes' },
    // an import that found no motorized valves skips this page (OakBarn Brewery, 2026-12-19, his 5.12 test: "did not get the imported
    // number; if none, skip"): the answer is 0, so How are the Motorized Valves operated? is skipped too
    show: (a, ctx) => !importNoValves(a, ctx),
    head: 'Your Manifold', ask: 'How many Motorized Valves?', after: `From ${MF_VALVES_MIN} to ${MF_VALVES_MAX} maximum`,
    why: 'The valves on the Manifold Skynet turns, each from a Port.',
    start: ctx => mfValvesOf(ctx.defaults?.mfMotor) != null ? String(ctx.defaults.mfMotor) : '' },
  { id: 'mfMotorWiring', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { haveManifold: 'yes', mfValves: 'yes' },
    show: a => (mfValvesOf(a?.mfMotor) ?? 0) > 0,
    head: 'Your Manifold', ask: 'How are the Motorized Valves operated?',
    why: '2 Wire Reverse Polarity: swapping + and - opens or closes it. One Port, through a relay with NC and NO contacts (or two Ports with an H-bridge). 2 Wire Spring RTN (Spring Return): power moves it, and a spring moves it back when the power is off. One Port. 3 Wire on/off: a common wire, an Open wire and a Close wire. Power goes to one or the other, never reversed, so each valve takes two Ports. 5 Wire Reverse Polarity: run the same as 2 Wire Reverse Polarity; its other wires only light a lamp.',
    choices: MF_MOTOR_WIRING, start: ctx => ctx.defaults?.mfMotorWiring || '' },
  { id: 'mfPlanNow', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { haveManifold: 'no' },
    head: 'Your Manifold', ask: 'Do you want to plan a Manifold now: a Pre-Made one, or Draw my Own on the Manifold Grid?',
    why: 'Yes: the next page has the Pre-Made Manifolds and Draw my Own (the Manifold Grid) to pick from. No: you can add one, or draw your own, any time.',
    choices: YES_NO_TICKS, start: ctx => ctx.defaults?.mfPlanNow || '' },
  { id: 'mfFuture', step: 'Manifold', kind: 'info', save: 'none', when: { haveManifold: 'no', mfPlanNow: 'no' },
    head: 'Your Manifold', ask: 'A Manifold any time', readme: FUTURE_MANIFOLD_PAGE, why: 'Next ▶ goes on.' },
  // asked outright before the Manifold is picked (OakBarn Brewery, 2026-12-27: "And in the Interview need to ask if they ever fly sparge"):
  // only where it changes the Manifold (3 vessels and 2 pumps: its two Fly Sparge valves); Yes, even sometimes, puts them in, and with them
  // open it Batch Sparges too
  // the Fermentor Room Manifold (OakBarn Brewery, 2026-12-27: "Interview question if they have a fermentor room manifold if not, QD Hose"):
  // Yes, the Fermentor outlet ends on the Tab Link to the Fermentor Tab; No, on a Quick Disconnect hose put on the fermentor
  // not for a One Pot brewer (OakBarn Brewery, 2027-01-01, his 5.7 picture: "1 pot this goes away"): a plain hose to the fermentor
  { id: 'fermManifold', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, show: a => !onePotBrewer(a) && mfShowPick(a) && premadeFits(mfPlanOf(a).vessels, mfPlanOf(a).pumps),      // only Skynet's Manifolds use it
    head: 'Your Manifold', ask: 'Do you have a Fermentor Room Manifold?',
    why: 'Fixed pipes and valves that take the wort to your fermentors. Yes: the Fermentor outlet of Skynet\'s Manifold ends on a Tab Link to your Fermentor Tab. No: it ends on a Quick Disconnect hose you put on the fermentor.',
    choices: YES_NO_TICKS, start: ctx => ctx.defaults?.fermManifold || '' },
  { id: 'flySparge', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, show: a => mfShowPick(a) && mfPlanOf(a).vessels === 3 && [1, 2].includes(mfPlanOf(a).pumps),      // 2 vessels: one pot is both the hot water and the kettle, so no Fly Sparge
    head: 'Your Manifold', ask: 'Do you ever Fly Sparge?',
    why: 'Fly Sparge: hot water is sprinkled on the grain while the wort drains slowly into the Boil Kettle, so both pumps run at once. Batch Sparge: drain, add hot water, stir, rest, drain again. Yes, even if only sometimes: Skynet\'s Manifold gets two more valves so both pumps can run at once, and it still does Batch Sparge. No: those two valves are left out.',
    choices: YES_NO_TICKS, start: ctx => ctx.defaults?.flySparge || '' },
  { id: 'mfPick', step: 'Manifold', kind: 'pick', tick: true, save: 'defaults', ifSet: true, show: a => mfShowPick(a),
    head: 'Your Manifold', ask: 'Pick a Pre-Made Manifold, or Draw my Own',
    why: "Skynet's Pre-Made Manifold is made from your vessels and the pumps in the Manifold, with your valves on it; it goes with the Pre-Made Processes. The Fermentor outlet is a valve on the pump's outlet that sends the wort to a fermentor. Draw my Own: you draw it on the Manifold Grid (circles and lines) and Skynet builds it, or you draw it on the Build Tab.",
    choices: (ctx, a) => mfPicksFor(a ?? ctx?.defaults), under: a => { const w = mfPickWords(a); return [...(a?.mfRepick ? [MF_REPICK_LINE] : []), ...(w ? [w] : []), ...(a?.flySparge === 'yes' && mfPlanOf(a).vessels === 3 && mfPlanOf(a).pumps === 1 ? [MF_FLY_ONE_PUMP] : []), ...(mfPicksFor(a).some(([k]) => k !== 'own') ? [MF_PARTS_CAVEAT] : [])]; },
    onPickPop: Object.fromEntries(MF_PICKS.filter(([k]) => k.startsWith('skynet')).map(([k]) => [k, MF_PARTS_POP])),
    // One Pot with no valves added: the hose choice to start (2027-01-01)
    start: (ctx, a) => !mfPickStale(a ?? ctx?.defaults, ctx?.defaults) && mfPicksFor(a ?? ctx?.defaults).some(([k]) => k === ctx.defaults?.mfPick) ? ctx.defaults.mfPick
      : (x => onePotBrewer(x) && mfPlanOf(x).manual === 0 ? (mfPlanOf(x).pumps ? 'hosePump' : 'hose') : '')(a ?? ctx?.defaults ?? {}),
    // Draw my Own: the Manifold Grid as it was left (OakBarn Brewery, 2026-12-13, Rule 5.48); its ▦ button opens it
    optTicks: a => String(a?.mfPick || '').startsWith('skynet') && mfPicksFor(a).some(([k]) => k === a.mfPick) && mfShared(mfPlanOf(a).vessels, mfPlanOf(a).pumps),
    svg: (a, ctx) => String(a?.mfPick || '').startsWith('skynet') && mfPicksFor(a).some(([k]) => k === a.mfPick) ? premadeSvg(mfPlanOf(a)) : a?.mfPick === 'own' && ctx?.defaults?.mfGrid ? mgSvg(mgFromFile(ctx.defaults.mfGrid).m || { nodes: [], lines: [] }, { scale: 0.7 }) : '' },

  // the premade Brew Processes (OakBarn Brewery, 2026-12-08: "make the premade process part of the new build as an option prior to the
  // interface"): one page of Tick Boxes, Skynet's picks to start; built with the brewery's own Devices once the build is saved
  // Standard Brew Day Processes (OakBarn Brewery, 2026-12-29, his 5.15 picture, spelling corrected): a table of the standard steps for
  // No Boil, Extract and Grain; every step is built, the only choice is the Whirlpool (Whirlpool and Chill, or Chill alone)
  { id: 'brewProcs', step: 'Manifold', kind: 'procticks', save: 'defaults',
    head: 'Standard Brew Day Processes', ask: 'Standard Brew Day Processes', noAsk: true, noWhy: true,      // his heading alone (no Brew Process heading over it, no question under it)
    why: STD_PROCS_WORDS,
    choices: BREW_STEPS,
    start: (ctx, a) => brewStepsClean(ctx.defaults?.brewProcs) ?? brewStepsStart(a ?? ctx.defaults) },

  // ---- 5 Interface: right after the Manifold (some Brewery parts need an Interface and a Port first; a user can add most of the
  // information now and change it after the Interface is set). First question: Fritz's four Tick Boxes; each answer branches
  { id: 'automation', step: 'Interface', kind: 'pick', tick: true, save: 'defaults', ifSet: true,
    head: 'Interface', ask: 'How automated is your brewery?',
    why: 'Tick the one that fits you. Each one goes on to its own questions.',
    choices: AUTOMATION_PICKS, start: ctx => AUTOMATION_PICKS.some(([k]) => k === ctx.defaults?.automation) ? ctx.defaults.automation : '' },
  // New to IoT Arduino: the Read Me, then the Plan (pages to read: Next ▶ goes on)
  // (OakBarn Brewery, 2026-11-29: his Introduction to Arduino, one dialog per page, IOT_DIALOGS)
  ...IOT_DIALOGS.map((pg, i) => ({ id: 'ifaceIot' + (i + 1), step: 'Interface', kind: 'info', save: 'none', when: { automation: 'newiot' },
    head: `New to IoT Arduino ${i + 1} of ${IOT_DIALOGS.length}`, ask: pg.head, readme: pg.body,
    why: i + 1 < IOT_DIALOGS.length ? 'Next ▶ goes on to the next one. 📖 Read Me shows all of them together.' : 'Next ▶ goes on to the Plan. 📖 Read Me shows all of them together.' })),
  // New to IoT Arduino and Know IoT Brewery not Wired: the Plan
  // Plan page 1 (OakBarn Brewery, 2026-11-29, his picture): one Tick Box per line, the box at the right of his words
  { id: 'planKind', step: 'Interface', kind: 'pick', tick: true, tickCol: true, save: 'defaults', when: { automation: ['newiot', 'knowiot'] },
    head: 'Plan', ask: 'Only Click One Box',
    why: 'The one that fits you best. Your Plan is made from it.',
    choices: PLAN_KINDS, start: ctx => PLAN_KINDS.some(([k]) => k === ctx.defaults?.planKind) ? ctx.defaults.planKind : '' },
  // Plan page 2 (OakBarn Brewery, 2026-11-29, his picture): only for the four with no Automation
  { id: 'planNoAuto', step: 'Interface', kind: 'info', save: 'none', when: { automation: ['newiot', 'knowiot'], planKind: PLAN_NO_AUTO },
    head: 'Plan', ask: 'Not every Brewer wants or needs Automation', readme: PLAN_NO_AUTO_PAGE,
    why: 'Next ▶ goes on.' },
  // Plan page 2b (OakBarn Brewery, 2026-11-29, his picture): every brewer on the Plan, after page 1 (and page 2a for the four with no Automation)
  { id: 'planPumps', step: 'Interface', kind: 'info', save: 'none', when: { automation: ['newiot', 'knowiot'] },
    head: 'Plan', ask: '4. Pumps are Better!', readme: PLAN_PUMPS_PAGE, why: 'Next ▶ goes on.' },
  // Plan page 2c (OakBarn Brewery, 2026-11-29, his picture): every brewer on the Plan, after Pumps are Better
  { id: 'planValves', step: 'Interface', kind: 'info', save: 'none', when: { automation: ['newiot', 'knowiot'] },
    head: 'Plan', ask: 'Manual Valves', readme: PLAN_VALVES_PAGE, why: 'Next ▶ goes on.' },
  // then the Manual Valve on each Outlet and Tangential Inlet of the vessels built earlier (OakBarn Brewery, 2026-11-29: "ask only about
  // Manual Valves. There can be a skip if there is no valve or a motorized valve")
  ...VALVE_PAGES,
  // the Brain first, then the Interfaces (OakBarn Brewery, 2026-11-30: "5.19 as a question about the Brain First (Computer or Pi Tick Boxes)";
  // "If Pi is chosen, tell user a Hydrometer can connect to the Pi")
  { id: 'brainKind', step: 'Interface', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { automation: AUTOMATION_BRANCHES },
    // his words under the question, one or the other, no Skip line (his 5.17 picture, 2026-11-30)
    head: 'Your Brain', ask: 'What runs your Brain?', paras: BRAIN_PAGE, noSkipLine: true,
    why: 'The Brain is the computer that runs Skynet and talks to your Interfaces. Tick the one you want to have when finished setting up Skynet.',
    choices: BRAIN_KINDS, onPick: { pi: 'A Hydrometer can connect to the Raspberry Pi.' }, onPickPop: { pi: BRAIN_PI_POP },
    start: ctx => BRAIN_KINDS.some(([k]) => k === ctx.defaults?.brainKind) ? ctx.defaults.brainKind : '' },
  // every IoT answer gets here; Brewery Wired comes straight here
  { id: 'interfaceCount', step: 'Interface', kind: 'num', save: 'defaults', min: INTERFACES_MIN, max: INTERFACES_MAX, when: { automation: AUTOMATION_BRANCHES },
    head: 'How many Interfaces', ask: `How many Interfaces (boards) do you have, or plan to have? Type a number from ${INTERFACES_MIN} to ${INTERFACES_MAX}.`,
    why: 'An Interface is a board, such as an Arduino Mega, an ESP32 or a Raspberry Pi, that runs the Devices of your brewery.',
    // his words under it (OakBarn Brewery, 2026-12-04, his 6.18 picture; typos corrected)
    under: INTERFACES_WORDS,
    start: ctx => interfaceCountOf(ctx.defaults?.interfaceCount) != null ? String(ctx.defaults.interfaceCount) : '' },
  // then each Interface, one after the other, as Add Interface in a Schema
  ...IFACE_NUMS.map(n => ({ id: `iface${n}`, step: 'Interface', kind: 'iface', save: 'defaults', n,
    when: { automation: AUTOMATION_BRANCHES, interfaceCount: IFACE_NUMS.filter(c => c >= n).map(String) },
    head: a => `Interface ${n} of ${interfaceCountOf(a?.interfaceCount) ?? n}`, ask: `Set up Interface ${n}:`,
    // no TMI and no Skip here (OakBarn Brewery, 2026-11-30: "TMI. A user is brand new and has never seen the Add interface or even knows
    // what a Schema is. Just confusing!!!! And Skip does nothing here")
    why: 'Your board and how it is connected.', noWhy: true, noSkip: true,
    start: ctx => ifaceClean(ctx.defaults?.[`iface${n}`]) })),
  // every Interface on one page, after the last one (OakBarn Brewery, 2026-11-30, his picture: "This is how the Interface add should end
  // once all the interfaces have names and board types")
  { id: 'ifaceAll', step: 'Interface', kind: 'ifacesum', save: 'none', when: { automation: AUTOMATION_BRANCHES }, show: a => (interfaceCountOf(a?.interfaceCount) ?? 0) > 0,
    head: 'Your Interfaces', ask: 'Check each one', why: 'Every Interface, with its name and board.', noWhy: true, noSkip: true, start: () => '' },
  // then every Device of the vessels and fermentors matched to a Port, one at a time with the Add Device dialog of a build
  { id: 'devicePorts', step: 'Interface', kind: 'devports', save: 'defaults', when: { automation: AUTOMATION_BRANCHES },
    // no Skip: every Device is set before Next (OakBarn Brewery, 2026-11-30: "No Skipping allowed. Must All be Set before you leave")
    noSkip: true, noSkipLine: true,
    show: a => !!ifacesOf(a).length && !!deviceList(a).length, head: 'Match each Device to a Port',
    ask: 'Your Devices: ⚙ Set each one.',
    why: '⚙ Set opens the same Add Device pop-up as a build: pick its Interface and Port (only the free Ports that fit it are offered), its Tab and Name. Save puts it back on this list as Saved, so you can do the next one. Once all are saved, the Build Tab makes them.',
    start: (ctx, a) => devPortsClean(ctx.defaults?.devicePorts, a || ctx.defaults) },
  // last: save and build it all on the 🔨 Build Tab, in a new Schema (most common) or this one
  { id: 'buildAll', step: 'Initial Build', kind: 'buildall', save: 'defaults', show: a => buildTargets(a).length > 0,
    // always a new Schema, its name on top; no "Where should your brewery be built?" (OakBarn Brewery, 2026-11-30, his picture)
    head: 'Save and Build your Brewery', ask: 'Name of the new Schema', noAsk: true,
    why: '🔨 Save and Build all saves your answers, then builds every vessel, one at a time, on the 🔨 Build Tab with its Devices on their IPs, each with the Interface and Port SAVED on the list. Pipe them, then Save, as for any build. A new Schema has no Skip or Next ▶ here: Save and Build creates the new schema.',
    // a picture of the brewery about to be built: its vessels and the Manifold picked, drawn as on the Manifold page (OakBarn Brewery,
    // 2026-12-28, his 7.1 picture: "Graphic of Brewery here")
    svg: (a, ctx) => SETUP_QUESTIONS.find(x => x.id === 'mfPick')?.svg?.(a, ctx) || '',
    start: (ctx, a) => buildAllClean(ctx.defaults?.buildAll, ctx, a) },

  // ---- 5 Other Defaults: the catch all (Panel Update 17: "Opens a catch all"; items 3 and 4, Airport and Elevation: "Needs to be later
  // as you can Skip")
  // one page with its first questions (OakBarn Brewery, 2026-11-28, his "1st Other Default" picture): join: true
  { id: '_other', step: 'Other Defaults', kind: 'branch', save: 'none', join: true,
    ask: 'Other Defaults',
    why: 'The rest of the Skynet settings this interview asks about. Next ▶ starts them. Skip keeps Skynet\'s own answers for all of them; every one is on ☰ Menu > Default settings.' },
  { id: 'breweryName', step: 'Other Defaults', kind: 'text', save: 'defaults',
    ask: 'What is your brewery called?',
    why: 'It shows at the top of every Tab. A Patron perk.',
    show: (a, ctx) => !!ctx.patron,
    start: ctx => ctx.defaults?.breweryName || '' },
  // pair: the Elevation is asked on the Airport's page, with Test beside it (his picture)
  { id: 'airport', step: 'Other Defaults', kind: 'text', save: 'boil', pair: 'elevation', box: 'code',
    ask: 'Your nearest airport (its ICAO code, for example KDFW)?',
    why: 'Skynet reads the air pressure from the airport\'s weather report to work out the temperature water boils at for you (skn_Boil_Temp). Leave it empty and Skynet uses standard air at your Elevation.',
    start: ctx => ctx.boil?.airport || '' },
  { id: 'elevation', step: 'Other Defaults', kind: 'num', save: 'boil', byUnits: true,
    ask: a => `How high is your brewery above sea level (${a.units === 'Metric' ? 'meters' : 'feet'})?`,
    why: 'Water boils at a lower temperature up high. Skynet keeps it in meters inside and shows it in your Units.',
    start: (ctx, a) => ctx.boil?.elevationM == null ? '' : Math.round(a?.units === 'Metric' ? ctx.boil.elevationM : ctx.boil.elevationM / US_FT) },

  // ---- 6 Recipe Defaults: the Recipe Default Interview (Panel Update 17: "Opens the Recipe Default Interview"; item 7: "Yeast Starter goes to
  // Recipe Interview"). The defaults of a new User Recipe (☰ Menu > Default settings > New User Recipes). The Recipe Interview of a
  // Brew Day (Rule 17.22) is another interview.
  { id: '_recipes', step: 'Recipe Defaults', kind: 'branch', save: 'none',
    ask: 'The Recipe Default Interview',
    why: 'What a new Recipe starts with. You can change each one in the Recipe. Next ▶ starts it. Skip keeps Skynet\'s own answers for all of them. (A Brew Day asks about its own Recipe in the Recipe Interview.)',
    // OakBarn Brewery, 2026-12-19, his Recipe Defaults markup (his words, typos fixed); {gristmark} = Gristmark's own icon, the same link as
    // the Recipe tab's (his "{put Icon Here}"). The page grows wider, not taller, so it has no scroll bar (Rule 2.84)
    notes: [
      'If you import a BeerXML file from Gristmark {gristmark}, BeerSmith, Grainfather or any other Recipe Program, some of these may change related to the Recipe.',
      'Each Schema that you create has its own Equipment Profile. That profile includes the vessel size and your fermentor so it can scale a recipe to your equipment. You can get a fellow brewer\'s winning recipe and resize it to your equipment up or down very easily. And some things may be particular to you, such as a yeast starter that others may not do. And the Volume of Beer you normally make will be the default resize of a recipe.',
      'Do you Fly Sparge or Batch Sparge? Do you only do one-step mashes regardless of a recipe? 90-minute Boils? Each Brewer has his own ideas about what makes a good brew. Set your own standards. These also become the defaults for a hand-entered recipe.',
      'Each PreBrew in a Standard Skynet Brew Day begins with a Recipe. The most important thing is the Hop Profile. In a Standard Skynet Brew Day, Hop Warnings are created from the recipe without any coding on your part. Other aspects of the Recipe are less important, but if you want to recreate that great brew, the more detailed the recipe, the better.',
      'And a Recipe can be anything from a Can Extract all the way to a multi-step All Grain Mash.',
      'Don\'t Worry. Be Happy.'] },
  { id: 'yeastStarter', step: 'Recipe Defaults', kind: 'yesno', tick: true, save: 'defaults',
    ask: 'Do you usually make a Yeast Starter?',
    why: 'Information only: PreBrew reminds you a day or two ahead when it is Yes. It changes nothing else.',
    start: ctx => ctx.defaults?.yeastStarter === true },
  { id: 'batch', step: 'Recipe Defaults', kind: 'num', save: 'defaults', byUnits: true,
    ask: a => `How much beer do you usually make, into the fermentor (${a.units === 'Metric' ? 'liters' : 'gallons'})?`,
    // (OakBarn Brewery, 2026-12-19, his 9.3 markup: the "kept in liters" line struck out, "TMI": no words under the question)
    noWhy: true,
    start: (ctx, a) => { const l = ctx.defaults?.batchL ?? ctx.batchLDefault; return l == null ? '' : round2(a?.units === 'Metric' ? l : l / L_PER_GAL); } },
  { id: 'mashProfile', step: 'Recipe Defaults', kind: 'pick', tick: true, tickMax: GROW_TICK_MAX, save: 'defaults',
    ask: 'Which Mash Profile does a new Recipe start with?',
    why: 'The mash steps (temperatures and times) of a new All Grain Recipe. ☰ Menu > Mash Profile adds and changes them.',
    show: a => GRAIN_TYPES.includes(a.brewerType),
    choices: ctx => ctx.mashProfiles || [],
    start: ctx => (ctx.mashProfiles || []).some(([k]) => k === (ctx.defaults?.mashProfile ?? ctx.mashDefault)) ? (ctx.defaults?.mashProfile ?? ctx.mashDefault) : '' },
  { id: 'boilProfile', step: 'Recipe Defaults', kind: 'pick', tick: true, tickMax: GROW_TICK_MAX, save: 'defaults',
    ask: 'Which Boil Profile does a new Recipe start with?',
    why: 'How long the boil is, and its boil off. ☰ Menu > Boil Profile adds and changes them.',
    choices: ctx => ctx.boilProfiles || [],
    start: ctx => (ctx.boilProfiles || []).some(([k]) => k === (ctx.defaults?.boilProfile ?? ctx.boilDefault)) ? (ctx.defaults?.boilProfile ?? ctx.boilDefault) : '' },

  // ---- 7 Help Language (OakBarn Brewery, 2026-11-27: his picture of the first screen moves it to the last step; not mandatory, it has
  // a Skip that keeps English)
  // the additional language (Panel Update 17, item 2: "But additional Language?"): the User Language too, once it is on this Brain (Rule 11.16)
  { id: 'helpLang', step: 'Help Language', kind: 'pick', tick: true, tickMax: GROW_TICK_MAX, save: 'browser',
    ask: 'Which language for the Help?',
    why: 'The Help pages and the balloons can be English or French, or the User Language once one is on this Brain. The screens, buttons and labels stay English. It is kept in this browser; the ? Help window can change it any time.',
    more: ctx => ctx.helpLangs?.some(([k]) => k === 'user') ? '' : 'Another language: after the interview, an Admin adds one on the ? Help window > 🌐 Languages (Help by AI translation). It then shows here and on ☰ Menu.',
    choices: ctx => ctx.helpLangs?.length ? ctx.helpLangs : [['en', 'English'], ['fr', 'Français']],
    start: ctx => (ctx.helpLangs?.length ? ctx.helpLangs : [['en'], ['fr']]).some(([k]) => k === ctx.helpLang) ? ctx.helpLang : 'en' },
  // the end, with the Raspberry Pi ticked: how to move the Brain to it (OakBarn Brewery, 2026-11-30)
  { id: 'brainMove', step: 'Help Language', kind: 'info', save: 'none', when: { automation: AUTOMATION_BRANCHES }, show: a => a?.brainKind === 'pi',
    head: 'Move your Brain to the Pi', ask: 'When your Pi is ready', readme: BRAIN_MOVE_PAGE, why: 'Next ▶ finishes the Interview.' },
];


// Rule 2.6: more than 6 choices MUST be a dropdown; 6 or fewer are one-click boxes
export const asDropdown = choices => (choices?.length || 0) > 6;
// a Tick Box question (OakBarn Brewery, 2026-11-27: "Rebuild all the Interview Dialogs in Order After the Brewery interview using check
// boxes if the choice is less than six instead of a DDLB if they can fit on a line. You can expand the label to up to 4 Lines for a check
// Box if needed"): a row with tick is Tick Boxes
export const tickChoices = (q, ctx, a) => q.kind === 'yesno' ? [[true, 'Yes'], [false, 'No']] : choicesOf(q, ctx, a);
// no limit on Tick Boxes (OakBarn Brewery, 2026-11-29, Rule 2.6 changed: "Get rid of the limit on Tick Boxes. The One Click rule is
// better. We do not want to exceed the screen or scroll, so that will be on a case by case basis"): a row with tick is always Tick
// Boxes; a long list sets tickRow so its boxes go on two rows and fit the dialog. Case by case: a list that grows (Mash and Boil Profiles, Help languages: users add to them) sets tickMax, and past it is a Drop
// Down list (GROW_TICK_MAX), so the page never goes past the screen
export const asTicks = (q, ctx, a) => !!q.tick && (q.tickMax == null || tickChoices(q, ctx, a).length <= q.tickMax);
// the Setup Interview pops up each time Skynet is opened until it is complete (OakBarn Brewery, 2026-12-02: "When a user has not
// completed the Setup Interview, it should pop up when you first open Skynet until the Interview is complete"): complete = ✔ Finish
// (or 🔨 Save and Build all) was pressed, brewDefaults.setupFinished. Close still works; it opens again on the next start, on the first
// question not answered yet
export const setupNeeded = config => !config?.brewDefaults?.setupFinished;
export const choicesOf = (q, ctx, a) => typeof q.choices === 'function' ? q.choices(ctx, a) : (q.choices || []);
// a vessel's or fermentor's page shows the Label the brewer typed for it (OakBarn Brewery, 2026-12-18, his 4.13 picture: "On these vessels add
// the label that was inputed by the user so they know which vessel they are working on"): Size of Vessel 2 (Mash Tun)
const HEAD_OWNER = /^(v\d+|f\d+)(?=[A-Z])/;
const headOwner = q => HEAD_OWNER.exec(q?.id || '')?.[1] || (/^vessel(Heat|Parts|Box|Size|Built|BuildTab)$/.test(q?.id || '') ? 'vessel' : '');
export const headOf = (q, a) => { const head = typeof q.head === 'function' ? q.head(a) : q.head, t = headOwner(q);
  const lbl = t && head ? ownerLabel(a, t) : ''; return lbl && !String(head).includes(lbl) ? `${head} (${lbl})` : head; };
export const askOf = (q, a) => typeof q.ask === 'function' ? q.ask(a) : q.ask;
// the questions shown, in order, for the answers so far
// (a number answer, such as Number of Hot Side Vessels, matches its words: 3 is '3')
const sameAns = (x, y) => typeof y === 'boolean' ? x === y : x != null && String(x).trim() === String(y);
export const whenOk = (q, a) => !q.when || Object.entries(q.when).every(([k, v]) => Array.isArray(v) ? v.some(y => sameAns(a?.[k], y)) : sameAns(a?.[k], v));
// held: a question kept out of the interview for now (OakBarn Brewery, 2026-11-27: "Leave the brewery interview to the one question for
// now"); it stays on Default settings, and comes back when its held is taken off
// a branch with join: true shares its page with the first question of its step (its words, then the question)
export const joinedBranch = (qs, i) => { const b = qs[i - 1], q = qs[i]; return b && q && b.kind === 'branch' && b.join && q.kind !== 'branch' && b.step === q.step ? b : null; };
// a row asked on the page of the row before it (that row's pair): it has no page of its own
export const pairedRow = (qs, i) => { const b = qs[i - 1], q = qs[i]; return b && q && b.pair === q.id ? b : null; };
// One dialog for a vessel (OakBarn Brewery, 2026-12-27, his two Build a Vessel pictures: "more on One Dialog for the size, Fittings, and
// heating all on a single Dialog"; "where having separate dialogs, they are consolidated. Everything should work like they did on the
// separate dialogs, just moved to the single dialog"): the rows with the same group, one after another, share one page. groupOf gives the
// whole group of row i (the first one has the page), or null when it has no group
export const groupOf = (qs, i) => { const g = qs[i]?.group; if (!g) return null; let s = i; while (s > 0 && qs[s - 1]?.group === g) s--;
  const out = []; for (let k = s; k < qs.length && qs[k].group === g; k++) out.push(qs[k]); return out.length > 1 || /Use$/.test(out[0]?.id || '') ? { start: s, rows: out } : null; };      // an All in One's Used for alone: the same look (2026-12-27)
// a row on the page of the first row of its group: it has no page of its own
export const groupedRow = (qs, i) => { const gr = groupOf(qs, i); return gr && gr.start !== i ? qs[gr.start] : null; };
// the order the rows of a vessel's one dialog are shown in (his first picture): what it is and its Label, its size, how it is heated, its parts
export const GROUP_ORDER = ['Use', 'Aio', 'AioHas', 'Biab', 'Size', 'Heat', 'Parts'];
// one vessel has no Used for row: its How heated row carries its Label, so it comes first
export const groupShown = rows => { const o = rows.some(x => x.id.endsWith('Use')) ? GROUP_ORDER : ['Heat', 'Size', 'Parts'];
  return [...rows].sort((x, y) => o.findIndex(k => x.id.endsWith(k)) - o.findIndex(k => y.id.endsWith(k))); };
// the page's number (OakBarn Brewery, 2026-11-29: "number the SetUp dialogs. 1.1 2.1 3.1 3.2"): its step's number, then which page of the
// step it is, counting only the pages shown (a joined branch and a paired row are on another row's page)
// a new Schema must be built: no Skip or Next ▶ on Save and Build your Brewery, only 🔨 Save and Build all (OakBarn Brewery, 2026-11-29,
// his picture with ⛔ on Skip and Next: "Only on a new schema")
export const mustBuild = (q, a) => q?.kind === 'buildall' && (a?.[q.id]?.how ?? 'new') === 'new';
export const pageNumber = (qs, at) => { const q = qs[at]; if (!q) return '';
  if (q.id === 'units') return UNITS_PAGE;
  const isPage = i => !(joinedBranch(qs, i + 1) === qs[i]) && !pairedRow(qs, i) && !groupedRow(qs, i);
  let n = 0; for (let i = 0; i <= at; i++) if (qs[i].step === q.step && isPage(i)) n++;
  // the intro pages are 1.1 to 1.5 and the Units page is 1.6, so the other steps' pages start at 3: Brewer Type 3.1 (OakBarn Brewery,
  // 2026-12-01, his 2.1 picture; 2026-12-29, his 1.6 picture)
  return `${SETUP_STEPS.indexOf(q.step) + 2}.${Math.max(1, n)}`; };
// a whole number typed in a number box: digits only
export const numTyped = t => String(t ?? '').replace(/[^0-9]/g, '').slice(0, 3);
export const shownQuestions = (a, ctx, list = SETUP_QUESTIONS) => list.filter(q => !q.held && !noAutomateSkips(q, a) && whenOk(q, a) && !(q.aioOf && isAioVessel(a, q.aioOf) && (aioKnown(a, q.aioOf) || !q.aioNew)) && (!q.show || q.show(a, ctx)));
// a size typed beside Tick Boxes (a fermentor's): kept in liters, shown and typed in gallons or liters by the Units
export const volShown = (l, units) => l == null || l === '' ? '' : round2(units === 'Metric' ? +l : +l / L_PER_GAL);
export const volLiters = (t, units) => t === '' || t == null || !(+t > 0) ? null : Math.round((units === 'Metric' ? +t : +t * L_PER_GAL) * 1000) / 1000;
// Skynet's own answers to start (what Next, Next, Next, or Skip, keeps)
export function startAnswers(ctx, list = SETUP_QUESTIONS) {
  const a = {};
  for (const q of list) if (q.start) a[q.id] = q.start(ctx, a);
  for (const q of list) if (q.conn) a[q.id + 'Conn'] = valveConnOf(ctx.defaults, q.id);      // how a Manual Valve is connected to the Manifold
  for (const q of list) if (q.kind === 'valves') for (const r of valveRowsOf(a, q.vessel, ctx.defaults)) { a[r.id] = r.start; a[r.conn] = valveConnOf(ctx.defaults, r.id); }      // a vessel's Manual Valves (2026-12-03)
  for (const q of list) if (q.lbl) a[q.lbl] = String(ctx.defaults?.[q.lbl] ?? '');      // a vessel's Label (2026-11-30)
  for (const q of list) if (q.ownKeep) { const o = ownKeepClean(ctx.defaults?.[q.ownKeep]); if (o) a[q.ownKeep] = o; }      // My own pot's, kept while a ready-made one is picked
  for (const q of list) if (q.other) a[q.other.key] = String(ctx.defaults?.[q.other.key] ?? '');      // Other's own words (2026-12-02)
  for (const q of list) if (q.sky?.safety) a[q.sky.safety] = ctx.defaults?.[q.sky.safety] === true;      // its Contactor or Safety Relay tick (Rule 6.63)
  for (const q of list) if (q.sky) { const st = a[q.id] ? !!skyStartOf(q, a[q.id], a) : true; a[q.sky.key] = st ? ctx.defaults?.[q.sky.key] !== false : ctx.defaults?.[q.sky.key] === true; }      // Skynet Control?: the start of the one ticked unless saved the other way
  if (ctx.defaults?.mfPickFor && a.mfPick) a.mfPickFor = ctx.defaults.mfPickFor;      // the counts the Manifold was picked for (2026-12-27)
  // Low Oxygen and Sparge Method under the Brewer Type ticks (his 3.1 picture, 2026-12-29)
  if (ctx.defaults?.lowOxygen === true) a.lowOxygen = true;
  // Automation on 3.1 (2027-01-01); an older saved No Automation answer on 6.1 (before the Tick Box) starts it unticked
  a.automate = typeof ctx.defaults?.automate === 'boolean' ? ctx.defaults.automate : ctx.defaults?.automation === 'none' ? false : !!ctx.importFound;
  if (SPARGE_METHODS.some(([k]) => k === ctx.defaults?.spargeMethod)) a.spargeMethod = ctx.defaults.spargeMethod;
  if (ctx.defaults?.defProbeType) a.defProbeType = ctx.defaults.defProbeType;
  for (const k of ['defTempKind', 'defTempMount', 'hsvOutletValve', 'hsvTangentialValve', 'defGas', 'defIgniter']) if (ctx.defaults?.[k]) a[k] = ctx.defaults[k];      // Temperature Defaults (2026-12-05)      // Default settings' Probe Type: a new vessel's probe starts on it
  for (const q of list) if (q.temp && ctx.defaults?.[q.temp]) a[q.temp] = ctx.defaults[q.temp];
  for (const q of list) if (q.chamber) for (const k of [q.chamber.method, q.chamber.temp, ...['ChProbeType', 'ProbeType'].map(x => q.chamber.temp.replace(/ChTemp$/, x))]) if (ctx.defaults?.[k]) a[k] = ctx.defaults[k];      // a Chamber's Method and Temperature      // a fermentor's Temperature (2026-12-06)
  for (const q of list) if (q.drain) { const n = q.drain;      // a small one's Airlock and Drain, an Open Air Tub's shape; one of the two old buckets is a Plastic Drum with its Airlock and tap (2026-12-31)
    if (FERM_OLD_KINDS[ctx.defaults?.[`f${n}Type`]]) a[`f${n}Small`] = { of: a[`f${n}Type`], ...FERM_OLD_SMALL };
    else if (ctx.defaults?.[`f${n}Small`]) a[`f${n}Small`] = ctx.defaults[`f${n}Small`];
    if (ctx.defaults?.[`f${n}Shape`]) a[`f${n}Shape`] = ctx.defaults[`f${n}Shape`]; }
  for (const q of list) if (q.vol) { const l = ctx.defaults?.[q.vol + 'L']; a[q.vol + 'L'] = l ?? null; a[q.vol] = volShown(l, a.units); }      // a size beside the Tick Boxes
  return a;
}
// the words of an answer, for the summary page
export function answerWords(q, v, ctx, a) {
  if (q.kind === 'branch') return '';
  if (q.kind === 'info') return 'Read';
  if (q.kind === 'procpick') return processPickRows(a).flatMap(r => r.vessels.map(x => `${x.label} ${r.word}: ${x.value === 'none' ? 'None' : x.value || 'Choose'}`)).join(', ');
  if (q.kind === 'iplayout' || q.kind === 'potlook') return 'Checked';
  if (q.kind === 'vesselbox') { const n = Object.keys(vesselBoxClean(v) || {}).length; return n ? `${n} box${n === 1 ? '' : 'es'} changed` : 'As answered'; }
  // a pump's picture list is made from its Pump Type (choices is then a function), so its pick shows by name, not "(not picked)"
  if (q.kind === 'potpick') return (typeof q.choices === 'function' ? q.choices(ctx, a) : Array.isArray(q.choices) ? q.choices : SIMPLE_POTS).find(([k]) => k === v)?.[1] ?? '(not picked)';
  // the pump's box: its Label and Cover, as set (never "[object Object]")
  if (q.kind === 'pumpbox') { const o = pumpBoxClean(v); const w = [o.label && `Label ${o.label}`, `Cover ${o.cover && o.cover !== 'None' ? o.cover : 'None'}`].filter(Boolean); return w.join(', '); }
  if (q.kind === 'yesno') return v ? 'Yes' : 'No';
  if (q.kind === 'size') {
    const u = v?.units === 'Metric' ? 'Metric' : 'US', L = sizeUnit('len', u), V = sizeUnit('vol', u), calc = sizeVolume(v, u), w = [];
    if (+v?.diameter > 0 && +v?.vheight > 0) w.push(`${v.diameter} ${L} across, ${v.vheight} ${L} high, ≈ ${calc} ${V}`);
    if (+v?.volume > 0) w.push(`sold as ${v.volume} ${V}`);
    if (v?.deadspace !== undefined && v.deadspace !== '' && v.deadspace !== null) w.push(`Dead Space ${v.deadspace} ${V}`);
    else if (v?.deadDepth !== undefined && v.deadDepth !== '' && v.deadDepth !== null) w.push(`Dead Space ${v.deadDepth} ${L} from the top`);
    { const sf = sizeSafe(v, u); if (sf) w.push(`element covered (plus 1 in) at ${sf} ${V}`); }
    return w.join(', ');
  }
  if (q.kind === 'potplan') { const o = onePotClean(v) || {}; return ONE_POT_ROWS.filter(([k]) => o[k]).map(([k, w, ch]) => `${w}: ${ch.find(([x]) => x === o[k])[1]}`).join(', '); }
  if (q.kind === 'onepotsize') { const sz = answerWords({ kind: 'size' }, a?.vesselSize); const t = a?.vesselParts?.probe ? 'Temperature Probe' : 'no Temperature Probe'; return sz ? `${sz}, ${t}` : t; }
  if (q.kind === 'multi') return partsWords(v);
  if (q.kind === 'fermfits') { const f = fermFitsClean(v, a?.[`f${q.fits}Type`]); if (!f) return ''; const w = FERM_FITS.filter(([k]) => f.on[k]).map(([, t]) => t);
    if (f.on.other) w[w.length - 1] = f.otherLabel.trim() || 'Other fitting';
    return [f.pressure ? 'Pressure rated' : '', ...w, f.big !== 'none' ? `${f.big} in Top Opening` : ''].filter(Boolean).join(', ') || 'None of these'; }
  if (q.kind === 'iface') return ifaceWords(v);
  if (q.kind === 'buildall') { const o = buildAllClean(v, ctx, a); return o.how === 'new' ? `A new Schema: ${o.name}` : 'Add to the Schema loaded now'; }
  // Brewing Processes: no vessel left on Choose (None is a pick)
  if (q.kind === 'procpick' && a) { const m = processPickMissing(a); if (m.length) return `${m[0].label}: its ${m[0].word} Process is still on Choose. Pick a name, or None.`; }
  if (q.kind === 'devports') { const l = deviceList(a), o = devPortsClean(v, a); return `${l.filter(x => o[x.id]).length} of ${l.length} Devices saved`; }
  if (q.kind === 'pick') return choicesOf(q, ctx).find(([k]) => String(k) === String(v))?.[1] ?? String(v ?? '');
  return v === '' || v == null ? '(empty)' : String(v);
}
// the vessel box's musts, in their focus order (OakBarn Brewery, 2026-12-06, his 4.5 picture: "Focus Order 3A. Drain Valve (mandatory), if
// there is a Tangential outlet 5A. Tangential Valve (mandatory), 4. Temperature, if 4. Temperature is left as Electronic 4A. Probe Type
// (mandatory)"): a Drain Valve and a Tangential Valve must be picked off Choose (Open IP is a pick), an Electronic probe needs its Probe Type
// (his Vessel 2 picture, same day: "Focus Order 3B. False Bottom, if Sparge Check Box is checked 11A Sparge Return, 11B. Temperature Probe"):
// [key, label, must]; the False Bottom and the Sparge Return's two follow where the vessel has them
// (his Vessel # 1 picture, 2026-12-07: "Change 4A to 4 and remove the 4. Temperature and DDLB"; "Focus Order 3A, 4, 5A, Next"): one 4. Probe
// Type list (the probes, Analog Gauge, External Controlled) in place of 4. Temperature and 4A. Probe Type; Choose Probe is not a pick
// (his Vessel # 3 HLT picture, 2026-12-13, typos fixed: "focus goes 3A, then through 10. How Heated and Method, then Steam Slayer if
// installed, then Sparge Arm if installed, then Next"; Enter and the Tab key alike): 3A. Drain Valve always (the 4th item: in the order
// even when picked), then 10. How Heated and its Method, then 12A. Steam Slayer IP before 11A and 11B
// An All in One's box (OakBarn Brewery, 2026-12-14, 804 test DigiBoil 4.41 picture: "Mandatory and Focus Chain"): Volume, 3A. Drain Valve
// and its Process names, each a must (None is a pick for a Process name), in that order, then Next ▶
export const BOX_FOCUS = [['aioVol', 'Volume', true, true], ['outletValve', '3A. Drain Valve', true, true], ['falseBottom', '3B. False Bottom'], ['_probe4', '4. Probe Type', true], ['process', '4C. Boil Process', true, true], ['processMash', '4D. Mash Process', true, true], ['processHlt', '4E. HLT Process', true, true], ['tangentialValve', '5A. Tangential Valve', true],
  ['heat', '10. How Heated'], ['heaterMethod', 'Method'], ['gas', '10A. Gas', true], ['igniter', '10B. Igniter', true], ['steamPick', '12A. Steam Slayer IP', true], ['spargeShut', '11A. Sparge Return', true], ['spargeTee', '11B. Temperature Probe'],
  // each Additional IP's Fitting must be picked off Choose, as the Drain Valve, after the rest (OakBarn Brewery, 2026-12-13: "replace with fitting")
  // each Additional IP that is there: 14. Additional IP, IP Type, Fitting, then 14A. IP Label, in the focus order every time (OakBarn
  // Brewery, 2026-12-14, 804 test 4.20 picture: "these in the focus chain if there is an additional IP"); the Fitting is still a must
  ...[0, 1, 2, 3].flatMap(i => { const n = i ? ` ${i + 1}` : '';
    return [['xp' + i, `14. Additional IP${n}`, false, true], ['xt' + i, `14. Additional IP${n}: IP Type`, false, true], ['xc' + i, `14. Additional IP${n}: Fitting`, true, true],
      ['xl' + i, `14A. IP Label${n}`, false, true]]; })];
// the place of Additional IP i: its row on the box, else the i-th of w.extras
const extraAt = (w, i) => w['xp' + i] ?? Object.keys(w.extras || {})[i];
const extraFitOf = (w, i) => w['xc' + i] ?? w.extraFits?.[extraAt(w, i)];
// (his Vessel # 3 picture, 2026-12-07: "3A, 4, 5A, 12A. Steam Slayer IP, Next"): 12A follows where the vessel has a Steam Slayer
// (his Vessel # 1 picture, 2026-12-12, typos fixed: "add 10A to the focus above the Steam Slayer in the initial focus chain"): 10A. Gas,
// with a Gas Burner, after 5A
const AIO_SHOWS = (w, k) => k === 'aioVol' ? !w.aioOwn : k === 'outletValve' ? true : PROCESS_ROLES.some(([f]) => f === k) ? w.skynet !== false && aioRolesOf(w).some(([f]) => f === k) : false;
export const boxShows = (w, k) => !w || w.simplePot ? false : w.aio ? AIO_SHOWS(w, k) : k === 'aioVol' || PROCESS_ROLES.some(([f]) => f === k) ? false : k === 'outletValve' ? !!w.outlet && w.outlet !== 'none' : k === 'tangentialValve' ? !!w.tangential && w.tangential !== 'none'
  : k === '_probe4' ? !!w.tempKind && w.tempKind !== 'none' : k === 'spargeShut' || k === 'spargeTee' ? !!w.sparge && w.sparge !== 'none'
  : k === 'steamPick' ? !!w.steam && w.steam !== 'none' : k === 'gas' || k === 'igniter' ? w.heat === 'gas' : k === 'heat' ? true : k === 'heaterMethod' ? !!w.heat && w.heat !== 'none' && !(w.heat === 'gas' && ignitionKey(w.igniter) === INTEGRATED) : /^x[ptcl]\d$/.test(k) ? !w._noPart?.xp0 && !!extraAt(w, +k[2])
  : k === 'falseBottom';      // the False Bottom: on a Mash Tun's box only (the page knows)
export const boxMustMissing = w => BOX_FOCUS.filter(([k, , must]) => must && boxShows(w, k) && (k === '_probe4' ? w.tempKind === 'electronic' && !w.probeType : /^xc\d$/.test(k) ? !extraFitOf(w, +k[2]) : k === 'igniter' ? !IGNITER_PICKS.includes(ignitionKey(w.igniter)) : !w[k]));      // 4: an Electronic probe needs its type
// a typed answer that is no good (null: fine)
export function answerError(q, v, a) {
  // a vessel's Label is a must before Next ▶ (OakBarn Brewery, 2026-12-04: "On the vessel Build make the Label mandatory before Next"):
  // it names the vessel and every Device on it (Rule 3.1)
  if (q.lbl && !String(a?.[q.lbl] ?? '').trim()) return 'Type a Label for this vessel first: it names the vessel and its Devices.';
  if (q.kind === 'vesselbox' && a && !String(a[q.vessel + 'Label'] ?? '').trim()) return 'Type a Label for this vessel first: it names the vessel and its Devices.';
  // ... and starts with a letter (OakBarn Brewery, 2027-01-02: a Label of 1 made the name 1_Vessel, refused only at Save layout; "that should
  // have been mandatory in the Build Vessels dialogs"): a Process reads a name that starts with a number as a number
  { const l = String(a?.[q.lbl || (q.kind === 'vesselbox' ? q.vessel + 'Label' : '')] ?? '').trim();
    if (l && !/^\p{L}/u.test(l)) return `The Label "${l}" must start with a letter: it names the vessel, and a Process reads a name that starts with a number as a number. For example: ${(m => m?.[2] ? `${m[2]} ${m[1].trim()}` : `Vessel ${l}`)(l.match(/^([^\p{L}]+?)[\s_~-]*(\p{L}.*)$/u))}.`; }
  // every Label in the Setup Interview is a must (OakBarn Brewery, 2026-12-06: "ALL Labels in the interview are mandatory. Pump is not right now")
  if (q.kind === 'pumpbox' && a && !String(pumpBoxOf(a, q.pump).label ?? '').trim()) return 'Type a Label for this pump first (1. Label): it names the pump.';
  if (q.kind === 'vesselbox' && a) { let w = null; try { w = interviewPot(a, q.vessel); } catch { }
    const m = w ? boxMustMissing(w) : []; if (m.length) return `${m[0][1]} is mandatory: choose one before Next${['outletValve', 'tangentialValve'].includes(m[0][0]) || /^xc\d$/.test(m[0][0]) ? ' (Open IP if it has no valve)' : ''}.`; }
  if (q.other && v === q.other.tick && !String(a?.[q.other.key] ?? '').trim()) return 'Other: type what it is, the box may not be blank.';
  if (q.id === 'elevation' && v !== '' && v != null && !(Number.isFinite(+v) && +v >= -500 && +v <= 30000)) return 'Elevation must be a number (or empty).';
  if (q.kind === 'size' && v && typeof v === 'object') {
    const has = k => v[k] !== undefined && v[k] !== null && String(v[k]).trim() !== '';
    for (const [k, w] of VESSEL_SIZE_FIELDS) if (has(k) && !(Number.isFinite(+v[k]) && +v[k] >= (k === 'deadspace' || k === 'deadDepth' ? 0 : 0.01))) return `${w}: type a number${k === 'deadspace' || k === 'deadDepth' ? ' (0 or more)' : ' more than 0'}, or leave it empty.`;
    if (has('diameter') !== has('vheight')) return 'Type both the Inside Diameter and the Inside Height, or leave both empty.';
    if (has('elementDepth') && !has('vheight')) return 'Type the Inside Diameter and Inside Height too: Skynet needs them to work out the Safe Element Volume.';
    if (has('elementDepth') && +v.elementDepth >= +v.vheight) return 'The top of the element must be lower than the Inside Height.';
    if (has('deadDepth') && has('vheight') && +v.deadDepth > +v.vheight) return 'The Dead Space from the top must not be more than the Inside Height.';
    for (const [k, w] of VESSEL_SIZE_FIELDS) if (has(k) && new RegExp(`\\.\\d{${SIZE_DECIMALS + 1},}`).test(String(v[k]))) return `${w}: ${SIZE_DECIMALS} decimals at most.`;
  }
  // Brewing Processes: no vessel left on Choose (None is a pick)
  if (q.kind === 'procpick' && a) { const m = processPickMissing(a); if (m.length) return `${m[0].label}: its ${m[0].word} Process is still on Choose. Pick a name, or None.`; }
  if (q.kind === 'devports') { const o = devPortsClean(v, a), left = deviceList(a).filter(x => !o[x.id]);
    if (left.length) return `${left.length === 1 ? `${left[0].owner}: ${left[0].words} is` : `${left.length} Devices are`} not saved yet: ⚙ Set each one.`; }
  if (q.kind === 'iface' && v && typeof v === 'object') {
    if (!String(v.name ?? '').trim()) return 'Give the Interface a Name (or Skip to set it up later).';
    if (v.id && !/^[A-Za-z0-9]{1,6}$/.test(String(v.id).trim())) return 'An Interface ID is letters and numbers only (or leave it empty for the suggested one).';
    const nm = String(v.name).trim().toLowerCase(), dup = IFACE_NUMS.find(i => i !== q.n && String(a?.[`iface${i}`]?.name ?? '').trim().toLowerCase() === nm && interfaceCountOf(a?.interfaceCount) >= i);
    if (dup) return `Interface ${dup} is already called ${String(v.name).trim()}. Each Interface needs its own Name.`;
    const id = String(v.id ?? '').trim().toUpperCase(), dupId = id && IFACE_NUMS.find(i => i !== q.n && String(a?.[`iface${i}`]?.id ?? '').trim().toUpperCase() === id && interfaceCountOf(a?.interfaceCount) >= i);
    if (dupId) return `Interface ${dupId} already has the Interface ID ${id}. Interface IDs must be unique.`;
  }
  if (q.id === 'vesselCount' && vesselCountOf(v) == null) return `Type a whole number from ${VESSELS_MIN} to ${VESSELS_MAX}.`;
  if (q.id === 'interfaceCount' && interfaceCountOf(v) == null) return `Type a whole number from ${INTERFACES_MIN} to ${INTERFACES_MAX}.`;
  if (q.id === 'pumpTotal' && v !== '' && v != null && pumpTotalOf(v) == null) return `Type a whole number from ${PUMPS_MIN} to ${PUMPS_MAX}.`;
  if (q.id === 'fermentorCount' && fermentorCountOf(v) == null) return `Type a whole number from ${FERMENTORS_MIN} to ${FERMENTORS_MAX}.`;
  if (q.id === 'batch' && v !== '' && v != null && !(Number.isFinite(+v) && +v > 0)) return 'The Batch Size must be more than 0 (or empty).';
  if (q.id === 'airport' && v && !/^[A-Za-z0-9]{3,4}$/.test(String(v).trim())) return 'An airport code is 4 letters, for example KDFW (or leave it empty).';
  if (q.kind === 'pick' && (q.must || q.mustEnd) && (v === '' || v == null)) return 'This one must be answered.';
  return null;
}
// what Finish saves: the Default settings (merged into the ones there), the boil temperature place (in meters), and this browser's
// Help language. A question left out (show false) saves nothing.
// onlyAnswered (OakBarn Brewery, 2026-11-27: "We have to save these like a gGlobal as they need to be persistent. No implicit save. Even
// if a computer is shut, these stay."): each answer is saved the moment it is given; only the answered (green) questions are written,
// the others keep what was saved before. setupDone is set only once the must questions (steps 1 and 2) are answered.
// a typed vessel size kept: numbers only, in the Units picked, with the Volume Skynet works out (null when nothing was typed)
// Check the dimensions (OakBarn Brewery, 2026-12-28: "if the H & D exceed +- 2.5 L give a Popup to Check the dimensions as the calculated
// Volume is less or more than the purported volume by N liters/gallons"): at Next (or Build), with Diameter, Height and Purported Volume
// all typed; never blocks (a real pot can hold more than it is sold as); once kept, asked again only when one of the three changes
export const VOL_CHECK_L = 2.5, VOL_CHECK_PCT = 0.05;
export const volKeyOf = sz => [sz?.diameter, sz?.vheight, sz?.volume].map(x => String(+x)).join('|');
export function volCheckOf(sz, unitsAns) {
  const units = unitsAns === 'Metric' ? 'Metric' : 'US', k = units === 'Metric' ? 1 / 2.54 : 1, d = +sz?.diameter * k, ht = +sz?.vheight * k, pv = +sz?.volume;
  const c = d > 0 && ht > 0 ? Math.PI / 4 * d * d * ht / 231 * (units === 'Metric' ? L_PER_GAL : 1) : 0;      // not rounded: 2.5 L is a fine line
  if (!(c > 0 && pv > 0)) return null;
  // 2.5 L or 5% of the Purported Volume, whichever is larger (OakBarn Brewery, 2026-12-28: "Yes"; wort at a boil takes about 4% more room)
  const toL = units === 'Metric' ? 1 : 3.785411784, dL = (c - pv) * toL; if (Math.abs(dL) <= Math.max(VOL_CHECK_L, VOL_CHECK_PCT * pv * toL)) return null;
  const n = Math.round(Math.abs(c - pv) * 10) / 10;
  return { key: volKeyOf(sz), text: `The calculated Volume is ${n} ${units === 'Metric' ? 'liters' : 'gallons'} ${dL > 0 ? 'more' : 'less'} than the Purported Volume.` };
}
export function sizeClean(v, unitsAns) {
  const units = unitsAns === 'Metric' ? 'Metric' : 'US', out = { units };
  for (const [k] of VESSEL_SIZE_FIELDS) { const x = v?.[k]; if (x !== undefined && x !== null && String(x).trim() !== '' && Number.isFinite(+x)) out[k] = +x; }
  if (Object.keys(out).length === 1) return null;
  if (v?.use3 === true) out.use3 = true;      // Use 3 in ticked (2026-12-27): kept, so Back and Next show it ticked
  if (typeof v?.volOk === 'string' && v.volOk === volKeyOf(out)) out.volOk = v.volOk;      // Keep these dimensions, for these numbers only
  const c = sizeVolume(out, units); if (c) out.calcVolume = c;
  const sf = sizeSafe(out, units); if (sf) out.safeVolume = sf;      // the Safe Element Volume (Rule 19.2)
  return out;
}
// the Brewery Build (OakBarn Brewery, 2026-11-27: "we have to store the answer on the Brewery Build because at the end we will either
// have templates to choose from or build one from their answers"): every Brewery answer that fits the answers before it, kept
// together with the Brewer Level they give, for the end of the interview to offer matching Templates or to build a Schema from them.
// Made from the saved Default settings, so the Setup Interview and Default settings always give the same Brewery Build.
export function breweryBuildOf(d, list = SETUP_QUESTIONS) {
  const b = {};
  for (const q of list) {
    if (!['Brewery', 'Manifold'].includes(q.step) || q.kind === 'branch' || !whenOk(q, d)) continue;      // the Manifold's pumps too
    const v = d[q.id];
    if (v === undefined || v === null || v === '') continue;
    b[q.id] = q.id === 'vesselCount' ? vesselCountOf(v) : q.id === 'fermentorCount' ? fermentorCountOf(v) : q.id === 'pumpTotal' ? pumpTotalOf(v) : q.kind === 'yesno' ? !!v : v;
  }
  const ad = String(vesselCountOf(d.vesselCount)) === '1' && ONE_VESSEL_HEATS[d.vesselHeat]?.adds;
  if (ad) b.adds = [...ad];
  { const tp = aioTemplateOf(d); if (tp) b.template = tp; }      // an All in One picked by its picture: placed from that Vessel Template      // the burner and igniter, or the element and probe, for the end build
  // 2 to 6 vessels: each one together (how heated, used for, parts, its size, and what its heat adds), for the end build
  const n = vesselCountOf(d.vesselCount);
  if (n >= 2) b.vessels = VESSEL_NUMS.slice(0, n).map(i => { const v = `v${i}`, o = { n: i };
    for (const [k, w] of [['Heat', 'heat'], ['Use', 'use'], ['Parts', 'parts'], ['Size', 'size']]) if (d[v + k] !== undefined && d[v + k] !== '' && d[v + k] !== null) o[w] = d[v + k];
    const add = ONE_VESSEL_HEATS[o.heat]?.adds; if (add) o.adds = [...add];
    return o; });
  // the Interfaces set up (named), for the end build
  { const ic = interfaceCountOf(d.interfaceCount); const l = ic && automationOf(d) && automationOf(d) !== 'none' ? IFACE_NUMS.slice(0, ic).map(i => ({ n: i, ...ifaceClean(d[`iface${i}`]) })).filter(x => x.name) : [];
    if (l.length) b.interfaces = l; }
  // each Device matched to a Port (the Add Device dialog's), for the end build
  { const dv = devPortsBuilt(d.devicePorts, d); if (Object.keys(dv).length) b.devices = dv; }
  // the Cold Side: each fermentor and how it is cooled
  const fc = fermentorCountOf(d.fermentorCount);
  if (fc) b.fermentors = Array.from({ length: fc }, (_, i) => { const o = { n: i + 1 }, c = d[`f${i + 1}Cool`], t = d[`f${i + 1}Type`], l = String(d[`f${i + 1}Label`] ?? '').trim(); if (t) o.type = t; if (l) o.label = l; if (c && coolsFor(t).some(([k]) => k === c)) o.cool = c; return o; });
  const lv = brewerLevelOf(d); if (lv) b.brewerLevel = lv;
  return b;
}
export function setupSave(a, ctx, list = SETUP_QUESTIONS, answered = null, onlyAnswered = false) {
  const brewDefaults = { ...(ctx.defaults || {}) }, out = { brewDefaults, boil: null, helpLang: null };
  const did = id => !onlyAnswered || !!answered?.has(id);
  for (const q of shownQuestions(a, ctx, list)) {
    const v = a[q.id];
    if (!did(q.id)) continue;
    if (q.id === 'mfPick' && mfPickStale(a)) continue;      // picked for other counts: kept as it was (still stale) until the brewer picks again
    // a vessel's Manual Valves page: each row's valve and its Connection to Manifold (2026-12-03); a place the vessel does not have: not kept
    if (q.kind === 'valves') { for (const r of valveRowsOf(a, q.vessel)) { const x = a[r.id], c = a[r.conn];
      if (a[r.id + 'NoDef']) { /* No to the default question: the Default stays as it was */ } else if (r.on && r.choices.some(([m]) => m === x)) brewDefaults[r.id] = x; else delete brewDefaults[r.id];
      if (r.on && VALVE_CONNS.some(([m]) => m === c)) brewDefaults[r.conn] = c; else delete brewDefaults[r.conn]; } continue; }
    if (q.conn) { const c = a[q.id + 'Conn']; if (VALVE_CONNS.some(([x]) => x === c)) brewDefaults[q.id + 'Conn'] = c; else delete brewDefaults[q.id + 'Conn'] }      // how a Manual Valve is connected
    if (q.lbl) { const t = String(a[q.lbl] ?? '').trim(); if (t) brewDefaults[q.lbl] = t; else delete brewDefaults[q.lbl]; }
    if (q.ownKeep) { const o = a[q.id] && a[q.id] !== BIAB_OWN ? ownKeepClean(a[q.ownKeep]) : null; if (o) brewDefaults[q.ownKeep] = o; else delete brewDefaults[q.ownKeep]; }
    // an All in One: Used for is All in One (its other pages are not asked); Skynet Control? saved only when unticked (as on Default settings)
    if (q.aioPair && /Heat$/.test(q.id) && a[q.id] === 'aio') brewDefaults[q.aioPair] = 'aio';      // an All in One here is an All in One on Used for (no Skynet Control? box for it now)
    if (q.sky) { const t = a[q.id]; if (skyTicksOf(q).some(x => String(x) === String(t))) { if (q.sky.use && t === 'aio') brewDefaults[q.sky.use] = 'aio'; const on = a[q.sky.key] ?? skyStartOf(q, t, a); if (!!on !== !!skyStartOf(q, t, a)) brewDefaults[q.sky.key] = !!on; else delete brewDefaults[q.sky.key]; } else delete brewDefaults[q.sky.key];
      if (q.sky.safety) { if (SAFETY_HEATS.includes(t) && (a[q.sky.key] ?? skyStartOf(q, t, a)) && a[q.sky.safety] === true) brewDefaults[q.sky.safety] = true; else delete brewDefaults[q.sky.safety]; } }
    if (q.other) { const t = String(a[q.other.key] ?? '').trim(); if (t && a[q.id] === q.other.tick) brewDefaults[q.other.key] = t; else delete brewDefaults[q.other.key]; }      // a vessel's Label
    if (q.temp) { const t = a[q.temp]; if (POT_TEMP_PICK.some(([k]) => k === t) || (/^f\d+Temp$/.test(q.temp) && t === FERM_NO_PROBE[0])) brewDefaults[q.temp] = t; else delete brewDefaults[q.temp];
      const pk = q.temp.replace(/Temp$/, 'ProbeType'); if (a[pk]) brewDefaults[pk] = a[pk]; else delete brewDefaults[pk]; }      // and its Probe Type (2026-12-07)
    if (q.chamber) for (const k of [q.chamber.method, q.chamber.temp, q.chamber.temp.replace(/ChTemp$/, 'ChProbeType')]) { if (a[k]) brewDefaults[k] = a[k]; else delete brewDefaults[k]; }      // its Method, Chamber Temperature and their probe types (2026-12-07)
    if (q.drain) { const n = q.drain, sm = fermSmallOf(a, n); if (sm) brewDefaults[`f${n}Small`] = sm; else delete brewDefaults[`f${n}Small`];      // a small one's Airlock and Drain (2026-12-31)
      if (a[`f${n}Type`] === 'opentub' && FERM_TUB_SHAPES.some(([k]) => k === a[`f${n}Shape`])) brewDefaults[`f${n}Shape`] = a[`f${n}Shape`]; else delete brewDefaults[`f${n}Shape`]; }
    if (q.vol) { const l = a[q.vol + 'L']; if (+l > 0) brewDefaults[q.vol + 'L'] = Math.round(+l * 1000) / 1000; else delete brewDefaults[q.vol + 'L']; }      // a size, in liters
    if (q.id === 'mfPick' && a.mfOpts) brewDefaults.mfOpts = mfOptsClean(a.mfOpts);
    if (q.id === 'mfPick') { if (a.mfPick) brewDefaults.mfPickFor = mfCountKey(a); else delete brewDefaults.mfPickFor; }      // the count it was picked for      // the 3 vessel 2 pump Manifold's Tick Boxes, on its page (2026-12-27)
    if (q.save === 'defaults') {
      if (q.id === 'breweryName') { const t = String(v ?? '').trim(); if (t) brewDefaults.breweryName = t; else delete brewDefaults.breweryName; }
      else if (q.id === 'brewerType') { brewDefaults.brewerType = v; brewDefaults.automate = a.automate === true;
        // Low Oxygen and Sparge Method on the same page, kept only for the Brewer Types that show them (his 3.1 picture, 2026-12-29)
        if (lowOxygenShown(v) && a.lowOxygen === true) brewDefaults.lowOxygen = true; else delete brewDefaults.lowOxygen;
        if (spargeShown(v) && SPARGE_METHODS.some(([k]) => k === a.spargeMethod)) brewDefaults.spargeMethod = a.spargeMethod; else if (!spargeShown(v)) delete brewDefaults.spargeMethod; }
      else if (q.id === 'vesselCount') brewDefaults.vesselCount = String(vesselCountOf(v));
      else if (q.id === 'interfaceCount') { if (interfaceCountOf(v) != null) brewDefaults.interfaceCount = String(interfaceCountOf(v)); }      // not typed: not set
      else if (q.id === 'fermentorCount') { if (fermentorCountOf(v)) brewDefaults.fermentorCount = String(fermentorCountOf(v)); }      // not typed: not set
      else if (q.id === 'pumpTotal') { if (pumpTotalOf(v) != null) brewDefaults.pumpTotal = String(pumpTotalOf(v)); }      // not typed: not set (0 pumps is an answer)
      else if (q.kind === 'vesselbox') { const o = vesselBoxClean(v); if (o) brewDefaults[q.id] = o; else delete brewDefaults[q.id]; }
      else if (q.kind === 'potplan') { const o = onePotClean(v); if (o) brewDefaults[q.id] = o; else delete brewDefaults[q.id]; }
      // the One Pot page: the pot's size, parts and box (their own pages are left out)
      else if (q.kind === 'onepotsize') { const z = sizeClean(a.vesselSize, a.units); if (z) brewDefaults.vesselSize = z; else delete brewDefaults.vesselSize;
        brewDefaults.vesselParts = partsClean(a.vesselParts); const o = vesselBoxClean(a.vesselBox); if (o) brewDefaults.vesselBox = o; else delete brewDefaults.vesselBox; }
      else if (q.ifSet) { if (v && (typeof q.choices !== 'function' || q.kind !== 'pick' || choicesOf(q, ctx, a).some(([k]) => k === v))) brewDefaults[q.id] = v; }      // not picked (or no longer one of its choices): not set
      else if (q.kind === 'iface') brewDefaults[q.id] = ifaceClean(v);
      else if (q.kind === 'devports') brewDefaults[q.id] = devPortsClean(v, a);
      else if (q.kind === 'buildall') brewDefaults[q.id] = buildAllClean(v, ctx, a);
      else if (q.kind === 'size') { const z = sizeClean(v, a.units); if (z) brewDefaults[q.id] = z; else delete brewDefaults[q.id]; }
      else if (q.kind === 'fermfits') { const o = fermFitsClean(v, a[`f${q.fits}Type`]); if (o) brewDefaults[q.id] = o; else delete brewDefaults[q.id]; }
      else if (q.kind === 'multi') { const o = partsClean(v); if (a[q.id.replace(/Parts$/, 'Heat')] !== 'element') delete o.element; brewDefaults[q.id] = o; }      // the element's place only with an Internal Electric Element      // the parts ticked, each with where it is
      // kept in liters (Rule 2.59), typed in gallons or liters
      else if (q.id === 'hoseFill') { const x = hoseSpgOf(v, a.units); if (x) brewDefaults.hoseSpg = x; else delete brewDefaults.hoseSpg; delete brewDefaults.hoseFill; }
      else if (q.id === 'batch') brewDefaults.batchL = v === '' || v == null ? null : Math.round((a.units === 'Metric' ? +v : +v * L_PER_GAL) * 1000) / 1000;
      else brewDefaults[q.id] = q.kind === 'yesno' ? !!v : v;
    } else if (q.save === 'browser' && q.id === 'helpLang') out.helpLang = v;
  }
  const ap = did('airport') ? String(a.airport ?? '').trim().toUpperCase() : (ctx.boil?.airport || ''), el = a.elevation;
  const metric = a.units === 'Metric';
  const elevationM = !did('elevation') ? (ctx.boil?.elevationM ?? null) : el === '' || el == null ? null : Math.round((metric ? +el : +el * US_FT) * 10) / 10;
  if (ap !== (ctx.boil?.airport || '') || elevationM !== (ctx.boil?.elevationM ?? null))
    out.boil = { airport: ap, elevationM, pressure: ctx.boil?.pressureHpa ?? null };
  // the Brewer Level from the Brewery Vessels answers (when they were asked)
  if (shownQuestions(a, ctx, list).some(q => q.id === 'vesselCount') && did('vesselCount')) { const l = brewerLevelOf(a); if (l) brewDefaults.brewerLevel = l; }
  // the Brewery Build: every Brewery answer kept together (breweryBuildOf below)
  if (SETUP_QUESTIONS.some(q => ['Brewery', 'Manifold'].includes(q.step) && brewDefaults[q.id] !== undefined)) brewDefaults.breweryBuild = breweryBuildOf(brewDefaults);
  if (!onlyAnswered || !mustMissing(shownQuestions(a, ctx, list), answered || new Set()).length) brewDefaults.setupDone = true;
  if (answered) brewDefaults.setupAnswered = list.filter(q => q.kind !== 'branch' && answered.has(q.id)).map(q => q.id);
  return out;
}

// ---- 🔄 Start Over and Import File (OakBarn Brewery, 2026-12-18: "There need to be a way to empty all of the answers when you import a new
// file in the interview ... I want to start clean. Kiss Start Over and Import File then a warning you will lose all your answers then if
// ok start fresh"): every Default setting the Setup Interview keeps from its answers, so they can all be taken off at once. The Help
// Language (kept in this browser) and the Airport and Elevation (the Boil Temperature settings) are not in brewDefaults and stay
export const START_OVER_EXTRA = ['batchL', 'vesselLabel', 'breweryBuild', 'brewerLevel', 'setupAnswered', 'setupDone', 'setupFinished',
  'importPorts', 'importFilled', 'brewPending', 'brewJobs', 'brewJobsV', 'mfGrid', 'mfGridFerm', 'mfVesselOrder', 'mfPumpOrder', 'mfPumpsIn', 'mfOrderKey', 'pumpModel', 'mfOpts', 'skyAcked'];
export function setupAnswerKeys(list = SETUP_QUESTIONS) {
  const ks = new Set(START_OVER_EXTRA);
  for (const q of list) {
    ks.add(q.id);
    if (q.id === 'brewerType') { ks.add('lowOxygen'); ks.add('spargeMethod'); ks.add('automate'); }      // on its page (2026-12-29)
    if (q.conn) ks.add(q.id + 'Conn');
    for (const k of [q.lbl, q.ownKeep, q.temp, q.sky?.key, q.sky?.use, q.sky?.safety, q.other?.key, q.chamber?.method, q.chamber?.temp]) if (k) ks.add(k);
    if (q.temp) ks.add(q.temp.replace(/Temp$/, 'ProbeType'));
    if (q.chamber?.temp) ks.add(q.chamber.temp.replace(/ChTemp$/, 'ChProbeType'));
    if (q.vol) ks.add(q.vol + 'L');
    if (q.kind === 'valves' && q.vessel) for (const [k] of VALVE_PLACES) for (const x of ['', 'Conn', 'NoDef']) ks.add(`${q.vessel}${k}Valve${x}`);
  }
  return ks;
}
// the Default settings with every Setup Interview answer taken off (the other Default settings stay as they are)
export const startOverDefaults = (bd, list = SETUP_QUESTIONS) => { const keys = setupAnswerKeys(list), out = {};
  for (const [k, v] of Object.entries(bd || {})) if (!keys.has(k)) out[k] = v;
  return out; };
// ... from a page on (OakBarn Brewery, 2026-12-21, his Plan page picture: "Answers from this Point On. No Need to start the entire interview
// over. Just go the next dialog after getting rid of answers past here"): the answers of the questions up to and including keepThrough (its
// id, in the interview's order) stay, with their green marks and setupDone; every answer after it, and the import picks, Build and Finish,
// are taken off. keepThrough null: none stay (as startOverDefaults)
export function startOverFrom(bd, keepThrough, list = SETUP_QUESTIONS) {
  const i = keepThrough == null ? -1 : list.findIndex(q => q.id === keepThrough);
  if (i < 0) return startOverDefaults(bd, list);
  const kept = list.slice(0, i + 1), keepKeys = setupAnswerKeys(kept), ids = new Set(kept.map(q => q.id));
  for (const k of START_OVER_EXTRA) keepKeys.delete(k);
  const out = startOverDefaults(bd, list);
  for (const [k, v] of Object.entries(bd || {})) if (keepKeys.has(k)) out[k] = v;
  if (Array.isArray(bd?.setupAnswered)) out.setupAnswered = bd.setupAnswered.filter(id => ids.has(id));
  if (bd?.setupDone) out.setupDone = true;
  return out;
}
// the question before an id (the last one kept when a page itself is done again), null at the first
export const questionBefore = (id, list = SETUP_QUESTIONS) => { const i = list.findIndex(q => q.id === id); return i > 0 ? list[i - 1].id : null; };
// 🔄 Start Over and Import File shows only when it has answers to lose (OakBarn Brewery, 2026-12-23: on a first run there is nothing after
// the page, so it only confused): a question after keepThrough answered (its green list), the Importer's Ports brought in, or the interview
// finished. bd: the saved Default settings, with this session's green list
export function startOverLoses(bd, keepThrough, list = SETUP_QUESTIONS) {
  const i = keepThrough == null ? -1 : list.findIndex(q => q.id === keepThrough), later = new Set(list.slice(i + 1).map(q => q.id));
  return !!bd?.setupFinished || (Array.isArray(bd?.importPorts?.items) && bd.importPorts.items.length > 0)
    || (Array.isArray(bd?.setupAnswered) && bd.setupAnswered.some(id => later.has(id)));
}
// the one warning (his words, 2026-12-18; "from this point on", 2026-12-21), plain about what is lost (2026-12-23: "a Caveat Pop Up if you
// click it that you are losing any previous answers"); plan: on the Plan page (Units, Brewer Type and the Plan stay)
export const startOverWarn = plan => plan ? 'Start Over New Import? You will lose every answer after this page.' : 'Start Over New Import? You will lose every answer from this page on.';
export const START_OVER_WARN = startOverWarn(false);
export const startOverParas = plan => [plan ? 'Units, Brewer Type and this Plan stay. Every answer after this page is emptied (Brewery, Manifold, Interfaces, the Ports from the Importer, Initial Build ...), and the Interview goes on with the newest file from the Importer. Your Schemas and Tabs stay as they are.'
  : 'Your answers before this page stay. Every answer from this page on is emptied (Interfaces, the Ports from the Importer, Initial Build ...), and the Interview goes on here with the newest file from the Importer. Your Schemas and Tabs stay as they are.'];
export const START_OVER_PARAS = startOverParas(false);
// the line beside the button, saying what it does
export const startOverLine = plan => plan ? 'Empties every answer after this page and goes on with the newest file from the Importer.' : 'Empties every answer from this page on and goes on with the newest file from the Importer.';
export const START_OVER_TIP = 'Empty your answers from this point on and go on with the newest file from the Importer.';

// ---- a NEW file from the Importer opens a fresh Setup Interview (OakBarn Brewery, 2026-12-21: "if a user creates a import and exports it to
// Skynet Panel, Skynet Panel should open with a Fresh Interview"; "A User may have more than a single configuration (.brucfg) one for
// hotside, one for fermentation and would want to import different schema into Skynet"). Each time the Panel opens (Launch Skynet or the
// shortcut), the Importer's newest file (Import\import.json) is newer than the one the interview last started from (brewDefaults.importSeen,
// its time): it is new. importSeen is not an answer, so Start Over keeps it.
// latestMs: the time of import.json (null: no file); seen: brewDefaults.importSeen
export const importIsNew = (latestMs, seen) => Number.isFinite(latestMs) && latestMs > 0 && !(Number(seen) >= latestMs);
// the Setup Interview has answers to lose: a question was answered (its green list) or it was finished (some Default settings share a
// question's name, so a value alone is no sign the interview was used)
export const hasSetupAnswers = bd => !!bd?.setupFinished || !!bd?.setupDone || (Array.isArray(bd?.setupAnswered) && bd.setupAnswered.length > 0);
// what a new file does: 'empty' (no answers yet: the interview opens as it would), 'built' (finished: the brewery is set up, so it asks
// ◀ Keep my brewery / 🔄 Start Over, PR 965 test run, new item 14, OakBarn Brewery, 2026-12-22, replacing the quiet start of 2026-12-21;
// proved first: a finished setup's answers from the Plan page on were emptied with no pop-up), 'warn' (answers not finished: the red
// warning first)
export const newImportMode = bd => !hasSetupAnswers(bd) ? 'empty' : bd.setupFinished ? 'built' : 'warn';
export const NEW_IMPORT_BUILT_WARN = 'A new file from the Importer is here, and your Skynet Brewery is already set up. Keep your brewery, or Start Over?';
export const NEW_IMPORT_BUILT_PARAS = when => [`The Importer exported a new file${when ? ` (${when})` : ''}. ◀ Keep my brewery leaves everything as it is: this file is not used, and you are not asked again for it.`,
  '🔄 Start Over opens the Setup Interview on the Plan page with the new file: your answers from the Plan page on are emptied (Units and Brewer Type stay). Save and Build all then builds a NEW Schema: the Schema your brewery is in now stays saved, and you can open it again on ☰ Menu > Schema.'];
export const NEW_IMPORT_WARN = 'A new file from the Importer is here. Go on with it from the Plan page? You will lose your answers from the Plan page on.';
export const NEW_IMPORT_PARAS = when => [`The Importer exported a new file${when ? ` (${when})` : ''}. Your answers before the Plan page (Units and Brewer Type) stay. The Plan page and every answer after it are emptied, and the Setup Interview opens on the Plan page with .brucfg Import ticked. Your Schemas and Tabs stay as they are.`,
  '◀ Keep my answers keeps the Setup Interview as it is. 🔄 Start Over and Import File on the Plan page does it later.'];

// ---- green (answered) questions (OakBarn Brewery, 2026-11-26: "Complete do not get focus on Open. Focus in Numeric Order."). A question
// is green once Next was pressed on it (Skip leaves it not green). The green ones are kept in brewDefaults.setupAnswered, so the
// interview opens again on the first question that is not green; Next and Skip always go to the very next question (2026-11-27: "No auto
// skip"), green or not. A branch's
// first page is green when every question of the branch is.
export function answeredAtStart(ctx, list = SETUP_QUESTIONS) {
  const bd = ctx.defaults || {};
  if (Array.isArray(bd.setupAnswered)) return new Set(bd.setupAnswered.filter(id => list.some(q => q.id === id)));
  // an interview finished before the green list was kept: what it saved counts as answered
  if (!bd.setupDone) return new Set();
  return new Set(list.filter(q => q.save === 'defaults' ? bd[q.id] !== undefined || (q.id === 'batch' && bd.batchL !== undefined)
    : q.id === 'airport' ? !!ctx.boil?.airport : q.id === 'elevation' ? ctx.boil?.elevationM != null : q.id === 'helpLang' ? !!ctx.helpLang : false).map(q => q.id));
}
export function isGreen(q, qs, answered) {
  if (q.kind !== 'branch') return answered.has(q.id);
  return qs.filter(x => x.step === q.step && x.kind !== 'branch').every(x => answered.has(x.id));
}
// the place of the first question at or after `from` that is not green (qs.length: the Done page)
export function nextOpen(qs, answered, from = 0) {
  for (let i = Math.max(0, from); i < qs.length; i++) if (!isGreen(qs[i], qs, answered)) return i;
  return qs.length;
}
// a step of the strip is green when every question in it is
export const stepGreen = (step, qs, answered) => qs.filter(q => q.step === step).every(q => isGreen(q, qs, answered));
// the must questions (steps 1 and 2) that are not green yet
export const mustMissing = (qs, answered) => qs.filter(q => q.must && !answered.has(q.id));
// the questions to answer before Finish (mustEnd): not ticked, or Other left blank
// its words in the red pop-up at Finish: Vessel 2 of 6 (Brew Kettle): What is Vessel 2 used for? (OakBarn Brewery, 2026-12-14: "Which
// Vessel is this?"): the vessel's Label after its heading, when it has one
export const endWords = (q, a) => { const hd = typeof q.head === 'function' ? q.head(a) : String(q.head ?? ''), l = q.endLbl ? String(a?.[q.endLbl] ?? '').trim() : '';
  return `${hd}${l ? ` (${l})` : ''}${hd || l ? ': ' : ''}${q.ask}`; };
export const endMissing = (qs, a) => qs.filter(q => q.mustEnd && (a?.[q.id] == null || a[q.id] === '' || answerError(q, a[q.id], a)));
// Close (OakBarn Brewery, 2026-11-26, typos fixed): "Close Button 1 - 3: Red Popup that 1 - 3 must be completed first. After that if all
// not green, Blue Pop up advising they do need completing and setting up Skynet depends on the answers to many of these questions to
// make it their own but it will work with just the first 3 questions."
export function setupMustMsg(qs) {
  const g = SETUP_STEPS.filter(x => qs.some(q => q.must && q.step === x)), n = g.map(x => SETUP_STEPS.indexOf(x) + 1);
  return `${n.length > 2 ? `Steps ${n[0]} to ${n[n.length - 1]}` : n.length === 2 ? `Steps ${n[0]} and ${n[1]}` : `Step ${n[0]}`} (${g.join(', ')}) must be completed first.`;
}
// (2026-11-27: "the first 2" now, since only steps 1 and 2 are mandatory)
// the Close pop-up's words after the first line, and how to come back (OakBarn Brewery, 2026-12-01, his Close Dialog picture, spelling
// corrected; the last sentence finished: "jump" to the first open question)
export const SETUP_CLOSE_PARAS = [
  'You can close the Setup Interview after you have made your first two choices. Since you are seeing this Popup, you have made those choices.',
  'Closing mid interview is fine, and you do not have to complete the entire interview at one sitting. You may have to mull over some of the choices or do a little outside research to give your best answer. The Setup Interview must be completed with all the answers or choices made to create YOUR Brewery.',
  'There are no Bad Answers. You are not graded. The Setup Interview is only a tool to help you set up Your Brewery so you can get to Brewing.',
  'If you cannot decide on a choice or answer, take a guess. Until the Setup Interview is completely done, almost any choice or question can be changed.',
  'Closing the Setup Interview saves any Choices or Questions, so you can come back later. If you close Skynet, and there are open choices or questions, the Setup Interview will open and jump to the first open question.',
];
// the second pop-up beside it: how to open the Setup Interview again, 1 the ☰ Menu, 2 🧭 Setup Interview (his picture, drawn live)
export const SETUP_CLOSE_MENU = ['🧪 Switch to Simulator', '🔧 Fix before next Brew Day', '🍺 Sample Schemas', '🧭 Setup Interview', '🐞 Report a Bug'];
export const SETUP_OPEN_MSG = 'The questions that are not green do need completing. Setting up Skynet depends on the answers to many of these questions to make it your own, but it will work with just the first 2 questions.';
