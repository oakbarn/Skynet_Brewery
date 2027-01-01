// Recipe sums shared by the browser and the Brain (lib/recipe.js imports this file too).
// A Recipe is always kept in kilograms, liters and °C (as BeerXML does). The Default tab says how each amount is shown
// (Fritz, 2026-10-30): the user only sees the results in their own units.

import { SALT_FIELDS } from './waterbuild.js';
import { hopStands, standOf, standReady, HOP_STANDS } from './brewcalc.js';
export const KG_LB = 2.20462262, KG_OZ = 35.27396195, L_GAL = 0.264172052, L_QT = 1.05668821, L_FLOZ = 33.8140227;
export const cToF = c => c * 9 / 5 + 32, fToC = f => (f - 32) * 5 / 9;
const n = v => Number.isFinite(+v) ? +v : 0;
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

// how each amount shows: [key, label, choices]. The first choice of each is the US one, the second the Metric one (no longer picked:
// Units decides).
export const DISPLAY_UNITS = [
  ['grainUnit', 'Grains and other fermentables', { lb: 'pounds (lb)', kg: 'kilograms (kg)', oz: 'ounces (oz)', g: 'grams (g)' }],
  ['hopUnit', 'Hops', { oz: 'ounces (oz)', g: 'grams (g)' }],
  ['volumeUnit', 'Volumes (batch, boil, strike and sparge water)', { gal: 'gallons (gal)', L: 'liters (L)', qt: 'quarts (qt)' }],
  ['tempUnit', 'Temperatures', { F: '°F', C: '°C' }],
  ['ratioUnit', 'Water to grain ratio', { 'qt/lb': 'quarts per pound (qt/lb)', 'L/kg': 'liters per kilogram (L/kg)' }],
  ['miscUnit', 'Misc ingredients', { recipe: 'as the recipe gives them (tsp, g, oz ...)', metric: 'grams and milliliters', us: 'ounces and fluid ounces' }],
];
export function displayUnits(d = {}) {
  const metric = d.units === 'Metric', out = {};
  // every amount follows Units, US or Metric (OakBarn Brewery, 2026-11-13: "Come From US or Metric so not needed"); a Misc
  // ingredient shows in its own unit, picked on its line
  for (const [k, , ch] of DISPLAY_UNITS) { const keys = Object.keys(ch); out[k] = k === 'miscUnit' ? 'recipe' : keys[metric ? 1 : 0]; }
  return out;
}
// recipe defaults a new Recipe starts with (Fritz: "We will provide the first defaults but can be edited by a User on the Default tab")
export const RECIPE_DEFAULTS = { boilTime: 60, waterToGrain: 2.6, grainTempC: 22.222, hopWarnMinutes: 10, alertMergeMinutes: 1, strikeOffsetC: 0 };

const W = { kg: 1, lb: 1 / KG_LB, oz: 1 / KG_OZ, g: 0.001 }, V = { L: 1, gal: 1 / L_GAL, qt: 1 / L_QT };
export const kgTo = (kg, u) => kg === null || kg === undefined || kg === '' ? null : n(kg) / W[u];
export const toKg = (v, u) => v === null || v === undefined || v === '' ? null : n(v) * W[u];
export const lTo = (l, u) => l === null || l === undefined || l === '' ? null : n(l) / V[u];
export const toL = (v, u) => v === null || v === undefined || v === '' ? null : n(v) * V[u];
export const cTo = (c, u) => c === null || c === undefined || c === '' ? null : u === 'F' ? cToF(n(c)) : n(c);
export const toC = (v, u) => v === null || v === undefined || v === '' ? null : u === 'F' ? fToC(n(v)) : n(v);
// water to grain: kept as L/kg; 1 qt/lb = 2.0864 L/kg
export const QTLB_LKG = L_QT === 0 ? 0 : (1 / L_QT) * KG_LB;
export const ratioTo = (r, u) => r === null || r === undefined || r === '' ? null : u === 'qt/lb' ? n(r) / QTLB_LKG : n(r);
export const toRatio = (v, u) => v === null || v === undefined || v === '' ? null : u === 'qt/lb' ? n(v) * QTLB_LKG : n(v);

// Misc ingredient units, as BeerSmith numbers them (F_M_UNITS) and how they turn into grams / milliliters
export const MISC_UNITS = ['mg', 'g', 'oz', 'lb', 'kg', 'ml', 'tsp', 'tbsp', 'cup', 'pt', 'qt', 'l', 'gal', 'items'];
// the units a Misc line can pick (OakBarn Brewery, 2026-11-13: "Each its own DDLB Include Tablet, Pack"); MISC_UNITS keeps BeerSmith's order
export const MISC_LINE_UNITS = [...MISC_UNITS, 'tablet', 'pack'];
const MISC_G = { mg: 0.001, g: 1, oz: 28.3495, lb: 453.592, kg: 1000 }, MISC_ML = { ml: 1, tsp: 4.92892, tbsp: 14.7868, cup: 236.588, pt: 473.176, qt: 946.353, l: 1000, gal: 3785.41 };
const COUNT_SHOWN = ['items', 'item', 'tablet', 'tablets', 'pack', 'packs'];
export function miscShow(amount, unit, how = 'recipe') {
  const u = String(unit || '').toLowerCase();
  // tablets, packs and items show to the nearest half, never below one half (Rule 17.26; OakBarn Brewery, 2026-12-17: "1.364 Items
  // Whirlfloc Tablet" on the Drops tab)
  if (COUNT_SHOWN.includes(u)) return [n(amount) > 0 ? Math.max(0.5, Math.round(n(amount) * 2) / 2) : round(n(amount), 3), unit || ''];
  if (how === 'recipe' || (!MISC_G[u] && !MISC_ML[u])) return [round(n(amount), 3), unit || ''];
  if (MISC_G[u]) return how === 'metric' ? [round(n(amount) * MISC_G[u], 2), 'g'] : [round(n(amount) * MISC_G[u] / 28.3495, 3), 'oz'];
  return how === 'metric' ? [round(n(amount) * MISC_ML[u], 1), 'ml'] : [round(n(amount) * MISC_ML[u] / 29.5735, 2), 'fl oz'];
}

// What a hop is for, in the order the hops go in on brew day (Fritz's OakBarn Hop Grouping order):
// Top of Mash, 1st Wort, Start of Boil, Bitter, Flavor, Aroma (during the boil), Whirlpool, Dry Hop
export const HOP_USES = { mash: 'Top of Mash', 'first wort': '1st Wort', boil: 'Boil', whirlpool: 'Whirlpool / Aroma', secondary: 'Secondary', 'dry hop': 'Dry Hop' };
// The order of the hop lines on the Hops tab (Fritz's Hops tab, 2026-10-31): Boil hops grouped by drop time, a Start of Boil
// hop (Min = Boil Time) first, then by Minutes; then the hops that are not Boil Hops: Mash, 1st Wort, Secondary, Dry, Whirlpool.
const HOP_LINE_ORDER = { boil: 0, mash: 1, 'first wort': 2, secondary: 3, 'dry hop': 4, whirlpool: 5 };
export function sortHops(r) {
  const hops = r?.ingredients?.hops; if (!Array.isArray(hops)) return r;
  const boil = n(r.boilTime) || RECIPE_DEFAULTS.boilTime, use = h => HOP_LINE_ORDER[h.use] ?? 0;
  hops.sort((a, b) => use(a) - use(b) || (use(a) ? 0 : Math.min(n(b.time), boil) - Math.min(n(a.time), boil)));     // sort is stable: same time keeps its order
  return r;
}
// the hops whose Actual AAU is not above zero (Hop lines numbered from 1). Calculate stops and warns while there are any.
// A line with a Recipe AAU of 0 is not a real hop (a Naga Pepper put in as a hop, Panel Update 9, item 26): it is never asked about, and
// the import gives it an Actual AAU of 0.01, which adds no IBU
const zeroRecipe = h => h.alpha !== null && h.alpha !== undefined && h.alpha !== '' && n(h.alpha) === 0;
export const hopActualProblems = r => (r?.ingredients?.hops || []).map((h, i) => [h, { line: i + 1, name: h.name || '(no name)', aa: h.alphaActual }]).filter(([h, x]) => !(n(x.aa) > 0) && !zeroRecipe(h)).map(([, x]) => x);
// the Actual AAU an imported hop starts with: 0 (to be typed from the package), or 0.01 when its Recipe AAU is 0 (Panel Update 9, item 26)
export const importedActual = alpha => alpha !== null && alpha !== undefined && n(alpha) === 0 ? 0.01 : 0;
// Hop Groups by boil minutes (OakBarn Brewery, 2026-11-21, Panel Update 9, item 24a): Bitter above 20, Flavor above 5 up to 20, Aroma 5 or less
export const hopGroupOf = min => { const m = n(min); return m > 20 ? 'bitter' : m > 5 ? 'flavor' : 'aroma'; };
export const HOP_GROUPS = { bitter: { title: 'Bitter Hops', color: '#f28c28' }, flavor: { title: 'Flavor Hops', color: '#f2d22e' }, aroma: { title: 'Aroma Hops', color: '#3cb043' } };
// 75 -> "01:15:00" (Panel Update 9, item 24d)
export const minutesHms = m => { if (m === null || m === undefined || m === '' || !Number.isFinite(+m)) return ''; const t = Math.round(+m * 60), p = x => String(x).padStart(2, '0'); return `${p(Math.floor(t / 3600))}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`; };
// a Dry Hop (or Secondary) Pull Date: its date plus its Days, "YYYY-MM-DD" (Panel Update 9, item 25d); '' when either is missing
export const pullDate = (date, days) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date ?? '')) || !(n(days) >= 0) || days === null || days === '') return ''; const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.round(n(days))); return d.toISOString().slice(0, 10); };
export const FERMENTABLE_TYPES = { grain: 'Grain', adjunct: 'Adjunct', extract: 'Extract', 'dry extract': 'Dry Extract', sugar: 'Sugar', fruit: 'Fruit', juice: 'Juice', other: 'Other' };
// The Grain tab holds the fermentables of Type Grain; the Fermentable tab holds every other Type (Fritz, 2026-10-31).
// After Boil is shown only for the Types a brewer adds during or after the boil.
export const isGrain = f => !f.type || f.type === 'grain';
export const AFTER_BOIL_TYPES = ['extract', 'dry extract', 'sugar', 'fruit', 'juice'];
// Recipe Steps (Rule 17.24; OakBarn Brewery, 2026-11-29: "it can only add to the standard process and we need a way to add any extra
// steps that are not in there on a case by case basis from the Recipe or Recipe Interview on Pre Brew"). A Recipe's own extra steps,
// each { what, step, when, min }: what = the words shown; step = one of Rule 16.1's major steps; when = 'start' or 'end' of that step
// (the Process line recipe_steps "Boil", "start" shows them, each an ask with Done), or 'left' = minutes left in the Boil (a boil alert,
// like a hop). The standard steps never change.
export const RECIPE_STEP_MAJORS = [['PreBrew', 'PreBrew'], ['Heat Strike', 'Heat Strike'], ['Strike', 'Strike'], ['Mash', 'Mash'], ['Boil', 'Boil'],
  ['Whirlpool and Chill', 'Whirlpool and Chill'], ['Chill', 'Chill'], ['Transfer to Fermentor', 'Transfer to Fermentor'], ['Ferment', 'Ferment'], ['Clean', 'Clean']];
export const RECIPE_STEP_WHEN = [['start', 'At the start'], ['end', 'At the end'], ['left', 'Minutes left in the boil']];
const majorKey = v => { const k = String(v ?? '').replace(/_/g, ' ').trim().toLowerCase(); return RECIPE_STEP_MAJORS.find(([m]) => m.toLowerCase() === k)?.[0] ?? null; };
export const recipeStepMajor = majorKey;
// the Recipe Steps a Process line shows: recipe_steps "Boil", "start" (a 'left' step with no minutes is shown at the start of the Boil)
export function recipeStepsDue(r, step, when, d = {}) {
  const m = majorKey(step), w = String(when ?? '').trim().toLowerCase();
  if (!m || !['start', 'end'].includes(w)) return [];
  // the Brew Day Reminders (Rule 17.30) come first: the PreBrew one at the start of PreBrew (a No Boil Recipe has no boil: its Sanitize
  // is the No Boil sanitize check before the brew starts, noBoilSanitize below)
  const rmd = w !== 'start' || m !== 'PreBrew' ? [] : brewReminders(r, d).filter(x => x.when === 'prebrew').map(x => `${x.label}: ${x.text}`);
  return [...rmd, ...(r?.recipeSteps || []).filter(x => String(x?.what ?? '').trim() && majorKey(x.step) === m &&
    (x.when === w || (w === 'start' && m === 'Boil' && x.when === 'left' && !(Number.isFinite(+x.min) && x.min !== null && x.min !== '')))).map(x => String(x.what).trim())];
}
const leftMinOf = x => majorKey(x?.step) === 'Boil' && x.when === 'left' && x.min !== null && x.min !== '' && Number.isFinite(+x.min) && +x.min >= 0 ? +x.min : null;

