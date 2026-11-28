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
export const VESSEL_COUNTS = [['1', 'One vessel', 'One pot, or one All In One'], ['2', 'Two vessels', 'A Mash Tun (it may be a cooler) and a Kettle'], ['3', 'Three or more vessels', 'HLT, Mash Tun and Kettle']];
export const PUMP_COUNTS = [['1', 'One pump (or none)'], ['2', 'Two pumps']];
// Number of Hot Side vessels (OakBarn Brewery, 2026-11-27: "Number of Hot Side vessels needs to be a Box and you can enter a number.
// The number can be from 1 - 10"; "Then Branch depending on the number entered"): a whole number 1 to 10 (null: not a good one).
// The branches: 1, 2, and 3 or more (VESSELS_3UP)
// (2026-11-27 later: "Maybe 7 vessels could fit on the entire screen of a Tab at the 1920 x 1440 resolution and still be able to read
// the Gauges, and no room for text and other widgets, so maybe limit Hot Side to 6 and Fermentors to 6"): 1 to 6
export const VESSELS_MIN = 1, VESSELS_MAX = 6;
export const vesselCountOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= VESSELS_MIN && n <= VESSELS_MAX ? n : null; };
export const VESSELS_3UP = Array.from({ length: VESSELS_MAX - 2 }, (_, i) => String(i + 3));
// how one vessel is heated (OakBarn Brewery, 2026-11-27): the Tick Boxes of the one vessel branch, and the list on Default settings
export const VESSEL_HEATS = [['noboil', 'No Boil Brewer'], ['electricstove', 'Electric Stove Top'], ['gasstove', 'Gas Stove Top'], ['hotplate', 'Hot Plate'],
  ['turkeyfryer', 'Turkey Fryer'], ['gasburner', 'Brewery Gas Burner'], ['element', 'Internal Electric Element'],
  // (OakBarn Brewery, 2026-11-28: "add Bottom Heater", an element under the floor of the vessel, out of the wort)
  ['bottom', 'Bottom Heater']];
// No Boil Brewer, one vessel: "Single Vessel Brewer. Choose the Vessel that matches yours" (OakBarn Brewery, 2026-11-27, his picture):
// his three Skynet Vessel Templates with his words under them, and Other Skynet Template for any other one. [Template name, his words]
export const SINGLE_VESSELS = [['Generic_Brew_Vessel_Widget', 'Plain Pot'], ['Brew_Vessel_Low_TC_Output_Widget', 'Pot with 1.5 TC Outlet'],
  ['Brew_Vessel_Low_NPT_Output_Widget', 'Pot with NPT Outlet']];
// Electric Stove Top, one vessel (OakBarn Brewery, 2026-11-27: "Build the Vessel choices for If 1 vessel Electric stove top"): the
// Skynet Vessel Templates of a kettle on an electric stove, plain words under them
export const STOVE_ELECTRIC_VESSELS = [['Kettle_5_Gal_Electric_Stove', 'Kettle on an Electric Stove'],
  ['Kettle_5_Gal_Electric_Stove_Low_Drain', 'Kettle with a Ball Valve on an Electric Stove']];
// The other ways to heat one vessel (OakBarn Brewery, 2026-11-27: "Create all the branches for a 1 vessel system, Pot on Gas Stove top,
// all the way to Internal Electric element. The goal in the end of the interview is to find the best match from a sample brewery"):
// the Skynet Vessel Templates that fit each one, plain words under them
export const STOVE_GAS_VESSELS = [['Kettle_5_Gal_Gas_Stove', 'Kettle on a Gas Stove'],
  ['Kettle_5_Gal_Gas_Stove_Low_Drain', 'Kettle with a Ball Valve on a Gas Stove']];
export const HOT_PLATE_VESSELS = SINGLE_VESSELS;      // a pot on a hot plate: the same pots as No Boil
export const TURKEY_FRYER_VESSELS = [...SINGLE_VESSELS, ['Kettle_Basic', 'Kettle with Outlet, Thermowell and Side Inlet']];
export const GAS_BURNER_VESSELS = [['Kettle_Basic', 'Basic Kettle'], ['Kettle_Tall', 'Tall Kettle'], ['Kettle_Big_Fatty', 'Wide Kettle'],
  ['Kettle_Bottom_Drain', 'Kettle with Bottom Drain'], ['Kettle_Tangential_Steam_Slayer', 'Kettle with Steam Slayer']];
// Internal Electric Element (2026-11-27: "Internal Electric would use a vessel template with an element and a Probe"): only the
// Templates with an Element Port and a Thermowell
export const ELEMENT_VESSELS = [['Kettle_Basic_Electric', 'Basic Electric Kettle'], ['Kettle_Tall_Electric', 'Tall Electric Kettle'],
  ['Kettle_Big_Fatty_Electric', 'Wide Electric Kettle'], ['Kettle_Bottom_Drain_Electric', 'Electric Kettle with Bottom Drain'],
  ['Kettle_Tangential_Steam_Slayer_Electric', 'Electric Kettle with Steam Slayer'], ['Integrated_Electric_Kettle_Basic', 'Electric Kettle, Probe and Element Built In']];
// Bottom Heater (2026-11-28): the electric Templates with the element and probe built in, the closest to a heater under the floor
export const BOTTOM_HEAT_VESSELS = [['Integrated_Electric_Kettle_Basic', 'Electric Kettle, Probe and Element Built In'], ['Kettle_Bottom_Drain_Electric', 'Electric Kettle with Bottom Drain']];
// what the end build adds for the way it is heated (2026-11-27: "on something like a Brewery Gas Burner it would add the burner and
// ignition to the end build"); kept in the Brewery Build as `adds`
export const BUILD_ADDS = { burner: 'Gas Burner', igniter: 'Burner Igniter', element: 'Heating Element', probe: 'Temperature Probe' };
// the vessel choices and the heading by how the one vessel is heated (every VESSEL_HEATS answer has its own branch)
export const ONE_VESSEL_PICKS = { noboil: { head: 'Single Vessel Brewer', choices: SINGLE_VESSELS },
  electricstove: { head: 'Electric Stove Top Brewer', choices: STOVE_ELECTRIC_VESSELS },
  gasstove: { head: 'Gas Stove Top Brewer', choices: STOVE_GAS_VESSELS },
  hotplate: { head: 'Hot Plate Brewer', choices: HOT_PLATE_VESSELS },
  turkeyfryer: { head: 'Turkey Fryer Brewer', choices: TURKEY_FRYER_VESSELS },
  gasburner: { head: 'Brewery Gas Burner Brewer', choices: GAS_BURNER_VESSELS, adds: ['burner', 'igniter'] },
  element: { head: 'Internal Electric Element Brewer', choices: ELEMENT_VESSELS, adds: ['element', 'probe'] },
  bottom: { head: 'Bottom Heater Brewer', choices: BOTTOM_HEAT_VESSELS, adds: ['element', 'probe'] } };
// The size of the one vessel (OakBarn Brewery, 2026-11-27: "ask the Height and Diameter of a Vessel so the brewery could be drawn
// inside Skynet"; "also ask the Purported Volume and the Dead Space if Known. And in an electric vessel save Volume height so the
// element is submerged"; "Apply this to all the previous ones as well"): asked after the vessel is picked, for every way to heat it.
// The same field names as a Vessel's Properties (Rule 19.2), in the Units picked: Diameter and Height in inches or cm, the rest in
// gallons or liters. Skynet works the Volume out from Diameter and Height (a cylinder) and draws the vessel by it.
// [key, words, 'len' or 'vol', only for these heats]
export const VESSEL_SIZE_FIELDS = [['diameter', 'Inside Diameter', 'len'], ['vheight', 'Inside Height', 'len'],
  ['volume', 'Purported Volume (what it is sold as)', 'vol'], ['deadspace', 'Dead Space (if known: what stays in it)', 'vol'],
  ['elementDepth', 'Top of the vessel down to the top of the element', 'len', ['element']]];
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
  return Math.round((units === 'Metric' ? gal * L_PER_GAL : gal) * 10) / 10;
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
    out[k] = Math.round((units === 'Metric' ? +v[k] * f : +v[k] / f) * 100) / 100;
  }
  return out;
}
// the words under the vessel pictures for what the build adds ('' when it adds nothing)
export const addsNote = (a, heatKey = 'vesselHeat') => { const ad = ONE_VESSEL_PICKS[a?.[heatKey]]?.adds; return ad?.length ? `Your build also gets: ${ad.map(k => BUILD_ADDS[k]).join(' and ')}.` : ''; };
const onePick = a => ONE_VESSEL_PICKS[a?.vesselHeat] || ONE_VESSEL_PICKS.noboil;

