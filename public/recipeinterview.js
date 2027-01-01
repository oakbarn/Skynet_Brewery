// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Recipe Interview (Rule 17.22; Skynet_Private Plans 2026-11-23_Brewer_Levels_and_PreBrew_Interview.md section 5.3). OakBarn
// Brewery, 2026-11-26, word for word: "The recipe from northern brewer recipe needs to be turned into an generic interview with the
// questions answered to set up the recipe and Brew Day. I will likely add some questions that are not there." Then: "how much water and
// for how long. Any temperatures. Like the stuff you might get from Beer smith recipe, but have to ask about every thing with an
// interview ... The first question should be do you have a Recipe XML you want to Import. 2 Branches Yes 1: Go to the Import 2 No: Go
// to Interview for Manual Recipe. The question like Is this an Extract Kit: Branch again if Yes for question Pertaining only to and
// Extract Kit>No, All Grain Yes All Grain Interview No: Kombucha, Ginger Beer ... in a DDLB and so on".
//
// THE QUESTIONS ARE DATA: one row per page in RECIPE_QUESTIONS, in the plan's numbers (R1, E1 ... A17, O1 ... F10, B1 ...). To add a
// question, add a row with the next free number of its branch, or a letter (E7a), and point the row before it at it (`next`). Numbers
// are only names and never need renumbering. public/app.js only shows the rows; test/recipeinterview.test.js checks them.
//
// A row:  id      its number;  branch  the words in the steps strip;  ask  the question;  why  the explanation (optional)
//         boxes   [{ k, label, kind, choices?, show? }]: the answers on that page
//         list    { k, cols: [{ k, label, kind, choices? }] }: a table of rows (each extract, each hop ...), ➕ Add another
//         next    the next row's id, or (answers) => id; 'done' ends the interview
//         info    true: an instruction page, no answer (Next goes on)
//         show    (answers, ctx) => false skips the row (it goes on to its `next`)
// Box kinds: text · num · sg (gravity) · pct · temp (°F / °C) · vol (gal / L) · wt (lb / kg) · hopwt (oz / g) · min · days · yesno · pick
// (6 or fewer choices are one-click boxes, more a dropdown, Rule 2.6). Amounts are typed in the brewer's Units and kept metric (Rule
// 2.59). A box whose Recipe field does not exist yet is kept in the Recipe's `interview` part, so no answer is ever lost.
import { toC, toL, toKg, toRatio, cTo, lTo, kgTo, ratioTo, RECIPE_STEP_MAJORS, RECIPE_STEP_WHEN, COMMON_ADJUNCTS, NO_BOIL_WATER, NO_BOIL_SANITIZER } from './recipecalc.js';
import { fermRowsFromInterview, diacetylRows } from './fermschedule.js';
// the Target water pick's Tap Water (the Recipe keeps it as '')
export const WATER_TAP = 'tap';

export const OTHER_BREWS = [['kombucha', 'Kombucha'], ['ginger', 'Ginger Beer'], ['cider', 'Cider'], ['mead', 'Mead'], ['seltzer', 'Hard Seltzer'], ['wine', 'Wine Kit'], ['other', 'Other ...']];
// his list (OakBarn Brewery, 2026-11-29: "2. Extract 3. Extract with Hop Addition 4. Extract with Steeping Grains 5. Extract with Hop
// Addition and Steeping Grain"); '4' is added last so a saved answer keeps its number (Rule: Meaningless Key)
const KIT_KINDS = [['1', 'Can Kit (no hops to add)'], ['2', 'Extract with Hops'], ['4', 'Extract with Steeping Grains'], ['3', 'Extract with Steeping Grains and Hops']];
const WHEN_IN = [['start', 'Start of the boil'], ['late', 'Minutes to end of boil'], ['after', 'After the boil (flame-out)'], ['fermenter', 'Straight into the fermentor (no boil)']];
const HOP_USE = [['boil', 'Boil'], ['first wort', '1st Wort'], ['mash', 'Mash'], ['whirlpool', 'Whirlpool / Aroma'], ['dry hop', 'Dry Hop']];
const CHILL_HOW = [['chiller', 'Chiller (immersion, counterflow or plate)'], ['ice', 'Ice bath'], ['topoff', 'Cold water top off only'], ['none', 'No chill']];
const SPARGE = [['batch', 'Batch'], ['fly', 'Fly'], ['none', 'None']];
const FORMS = [['Dry', 'Dry'], ['Liquid', 'Liquid'], ['Culture', 'SCOBY or culture']];
// Ale or Lager (OakBarn Brewery, 2026-12-28: "so important to know the fermentation Temp and if a Lager or Ale in the Recipe"): a lager
// gets its Diacetyl Rest (Rule 17.29)
const YEAST_KINDS = [['Ale', 'Ale'], ['Lager', 'Lager'], ['Wheat', 'Wheat'], ['Wine', 'Wine'], ['Champagne', 'Champagne']];
const AERATE = [['rock', 'Seal and rock'], ['stone', 'Air stone'], ['oxygen', 'Pure oxygen'], ['none', 'None']];
// K1: [answer key, Adjunct name (COMMON_ADJUNCTS), its unit]
const KIT_FININGS = [['addWhirlfloc', 'Whirlfloc', 'tablets'], ['addIrishMoss', 'Irish Moss', 'tsp'], ['addNutrient', 'Yeast Nutrient', 'tsp']];
const PACKAGE = [['bottle', 'Bottles'], ['keg', 'Keg']];
const EXTRACT_KIND = [['extract', 'Liquid'], ['dry extract', 'Dry']];
// E1a: the units the kit's sheet is in (OakBarn Brewery, 2026-12-19: "Is the Kit Metric Or US. If Metric add the ingrediants in waht the
// recipe says but convert on the same place to what standard the user has ... The Kit should be enterd in what the kit says")
export const KIT_UNITS = [['metric', 'Metric (L, kg, g, °C)'], ['us', 'US (gal, lb, oz, °F)']];
// No Boil (0 minutes): the kind of water and the sanitizer, picked here at Pre Brew or the brewer's own words (Rule 17.33; OakBarn Brewery,
// 2026-12-30: "we will tell the user to choose a method in the Pre Brew or make his own. And what kind of water also in the PreBrew");
// the boil minutes and the cool-to only when the water is boiled now
const nb0 = a => a.boilMin === 0, nbNow = a => nb0(a) && ['now', 'tap'].includes(a.nbWater ?? 'now');
const NB_BOXES = [{ k: 'nbWater', label: 'No Boil: the water', kind: 'pick', choices: NO_BOIL_WATER.map(([k, l]) => [k, l]), show: nb0 },
  { k: 'nbWaterText', label: 'Your own water words', kind: 'text', show: a => nb0(a) && a.nbWater === 'own' },
  { k: 'waterBoilMin', label: 'No Boil: boil the water for', kind: 'min', show: nbNow }, { k: 'waterCoolTemp', label: 'No Boil: cool the water to', kind: 'temp', show: nbNow },
  { k: 'nbSanitizer', label: 'No Boil: sanitize with', kind: 'pick', choices: NO_BOIL_SANITIZER.map(([k, l]) => [k, l]), show: nb0 },
  { k: 'nbSanitizerText', label: 'Your own sanitizing words', kind: 'text', show: a => nb0(a) && a.nbSanitizer === 'own' }];

