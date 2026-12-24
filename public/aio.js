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
export const AIO_PUMPS = [['', 'Choose'], ['builtin', 'Built In'], ['external', 'External (a pump beside it)'], ['none', 'None']];
export const AIO_GRAINS = [['', 'Choose'], ['maltPipe', 'Malt Pipe'], ['basket', 'Basket'], ['bag', 'Bag'], ['none', 'None']];
// the outlets, each a tick: [key, words]
export const AIO_OUTLETS = [['aioSpigot', 'Spigot'], ['aioDrain', 'Bottom Drain'], ['aioPumpOut', 'Pump Out'], ['aioRecirc', 'Recirculation Arm']];
export const AIO_SWITCH_COUNTS = [['', 'Choose'], ['0', 'None (power set on its screen)'], ['1', '1'], ['2', '2'], ['3', '3']];
export const AIO_SWITCHES_MAX = 3;
// the Brew Day jobs a heater switch pick is for: [key, words]
export const AIO_JOBS = [['aioStrike', 'Heating Strike Water'], ['aioMash', 'Mash'], ['aioToBoil', 'Heating to the Boil'], ['aioBoil', 'Boil']];
export const AIO_CHECK_NOTE = 'Skynet filled these in for this make. Check each one against your own All in One and set it once, then tick Checked in its Properties.';
export const AIO_SWITCH_NOTE = 'Find the switch settings that work for your brewery and environment. Brew size and ambient temperature can change the best choice on a Brew Day.';
export const AIO_SWITCH_TIP = 'Which heater switches to turn On for this part of the brew. Too much power can scorch or caramelize the wort, so the Mash usually needs the least. Find the switch settings that work for your brewery and environment. Brew size and ambient temperature can change the best choice on a Brew Day.';

// what a known make starts with (all can be changed; marked to check once). Watts are left blank: they change with the size and the voltage.
// Brewzilla Gen 3 from OakBarn Brewery's own words (bottom drain with its pump, a spigot, a control panel with its temperature, a malt pipe,
// 3 heater switches); DigiBoil 2 switches (his words); the rest from the makers' pages, left on Choose where not known.
export const AIO_DEFAULTS = {
  brewzilla: { aioController: 'builtin', aioPump: 'builtin', aioSpigot: true, aioDrain: true, aioPumpOut: true, aioRecirc: true, aioGrain: 'maltPipe', aioSwitchN: '3' },
  brewzilla4: { aioController: 'builtin', aioPump: 'builtin', aioSpigot: true, aioPumpOut: true, aioRecirc: true, aioGrain: 'maltPipe', aioSwitchN: '0' },
  grainfather: { aioController: 'builtin', aioPump: 'builtin', aioPumpOut: true, aioRecirc: true, aioGrain: 'basket' },
  digiboil: { aioController: 'builtin', aioSpigot: true, aioSwitchN: '2' },
  foundry: { aioController: 'builtin', aioSpigot: true, aioGrain: 'basket' },
  generic: {},
};
export const aioDefaultsOf = make => ({ ...(AIO_DEFAULTS[make] || {}) });

// the heater switches of the hand-set appliances (public/appliance.js), Switch 1 first: a DigiBoil's two, a Brewzilla Gen 3's three
export const APPLIANCE_HEATERS = { digiboil: ['power', 'heat'], brewzilla65: ['heat', 'heat2', 'heat3'] };
export const aioSwitchCount = v => { const n = parseInt(v?.aioSwitchN, 10); return Number.isFinite(n) ? Math.max(0, Math.min(AIO_SWITCHES_MAX, n)) : 0; };
const watts = (v, i) => { const w = +v?.['aioW' + (i + 1)]; return Number.isFinite(w) && w > 0 ? w : 0; };
// every pick of switches for n switches, as '1', '2', '1+2' ...: the choices of a job's list
export function switchPicks(n) {
  const out = [];
  for (let m = 1; m < 1 << n; m++) out.push([...Array(n).keys()].filter(i => m & (1 << i)).map(i => String(i + 1)).join('+'));
  return out.sort((a, b) => a.split('+').length - b.split('+').length || a.localeCompare(b));
}
// a switch's words: "Switch 2 (500 W)"
export const switchWord = (v, i) => `Switch ${i + 1}${watts(v, i) ? ` (${watts(v, i)} W)` : ''}`;
// the suggestion when nothing is picked yet: every switch to heat the water and reach the boil, the smallest during the Mash, and all but the
// smallest to hold the boil (OakBarn Brewery's "you may need less power" in the Mash; the brewer changes them)
export function suggestedPick(v, job) {
  const n = aioSwitchCount(v); if (!n) return '';
  const all = [...Array(n).keys()];
  const low = all.reduce((a, i) => (watts(v, i) && (!watts(v, a) || watts(v, i) < watts(v, a)) ? i : a), n - 1);
  const pick = job === 'aioMash' ? [low] : job === 'aioBoil' && n > 1 ? all.filter(i => i !== low) : all;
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
// an All in One still to be checked by the brewer: a make filled it in and Checked is not ticked yet
export const aioToCheck = v => !!v?.aioMake && v.aioMake !== 'generic' && !v.aioChecked;