// ---- Two vessels (OakBarn Brewery, 2026-11-27: "start the two Vessel, First Vessel with How Heated. No Boil only for a 1 vessel
// system"; "and ask what the vessel is used for. BK, HLT, BK & HLT, MLT in the 2 vessel"; "And ask Tangential, Steam Slayer or Sparge
// Arm, and Sight Glass so we can give the proper choice of vessels starting with 2 vessels"; "If you do in Tick Box format they can pick
// more than 1 and ask where on vessel"). The same questions for each vessel, one after the other (vesselRows), so 3 or more can use
// them later.
// (2026-11-27: a two vessel Mash Tun is often a cooler: "Yes, Maybe a No Heat Tick Box")
export const MULTI_HEATS = [...VESSEL_HEATS.filter(([k]) => k !== 'noboil'), ['noheat', 'No Heat']];
export const VESSEL_USES = [['bk', 'Boil Kettle (BK)'], ['hlt', 'Hot Liquor Tank (HLT)'], ['bkhlt', 'BK and HLT'], ['mlt', 'Mash Tun (MLT)']];
// the parts asked about, each with where it is on the vessel
// (2026-11-27 later: "Add Bottom Drain with skirt to questions"; "and Temperature Probe")
export const VESSEL_PARTS = [['tangential', 'Tangential Inlet'], ['steamSlayer', 'Steam Slayer'], ['sparge', 'Sparge Arm'], ['sight', 'Sight Glass'],
  ['skirt', 'Bottom Drain with Skirt'], ['probe', 'Temperature Probe'],
  // where the element is (OakBarn Brewery, 2026-11-28: "Where is the Internal Heater Located?"): only asked of an Internal Electric Element
  ['element', 'Heating Element'],
  // a vessel fitting that is closed (OakBarn Brewery, 2026-11-28: "add endcap as a way of terminating an IP ... sometimes it is a vessel
  // fitting but closed")
  ['endcap', 'End Cap (closed fitting)']];
