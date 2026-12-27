// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The All in One's attributes (OakBarn Brewery, 2026-12-24, Rule 5.52, Help 268): "do the all have a temperature controller and Pump. and how
// many outlets. For example the Brewzilla has a Bottom Drain with a Pump and a Spigot Out let and a control Banel with integal Temperature and
// a Malt Pipe. These might need to be attributes on an All in One"; "Electric Only and a generic one"; "some can default but with a caveat that
// they must be checked and set by the User once"; "And add Heater Switches ... Brewzilla 3 has 3 different wattages with 3 switches and
// Digiboil has two ... and maybe someting about setting during the mash and Boil as you may need less power and prevent camaliztion";
// "Tell the Brewer to find the switch setting that works for his bRewery and enviroment with an adition caveat that Brew Size and ambient
// temperature can affect a choice on a Brew Day".
// Kept on the All in One vessel itself (flat keys, so its Properties edit them like any other box). Shared by the Panel and the Brain.
// No imports: plain data and words.

export const AIO_CONTROLLERS = [['', 'Choose'], ['builtin', 'Built In (its own control panel)'], ['separate', 'Separate (a controller box beside it)']];
// its External pump's "Pump run by" (aioPumpDev): a pump Device on a Port (Skynet runs it) or a Manual Pump Widget (Skynet asks)
export const isPortPump = e => e?.type === 'digitalOut' && e.subtype === 'pump';
export const isHandPump = e => e?.type === 'manualPump';
export const AIO_PUMPS = [['', 'Choose'], ['builtin', 'Built In'], ['external', 'External (a pump beside it)'], ['none', 'None']];
export const AIO_GRAINS = [['', 'Choose'], ['maltPipe', 'Malt Pipe'], ['basket', 'Basket'], ['bag', 'Bag'], ['none', 'None']];
// the outlets, each a tick: [key, words]
export const AIO_OUTLETS = [['aioSpigot', 'Spigot'], ['aioDrain', 'Bottom Drain'], ['aioPumpOut', 'Pump Out'], ['aioRecirc', 'Recirculation Arm']];
export const AIO_SWITCH_COUNTS = [['', 'Choose'], ['0', 'None (power set on its screen)'], ['1', '1'], ['2', '2'], ['3', '3']];
export const AIO_SWITCHES_MAX = 3;
// the Brew Day jobs a heater switch pick is for: [key, words]
export const AIO_JOBS = [['aioStrike', 'Heating Strike Water'], ['aioMash', 'Mash'], ['aioToBoil', 'Heating to the Boil'], ['aioBoil', 'Boil']];
// the one warning when an All in One is made (OakBarn Brewery, 2026-12-24: "add a Blue Popup when creating an All in One that all of the
// Allin One attributes are guesses and set it up to you particular model"; "And that is for any All in One"): every make and the generic
// one, from the Add pop-up and the Setup Interview. It replaces the red line PR 995 had, so there is one warning, not two.
export const AIO_GUESS_TITLE = 'All in One: its settings are guesses';
export const KETTLE_GUESS_TITLE = 'DigiBoil: its settings are guesses';
// kettle: a DigiBoil (an electric Kettle, not an All in One): only what a Kettle has
export const aioGuessLines = (labels, kettle = false) => [`Everything Skynet filled in for ${labels.join(', ')} is a guess: its ${kettle ? '' : 'Temperature Controller, Pump, '}Outlets, ${kettle ? '' : 'Grain Holder, '}Diameter and Height, Heater Switches and their watts, and the switches used for each part of the brew.`,
  'Manufacturers sometimes list outside dimensions. Measure the inside Diameter and Height of your unit.',
  'Set each one up for your own model in its Properties (makers change them by size, voltage and version), then tick Checked.'];
export const AIO_SWITCH_NOTE = 'Find the switch settings that work for your brewery and environment. Brew size and ambient temperature can change the best choice on a Brew Day.';
export const AIO_SWITCH_TIP = 'Which heater switches to turn On for this part of the brew. Too much power can scorch or caramelize the wort, so the Mash usually needs the least. Find the switch settings that work for your brewery and environment. Brew size and ambient temperature can change the best choice on a Brew Day.';