// Brew Day Reminders (Rule 17.30; OakBarn Brewery, 2026-12-23, typos fixed: "Like the Hop Alarms, Sanitize Alarm (45 Min remaining in the
// Boil), and Other Alarms make Skynet useful to all brewers even if they are beginners"): Skynet's own reminders that every Recipe gets,
// on by default. A boil one ('left') comes on the boil timer with the hop alerts, as a warning (green, it never holds the Process); the
// PreBrew one comes through recipe_steps "PreBrew", "start". `only` = shown only when the Recipe calls for it: the yeast's Form (Dry, or
// Liquid / Slurry / Culture) or an Extract Recipe (Levels 1 and 2). Default settings (brewDefaults) can switch each one off, change its
// minutes and its words: rmd_<key> (false = off), rmd_<key>_min, rmd_<key>_text.
export const BREW_REMINDERS = [
  { key: 'sanitize', label: 'Sanitize', when: 'left', min: 45, text: 'Mix the sanitizer. Sanitize the fermentor, its lid, the airlock, the hoses and everything that touches the wort after the boil.' },
  { key: 'yeastOut', label: 'Liquid yeast out of the fridge', when: 'prebrew', min: null, only: 'liquid', text: 'Take the liquid yeast out of the fridge so it warms up before you pitch it.' },
  { key: 'yeastDry', label: 'Rehydrate the dry yeast', when: 'left', min: 30, only: 'dry', text: 'If you rehydrate your dry yeast, start it now in warm water.' },
  { key: 'iceBath', label: 'Ice bath ready', when: 'left', min: 15, only: 'extract', text: 'Get the ice bath ready: a sink or tub with ice and cold water for the kettle.' },
];
const yeastForms = r => (r?.ingredients?.yeasts || []).map(y => String(y?.form ?? '').toLowerCase());
const reminderWanted = (x, r) => x.only === 'dry' ? yeastForms(r).some(f => f.includes('dry'))
  : x.only === 'liquid' ? yeastForms(r).some(f => /liquid|slurry|culture/.test(f))
  : x.only === 'extract' ? recipeLevel(r) <= 2 : true;
// No Boil (OakBarn Brewery, 2026-12-23: "The No Boil needs to either have everything Sanitized before you start"): no boil sanitizes
// anything, so at the start of PreBrew one check that holds the Brew Day; null = not a No Boil Recipe, or Sanitize switched off
export function noBoilSanitize(r, d = {}) {
  if (!r || !isNoBoil(r) || d?.[`rmd_sanitize`] === false) return null;
  return 'No Boil: nothing is boiled, so sanitize everything before you start. The fermentor (clean it first if it is Dirty), the mixing pot, the spoon, the lid, the airlock and the hoses: everything that touches the wort. '
    + 'Also the siphon or the fermentor\'s tap and hose, anything the water is kept in, the scissors, the thermometer, the yeast pack, and a small bottle of water if you rehydrate the yeast. '
    + 'Wash your hands, and keep them clean all through. '
    + `${noBoilSanitizerText(r)} Press Done when it is all sanitized.`;
}
// No Boil picks made at Pre Brew (OakBarn Brewery, 2026-12-30, typos fixed: "It would be Branches in the Sanitize step. It could be boil the
// water and cool it, use RO Water. Use hot water to sanitize the Pot, other methods of sanitation ... we will tell the user to choose a
// method in the Pre Brew or make his own. And what kind of water also in the PreBrew. The steps would be in the sanitize regardless").
// Each pick: [key, label, the words the Sanitize step says]. 'own' = the brewer's own words (noBoilWaterText / noBoilSanitizerText)
export const NO_BOIL_WATER = [
  ['now', 'Boil and cool it now', 'Skynet boils the water for the Recipe\'s minutes, then it is cooled, covered.'],
  ['ahead', 'Boiled and cooled ahead', 'Use the water you boiled and cooled ahead of time, kept covered.'],
  ['ro', 'RO or distilled', 'Use RO or distilled water as it is.'],
  ['bottled', 'Bottled water', 'Use sealed bottled water as it is. Wipe the cap and neck with sanitizer before you open it.'],
  ['tap', 'Tap water with a Campden tablet, then boiled', 'Crush a Campden tablet into the tap water for the chlorine and chloramines (1 tablet treats about 20 gal or 75 L), stir it in and wait a few minutes. The tablet does not sanitize the water: Skynet then boils it for the Recipe\'s minutes, and it is cooled, covered.'],
  ['own', 'My own', '']];
export const NO_BOIL_SANITIZER = [
  ['norinse', 'No-rinse sanitizer', 'Clean first, then use a no-rinse acid sanitizer (like Star San) mixed as its label says: wet every surface for at least 1 to 2 minutes. Do not rinse; the foam is fine.'],
  ['iodophor', 'Iodophor', 'Clean first, then use iodophor mixed as its label says (about 12.5 ppm): wet every surface for at least 2 minutes. Do not rinse.'],
  ['hot', 'Hot water', 'Clean first, then sanitize the pot, the spoon and the tools with hot water, at least 170 °F (77 °C), for a few minutes. Small tools can be boiled. Hot water is not for plastic that softens.'],
  ['own', 'My own', '']];
const nbPick = (list, k) => list.find(x => x[0] === k) ?? list[0];
export const noBoilWater = r => nbPick(NO_BOIL_WATER, r?.noBoilWater)[0];
// Tap water (OakBarn Brewery, 2027-01-01: Campden "Yes only for chlorine and [chloramines]"; "Campden as suggested"): the tablet takes out
// the chlorine and chloramines, it does not sanitize; the water is then boiled and cooled like Boil and cool it now
export const noBoilWaterBoiled = r => ['now', 'tap'].includes(noBoilWater(r));
export const noBoilSanitizer = r => nbPick(NO_BOIL_SANITIZER, r?.noBoilSanitizer)[0];
// the words for each pick: the brewer's own when 'own' (none typed = the pick's label)
export const noBoilWaterText = r => noBoilWater(r) === 'own' ? (String(r?.noBoilWaterText ?? '').trim() || 'Use the water you picked.') : nbPick(NO_BOIL_WATER, r?.noBoilWater)[2];
export const noBoilSanitizerText = r => noBoilSanitizer(r) === 'own' ? (String(r?.noBoilSanitizerText ?? '').trim() || 'Sanitize them your own way.') : nbPick(NO_BOIL_SANITIZER, r?.noBoilSanitizer)[2];
// the water's boil minutes (the Recipe box, else the Recipe Interview's answer, else 10) and its cool-to temperature (else the Pitch At)
export const noBoilWaterMin = r => [r?.waterBoilMin, r?.interview?.waterBoilMinutes].map(v => v === '' || v == null ? NaN : +v).find(v => Number.isFinite(v) && v >= 0) ?? 10;
// No Boil mixing (OakBarn Brewery, 2027-01-01, typos fixed: "bring 3 qts of water above 140 ℉ (60 ℃)"; "the malt mixes much easier in
// hotter water"; "Let cool to 130 ℉ (55 ℃) (if the rest of the water is in the fermentor skip)"): the kettle water is heated to the Recipe
// Interview's Heat to (E11), else 60 °C, for the kit; it is cooled to 55 °C before it goes into the fermentor
export const NO_BOIL_MIX_C = 60, NO_BOIL_POUR_C = 55;
export const noBoilMixC = r => [r?.interview?.extractAddTempC].map(v => v === '' || v == null ? NaN : +v).find(Number.isFinite) ?? NO_BOIL_MIX_C;
// the Recipe's sugars, in its own words ("1 kg Dextrose, 0.5 lb Candi Sugar"), '' when none; and a liquid extract in the Recipe
const fermLines = r => (r?.ingredients?.fermentables || []);
export const recipeSugarsText = (r, u) => fermLines(r).filter(f => f?.type === 'sugar').map(f => `${fmtW(f.kg, FERM_MEASURES[f.unit] ? f.unit : u?.grainUnit || 'kg')} ${f.name || 'sugar'}`.trim()).join(', ');
export const hasLiquidExtract = r => fermLines(r).some(f => f?.type === 'extract');
export const noBoilCoolC = r => [r?.waterCoolTempC, r?.interview?.waterCoolTempC, r?.pitchTempC].map(v => v === '' || v == null ? NaN : +v).find(Number.isFinite) ?? null;
// the Brew Day Reminders this Recipe gets: { key, label, when, min, text }, each with the Default settings' own minutes and words
export function brewReminders(r, d = {}) {
  if (!r) return [];
  return BREW_REMINDERS.filter(x => d?.[`rmd_${x.key}`] !== false && reminderWanted(x, r)).map(x => {
    const m = d?.[`rmd_${x.key}_min`], t = String(d?.[`rmd_${x.key}_text`] ?? '').trim();
    return { key: x.key, label: x.label, when: x.when, min: x.when === 'left' ? (m !== undefined && m !== null && m !== '' && Number.isFinite(+m) && +m >= 0 ? +m : x.min) : null, text: t || x.text };
  });
}