const isKit = a => a.R2 === true, isGrain = a => a.R2 === false && a.R3 === true, isOther = a => a.R2 === false && a.R3 === false;
const kitKind = a => String(a.E2_kind || '2');
// steeping grains typed on E8 (OakBarn Brewery, 2026-11-29: "In the Extract Interview, add steeping Grains, amount and Time")
const hasSteep = a => (a.steepGrains || []).some(x => String(x?.name ?? '').trim());
const kitHops = a => ['2', '3'].includes(kitKind(a));
// the Units the answers are typed in: a kit's own (E1a), else the brewer's Units
export const entryMetric = (a, metric) => isKit(a) && (a.kitUnits === 'metric' || a.kitUnits === 'us') ? a.kitUnits === 'metric' : !!metric;
const kitLevel = a => kitKind(a) === '1' ? 1 : ['3', '4'].includes(kitKind(a)) || hasSteep(a) ? 3 : 2;

export const RECIPE_QUESTIONS = [
  // ---- the start: Import, or which interview
  { id: 'R1', branch: 'Start', ask: 'Do you have a Recipe file (BeerXML or BeerSmith) to IMPORT?', why: 'Yes: the Recipe tab opens at IMPORT, which reads the whole Recipe from the file. No: Skynet asks about everything, one page at a time.',
    boxes: [{ k: 'R1', kind: 'yesno' }], next: a => a.R1 ? 'import' : 'R2' },
  { id: 'R2', branch: 'Start', ask: 'Is this an Extract Kit?', why: 'A kit of malt extract (liquid or dry), with or without hops or steeping grains.',
    boxes: [{ k: 'R2', kind: 'yesno' }], next: a => a.R2 ? 'E1a' : 'R3' },
  { id: 'R3', branch: 'Start', ask: 'Is this All Grain?', why: 'All the sugar comes from mashed grain.', boxes: [{ k: 'R3', kind: 'yesno' }], next: a => a.R3 ? 'A1' : 'O1' },

  // ---- Branch E: the Extract Kit Interview
  // the first kit question (OakBarn Brewery, 2026-12-19: "And 1st Question Is the Kit in Metric or US")
  { id: 'E1a', branch: 'Extract Kit', ask: 'Is the Kit in Metric or US?', why: 'Type every amount just as the kit\'s sheet says it. Beside each box Skynet shows the same amount in your own Units. The Recipe tab shows it in your Units.',
    boxes: [{ k: 'kitUnits', kind: 'pick', choices: KIT_UNITS }], next: 'E12' },
  { id: 'E1', branch: 'Extract Kit', ask: 'The kit\'s name and style?', boxes: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'style', label: 'Style', kind: 'text' }], next: 'E2' },
  { id: 'E2', branch: 'Extract Kit', ask: 'What kind of kit?', why: 'It sets the Recipe Level: 1 Can Kit, 2 Extract, 3 Partial Grain. Steeping grains make it Level 3.', boxes: [{ k: 'E2_kind', kind: 'pick', choices: KIT_KINDS }], next: 'E3' },
  { id: 'E3', branch: 'Extract Kit', ask: 'How much beer does it make (into the fermentor)?', boxes: [{ k: 'batch', label: 'Batch', kind: 'vol' }], next: 'E4' },
  { id: 'E4', branch: 'Extract Kit', ask: 'The sheet\'s targets?', why: 'Compared with what you measure on Brew Day. Leave empty what the sheet does not say.',
    boxes: [{ k: 'og', label: 'OG', kind: 'sg' }, { k: 'fg', label: 'FG', kind: 'sg' }, { k: 'ibu', label: 'IBU', kind: 'num' }, { k: 'abv', label: 'ABV %', kind: 'pct' }], next: 'E4a' },
  // an instruction page, no answer (Rule 17.23; OakBarn Brewery, 2026-11-29: "xml does not have field for late additions, splitting for
  // different hop time, but Skynet does. Just follow the recipe in the Interview")
  { id: 'E4a', branch: 'Extract Kit', info: true, ask: 'Follow your recipe sheet for the extract.',
    why: 'A recipe file (BeerSmith or BeerXML) has no time for an extract added late, and can not split one extract into parts added at different times. Skynet can. On the next page give each part of the extract its own line, with when it goes in, just as the sheet says.', next: 'E5' },
  { id: 'E5', branch: 'Extract Kit', ask: 'Each extract: name, liquid or dry, amount, and when it goes in?', why: 'Some kits add part of the extract late, a number of minutes before the end of the boil.',
    list: { k: 'extracts', cols: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'form', label: 'Liquid or dry', kind: 'pick', choices: EXTRACT_KIND }, { k: 'amt', label: 'Amount', kind: 'wt' },
      { k: 'when', label: 'When', kind: 'pick', choices: WHEN_IN }, { k: 'min', label: 'Minutes to end of boil', kind: 'min' }] }, next: 'E7' },
  { id: 'E7', branch: 'Extract Kit', ask: 'Does the kit need sugar you buy? Which, and how much?', why: 'For example 1 kg of Dextrose (corn sugar). It goes on the PreBrew shopping list.',
    list: { k: 'sugars', cols: [{ k: 'name', label: 'Sugar', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'wt' }] }, next: 'E8' },
  { id: 'E8', branch: 'Extract Kit', ask: 'Each steeping grain: its amount and how long it steeps?', why: 'Leave it empty when the kit has no steeping grains.', show: a => kitKind(a) !== '1',
    list: { k: 'steepGrains', cols: [{ k: 'name', label: 'Grain', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'wt' }, { k: 'min', label: 'Steep for', kind: 'min' }] }, next: 'E9' },
  { id: 'E9', branch: 'Extract Kit', ask: 'The steep: how much water, how hot, how long? The bag rinsed with how much water, how hot?', show: a => kitLevel(a) === 3,
    boxes: [{ k: 'steepVol', label: 'Steep water', kind: 'vol' }, { k: 'steepTemp', label: 'Steep at', kind: 'temp' }, { k: 'steepMin', label: 'Steep for', kind: 'min' },
      { k: 'rinseVol', label: 'Rinse water', kind: 'vol' }, { k: 'rinseTemp', label: 'Rinse at', kind: 'temp' }], next: 'E11' },
  // after E12 (OakBarn Brewery, 2026-12-19: "First Volume to heat or Start with (no Boil)")
  { id: 'E10', branch: 'Extract Kit', ask: 'How much water goes in the kettle: the water to heat (or, with No Boil, to start with)?', boxes: [{ k: 'boilVol', label: 'Kettle water', kind: 'vol' }], next: 'E1' },
  { id: 'E11', branch: 'Extract Kit', ask: 'Heat it to what temperature before the extract goes in? Off the heat while stirring it in?', why: 'Extract stirred into boiling water on the heat can scorch on the bottom.',
    boxes: [{ k: 'extractAddTemp', label: 'Heat to', kind: 'temp' }, { k: 'offHeat', label: 'Off the heat to stir in', kind: 'yesno' }], next: a => kitHops(a) ? 'E13' : 'K1' },
  // second, right after the kit's units (OakBarn Brewery, 2026-12-19: "Next if Boil : length of Boil"); then E10, then E1 on as before
  { id: 'E12', branch: 'Extract Kit', ask: 'Boil: how many minutes? (0 = No Boil)', why: 'With No Boil the water is still boiled and cooled for sanitation: for how many minutes, and cooled to what temperature?',
    boxes: [{ k: 'boilMin', label: 'Boil', kind: 'min' }, ...NB_BOXES],
    next: 'E10' },
  { id: 'E13', branch: 'Extract Kit', ask: 'Each hop: name, amount, AAU % on the sheet, use and minutes before the end?', show: a => kitHops(a), next: 'E14',
    list: { k: 'hops', cols: [{ k: 'name', label: 'Hop', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'hopwt' }, { k: 'aa', label: 'AAU %', kind: 'pct' }, { k: 'use', label: 'Use', kind: 'pick', choices: HOP_USE }, { k: 'min', label: 'Minutes', kind: 'min' }] } },
  { id: 'E14', branch: 'Extract Kit', ask: 'Flame-out or whirlpool hops: at what temperature, for how many minutes?', show: a => kitHops(a),
    boxes: [{ k: 'wpTemp', label: 'Whirlpool at', kind: 'temp' }, { k: 'wpMin', label: 'For', kind: 'min' }], next: 'K1' },
  // OakBarn Brewery, 2026-11-29: "And while it is not provided, adding Whirl floc, Irish Moss or Yeast Nutrients to an Extract recipe?":
  // then "That should be in the standard process not just extract": one page for the Extract Kit and the All Grain branches (K1).
  // A Yes for each (tick choices, no follow-up page); each goes in as a Boil Adjunct, so the Boil gives it an alert like a hop
  { id: 'K1', branch: 'Boil Additions', ask: 'Not in most kits: add Whirlfloc, Irish Moss or Yeast Nutrient to the boil?', why: 'Whirlfloc or Irish Moss helps the beer clear; Yeast Nutrient helps the yeast. Each gets an alert in the boil at its minutes left.',
    boxes: KIT_FININGS.flatMap(([k, label, unit]) => [{ k, label, kind: 'yesno' }, { k: k + 'Amt', label: `${label}: how many ${unit}`, kind: 'num', show: a => a[k] === true }, { k: k + 'Min', label: `${label}: minutes left in the boil`, kind: 'min', show: a => a[k] === true }]), next: a => isKit(a) ? 'E15' : 'A16' },
  { id: 'E15', branch: 'Extract Kit', ask: 'Anything else in the boil (spices, other finings)? How much, how many minutes before the end?',
    list: { k: 'adds', cols: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'amount', label: 'Amount', kind: 'num' }, { k: 'unit', label: 'Unit (g, tsp, tablet ...)', kind: 'text' }, { k: 'min', label: 'Minutes', kind: 'min' }] }, next: 'E16' },
  { id: 'E16', branch: 'Extract Kit', ask: 'Chill: to what temperature, and how?', boxes: [{ k: 'chillTemp', label: 'Chill to', kind: 'temp' }, { k: 'chillHow', label: 'How', kind: 'pick', choices: CHILL_HOW }], next: 'E17' },
  { id: 'E17', branch: 'Extract Kit', ask: 'Fermentor: how much cold water goes in first, and how cold is the top off water?', why: 'Skynet tops off to the batch size.',
    boxes: [{ k: 'prefillVol', label: 'Water in first', kind: 'vol' }, { k: 'topoffTemp', label: 'Top off water at', kind: 'temp' }], next: 'F1' },

  // ---- Branch A: the All Grain Interview (the boxes a BeerSmith file carries)
  { id: 'A1', branch: 'All Grain', ask: 'Name and style?', boxes: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'style', label: 'Style', kind: 'text' }], next: 'A2' },
  { id: 'A2', branch: 'All Grain', ask: 'Batch size into the fermentor, and the targets?',
    boxes: [{ k: 'batch', label: 'Batch', kind: 'vol' }, { k: 'og', label: 'OG', kind: 'sg' }, { k: 'fg', label: 'FG', kind: 'sg' }, { k: 'ibu', label: 'IBU', kind: 'num' }, { k: 'color', label: 'Color (SRM)', kind: 'num' }], next: 'A3' },
  { id: 'A3', branch: 'All Grain', ask: 'Is the grain milled already, or milled on Brew Day?', show: (a, ctx) => ctx?.brewerType === 'allgrainmill',
    boxes: [{ k: 'grainMilled', kind: 'pick', choices: [['yes', 'Milled already'], ['brewday', 'Milled on Brew Day']] }], next: 'A4' },
  { id: 'A4', branch: 'All Grain', ask: 'Each grain: name, weight, color, potential?',
    list: { k: 'grains', cols: [{ k: 'name', label: 'Grain', kind: 'text' }, { k: 'amt', label: 'Weight', kind: 'wt' }, { k: 'color', label: 'Color (SRM)', kind: 'num' }, { k: 'yield', label: 'Potential (yield %)', kind: 'pct' }] }, next: 'A5' },
  { id: 'A5', branch: 'All Grain', ask: 'The grain\'s temperature (the room it sits in)?', boxes: [{ k: 'grainTemp', label: 'Grain at', kind: 'temp' }], next: 'A6' },
  { id: 'A6', branch: 'All Grain', ask: 'Mash: each step, its temperature and minutes?', why: 'One row for a single infusion; one row per rest for a step mash.',
    list: { k: 'mashSteps', cols: [{ k: 'name', label: 'Step', kind: 'text' }, { k: 'temp', label: 'At', kind: 'temp' }, { k: 'min', label: 'Minutes', kind: 'min' }, { k: 'how', label: 'How', kind: 'pick', choices: [['infusion', 'Infusion'], ['direct', 'Direct heat'], ['recirc', 'Recirculation']] }] }, next: 'A7' },
  { id: 'A7', branch: 'All Grain', ask: 'Water to grain ratio?', boxes: [{ k: 'w2g', label: 'Ratio', kind: 'ratio' }], next: 'A8' },
  { id: 'A8', branch: 'All Grain', ask: 'Strike: how much water, at what temperature?', why: 'Leave them empty and Calculate on the Recipe tab works them out from the grain, its temperature and the ratio.',
    boxes: [{ k: 'strikeVol', label: 'Strike water', kind: 'vol' }, { k: 'strikeTemp', label: 'Strike at', kind: 'temp' }], next: 'A9' },
  { id: 'A9', branch: 'All Grain', ask: 'Mash out: yes or no; at what temperature, for how long?',
    boxes: [{ k: 'mashOut', label: 'Mash out', kind: 'yesno' }, { k: 'mashOutTemp', label: 'At', kind: 'temp', show: a => a.mashOut === true }, { k: 'mashOutMin', label: 'For', kind: 'min', show: a => a.mashOut === true }], next: 'A10' },
  { id: 'A10', branch: 'All Grain', ask: 'Sparge: batch, fly or none? How much water, at what temperature, for how long?',
    boxes: [{ k: 'spargeType', label: 'Sparge', kind: 'pick', choices: SPARGE }, { k: 'spargeVol', label: 'Sparge water', kind: 'vol' }, { k: 'spargeTemp', label: 'At', kind: 'temp' }, { k: 'spargeMin', label: 'For', kind: 'min' }], next: 'A11' },
  { id: 'A11', branch: 'All Grain', ask: 'Pre-boil volume, boil minutes and boil-off per hour?',
    boxes: [{ k: 'boilVol', label: 'Pre-boil volume', kind: 'vol' }, { k: 'boilMin', label: 'Boil', kind: 'min' }, { k: 'boilOff', label: 'Boil-off per hour', kind: 'vol' }], next: 'A12' },
  { id: 'A12', branch: 'All Grain', ask: 'Each hop: name, amount, AAU %, use and minutes?',
    list: { k: 'hops', cols: [{ k: 'name', label: 'Hop', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'hopwt' }, { k: 'aa', label: 'AAU %', kind: 'pct' }, { k: 'use', label: 'Use', kind: 'pick', choices: HOP_USE }, { k: 'min', label: 'Minutes', kind: 'min' }] }, next: 'A13' },
  { id: 'A13', branch: 'All Grain', ask: 'Whirlpool or Hop Stand: at what temperature, for how many minutes?', boxes: [{ k: 'wpTemp', label: 'Whirlpool at', kind: 'temp' }, { k: 'wpMin', label: 'For', kind: 'min' }], next: 'A14' },
  { id: 'A14', branch: 'All Grain', ask: 'Other fermentables (sugar, extract, fruit): amount and when?',
    list: { k: 'otherFerm', cols: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'wt' }, { k: 'when', label: 'When', kind: 'pick', choices: WHEN_IN }, { k: 'min', label: 'Minutes to end of boil', kind: 'min' }] }, next: 'A15' },
  { id: 'A15', branch: 'All Grain', ask: 'Adjuncts and other finings (spices, water agents): amount and minutes?', why: 'Whirlfloc, Irish Moss and Yeast Nutrient come on the next page.',
    list: { k: 'adds', cols: [{ k: 'name', label: 'Name', kind: 'text' }, { k: 'amount', label: 'Amount', kind: 'num' }, { k: 'unit', label: 'Unit (g, tsp, tablet ...)', kind: 'text' }, { k: 'min', label: 'Minutes', kind: 'min' }] }, next: 'K1' },
  // Target water (Rule 17.28; OakBarn Brewery, 2026-12-20: "Choose the vessel in the recipe interview if a Template other than Tap Water
  // is chosen"; "First choice is always the HLT ... If there are additional HLTs, then user choice"): the HLT the water is built in is
  // asked only for a Target that is not Tap Water, on a Schema with two or more HLTs (one HLT: Skynet uses it)
  { id: 'A16', branch: 'All Grain', ask: 'Water: your water, and the Target water for this beer? Any distilled or RO? Target pH?',
    boxes: [{ k: 'waterProfile', label: 'Your water', kind: 'pick', choices: ctx => ctx?.waterProfiles ?? [] },
      { k: 'waterTarget', label: 'Target water', kind: 'pick', choices: ctx => ctx?.waterTargets ?? [] },
      { k: 'waterVessel', label: 'Build the water in', kind: 'pick', choices: ctx => ctx?.waterVessels ?? [], show: (a, ctx) => !!a.waterTarget && a.waterTarget !== WATER_TAP && (ctx?.waterVessels?.length ?? 0) > 1 }, { k: 'distilledPct', label: 'Distilled or RO %', kind: 'pct' }, { k: 'ph', label: 'Target pH', kind: 'num' }, { k: 'salts', label: 'Salts (each, grams, mash or sparge)', kind: 'text' }], next: 'A17' },
  { id: 'A17', branch: 'All Grain', ask: 'Chill to what temperature?', boxes: [{ k: 'chillTemp', label: 'Chill to', kind: 'temp' }], next: 'F1' },

  // ---- Branch O: Other Brews (OakBarn Brewery to add the questions for each)
  { id: 'O1', branch: 'Other Brews', ask: 'What are you making?', boxes: [{ k: 'brewKind', kind: 'pick', choices: OTHER_BREWS }, { k: 'name', label: 'Name', kind: 'text' }], next: 'O2' },
  { id: 'O2', branch: 'Other Brews', ask: 'Batch size?', boxes: [{ k: 'batch', label: 'Batch', kind: 'vol' }], next: 'O3' },
  { id: 'O3', branch: 'Other Brews', ask: 'Each ingredient (ginger, tea, honey, juice, sugar, fruit, acid, nutrient) and its amount?',
    list: { k: 'adds', cols: [{ k: 'name', label: 'Ingredient', kind: 'text' }, { k: 'amount', label: 'Amount', kind: 'num' }, { k: 'unit', label: 'Unit (g, cup, lb ...)', kind: 'text' }] }, next: 'O4' },
  { id: 'O4', branch: 'Other Brews', ask: 'Infuse or steep (ginger, tea, spices): how much water, how hot, how long?',
    boxes: [{ k: 'steepVol', label: 'Water', kind: 'vol' }, { k: 'steepTemp', label: 'At', kind: 'temp' }, { k: 'steepMin', label: 'For', kind: 'min' }], next: 'O5' },
  { id: 'O5', branch: 'Other Brews', ask: 'Heat or boil anything? For how many minutes? (0 = no boil)', boxes: [{ k: 'boilMin', label: 'Boil', kind: 'min' }, ...NB_BOXES], next: 'O6' },
  { id: 'O6', branch: 'Other Brews', ask: 'Cool to what temperature before the yeast (or SCOBY) goes in?', boxes: [{ k: 'pitchTemp', label: 'Cool to', kind: 'temp' }], next: 'O7' },
  { id: 'O7', branch: 'Other Brews', ask: 'Mead: the nutrient schedule (when, how much)?', show: a => a.brewKind === 'mead', boxes: [{ k: 'nutrients', label: 'Schedule', kind: 'text' }], next: 'O8' },
  { id: 'O8', branch: 'Other Brews', ask: 'Kombucha: first ferment days, second ferment days and its flavoring?', show: a => a.brewKind === 'kombucha',
    boxes: [{ k: 'f1Days', label: 'First ferment', kind: 'days' }, { k: 'f2Days', label: 'Second ferment', kind: 'days' }, { k: 'f2Flavor', label: 'Flavoring', kind: 'text' }], next: 'F1' },

  // ---- Branch F: Fermentation and Packaging (every branch)
  { id: 'F1', branch: 'Ferment', ask: 'Which yeast (or SCOBY)? Dry or liquid? How much?',
    list: { k: 'yeasts', cols: [{ k: 'name', label: 'Yeast', kind: 'text' }, { k: 'type', label: 'Type', kind: 'pick', choices: YEAST_KINDS }, { k: 'form', label: 'Form', kind: 'pick', choices: FORMS }, { k: 'amount', label: 'Packs', kind: 'num' }] }, next: 'F2' },
  { id: 'F2', branch: 'Ferment', ask: 'A yeast starter? Rehydrate dry yeast: how much water, how warm?', why: 'The starter is a reminder a day or two ahead.',
    boxes: [{ k: 'starter', label: 'Yeast starter', kind: 'yesno' }, { k: 'starterHours', label: 'Hours ahead', kind: 'num', show: a => a.starter === true }, { k: 'rehydrateVol', label: 'Rehydrate in', kind: 'vol' }, { k: 'rehydrateTemp', label: 'At', kind: 'temp' }], next: 'F3' },
  { id: 'F3', branch: 'Ferment', ask: 'Aerate: how, and for how many minutes?', boxes: [{ k: 'aerateHow', label: 'How', kind: 'pick', choices: AERATE }, { k: 'aerateMin', label: 'For', kind: 'min' }], next: 'F4' },
  { id: 'F4', branch: 'Ferment', ask: 'Pitch at or below what temperature?', boxes: [{ k: 'pitchTemp', label: 'Pitch at', kind: 'temp' }], next: 'F5' },
  { id: 'F5', branch: 'Ferment', ask: 'Primary: at what temperature, for how many days?', boxes: [{ k: 'primaryTemp', label: 'At', kind: 'temp' }, { k: 'primaryDays', label: 'For', kind: 'days' }], next: 'F6' },
  { id: 'F6', branch: 'Ferment', ask: 'Secondary: yes or no; at what temperature, for how many days?',
    boxes: [{ k: 'secondary', label: 'Secondary', kind: 'yesno' }, { k: 'secondaryTemp', label: 'At', kind: 'temp', show: a => a.secondary === true }, { k: 'secondaryDays', label: 'For', kind: 'days', show: a => a.secondary === true }], next: 'F7' },
  { id: 'F7', branch: 'Ferment', ask: 'Dry hops: which, how much, on which day, for how many days?', show: a => !isOther(a) && !(isKit(a) && !kitHops(a)),
    list: { k: 'dryHops', cols: [{ k: 'name', label: 'Hop', kind: 'text' }, { k: 'amt', label: 'Amount', kind: 'hopwt' }, { k: 'day', label: 'On day', kind: 'days' }, { k: 'days', label: 'For days', kind: 'days' }] }, next: 'F8' },
  { id: 'F8', branch: 'Ferment', ask: 'Cold crash: at what temperature, for how many days?', boxes: [{ k: 'crashTemp', label: 'At', kind: 'temp' }, { k: 'crashDays', label: 'For', kind: 'days' }], next: 'F9' },
  { id: 'F9', branch: 'Package', ask: 'Bottles or keg?', why: 'Bottles: the priming sugar, how much, in how much water (boiled). Keg: the pressure and temperature.',
    boxes: [{ k: 'package', kind: 'pick', choices: PACKAGE }, { k: 'primingSugar', label: 'Priming sugar', kind: 'text', show: a => a.package === 'bottle' }, { k: 'primingAmt', label: 'How much', kind: 'wt', show: a => a.package === 'bottle' },
      { k: 'primingWater', label: 'In water', kind: 'vol', show: a => a.package === 'bottle' }, { k: 'kegPsi', label: 'Keg pressure (psi)', kind: 'num', show: a => a.package === 'keg' }, { k: 'kegTemp', label: 'Keg at', kind: 'temp', show: a => a.package === 'keg' }], next: 'F10' },
  { id: 'F10', branch: 'Package', ask: 'Condition: at what temperature, for how many days?', boxes: [{ k: 'condTemp', label: 'At', kind: 'temp' }, { k: 'condDays', label: 'For', kind: 'days' }], next: 'B1' },

  // ---- Branch B: Brew Day (what the Recipe cannot know; the OG, the volume and the FG are asked on the Brew Day itself)
  { id: 'B1', branch: 'Brew Day', ask: 'Brew Day date and start time?', boxes: [{ k: 'brewDate', label: 'Date and time', kind: 'datetime' }], next: 'B2' },
  { id: 'B2', branch: 'Brew Day', ask: 'The Actual AAU % of each hop (from its package)?', why: 'Calculate needs it above 0. A Recipe saved to the library keeps it at 0 for next time.',
    show: a => (a.hops || []).some(h => h?.name), boxes: [{ k: 'hopsActual', kind: 'hopsActual' }], next: 'B3' },
  { id: 'B3', branch: 'Brew Day', ask: 'Everything in hand?', why: 'The list from your answers. PreBrew asks it again on Brew Day.', boxes: [{ k: 'inHand', kind: 'yesno' }], next: 'B4' },
  // Recipe Steps (Rule 17.24; OakBarn Brewery, 2026-11-29: "we need a way to add any extra steps that are not in there on a case by case
  // basis from the Recipe or Recipe Interview on Pre Brew"; "we have to be able to set what BeerSmith cannot")
  { id: 'B4', branch: 'Brew Day', ask: 'Any extra steps of your own that the Brew Day does not have?', why: 'Each shows as a pop-up with Done at the start or the end of its step. One with minutes left in the boil is a boil alert, like a hop. For example: Boil, minutes left 45, "Run the wort through the hose to sanitize it". The Brew Day itself never changes.',
    list: { k: 'recipeSteps', cols: [{ k: 'name', label: 'What to do', kind: 'text' }, { k: 'step', label: 'In', kind: 'pick', choices: RECIPE_STEP_MAJORS }, { k: 'when', label: 'When', kind: 'pick', choices: RECIPE_STEP_WHEN }, { k: 'min', label: 'Minutes left in the boil', kind: 'min' }] }, next: 'done' },
];