// what a known make starts with (all can be changed; all guesses, checked once). Checked 2026-12-24 against the makers' and sellers' pages:
// - BrewZilla Gen 3 (the 65 L Skynet Template): KegLand's 65 L page, 3 concealed elements 500 W, 1000 W and 2000 W (230 V), pump built in,
//   malt pipe; recirculation arm and its ball valve (pump out), tap (spigot). Bottom Drain from OakBarn Brewery's own words (its pump draws
//   from the bottom). Watts are for 230 V; a 110-120 V unit has less. Switch order from OakBarn Brewery's own BrewZilla (2026-12-24: "my
//   brewzilla 500w 1000w and 2000 W switches"): Switch 1 = 500 W, 2 = 1000 W, 3 = 2000 W.
// - BrewZilla Gen 4: power set on its controller, no heater switches. Its pump draws from a Bottom Drain, as a Gen 3's does (OakBarn
//   Brewery, 2026-12-27: "I have not opened the gen 4 box but I would assume the same as a gen 3").
// - Grainfather G30: its own control box sets the power (no switches), pump built in, grain basket, recirculation pipe over the top.
// - DigiBoil: 2 elements each switched on its own, ball valve, no pump. 110 V (US Units): Switch 1 = 1000 W, 2 = 500 W, left to right
//   (OakBarn Brewery's own, 2026-12-24: "Digiboil 110 v 1000w and 500W switches"; MoreBeer: 1000 W + 500 W). 230 V: KegLand's manual gives
//   1900 W + 500 W (35 L) but not their order, so blank.
// - Anvil Foundry: digital power control (no switches), grain basket, spigot; its pump kit comes with some versions only, so Pump stays on
//   Choose.
export const AIO_DEFAULTS = {
  brewzilla: { aioController: 'builtin', aioPump: 'builtin', aioSpigot: true, aioDrain: true, aioPumpOut: true, aioRecirc: true, aioGrain: 'maltPipe', aioSwitchN: '3', aioW1: 500, aioW2: 1000, aioW3: 2000 },
  brewzilla4: { aioController: 'builtin', aioPump: 'builtin', aioSpigot: true, aioDrain: true, aioPumpOut: true, aioRecirc: true, aioGrain: 'maltPipe', aioSwitchN: '0' },
  grainfather: { aioController: 'builtin', aioPump: 'builtin', aioPumpOut: true, aioRecirc: true, aioGrain: 'basket', aioSwitchN: '0' },
  digiboil: { aioController: 'builtin', aioSpigot: true, aioPump: 'none', aioSwitchN: '2' },
  foundry: { aioController: 'builtin', aioSpigot: true, aioGrain: 'basket', aioSwitchN: '0' },
  generic: {},
};
// us: the brewery works in US Units, taken as 110-120 V (the watts that change with the voltage are filled for it only)
const AIO_US_WATTS = { digiboil: { aioW1: 1000, aioW2: 500 } };
// a BrewZilla Gen 3's switches change with its size (OakBarn Brewery, 2026-12-27: "depending on size different switches for heating"): the
// 65 L is his own; KegLand's 35 L page gives 2 elements, 1900 W and 500 W at 220-240 V (MoreBeer's 110 V one: 1000 W and 500 W, each on its
// own switch), but not their order left to right, so the watts are left blank to type; a size with no maker's numbers starts on Choose
// A DigiBoil's KegLand manual: the 35 L has a 1900 W and a 500 W rocker switch, the 65 L a 500 W, a 1000 W and a 2000 W one (order left to
// right not given, so the 65 L's watts are blank to type)
const AIO_SIZE_SWITCHES = { brewzilla: { 35: { aioSwitchN: '2' }, 65: null }, digiboil: { 35: null, 65: { aioSwitchN: '3' } } };
const NO_WATTS = { aioW1: undefined, aioW2: undefined, aioW3: undefined };
export const aioDefaultsOf = (make, us = false, liters = null) => { const o = { ...(AIO_DEFAULTS[make] || {}), ...(us ? AIO_US_WATTS[make] || {} : {}) }, by = AIO_SIZE_SWITCHES[make];
  if (!by || !liters) return o; const z = Object.hasOwn(by, liters) ? by[liters] : { aioSwitchN: '' }; if (!z) return o;
  const out = { ...o, ...NO_WATTS, ...z }; for (const k of Object.keys(out)) if (out[k] === undefined || out[k] === '') delete out[k]; return out; };