// Add at (minutes left in the boil) of a Fermentable line (Rule 17.23): a number for the Types added during the boil, not when After Boil
// is on; null = at the start of the boil (as before)
// every non-grain Fermentable can go in late (OakBarn Brewery, 2026-11-29: "DME is a fermentable from BeerSmith like the extract and has no
// drop time ... any honey, dextrose or other fermentable would be treated the same")
export const LATE_TYPES = [...AFTER_BOIL_TYPES, 'adjunct', 'other'];
export const lateMinOf = f => { const v = f?.lateMin; return LATE_TYPES.includes(f?.type) && !f.addAfterBoil && v !== null && v !== undefined && v !== '' && Number.isFinite(+v) && +v >= 0 ? +v : null; };
// The Fermentable tab's dropdowns, select from the list only (Fritz's Fermentable tab, 2026-10-31): the BeerXML standard's
// Types (Grain is on the Grain tab) and weights. Each line keeps its own Measurement; the amount is still kept in kg.
export const BEERXML_FERM_TYPES = ['adjunct', 'extract', 'dry extract', 'sugar'];
// The Adjuncts tab (BeerSmith and BeerXML call them Misc): select-only lists from the BeerXML standard
export const MISC_TYPES = ['Spice', 'Fining', 'Water Agent', 'Herb', 'Flavor', 'Other'];
// The Adjunct + dropdown (Panel Update 9, item 28: "add Whirlfloc, Irish Moss, Yeast Nutrients and other common adjuncts and click a
// selection to add. Have an Other Category as a catch all"). A pick adds a line with its name, Type, Use, Measurement and Time filled
// in; the Amount is left for the brewer. Other adds an empty line. Every box can still be changed.
export const COMMON_ADJUNCTS = [
  { name: 'Whirlfloc', type: 'Fining', use: 'boil', unit: 'tablet', time: 15, timeUnit: 'min' },
  { name: 'Irish Moss', type: 'Fining', use: 'boil', unit: 'tsp', time: 15, timeUnit: 'min' },
  { name: 'Yeast Nutrient', type: 'Other', use: 'boil', unit: 'tsp', time: 10, timeUnit: 'min' },
  { name: 'Gypsum', type: 'Water Agent', use: 'mash', unit: 'g', time: 60, timeUnit: 'min' },
  { name: 'Calcium Chloride', type: 'Water Agent', use: 'mash', unit: 'g', time: 60, timeUnit: 'min' },
  { name: 'Epsom Salt', type: 'Water Agent', use: 'mash', unit: 'g', time: 60, timeUnit: 'min' },
  { name: 'Lactic Acid', type: 'Water Agent', use: 'mash', unit: 'ml', time: 60, timeUnit: 'min' },
  { name: 'Campden Tablet', type: 'Water Agent', use: 'mash', unit: 'tablet', time: 60, timeUnit: 'min' },
  { name: 'Gelatin', type: 'Fining', use: 'secondary', unit: 'tsp', time: 3, timeUnit: 'day' },
  { name: 'Coriander Seed', type: 'Spice', use: 'boil', unit: 'oz', time: 5, timeUnit: 'min' },
  { name: 'Orange Peel', type: 'Spice', use: 'boil', unit: 'oz', time: 5, timeUnit: 'min' },
  { name: 'Priming Sugar', type: 'Other', use: 'bottling', unit: 'oz', time: 0, timeUnit: 'min' },
  { name: 'Rice Hulls', type: 'Other', use: 'mash', unit: 'lb', time: 0, timeUnit: 'min' },      // Rule 17.31
];
// Quick Adjunct ticks on the Adjuncts tab (OakBarn Brewery, 2026-12-19: "Quick Add Whirlfloc or Irish Moss, Not Both and Add Yeast
// Nutrient at 15 Minutes to end of Boil like it was manually added. Not Mandatory, then show in the list like they were manually added").
// A tick adds the same line Adjunct + adds, with Boil Min 15; the tick shows ticked while a line of that name is on the tab. Ticking
// Whirlfloc takes an Irish Moss line away and the other way round (both are finings). Unticking takes that line away.
export const QUICK_ADJUNCTS = ['Whirlfloc', 'Irish Moss', 'Yeast Nutrient'];
export const QUICK_ADJUNCT_MIN = 15;
// A normal Amount for the Recipe's Brew Length (OakBarn Brewery, 2026-12-19: "Set the amount to what would be normal for the Brew Length
// and Whirlfloc in .5 increments"). Doses per US gallon, from the makers' labels: Whirlfloc 1 tablet per 10 gallons (half a tablet per 5),
// Irish Moss 1 tsp per 5 gallons, Wyeast Yeast Nutrient 1/2 tsp per 5 gallons. Whirlfloc goes to the nearest half tablet, the teaspoons
// to the nearest quarter, never below the smallest step. No Brew Length: the Amount stays empty to type.
export const QUICK_ADJUNCT_DOSE = { 'Whirlfloc': [0.1, 0.5], 'Irish Moss': [0.2, 0.25], 'Yeast Nutrient': [0.1, 0.25] };
export function quickAdjunctAmount(rc, name) {
  const gal = n(rc?.volumes?.batchLiters) * L_GAL, d = QUICK_ADJUNCT_DOSE[name];
  if (!d || !(gal > 0)) return null;
  const [perGal, step] = d;
  return Math.max(step, Math.round(gal * perGal / step) * step);
}
const QUICK_NOT_BOTH = { 'Whirlfloc': 'Irish Moss', 'Irish Moss': 'Whirlfloc' };
const sameName = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
export const quickAdjunctOn = (rc, name) => (rc?.ingredients?.miscs || []).some(m => sameName(m.name, name));
export function setQuickAdjunct(rc, name, on) {
  const all = rc.ingredients.miscs;
  const drop = n => { for (let i = all.length - 1; i >= 0; i--) if (sameName(all[i].name, n)) all.splice(i, 1); };
  if (!on) { drop(name); return rc; }
  if (QUICK_NOT_BOTH[name]) drop(QUICK_NOT_BOTH[name]);
  if (!quickAdjunctOn(rc, name)) {
    const pick = COMMON_ADJUNCTS.find(a => a.name === name);
    all.push({ ...pick, time: QUICK_ADJUNCT_MIN, timeUnit: 'min', use: 'boil', amount: quickAdjunctAmount(rc, name) });
  }
  return rc;
}
export const OTHER_ADJUNCT = { name: '', type: 'Other', use: 'boil', unit: 'items', time: 15, timeUnit: 'min' };
// ---- Rice Hulls suggestion (Rule 17.31; OakBarn Brewery, 2026-12-27: "Stuck sparges are really a pain but easy to prevent. I pump from the
// batch sparge to the Brew Kettle and only have trouble with stouts"; "You could add it as a suggestion during the recipe"; "And explain
// about the reason: Rice Hulls help prevent "Stuck" mashes"). A mashed Recipe (Levels 3 and 4) whose grain bill has a big share of grains
// with little or no husk (wheat, rye, oats, any flaked or torrified grain) gets one plain suggestion on the Grain and Fermentable tabs,
// with a button that adds a Rice Hulls Adjunct line (Use Mash). Only a suggestion: nothing is added unless the brewer presses it, nothing
// is held. A Recipe that already has a Rice Hulls line (any tab) gets none.
// The numbers (fixed, no source gives one cutoff): the suggestion shows from 15% of the mashed grain weight; the amount is 5% of it, the
// top of the makers' 2-5% (Briess), 1-5% (Crisp), "approx. 5%" (Brewferm) and MoreBeer's "about 1/2 lb per 5 gallons".
export const RICE_HULLS = 'Rice Hulls';
export const RICE_HULL_SHARE = 15, RICE_HULL_RATE = 5;
export const RICE_HULL_WHY = 'Rice Hulls help prevent "Stuck" mashes.';
const STICKY = /\b(wheat|weizen|rye|oats?|oatmeal|flaked|flakes?|torrified|spelt|unmalted)\b/i;
const isRiceHulls = x => /rice\s*hull/i.test(String(x?.name ?? ''));
export const stickyGrain = f => mashedFerm(f) && !isRiceHulls(f) && STICKY.test(String(f?.name ?? ''));
export const hasRiceHulls = r => [...(r?.ingredients?.fermentables || []), ...(r?.ingredients?.miscs || [])].some(isRiceHulls);
// null = no suggestion; else { pct (share of the mashed grain weight, whole %), names (the sticky grains), kg (Rice Hulls to add) }
export function riceHullSuggestion(r) {
  if (!r || recipeLevel(r) < 3 || hasRiceHulls(r)) return null;
  const mashed = (r.ingredients?.fermentables || []).filter(f => mashedFerm(f) && !isRiceHulls(f) && n(f.kg) > 0);
  const all = mashed.reduce((a, f) => a + n(f.kg), 0), sticky = mashed.filter(stickyGrain);
  const kg = sticky.reduce((a, f) => a + n(f.kg), 0);
  if (!(all > 0) || kg / all * 100 < RICE_HULL_SHARE) return null;
  return { pct: Math.round(kg / all * 100), names: sticky.map(f => String(f.name).trim()), kg: all * RICE_HULL_RATE / 100 };
}
// the Adjunct line the button adds: US to the nearest 1/4 lb, Metric to the nearest 50 g, never below one step
export function riceHullLine(kg, metric = false) {
  const amount = metric ? Math.max(50, Math.round(kg * 1000 / 50) * 50) : Math.max(0.25, Math.round(kg * KG_LB * 4) / 4);
  return { name: RICE_HULLS, type: 'Other', use: 'mash', unit: metric ? 'g' : 'lb', time: 0, timeUnit: 'min', amount };
}
export const MISC_TIME_UNITS = { min: 'Minutes', hr: 'Hours', day: 'Days', week: 'Weeks' };
export const FERM_MEASURES = { lb: 'Pounds (lb)', oz: 'Ounces (oz)', kg: 'Kilograms (kg)', g: 'Grams (g)' };
// Each hop line and yeast line keeps its own unit, whatever Units says (Rule 2.59 exception, Rule 17.18; OakBarn Brewery, 2026-11-19:
// "some Yeasts come as Grams rather than Oz, although most are Packs"; "Hops may be the same. I have always used OZ. But you could
// use grams as more accurate"). A hop's amount is still kept in kg; its unit is how it shows and is typed. A hop line with no unit
// (saved before) follows Units. A yeast amount is kept in its own unit, like an Adjunct (Misc) line.
export const HOP_MEASURES = { oz: 'oz', g: 'g' };
export const hopUnitOf = (h, u = {}) => HOP_MEASURES[h?.unit] ? h.unit : u.hopUnit || 'oz';
export const YEAST_UNITS = { Packs: 'Packs', g: 'g', oz: 'oz', ml: 'ml' };
export const yeastUnitOf = y => YEAST_UNITS[y?.unit] ? y.unit : 'Packs';
// The Yeast tab's select-only lists (OakBarn Brewery's Yeast layout, 2026-11-19). A line from a file with another word keeps it in its list.
export const YEAST_FORMS = ['Dry', 'Liquid', 'Slurry', 'Culture'];
export const YEAST_TYPES = ['Ale', 'Lager', 'Wheat', 'Wine', 'Champagne'];
export const YEAST_FLOCS = ['Low', 'Medium', 'High', 'Very High'];
// Gravity points (the PPG>SG box, Fritz's Grain tab 2026-10-31): Potential (yield %) x 46.214 (the points of 1 lb of pure
// sugar in 1 gallon) = PPG; points = PPG x pounds x efficiency / gallons in the batch. Grains and adjuncts are mashed, so the
// brewhouse efficiency counts; extracts, sugars, fruit and juice give all their sugar (100%). Expected Gravity = 1 + all points / 1000.
// The efficiency (eff, a %) is only ever the Brewhouse Efficiency of the Equipment Profile of the Recipe's Brew on Tab (Rule 17.13,
// OakBarn Brewery, 2026-11-17: "Never an Overall Effincy defauly only on an Equipment profile"). There is no other number: without
// it, a grain or adjunct has no gravity points (null) and the Expected Gravity is not worked out.
export const PPG_SUGAR = 46.214;
export const mashedFerm = f => isGrain(f) || f?.type === 'adjunct';
export function gravityPoints(f, r, eff) {
  const gal = n(r?.volumes?.batchLiters) * L_GAL; if (!gal || f?.yieldPct === null || f?.yieldPct === undefined || f?.yieldPct === '') return null;
  if (mashedFerm(f) && !(n(eff) > 0)) return null;
  return n(f.yieldPct) / 100 * PPG_SUGAR * n(f.kg) * KG_LB * (mashedFerm(f) ? n(eff) / 100 : 1) / gal;
}
// ---- Total Grain Weight and Total Fermentable Weight (Rule 17.8; OakBarn Brewery, 2026-12-19: "weight Box appears if total Grain Weight
// was ticked and Add Grains disappears"; "and grain weight cannot be zero"; "So Mandatory"; "Or fermentables the same and you can have
// fermentable with Grain weight zero or fermentables WITH ZERO IF YOU HAVE GRAIN NOT ZERO"). A brewer who knows only the weight of all the
// grains (or of all the other fermentables) ticks it on the Grain (Fermentable) tab and types that one weight in the place of the lines,
// kept in kg as grainTotalKg (fermTotalKg). The grain one counts as grain (Grain Wt., strike water, resize with the Efficiency), the
// fermentable one as a fermentable. With no Potential per line, the Expected Gravity is not worked out. While either is ticked, the
// grains and fermentables together must weigh more than 0: one of them may be 0 when the other is not.
export const grainTotalOn = r => r?.grainTotalOnly === true;
export const fermTotalOn = r => r?.fermTotalOnly === true;
export function weightTotalProblem(r) {
  const on = (grainTotalOn(r) && levelShowsTab(r, 'grain')) || (fermTotalOn(r) && levelShowsTab(r, 'fermentables'));
  return on && !(recipeTotals(r).fermentableKg > 0);
}
export function expectedGravity(r, eff) {
  if (grainTotalOn(r) || fermTotalOn(r)) return null;
  const fs = r?.ingredients?.fermentables || []; if (!(n(r?.volumes?.batchLiters) > 0) || !fs.length) return null;
  if (!(n(eff) > 0) && fs.some(mashedFerm)) return null;
  return round(1 + fs.reduce((a, f) => a + (gravityPoints(f, r, eff) || 0), 0) / 1000, 3);
}
// The real Brewhouse Efficiency of one brew (OakBarn Brewery, 2026-11-17: "Things that affect Efficiency: Grain Grind, Mash Conversion,
// Sparge and maybe others. Hard to keep track of all those variables, but easy to track the Efficiency We should do that."): the gravity
// points measured in the fermentor (OG and the volume into it), less what the sugars and extracts gave (100 %), over the most the grains
// and adjuncts could give. og: a specific gravity (1.052); liters: into the fermentor. A % with 1 decimal, or null.
export function measuredEfficiency(r, og, liters) {
  const gal = n(liters) * L_GAL, g = n(og);
  if (!(gal > 0) || !(g > 1) || g > 1.2) return null;
  const pts = f => n(f.yieldPct) / 100 * PPG_SUGAR * n(f.kg) * KG_LB;
  const fs = (r?.ingredients?.fermentables || []).filter(f => n(f.kg) > 0 && n(f.yieldPct) > 0);
  const most = fs.filter(mashedFerm).reduce((a, f) => a + pts(f), 0), sugar = fs.filter(f => !mashedFerm(f)).reduce((a, f) => a + pts(f), 0);
  if (!(most > 0)) return null;
  const eff = ((g - 1) * 1000 * gal - sugar) / most * 100;
  return eff > 0 && eff < 150 ? Math.round(eff * 10) / 10 : null;
}
// the average Efficiency of the last brews (OakBarn Brewery, 2026-11-17: "Average over 10 brews with same schema"; "Track by schema")
export const EFF_AVERAGE_OF = 10;
// by Tab (its hidden key on the Brain, its stand-in in the browser): a Tab keeps its own Equipment numbers (Rule 2.62)
export function averageEfficiency(log = [], tabKey) {
  const last = log.filter(x => x && (!tabKey || Object.values(x.tab || {})[0] === tabKey) && n(x.eff) > 0).slice(-EFF_AVERAGE_OF);
  return last.length ? { avg: Math.round(last.reduce((a, x) => a + n(x.eff), 0) / last.length * 10) / 10, count: last.length, last } : null;
}
export const MISC_USES = { boil: 'Boil', mash: 'Mash', primary: 'Primary', secondary: 'Secondary', bottling: 'Bottling', other: 'Other' };
export const boilKind = min => min >= 30 ? 'Bitter' : min >= 10 ? 'Flavor' : 'Aroma';