// the parts asked of a vessel heated this way (the Heating Element only with an Internal Electric Element)
export const partsFor = heat => VESSEL_PARTS.filter(([k]) => k !== 'element' || heat === 'element');
// the parts the Skynet Templates are matched on (where the element is, is not)
const MATCH_PARTS = new Set(VESSEL_PARTS.map(([k]) => k).filter(k => k !== 'element' && k !== 'endcap'));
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
export const SKIRT_SPOTS = [['bottom', 'Bottom Center']];
export const spotsOf = part => part === 'sight' ? SIGHT_SPOTS : part === 'skirt' ? SKIRT_SPOTS : VESSEL_SPOTS;
// where a part starts when it is ticked
export const PART_SPOT = { tangential: 'fll', steamSlayer: 'fhr', sparge: 'fhl', sight: 'left', skirt: 'bottom', probe: 'fmlc', element: 'bmlr', endcap: 'bmlc' };
export const partsClean = v => { const o = {}; for (const [k] of VESSEL_PARTS) if (v?.[k] && spotsOf(k).some(([s]) => s === v[k])) o[k] = v[k]; return o; };
export const partsWords = v => { const o = partsClean(v), w = VESSEL_PARTS.filter(([k]) => o[k]).map(([k, t]) => `${t} (${spotsOf(k).find(([s]) => s === o[k])[1]})`); return w.length ? w.join(', ') : 'None of these'; };
// the Vessel Layout sample (OakBarn Brewery, 2026-11-27: "Create a Vessel Sample for Layout that a User can Pop Up"): his picture drawn
// by Skynet, the Front, the Back and the Sight Glass; the places of the parts ticked are filled in. An SVG string, colors from the page
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function vesselLayoutSvg(parts = {}) {
  const on = partsClean(parts), used = new Map(VESSEL_PARTS.filter(([k]) => on[k]).map(([k, t]) => [on[k], t]));
  const W = 220, Hh = 300, M = 120, PW = W + 2 * M, top = 50, out = [];
  const panel = (i, title, color, spots) => {
    const x0 = i * PW + M;
    out.push(`<text x="${x0 + W / 2}" y="${top - 18}" text-anchor="middle" font-weight="700" font-size="16" fill="currentColor">${esc(title)}</text>`,
      `<rect x="${x0}" y="${top}" width="${W}" height="${Hh}" fill="none" stroke="currentColor" stroke-width="3"/>`);
    for (const [key, w, x, y, la] of spots) {
      const cx = x0 + x * W, cy = top + y * Hh, part = used.get(key);
      out.push(`<circle cx="${cx}" cy="${cy}" r="8" stroke="${color}" stroke-width="3" fill="${part ? color : 'none'}"><title>${esc(part ? `${part}: ${w}` : w)}</title></circle>`);
      const [tx, ty, an] = la === 'none' ? [] : x < 0.15 ? [x0 - 12, cy + 4, 'end'] : x > 0.85 ? [x0 + W + 12, cy + 4, 'start'] : w.includes('Mid Low Center') ? [cx, cy + 24, 'middle'] : y > 0.9 ? [cx, top + Hh + 18, 'middle'] : [cx, cy - 14, 'middle'];
      if (tx !== undefined) out.push(`<text x="${tx}" y="${ty}" text-anchor="${an}" font-size="12" fill="currentColor"${part ? ' font-weight="700"' : ''}>${esc(part ? `${w}: ${part}` : w)}</text>`);
    }
  };
  LAYOUT_SIDES.forEach(([s, sw], i) => panel(i, sw, i ? '#a050c8' : '#e03c3c', LAYOUT_PLACES.map(([k, w, x, y]) => [s + k, w, x, y])));
  // the Sight Glass: a tube from high to low, on the Right or the Left only
  const x2 = 2 * PW + M;
  for (const [k, w] of SIGHT_SPOTS) { const x = x2 + (k === 'left' ? 0.2 : 0.8) * W; out.push(`<line x1="${x}" y1="${top + 0.12 * Hh}" x2="${x}" y2="${top + 0.85 * Hh}" stroke="${on.sight === k ? '#e03c3c' : 'currentColor'}" stroke-opacity="${on.sight === k ? 1 : 0.35}" stroke-width="4"/>`); }
  panel(2, 'Sight Glass: Left or Right only', '#e03c3c', SIGHT_SPOTS.flatMap(([k, w]) => [[k, w, k === 'left' ? 0.2 : 0.8, 0.12, 'none'], [k, w, k === 'left' ? 0.2 : 0.8, 0.85, 'none']]));
  for (const [k, w] of SIGHT_SPOTS) out.push(`<text x="${x2 + (k === 'left' ? 0.2 : 0.8) * W}" y="${top + 0.5 * Hh}" text-anchor="middle" font-size="12" fill="currentColor"${on.sight === k ? ' font-weight="700"' : ''}>${esc(w)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${3 * PW} ${top + Hh + 30}" width="100%" role="img" aria-label="Vessel Layout">${out.join('')}</svg>`;
}
// the IPs of a vessel drawn like OakBarn Brewery's picture (2026-11-28: "More like this and a Redo to take you back if a User forgot an
// IP"): the vessel seen from the front, a numbered red circle on each part ticked (dashed: on the Back), the list beside it. An SVG
// string, colors from the page. [number, words] of each part, in the order of VESSEL_PARTS
export const ipList = parts => { const on = partsClean(parts); let n = 0; const out = [];
  for (const [k, t] of VESSEL_PARTS) { if (!on[k]) continue; n++;
    if (k === 'sight') out.push([`${n}a`, `${t} (top)`], [`${n}b`, `${t} (bottom)`]);
    else out.push([String(n), `${t}: ${spotsOf(k).find(([s]) => s === on[k])[1]}`]); }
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
    if (k === 'skirt') { ring(0.5, 1.04, num, false); continue; }
    const s = on[k], [x, y] = place[s.slice(1)] || [0.5, 0.5]; ring(Math.min(0.92, Math.max(0.08, x)), Math.min(0.93, y), num, s[0] === 'b', k === 'element');
  }
  list.forEach(([nn, w], j) => out.push(`<text x="${x0 + W + 50}" y="${y0 + 18 + j * 24}" font-size="15" font-weight="700" fill="currentColor">${esc(`${nn}. ${w}`)}</text>`));
  if (!list.length) out.push(`<text x="${x0 + W + 50}" y="${y0 + 18}" font-size="15" fill="currentColor">No parts ticked</text>`);
  out.push(`<text x="${x0 + W + 50}" y="${y0 + Hh}" font-size="12" fill="currentColor" fill-opacity="0.75">Solid: on the Front. Dashed: on the Back.</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x0 + W + 420} ${y0 + Hh + 40}" width="100%" style="max-width:760px" role="img" aria-label="The IPs of your vessel">${out.join('')}</svg>`;
}
// the Skynet Vessel Templates a vessel of 2 or more is picked from: [Template, plain words, used for, parts it has, heat]
// heat: 'element' (an Element Port), 'estove' or 'gstove' (on a stove), '' (heated from under it: a burner, a hot plate ...)
const K = ['bk', 'bkhlt'], H = ['hlt', 'bkhlt'];
export const VESSEL_POOL = [
  ['Kettle_Basic', 'Basic Kettle', K, ['tangential', 'probe'], ''], ['Kettle_Tall', 'Tall Kettle', K, ['tangential', 'probe'], ''],
  ['Kettle_Big_Fatty', 'Wide Kettle', K, ['tangential', 'probe'], ''], ['Kettle_Bottom_Drain', 'Kettle with Bottom Drain', K, ['probe'], ''],
  ['Kettle_Bottom_Drain_2', 'Kettle with Bottom Drain and Tangential Inlet', K, ['tangential', 'probe'], ''],
  ['Kettle_Tangential_Steam_Slayer', 'Kettle with Steam Slayer', K, ['tangential', 'steamSlayer', 'probe'], ''],
  ['OakBarn_Stout_Kettle', 'Kettle with Sight Glass and Skirt Drain', K, ['tangential', 'sight', 'skirt', 'probe'], ''],
  ['Kettle_5_Gal_Electric_Stove_Low_Drain', 'Kettle with a Ball Valve on an Electric Stove', K, [], 'estove'],
  ['Kettle_5_Gal_Gas_Stove_Low_Drain', 'Kettle with a Ball Valve on a Gas Stove', K, [], 'gstove'],
  ['Kettle_Basic_Electric', 'Basic Electric Kettle', K, ['tangential', 'probe'], 'element'], ['Kettle_Tall_Electric', 'Tall Electric Kettle', K, ['tangential', 'probe'], 'element'],
  ['Kettle_Big_Fatty_Electric', 'Wide Electric Kettle', K, ['tangential', 'probe'], 'element'],
  ['Kettle_Bottom_Drain_Electric', 'Electric Kettle with Bottom Drain', K, ['probe'], 'element'],
  ['Kettle_Bottom_Drain_2_Electric', 'Electric Kettle with Bottom Drain and Tangential Inlet', K, ['tangential', 'probe'], 'element'],
  ['Kettle_Tangential_Steam_Slayer_Electric', 'Electric Kettle with Steam Slayer', K, ['tangential', 'steamSlayer', 'probe'], 'element'],
  ['Integrated_Electric_Kettle_Basic', 'Electric Kettle, Probe and Element Built In', K, ['probe'], 'element'],
  ['HLT', 'Hot Liquor Tank with Sparge', H, ['tangential', 'sparge', 'probe'], 'element'],
  ['OakBarn_Big_MAC_HLT', 'Hot Liquor Tank with Sight Glass', H, ['tangential', 'sight', 'probe'], 'element'],
  ['OakBarn_HLT_Radiator', 'Hot Liquor Tank, Element at the Back', H, ['tangential', 'probe'], 'element'],
  ['Brew_Vessel_Big_Mac_Widget', 'Big Vessel with Sparge and Tangential Inlet', ['bk', 'hlt', 'bkhlt', 'mlt'], ['tangential', 'sparge', 'probe'], 'element'],
  ['Mash_Tun', 'Mash Tun with Sparge', ['mlt'], ['sparge', 'probe'], ''], ['OakBarn_MLT', 'Mash Tun with Sparge and Skirt Drain', ['mlt'], ['sparge', 'skirt', 'probe'], '']];
export const POOL_MAX = 6;      // "Try to limit the choices to 6 or less in the upper selection but you can add more" (Other Skynet Template)
// the vessels that fit what this one is used for, how it is heated and the parts ticked, the best match first (at most 6)
export function poolPicks(use, heat, parts) {
  const forUse = VESSEL_POOL.filter(p => !use || p[2].includes(use));
  const fits = p => heat === 'element' || heat === 'bottom' ? p[4] === 'element' : heat === 'electricstove' ? p[4] === 'estove' || p[4] === ''
    : heat === 'gasstove' ? p[4] === 'gstove' || p[4] === '' : p[4] === '';
  let list = forUse.filter(fits); if (!list.length) list = forUse;      // none heated that way yet: every one for that use
  const want = Object.keys(partsClean(parts)).filter(k => MATCH_PARTS.has(k));
  // narrowed by the parts (2026-11-27: "narrow the Vessel selections based on the answers to the new questions"): only the vessels
  // with every part ticked; when none has them all, the closest ones
  const all = list.filter(p => want.every(k => p[3].includes(k))); if (all.length) list = all;
  const score = p => want.filter(k => p[3].includes(k)).length * 2 - p[3].filter(k => !want.includes(k)).length * 0.5
    + (heat === 'electricstove' && p[4] === 'estove' || heat === 'gasstove' && p[4] === 'gstove' ? 1 : 0);
  return list.map((p, i) => [p, score(p), i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).slice(0, POOL_MAX).map(([p]) => [p[0], p[1]]);
}
// true when the vessels shown have every part ticked (false: none has them all, the closest are shown)
export const poolExact = (use, heat, parts) => { const want = Object.keys(partsClean(parts)).filter(k => MATCH_PARTS.has(k)); return poolPicks(use, heat, parts).some(([k]) => want.every(x => VESSEL_POOL.find(p => p[0] === k)[3].includes(x))); };
// the rows of vessel n of count: How heated, Used for, Parts, the vessel, its size
export function vesselRows(n, count) {
  const v = `v${n}`, when = { vesselCount: String(count) }, of = `Vessel ${n} of ${count}`, D = (ctx, k) => ctx.defaults?.[v + k];
  const ok = (list, x) => list.some(([k]) => k === x) ? x : '';
  return [
    { id: v + 'Heat', step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head: of,
      ask: `How is Vessel ${n} heated?`, why: 'Tick the one that heats this vessel.', choices: MULTI_HEATS, start: ctx => ok(MULTI_HEATS, D(ctx, 'Heat')) },
    { id: v + 'Use', step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head: of,
      ask: `What is Vessel ${n} used for?`, why: 'Tick what this vessel does on Brew Day.', choices: VESSEL_USES, start: ctx => ok(VESSEL_USES, D(ctx, 'Use')) },
    // IP Placements: how Skynet places the IPs, before the parts (OakBarn Brewery, 2026-11-28: "we need to add a little Info type
    // screen at the beginning of IP Placements explaining Skynet method. I will supply that")
    { id: v + 'IpInfo', step: 'Brewery', kind: 'info', save: 'none', when, head: of, ask: 'IP Placements',
      why: 'Next you tick the parts of your vessel and pick where each one is. Skynet places an IP (a point where a pipe, hose or part joins the vessel) at each one.' },
    { id: v + 'Parts', step: 'Brewery', kind: 'multi', save: 'defaults', when, head: of,
      ask: `Does Vessel ${n} have any of these?`, why: 'Tick every one it has (or none), and pick where it is on the vessel. Skynet picks the vessels that match.',
      choices: (ctx, a) => partsFor((a ?? ctx?.answers)?.[v + 'Heat']), start: ctx => partsClean(D(ctx, 'Parts')) },
    // the IPs drawn, with ↺ Redo back to the parts when one was forgotten (his picture, 2026-11-28)
    { id: v + 'IpCheck', step: 'Brewery', kind: 'iplayout', save: 'none', when, head: of, parts: v + 'Parts', ask: `The IPs of Vessel ${n}`,
      why: 'Each red circle is a part you ticked, numbered as in the list. Forgot one, or one is in the wrong place? ↺ Redo goes back to the parts.' },
    { id: v + 'Template', step: 'Brewery', kind: 'vessel', save: 'defaults', ifSet: true, when, heat: v + 'Heat', head: of,
      ask: `Choose the Vessel that matches Vessel ${n}:`, why: 'Click the picture of your vessel, then Next ▶. The best match is first.',
      group: 'Vessel Widget', groupNote: a => poolExact(a?.[v + 'Use'], a?.[v + 'Heat'], a?.[v + 'Parts'])
        ? `Only the Skynet Templates that fit what Vessel ${n} is used for, how it is heated and every part you ticked: ${partsWords(a?.[v + 'Parts'])}. Other Skynet Template has every one.`
        : `No Skynet Template has every part you ticked yet (${partsWords(a?.[v + 'Parts'])}): these are the closest. Other Skynet Template has every one.`,
      other: 'Skynet Vessel Templates', otherBtn: 'Other Skynet Template',
      choices: (ctx, a) => { const x = a ?? ctx?.answers; return poolPicks(x?.[v + 'Use'], x?.[v + 'Heat'], x?.[v + 'Parts']); },
      start: ctx => D(ctx, 'Template') || '' },
    { id: v + 'Size', step: 'Brewery', kind: 'size', save: 'defaults', when, heat: v + 'Heat', head: `Size of Vessel ${n}`,
      ask: 'Measure the inside of this vessel:',
      why: 'Type the inside Diameter and Height: Skynet works out the Volume and draws the vessel to size. The rest only if you know them. Skip keeps the Template\'s own size.',
      start: (ctx, a) => sizeIn(D(ctx, 'Size'), a?.units === 'Metric' ? 'Metric' : 'US') }];
}
export const TWO_VESSEL_ROWS = [...vesselRows(1, 2), ...vesselRows(2, 2)];
// ---- The Cold Side (OakBarn Brewery, 2026-11-27: "next PR Cold side, and Change to 9 Fermentors as the Manifolds are easier on the
// cold side"; "How cooled or Not. One Option is always a Fermentation Chamber for cooling. Peltier is another option for cooling,
// Manual Ice Bath also, Glycol"): Number of Fermentors, 1 to 9, then How is it cooled? for each fermentor
export const FERMENTORS_MIN = 1, FERMENTORS_MAX = 9;
export const fermentorCountOf = v => { const n = Number(String(v ?? '').trim()); return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= FERMENTORS_MIN && n <= FERMENTORS_MAX ? n : null; };
// how it is cooled ("Glycol can be Coil or Jacket")
export const FERMENTOR_COOLS = [['none', 'Not Cooled'], ['chamber', 'Fermentation Chamber'], ['peltier', 'Peltier'], ['icebath', 'Manual Ice Bath'],
  ['glycolcoil', 'Glycol Coil'], ['glycoljacket', 'Glycol Jacket']];
// what kind (2026-11-27: "Type Conicals, Brew Bucket, Carboy, common fermentors sold" by a homebrew shop, "similar to what they sell as
// graphics"; "carboys can be glass or plastic and a Corny Keg is an option as I have fermented in them"). No shop or maker names.
// [key, words, the ways it can be cooled ("Might ask Type first as that can limit how cooled"; "One option is always a Fermentation
// Chamber")]
export const FERMENTOR_TYPES = [['bucket', 'Plastic Bucket', ['none', 'chamber', 'peltier', 'icebath']],      // "Plastic Bucket: most people start there"
  ['conical', 'Conical', ['none', 'chamber', 'peltier', 'glycolcoil', 'glycoljacket']],
  ['unitank', 'Unitank', ['none', 'chamber', 'peltier', 'glycolcoil', 'glycoljacket']],
  ['brewbucket', 'Stainless Bucket', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['glasscarboy', 'Glass Carboy', ['none', 'chamber', 'peltier', 'icebath']],
  ['plasticcarboy', 'Plastic Carboy', ['none', 'chamber', 'peltier', 'icebath']], ['corny', 'Corny Keg', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['other', 'Other', FERMENTOR_COOLS.map(([k]) => k)],
  // a second row (2026-11-27: "On the Type add a second row (I know this violates the rule but here it makes sense). For a Conical
  // Stainless Bucket and the" plastic pressure fermentor "looking thing"): the one exception to 8 Tick Boxes on a line (Rule 2.6)
  ['ssconical', 'Stainless Conical Bucket', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['pressureconical', 'Plastic Pressure Conical', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],
  ['pressurefermentor', 'Plastic Pressure Fermentor', ['none', 'chamber', 'peltier', 'icebath', 'glycolcoil']],      // the rounder one, no cone
  ['crock', 'Ceramic Crock', ['none', 'chamber', 'peltier', 'icebath']],
  ['plasticjug', 'Plastic Jug with Tap', ['none', 'chamber', 'peltier', 'icebath']]];      // round jug, big screw cap with a carry handle      // 2026-11-27: "Ceramic Crock Fermentation Vessel"
export const FERMENTOR_TYPE_ROW = 8;      // the first row has 8, the second row the rest
// Peltier on every kind (OakBarn Brewery, 2026-11-28: "Missing Peltier on Fermenter Cooling Types")
export const coolsFor = type => { const t = FERMENTOR_TYPES.find(([k]) => k === type); return t ? FERMENTOR_COOLS.filter(([k]) => t[2].includes(k)) : FERMENTOR_COOLS; };
// the pictures over the Tick Boxes: simple drawings by Skynet (no shop pictures), colors from the page
const P = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 90" width="60" height="90" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">${body}</svg>`;
export const FERMENTOR_PICS = {
  conical: P('<path d="M12 8h36v42l-18 22-18-22z"/><path d="M30 72v8M24 80h12M14 52l-6 30M46 52l6 30"/><path d="M12 8q18-6 36 0"/>'),
  unitank: P('<path d="M12 10h36v44l-18 18-18-18z"/><path d="M12 10q18-7 36 0"/><path d="M12 18h36M12 28h36M12 38h36" stroke-dasharray="3 3"/><path d="M30 72v8M14 56l-6 26M46 56l6 26"/>'),
  brewbucket: P('<path d="M14 14h32l-3 60H17z"/><path d="M12 14h36"/><path d="M14 14q16-10 32 0"/><circle cx="30" cy="62" r="3"/><path d="M33 62h6"/>'),
  bucket: P('<path d="M13 24h34l-4 54H17z"/><path d="M11 18h38v6H11z"/><path d="M13 32h34M14 40h32"/><path d="M11 21q19-26 38 0"/><path d="M26 4h8" stroke-width="4"/>'),
  crock: P('<path d="M14 22q-4 6-4 26t4 28q16 6 32 0 4-8 4-28t-4-26z"/><path d="M12 16h36v6H12z"/><path d="M24 10h12v6H24z"/><path d="M27 6h6v4h-6z"/><path d="M10 34h-4v12h4M50 34h4v12h-4"/><path d="M11 56h38" opacity=".5"/>'),
  glasscarboy: P('<path d="M24 6h12v10q14 6 14 22v34q0 8-8 8H18q-8 0-8-8V38q0-16 14-22z"/><path d="M16 44h28" opacity=".5"/>'),
  plasticcarboy: P('<path d="M25 6h10v8q12 4 12 16v44q0 6-6 6H19q-6 0-6-6V30q0-12 12-16z"/><path d="M13 40h34M13 52h34M13 64h34" stroke-dasharray="4 3"/><path d="M30 74v6M26 80h8"/>'),      // with a tap low on the front
  corny: P('<path d="M20 16h20v60H20z"/><path d="M18 14h24v5H18zM18 73h24v5H18z"/><path d="M25 8h10v6H25z"/><path d="M22 14v-4M38 14v-4"/>'),
  other: P('<path d="M14 12h32v66H14z"/><path d="M24 34q0-8 6-8t6 8q0 5-6 8v6"/><circle cx="30" cy="56" r="1.5" fill="currentColor"/>'),
  ssconical: P('<path d="M14 12h32v38l-16 16-16-16z"/><path d="M12 12h36"/><path d="M14 12q16-9 32 0"/><path d="M30 66v6M16 48l-4 32M44 48l4 32M12 70h36"/>'),
  // 2026-11-27 ("plastic fermentors, 2 are" plastic pressure fermentors, "create line drawing similar"): the conical one on a ring stand
  // with a round collection jar under the cone
  pressureconical: P('<path d="M27 4h6v4h-6z"/><path d="M22 8h16q8 3 8 12v22l-12 14h-8L14 42V20q0-9 8-12z"/><path d="M30 56v4"/><circle cx="30" cy="66" r="6"/><path d="M12 42h36"/><path d="M14 42l-4 42M46 42l4 42M11 72h38"/>'),
  // the rounder one: a tall capsule standing in a ring stand
  pressurefermentor: P('<path d="M27 4h6v5h-6z"/><path d="M24 9h12q8 2 8 12v40q0 10-14 13-14-3-14-13V21q0-10 8-12z"/><path d="M16 60h28"/><path d="M18 64l-4 22M42 64l4 22M15 80h30"/>'),
  // a round plastic jug with a big screw cap, a carry handle over it and a tap low on the front
  plasticjug: P('<path d="M20 14h20v6H20z"/><path d="M18 14q0-10 12-10t12 10"/><path d="M20 20q-10 4-10 18v32q0 10 20 10t20-10V38q0-14-10-18"/><path d="M30 70v6M26 76h8"/>') };
const upTo = n => Array.from({ length: FERMENTORS_MAX - n + 1 }, (_, i) => String(n + i));      // fermentor n shows when there are n or more
// for each fermentor: what kind first ("Might ask Type first as that can limit how cooled"), then how it is cooled (only the ways that
// fit that kind)
export const FERMENTOR_ROWS = Array.from({ length: FERMENTORS_MAX }, (_, i) => { const n = i + 1, when = { fermentorCount: upTo(n) },
    head = a => `Cold Side: Fermentor ${n} of ${fermentorCountOf(a?.fermentorCount) ?? n}`, typeId = `f${n}Type`, coolId = `f${n}Cool`;
  return [{ id: typeId, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head, pics: FERMENTOR_PICS,
      ask: `What kind of fermentor is Fermentor ${n}?`, why: 'Tick the one that is most like it.', choices: FERMENTOR_TYPES.map(([k, w]) => [k, w]),
      tickMax: FERMENTOR_TYPES.length, tickRow: FERMENTOR_TYPE_ROW,
      start: ctx => FERMENTOR_TYPES.some(([k]) => k === ctx.defaults?.[typeId]) ? ctx.defaults[typeId] : '' },
    { id: coolId, step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when, head,
      ask: `How is Fermentor ${n} cooled?`, why: 'Tick the one that cools this fermentor, or Not Cooled. Only the ways that fit its kind are here.',
      choices: (ctx, a) => a ? coolsFor(a[typeId]) : FERMENTOR_COOLS,
      start: ctx => FERMENTOR_COOLS.some(([k]) => k === ctx.defaults?.[coolId]) ? ctx.defaults[coolId] : '' }]; }).flat();
export const VESSEL_KEYS = ['vesselCount', 'allInOne', 'kettleOutlet', 'kettlePump', 'pumpCount', 'recirculate', 'allGrainPlus'];
// the Brewer Level (1 to 9) from the answers
export function brewerLevelOf(v) {
  const c = vesselCountOf(v?.vesselCount), n = c == null ? '' : c >= 3 ? '3' : String(c);
  if (n === '1') return v.allInOne ? '4' : v.kettlePump ? '3' : v.kettleOutlet ? '2' : '1';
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
// The Interface step (OakBarn Brewery, 2026-11-28: "we need the Interface Section Right after the Brewery Section"): 7 steps, 1 Units
// 2 Brewer Type 3 Brewery 4 Interface 5 Other Defaults 6 Recipe Defaults 7 Help Language
export const SETUP_STEPS = ['Units', 'Brewer Type', 'Brewery', 'Interface', 'Other Defaults', 'Recipe Defaults', 'Help Language'];
// the first Interface question (OakBarn Brewery, 2026-11-28, his picture: "Interface First question", four Tick Boxes on one row;
// "Branch from Answer"; "No Automation, Skip Interface Interview"): every answer opens its own branch of Interface questions; No
// Automation skips the rest of the Interface Interview. [value, his words]
export const AUTOMATION_KINDS = [['none', 'No Automation'], ['newiot', 'New to IoT Arduino'], ['knowiot', 'Know IoT Brewery not Wired'], ['wired', 'Brewery Wired']];
// the answers that go on to more Interface questions (each its own branch, the questions still to come)
export const AUTOMATION_BRANCHES = AUTOMATION_KINDS.map(([k]) => k).filter(k => k !== 'none');
// the branches (OakBarn Brewery, 2026-11-28): "New to IoT: Read Me File and then Plan File"; "Know IoT: Plan"; "Wired Brewery: How many
// interfaces"; "all IoT get to how many interfaces eventually"; "Just wired gets to skip earlier interview"
// How many Interfaces: a whole number 1 to 9 (null: not a good one)
export const INTERFACES_MIN = 1, INTERFACES_MAX = 9;
export const interfaceCountOf = v => { const t = String(v ?? '').trim(), n = Number(t); return t !== '' && Number.isInteger(n) && n >= INTERFACES_MIN && n <= INTERFACES_MAX ? n : null; };
// the Brewer Types question 2 offers; All Grain Mill own Grain is All Grain (own Grain Mill)
const MILL = 'allgrainmill', GRAIN = 'allgrain', BIAB = 'biab', AIO = 'allinone';
// the Brewer Types that mash their own grain (they get the Mash Profile question)
export const GRAIN_TYPES = [BIAB, AIO, GRAIN, MILL];
// question 2's Tick Boxes, in Fritz's words (2026-11-27), each a Brewer Type (public/recipecalc.js BREWER_TYPES)
// (2026-11-27 later: "Add All in One Brewer and BIAB to brewer types")
export const BREWER_TICKS = [['cankit', 'Extract Kit'], ['partial', 'Extract Brewer add Own Hops'], [BIAB, 'BIAB (Brew in a Bag)'], [AIO, 'All In One Brewer'], [GRAIN, 'All Grain'], [MILL, 'All Grain Mill own Grain']];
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
};

// Screen 2, the button guide (OakBarn Brewery, 2026-11-27, "Screen Interview 2", his picture, spelling and grammar corrected): after the
// Welcome page. Each row: the buttons as they look (no: true = with the ⛔ Do Not Enter sign) and what they do
export const SETUP_GUIDE = {
  intro: 'The Setup Interview has a button selection at the top of every screen.',
  rows: [
    [[['? Help']], 'Brings up the Help for the question. If you do not understand that, I cannot help!'],
    [[['◀ Back']], 'Returns to the previous screen.'],
    [[['Skip']], 'Allows you to skip the question. You can return later. Next will also work.'],
    [[['Skip', true], 'and', ['Next ▶', true]], 'are not available on 1. Units or 2. Brewer Type until the questions are answered.'],
    [[['Next ▶', 'primary']], 'goes to the next question. Skip and Next do very similar actions.'],
    [[['✖ Close'], ['✕']], 'Closes the interview.'],
    [[['✖ Close', true], ['✕', true]], 'are not available until 1. Units and 2. Brewer Type are answered.'],
  ],
};

// Screen 3, how to answer (OakBarn Brewery, 2026-11-27, "Screen 3", his picture, spelling and grammar corrected): the first method is a
// Tick Box, shown before and after a click
export const SETUP_TICK = {
  intro: 'Questions are answered in two methods. The first method is to check a Tick Box:',
  ask: 'Are you a morning person?',
  boxes: ['Yes', 'If 11:59 = morning', 'No'],
  ticked: 1,
};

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
};

// Screen 5, Hot Spots (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected): the steps strip can be clicked to
// go to a step; the sample strip on the page can be tried (it shows below how that step's page looks)
export const SETUP_HOTSPOTS = {
  intro: 'We are almost ready to start the interview, but one last option is available on some screens.',
  spots: 'These are all Hot Spots. You can click them to navigate.',
  sample: 'Other Defaults',
  click: 'Click 5. Other Defaults and you are taken to the Setup Interview: Other Defaults',
};

// Screen 6, the last one before question 1 (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected)
export const SETUP_START = {
  paras: [
    'We are now going to start the interview with two easy questions.',
    'Answer the questions to the best of your knowledge; there are no bad answers. You will not be graded. These are only an aid to you, and if you do not know the answer or it just doesn\'t matter... Try to use the best answer or just take your best guess. But the more accurate you are, the more the Brewery will match your existing Brewery. Skynet wants its screens to look like YOUR Brewery as much as the limitations of this program allow.',
    'Skynet has some "canned" Processes that allow for the flow of the Brew Day to help you brew. It can be as simple as Step by Step coaching, or an automated Brewery that controls Pumps and delivers hop warnings to the Brewer. It can be as simple or complicated as you want to make it.',
    'Unfortunately, there is some coding involved that has a learning curve. Hopefully, with the way it was designed, the "canned" samples, the error handling and the predictive text, the learning curve is a ladder and not a mountain.',
  ],
  proceed: 'Let\'s get to the Interview:',
};
// the screens before question 1, in Fritz's order (at -6 is the first)
export const SETUP_INTRO = ['welcome', 'guide', 'tick', 'drop', 'hot', 'start'];

export const SETUP_QUESTIONS = [
  // ---- 1 and 2: must be answered (Skip shows 🚫 Not allowed)
  // Question 1 (OakBarn Brewery, 2026-11-27, his picture, spelling and grammar corrected; "Have all the Next Do Not Enter until a tick
  // is made"): the words before the question (lead), then the question as Tick Boxes (tick: true); every Next ▶ has the ⛔ until one
  // is ticked
  { id: 'units', step: 'Units', kind: 'pick', tick: true, save: 'defaults', must: true,
    lead: ['What Units do you prefer to work in? There are only two choices: US or Metric. This is only how your data and entries are handled. One is not more precise than the other, as the limitations of precision are more based on the physical nature of the hardware, like a Temperature Probe.',
      'All calculations and stored data are always kept as metric, and this choice only affects what you see or enter on the screen. There are a lot of things that go on behind the scenes that you cannot see or influence.',
      'Two Examples:',
      'newSec is a command that can change a time into seconds. That is needed to get an elapsed time into a seconds format for calculations. You do not need to see it or affect it other than providing the time (although in some cases Skynet has already decided what timer to use).',
      'Skynet can import an XML file from BeerSmith (and others). All you need to do is supply the files, and Skynet does the rest. You can take a break and get a snack while things go on behind the screens, but be fast as it does not take much time.'],
    head: 'And now for that 1st Question:',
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
    ask: 'What type of Brewer are you now?',
    why: '',
    choices: ctx => BREWER_TICKS.filter(([k]) => ctx.brewerTypes.some(([t]) => t === k)),
    start: ctx => { const t = ctx.defaults?.brewerType; return ctx.brewerTypes.some(([k]) => k === t) ? t : ctx.brewerTypeDefault; } },

  // ---- 3 Brewery: the Brewery Equipment Interview (Panel Update 17, items 5, 8, 9: "Equipment in the Brewery you have or Building
  // and we will expand this to several questions"; "Can skip"; Pipe size and Hose size "Under the Equipment Branch")
  { id: '_brewery', step: 'Brewery', kind: 'branch', save: 'none',
    ask: 'The Brewery Equipment Interview',
    why: 'A few questions about the equipment in the brewery you have, or the one you are building. Next ▶ starts it. Skip keeps Skynet\'s own answers for all of them; you can change each one any time on ☰ Menu > Default settings.' },
  // Brewery Vessels: the questions that work out the Brewer Level (from one pot on the stove, 1, to All Grain Plus, 9). Skynet uses the
  // Level to pick the Schema Template, the Level of a new Brewing Tab and the Brew Day steps that fit
  // the first Brewery question, for every Brewer Type (OakBarn Brewery, 2026-11-27: "Create the first brewery question which will be
  // for all brewers regardless of type. Number of Vessels"): Tick Boxes, like questions 1 and 2
  // (2026-11-27 later: a box to type a number in, 1 to 10, and the interview branches on it)
  { id: 'vesselCount', step: 'Brewery', kind: 'num', save: 'defaults', min: VESSELS_MIN, max: VESSELS_MAX,
    head: 'Number of Hot Side Vessels',
    ask: 'How many Hot Side vessels do you have (or are you building)? Type a number from 1 to 6.',
    why: 'For every Brewer Type. Count the Kettles, Mash Tuns and Hot Liquor Tanks (HLT), not the fermentors. The next questions depend on the number.',
    start: ctx => String(vesselStart(ctx.defaults, 'vesselCount')) },
  // one vessel: how is it heated? (OakBarn Brewery, 2026-11-27, his "1 vessel" page: "If one Vessel. Next question: How is the vessel
  // heated? 7 Tick Boxes"), his seven in his order
  { id: 'vesselHeat', step: 'Brewery', kind: 'pick', tick: true, save: 'defaults', ifSet: true, when: { vesselCount: '1' },
    ask: 'How is the vessel heated?', why: 'Tick the one that heats your vessel.',
    choices: VESSEL_HEATS, start: ctx => VESSEL_HEATS.some(([k]) => k === ctx.defaults?.vesselHeat) ? ctx.defaults.vesselHeat : '' },
  // No Boil Brewer (OakBarn Brewery, 2026-11-27: "no Boil Brewer next", his picture): pick the vessel (a Skynet Vessel Template)
  { id: 'vesselTemplate', step: 'Brewery', kind: 'vessel', save: 'defaults', ifSet: true, heat: 'vesselHeat', when: { vesselCount: '1', vesselHeat: Object.keys(ONE_VESSEL_PICKS) },
    head: a => onePick(a).head, ask: 'Choose the Vessel that matches yours:', why: 'Click the picture of your vessel, then Next ▶.',
    group: 'Vessel Widget', groupNote: 'One Skynet Template with every IP, a Temperature Probe (Front or Thermowell) and an Element Port, each with a Place slider. Slide off what your vessel does not have.',
    other: 'Skynet Vessel Templates', otherBtn: 'Other Skynet Template',
    choices: (ctx, a) => onePick(a ?? ctx?.answers).choices, start: ctx => ctx.defaults?.vesselTemplate || '' },
  { id: 'vesselSize', step: 'Brewery', kind: 'size', save: 'defaults', heat: 'vesselHeat', when: { vesselCount: '1', vesselHeat: Object.keys(ONE_VESSEL_PICKS) },
    head: 'Size of your Vessel', ask: 'Measure the inside of your vessel:',
    why: 'Type the inside Diameter and Height: Skynet works out the Volume and draws your vessel to size. The rest only if you know them. Skip keeps the Template\'s own size.',
    start: (ctx, a) => sizeIn(ctx.defaults?.vesselSize, a?.units === 'Metric' ? 'Metric' : 'US') },
  // two vessels: the same questions for Vessel 1, then Vessel 2
  ...TWO_VESSEL_ROWS,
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

  // ---- 4 Interface: right after the Brewery (some Brewery parts need an Interface and a Port first; a user can add most of the
  // information now and change it after the Interface is set). First question: Fritz's four Tick Boxes; each answer branches
  { id: 'automation', step: 'Interface', kind: 'pick', tick: true, save: 'defaults', ifSet: true,
    head: 'Interface', ask: 'How automated is your brewery?',
    why: 'Tick the one that fits you. No Automation skips the rest of the Interface questions. Each of the others goes on to its own questions.',
    choices: AUTOMATION_KINDS, start: ctx => AUTOMATION_KINDS.some(([k]) => k === ctx.defaults?.automation) ? ctx.defaults.automation : '' },
  // New to IoT Arduino: the Read Me, then the Plan (pages to read: Next ▶ goes on)
  { id: 'ifaceReadMe', step: 'Interface', kind: 'info', save: 'none', when: { automation: 'newiot' },
    head: 'Read Me', ask: 'New to IoT and Arduino? Read this first.',
    why: 'What an Interface (a board such as an Arduino) is, and what it does in your brewery. Next ▶ goes on to the Plan.' },
  // New to IoT Arduino and Know IoT Brewery not Wired: the Plan
  { id: 'ifacePlan', step: 'Interface', kind: 'info', save: 'none', when: { automation: ['newiot', 'knowiot'] },
    head: 'Plan', ask: 'Plan the Interfaces of your brewery.',
    why: 'Which boards you need, and which parts of your brewery each one runs. Next ▶ goes on to How many Interfaces.' },
  // every IoT answer gets here; Brewery Wired comes straight here
  { id: 'interfaceCount', step: 'Interface', kind: 'num', save: 'defaults', min: INTERFACES_MIN, max: INTERFACES_MAX, when: { automation: AUTOMATION_BRANCHES },
    head: 'How many Interfaces', ask: `How many Interfaces (boards) do you have, or plan to have? Type a number from ${INTERFACES_MIN} to ${INTERFACES_MAX}.`,
    why: 'An Interface is a board, such as an Arduino Mega, an ESP32 or a Raspberry Pi, that runs the Devices of your brewery.',
    start: ctx => interfaceCountOf(ctx.defaults?.interfaceCount) ? String(ctx.defaults.interfaceCount) : '' },

  // ---- 5 Other Defaults: the catch all (Panel Update 17: "Opens a catch all"; items 3 and 4, Airport and Elevation: "Needs to be later
  // as you can Skip")
  { id: '_other', step: 'Other Defaults', kind: 'branch', save: 'none',
    ask: 'Other Defaults',
    why: 'The rest of the Skynet settings this interview asks about. Next ▶ starts them. Skip keeps Skynet\'s own answers for all of them; every one is on ☰ Menu > Default settings.' },
  { id: 'breweryName', step: 'Other Defaults', kind: 'text', save: 'defaults',
    ask: 'What is your brewery called?',
    why: 'It shows at the top of every Tab. A Patron perk (Rule 12.4).',
    show: (a, ctx) => !!ctx.patron,
    start: ctx => ctx.defaults?.breweryName || '' },
  { id: 'airport', step: 'Other Defaults', kind: 'text', save: 'boil',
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
    why: 'What a new Recipe starts with. You can change each one in the Recipe. Next ▶ starts it. Skip keeps Skynet\'s own answers for all of them. (A Brew Day asks about its own Recipe in the Recipe Interview.)' },
  { id: 'yeastStarter', step: 'Recipe Defaults', kind: 'yesno', tick: true, save: 'defaults',
    ask: 'Do you usually make a Yeast Starter?',
    why: 'Information only: PreBrew reminds you a day or two ahead when it is Yes. It changes nothing else.',
    start: ctx => ctx.defaults?.yeastStarter === true },
  { id: 'batch', step: 'Recipe Defaults', kind: 'num', save: 'defaults', byUnits: true,
    ask: a => `How much beer do you usually make, into the fermenter (${a.units === 'Metric' ? 'liters' : 'gallons'})?`,
    why: 'The Batch Size a new Recipe starts with. Skynet keeps it in liters inside and shows it in your Units.',
    start: (ctx, a) => { const l = ctx.defaults?.batchL ?? ctx.batchLDefault; return l == null ? '' : round2(a?.units === 'Metric' ? l : l / L_PER_GAL); } },
  { id: 'mashProfile', step: 'Recipe Defaults', kind: 'pick', tick: true, save: 'defaults',
    ask: 'Which Mash Profile does a new Recipe start with?',
    why: 'The mash steps (temperatures and times) of a new All Grain Recipe. ☰ Menu > Mash Profile adds and changes them.',
    show: a => GRAIN_TYPES.includes(a.brewerType),
    choices: ctx => ctx.mashProfiles || [],
    start: ctx => (ctx.mashProfiles || []).some(([k]) => k === (ctx.defaults?.mashProfile ?? ctx.mashDefault)) ? (ctx.defaults?.mashProfile ?? ctx.mashDefault) : '' },
  { id: 'boilProfile', step: 'Recipe Defaults', kind: 'pick', tick: true, save: 'defaults',
    ask: 'Which Boil Profile does a new Recipe start with?',
    why: 'How long the boil is, and its boil off. ☰ Menu > Boil Profile adds and changes them.',
    choices: ctx => ctx.boilProfiles || [],
    start: ctx => (ctx.boilProfiles || []).some(([k]) => k === (ctx.defaults?.boilProfile ?? ctx.boilDefault)) ? (ctx.defaults?.boilProfile ?? ctx.boilDefault) : '' },

  // ---- 7 Help Language (OakBarn Brewery, 2026-11-27: his picture of the first screen moves it to the last step; not mandatory, it has
  // a Skip that keeps English)
  // the additional language (Panel Update 17, item 2: "But additional Language?"): the User Language too, once it is on this Brain (Rule 11.16)
  { id: 'helpLang', step: 'Help Language', kind: 'pick', tick: true, save: 'browser',
    ask: 'Which language for the Help?',
    why: 'The Help pages and the balloons can be English or French, or the User Language once one is on this Brain. The screens, buttons and labels stay English. It is kept in this browser; the ? Help window can change it any time.',
    more: ctx => ctx.helpLangs?.some(([k]) => k === 'user') ? '' : 'Another language: after the interview, an Admin adds one on the ? Help window > 🌐 Languages (Help by AI translation). It then shows here and on ☰ Menu.',
    choices: ctx => ctx.helpLangs?.length ? ctx.helpLangs : [['en', 'English'], ['fr', 'Français']],
    start: ctx => (ctx.helpLangs?.length ? ctx.helpLangs : [['en'], ['fr']]).some(([k]) => k === ctx.helpLang) ? ctx.helpLang : 'en' },
];

// Rule 2.6: more than 6 choices MUST be a dropdown; 6 or fewer are one-click boxes
export const asDropdown = choices => (choices?.length || 0) > 6;
// a Tick Box question (OakBarn Brewery, 2026-11-27: "Rebuild all the Interview Dialogs in Order After the Brewery interview using check
// boxes if the choice is less than six instead of a DDLB if they can fit on a line. You can expand the label to up to 4 Lines for a check
// Box if needed"): a row with tick, Yes/No or up to TICK_MAX (8) choices, is Tick Boxes; more is a Drop Down list
export const TICK_MAX = 8;
export const tickChoices = (q, ctx, a) => q.kind === 'yesno' ? [[true, 'Yes'], [false, 'No']] : choicesOf(q, ctx, a);
// (up to 8 Tick Boxes, OakBarn Brewery, 2026-11-27: "That will be a change that you can have up to 8 Tick Boxes"; Rule 2.6; a row
// may set its own tickMax)
export const asTicks = (q, ctx, a) => !!q.tick && tickChoices(q, ctx, a).length <= (q.tickMax ?? TICK_MAX);
// a new installation: no Skynet settings saved yet (and the Setup Interview not finished before)
// (2026-11-27: every answer is saved as soon as it is given, so a first run left before steps 1 and 2 were answered has a green list
// but no setupDone: the interview opens again)
export const setupNeeded = config => !config?.brewDefaults?.setupDone && (!Object.keys(config?.brewDefaults ?? {}).length || Array.isArray(config?.brewDefaults?.setupAnswered));
export const choicesOf = (q, ctx, a) => typeof q.choices === 'function' ? q.choices(ctx, a) : (q.choices || []);
export const headOf = (q, a) => typeof q.head === 'function' ? q.head(a) : q.head;
export const askOf = (q, a) => typeof q.ask === 'function' ? q.ask(a) : q.ask;
// the questions shown, in order, for the answers so far
// (a number answer, such as Number of Hot Side Vessels, matches its words: 3 is '3')
const sameAns = (x, y) => typeof y === 'boolean' ? x === y : x != null && String(x).trim() === String(y);
export const whenOk = (q, a) => !q.when || Object.entries(q.when).every(([k, v]) => Array.isArray(v) ? v.some(y => sameAns(a?.[k], y)) : sameAns(a?.[k], v));
// held: a question kept out of the interview for now (OakBarn Brewery, 2026-11-27: "Leave the brewery interview to the one question for
// now"); it stays on Default settings, and comes back when its held is taken off
export const shownQuestions = (a, ctx, list = SETUP_QUESTIONS) => list.filter(q => !q.held && whenOk(q, a) && (!q.show || q.show(a, ctx)));
// Skynet's own answers to start (what Next, Next, Next, or Skip, keeps)
export function startAnswers(ctx, list = SETUP_QUESTIONS) {
  const a = {};
  for (const q of list) if (q.start) a[q.id] = q.start(ctx, a);
  return a;
}
// the words of an answer, for the summary page
export function answerWords(q, v, ctx) {
  if (q.kind === 'branch') return '';
  if (q.kind === 'info') return 'Read';
  if (q.kind === 'iplayout') return 'Checked';
  if (q.kind === 'yesno') return v ? 'Yes' : 'No';
  if (q.kind === 'size') {
    const u = v?.units === 'Metric' ? 'Metric' : 'US', L = sizeUnit('len', u), V = sizeUnit('vol', u), calc = sizeVolume(v, u), w = [];
    if (+v?.diameter > 0 && +v?.vheight > 0) w.push(`${v.diameter} ${L} across, ${v.vheight} ${L} high, ≈ ${calc} ${V}`);
    if (+v?.volume > 0) w.push(`sold as ${v.volume} ${V}`);
    if (v?.deadspace !== undefined && v.deadspace !== '' && v.deadspace !== null) w.push(`Dead Space ${v.deadspace} ${V}`);
    { const sf = sizeSafe(v, u); if (sf) w.push(`element covered (plus 1 in) at ${sf} ${V}`); }
    return w.join(', ');
  }
  if (q.kind === 'multi') return partsWords(v);
  if (q.kind === 'vessel') return (choicesOf(q, ctx, ctx?.answers).find(([k]) => k === v) || Object.values(ONE_VESSEL_PICKS).flatMap(p => p.choices).find(([k]) => k === v) || VESSEL_POOL.find(([k]) => k === v))?.[1] ?? String(v ?? '');
  if (q.kind === 'pick') return choicesOf(q, ctx).find(([k]) => String(k) === String(v))?.[1] ?? String(v ?? '');
  return v === '' || v == null ? '(empty)' : String(v);
}
// a typed answer that is no good (null: fine)
export function answerError(q, v) {
  if (q.id === 'elevation' && v !== '' && v != null && !(Number.isFinite(+v) && +v >= -500 && +v <= 30000)) return 'Elevation must be a number (or empty).';
  if (q.kind === 'size' && v && typeof v === 'object') {
    const has = k => v[k] !== undefined && v[k] !== null && String(v[k]).trim() !== '';
    for (const [k, w] of VESSEL_SIZE_FIELDS) if (has(k) && !(Number.isFinite(+v[k]) && +v[k] >= (k === 'deadspace' ? 0 : 0.01))) return `${w}: type a number${k === 'deadspace' ? ' (0 or more)' : ' more than 0'}, or leave it empty.`;
    if (has('diameter') !== has('vheight')) return 'Type both the Inside Diameter and the Inside Height, or leave both empty.';
    if (has('elementDepth') && !has('vheight')) return 'Type the Inside Diameter and Inside Height too: Skynet needs them to work out the Safe Element Volume.';
    if (has('elementDepth') && +v.elementDepth >= +v.vheight) return 'The top of the element must be lower than the Inside Height.';
  }
  if (q.id === 'vesselCount' && vesselCountOf(v) == null) return `Type a whole number from ${VESSELS_MIN} to ${VESSELS_MAX}.`;
  if (q.id === 'interfaceCount' && interfaceCountOf(v) == null) return `Type a whole number from ${INTERFACES_MIN} to ${INTERFACES_MAX}.`;
  if (q.id === 'fermentorCount' && fermentorCountOf(v) == null) return `Type a whole number from ${FERMENTORS_MIN} to ${FERMENTORS_MAX}.`;
  if (q.id === 'batch' && v !== '' && v != null && !(Number.isFinite(+v) && +v > 0)) return 'The Batch Size must be more than 0 (or empty).';
  if (q.id === 'airport' && v && !/^[A-Za-z0-9]{3,4}$/.test(String(v).trim())) return 'An airport code is 4 letters, for example KDFW (or leave it empty).';
  if (q.kind === 'pick' && q.must && (v === '' || v == null)) return 'This one must be answered.';
  return null;
}
// what Finish saves: the Default settings (merged into the ones there), the boil temperature place (in meters), and this browser's
// Help language. A question left out (show false) saves nothing.
// onlyAnswered (OakBarn Brewery, 2026-11-27: "We have to save these like a gGlobal as they need to be persistent. No implicit save. Even
// if a computer is shut, these stay."): each answer is saved the moment it is given; only the answered (green) questions are written,
// the others keep what was saved before. setupDone is set only once the must questions (steps 1 and 2) are answered.
// a typed vessel size kept: numbers only, in the Units picked, with the Volume Skynet works out (null when nothing was typed)
export function sizeClean(v, unitsAns) {
  const units = unitsAns === 'Metric' ? 'Metric' : 'US', out = { units };
  for (const [k] of VESSEL_SIZE_FIELDS) { const x = v?.[k]; if (x !== undefined && x !== null && String(x).trim() !== '' && Number.isFinite(+x)) out[k] = +x; }
  if (Object.keys(out).length === 1) return null;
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
    if (q.step !== 'Brewery' || q.kind === 'branch' || !whenOk(q, d)) continue;
    const v = d[q.id];
    if (v === undefined || v === null || v === '') continue;
    b[q.id] = q.id === 'vesselCount' ? vesselCountOf(v) : q.id === 'fermentorCount' ? fermentorCountOf(v) : q.kind === 'yesno' ? !!v : v;
  }
  const ad = String(vesselCountOf(d.vesselCount)) === '1' && ONE_VESSEL_PICKS[d.vesselHeat]?.adds;
  if (ad) b.adds = [...ad];      // the burner and igniter, or the element and probe, for the end build
  // two vessels: each one together (how heated, used for, parts, the vessel, its size, and what its heat adds), for the end build
  const n = vesselCountOf(d.vesselCount);
  if (n === 2) b.vessels = [1, 2].map(i => { const v = `v${i}`, o = { n: i };
    for (const [k, w] of [['Heat', 'heat'], ['Use', 'use'], ['Parts', 'parts'], ['Template', 'template'], ['Size', 'size']]) if (d[v + k] !== undefined && d[v + k] !== '' && d[v + k] !== null) o[w] = d[v + k];
    const add = ONE_VESSEL_PICKS[o.heat]?.adds; if (add) o.adds = [...add];
    return o; });
  // the Cold Side: each fermentor and how it is cooled
  const fc = fermentorCountOf(d.fermentorCount);
  if (fc) b.fermentors = Array.from({ length: fc }, (_, i) => { const o = { n: i + 1 }, c = d[`f${i + 1}Cool`], t = d[`f${i + 1}Type`]; if (t) o.type = t; if (c && coolsFor(t).some(([k]) => k === c)) o.cool = c; return o; });
  const lv = brewerLevelOf(d); if (lv) b.brewerLevel = lv;
  return b;
}
export function setupSave(a, ctx, list = SETUP_QUESTIONS, answered = null, onlyAnswered = false) {
  const brewDefaults = { ...(ctx.defaults || {}) }, out = { brewDefaults, boil: null, helpLang: null };
  const did = id => !onlyAnswered || !!answered?.has(id);
  for (const q of shownQuestions(a, ctx, list)) {
    const v = a[q.id];
    if (!did(q.id)) continue;
    if (q.save === 'defaults') {
      if (q.id === 'breweryName') { const t = String(v ?? '').trim(); if (t) brewDefaults.breweryName = t; else delete brewDefaults.breweryName; }
      else if (q.id === 'brewerType') brewDefaults.brewerType = v;
      else if (q.id === 'vesselCount') brewDefaults.vesselCount = String(vesselCountOf(v));
      else if (q.id === 'interfaceCount') { if (interfaceCountOf(v)) brewDefaults.interfaceCount = String(interfaceCountOf(v)); }      // not typed: not set
      else if (q.id === 'fermentorCount') { if (fermentorCountOf(v)) brewDefaults.fermentorCount = String(fermentorCountOf(v)); }      // not typed: not set
      else if (q.ifSet) { if (v && (typeof q.choices !== 'function' || q.kind !== 'pick' || choicesOf(q, ctx, a).some(([k]) => k === v))) brewDefaults[q.id] = v; }      // not picked (or no longer one of its choices): not set
      else if (q.kind === 'size') { const z = sizeClean(v, a.units); if (z) brewDefaults[q.id] = z; else delete brewDefaults[q.id]; }
      else if (q.kind === 'multi') { const o = partsClean(v); if (a[q.id.replace(/Parts$/, 'Heat')] !== 'element') delete o.element; brewDefaults[q.id] = o; }      // the element's place only with an Internal Electric Element      // the parts ticked, each with where it is
      // kept in liters (Rule 2.59), typed in gallons or liters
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
  if (SETUP_QUESTIONS.some(q => q.step === 'Brewery' && brewDefaults[q.id] !== undefined)) brewDefaults.breweryBuild = breweryBuildOf(brewDefaults);
  if (!onlyAnswered || !mustMissing(shownQuestions(a, ctx, list), answered || new Set()).length) brewDefaults.setupDone = true;
  if (answered) brewDefaults.setupAnswered = list.filter(q => q.kind !== 'branch' && answered.has(q.id)).map(q => q.id);
  return out;
}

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
// Close (OakBarn Brewery, 2026-11-26, typos fixed): "Close Button 1 - 3: Red Popup that 1 - 3 must be completed first. After that if all
// not green, Blue Pop up advising they do need completing and setting up Skynet depends on the answers to many of these questions to
// make it their own but it will work with just the first 3 questions."
export function setupMustMsg(qs) {
  const g = SETUP_STEPS.filter(x => qs.some(q => q.must && q.step === x)), n = g.map(x => SETUP_STEPS.indexOf(x) + 1);
  return `${n.length > 2 ? `Steps ${n[0]} to ${n[n.length - 1]}` : n.length === 2 ? `Steps ${n[0]} and ${n[1]}` : `Step ${n[0]}`} (${g.join(', ')}) must be completed first.`;
}
// (2026-11-27: "the first 2" now, since only steps 1 and 2 are mandatory)
export const SETUP_OPEN_MSG = 'The questions that are not green do need completing. Setting up Skynet depends on the answers to many of these questions to make it your own, but it will work with just the first 2 questions.';