// a new All in One's own keys: its make (an unknown one is generic), what it has, not Checked yet
export const aioDefaultsFor = (make, us = false, liters = null) => { const m = Object.hasOwn(AIO_DEFAULTS, make ?? '') ? make : 'generic'; return { aioMake: m, aioChecked: false, ...aioDefaultsOf(m, us, liters) }; };

// the heater switches of the hand-set appliances (public/appliance.js), Switch 1 first: a DigiBoil's two, a Brewzilla Gen 3's three
export const APPLIANCE_HEATERS = { digiboil: ['power', 'heat'], brewzilla65: ['heat', 'heat2', 'heat3'] };
export const aioSwitchCount = v => { const n = parseInt(v?.aioSwitchN, 10); return Number.isFinite(n) ? Math.max(0, Math.min(AIO_SWITCHES_MAX, n)) : 0; };
export const switchWatts = (v, i) => watts(v, i);      // a switch's watts, 0 when not typed
const watts = (v, i) => { const w = +v?.['aioW' + (i + 1)]; return Number.isFinite(w) && w > 0 ? w : 0; };
// every pick of switches for n switches, as '1', '2', '1+2' ...: the choices of a job's list
export function switchPicks(n) {
  const out = [];
  for (let m = 1; m < 1 << n; m++) out.push([...Array(n).keys()].filter(i => m & (1 << i)).map(i => String(i + 1)).join('+'));
  return out.sort((a, b) => a.split('+').length - b.split('+').length || a.localeCompare(b));
}
// a switch's words: "Switch 2 (500 W)"
export const switchWord = (v, i) => `Switch ${i + 1}${watts(v, i) ? ` (${watts(v, i)} W)` : ''}`;
// the suggestion when nothing is picked yet, from KegLand's BrewZilla manuals (checked 2026-12-24): every switch to heat the water and reach
// the boil; in the Mash all but the biggest (65 L: "the 1000 W and 500 W elements together are usually enough", at most 1500 W with the
// malt pipe in; 35 L: the 500 W alone); at the boil the biggest alone holds a rolling boil (65 L: 2000 W; 35 L: 1900 W), but only where it is
// 1900 W or more: a smaller one (a 110 V DigiBoil's 1000 W) keeps every switch On, as does a unit with no watts typed (the DigiBoil manual
// gives no boil advice; OakBarn Brewery's DigiBoil 110 V: both On, 1500 W). With no watts typed, Switch 1 is taken as the biggest (a guess).
// The brewer changes them.
const BOIL_ALONE_W = 1900;
export function suggestedPick(v, job) {
  const n = aioSwitchCount(v); if (!n) return '';
  const all = [...Array(n).keys()];
  const big = all.reduce((a, i) => (watts(v, i) > watts(v, a) ? i : a), 0);
  const pick = n === 1 ? all : job === 'aioMash' ? all.filter(i => i !== big) : job === 'aioBoil' && watts(v, big) >= BOIL_ALONE_W ? [big] : all;
  return pick.map(i => String(i + 1)).join('+');
}
// the switches (0-based) picked for a job: its own pick, else the suggestion
export function switchesFor(v, job) {
  const n = aioSwitchCount(v); if (!n) return null;
  const p = String(v?.[job] || suggestedPick(v, job));
  const s = [...new Set(p.split('+').map(x => parseInt(x, 10) - 1).filter(i => i >= 0 && i < n))].sort((a, b) => a - b);
  return s.length ? s : null;
}
// the Brew Day job for a role name: an HLT heats Strike Water, a Mash Tun mashes, a Brew Kettle heats to the boil until wait_boil is past
export const jobOfRole = (role, boiled) => /^HLT$/i.test(role) ? 'aioStrike' : /^Mash/i.test(role) ? 'aioMash' : boiled ? 'aioBoil' : 'aioToBoil';
// the words of a heat On ask with switches: "Turn ON only Switch 1 (1900 W) and Switch 3 on your BrewZilla."
export function switchAsk(v, job, who) {
  const s = switchesFor(v, job), n = aioSwitchCount(v); if (!s) return '';
  const list = s.map(i => switchWord(v, i)), words = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
  return `Turn ON ${s.length === n ? 'all its heater switches' : 'only ' + words} on your ${who}${s.length < n ? `; the others OFF` : ''}.`;
}
// an All in One still to be checked by the brewer: Checked is not ticked yet
export const aioToCheck = v => !!v?.aioMake && !v.aioChecked;      // every All in One, the generic one too ("that is for any All in One")