// The four Recipe Levels (OakBarn Brewery, 2026-11-11: "WE need 4 Recipes Level"; "Separate so a User Chooses the level").
// The user picks the Level; the Recipe tab then shows only the boxes and Daughter Tabs that Level uses. Nothing is deleted when
// the Level changes: a box that is not shown keeps its value. type is the BeerXML word for the same thing (Extract, Partial
// Mash, All Grain), so a BeerXML or BeerSmith file brings its Level in and a saved Recipe says the same thing both ways.
//   tabs: the Daughter Tabs shown (Waters on every Level, default Tap Water). hide: the Recipe tab boxes (their Skynet_Field) not shown.
//   fermTypes: the Types the Fermentable tab offers (OakBarn Brewery, 2026-11-11: "on the Level 1 and 2 only Extracts").
const MASH_BOXES = ['skn_rcp_Total_Grain_Weight', 'skn_rcp_First_Mash_Temp', 'skn_rcp_Strike_Volume', 'skn_rcp_Strike_Temp', 'skn_rcp_Grain_Temp', 'skn_rcp_Sparge_Volume',
  'skn_rcp_Sparge_Type', 'skn_rcp_Sparge_Minutes', 'skn_rcp_Sparge_Temp', 'skn_rcp_Grain_Ratio'];
export const RECIPE_LEVELS = [
  { level: 1, name: '1 Can Kit', title: 'Level 1: Extract Can Kit', type: 'Extract', about: 'For a beginner brewer: a can of hopped malt extract, often with sugar or dry malt extract, then the yeast. No grain and no hops to add.',
    tabs: ['fermentables', 'yeast', 'ferment', 'adjuncts', 'waters', 'steps'], hide: [...MASH_BOXES, 'skn_rcp_IBU', 'skn_rcp_Whirlpool_Minutes'], fermTypes: ['extract', 'dry extract'] },
  { level: 2, name: '2 Extract', title: 'Level 2: Extract', type: 'Extract', about: 'Malt extract (liquid or dry) boiled with your own hops. No grain.',
    tabs: ['hops', 'posthops', 'drops', 'fermentables', 'yeast', 'ferment', 'adjuncts', 'waters', 'steps'], hide: MASH_BOXES, fermTypes: ['extract', 'dry extract'] },
  { level: 3, name: '3 Partial Grain', title: 'Level 3: Extract with Partial Grain and Hops', type: 'Partial Mash', about: 'Malt extract plus some grain mashed or steeped in a small amount of water, and your own hops.',
    tabs: ['hops', 'posthops', 'drops', 'grain', 'fermentables', 'yeast', 'ferment', 'adjuncts', 'waters', 'mash', 'steps'], hide: [], fermTypes: BEERXML_FERM_TYPES },
  { level: 4, name: '4 All Grain', title: 'Level 4: All Grain', type: 'All Grain', about: 'All the sugar comes from mashed grain, then the sparge, the boil and your own hops.',
    tabs: ['hops', 'posthops', 'drops', 'grain', 'fermentables', 'yeast', 'ferment', 'adjuncts', 'waters', 'mash', 'steps'], hide: [], fermTypes: BEERXML_FERM_TYPES },
];
// Brewer Type (OakBarn Brewery, 2026-11-25, "No Recipe Found": "Choice default is set by brewer Type from Skynet Settings"): what this
// brewery usually brews, on ☰ Menu > Default settings (Rule 2.42). It picks the first choice of the No Recipe Found pop-up (Rule 16.14),
// whose choices are his list, word for word: a Saved Recipe, then the four kinds of brewer, each a NEW Recipe at its Level (Rule 17.11).
// All Grain (own Grain Mill) is a Level 4 Recipe too; the mill is the brewery's (the "Is the grain milled?" question waits for PreBrew).
export const BREWER_TYPES = [
  // a No Boil Kit (OakBarn Brewery, 2027-01-01, his 3.1 picture: "add No Boil Kit"): first, the simplest; a Level 1 Recipe with No Boil ticked
  { key: 'noboilkit', name: 'No Boil Kit', level: 1, noBoil: true },
  { key: 'cankit', name: 'Extract Can Kit', level: 1 },
  { key: 'partial', name: 'Extract Partial Grain and Hops', level: 3 },
  // OakBarn Brewery, 2026-11-27: "Add All in One Brewer and BIAB to brewer types": both mash their own grain (All Grain recipes)
  { key: 'biab', name: 'BIAB (Brew in a Bag)', level: 4 },
  { key: 'allinone', name: 'All In One Brewer', level: 4 },
  { key: 'allgrain', name: 'All Grain', level: 4 },
  { key: 'allgrainmill', name: 'All Grain (own Grain Mill)', level: 4 },
];
export const BREWER_TYPE_DEFAULT = 'allgrain';
export const brewerTypeOf = d => BREWER_TYPES.find(x => x.key === d?.brewerType) ?? BREWER_TYPES.find(x => x.key === BREWER_TYPE_DEFAULT);
// a Recipe's Level: the one picked, else from its BeerXML type (an imported file), else 4 All Grain
export function recipeLevel(r) {
  const l = +r?.level; if (RECIPE_LEVELS.some(x => x.level === l)) return l;
  const t = String(r?.type || '').toLowerCase();
  return t === 'extract' ? 2 : t === 'partial mash' ? 3 : 4;
}
export const isNoBoil = r => r?.noBoil === true;
// Low Oxygen (Rule 17.34; OakBarn Brewery, 2026-12-29: "leave off as a Choice for Low Oxygen" on Extract; "How about BIAB and All in One";
// "If some use it, we will offer it as a choice"): a choice only on a mash Recipe (Level 4 and up: All Grain, BIAB, All in One), never No Boil
export const lowOxygenOffered = r => recipeLevel(r) >= 4 && !isNoBoil(r);
export const isLowOxygen = r => r?.lowOxygen === true && lowOxygenOffered(r);
export const levelOf = r => RECIPE_LEVELS.find(x => x.level === recipeLevel(r));
export const levelShowsTab = (r, tab) => levelOf(r).tabs.includes(tab);
export const levelFermTypes = r => levelOf(r).fermTypes;
export const levelShowsBox = (r, field) => !levelOf(r).hide.includes(field);
// Grain lines a Recipe's Level does not show (Levels 1 and 2 have no Grain tab): an extract kit file whose malt syrup was entered as a
// grain (OakBarn Brewery's NBHefe.xml, 2026-11-29: "Wheat Malt, Ger" Type Grain in an Extract recipe). Rule 17.23.
export const hiddenGrains = r => levelShowsTab(r, 'grain') ? [] : (r?.ingredients?.fermentables || []).filter(f => (f.type || 'grain') === 'grain');

// A new User Recipe (NEW on the Recipe tab): the Default settings Tab's New User Recipes, else NEW_RECIPE; its Boil Time comes from
// its Boil Profile (boil = the Boil Profiles, lib/profiles.js)
export function newUserRecipe(d = {}, boil = []) {
  const r = blankRecipe({ ...NEW_RECIPE, ...d });
  const bp = boil.find(x => x.id === r.boilProfile);
  if (bp && Number.isFinite(+bp.boilTime)) r.boilTime = +bp.boilTime;
  // the Sparge Method picked in the Setup Interview (brewDefaults.spargeMethod, 2026-12-29): a new Recipe starts on it (Rule 17.32)
  if (['batch', 'fly', 'none'].includes(d.spargeMethod)) r.spargeType = d.spargeMethod;
  // Low Oxygen ticked in the Setup Interview (brewDefaults.lowOxygen): a new Recipe starts Low Oxygen (Rule 17.34)
  if (d.lowOxygen === true) r.lowOxygen = true;
  return r;
}
export function blankRecipe(d = {}) {
  const D = { ...RECIPE_DEFAULTS, ...pickNums(d) };
  return {
    sourceFormat: 'manual', sourceVersion: null, sourceFile: null, name: '', level: 4, type: 'All Grain', style: '', brewer: '', assistantBrewer: '', notes: '',
    volumes: { batchLiters: +d.batchL > 0 ? +d.batchL : null, boilLiters: null },
    boilTime: D.boilTime, fileEfficiency: null, brewOn: null, og: null, fg: null, ibu: null, color: null,
    waterToGrain: D.waterToGrain, grainTempC: D.grainTempC,
    // the boxes on the Recipe tab (Fritz's layout, 2026-10-31). Calculate fills grainKg, firstMashC, ibuCalc, strike and sparge.
    grainKg: null, grainTotalOnly: false, grainTotalKg: null, fermTotalOnly: false, fermTotalKg: null, firstMashC: null, ibuCalc: null, expectedSG: null, strikeLiters: null, strikeTempC: null,
    spargeType: 'batch', spargeLiters: null, spargeMinutes: null, spargeTempC: null, whirlpoolMinutes: null, pitchTempC: null,
    mashProfile: d.mashProfile || '', boilProfile: d.boilProfile || '', waterProfile: d.waterProfile || '', waterTarget: '', waterVessel: '', targetWater: null,
    ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [], waters: [] },
    mash: { profileName: null, grainTempC: null, spargeTempC: null, steps: [] },
  };
}
// What a new User Recipe starts with (OakBarn Brewery, 2026-11-16, Default Tab 3: "set all the defaults for a 5 gal Batch, 60 min Boil,
// 60 Minute Mash"): 5 gallons kept as liters, Skynet Single Step, Batch Sparge (152 °F for 60 minutes), Skynet 60 Minute Boil.
// Grain at 72 °F for planning ("Remove but use 72 for planning"). The Brewhouse Efficiency is not here: it is only on an Equipment
// Profile (Rule 17.13; a new Equipment Profile starts at 72 %).
export const NEW_RECIPE = { batchL: 18.927, mashProfile: 'skynet-single-batch', boilProfile: 'skynet-boil-60' };
// not on the Default settings Tab any more (Default Tab 3): Brewhouse Efficiency and Strike Offset belong to the Equipment Profile,
// the Grain Temperature is 72 °F for planning, and the Boil Time comes from the Boil Profile
const NOT_A_DEFAULT = ['grainTempC', 'strikeOffsetC', 'boilTime'];
function pickNums(d) {
  const out = {};
  for (const k of Object.keys(RECIPE_DEFAULTS)) if (!NOT_A_DEFAULT.includes(k) && d[k] !== undefined && d[k] !== '' && Number.isFinite(+d[k])) out[k] = +d[k];
  return out;
}