export const RECIPE_START = 'R1';
export const questionById = id => RECIPE_QUESTIONS.find(q => q.id === id);
const nextOf = (q, a) => typeof q.next === 'function' ? q.next(a) : q.next;
// the path through the questions for the answers so far: the rows shown, in order (a row whose show is false is passed over)
export function recipePath(a, ctx, upTo = 200) {
  const out = []; let id = RECIPE_START;
  while (id && id !== 'done' && id !== 'import' && out.length < upTo) {
    const q = questionById(id); if (!q) throw new Error(`Recipe Interview: no question ${id}`);
    if (!q.show || q.show(a, ctx)) out.push(q);
    id = nextOf(q, a);
  }
  return { rows: out, end: id };
}
export const choicesOf = (b, ctx) => typeof b.choices === 'function' ? b.choices(ctx) : (b.choices || []);
// the words of each kind's unit, by Units (Rule 2.59)
export function unitOf(kind, metric) {
  return { temp: metric ? '°C' : '°F', vol: metric ? 'L' : 'gal', wt: metric ? 'kg' : 'lb', hopwt: metric ? 'g' : 'oz', min: 'min', days: 'days', pct: '%', ratio: metric ? 'L/kg' : 'qt/lb' }[kind] ?? '';
}
const num = v => v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : +v;
const r3 = v => v === null ? null : Math.round(v * 1e6) / 1e6;      // 6 places: 1 oz of hops is 0.028350 kg
// to metric, from what was typed in Units
export function toMetric(kind, v, metric) {
  const x = num(v); if (x === null) return null;
  if (kind === 'temp') return r3(toC(x, metric ? 'C' : 'F'));
  if (kind === 'vol') return r3(toL(x, metric ? 'L' : 'gal'));
  if (kind === 'wt') return r3(toKg(x, metric ? 'kg' : 'lb'));
  if (kind === 'hopwt') return r3(toKg(x, metric ? 'g' : 'oz'));
  if (kind === 'ratio') return r3(toRatio(x, metric ? 'L/kg' : 'qt/lb'));
  return x;
}