// Grain weight, strike water and its temperature (Palmer: Tw = (0.41 / r)(T2 - T1) + T2 with r in L/kg and °C)
// the first mash step: from the Mash Profile picked (its own units), else the recipe file's mash
export function firstMashStep(r, mp) {
  const s = mp?.steps?.find(x => x.temp !== null && x.temp !== undefined && x.temp !== '');
  if (s) return { name: s.name, tempC: mp.units === 'Metric' ? n(s.temp) : fToC(n(s.temp)), min: n(s.time) };
  return r?.mash?.steps?.find(x => x.tempC !== null && x.tempC !== undefined) ?? null;
}
// IBU by Tinseth, from each hop's Actual alpha and the amount to use (the same alpha acid units as the recipe)
export function tinsethIbu(r) {
  const liters = n(r?.volumes?.batchLiters); if (!liters) return null;
  const og = n(r?.og) > 1 ? n(r.og) : 1.05, boil = n(r?.boilTime) || 60, big = 1.65 * Math.pow(0.000125, og - 1);
  let ibu = 0;
  for (const h of r?.ingredients?.hops || []) ibu += hopIbu(r, h, liters, boil, big);
  return round(ibu, 1);
}
// one hop's IBU (the Hop N IBU box on the Hops tab)
export function hopIbu(r, h, liters = n(r?.volumes?.batchLiters), boil = n(r?.boilTime) || 60, big = 1.65 * Math.pow(0.000125, (n(r?.og) > 1 ? n(r.og) : 1.05) - 1)) {
  const t = h.use === 'boil' || !HOP_USES[h.use] ? Math.min(n(h.time), boil) : h.use === 'first wort' ? boil : 0;
  if (!t || !liters) return 0;
  const aa = n(h.alphaActual) || n(h.alpha), mg = hopKgToUse(h) * 1e6;
  return big * (1 - Math.exp(-0.04 * t)) / 4.15 * (aa / 100) * mg / liters;
}
// The Calculate button: Total Grain Weight, 1st Mash temperature, IBU, Strike Volume and Temperature and the Sparge Volume.
// Grain absorption 1.0 L/kg (0.12 gal/lb) unless the Equipment Profile gives one (absorbLkg).
// strikeOffC: the Brew on Tab's Strike offset in °C (Panel Updates entry 14), added to the Strike Temperature; none is 0
// tunLiters: what the Brew on Tab's Mash Tun (or All in One) holds, null when not known (No Sparge, Rule 17.32)
export function calculateRecipe(r, d = {}, mp = null, absorbLkg = 1.0, eff = null, strikeOffC = 0, tunLiters = null) {
  let tt = recipeTotals(r, d, mp, strikeOffC); const first = firstMashStep(r, mp);
  const pre = n(r?.volumes?.boilLiters);
  const ns = (r?.spargeType || mp?.sparge) === 'none' ? noSpargeStrike(r, tt, pre, absorbLkg, tunLiters) : null;
  if (ns) tt = { ...tt, strikeL: ns.strikeL, strikeC: ns.strikeL && tt.grainKg ? recipeTotals(r, d, mp, strikeOffC, ns.strikeL / tt.grainKg).strikeC : tt.strikeC };
  const spargeL = ns ? 0 : pre && tt.strikeL ? Math.max(0, pre - (tt.strikeL - tt.grainKg * absorbLkg)) : null;
  const spargeC = r?.spargeTempC ?? (mp?.spargeTemp !== undefined ? (mp.units === 'Metric' ? n(mp.spargeTemp) : fToC(n(mp.spargeTemp))) : r?.mash?.spargeTempC ?? null);
  return { expectedSG: expectedGravity(r, eff), grainKg: tt.grainKg, firstMashC: first ? round(n(first.tempC), 1) : null, ibuCalc: tinsethIbu(r), strikeLiters: tt.strikeL || null, strikeTempC: tt.strikeC,
    spargeLiters: spargeL === null ? null : round(spargeL, 2), spargeTempC: spargeC === null ? null : round(spargeC, 1), spargeType: r?.spargeType || mp?.sparge || 'batch',
    spargeMinutes: r?.spargeMinutes ?? (mp?.batchRest ?? null), ...(ns ? { noSparge: ns.info } : {}) };
}
// ---- No Sparge (Rule 17.32; OakBarn Brewery, 2026-12-29: "just add No Sparge which we should have regardless"; "max need for the Boil,
// a set Amount or the Ratio. The Boil Kettle can be topped off"; "leave it up to user"): all the water goes in at the strike. The Recipe's
// No Sparge Fill picks how much: the most the boil needs (the PreBoil Volume plus what the grain soaks up, never more than the Mash Tun
// holds with the grain in), the Strike Volume as typed, or the Grain Ratio. The expected PreBoil Volume is shown, and the boil kettle
// is topped off when it comes up short.
export const NO_SPARGE_FILL = { boil: 'The most the boil needs', set: 'A set Strike Volume', ratio: 'The Grain Ratio' };
export const PUSH_L = 1.0;      // the Manifold push water when Default settings has none (Rule 17.32), litres
export const GRAIN_LITERS_PER_KG = 0.67;      // the room 1 kg of grain takes up in the mash (about 0.08 gal/lb)
export function noSpargeStrike(r, tt, pre, absorbLkg = 1.0, tunLiters = null) {
  const fill = NO_SPARGE_FILL[r?.noSpargeFill] ? r.noSpargeFill : 'boil', grain = n(tt.grainKg), tun = n(tunLiters) > 0 ? n(tunLiters) : null;
  const room = tun ? Math.max(0, tun - grain * GRAIN_LITERS_PER_KG) : null;
  let strikeL = fill === 'set' ? (n(r?.strikeLiters) || tt.strikeL) : fill === 'ratio' ? tt.strikeL : pre ? pre + grain * absorbLkg : tt.strikeL;
  let capped = false;
  if (fill === 'boil' && room !== null && strikeL > room) { strikeL = room; capped = true; }
  strikeL = round(strikeL, 2);
  const preBoilL = round(Math.max(0, strikeL - grain * absorbLkg), 2), mashL = round(strikeL + grain * GRAIN_LITERS_PER_KG, 2);
  const warnings = [];
  if (capped) warnings.push('mashTun');
  else if (room !== null && strikeL > room) warnings.push('overTun');
  if (fill === 'boil' && tun === null) warnings.push('noTun');
  if (pre && preBoilL < pre - 0.05) warnings.push('short');
  if (pre && preBoilL > pre + 0.05) warnings.push('long');
  return { strikeL, info: { fill, preBoilL, mashL, tunL: tun, recipePreBoilL: pre || null, topOffL: pre && preBoilL < pre ? round(pre - preBoilL, 2) : 0, warnings } };
}
// ratioL: a Grain Ratio (L/kg) in place of the Recipe's own (No Sparge works out its own from the strike water)
export function recipeTotals(r, d = {}, mp = null, strikeOffC = 0, ratioL = null) {
  const D = { ...RECIPE_DEFAULTS, ...pickNums(d) };
  const f = r?.ingredients?.fermentables || [];
  // the Total Grain Weight and Total Fermentable Weight typed on the Grain and Fermentable tabs (Rule 17.8)
  const typed = grainTotalOn(r) ? n(r.grainTotalKg) : 0, typedF = fermTotalOn(r) ? n(r.fermTotalKg) : 0;
  const grainKg = f.filter(x => !x.type || x.type === 'grain' || x.type === 'adjunct').reduce((a, x) => a + n(x.kg), 0) + typed;
  const allKg = f.reduce((a, x) => a + n(x.kg), 0) + typed + typedF;
  const hopKg = (r?.ingredients?.hops || []).reduce((a, x) => a + n(x.kg), 0);
  const ratio = n(ratioL) || n(r?.waterToGrain) || D.waterToGrain, grainT = r?.grainTempC ?? D.grainTempC;
  const first = firstMashStep(r, mp);
  const strikeL = grainKg * ratio;
  const strikeC = first && grainKg ? (0.41 / ratio) * (n(first.tempC) - n(grainT)) + n(first.tempC) + n(D.strikeOffsetC) + n(strikeOffC) : null;
  return { grainKg: round(grainKg, 3), fermentableKg: round(allKg, 3), hopKg: round(hopKg, 4), strikeL: round(strikeL, 2), strikeC: strikeC === null ? null : round(strikeC, 1),
    hops: (r?.ingredients?.hops || []).length, yeasts: (r?.ingredients?.yeasts || []).length, miscs: (r?.ingredients?.miscs || []).length };
}

// ---- Resize a Recipe to the equipment on the Schema (Rule 17.26; OakBarn Brewery, 2026-12-15: "Resize to equipment on Schema so that
// the recipe can be resized up or down"; "So if ticked, it would need the gallons (or litres) of the new recipe"). With Resize ticked on
// the Recipe tab, a new Brew Length (the gallons or liters of the new recipe) or a new Brew on Tab resizes the whole Recipe:
// - every amount goes up or down with the Brew Length (factor = new / old): fermentables, hops, Adjuncts (Misc), water, starter,
//   yeast (Packs round up to whole packs, never below 1); Adjuncts counted in tablets, packs or items go to the nearest half, never below one half;
// - grains and adjuncts (the mashed ones) also follow the Brewhouse Efficiency of the old and new Brew on Tab, so the Expected Gravity
//   stays the same on the new equipment (a 72 % Tab to an 80 % Tab needs less grain); extracts and sugars do not (they give all their sugar);
// - the hops scale with the volume, so the IBU stays the same (Tinseth: same gravity, same mg per liter);
// - the PreBoil Volume keeps its difference to the Brew Length (boil off and losses do not grow with the batch).
// r: the Recipe (changed in place). toL: the new Brew Length in liters. fromEff/toEff: the old and new Brew on Tab's Efficiency (%).
// Returns { factor, grainFactor } or null when nothing can be resized (no Brew Length).
const COUNT_UNITS = ['items', 'item', 'tablet', 'tablets', 'pack', 'packs'];
export function resizeRecipe(r, toL, fromEff = null, toEff = null) {
  const old = n(r?.volumes?.batchLiters), nw = n(toL);
  if (!(old > 0) || !(nw > 0)) return null;
  const f = nw / old, effF = n(fromEff) > 0 && n(toEff) > 0 ? n(fromEff) / n(toEff) : 1, gf = f * effF;
  const sc = (v, k, d = 4) => v === null || v === undefined || v === '' || !Number.isFinite(+v) ? v : round(+v * k, d);
  const i = r.ingredients || {};
  for (const x of i.fermentables || []) x.kg = sc(x.kg, mashedFerm(x) ? gf : f);
  r.grainTotalKg = sc(r.grainTotalKg, gf);      // a Total Grain Weight is grain: it follows the Efficiency too (Rule 17.8)
  r.fermTotalKg = sc(r.fermTotalKg, f);      // a Total Fermentable Weight follows the Brew Length only
  for (const x of i.hops || []) x.kg = sc(x.kg, f, 5);
  for (const x of i.miscs || []) x.amount = COUNT_UNITS.includes(String(x.unit || '').toLowerCase()) ? (n(x.amount) > 0 ? Math.max(0.5, Math.round(n(x.amount) * f * 2) / 2) : x.amount) : sc(x.amount, f, 3);
  for (const x of i.yeasts || []) {
    x.amount = (x.unit || 'Packs') === 'Packs' ? (n(x.amount) > 0 ? Math.max(1, Math.ceil(n(x.amount) * f - 0.05)) : x.amount) : sc(x.amount, f, 2);
    x.starterL = sc(x.starterL, f, 2);
  }
  for (const x of i.waters || []) x.liters = sc(x.liters, f, 2);
  const boil = r.volumes.boilLiters;
  if (boil !== null && boil !== undefined && boil !== '' && Number.isFinite(+boil)) r.volumes.boilLiters = round(Math.max(+boil + nw - old, nw), 3);
  r.volumes.batchLiters = round(nw, 3);
  return { factor: round(f, 4), grainFactor: round(gf, 4) };
}

// The hop amount to use when the hops on hand have a different alpha acid than the recipe (Fritz's Batch Tab "Hop OZ" from
// "AAU (Recipe)" and "AAU (Actual)"): the same alpha acid units, so kg x recipe alpha / actual alpha.
export const hopKgToUse = h => n(h.alphaActual) > 0 && n(h.alpha) > 0 ? n(h.kg) * n(h.alpha) / n(h.alphaActual) : n(h.kg);

// ---- The hop schedule and its alerts (Fritz's OakBarn Hop Warnings, done by Skynet with no limit on the hops).
// Hops that go in at the same time make one Hop Group. Each boil group gets a warning (default 10 minutes before) and a
// drop alert. When two alerts land at the same time (within alertMergeMinutes), Skynet makes one alert that has both,
// for example a drop and the next group's warning. Boil Misc items (Irish Moss, Whirlfloc, yeast nutrient) get their
// own warning and drop, and are merged the same way.
// at = minutes from the start of the boil. Mash and 1st Wort hops come before the boil (no time), Dry Hops after.
// The Post Boil hops (OakBarn Brewery, 2026-11-23: "there needs to be a Pre Warning that includes ALL of the Post Boil Hops. That
// needs to be a 10 minutes remaining in the Boil. Hop stands get own Drop Alert based on Whirlpool/Chiller Timer and Temperatures.
// Post Boil In Fermentor get alert after all Fermentors are filled to basically set a reminder on their Phone"; Rule 17.20):
// - one Pre Warning 10 minutes before the end of the boil lists every Whirlpool, Hop Stand, Secondary and Dry Hop hop;
// - a Whirlpool hop whose Hop Stand has its temperature and time is in that stand's group, with no timed alert: its drop alert
//   is sent by the Process when the wort reaches the stand's temperature (hop_alert "Hop Stand High"); a Whirlpool hop with no
//   ready stand keeps its drop at flame out;
// - the Secondary and Dry Hop hops make one Fermentor reminder (hop_alert "Fermenter"), sent when every Fermentor is filled.
// The Pre Boil hops (OakBarn Brewery, 2026-11-23: "Pre Boil Hops need a Pre Warning when Strike Water Reaches Strike. Mash Hops need
// Drop Warning just after Mash Timer Begins"; "If the go in before 1st Run, thats when the Drop Alert Should be"): hop_alert "Pre Boil",
// hop_alert "Mash", hop_alert "1st Wort", each sent by the Process at that moment (processAlerts below) All Grain Recipes only ("These will only be for all grain
// Brewers as the other lower levels have none").
// bp: the Recipe's Boil Profile (its Hop Stand boxes), as the Process reads them (lib/brewprocess.js).
export const POST_BOIL_WARN_MINUTES = 10;
export function hopSchedule(r, d = {}, bp = null) {
  const D = { ...RECIPE_DEFAULTS, ...pickNums(d) }, u = displayUnits(d);
  const boil = n(r?.boilTime) || D.boilTime, warn = Math.max(0, D.hopWarnMinutes), merge = Math.max(0, D.alertMergeMinutes);
  const hopText = h => `${fmtW(hopKgToUse(h), hopUnitOf(h, u))} ${h.name || 'hop'}`;
  const groups = new Map(), hopKey = [];
  const stands = hopStands(r, null, bp), readyStand = h => { const s = stands.find(x => x.key === standOf(h, stands)); return standReady(s) ? s : null; };
  const tU = `°${u.tempUnit}`, standTemp = s => `${round(cTo(s.tempC, u.tempUnit), 0)} ${tU}`;
  const add = (key, g, what) => { if (!groups.has(key)) groups.set(key, { ...g, items: [] }); groups.get(key).items.push(what); if (what.kind === 'hop') hopKey.push(key); };
  for (const h of r?.ingredients?.hops || []) {
    const use = HOP_USES[h.use] ? h.use : 'boil', t = n(h.time);
    if (use === 'mash') add('mash', { phase: 'mash', order: 1, label: 'Top of Mash' }, { kind: 'hop', text: hopText(h) });
    else if (use === 'first wort') add('fw', { phase: 'first wort', order: 2, label: '1st Wort' }, { kind: 'hop', text: hopText(h) });
    else if (use === 'whirlpool' && readyStand(h)) {
      const s = readyStand(h), si = HOP_STANDS.findIndex(([k]) => k === s.key);
      add('hs' + s.key, { phase: 'whirlpool', order: 7.1 + si / 10, label: `Hop Stand ${s.label} (${standTemp(s)}, ${s.min} min)`, stand: s.key, standLabel: s.label, tempC: s.tempC, standMin: s.min },
        { kind: 'hop', text: hopText(h) + (h.hopRocket ? ' (Hop Rocket)' : '') });
    }
    else if (use === 'whirlpool') add('wp', { phase: 'whirlpool', order: 7, label: 'Whirlpool', at: boil, min: 0 }, { kind: 'hop', text: hopText(h) + (t ? ` (${t} min whirlpool${h.wpTempC != null && h.wpTempC !== '' ? ` at ${round(cTo(h.wpTempC, u.tempUnit), 0)} °${u.tempUnit}` : ''}${h.hopRocket ? ', Hop Rocket' : ''})` : h.hopRocket ? ' (Hop Rocket)' : '') });
    else if (use === 'secondary') add('sec' + n(h.dryDays), { phase: 'secondary', order: 8, label: `Secondary${n(h.dryDays) ? ` (${n(h.dryDays)} days)` : ''}`, days: n(h.dryDays) }, { kind: 'hop', text: hopText(h) });
    else if (use === 'dry hop') add('dry' + n(h.dryDays), { phase: 'dry hop', order: 9, label: `Dry Hop${n(h.dryDays) ? ` (${n(h.dryDays)} days)` : ''}`, days: n(h.dryDays) }, { kind: 'hop', text: hopText(h) });
    else {
      const min = Math.min(t, boil), sob = min >= boil;
      add('b' + min, { phase: 'boil', order: sob ? 3 : 4, label: sob ? 'Start of Boil' : `${min} min (${boilKind(min)})`, at: boil - min, min }, { kind: 'hop', text: hopText(h) });
    }
  }
  // a late extract (OakBarn Brewery, 2026-11-29: "OK we do it in Skynet for any Extract Recipe"): a Fermentable with Add at (minutes left)
  // joins the boil's drop groups like a Boil adjunct, so it gets its own alert; empty = at the start of the boil, no alert (Rule 17.23)
  for (const f of r?.ingredients?.fermentables || []) {
    const t = lateMinOf(f); if (t === null) continue;
    const min = Math.min(t, boil);
    add('b' + min, { phase: 'boil', order: min >= boil ? 3 : 4, label: min >= boil ? 'Start of Boil' : `${min} min (${boilKind(min)})`, at: boil - min, min },
      { kind: 'ferm', text: `${fmtW(f.kg, FERM_MEASURES[f.unit] ? f.unit : u.grainUnit)} ${f.name || f.type}`.trim() });
  }
  // a Recipe Step with minutes left in the boil (Rule 17.24): in the drop groups too, so it gets its alert
  for (const x of r?.recipeSteps || []) {
    const t = leftMinOf(x); if (t === null || !String(x.what ?? '').trim()) continue;
    const min = Math.min(t, boil);
    add('b' + min, { phase: 'boil', order: min >= boil ? 3 : 4, label: min >= boil ? 'Start of Boil' : `${min} min (${boilKind(min)})`, at: boil - min, min }, { kind: 'step', text: String(x.what).trim() });
  }
  for (const m of r?.ingredients?.miscs || []) {
    if (m.use !== 'boil') continue;
    const min = Math.min(n(m.time), boil), [a, un] = miscShow(m.amount, m.unit, u.miscUnit);
    add('b' + min, { phase: 'boil', order: min >= boil ? 3 : 4, label: min >= boil ? 'Start of Boil' : `${min} min (${boilKind(min)})`, at: boil - min, min }, { kind: 'misc', text: `${a} ${un} ${m.name}`.trim() });
  }
  const list = [...groups.values()].sort((a, b) => a.order - b.order || (a.at ?? 0) - (b.at ?? 0) || (a.days ?? 0) - (b.days ?? 0));
  let gn = 0;
  for (const g of list) { if (g.phase === 'boil' || g.phase === 'whirlpool') g.group = ++gn; g.what = g.items.map(i => i.text).join(', '); }
  // the alerts in time order, then merged
  const raw = [];
  for (const g of list.filter(g => g.at !== undefined)) {
    const name = g.phase === 'whirlpool' ? 'the Whirlpool hops' : g.order === 3 ? 'the Start of Boil hops' : g.items.some(i => i.kind === 'hop') ? `Hop Group ${g.group}` : `Group ${g.group}`;
    if (warn && g.at > 0 && g.phase !== 'whirlpool') raw.push({ at: Math.max(0, g.at - warn), kind: 'warn', group: g.group, text: `${warn} minute warning: get ${name} ready: ${g.what}` });
    raw.push({ at: g.at, kind: 'drop', group: g.group, text: g.phase === 'whirlpool' ? `Flame out. Add the Whirlpool hops now: ${g.what}` : `Add ${name} now: ${g.what}` });
  }
  // the Post Boil Pre Warning: every hop that goes in after the boil, 10 minutes before its end
  const post = list.filter(g => ['whirlpool', 'secondary', 'dry hop'].includes(g.phase)), named = g => `${g.label === 'Whirlpool' ? 'Whirlpool (flame out)' : g.label}: ${g.what}`;
  if (post.length) raw.push({ at: Math.max(0, boil - POST_BOIL_WARN_MINUTES), kind: 'warn', group: null, post: true,
    text: `${POST_BOIL_WARN_MINUTES} minutes left in the boil: get the Post Boil hops ready: ${post.map(named).join('; ')}` });
  // the Brew Day Reminders on the boil timer (Rule 17.30): each a warning at its minutes left; a boil shorter than that has it at the start
  // of the boil. A No Boil Recipe has no boil timer, so none come (its sanitizing is checked before the brew starts, noBoilSanitize)
  for (const x of isNoBoil(r) ? [] : brewReminders(r, d).filter(x => x.when === 'left')) {
    const at = Math.max(0, boil - Math.min(x.min, boil));
    raw.push({ at, kind: 'warn', group: null, remind: x.key, text: `${at === 0 ? 'Start of the boil' : `${round(boil - at, 0)} minutes left in the boil`}: ${x.label}. ${x.text}` });
  }
  raw.sort((a, b) => a.at - b.at || (a.kind === 'drop' ? -1 : 1));
  const alerts = [], conflicts = [];
  for (const a of raw) {
    const last = alerts[alerts.length - 1];
    if (last && a.at - last.at <= merge) {
      last.parts.push(a); last.kind = last.parts.some(p => p.kind === 'drop') ? 'drop' : 'warn';
      conflicts.push({ at: last.at, text: `${a.remind ? 'Reminder' : a.kind === 'drop' ? 'Drop' : 'Warning'} for ${a.remind ? BREW_REMINDERS.find(x => x.key === a.remind)?.label ?? a.remind : a.group ? 'Hop Group ' + a.group : a.post ? 'the Post Boil hops' : 'hops'} at ${round(a.at, 1)} min lands with ${last.parts.length > 2 ? 'other alerts' : (last.parts[0].kind === 'drop' ? 'a drop' : 'a warning')} at ${round(last.at, 1)} min: one alert has both` });
    } else alerts.push({ at: a.at, kind: a.kind, parts: [a] });
  }
  for (const a of alerts) {
    a.parts.sort((x, y) => (x.kind === 'drop' ? 0 : 1) - (y.kind === 'drop' ? 0 : 1));     // what goes in now first, then what to get ready
    a.text = a.parts.map(p => p.text).join('\n'); a.speak = a.parts.map(p => p.text).join('. Also, ').replace(/\n/g, '. '); a.left = boil - a.at;
    a.audio = `Audio/Hops/${audioName(a.at, a.speak)}`;     // a voice file of its own words, when one is put there (media/Audio/Hops)
  }
  // each hop line's Boil Group (the Hop N Boil Group box): its group number, or null when it is not a Boil or Whirlpool hop
  const hopGroups = hopKey.map(k => groups.get(k).group ?? null);
  // the alerts a Process sends with hop_alert "<which>" (Rule 17.20), when the brew gets there: they have no boil minute
  const sent = (which, kind, text, extra) => ({ which, kind, at: null, left: null, text, speak: text, audio: `Audio/Hops/${audioName(0, which + ' ' + text)}`, ...extra });
  // the Pre Boil alerts are for All Grain (Level 4) only (OakBarn Brewery, 2026-11-23: "These will only be for all grain Brewers as the
  // other lower levels have none")
  const of = (...phases) => list.filter(g => phases.includes(g.phase)), allGrain = recipeLevel(r) === 4, pre = allGrain ? of('mash', 'first wort') : [];
  const processAlerts = [
    ...(pre.length ? [sent('Pre Boil', 'warn', `The Strike Water is at Strike. Get the Pre Boil hops ready: ${pre.map(g => `${g.label}: ${g.what}`).join('; ')}`)] : []),
    ...(allGrain ? of('mash') : []).map(g => sent('Mash', 'drop', `The Mash Timer has started. Add the Top of Mash hops now: ${g.what}`)),
    ...(allGrain ? of('first wort') : []).map(g => sent('1st Wort', 'drop', `The First Run is about to start. Add the 1st Wort hops to the kettle now: ${g.what}`)),
    ...list.filter(g => g.stand).map(g => sent(`Hop Stand ${g.standLabel}`, 'drop',
      `Hop Stand ${g.standLabel}: the wort is at ${standTemp({ tempC: g.tempC })}. Add the Hop Stand ${g.standLabel} hops now: ${g.what}. Cooling water off for ${g.standMin} minutes.`, { stand: g.stand, group: g.group })),
    ...(of('secondary', 'dry hop').length ? [sent('Fermenter', 'drop', `The Fermentors are filled. Set a reminder on your phone for the Fermentor hops: ${of('secondary', 'dry hop').map(g => `${g.label}: ${g.what}`).join('; ')}.`)] : []),
  ];
  // how each alert sounds and looks (Rule 17.5): Browser Voice ticked unless the Recipe says not, Audio File (its own voice file) only when ticked
  for (const a of [...alerts, ...processAlerts]) { const k = r.alertSounds?.[a.audio.split('/').pop()]; a.voice = k?.voice !== false; a.file = k?.file === true; a.sound = k?.sound || ''; a.picture = k?.picture || ''; }
  return { boilTime: boil, warnMinutes: warn, groups: list, alerts, conflicts, hopGroups, processAlerts };
}
// the voice file name of an alert: its minute and a short code of its words, so a changed alert needs a new file
export function audioName(at, text) {
  let h = 5381; for (const c of String(text)) h = (h * 33 + c.codePointAt(0)) >>> 0;
  return `Hop_Alert_${String(Math.round(at)).padStart(3, '0')}min_${h.toString(36)}.mp3`;
}
export function fmtW(kg, unit) {
  const v = kgTo(kg, unit);
  return `${round(v, unit === 'g' ? 0 : unit === 'oz' ? 2 : 3)} ${unit}`;
}

// ---- Water Profile (lib/profiles.js keeps them): the minerals in ppm
export const WATER_IONS = [['ca', 'Calcium (Ca)'], ['mg', 'Magnesium (Mg)'], ['na', 'Sodium (Na)'], ['so4', 'Sulfate (SO4)'], ['cl', 'Chloride (Cl)'], ['hco3', 'Bicarbonate (HCO3)']];
// the water after cutting it with distilled water: every mineral goes down by the same share
export function blendWater(w = {}) {
  const keep = 1 - Math.min(Math.max(+w.distilledPct || 0, 0), 100) / 100, out = {};
  for (const [k] of WATER_IONS) out[k] = Math.round((+w[k] || 0) * keep * 10) / 10;
  out.so4cl = out.cl ? Math.round(out.so4 / out.cl * 100) / 100 : null;
  return out;
}