// an amount typed in one Units, in the other Units: the words shown beside the box ('' when the Units are the same or it is not an amount)
export function otherUnits(kind, v, typedMetric, metric) {
  if (!!typedMetric === !!metric || !['temp', 'vol', 'wt', 'hopwt', 'ratio'].includes(kind)) return '';
  const x = toMetric(kind, v, typedMetric); if (x === null) return '';
  const y = kind === 'temp' ? cTo(x, metric ? 'C' : 'F') : kind === 'vol' ? lTo(x, metric ? 'L' : 'gal') : kind === 'wt' ? kgTo(x, metric ? 'kg' : 'lb')
    : kind === 'hopwt' ? kgTo(x, metric ? 'g' : 'oz') : ratioTo(x, metric ? 'L/kg' : 'qt/lb');
  const dp = kind === 'temp' ? 1 : Math.abs(y) >= 100 ? 1 : 2;
  return `= ${(Math.round(y * 10 ** dp) / 10 ** dp).toString()} ${unitOf(kind, metric)}`;
}

// The Recipe the answers make. base: a NEW Recipe (its profiles and defaults); metric: the Units the answers were typed in.
// Every answer with a Recipe box goes in that box; every other answer goes in recipe.interview, kept in metric.
export function interviewRecipe(a, { metric = false, base = {}, ctx = {} } = {}) {
  metric = entryMetric(a, metric);      // a kit's amounts are typed in the kit's own units (E1a)
  const shown = new Set(recipePath(a, ctx).rows.flatMap(q => [...(q.boxes || []).filter(b => !b.show || b.show(a, ctx)).map(b => b.k), ...(q.list ? [q.list.k] : [])]));
  const has = k => shown.has(k), m = (kind, k) => has(k) ? toMetric(kind, a[k], metric) : null, t = k => has(k) ? String(a[k] ?? '').trim() : '';
  const rows = k => has(k) ? (a[k] || []).filter(x => String(x?.name ?? '').trim()) : [];
  const level = isKit(a) ? kitLevel(a) : isGrain(a) ? 4 : 1;
  const iv = {};
  const keep = (k, v) => { if (v !== null && v !== undefined && v !== '') iv[k] = v; };
  const ferms = [];
  // "Minutes to end of boil" goes in the Fermentable's Add at box (Rule 17.23), so the Boil gives its alert
  const lateOf = x => x.when === 'late' && num(x.min) !== null ? { lateMin: num(x.min) } : {};
  for (const x of rows('extracts')) { ferms.push({ name: x.name, type: x.form === 'dry extract' ? 'dry extract' : 'extract', kg: toMetric('wt', x.amt, metric), addAfterBoil: x.when === 'after' || x.when === 'fermenter', ...lateOf(x) }); }
  for (const x of rows('sugars')) ferms.push({ name: x.name, type: 'sugar', kg: toMetric('wt', x.amt, metric) });
  for (const x of rows('steepGrains')) ferms.push({ name: x.name, type: 'grain', kg: toMetric('wt', x.amt, metric) });
  // each steeping grain's own minutes (no Recipe box yet: kept in the interview part)
  const steepEach = rows('steepGrains').filter(x => num(x.min) !== null).map(x => ({ name: x.name, min: num(x.min) }));
  if (steepEach.length) iv.steepGrainMinutes = steepEach;
  for (const x of rows('grains')) ferms.push({ name: x.name, type: 'grain', kg: toMetric('wt', x.amt, metric), color: num(x.color), yieldPct: num(x.yield) });
  for (const x of rows('otherFerm')) ferms.push({ name: x.name, type: 'sugar', kg: toMetric('wt', x.amt, metric), addAfterBoil: x.when === 'after' || x.when === 'fermenter', ...lateOf(x) });
  // when each fermentable goes in (NEW: no Recipe box yet for the minutes)
  const boilMin = has('boilMin') ? num(a.boilMin) : null;
  // Start of the boil = the whole boil to its end (OakBarn Brewery, 2026-12-19: "start of boil should set minutes remaining"; "Minutes to end of boil is what i meant")
  const adds = [...rows('extracts'), ...rows('otherFerm')].filter(x => x.when).map(x => ({ name: x.name, when: x.when, min: x.when === 'late' ? num(x.min) : x.when === 'start' ? boilMin : null }));
  if (adds.length) iv.fermentableAdditions = adds;
  const hops = [...rows('hops').map(x => ({ name: x.name, kg: toMetric('hopwt', x.amt, metric), alpha: num(x.aa), use: x.use || 'boil', time: num(x.min) ?? (x.use === 'boil' || !x.use ? boilMin ?? 60 : 0) })),
    ...rows('dryHops').map(x => ({ name: x.name, kg: toMetric('hopwt', x.amt, metric), alpha: null, use: 'dry hop', time: 0, dryDays: num(x.days), ...(num(x.day) !== null ? { _day: num(x.day) } : {}) }))];
  const actual = has('hopsActual') ? a.hopsActual || {} : {};
  for (const h of hops) { const v = num(actual[h.name]); if (v !== null) h.alphaActual = v; }
  const dryDays = hops.filter(h => h._day !== undefined).map(h => ({ name: h.name, day: h._day })); if (dryDays.length) iv.dryHopDays = dryDays;
  for (const h of hops) delete h._day;
  const miscs = rows('adds').map(x => ({ name: x.name, use: isOther(a) ? 'primary' : 'boil', amount: num(x.amount) ?? 0, unit: String(x.unit ?? '').trim(), time: num(x.min) ?? 0 }));
  // K1: each Yes a Boil Adjunct, its unit and minutes from Skynet's common list when left empty
  for (const [k, name] of KIT_FININGS) if (has(k) && a[k] === true) {
    const c = COMMON_ADJUNCTS.find(x => x.name === name);
    miscs.push({ name, type: c.type, use: 'boil', amount: num(a[k + 'Amt']) ?? 1, unit: c.unit, time: num(a[k + 'Min']) ?? c.time, timeUnit: 'min' });
  }
  const yeasts = rows('yeasts').map(x => ({ name: x.name, ...(x.type ? { type: x.type } : {}), form: x.form || 'Dry', amount: num(x.amount) ?? 1, unit: 'Packs', starter: a.starter === true && has('starter') }));
  const steps = rows('mashSteps').map(x => ({ name: x.name, type: x.how === 'direct' ? 'Temperature' : x.how === 'recirc' ? 'Temperature' : 'Infusion', tempC: toMetric('temp', x.temp, metric), min: num(x.min) ?? 0 }));
  if (has('mashOut') && a.mashOut === true) steps.push({ name: 'Mash Out', type: 'Temperature', tempC: m('temp', 'mashOutTemp'), min: num(a.mashOutMin) ?? 10 });
  const r = {
    ...base, sourceFormat: 'manual', name: t('name') || base.name || '', style: t('style') || (isOther(a) ? (OTHER_BREWS.find(([k]) => k === a.brewKind)?.[1] ?? '') : base.style || ''),
    level, volumes: { batchLiters: m('vol', 'batch') ?? base.volumes?.batchLiters ?? null, boilLiters: m('vol', 'boilVol') },
    og: has('og') ? num(a.og) : null, fg: has('fg') ? num(a.fg) : null, ibu: has('ibu') ? num(a.ibu) : null, color: has('color') ? num(a.color) : null,
    boilTime: boilMin ?? (level === 1 ? 0 : base.boilTime ?? 60), ...(boilMin === 0 ? { boilProfile: '' } : {}),
    pitchTempC: m('temp', 'pitchTemp') ?? m('temp', 'chillTemp') ?? base.pitchTempC ?? null,
    whirlpoolMinutes: has('wpMin') ? num(a.wpMin) : null,
    ingredients: { fermentables: ferms, hops, yeasts, miscs, waters: [] },
  };
  if (has('grainTemp') && m('temp', 'grainTemp') !== null) r.grainTempC = m('temp', 'grainTemp');
  // 0 minutes of boil = a No Boil Recipe, with its water and sanitizer picks (Rule 17.33)
  if (boilMin === 0) {
    r.noBoil = true;
    if (has('nbWater') && a.nbWater) r.noBoilWater = a.nbWater;
    if (has('nbSanitizer') && a.nbSanitizer) r.noBoilSanitizer = a.nbSanitizer;
    if (t('nbWaterText')) r.noBoilWaterText = t('nbWaterText');
    if (t('nbSanitizerText')) r.noBoilSanitizerText = t('nbSanitizerText');
    if (has('waterBoilMin') && num(a.waterBoilMin) !== null) r.waterBoilMin = num(a.waterBoilMin);
    if (m('temp', 'waterCoolTemp') !== null) r.waterCoolTempC = m('temp', 'waterCoolTemp');
  }
  if (has('w2g') && m('ratio', 'w2g') !== null) r.waterToGrain = m('ratio', 'w2g');
  if (has('strikeVol')) r.strikeLiters = m('vol', 'strikeVol');
  if (has('strikeTemp')) r.strikeTempC = m('temp', 'strikeTemp');
  if (has('spargeType') && a.spargeType) r.spargeType = a.spargeType;
  if (has('spargeVol')) r.spargeLiters = m('vol', 'spargeVol');
  if (has('spargeTemp')) r.spargeTempC = m('temp', 'spargeTemp');
  if (has('spargeMin')) r.spargeMinutes = num(a.spargeMin);
  if (has('boilOff')) r.boilOffRate = m('vol', 'boilOff');
  if (has('waterProfile') && a.waterProfile) r.waterProfile = a.waterProfile;
  if (has('waterTarget') && a.waterTarget) r.waterTarget = a.waterTarget === WATER_TAP ? '' : a.waterTarget;
  if (has('waterVessel') && a.waterVessel) r.waterVessel = a.waterVessel;
  if (steps.length) r.mash = { profileName: 'Recipe Interview', grainTempC: r.grainTempC ?? null, spargeTempC: r.spargeTempC ?? null, steps };
  // the answers with no Recipe box yet (plan 5.3 "New Recipe fields"), kept in metric
  keep('abvPct', has('abv') ? num(a.abv) : null);
  if (has('kitUnits') && a.kitUnits) iv.kitUnits = a.kitUnits;
  for (const [k, kind, key] of [['steepVol', 'vol', 'steepL'], ['steepTemp', 'temp', 'steepTempC'], ['rinseVol', 'vol', 'rinseL'], ['rinseTemp', 'temp', 'rinseTempC'], ['extractAddTemp', 'temp', 'extractAddTempC'],
    ['waterCoolTemp', 'temp', 'waterCoolTempC'], ['wpTemp', 'temp', 'whirlpoolTempC'], ['chillTemp', 'temp', 'chillTempC'], ['prefillVol', 'vol', 'prefillL'], ['topoffTemp', 'temp', 'topoffTempC'],
    ['mashOutTemp', 'temp', 'mashOutTempC'], ['rehydrateVol', 'vol', 'rehydrateL'], ['rehydrateTemp', 'temp', 'rehydrateTempC'], ['primaryTemp', 'temp', 'primaryTempC'], ['secondaryTemp', 'temp', 'secondaryTempC'],
    ['crashTemp', 'temp', 'coldCrashTempC'], ['primingAmt', 'wt', 'primingKg'], ['primingWater', 'vol', 'primingWaterL'], ['kegTemp', 'temp', 'kegTempC'], ['condTemp', 'temp', 'conditionTempC']])
    keep(key, m(kind, k));
  for (const [k, key] of [['steepMin', 'steepMinutes'], ['waterBoilMin', 'waterBoilMinutes'], ['aerateMin', 'aerateMinutes'], ['primaryDays', 'primaryDays'], ['secondaryDays', 'secondaryDays'], ['crashDays', 'coldCrashDays'],
    ['condDays', 'conditionDays'], ['kegPsi', 'kegPsi'], ['starterHours', 'starterHoursAhead'], ['distilledPct', 'distilledPct'], ['ph', 'targetPh'], ['f1Days', 'firstFermentDays'], ['f2Days', 'secondFermentDays']])
    keep(key, has(k) ? num(a[k]) : null);
  for (const [k, key] of [['offHeat', 'offHeatToStir'], ['mashOut', 'mashOut'], ['secondary', 'secondary'], ['starter', 'yeastStarter'], ['inHand', 'everythingInHand']])
    if (has(k) && typeof a[k] === 'boolean') iv[key] = a[k];
  for (const [k, key] of [['chillHow', 'chillMethod'], ['grainMilled', 'grainMilled'], ['salts', 'salts'], ['brewKind', 'brewKind'], ['nutrients', 'nutrientSchedule'], ['f2Flavor', 'secondFermentFlavor'],
    ['aerateHow', 'aerateMethod'], ['package', 'package'], ['primingSugar', 'primingSugar'], ['brewDate', 'brewDate']])
    keep(key, t(k));
  // the Recipe Steps (B4): a minutes-left step is a Boil one
  const rsteps = rows('recipeSteps').map(x => { const left = x.when === 'left' && num(x.min) !== null; return { what: String(x.name).trim(), step: left ? 'Boil' : x.step || 'Boil', when: left ? 'left' : x.when === 'end' ? 'end' : 'start', min: left ? num(x.min) : null }; });
  if (rsteps.length) r.recipeSteps = rsteps;
  r.interview = iv;
  // the Fermentation Schedule (Rule 17.29): Primary, Secondary (Yes) and Cold crash become the Ferment tab's rows
  { const fr = fermRowsFromInterview(iv); if (fr.length) r.ferment = diacetylRows(r, fr); }
  return r;
}