// ---- Skynet_Fields (Fritz, 2026-10-31: "all fields on a Recipe Tab or Daughter Tab is a Skynet_Field"). Each box on the
// Recipe tab has a fixed Skynet name (skn_rcp_), the same names the Brew Process reads (lib/brewprocess.js). A Skynet name is
// never changed by the user (Rule 3.11). [name, what it is, how to read it from a Recipe in the panel's display units]
export const RECIPE_FIELDS = [
  ['skn_rcp_Name', 'Beer Name', r => r.name ?? ''],
  ['skn_rcp_Style', 'Style', r => r.style ?? ''],
  ['skn_rcp_Level', 'Recipe Level: 1 Can Kit, 2 Extract, 3 Partial Grain, 4 All Grain', r => recipeLevel(r)],
  ['skn_rcp_Batch_Volume', 'Brew Length (batch size into the fermentor)', (r, u) => lTo(r.volumes?.batchLiters, u.volumeUnit)],
  ['skn_rcp_Total_Grain_Weight', 'Grain Wt. (calculated)', (r, u) => kgTo(r.grainKg, u.grainUnit)],
  ['skn_rcp_Grain_Total_Only', 'Grain tab: Total Grain Weight ticked, one weight for all the grains', r => grainTotalOn(r)],
  ['skn_rcp_Grain_Total_Typed', 'Grain tab: the Total Grain Weight typed when it is ticked', (r, u) => kgTo(r.grainTotalKg, u.grainUnit)],
  ['skn_rcp_Fermentable_Total_Only', 'Fermentable tab: Total Fermentable Weight ticked, one weight for all the other fermentables', r => fermTotalOn(r)],
  ['skn_rcp_Fermentable_Total_Typed', 'Fermentable tab: the Total Fermentable Weight typed when it is ticked', (r, u) => kgTo(r.fermTotalKg, u.grainUnit)],
  ['skn_rcp_First_Mash_Temp', '1st Mash (calculated)', (r, u) => cTo(r.firstMashC, u.tempUnit)],
  ['skn_rcp_IBU', 'IBU (calculated)', r => r.ibuCalc],
  ['skn_rcp_Expected_Gravity', 'Expected Gravity (calculated: 1 + the gravity points of every grain and fermentable / 1000)', r => r.expectedSG],
  ['skn_rcp_Strike_Volume', 'Strike Volume', (r, u) => lTo(r.strikeLiters, u.volumeUnit)],
  ['skn_rcp_Strike_Temp', 'Strike Temperature', (r, u) => cTo(r.strikeTempC, u.tempUnit)],
  ['skn_rcp_Grain_Temp', 'Grain Temperature', (r, u) => cTo(r.grainTempC, u.tempUnit)],
  ['skn_rcp_Sparge_Volume', 'Sparge Volume (0 with No Sparge)', (r, u) => r.spargeType === 'none' ? 0 : lTo(r.spargeLiters, u.volumeUnit)],
  ['skn_rcp_Sparge_Type', 'Sparge Type (batch, fly, none)', r => r.spargeType ?? ''],
  ['skn_rcp_Sparge_Minutes', 'Sparge Minutes', r => r.spargeMinutes],
  ['skn_rcp_Sparge_Temp', 'Sparge Temperature', (r, u) => cTo(r.spargeTempC, u.tempUnit)],
  ['skn_rcp_Boil_Volume', 'PreBoil Volume', (r, u) => lTo(r.volumes?.boilLiters, u.volumeUnit)],
  ['skn_rcp_Boil_Minutes', 'Boil Minutes', r => r.boilTime],
  // No Boil (OakBarn Brewery, 2026-12-08: "So No Boil which would be No Boil Kits, Some Recipe or Mead, but would come from the recipe";
  // "So we likely need a no Boil { Check Box} in the recipe"): a Tick Box on any Recipe. The Skynet Process Templates branch on it and on
  // skn_rcp_Level (Rule 16.1)
  ['skn_rcp_No_Boil', 'No Boil (a No Boil kit, a Mead or any Recipe with no boil: no Mash, Boil or Chill on Brew Day)', r => isNoBoil(r)],
  ['skn_rcp_Low_Oxygen', 'Low Oxygen (a mash Recipe brewed Low Oxygen: underlet or a gentle dough-in, no splashing)', r => isLowOxygen(r)],
  // No Boil: the water and the sanitizer picked at Pre Brew (Rule 17.33), the words each gives, and the water's boil minutes and cool-to
  ['skn_rcp_No_Boil_Water', 'No Boil: the water (now, ahead, ro, bottled, tap, own)', r => noBoilWater(r)],
  ['skn_rcp_No_Boil_Water_Text', 'No Boil: what to do with the water', r => noBoilWaterText(r)],
  ['skn_rcp_No_Boil_Water_Boil', 'No Boil: Skynet boils the water (true: boiled now, or tap water with a Campden tablet)', r => noBoilWaterBoiled(r)],
  ['skn_rcp_No_Boil_Sanitizer', 'No Boil: the sanitizer (norinse, iodophor, hot, own)', r => noBoilSanitizer(r)],
  ['skn_rcp_No_Boil_Sanitizer_Text', 'No Boil: how to sanitize', r => noBoilSanitizerText(r)],
  ['skn_rcp_Water_Boil_Minutes', 'No Boil: boil the water for (minutes)', r => noBoilWaterMin(r)],
  ['skn_rcp_Water_Cool_Temp', 'No Boil: cool the water to', (r, u) => cTo(noBoilCoolC(r), u.tempUnit)],
  // No Boil mixing (OakBarn Brewery, 2027-01-01): the mixing water's temperature, cooled to before the fermentor, the sugars, a liquid extract
  ['skn_rcp_Mix_Temp', 'No Boil: heat the mixing water to (the kit goes in)', (r, u) => cTo(noBoilMixC(r), u.tempUnit)],
  ['skn_rcp_Pour_Temp', 'No Boil: cool the mix to this before it goes into the fermentor', (r, u) => u.tempUnit === 'F' ? 130 : NO_BOIL_POUR_C],
  ['skn_rcp_Sugars', 'The Recipe\'s sugars, amount and name ("" = none)', (r, u) => recipeSugarsText(r, u)],
  ['skn_rcp_Extract_Liquid', 'The Recipe has a liquid extract (true or false)', r => hasLiquidExtract(r)],
  ['skn_rcp_Prefill_Volume', 'Fermentor: water in first, before the wort (0 = none)', (r, u) => lTo(r.interview?.prefillL, u.volumeUnit) ?? 0],
  ['skn_rcp_Whirlpool_Minutes', 'Whirlpool Minutes', r => r.whirlpoolMinutes],
  ['skn_rcp_Boil_Profile', 'Boil Profile (its id)', r => r.boilProfile ?? ''],
  // the three Hop Stands: the Recipe's own numbers here (the Brain fills in the rest from the Boil Profile and Default settings)
  ...[['High', 'High'], ['Middle', 'Middle'], ['Low', 'Low']].flatMap(([k, l]) => [[`skn_rcp_Hop_Stand_${k}_Temp`, `Hop Stand ${l} temperature`, (r, u) => cTo(r.hopStands?.[k]?.tempC, u.tempUnit)],
    [`skn_rcp_Hop_Stand_${k}_Minutes`, `Hop Stand ${l} minutes`, r => r.hopStands?.[k]?.min]]),
  ['skn_rcp_Pitch_Temp', 'Pitch At', (r, u) => cTo(r.pitchTempC, u.tempUnit)],
  ['skn_rcp_Grain_Ratio', 'Grain Ratio', (r, u) => ratioTo(r.waterToGrain, u.ratioUnit)],
  // Daughter Tabs (their own fields come when Fritz sends each layout)
  ['skn_rcp_Water_Profile', 'Waters: the Water Profile (its id)', r => r.waterProfile ?? ''],
  ['skn_rcp_Water_Target', 'Waters: the Target water (its id)', r => r.waterTarget ?? ''],
  ['skn_rcp_Mash_Profile', 'MASH: the Mash Profile (its id; empty = the mash from the recipe file)', r => r.mashProfile ?? ''],
];
// Waters tab: the Water Profile's minerals after the distilled cut (ppm). The Brew Process fills them from the profile
// (lib/brewprocess.js recipeValues); a Recipe alone does not hold them.
export const WATER_FIELDS = [...WATER_IONS.map(([k, t]) => [`skn_rcp_Water_${k === 'so4' ? 'SO4' : k === 'hco3' ? 'HCO3' : k[0].toUpperCase() + k.slice(1)}`, `Waters: ${t}, ppm after the distilled cut`, k]),
  ['skn_rcp_Water_Distilled_Pct', 'Waters: % distilled or RO water', 'distilledPct'], ['skn_rcp_Water_SO4_Cl', 'Waters: sulfate to chloride ratio', 'so4cl'], ['skn_rcp_Water_PH', 'Waters: pH', 'ph']];
// The Target water (OakBarn Brewery, 2026-12-19: "need to create a Water Profile Template (can be many and a way to choose a Template or
// just do it here (and a possible way to save as a Template for future use)"; "Water not mandatory"). The water the beer should be
// brewed with: a Water Profile (a Skynet Template or your own), or the Recipe's own numbers typed on the Waters tab, or none. Your
// water (waterProfile) stays the water you have. r.waterTarget: '' Tap Water (the start: OakBarn Brewery, 2026-12-20, "Tap Water becomes
// 11 and the default"), 'own' the Recipe's own (r.targetWater), else a profile id.
export const WATER_OWN = 'own';
export const WATER_TARGET_FIELDS = [...WATER_IONS.map(([k, t]) => [`skn_rcp_Target_${k === 'so4' ? 'SO4' : k === 'hco3' ? 'HCO3' : k[0].toUpperCase() + k.slice(1)}`, `Waters: Target ${t}, ppm`, k]),
  ['skn_rcp_Target_SO4_Cl', 'Waters: Target sulfate to chloride ratio', 'so4cl']];
// the Target's numbers (ppm), or null when there is none (no Tap Water profile). list: the Water Profiles
export function targetWater(r, list = []) {
  const t = r?.waterTarget ?? '';
  const w = t === WATER_OWN ? r.targetWater : t ? list.find(x => x.id === t) : list.find(x => x.tap);
  if (!w) return null;
  const out = {}; for (const [k] of WATER_IONS) out[k] = Math.round((+w[k] || 0) * 10) / 10;
  out.so4cl = out.cl ? Math.round(out.so4 / out.cl * 100) / 100 : null;
  return out;
}
export function targetFieldValues(t) { return Object.fromEntries(WATER_TARGET_FIELDS.map(([k, , key]) => [k, t ? t[key] ?? 0 : 0])); }
// the values of WATER_FIELDS from a Water Profile (null: none picked)
export function waterFieldValues(wp) {
  const b = wp ? { ...blendWater(wp), distilledPct: +wp.distilledPct || 0, ph: wp.ph ?? null } : {};
  return Object.fromEntries(WATER_FIELDS.map(([k, , key]) => [k, wp ? b[key] ?? 0 : 0]));
}
// MASH tab lines: skn_rcp_Mash_Step_N_Name, _Temp, _Time (filled by the Brew Process from the Mash Profile or the recipe's mash)
const MASH_STEP_FIELD = /^skn_rcp_Mash_Step_(\d+)_(Name|Temp|Time)$/;
// The Hops tab: one set of Skynet_Fields for each hop line, N = the line number (skn_rcp_Hop_1_Name, skn_rcp_Hop_2_Name ...), so there
// is no limit on the hops. [the end of the name, what it is, how to read it (r, hop, display units, the hop schedule, line index)]
function r_h_stand(r, h) { return h.use === 'whirlpool' ? standOf(h, hopStands(r)) : ''; }
export const HOP_FIELDS = [
  ['Name', 'Hop N: the hop', (r, h) => h.name ?? ''],
  ['Amount', 'Hop N: the amount in the recipe, in its Measurement (oz or g)', (r, h, u) => kgTo(h.kg, hopUnitOf(h, u))],
  ['Measurement', 'Hop N: oz or g, the hop line\'s own unit', (r, h, u) => hopUnitOf(h, u)],
  ['AA_Recipe', 'Hop N: AAU % of the recipe', (r, h) => h.alpha],
  ['AA_Actual', 'Hop N: AAU % Actual, of the hops on hand (must be above 0)', (r, h) => h.alphaActual],
  ['Calc_Amount', 'Hop N: Calc oz (or g), the amount to use with the Actual AAU, in its Measurement', (r, h, u) => kgTo(hopKgToUse(h), hopUnitOf(h, u))],
  ['Use', 'Hop N: Boil, Mash, 1st Wort, Secondary, Dry Hop or Whirlpool', (r, h) => HOP_USES[h.use] ? h.use : 'boil'],
  ['Min', 'Hop N Min: boil minutes (Whirlpool: whirlpool minutes)', (r, h) => h.use === 'boil' || h.use === 'whirlpool' || !HOP_USES[h.use] ? n(h.time) : 0],
  ['Drop', 'Hop N Drop: minutes into the boil when it goes in', (r, h) => h.use === 'boil' || !HOP_USES[h.use] ? Math.max(0, (n(r.boilTime) || RECIPE_DEFAULTS.boilTime) - Math.min(n(h.time), n(r.boilTime) || RECIPE_DEFAULTS.boilTime)) : 0],
  ['IBU', 'Hop N IBU', (r, h) => hopIbu(r, h)],
  ['Boil_Group', 'Hop N Boil Group (0 = not a Boil Hop)', (r, h, u, sch, i) => sch.hopGroups[i] ?? 0],
  ['Days', 'Hop N: Secondary or Dry Hop days', (r, h) => h.use === 'secondary' || h.use === 'dry hop' ? n(h.dryDays) : 0],
  ['Date', 'Hop N: Secondary or Dry Hop date (YYYY-MM-DD)', (r, h) => h.use === 'secondary' || h.use === 'dry hop' ? h.date ?? '' : ''],
  ['Hop_Stand', 'Hop N: its Hop Stand (High, Middle or Low; empty = not a Whirlpool hop, or no stand picked yet)', r_h_stand],
  ['Whirlpool_Temp', 'Hop N: Whirlpool temperature (its Hop Stand\'s)', (r, h, u) => { const st = h.use === 'whirlpool' ? hopStands(r).find(s => s.key === r_h_stand(r, h)) : null; return st && st.tempC !== null ? cTo(st.tempC, u.tempUnit) : 0; }],
  ['Hop_Rocket', 'Hop N: Whirlpool through the Hop Rocket (true or false)', (r, h) => h.use === 'whirlpool' && !!h.hopRocket],
];
export const HOP_FIELD = /^skn_rcp_Hop_(\d+)_([A-Za-z_]+)$/;
// The Grain tab and the Fermentable tab: skn_rcp_Grain_N_... and skn_rcp_Fermentable_N_..., N = the line number on that tab
export const GRAIN_FIELDS = [
  ['Name', 'Grain N: the grain', f => f.name ?? ''],
  ['Amount', 'Grain N: the amount (lb or kg)', (f, u) => kgTo(f.kg, u.grainUnit)],
  ['Potential', 'Grain N: Potential (yield %)', f => f.yieldPct],
  ['SRM', 'Grain N: color in SRM', f => f.color],
  ['PPG_SG', 'Grain N: PPG>SG, its gravity points', (f, u, r, eff) => gravityPoints(f, r, eff)],
];
export const FERMENTABLE_FIELDS = [
  ['Name', 'Fermentable N: the fermentable', f => f.name ?? ''],
  ['Type', 'Fermentable N: Adjunct, Extract, Dry Extract, Sugar, Fruit, Juice or Other', f => f.type || 'other'],
  ['Amount', 'Fermentable N: the amount, in its Measurement', (f, u) => kgTo(f.kg, FERM_MEASURES[f.unit] ? f.unit : u.grainUnit)],
  ['Measurement', 'Fermentable N: lb, oz, kg or g', (f, u) => FERM_MEASURES[f.unit] ? f.unit : u.grainUnit],
  ['Potential', 'Fermentable N: Potential (yield %)', f => f.yieldPct],
  ['SRM', 'Fermentable N: color in SRM', f => f.color],
  ['PPG_SG', 'Fermentable N: PPG>SG, its gravity points', (f, u, r, eff) => gravityPoints(f, r, eff)],
  ['After_Boil', 'Fermentable N: added after the boil (true or false)', f => AFTER_BOIL_TYPES.includes(f.type) && !!f.addAfterBoil],
  ['Add_At', 'Fermentable N: Add at, minutes left in the boil (empty: at the start of the boil)', f => lateMinOf(f) ?? ''],
];
export const ADJUNCT_FIELDS = [
  ['Name', 'Adjunct N: the adjunct (Whirlfloc, yeast nutrient, gypsum ...)', m => m.name ?? ''],
  ['Amount', 'Adjunct N: the amount, in its Measurement', m => m.amount],
  ['Measurement', 'Adjunct N: g, oz, tsp, items ...', m => m.unit ?? ''],
  ['Type', 'Adjunct N: Spice, Fining, Water Agent, Herb, Flavor or Other', m => m.type ?? ''],
  ['Use', 'Adjunct N: Boil, Mash, Primary, Secondary or Bottling', m => m.use ?? ''],
  ['Time', 'Adjunct N: how long (Boil: minutes left in the boil when it goes in)', m => m.time],
  ['Time_Unit', 'Adjunct N: min, hr, day or week', m => m.timeUnit || 'min'],
];
// The Yeast lines (Rule 17.18): skn_rcp_Yeast_N_Name, _Amount, _Measurement (Packs, g, oz or ml). skn_rcp_Yeast_Name stays the first yeast.
export const YEAST_FIELDS = [
  ['Name', 'Yeast N: the yeast', y => y.name ?? ''],
  ['Form', 'Yeast N: Dry, Liquid, Slurry or Culture', y => y.form ?? ''],
  ['Amount', 'Yeast N: the amount, in its Measurement', y => n(y.amount ?? 1)],
  ['Measurement', 'Yeast N: Packs, g, oz or ml', y => yeastUnitOf(y)],
  ['Attenuation', 'Yeast N: Attenuation %', y => y.attenuation ?? 0],
  ['Min_Temp', 'Yeast N: lowest fermenting temperature', (y, u) => cTo(y.minTempC, u.tempUnit) ?? 0],
  ['Max_Temp', 'Yeast N: highest fermenting temperature', (y, u) => cTo(y.maxTempC, u.tempUnit) ?? 0],
  ['Lab', 'Yeast N: the lab (Fermentis, Wyeast ...)', y => y.lab ?? ''],
  ['Product_ID', 'Yeast N: the lab\'s Product ID (US-05, 1056 ...)', y => y.productId ?? ''],
  ['Type', 'Yeast N: Ale, Lager, Wheat, Wine or Champagne', y => y.type ?? ''],
  ['Flocculation', 'Yeast N: Low, Medium, High or Very High', y => y.flocculation ?? ''],
  ['Starter', 'Yeast N: a yeast starter (true or false)', y => !!y.starter],
  ['Starter_Size', 'Yeast N: the starter size (gal or L)', (y, u) => y.starter ? lTo(y.starterL, u.volumeUnit) ?? 0 : 0],
  ['Times_Cultured', 'Yeast N: times cultured', y => y.timesCultured ?? 0],
  ['Mfg_Date', 'Yeast N: manufacture date (YYYY-MM-DD)', y => y.mfgDate ?? ''],
  ['Notes', 'Yeast N: notes', y => y.notes ?? ''],
];
const LINE_FIELD = /^skn_rcp_(Grain|Fermentable|Adjunct|Yeast)_(\d+)_([A-Za-z_]+)$/;
const LINE_LISTS = { grain: () => GRAIN_FIELDS, fermentable: () => FERMENTABLE_FIELDS, adjunct: () => ADJUNCT_FIELDS, yeast: () => YEAST_FIELDS };
const GRAIN_COUNT = ['skn_rcp_Grain_Count', 'Grain tab: how many grain lines', r => (r.ingredients?.fermentables || []).filter(isGrain).length];
// a line field (any case) of the Hops, Grain or Fermentable tab: its empty value (a line past the Count reads as this), else undefined
export function lineFieldEmpty(name) {
  const s = String(name), h = new RegExp(HOP_FIELD.source, 'i').exec(s), g = new RegExp(LINE_FIELD.source, 'i').exec(s);
  const end = h ? HOP_FIELDS.find(x => x[0].toLowerCase() === h[2].toLowerCase())?.[0]
    : g ? LINE_LISTS[g[1].toLowerCase()]().find(x => x[0].toLowerCase() === g[3].toLowerCase())?.[0] : undefined;
  if (!end) return /^skn_rcp_(Hop|Grain|Fermentable|Adjunct|Yeast)_Count$/i.test(s) ? 0 : undefined;
  return ['Name', 'Use', 'Date', 'Type', 'Measurement', 'Time_Unit', 'Form', 'Lab', 'Product_ID', 'Flocculation', 'Mfg_Date', 'Notes'].includes(end) ? '' : ['Hop_Rocket', 'After_Boil', 'Starter'].includes(end) ? false : 0;
}
const FERM_COUNT = ['skn_rcp_Fermentable_Count', 'Fermentable tab: how many lines', r => (r.ingredients?.fermentables || []).filter(f => !isGrain(f)).length];
const ADJ_COUNT = ['skn_rcp_Adjunct_Count', 'Adjuncts tab: how many lines', r => (r.ingredients?.miscs || []).length];
const YEAST_COUNT = ['skn_rcp_Yeast_Count', 'Yeast tab: how many yeast lines', r => (r.ingredients?.yeasts || []).length];
export const hopFieldName = (line, end) => `skn_rcp_Hop_${line}_${end}`;
const HOP_COUNT = ['skn_rcp_Hop_Count', 'Hops tab: how many hop lines', r => (r.ingredients?.hops || []).length];
// a Skynet_Field by its name: the Recipe tab's, skn_rcp_Hop_Count, or one of a hop line (any line number)
export const recipeField = name => {
  const ms = MASH_STEP_FIELD.exec(name); if (ms) return [name, `MASH: step ${ms[1]} ${ms[2].toLowerCase()}`, () => null];
  const wf = WATER_FIELDS.find(x => x[0] === name); if (wf) return [name, wf[1], () => null];
  const tf = WATER_TARGET_FIELDS.find(x => x[0] === name); if (tf) return [name, tf[1], () => null];
  const sf = SALT_FIELDS.find(x => x[0] === name); if (sf) return [name, sf[1], () => null];
  for (const c of [HOP_COUNT, GRAIN_COUNT, FERM_COUNT, ADJ_COUNT, YEAST_COUNT]) if (name === c[0]) return c;
  const g = LINE_FIELD.exec(name), gf = g && LINE_LISTS[g[1].toLowerCase()]().find(x => x[0] === g[3]);
  if (gf) return [name, gf[1].replace(`${g[1]} N`, `${g[1]} ${g[2]}`), gf[2]];
  const m = HOP_FIELD.exec(name), f = m && HOP_FIELDS.find(x => x[0] === m[2]);
  return f ? [name, f[1].replace('Hop N', `Hop ${m[1]}`), f[2]] : RECIPE_FIELDS.find(x => x[0] === name);
};
// every Skynet_Field of a Recipe, in the units picked on the Default tab (numbers rounded to 2 decimals)
export function recipeFieldValues(r, d = {}) {
  const u = displayUnits(d), out = {};
  const put = (k, v) => { out[k] = typeof v === 'number' ? round(v, 2) : v ?? null; };
  for (const [k, , get] of RECIPE_FIELDS) put(k, r ? get(r, u) : null);
  put(HOP_COUNT[0], r ? HOP_COUNT[2](r) : 0);
  const hops = r?.ingredients?.hops || [], sch = hops.length ? hopSchedule(r, d) : null;
  hops.forEach((h, i) => { for (const [end, , get] of HOP_FIELDS) put(hopFieldName(i + 1, end), get(r, h, u, sch, i) ?? (end === 'Name' || end === 'Date' ? '' : 0)); });
  const ferms = r?.ingredients?.fermentables || [];
  put(GRAIN_COUNT[0], r ? GRAIN_COUNT[2](r) : 0); put(FERM_COUNT[0], r ? FERM_COUNT[2](r) : 0);
  ferms.filter(isGrain).forEach((f, i) => { for (const [end, , get] of GRAIN_FIELDS) put(`skn_rcp_Grain_${i + 1}_${end}`, get(f, u, r, d.eff) ?? (end === 'Name' ? '' : 0)); });
  ferms.filter(f => !isGrain(f)).forEach((f, i) => { for (const [end, , get] of FERMENTABLE_FIELDS) put(`skn_rcp_Fermentable_${i + 1}_${end}`, get(f, u, r, d.eff) ?? (end === 'Name' ? '' : 0)); });
  put(ADJ_COUNT[0], r ? ADJ_COUNT[2](r) : 0);
  (r?.ingredients?.miscs || []).forEach((m, i) => { for (const [end, , get] of ADJUNCT_FIELDS) put(`skn_rcp_Adjunct_${i + 1}_${end}`, get(m) ?? 0); });
  put(YEAST_COUNT[0], r ? YEAST_COUNT[2](r) : 0);
  (r?.ingredients?.yeasts || []).forEach((y, i) => { for (const [end, , get] of YEAST_FIELDS) put(`skn_rcp_Yeast_${i + 1}_${end}`, get(y, u) ?? 0); });
  return out;
}
