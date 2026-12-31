// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
import { HYDRO_MODELS, HYDRO_MODEL_KEYS, TILT_COLOR_NAMES } from '../hydrometer.js';
import { DIGITAL_INPUT_KINDS, TEMP_PROBE_KINDS, ANALOG_SENSOR_KINDS } from '../devicekinds.js';
import { HEAT_METHODS, methodAdvice, startMethod as startMethodOf } from '../heatmethod.js';
import { POT_FLOAT_NC } from '../vesselpot.js';
import { ALARM_SOUNDS, SAFETY_KINDS } from '../owntypes.js';
// Connect your brewery (Rule 15.4, Fritz 2026-11-07): how the valves and pumps join the vessels. Used by the Importer's page
// (public/importer/importer.js) and its server (importer.js), so both work the same way (one source). No AI is used here: the
// guesses come from the item names, the BruControl Scripts and where BruControl had each item; the brewer checks every one.
//
// "Build the manifold like the knee bone is connected to the leg bone" (Fritz): the manifold is a list of CHAINS. A chain starts
// at a Vessel opening (or a pump, a valve, Tap Water ...) and each step says what the last piece is connected to, and whether
// by Hose or Pipe, until it reaches an end (a Vessel opening, Tap Water, Drain, a QD or Not connected).

// The openings a Vessel's pipes join (the Vessel Device's IP spots, public/app.js VW_IPS, without the Element and Probe spots)
export const OPENINGS = [
  ['cBottomOutlet', 'Center Bottom Outlet'], ['cOutlet', 'Center Outlet'], ['lTangential', 'Left Tangential'], ['rTangential', 'Right Tangential'],
  ['lSparge', 'Left Sparge'], ['rSparge', 'Right Sparge'], ['lHermsIn', 'Left HERMS In'], ['lHermsOut', 'Left HERMS Out'],
  ['rHermsIn', 'Right HERMS In'], ['rHermsOut', 'Right HERMS Out'],
];
export const openingName = k => OPENINGS.find(([x]) => x === k)?.[1] ?? k;

// A word on its own: "M_HLT Pump" has HLT, "Ghlt" has not (an underscore counts as a gap, as BruControl names use it)
const word = w => new RegExp(`(?<![a-z0-9])(?:${w})(?![a-z0-9])`, 'i');
// The vessel kinds, Hot Side first. A Fermentor is on the Cold Side: it is asked, not pictured (Fritz, 2026-11-07).
export const VESSEL_KINDS = [
  { key: 'HLT', name: 'HLT', re: word('hlt|hot ?liquor(?: tank)?'), side: 'hot' },
  { key: 'MLT', name: 'Mash Tun', re: word('mlt|m ?tun|mash(?: ?tun)?'), side: 'hot' },
  { key: 'BK', name: 'Boil Kettle', re: word('bk|boil(?: ?kettle)?|kettle'), side: 'hot' },
  { key: 'FV', name: 'Fermenter', re: word('ferm\\w*|conical|unitank'), side: 'cold' },
];
const PUMP = /pump|chugger|riptide|march|whirlpool/i;
const VALVE = new RegExp([/valve|butterfly/.source, word('(?:m_)?v\\d+|pv ?\\d+|fv ?\\d+|bv ?\\d*|mbv ?\\d*').source].join('|'), 'i');
const PUMP_TYPES = new Set(['digitalOut', 'pwmOut', 'hysteresis', 'deadband', 'pid']);
const VALVE_TYPES = new Set(['digitalOut', 'pwmOut']);
const NOT_VALVE = /switch|block|ssr|outlet|relay|24 ?vdc|120 ?vac/i;     // a power switch for the valves is not a valve
const COOL = /cool|chill|glycol/i, WARM = /warm|heat/i;

const textOf = e => `${e.bru?.name ?? ''} ${e.label ?? ''}`;
// A name with a pump word AND a valve word (OakBarn Brewery's BluePumpValve and YellowPumpValve, 2026-12-31: "IN the scripts and
// names these are valves. If there is a question because a name has both, it needs to see how used"). How it is used decides:
// 1. a Close circuit (an On and an Off Port, Dual Throw): only a valve has one;
// 2. another item named the same without one of the two words (BluePump for BluePumpValve) is the other kind, all the more when a
//    Script switches the two together (the valve opened with its pump);
// 3. else the last of the two words names it, as said in English: a Pump Valve is a valve, a Valve Pump a pump.
// Returns null when the name does not have both words.
const PUMP_W = /^(pumps?|chugger|riptide|march|whirlpool)$/i, VALVE_W = /^(valves?|vlv|butterfly)$/i;
const NAME_NOISE = /^(do|di|on|off|[bv]\d+|\d+)$/i;
const nameWords = s => {
  const w = String(s ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(x => x && !NAME_NOISE.test(x));
  while (w.length > 1 && /^[A-Z]{1,4}$/.test(w[0]) && !/^(BK|HLT|MLT|MT)$/i.test(w[0])) w.shift();      // a board prefix (VGC, MB)
  return w.map(x => x.toLowerCase());
};
export const hasPumpAndValve = s => { const w = nameWords(s); return w.some(x => PUMP_W.test(x)) && w.some(x => VALVE_W.test(x)); };
export function pumpOrValve(name, { closePort = false, names = [], scripts = [] } = {}) {
  const w = nameWords(name);
  if (!w.some(x => PUMP_W.test(x)) || !w.some(x => VALVE_W.test(x))) return null;
  // its Off twin (VGC_11_do_BluePumpValve_Off_V1 for ..._On_B1) is the Close circuit
  if (closePort || (/(^|[^a-z])on([^a-z]|$)/i.test(name) && names.some(n => n !== name && /(^|[^a-z])off([^a-z]|$)/i.test(n) && nameWords(n).join(' ') === w.join(' ')))) return { as: 'valve', why: 'it has a Close circuit (an On and an Off Port), which only a valve has' };
  for (const [drop, other, as] of [[VALVE_W, PUMP_W, 'valve'], [PUMP_W, VALVE_W, 'pump']]) {
    const want = w.filter(x => !drop.test(x)).join(' ');
    const partner = names.find(n => n !== name && !hasPumpAndValve(n) && nameWords(n).join(' ') === want && nameWords(n).some(x => other.test(x)));
    if (!partner) continue;
    const together = scripts.find(sc => { const lines = String(sc?.text ?? '').split('\n');
      return lines.some((l, i) => l.includes(name) && lines.slice(Math.max(0, i - 6), i + 7).some(x => x.includes(partner))); });
    const otherWord = as === 'valve' ? 'pump' : 'valve';
    return { as, why: together ? `the Script "${together.name}" switches it together with the ${otherWord} ${partner}` : `the ${otherWord} is ${partner}, named the same` };
  }
  const last = [...w].reverse().find(x => PUMP_W.test(x) || VALVE_W.test(x));
  return VALVE_W.test(last) ? { as: 'valve', why: 'its name ends in Valve' } : { as: 'pump', why: 'its name ends in Pump' };
}
// true when the item is a pump by its name: a pump word, and when the name also has a valve word, how it is used says pump
const pumpByName = (e, t) => PUMP.test(t) && (!hasPumpAndValve(t) || (e.bru?.usedAs ?? pumpOrValve(e.bru?.name || t, { closePort: e.dualThrowChannel !== undefined })?.as) === 'pump');
// shown by its BruControl name during the interview (OakBarn Brewery, 2026-11-08: "use the Brucontrol names from the start until we
// get further in the interview"), so the brewer knows each one; the Skynet name is still its name in the Schema (Rule 15.1)
const itemOf = (e, kind) => ({ id: e.name, kind, label: e.bru?.name || e.label || e.name, bru: e.bru?.name || e.name, tab: e.workspace, x: e.x, y: e.y, w: e.w, h: e.h });

// each numbered fermentor its own row (OakBarn Brewery, 2026-12-16: "why only 1 fermentor, there is Ferm 1 and Ferm 2"): the numbers after
// Ferm, Fermentor, FV, Conical or Unitank in the names of the items on a Port (Ferm1Heat, Ferm2TempProbe, FV2), 1 to 9; none numbered = one
// Fermentor. Only items on a Port: a Script's report slots (OakBarn's "Fermentor 1" to "Fermentor 6") are not fermentors with hardware
export const fermentorNumbers = text => { const ns = [...String(text ?? '').matchAll(/(?<![a-z0-9])(?:ferm(?:ent(?:er|or))?|fv|conical|unitank)[ _-]?([1-9])(?![0-9])/gi)].map(m => +m[1]);
  return ns.length ? [...new Set(ns)].sort((x, y) => x - y) : [0]; };
// The parts of the brewery this page joins: the vessels (guessed from the names and Scripts), the pumps and the valves.
// conv = the converted config (lib/bruimport.js); scripts = [{ name, text }] (read only as clues, Fritz 2026-11-06)
export function findParts(conv, scripts = []) {
  const els = conv?.elements ?? [];
  const pumps = [], valves = [];
  for (const e of els) {
    if (e.subtype === 'element' || e.gasBurner || e.integratedIn) continue;      // a Gas Valve is a burner, not a manifold valve
    const t = textOf(e);
    if (e.subtype === 'pump' || (e.subtype !== 'valve' && pumpByName(e, t) && PUMP_TYPES.has(e.type))) pumps.push(itemOf(e, 'pump'));      // a Pump Valve is a valve (2026-12-31)
    else if (VALVE.test(t) && !NOT_VALVE.test(t) && VALVE_TYPES.has(e.type)) valves.push(itemOf(e, 'valve'));
  }
  const all = [...els.map(textOf), ...scripts.map(s => `${s.name} ${s.text}`)].join('\n');
  const vessels = VESSEL_KINDS.filter(k => k.re.test(all)).flatMap(k => k.key !== 'FV' ? [{ key: k.key, name: k.name, side: k.side }]
    : fermentorNumbers(els.filter(e => e.device).map(textOf).join('\n')).map((n, i) => ({ key: i ? `FV${n}` : 'FV', name: n ? `${k.name} ${n}` : k.name, side: k.side })));
  return { vessels, pumps, valves };
}
// ---- The item pages (OakBarn Brewery, 2026-11-08: "before the Vessels getting the Details of all The Elements that are an Interface
// Element and divide them in to pages: Pumps, Heaters, Probes, Valves, Flow ... Always begin with How Many and if you found 3, and the
// User Says 5, add two empty slots with the Name Pump 4, Pump 5"). Each item on a board port has one kind; each page asks a few details.
// No answer may stay "Not sure" (OakBarn Brewery, 2026-11-08): every list starts at "Pick one…" and must be picked, and every list
// of types ends with "User defined", which asks for its own words. Pump models: the AC pumps the Panel has pictures for, and the
// DC (12 V and 24 V) list in docs/DC_Brewing_Pumps.md.
export const PICK = ['', 'Pick one…'], USER = ['user', 'User defined (type it)'];
export const PUMP_MODELS = [PICK, ['march809', 'March 809 (AC)'], ['march815', 'March 815 (AC)'], ['chugger', 'Chugger (AC)'],
  ['riptide', 'Blichmann RipTide (AC)'], ['mkii', 'KegLand MKII (AC)'], ['td5', 'Topsflo TD5 (24 V DC)'], ['march809dc', 'March 809 DC (12 or 24 V DC)'],
  ['hbmp20', 'DDMETER HB-MP20 (12 V DC)'], ['jt1000', 'BrewTaurus JT-1000B-24 (24 V DC)'], ['bayite', 'bayite BYT-7A006 (12 V DC)'],
  ['solar12', 'Solar hot-water pump (12 V DC)'], ['penguin', 'Penguin Chillers glycol pump (12 or 24 V DC)'], ['gf30', 'Grainfather GF30 cooling pump (12 V DC)'],
  ['submersible', 'Small submersible pump (12 or 24 V DC)'], USER];
// a pump model made for one voltage only fills in its Power by itself (OakBarn Brewery, 2026-11-08: "If a Pump only has one voltage
// option, fill in the voltage automatically"); "12 or 24 V DC" and "(AC)" (120 or 240 V) are left for the brewer to pick
export const onePower = model => { const m = /\((12|24) V DC\)$/.exec(PUMP_MODELS.find(([k]) => k === model)?.[1] ?? ''); return m ? 'dc' + m[1] : ''; };
// the Panel's Hydrometer Templates (Rule 6.25, public/hydrometer.js). A Glass hydrometer or a Refractometer is read by hand: in Skynet that
// is the Process command take_reading, not a Device (OakBarn Brewery, 2026-11-09: "Glass and Refractometer Readings are external")
// a Tilt, Tilt Pro or Tilt Pro Mini: told apart by its Color (Rule 6.25)
export const isTiltKind = k => HYDRO_MODELS[k]?.idBy === 'color';
const HYDROS = [PICK, ...HYDRO_MODEL_KEYS.map(k => [k, HYDRO_MODELS[k].label])];      // the Panel's Templates, no other choice
const TILT_COLORS = [PICK, ...TILT_COLOR_NAMES.map(c => [c, c])];
// The Control Type columns (OakBarn Brewery, 2026-11-08: "Speed becomes Control Type"): one numbered column per control method,
// each with a tick box, and a last column that picks the Primary method by its number. A method that is not recommended for the
// kind of item unticks itself and says why, with a button to use it anyway. On/Off is always allowed (Rule 6.19).
export const METHOD_COLS = [['onoff', 'On/Off'], ['pwm', 'Speed (PWM)'], ['dutyCycle', 'Duty Cycle'], ['hysteresis', 'Hysteresis'], ['pid', 'PID'], ['deadband', 'Deadband'], ['precise', 'Precise']];
const PUMP_WHY = 'A pump is not run this way. This method switches the pump on and off many times a minute to hold a number: it wears out the motor and its relay, and a pump does not hold a temperature by itself. Use On/Off, Speed (PWM) or Hysteresis (a Cool / Warm Pump).';
// the On/Off column's name: a Heating Element always has its On/Off button (Rule 6.19), so for it the column is "On/Off Only", a heater
// controlled by nothing else (OakBarn Brewery, 2026-11-08: "On/Off column should be On/Off Only ... Every heater has on off as the means
// to turn it on")
// a Heating Element's full on / off is Direct (OakBarn Brewery, 2026-11-09: "On/Off Change to Direct", Rule 6.19); a pump's stays On/Off
// a heater's methods in the Panel's own words (public/heatmethod.js: Direct, PWM, Duty Cycle ...), as its Primary Heating Method list shows them
// the pages whose items are run like a Heating Element (Rule 6.19): Electric Temperature Control and the two Ferment pages (2026-12-20)
export const HEAT_KINDS = ['heater', 'fermheat', 'fermcool'];
// does this line cool? Ferment Cooling always; Electric Temperature Control when its Direction is Cooling
export const coolsOf = (kind, d) => kind === 'fermcool' || (kind === 'heater' && d?.source === 'cool');
export const methodName = (kind, k) => (HEAT_KINDS.includes(kind) || kind === 'burner') ? HEAT_METHODS.find(m => m[0] === k)?.[1] ?? k : METHOD_COLS.find(m => m[0] === k)?.[1] ?? k;
export const NOT_RECOMMENDED = {
  pump: { dutyCycle: PUMP_WHY, pid: PUMP_WHY, deadband: PUMP_WHY, precise: PUMP_WHY },
  burner: { pwm: 'A gas valve has no speed: it is open or shut. A burner is run by On/Off, Duty Cycle, Hysteresis, PID or Deadband.', precise: 'A gas valve is open or shut: Precise sets a % of power, which a gas valve cannot do.' },
  // a heater's marks follow its Direction, the same as the Skynet Panel (public/heatmethod.js methodAdvice, 2026-12-16): no marks for
  // heating (PWM is a heater method too, 2026-11-16), Cooling marks Hysteresis (Recommended) and the % methods (not recommended)
};
// The Skynet Panel's own lists (OakBarn Brewery, 2026-12-16: "Ensure that any method of choosing something uses the same nomenclature as
// Skynet Panel ... Any DDLB in the Importer should match the one in Skynet and not offer different choices"): each choice is the Panel's
// own words (public/devicekinds.js, the Add menu), and the answer sets the same settings the Panel's Add menu does (importer.js)
const kindList = kinds => kinds.map(([l]) => [l, l]);
export const PANEL_PROBES = [['', 'Choose Probe'], ...kindList(TEMP_PROBE_KINDS)];      // the Probe Type standard: Choose Probe first
export const PANEL_INPUTS = [PICK, ...kindList(DIGITAL_INPUT_KINDS)];
export const PANEL_ANALOG = [PICK, ...kindList(ANALOG_SENSOR_KINDS.filter(k => k[1] === 'analogIn'))];
// Valve type (OakBarn Brewery, 2026-12-31: "the Pick one cannot be optional. It must be Motorized Valve Controlled By Skynet {change
// Electro_Mechanical (switched by pin) too technical} or Manual Valve"): the same two words in the Panel's Properties (public/app.js)
export const VALVE_TYPE_WORDS = { electric: 'Motorized Valve Controlled By Skynet', manual: 'Manual Valve' };
export const PANEL_VALVE_TYPES = [PICK, ['electric', VALVE_TYPE_WORDS.electric], ['manual', VALVE_TYPE_WORDS.manual]];
export const PANEL_DIRECTIONS = [PICK, ['electric', 'Heating'], ['cool', 'Cooling']];
export const PANEL_CONTACTS = [PICK, ...POT_FLOAT_NC];
// Fixed or Movable (Rule 6.59): the Panel's own two words
export const PANEL_FLOAT_MOUNTS = [PICK, ['fixed', 'Fixed'], ['movable', 'Movable']];
export const IMPORT_MOUNT_TIP = '⟪btn:Fixed⟫ The float stays on one vessel. Its vessel is picked in the Setup Interview.\n⟪btn:Movable⟫ You move the float by hand from vessel to vessel. Brew Day asks you to put it in place before it is used.';
// the Contact column's Hover Help (OakBarn Brewery, 2026-12-18, his Floats page picture, word for word): each choice drawn as it looks
export const CONTACT_TIP = '⟪btn:Normally Open⟫ The Float is made when the Float is floated.\n⟪btn:Normally Closed⟫ The Float is made when the Float is no longer floated.';
// the Panel's kind of Device for a choice above: [words, type, Type ID, settings]
export const panelKind = words => [...DIGITAL_INPUT_KINDS, ...TEMP_PROBE_KINDS, ...ANALOG_SENSOR_KINDS].find(([l]) => l === words) ?? null;
const findKind = (kinds, test) => kinds.find(k => test(k[3] ?? {}, k[0]))?.[0] ?? '';
// Which boxes are mandatory (Rule 18.33, OakBarn Brewery 2026-11-09: "If something is needed for something to work, like a Hall Effect
// Flow Meter, that field cannot become blank ... Volts, Amps, Watts might be good info for a User to look at, but they do not affect the
// Program or an Arduino"): a box the program or the board needs is mandatory; handy information is optional. A box needed by some types
// only has need(row): true = mandatory (blank = a pop-up, fill it or leave the page), false = greyed (notUsed says why), undefined = no type yet.
// Comes in as (Rule 6.49): every choice is the ONE Gas Burner Device (OakBarn Brewery, 2026-12-21: "Gas Burner as sort of a bundled Skynet
// Device type (that cannot be un bundled"), by its Method: Direct, Hysteresis or Duty Cycle (no PID or Deadband for gas: a BruControl PID or
// Deadband burner starts on Hysteresis, the nearest), or Integrated (Control and Ignition), which lights and runs itself
export const BURNER_AS = [['', 'Choose'], ['onoff', 'Gas Burner: Direct (On / Off)'], ['hysteresis', 'Gas Burner: Hysteresis (by its probe)'], ['dutyCycle', 'Gas Burner: Duty Cycle'],
  ['integrated', 'Gas Burner: Integrated (Control and Ignition)']];
export const BURNER_AS_KEYS = BURNER_AS.map(([k]) => k).filter(Boolean);
export const BURNER_AS_TIP = 'What it becomes in Skynet: always one Gas Burner on its Port (its Gas Valve, with its Igniter built in), run by the Method picked.\n'
  + 'Direct: open or shut, by a click or a Process. Hysteresis: on below the Setpoint by its probe, off at it. Duty Cycle: on for a % of each cycle.\n'
  + 'Integrated: a burner with its own control and ignition; its Port only turns it On and Off.\nIt starts on the way BruControl ran it (a PID or Deadband starts on Hysteresis).';
// a BruControl method as a Gas Burner's (PID, Deadband, Precise, PWM: Hysteresis)
export const burnerAsOf = m => ['onoff', 'hysteresis', 'dutyCycle'].includes(m) ? m : m ? 'hysteresis' : 'onoff';
// Glycol Chillers (OakBarn Brewery, 2026-12-20: "if you run into something like this in the scripts, give the user a choice on how
// controlled"; Rule 6.48): an output named for a glycol chiller (Abenaki's "Chiller", a Script turns it on for the whole fermentation)
// comes in as the Ferment Chiller Device on its Port, run by the way picked here. OakBarn Brewery, 2026-12-21, his markup: "Since this
// has a Port, Manual is out. And Ferment Chiller: Direct (Just On and Off) is the same as Plain Output. And Hysteresis and Duty Cycle
// need to be Skynet Controlled": "On/Off (Glycol Chiller Controlled Externally)"
// PR 965 test run, item 12 (OakBarn Brewery, 2026-12-22: "On/Off (Not Controlled) as another option"; "He would know when he answers
// the question so I say leave them all. A user could create a DIY chiller that is only On/Off with no control"): a fourth choice for a
// chiller with no temperature control of its own. Skynet switches its Port the same way as On/Off; the words say nothing stops it.
export const CHILLER_AS = [['', 'Choose'], ['onoff', 'On/Off (Glycol Chiller Controlled Externally)'], ['onoffNC', 'On/Off (Not Controlled)'], ['hysteresis', 'Hysteresis (Skynet Controlled, by its glycol probe)'],
  ['dutyCycle', 'Duty Cycle (Skynet Controlled, not recommended)']];
export const CHILLER_AS_KEYS = CHILLER_AS.map(([k]) => k).filter(Boolean);
export const CHILLER_AS_TIP = 'What it becomes in Skynet: a Ferment Chiller on its Port, with the glycol chiller picture.\n'
  + 'On/Off: the glycol chiller\'s own thermostat holds the glycol; Skynet only turns its Port On or Off (the way a Script that turns it on for the whole fermentation ran it).\n'
  + 'On/Off (Not Controlled): a chiller with no temperature control of its own. Nothing stops it once it is On, so it can run until the glycol is too cold (frozen glycol, ice on the lines): turn it Off yourself, or pick Hysteresis.\n'
  + 'Hysteresis or Duty Cycle: Skynet runs it. Hysteresis turns it On and Off by its glycol probe; Duty Cycle is not recommended: it does not look at the glycol temperature, and a short cycle is hard on a compressor (it starts with a 30 minute cycle).\n'
  + 'Another way can be picked later in Skynet with one click.';
export const IGNITER_BURNER_TIP = 'The Gas Burner this igniter lights. It becomes that Burner\'s built-in Igniter (it keeps its own Port) and is sparked when the Burner turns On. It starts on the burner named for the same vessel. Pick one… if it lights no Gas Burner you import.';
export const PART_PAGES = [
  // Only what reaches Skynet is asked (OakBarn Brewery, 2026-12-16: "If the Pump Type, Pump Power, and Pump Control do not come over to
  // Skynet, remove them"; heaters: "Get rid of Watts and Volts"; Gas Burners: "Get rid of everything to the right of Port"): those pages
  // keep the Label, Show, Belongs To and Import columns; the Panel's Properties and the Setup Interview ask the rest
  { kind: 'pump', title: 'Pumps', one: 'Pump', fields: [] },
  // "Heating Elements is not a good name for both Heating and Cooling, maybe Electric Temperature Control" (OakBarn Brewery, 2026-12-16):
  // the Importer page only; the Panel's Heating Element Device keeps its name
  { kind: 'heater', title: 'Electric Temperature Control', one: 'Electric heater or cooler', methods: true, fields: [
    { k: 'source', name: 'Direction', list: PANEL_DIRECTIONS }] },
  // the review count line says what a Gas Burner is in BruControl (OakBarn Brewery, 2026-12-27: "Gas Burners (a Gas Valve) 2")
  // Gas Burners (OakBarn Brewery, 2026-12-15): like the Panel, one Gas Burner Device (Rule 6.49), its Igniter built in
  // Comes in as: its Method, or Integrated (BURNER_AS above)
  { kind: 'burner', title: 'Gas Burners', count: 'Gas Burners (a Gas Valve)', one: 'Gas Burner', fields: [
    { k: 'as', name: 'Comes in as', list: BURNER_AS, colHelp: BURNER_AS_TIP }] },
  // Igniters (OakBarn Brewery, 2026-12-31: "The ignitors need their own category as they are DO@Igniter"; "Maybe add the ignitors here in
  // their own section as they go with the valves": a section of the Gas Burners page, not a step of its own): an Electronic igniter on its own
  // Port, DO@Igniter, joined to the Gas Burner it lights (Rule 6.49). It starts on the burner named for the same vessel
  { kind: 'igniter', title: 'Igniters', one: 'Igniter', fields: [
    { k: 'burner', name: 'Gas Burner it lights', burnerPick: true, optional: true, colHelp: IGNITER_BURNER_TIP }] },
  // every answer below reaches Skynet (OakBarn Brewery, 2026-12-16: "Make sure that all answers in the import interview are transferred to
  // Skynet"); a box with no place in the Panel is not asked
  { kind: 'probe', title: 'Temperature Probes', one: 'Probe', fields: [
    { k: 'probe', name: 'Probe Type', list: PANEL_PROBES }] },
  { kind: 'valve', title: 'Valves', one: 'Valve', fields: [
    // a must (2026-12-31, Rule 18.33: OakBarn Brewery decides); a Manual Valve keeps its Port, as in the Panel (Help 29)
    { k: 'valve', name: 'Valve type', list: PANEL_VALVE_TYPES,
      colHelp: 'Motorized Valve Controlled By Skynet: Skynet opens and closes it by its Port. Manual Valve: you turn it by hand; a Process asks you and waits for Done. A Manual Valve keeps its Port, so it can be put back to Motorized later.' }] },
  { kind: 'flow', title: 'Flow Meters', one: 'Flow Meter', fields: [
    // a 4-20 mA meter on an analog Port (his ifm SM6004s, 2026-12-31) reads the rate itself: no pulses, so the box is greyed for it
    { k: 'pulses', name: 'Pulses per unit (from the meter\'s data sheet)', number: true, optional: true, need: d => d.analog ? false : undefined,
      notUsed: 'A 4-20 mA flow meter on an analog Port reads the flow rate itself, so it has no pulses.' }] },
  { kind: 'ph', title: 'pH Meters', one: 'pH Meter', fields: [
    { k: 'signal', name: 'Device type', list: PANEL_ANALOG, optional: true }] },
  { kind: 'pressure', title: 'Pressure Sensors (PSI)', one: 'Pressure Sensor', fields: [
    { k: 'sensor', name: 'Device type', list: [...PANEL_ANALOG, ...kindList(DIGITAL_INPUT_KINDS)], optional: true },
    { k: 'range', name: 'Value at highest signal', number: true, optional: true }] },
  { kind: 'hydro', title: 'Hydrometers', one: 'Hydrometer', fields: [
    { k: 'hydro', name: 'Hydrometer type', list: HYDROS },
    // Tilt Color and Hardware ID are mandatory (OakBarn Brewery, 2026-11-09): a Tilt must have its Color, every other kind its
    // Hardware ID; the one its type does not use is greyed out. need(row): true = mandatory, false = greyed, undefined = no type yet
    { k: 'color', name: 'Tilt Color (a Tilt only)', list: TILT_COLORS, optional: true, need: d => d.hydro ? isTiltKind(d.hydro) : undefined,
      notUsed: 'Not used by this kind of hydrometer: only a Tilt has a Color', blank: 'The Color for a Tilt cannot be left blank. Choose a Color.' },
    { k: 'hwId', name: 'Hardware ID (not a Tilt: its Name or ID)', text: true, optional: true, need: d => d.hydro ? !isTiltKind(d.hydro) : undefined,
      notUsed: 'Not used by this kind of hydrometer: a Tilt is told apart by its Color' }] },
  { kind: 'volume', title: 'Volume Meters', one: 'Volume Meter', fields: [
    { k: 'meter', name: 'Device type', list: PANEL_ANALOG, optional: true },
    { k: 'most', name: 'Value at highest signal', number: true, optional: true }] },
  // only the Contact reaches Skynet (OakBarn Brewery, 2026-12-16: "Make sure that the Float Type and Contact are updated in Skynet Panel"):
  // it is the Float's Active Low (Normally Closed = Active Low); the Panel's Float / level switch has no Float type, so it is not asked
  { kind: 'float', title: 'Floats', one: 'Float', fields: [
    { k: 'contact', name: 'Contact', list: PANEL_CONTACTS, colHelp: CONTACT_TIP },
    // Fixed or Movable (OakBarn Brewery, 2026-12-24: "A float can be on a vessel or movable", Rule 6.59): it starts Fixed; the vessel of a
    // Fixed float is picked in the Setup Interview (Vessel parts, or 8. Float/Level on its vessel)
    { k: 'mount', name: 'Fixed or Movable', list: PANEL_FLOAT_MOUNTS, colHelp: IMPORT_MOUNT_TIP }] },
  { kind: 'din', title: 'Digital Inputs (DIN)', one: 'Digital Input', fields: [
    { k: 'input', name: 'Device type', list: PANEL_INPUTS }] },
  // Ferment Heating and Ferment Cooling (OakBarn Brewery markup, 2026-12-20, his Assign page list: "13. Ferment Heating", "14. Ferment
  // Cooling"): a fermentor's heater and its cooler (freezer, fridge, glycol valve or chiller) have their own pages, so a fermentor's
  // cooling output no longer lands on Other items. Run like a Heating Element (Rule 6.19), the page says the Direction
  { kind: 'fermheat', title: 'Ferment Heating', one: 'Fermentor heater', methods: true, fields: [] },
  { kind: 'fermcool', title: 'Ferment Cooling', one: 'Fermentor cooler', methods: true, fields: [] },
  { kind: 'gchiller', title: 'Glycol Chillers', one: 'Glycol chiller', fields: [
    { k: 'as', name: 'Comes in as', list: CHILLER_AS, colHelp: CHILLER_AS_TIP },
    // the probe a Hysteresis chiller is run by, shown so it is not picked silently (item 12): it starts on the probe named for chilling or
    // the glycol; Pick one… when none is found (set it in Skynet then)
    // PR 965 test run, new item 8 (OakBarn Brewery, 2026-12-22: "A user could have a probe that he uses to show the Glycol Temperature
    // even if it is externally controlled or not at all"): offered with every choice; only Hysteresis switches the chiller by it, with
    // the others it only shows the glycol temperature (a Direct chiller has no method; Duty Cycle runs by the clock, lib/control.js)
    { k: 'probe', name: 'Glycol probe', probePick: true, optional: true,
      colHelp: 'The temperature probe in the glycol. With Hysteresis it turns the chiller On and Off; with the other choices it only shows the glycol temperature. It starts on the probe named for the chiller or the glycol.' }] },
  // Fans, Contactors and Alarm Lights (OakBarn Brewery, 2026-12-31: "add Fan and Contactor types with their own dialogs"; "the Manual Alarm
  // is a Light (and could have optional Horn or Siren)"; "they are one unit or the SSR could run both so no need for extra port"): each has
  // its own page and comes into Skynet as its own Device (Rule 6.63). A Contactor names the heater it powers (optional, a guess by its
  // name); an Alarm Light says what comes on with it, which is only a description (one Port either way)
  { kind: 'fan', title: 'Fans', one: 'Fan', fields: [] },
  { kind: 'contactor', title: 'Contactors', one: 'Contactor', fields: [
    { k: 'which', name: 'Which one', list: [PICK, ...SAFETY_KINDS], colHelp: 'A Contactor or a Safety Relay: both work the same way in Skynet. It only says which one you have.' },
    { k: 'feeds', name: 'Powers (Heating Element)', heaterPick: true, optional: true,
      colHelp: 'The heater this Contactor powers. In Skynet that heater names it as its Contactor or Safety Relay (it can be changed in the heater\'s Properties), and a Process that turns the heater On turns the Contactor On first. It starts on the heater named like it.' }] },
  { kind: 'alight', title: 'Alarm Lights', one: 'Alarm Light', fields: [
    { k: 'sound', name: 'Comes on with it', list: [PICK, ...ALARM_SOUNDS],
      colHelp: 'What comes on with the light on the same Port: nothing, or a Horn or Siren built in or added. It only says what you have; Skynet switches the Port the same way.' }] },
  // The plain Panel types (OakBarn Brewery, 2026-12-21: "all categories need to be in the DDLB including generic ones", he picked the
  // plain Panel types): an item put here comes into Skynet as that plain Device, whatever its name made the Importer guess. A Port can only
  // be what its wiring is, so each lists the BruControl Port kinds it fits (GENERIC_PORTS); Belongs To greys out the ones that do not fit
  { kind: 'gdo', title: 'Digital Output (Relay / SSR)', one: 'Digital Output', fields: [], generic: 'digitalOut' },
  { kind: 'gdi', title: 'Digital Input', one: 'Digital Input', fields: [], generic: 'digitalIn' },
  { kind: 'gai', title: 'Analog Input', one: 'Analog Input', fields: [], generic: 'analogIn' },
  { kind: 'gpwm', title: 'PWM Output', one: 'PWM Output', fields: [], generic: 'pwmOut' },
  // Other items: Label, Show, Belongs To and Import only; the old Skynet type box did not reach Skynet (OakBarn Brewery, 2026-12-16)
  { kind: 'other', title: 'Other items', one: 'Item', fields: [] }];
// the order of the pages (OakBarn Brewery markup, 2026-12-15: "Note the order of the dialogs"); the Vessels page comes after Floats
const PAGE_ORDER = ['pump', 'heater', 'burner', 'igniter', 'probe', 'valve', 'flow', 'pressure', 'hydro', 'volume', 'float', 'ph', 'din', 'fermheat', 'fermcool', 'gchiller', 'fan', 'contactor', 'alight', 'gdo', 'gdi', 'gai', 'gpwm', 'other'];
// the BruControl Port kinds each plain Panel type fits: any output pin can switch On / Off; a PWM output needs a PWM pin
export const GENERIC_PORTS = {
  gdo: ['DigitalOutPort', 'HysteresisPort', 'DutyCyclePort', 'PIDPort', 'PWMOutPort'],
  gdi: ['DigitalInPort', 'CounterPort'],
  gai: ['AnalogInPort'],
  gpwm: ['PWMOutPort', 'PIDPort'] };
export const GENERIC_TYPE = { gdo: 'digitalOut', gdi: 'digitalIn', gai: 'analogIn', gpwm: 'pwmOut' };
// true when the item's Port can be that page (every page but the four plain types fits any Port)
export const genericFits = (kind, portKind) => !GENERIC_PORTS[kind] || GENERIC_PORTS[kind].includes(portKind);
PART_PAGES.sort((a, b) => PAGE_ORDER.indexOf(a.kind) - PAGE_ORDER.indexOf(b.kind));
// the kind of an item on a board port, for the item pages
const PH = /(^|[^a-z])ph([^a-z]|$)/i, PRESS = /psi|pressure|press(^|[^a-z])|spund|\bbar\b/i, FLOWW = /flow|(^|[^a-z])fm ?\d/i, HYDRO = /tilt|hydrometer|ispindel|rapt|plaato|gravity/i;
const GAS = /burner|(^|[^a-z])gas([^a-z]|$)|propane|natural ?gas/i;
export const FERMW = /(?<![a-z0-9])(?:ferm\w*|fv[ _-]?[1-9]?|conical|unitank)(?![a-z])/i, COOLW = /cool|chill|glycol|freez|fridge/i;
// Rule 6.63 words: a contactor; a fan (not a fermentor's cooling fan); an alarm light, beacon, strobe or stack light (ManualAlarm, Alarm Light)
export const CONTACTORW = /contactor|safety ?relay/i, FANW = /fans?(?![a-z])/i;
export const ALIGHTW = /alarm|beacon|strobe|stack ?light|warning ?light|siren|horn/i;
const VOLW = /volume|level|(^|[^a-z])vol([^a-z]|$)|scale|load ?cell/i, FLOATW = /float/i;
// A plain starting Label for an item with no Display Name (OakBarn Brewery, 2026-12-31: "if the name seems not plain like those Flow Meters
// take part of the name or the category and make them sm6004_N or Flow Meter_N"): the BruControl name less its Interface and Port
// (MB_66_), its kind (do, di, ai, pwm ...) and its Workspace ending (_B1, _Wo1), its words split (BrewKettle -> Brew Kettle):
// MB_66_sm6004_BK_Meter_B1 -> sm6004 BK Meter. '' when nothing readable is left (the Importer then uses the category and a number)
const KIND_WORDS = /^(do|di|ai|ao|pwm|hys|pid|duty|dc|din|dout|analog|digital)$/i;
export function plainLabel(bruName) {
  let w = String(bruName ?? '').trim().split(/[_\s]+/).filter(Boolean);
  if (w.length > 2 && /^[A-Za-z]+[0-9]*$/.test(w[0]) && /^[A-Za-z]?\d+$/.test(w[1])) w = w.slice(2);      // MB_66_ / BK_D5_
  while (w.length > 1 && KIND_WORDS.test(w[0])) w = w.slice(1);
  if (w.length > 1 && /^[A-Za-z]{1,3}\d{1,2}$/.test(w.at(-1))) w = w.slice(0, -1);      // _B1, _Wo1, _V1
  const out = w.join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\d)([A-Z][a-z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
  return /[A-Za-z]{2}/.test(out) ? out.slice(0, 40) : '';
}
export const IGNITER_WORD = /ignit|spark/i;
// an Igniter's first guess for its Gas Burner (2026-12-31): the burner named for the same vessel. The vessel words of a name are its
// BruControl name less the Interface, Port, kind and the igniter / burner words (MB_23_do_BrewKettleIgnitor_Wo1 -> brewkettle).
// burners: [{ bru, display }]; null when none fits
const vesselStem = n => String(n ?? '').replace(/^.*?_(do|pwm|hys|duty|pid)_/i, '').replace(/_[^_]*$/, '').replace(/ignit(e|er|or|ion)?|spark(er)?|burner|gas|valve|cntl|control/ig, '').replace(/[^a-z0-9]/ig, '').toLowerCase();
export function igniterBurnerGuess(igBru, burners = []) {
  const stem = vesselStem(igBru); if (!stem) return null;
  const words = b => `${vesselStem(b.bru)} ${String(b.display ?? '').replace(/[^a-z0-9]/ig, '').toLowerCase()}`;
  return burners.find(b => vesselStem(b.bru) === stem)?.bru ?? burners.find(b => words(b).includes(stem))?.bru ?? null;
}
export const isIgniter = (e, t = textOf(e)) => !!e && !e.gasBurner && e.subtype !== 'pump' && e.subtype !== 'valve' && (e.type === 'digitalOut' || !e.type) && (!!e.igniter || IGNITER_WORD.test(t));
export function itemKind(e, ferm = '') {
  if (!e) return 'other';
  const t = textOf(e);
  if (e.subtype === 'fermChiller' || e.chillerBru) return 'gchiller';      // a glycol chiller (Rule 6.48), whatever it comes in as
  // the Import already made it a Valve (a Pump Valve with its Close circuit): never the Pumps page by its pump word (OakBarn Brewery, 2026-12-31)
  if (e.subtype === 'pump' || (e.subtype !== 'element' && e.subtype !== 'valve' && pumpByName(e, t) && PUMP_TYPES.has(e.type))) return 'pump';
  // a fermentor's heater or cooler (2026-12-20): one a Fermentor Control runs (ferm = 'heat' | 'cool'), or an output named for a
  // fermentor (Ferm1Cool, FV2 Heat) that heats or cools, by fixed words in its name
  // a Contactor, a Fan or an Alarm Light on an output (Rule 6.63), by fixed words in its name; before the heater words, so RIMs_Contactor_Heat
  // is a Contactor and Hot Break Fan a Fan
  const ownOut = ['digitalOut', 'pwmOut'].includes(e.type) || HEAT_TYPES.has(e.type);
  const made = { fan: 'fan', contactor: 'contactor', alarmLight: 'alight' }[e.subtype];      // already made one by the import: it stays on its page
  if (made) return made;
  if (ownOut && !e.gasBurner && !e.igniter && e.subtype !== 'valve' && e.subtype !== 'pump') {
    if (CONTACTORW.test(t)) return 'contactor';
    if (FANW.test(t) && !COOLW.test(t.replace(FANW, ''))) return 'fan';
    if (ALIGHTW.test(t) && !HEAT_TYPES.has(e.type)) return 'alight';
  }
  if (ferm === 'heat') return 'fermheat';
  if (ferm === 'cool') return 'fermcool';
  if ((e.subtype === 'element' || HEAT_TYPES.has(e.type) || e.type === 'digitalOut') && !e.gasBurner && FERMW.test(t) && !/valve|butterfly/i.test(t)) {
    const cool = COOLW.test(t), heat = /heat|warm/i.test(t);
    if (cool && !heat) return 'fermcool';
    if (heat && !cool) return 'fermheat';
  }
  // a burner's igniter (OakBarn Brewery, 2026-12-31: "The ignitors need their own category as they are DO@Igniter"): the Igniters page,
  // where it is joined to the Gas Burner it lights (Rule 6.49: built into its Burner, keeping its own Port)
  if (isIgniter(e, t)) return 'igniter';
  // a gas burner (its gas valve, run like a Heating Element or switched on / off): the Gas Burners page
  if (e.gasBurner || ((e.subtype === 'element' || HEAT_TYPES.has(e.type) || e.type === 'digitalOut' || e.type === 'pwmOut') && GAS.test(t) && !/ignit/i.test(t))) return 'burner';
  if (e.subtype === 'element' || HEAT_TYPES.has(e.type)) return 'heater';
  if (e.type === 'flowMeter' || (FLOWW.test(t) && /analogIn|digitalIn/.test(e.type) && !/temp/i.test(t))) return 'flow';
  // an ifm SM flow meter (sm6004 ... Meter) read on an analog pin, not its temperature output (2026-12-15)
  if (e.type === 'analogIn' && /(^|[^a-z])sm\d{4}/i.test(t) && /meter|flow/i.test(t) && !/temp/i.test(t)) return 'flow';
  // the temperature output of a 4-20 mA flow meter (ifm SM6004 ... Temp, OakBarn Brewery 2026-12-31: "It is not a probe but part of the flow
  // meter"): no Probe Type fits it, so it comes in as a plain Analog Input on its own Port, its reading as BruControl scaled it
  if (isMeterTemp(e)) return 'gai';
  if (isProbe(e)) return 'probe';
  // the Import already made it a Valve (its Skynet name has Valve_E): the Valves page (OakBarn Brewery, 2026-12-15, his Other items picture)
  if (e.subtype === 'valve' && VALVE_TYPES.has(e.type)) return 'valve';
  // a PWM output named for heat (RIMs PWM, ..._Heat): a Heating Element
  if (e.type === 'pwmOut' && /heat|rims|element/i.test(t) && !PUMP.test(t)) return 'heater';
  if (VALVE.test(t) && !NOT_VALVE.test(t) && VALVE_TYPES.has(e.type)) return 'valve';
  if (e.type === 'analogIn' && PH.test(t)) return 'ph';
  if (e.type === 'analogIn' && PRESS.test(t)) return 'pressure';
  if (e.type === 'hydrometer' || (HYDRO.test(t) && /analogIn|digitalIn/.test(e.type))) return 'hydro';
  if ((e.type === 'analogIn' || e.type === 'scale') && VOLW.test(t)) return 'volume';
  if (e.type === 'digitalIn' && FLOATW.test(t)) return 'float';
  if (e.type === 'digitalIn') return 'din';
  return 'other';
}
// the first guesses for an item's details (each one can be changed)
export function guessPartDetails(e, kind) {
  const t = textOf(e);
  if (kind === 'gchiller') return { as: e.chillerBru || (e.subtype === 'fermChiller' ? startMethodOf(e) : 'onoff') };
  if (kind === 'pump') return {};      // nothing on the Pumps page reaches Skynet, so nothing is asked (OakBarn Brewery, 2026-12-16)
  if (kind === 'fermheat' || kind === 'fermcool') { const g = guessPartDetails(e, 'heater'); return { methods: g.methods, primary: g.primary }; }
  if (kind === 'heater') {
    // it starts with the method BruControl ran it by (a Hysteresis Element starts on Hysteresis), else Direct
    const w = /(\d{3,5}) ?w\b/i.exec(t), start = e.heatMethod || (HEAT_TYPES.has(e.type) ? e.type : 'onoff');
    // the method it starts with is the one that counts (OakBarn Brewery, 2026-12-15: "Heating element method choice should be the
    // primary source as the others can be accessed anytime in Skynet. And a DDLB")
    const ms = ['onoff', start];
    const source = /cool|chill|glycol|freez/i.test(t) ? 'cool' : 'electric';
    return { source, watts: w && source === 'electric' ? Number(w[1]) : '', volts: source !== 'electric' ? '' : /240/.test(t) ? 'ac240' : /120/.test(t) ? 'ac120' : '', methods: [...new Set(ms)], primary: start };
  }
  if (kind === 'burner') {
    const start = e.heatMethod || (HEAT_TYPES.has(e.type) ? e.type : 'onoff');
    return { as: burnerAsOf(start), gas: /natural|(^|[^a-z])ng([^a-z]|$)/i.test(t) ? 'ng' : /low ?pressure|lp ?reg/i.test(t) ? 'lplp' : /propane|high ?pressure/i.test(t) ? 'hplp' : '',
      igniter: '', flameOut: '', methods: [...new Set(['onoff', start])], primary: start };
  }
  if (kind === 'probe') {      // the Panel's Probe Type this item already has (BruControl's probe kind), else by its name
    // BruControl's NTC probes carry their own Steinhart-Hart numbers and no Beta: the Panel's BCS-462 type (BruControl's kind of probe)
    const has = e.type === 'temperature' && e.sensor ? (e.sensor === 'ntc' && !e.beta ? findKind(TEMP_PROBE_KINDS, x => x.beta === 3977)
      : findKind(TEMP_PROBE_KINDS, x => x.sensor === e.sensor && (!x.r0 || x.r0 === e.r0) && (!x.beta || x.beta === e.beta))) : '';
    return { probe: has || (/pt ?1000/i.test(t) ? findKind(TEMP_PROBE_KINDS, x => x.sensor === 'pt1000') : /pt ?100|rtd/i.test(t) ? findKind(TEMP_PROBE_KINDS, x => x.sensor === 'pt100')
      : /ntc|thermistor|10k/i.test(t) ? findKind(TEMP_PROBE_KINDS, x => x.sensor === 'ntc') : e.type === 'temperature' ? findKind(TEMP_PROBE_KINDS, x => x.sensor === 'ds18b20') : '') };
  }
  if (kind === 'valve') return { valve: e.valveType === 'manual' || /manual|hand/i.test(t) ? 'manual' : 'electric' };
  if (kind === 'other') return {};
  if (kind === 'flow') return { pulses: Number.isFinite(e.pulsesPerUnit) ? e.pulsesPerUnit : '' };
  if (kind === 'ph') return { signal: e.type === 'analogIn' ? findKind(ANALOG_SENSOR_KINDS, x => x.units === 'pH') : '' };
  if (kind === 'pressure') return { sensor: e.type === 'analogIn' ? findKind(ANALOG_SENSOR_KINDS, x => x.units === 'psi') : e.type === 'digitalIn' ? findKind(DIGITAL_INPUT_KINDS, x => x.mode === 'switch') : '', range: Number.isFinite(e.rangeHigh) ? e.rangeHigh : '' };
  if (kind === 'hydro') return { hydro: e.model || (/tilt ?pro/i.test(t) ? 'tiltPro' : /tilt/i.test(t) ? 'tilt' : /ispindel/i.test(t) ? 'ispindel' : /gravitymon/i.test(t) ? 'gravitymon' : /rapt/i.test(t) ? 'raptPill' : /plaato/i.test(t) ? 'plaato' : ''),
    color: e.color || TILT_COLOR_NAMES.find(c => new RegExp(`\\b${c}\\b`, 'i').test(t)) || '', hwId: e.hwId || '' };
  if (kind === 'volume') return { meter: e.type === 'analogIn' ? findKind(ANALOG_SENSOR_KINDS, x => x.units === 'L') : '', most: Number.isFinite(e.rangeHigh) ? e.rangeHigh : '' };
  if (kind === 'float') return { contact: e.activeLow === true ? 'nc' : e.activeLow === false ? 'no' : '', mount: e.floatMount === 'movable' ? 'movable' : 'fixed' };
  if (kind === 'din') return { input: findKind(DIGITAL_INPUT_KINDS, x => x.mode === (e.mode || 'switch')) };
  if (kind === 'contactor') return { which: /relay/i.test(t) && !/contactor/i.test(t) ? 'relay' : 'contactor' };
  if (kind === 'alight') return { sound: /siren/i.test(t) ? 'intSiren' : /horn/i.test(t) ? 'intHorn' : 'none' };
  return {};
}
// keep only known answers (for the saved Schema); a User defined answer keeps its words (<key>User)
export function cleanPartDetails(kind, d) {
  const page = PART_PAGES.find(x => x.kind === kind), out = {};
  for (const f of page?.fields ?? []) {
    if (f.need?.(d ?? {}) === false) continue;      // greyed for this type: not kept
    const v = d?.[f.k];
    if (f.number) { const n = Number(v); if (v !== '' && v != null && Number.isFinite(n) && n >= 0 && n < 1e6) out[f.k] = n; }
    else if (f.text) { const w = String(v ?? '').trim().slice(0, 60); if (w) out[f.k] = w; }
    else if (f.portPick || f.probePick || f.heaterPick || f.burnerPick) { const w = String(v ?? '').trim().slice(0, 80); if (w) out[f.k] = w; }
    else if (v && f.list.some(([k]) => k === v)) {
      out[f.k] = v;
      if (v === 'user') { const w = String(d?.[f.k + 'User'] ?? '').trim().slice(0, 60); if (w) out[f.k + 'User'] = w; }
    }
  }
  if (page?.methods) {
    const keys = METHOD_COLS.map(([k]) => k);
    const ms = [...new Set(['onoff', ...(Array.isArray(d?.methods) ? d.methods : []).filter(k => keys.includes(k))])];
    out.methods = keys.filter(k => ms.includes(k));
    out.primary = ms.includes(d?.primary) ? d.primary : 'onoff';
    const ov = (Array.isArray(d?.override) ? d.override : []).filter(k => ms.includes(k) && (NOT_RECOMMENDED[kind]?.[k] || (HEAT_KINDS.includes(kind) && methodAdvice(k, 'cool') === 'not')));
    if (ov.length) out.override = ov;
  }
  return out;
}
// ---- The Vessels page (OakBarn Brewery, 2026-11-08): each vessel found, with what the import could tell about it, from the names
// of its items and the Scripts: its heaters, its probe (a thermowell with a probe), a Tangential inlet (or a whirlpool), a Steam
// Slayer, a Sparge Arm, a HERMS Coil. Manual valves are never in BruControl, so they are asked: None, Manual Ball Valve or Manual
// Butterfly Valve, None to start. Every found answer is a guess the brewer can change.
export const VESSEL_PARTS = [['tangential', 'Tangential Inlet', /tangent|whirl ?pool/i], ['steamSlayer', 'Steam Slayer', /steam ?slayer/i],
  ['spargeArm', 'Sparge Arm', /sparge/i], ['herms', 'HERMS Coil', /herms/i]];
const HEAT_TYPES = new Set(['hysteresis', 'pid', 'dutyCycle', 'deadband']);
// every BruControl probe found (a temperature item, or an analog input named like a probe), for the Thermowell dropdown
export const SM_METER = /(^|[^a-z])sm\d{4}/i;
export const isMeterTemp = e => e?.type === 'analogIn' && SM_METER.test(textOf(e)) && /temp/i.test(textOf(e));
const isProbe = e => e.type === 'temperature' || (e.type === 'analogIn' && /temp|probe|rtd|ntc|pt ?100/i.test(textOf(e)));
export function findProbes(conv) {
  return (conv?.elements ?? []).filter(isProbe).map(e => ({ id: e.name, label: e.bru?.name || e.label || e.name }));
}
// every BruControl heating element found (a PID, Hysteresis, Duty Cycle or Deadband, or a Heating Element), for the Heater dropdown
// a heater: a Heating Element, a heating control, or a Gas Valve (the Burner, Rule 2.75)
const heats = e => e.subtype === 'element' || HEAT_TYPES.has(e.type) || !!e.gasBurner;
export function findHeaters(conv) {
  return (conv?.elements ?? []).filter(heats).map(e => ({ id: e.name, label: e.bru?.name || e.label || e.name }));
}
export function findVesselDetails(conv, scripts = [], vessels = []) {
  const els = conv?.elements ?? [];
  const out = {};
  for (const v of vessels) {
    const re = VESSEL_KINDS.find(k => k.key === v.key)?.re ?? word(v.name.replace(/[^\w ]/g, ''));
    const mine = els.filter(e => re.test(textOf(e)));
    const lines = [...mine.map(textOf), ...scripts.flatMap(s => `${s.name}\n${s.text}`.split(/\r?\n/)).filter(l => re.test(l))].join('\n');
    const lab = e => e.bru?.name || e.label || e.name;      // the BruControl name during the interview
    const heaters = mine.filter(heats).map(e => ({ id: e.name, label: lab(e) }));
    const probe = mine.find(e => e.type === 'temperature') ?? mine.find(isProbe);
    // Motorized Ball Valve (OakBarn Brewery, 2026-11-08): picked from every motorized valve found; the guess is the vessel's own valve
    const valve = mine.find(e => VALVE.test(textOf(e)) && !NOT_VALVE.test(textOf(e)) && VALVE_TYPES.has(e.type) && !e.integratedIn);
    const d = { heaters, probe: probe ? { id: probe.name, label: lab(probe) } : null, motorValve: valve?.name ?? '',
      heater: heaters[0] ?? null,
      found: { ...(valve ? { motorValve: true } : {}), ...(probe ? { probe: true } : {}), ...(heaters.length ? { heater: true } : {}) } };
    const has = {};
    for (const [k, , rx] of VESSEL_PARTS) has[k] = rx.test(lines);
    // the fields and choices of the Skynet Panel's Setup Interview (OakBarn Brewery, 2026-12-15: "Set the field data and choices like the
    // interview in the skynet panel"; public/vesselpot.js lists). Each answer is a guess from the names and Scripts; the brewer changes it.
    // Outlet: a Hot Side vessel starts where the Interview starts (Front Low Center), a Fermentor at None
    d.outlet = v.side === 'cold' ? 'none' : 'low';
    // Drain Valve: the vessel's motorized valve when one is found, else the Interview's first choice
    d.outletValve = d.outlet === 'none' ? '' : valve ? 'motor' : 'mballElbow';
    // a whirlpool pump puts its wort back into the Boil Kettle through a tangential inlet
    if (v.key === 'BK' && !has.tangential && els.some(e => /whirl ?pool/i.test(textOf(e)))) has.tangential = true;
    d.tangential = has.tangential ? 'left' : 'none';
    d.tangentialValve = has.tangential ? 'mballElbow' : '';
    // How Heated: a heating element found, or a gas burner by name
    d.heat = heaters.some(h => !GAS.test(h.label)) ? 'element' : mine.some(e => GAS.test(textOf(e)) && !/ignit/i.test(textOf(e))) ? 'gas' : 'none';
    // and from the Scripts (OakBarn Brewery, 2026-12-15: "Is there a way for the importer to read the scripts to find this" ... "Yes"):
    // a heater the Scripts run, or a message telling the brewer to light this vessel (a burner lit by hand). Marked (from Script) with
    // its line; the brewer confirms it, Skynet never decides
    if (v.side !== 'cold') { const sh = heatFromScripts(re, els, scripts); if (sh && (d.heat === 'none' || sh.heat === d.heat)) {
      // lit by hand only when nothing on a Port heats it (a burner with its own gas valve is lit by Skynet)
      const was = d.heat; d.heat = sh.heat; d.heatScript = sh.line; if (sh.handLit && was === 'none') d.handLit = true; if (was === 'none') d.found.heatScript = true; } }
    // Used for (OakBarn Brewery markup, 2026-12-15: "We need the Use (BK, HLT, BK & HLT...)"): the Setup Interview's own list, a guess
    d.use = v.side === 'cold' ? '' : { HLT: 'hlt', MLT: 'mlt', BK: 'bk' }[v.key] ?? '';
    // Sparge Return and Steam Slayer are two answers, as in the Interview; a found one starts at Front High Right
    d.sparge = has.spargeArm ? 'right' : 'none';
    d.steam = has.steamSlayer ? 'right' : 'none';
    // HERMS Coil starts at None; a Script that mentions one only says so
    d.herms = 'none';
    for (const [k, on] of [['tangential', has.tangential], ['sparge', has.spargeArm], ['steam', has.steamSlayer], ['herms', has.herms], ['heat', d.heat === 'gas']]) if (on) d.found[k] = true;
    out[v.key] = d;
  }
  return out;
}
// How a vessel is heated, read from the Scripts (2026-12-15): first a heater Element (named in quotes) that a Script switches or gives a
// Target, named for this vessel; else a message that tells the brewer to light it ("Light Boil Kettle Now": a gas burner lit by hand)
// or to turn on its element. Returns { heat, line, handLit } or null.
export function heatFromScripts(re, els = [], scripts = []) {
  const heaters = new Map(els.filter(e => heats(e) && e.bru?.name).map(e => [e.bru.name.toLowerCase(), e]));
  const lines = scripts.flatMap(s => String(s.text ?? '').split(/\r?\n/)).map(l => l.replace(/\/\/.*$/, '').trim()).filter(Boolean);
  for (const l of lines) for (const [, n] of l.matchAll(/"([^"]+)"\s+(?:Target|Enabled|State|Output)\b/gi)) {
    const e = heaters.get(n.toLowerCase());
    if (e && re.test(n)) return { heat: GAS.test(n) ? 'gas' : 'element', line: l.slice(0, 160) };
  }
  for (const l of lines) {
    if (!re.test(l) || /backlight|lamp|\bled\b/i.test(l)) continue;
    // the vessel's name right after the word (Light Boil Kettle Now, Light the HLT), so a long text that only has both words is not taken
    const after = rx => [...l.matchAll(rx)].some(m => re.test(l.slice(m.index + m[0].length, m.index + m[0].length + 24).replace(/^\s*(the|your)\s+/i, ' ')));
    if (after(/\b(light|ignite|fire up)\b/gi) && !/\belement\b/i.test(l)) return { heat: 'gas', line: l.slice(0, 160), handLit: true };
    if (after(/\b(turn on|switch on)( the)? element( in| on)?\b/gi)) return { heat: 'element', line: l.slice(0, 160) };
  }
  return null;
}
// which vessel an item belongs to, by its name (M_HLT Pump -> HLT), or ''
export function vesselOf(item, vessels) {
  const t = `${item.bru} ${item.label}`;
  return vessels.find(v => VESSEL_KINDS.find(k => k.key === v.key)?.re.test(t))?.key ?? '';
}

// ---- the ends of a link. kind: vessel (key, at = an opening), pump (id, side in/out), valve (id), tap, drain,
// qd (sex male/female, shut true = Shut-off), manifold (n), tee (n: Tee 1, 2 ...), none
export const endKey = e => !e ? '' : e.kind === 'vessel' ? `vessel:${e.key}:${e.at}` : e.kind === 'pump' || e.kind === 'valve' ? `${e.kind}:${e.id}`
  : e.kind === 'qd' ? `qd:${e.sex || 'male'}:${e.shut ? 'shut' : 'open'}:${e.n ?? 1}` : e.kind === 'manifold' ? `manifold:${e.n ?? 1}` : e.kind === 'tee' ? `tee:${e.n ?? 1}` : e.kind;
export const isFinal = e => ['vessel', 'tap', 'drain', 'qd', 'none'].includes(e?.kind);
export function endText(e, parts) {
  if (!e) return '';
  const find = id => [...(parts?.pumps ?? []), ...(parts?.valves ?? [])].find(i => i.id === id);
  switch (e.kind) {
    case 'vessel': return `${parts?.vessels?.find(v => v.key === e.key)?.name ?? e.key} ${openingName(e.at)}`;
    case 'pump': return `${find(e.id)?.label ?? e.id}${e.side ? ` ${e.side === 'out' ? 'Out' : 'In'}` : ''}`;
    case 'valve': return find(e.id)?.label ?? e.id;
    case 'tap': return 'Tap Water';
    case 'drain': return 'Drain';
    case 'qd': return `QD ${e.n ?? 1} (${e.sex === 'female' ? 'Female' : 'Male'}, ${e.shut ? 'Shut-off' : 'Open'})`;
    case 'manifold': return `Supply Manifold ${e.n ?? 1}`;
    case 'tee': return `Tee ${e.n ?? 1}`;
    default: return 'Not connected';
  }
}

// ---- the guesses (each one marked as a guess until the brewer OKs or changes it)
// 1. names: a vessel's own valve and pump ("M_HLT PV2", "M_HLT Pump"): its Center Bottom Outlet -> its valve -> its pump's In,
//    by Pipe ("the outlet's connected to the valve, the valve's connected to the pump"). A whirlpool pump goes back into the
//    Boil Kettle's Right Tangential.
// 2. the picture: on a Tab with a background picture (a brewer who put the buttons on a picture of the brewery), a valve that
//    sits right next to a pump is joined to that pump's In.
// The fermentor's own valves and pumps are left to the Fermentor questions.
export function guessChains(parts, { backgrounds = {}, fermenters = [] } = {}) {
  const chains = [], used = new Set(fermenters.flatMap(f => [f.feed, f.ret, f.coolPump, f.warmPump]).filter(Boolean));
  const hot = parts.vessels.filter(v => v.side === 'hot');
  const mine = (list, v) => list.filter(i => !used.has(i.id) && vesselOf(i, parts.vessels) === v.key && !COOL.test(i.bru) && !/whirlpool/i.test(i.bru));
  for (const v of hot) {
    const valves = mine(parts.valves, v), pumps = mine(parts.pumps, v);
    if (!valves.length && !pumps.length) continue;
    const steps = [...valves.map(i => ({ to: { kind: 'valve', id: i.id }, by: 'pipe', source: 'name' })),
      ...pumps.slice(0, 1).map(i => ({ to: { kind: 'pump', id: i.id, side: 'in' }, by: 'pipe', source: 'name' }))];
    for (const s of steps) used.add(s.to.id);
    chains.push({ start: { kind: 'vessel', key: v.key, at: 'cBottomOutlet' }, steps });
  }
  const bk = hot.find(v => v.key === 'BK');
  for (const p of parts.pumps) if (!used.has(p.id) && bk && /whirlpool/i.test(p.bru)) {
    used.add(p.id);
    chains.push({ start: { kind: 'pump', id: p.id, side: 'out' }, steps: [{ to: { kind: 'vessel', key: 'BK', at: 'rTangential' }, by: 'pipe', source: 'name' }] });
  }
  // the picture: only on a Tab with a background picture
  for (const val of parts.valves) {
    if (used.has(val.id) || !backgrounds[val.tab]) continue;
    const near = parts.pumps.filter(p => p.tab === val.tab && !COOL.test(p.bru) && gap(val, p) <= Math.max(40, Math.min(val.w, val.h)))
      .sort((a, b) => gap(val, a) - gap(val, b))[0];
    if (!near) continue;
    used.add(val.id);
    chains.push({ start: { kind: 'valve', id: val.id }, steps: [{ to: { kind: 'pump', id: near.id, side: 'in' }, by: 'pipe', source: 'picture' }] });
  }
  return chains;
}
// the gap between two boxes on a Tab (0 when they touch or overlap)
function gap(a, b) {
  const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w)), dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h));
  return Math.hypot(dx, dy);
}

// The Fermentor questions (Fritz, 2026-11-07: "for Fermentors we ask questions as they are likely in a different Room").
// Each starts with a guess from the names and Scripts, for example Tartan's "FV 1 ... // return glycol", "FV 2 ... // feed glycol".
export const COOLING = [['coil', 'Glycol coil inside'], ['jacket', 'Glycol jacket'], ['chamber', 'Fermentation chamber (fridge)'], ['wrap', 'Cooling wrap'], ['none', 'Not cooled']];
export const HEATING = [['none', 'Not heated'], ['pump', 'Warm water pumped through it'], ['wrap', 'Heat wrap or belt'], ['chamber', 'Heater in the chamber']];
export function guessFermenters(parts, conv, scripts = []) {
  const els = conv?.elements ?? [], text = scripts.map(s => s.text).join('\n'), lines = text.split(/\r?\n/);
  const ferm = VESSEL_KINDS.find(k => k.key === 'FV').re;
  const said = (item, re) => lines.some(l => l.includes(`"${item.bru}"`) && re.test(l));
  return parts.vessels.filter(v => v.side === 'cold').map(v => {
    const valves = parts.valves, pumps = parts.pumps;
    const feed = valves.find(i => said(i, /feed|supply/i)), ret = valves.find(i => i !== feed && said(i, /return/i));
    const coolPump = pumps.find(i => COOL.test(i.bru)), warmPump = pumps.find(i => WARM.test(i.bru) && !COOL.test(i.bru));
    // a numbered fermentor (Fermentor 2) takes the items with its own number (Ferm2TempProbe)
    const num = +(/ (\d)$/.exec(v.name)?.[1] ?? 0), mine = e => !num || fermentorNumbers(textOf(e)).includes(num);
    const probe = els.find(e => ['temperature', 'analogIn'].includes(e.type) && ferm.test(textOf(e)) && /temp/i.test(textOf(e)) && mine(e));
    const pressure = els.find(e => e.type === 'analogIn' && ferm.test(textOf(e)) && /psi|pressure/i.test(textOf(e)) && mine(e));
    const glycol = /glycol/i.test(text) || els.some(e => /glycol/i.test(textOf(e)));
    return { vessel: v.key, cooling: glycol ? 'coil' : coolPump ? 'jacket' : 'none', heating: warmPump ? 'pump' : 'none',
      feed: feed?.id ?? '', ret: ret?.id ?? '', coolPump: coolPump?.id ?? '', warmPump: warmPump?.id ?? '', probe: probe?.name ?? '', pressure: pressure?.name ?? '', source: 'guess' };
  });
}

// ---- chains <-> links
// The links of a chain, one per step: { from, to, by, source }. After a pump the next link leaves from its Out.
export function chainLinks(c) {
  const out = [];
  let at = c.start;
  for (const s of c.steps ?? []) {
    const from = at?.kind === 'pump' ? { ...at, side: at === c.start ? (at.side || 'out') : 'out' } : at;
    out.push({ from, to: s.to, by: s.by || 'pipe', source: s.source || 'you' });
    at = s.to;
  }
  return out;
}
export const allLinks = chains => chains.flatMap(chainLinks);
// Links (from the AI's answer, or the picture) made into chains: a link that starts where a chain ends carries that chain on
const sameItem = (a, b) => (a.kind === 'pump' || a.kind === 'valve') ? a.kind === b.kind && a.id === b.id : endKey(a) === endKey(b);
// Hose or Pipe: the guess is Pipe, unless one end is a QD (then Hose) (Fritz, 2026-11-07)
export const guessBy = (a, b) => a?.kind === 'qd' || b?.kind === 'qd' ? 'hose' : 'pipe';
// One more link: it carries on the chain that ends where it starts, or starts a new chain; chains that now meet are joined
// How a piece is joined (OakBarn Brewery, 2026-11-08: "Join Left Right vertical or hose as choices"): a Pipe straight down (the
// next piece below), a Pipe to the left or to the right (the next piece beside it), or a Hose. Kept as by = pipe or hose, with
// dir = left or right for a Pipe that runs across (no dir = down), so older answers still read.
export const JOINS = [['pipe', 'Vertical pipe'], ['left', 'Pipe to the left'], ['right', 'Pipe to the right'], ['hose', 'Hose']];
export const joinOf = s => s?.by === 'hose' ? 'hose' : s?.dir === 'left' || s?.dir === 'right' ? s.dir : 'pipe';
export function setJoin(s, j) {
  if (j === 'hose') { s.by = 'hose'; delete s.dir; }
  else { s.by = 'pipe'; if (j === 'left' || j === 'right') s.dir = j; else delete s.dir; }
  return s;
}
// Add a tee after a piece (OakBarn Brewery, 2026-11-08: "the ability to add tees"): the line goes on through the tee, and a branch
// starts at the tee as its own chain (joined to nothing yet, to the right). Returns the tee.
export function addTee(chains, ci, si) {
  const c = chains[ci]; if (!c) return null;
  const ns = chains.flatMap(x => [x.start, ...x.steps.map(t => t.to)]).filter(e => e?.kind === 'tee').map(e => e.n || 1);
  const tee = { kind: 'tee', n: ns.length ? Math.max(...ns) + 1 : 1 };
  c.steps.splice(si + 1, 0, { to: tee, by: 'pipe', source: 'you' });
  chains.splice(ci + 1, 0, { start: { ...tee }, steps: [{ to: { kind: 'none' }, by: 'pipe', dir: 'right', source: 'you' }] });
  return tee;
}
// Left or Right needs a fitting (OakBarn Brewery, 2026-11-08: "Right or left add an elbow or Tee, need user input as to type"):
// an Elbow (fit = elbow, the usual) turns the pipe; a Tee puts a real Tee in the line there: the pipe runs left or right into the
// Tee, the Tee goes on down to the next piece, and its third opening starts a branch (its own chain). Back to Elbow takes the Tee
// out again, unless its branch is joined to something (then the answer is why not).
export function setFit(chains, ci, si, fit) {
  const c = chains[ci], s = c?.steps[si]; if (!s) return '';
  if (fit === 'tee' && s.to?.kind !== 'tee') {
    const old = s.to; addTee(chains, ci, si - 1 < 0 ? -1 : si - 1);
    const t = c.steps[si]; t.by = 'pipe'; if (s.dir) t.dir = s.dir; t.fit = 'tee';
    const next = c.steps[si + 1]; next.to = old; delete next.dir; next.by = s.by === 'hose' ? 'hose' : 'pipe'; next.source = s.source; delete next.fit;
    return '';
  }
  if (fit === 'elbow' && s.to?.kind === 'tee') {
    const n = s.to.n || 1, bi = chains.findIndex(x => x.start?.kind === 'tee' && (x.start.n || 1) === n);
    if (bi >= 0 && chains[bi].steps.some(t => t.to?.kind !== 'none')) return `Tee ${n} has a branch joined to something: remove the branch first.`;
    if (bi >= 0) chains.splice(bi, 1);
    const next = c.steps[si + 1];
    if (next) { c.steps.splice(si, 2, { ...next, dir: s.dir, by: 'pipe', fit: 'elbow' }); if (!s.dir) delete c.steps[si].dir; }
    else { c.steps[si] = { to: { kind: 'none' }, by: 'pipe', dir: s.dir, fit: 'elbow', source: 'you' }; }
    return '';
  }
  s.fit = fit === 'tee' ? 'tee' : 'elbow';
  return '';
}
// The vessel a chain belongs to, for the list one vessel at a time (OakBarn Brewery, 2026-11-08): the vessel it starts at; a branch
// from a tee belongs where its tee is; otherwise the first vessel it reaches; '' when none (the Other chains).
export function chainVessel(chains, ci, hot = null, seen = new Set()) {
  const c = chains[ci]; if (!c || seen.has(ci)) return ''; seen.add(ci);
  const ok = e => e?.kind === 'vessel' && (!hot || hot.includes(e.key));
  if (ok(c.start)) return c.start.key;
  if (c.start?.kind === 'tee') {
    const pi = chains.findIndex((x, i) => i !== ci && x.steps.some(t => t.to?.kind === 'tee' && (t.to.n || 1) === (c.start.n || 1)));
    if (pi >= 0) return chainVessel(chains, pi, hot, seen);
  }
  return c.steps.map(t => t.to).find(ok)?.key ?? '';
}
// remove one link (Fritz, 2026-11-08: a picked line and the Delete key); a link in the middle splits its chain in two
export function removeLink(chains, ci, si) {
  const c = chains[ci]; if (!c?.steps[si]) return;
  const before = c.steps.slice(0, si), after = c.steps.slice(si + 1), rest = after.length ? [{ start: c.steps[si].to, steps: after }] : [];
  chains.splice(ci, 1, ...(before.length ? [{ ...c, steps: before }] : []), ...rest);
}
export function addLink(chains, l) {
  const step = { to: l.to, by: l.by || guessBy(l.from, l.to), source: l.source || 'you' };
  const c = chains.find(x => { const last = x.steps.at(-1)?.to ?? x.start; return !isFinal(last) && sameItem(last, l.from); });
  if (c) c.steps.push(step);
  else chains.push({ start: l.from, steps: [step] });
  for (let again = true; again;) {
    again = false;
    for (const a of chains) {
      const last = a.steps.at(-1)?.to; if (!last || isFinal(last)) continue;
      const b = chains.find(x => x !== a && sameItem(x.start, last));
      if (b) { a.steps.push(...b.steps); chains.splice(chains.indexOf(b), 1); again = true; break; }
    }
  }
  return chains;
}
// is this pump or valve already in a chain or a Fermentor answer?
export function usedIds(chains, fermenters = []) {
  return new Set([...fermenters.flatMap(f => [f.feed, f.ret, f.coolPump, f.warmPump]).filter(Boolean),
    ...chains.flatMap(c => [c.start, ...c.steps.map(s => s.to)]).filter(e => e?.kind === 'pump' || e?.kind === 'valve').map(e => e.id)]);
}
// The pumps and valves no chain or Fermentor answer uses yet (each gets its own chain at the end, Fritz's plan)
export function looseItems(parts, chains, fermenters = []) {
  const used = usedIds(chains, fermenters);
  return [...parts.valves, ...parts.pumps].filter(i => !used.has(i.id));
}

// ---- Ask a free AI, outside the Importer (Fritz, 2026-11-07). The Importer stays AI-free: it only writes the question and reads
// the answer back with plain text matching.
export const AI_SITES = [['https://claude.ai/new', 'Claude'], ['https://chatgpt.com/', 'ChatGPT'], ['https://gemini.google.com/app', 'Gemini']];
// every name the AI may use, each with the end it stands for
export function endNames(parts) {
  const out = [];
  for (const v of parts.vessels.filter(x => x.side === 'hot')) for (const [k, n] of OPENINGS) out.push([`${v.name} ${n}`, { kind: 'vessel', key: v.key, at: k }]);
  for (const p of parts.pumps) for (const side of ['in', 'out']) out.push([`${p.label} ${side === 'in' ? 'In' : 'Out'}`, { kind: 'pump', id: p.id, side }]);
  for (const v of parts.valves) out.push([v.label, { kind: 'valve', id: v.id }]);
  out.push(['Tap Water', { kind: 'tap' }], ['Drain', { kind: 'drain' }], ['QD', { kind: 'qd', sex: 'male', shut: false, n: 1 }], ['Not connected', { kind: 'none' }]);
  return out;
}
export function aiQuestion(parts) {
  const names = endNames(parts).map(([n]) => n);
  return [
    'This is a picture of my home brewery (the Hot Side: the HLT, Mash Tun, Boil Kettle and so on). Please look at how the pipes and hoses join the vessels, valves and pumps.',
    '',
    'Answer ONLY in this form, one line for each connection, and nothing else:',
    'Hot side vessels: <how many>',
    'From <name> To <name> by <Pipe or Hose>',
    '',
    'Use only these names, exactly as written:',
    ...names.map(n => `- ${n}`),
    '',
    'For example:',
    `From ${parts.vessels[0] ? `${parts.vessels[0].name} Center Bottom Outlet` : 'Mash Tun Center Bottom Outlet'} To ${parts.valves[0]?.label ?? 'V1'} by Pipe`,
  ].join('\n');
}
const norm = s => String(s ?? '').toLowerCase().replace(/[_\s]+/g, ' ').replace(/[^\w #.+-]/g, '').trim();
// Read the AI's answer back: { vessels (the count, or null), links, unread (lines that could not be read; never guessed) }
export function readAiAnswer(text, parts) {
  const names = new Map(endNames(parts).map(([n, e]) => [norm(n), e]));
  const out = { vessels: null, links: [], unread: [] };
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.replace(/^[\s>*\-•\d.)]+/, '').replace(/\*\*/g, '').trim();
    if (!line) continue;
    const m = /^hot side vessels\s*[:=]\s*(\d+)/i.exec(line);
    if (m) { out.vessels = Number(m[1]); continue; }
    const k = /^from\s+(.+?)\s+to\s+(.+?)(?:\s+(?:by|with|using)\s+(pipe|hose|tubing|tube))?\.?$/i.exec(line);
    const from = k && names.get(norm(k[1])), to = k && names.get(norm(k[2]));
    if (!from || !to) { if (k || /\bto\b/i.test(line)) out.unread.push(raw.trim()); continue; }
    out.links.push({ from, to, by: /hose|tub/i.test(k[3] ?? '') ? 'hose' : 'pipe', source: 'ai' });
  }
  return out;
}

// ---- Build each vessel into a Vessel Device (OakBarn Brewery, 2026-11-08: "Start with a dialog to build the imported vessels into a
// Vessel Device ... which template matches your vessel the best and have all our sample vessel formats"). The first guess comes
// from the vessel's name and side; the brewer picks the template that looks most like the real one. templates: [{ id, vtype }]
export function guessVesselTemplate(v, templates = []) {
  const has = id => templates.some(t => t.id === id) ? id : '';
  const n = `${v?.key ?? ''} ${v?.name ?? ''}`;
  if (v?.side === 'cold' || /ferm|fv\b|conical|unitank/i.test(n)) return has('Fermenter');
  if (/\bhlt\b|hot liquor/i.test(n)) return has('HLT');
  if (/mash|\bmlt\b|\bmt\b/i.test(n)) return has('Mash_Tun');
  if (/boil|kettle|\bbk\b/i.test(n)) return has('Brew_Kettle');
  if (/brewzilla|robobrew/i.test(n)) return has('Kettle_Brewzilla_Electric');
  if (/grainfather/i.test(n)) return has('Kettle_Grainfather_Electric');
  if (/foundry/i.test(n)) return has('Kettle_Foundry_Electric');
  if (/digiboil/i.test(n)) return has('Kettle_DigiBoil_Electric');
  return has('Generic_Brew_Vessel_Widget') || templates[0]?.id || '';
}

// ---- what is saved in the Schema file: the chains as they are, plus each link with the names spelled out
export function connectReport(state) {
  const { parts, chains = [], fermenters = [] } = state;
  return {
    vessels: parts.vessels,
    chains,
    links: allLinks(chains).map(l => ({ ...l, fromText: endText(l.from, parts), toText: endText(l.to, parts) })),
    fermenters,
    loose: looseItems(parts, chains, fermenters).map(i => i.id),
    places: state.places ?? {},
  };
}

// ---- The picture screen's tidy start (OakBarn Brewery, 2026-11-08): "When first starting create twice as many columns as there are
// vessels. Move the left most [vessel] to the leftmost Column, then the Right most to the last column. Place other vessel in Between.
// Have a Set Button and move Left Most 1 Column right and Right one Column left. Space others trying to leave a column between all
// vessels." Things joined by a Pipe stack down the same column, with room to grab a pipe between them; a Hose step moves one column
// over. Pieces joined to nothing go in rows at the bottom. pieces: [{ key, kind, end }] with the vessels in left-to-right order.
// Returns { [key]: { x, y } } as parts of the picture's width and height (0 to 1).
// the key of a piece on the picture: a vessel, a pump, a valve or a tee
export const pieceKey = e => e?.kind === 'vessel' ? 'vessel:' + e.key : e?.kind === 'tee' ? 'tee:' + (e.n || 1) : e?.id;
export function layoutPieces(pieces, chains = [], { set = false } = {}) {
  const vessels = pieces.filter(p => p.kind === 'vessel'), n = vessels.length, cols = Math.max(2, 2 * n);
  const colX = c => (Math.max(0, Math.min(cols - 1, c)) + 0.5) / cols;
  const out = {}, colOf = {}, rowOf = {}, ROW = 0.12, TOP = 0.1;
  const first = set ? 1 : 0, last = set ? cols - 2 : cols - 1;
  vessels.forEach((v, i) => { const c = n === 1 ? first : first + i * (last - first) / (n - 1); colOf[v.key] = c; rowOf[v.key] = 0; });
  const keyOf = pieceKey;
  const known = new Set(pieces.map(p => p.key));
  const used = new Map();                       // "col|row" taken
  const take = (c, r) => { while (used.has(`${Math.round(c * 2)}|${r}`)) r++; used.set(`${Math.round(c * 2)}|${r}`, true); return r; };
  for (const v of vessels) take(colOf[v.key], 0);
  // walk each chain from the first piece that has a place; pieces before it are put above it, after it below it
  for (let pass = 0; pass < 4; pass++) {
    for (const c of chains) {
      const ends = [c.start, ...c.steps.map(s => s.to)], by = [null, ...c.steps.map(joinOf)];
      let a = ends.findIndex(e => keyOf(e) in colOf);
      if (a < 0) continue;
      for (let i = a + 1; i < ends.length; i++) {
        const k = keyOf(ends[i]), pk = keyOf(ends[i - 1]); if (!known.has(k) || k in colOf || !(pk in colOf)) continue;
        // Left and Right: beside it on the same row; a Pipe down: under it; a Hose: one column over, under it
        const side = by[i] === 'left' ? -1 : by[i] === 'right' ? 1 : 0;
        if (side) { const c0 = Math.max(0, Math.min(cols - 1, colOf[pk] + side)); colOf[k] = c0; rowOf[k] = take(c0, rowOf[pk]); continue; }
        const c0 = colOf[pk] + (by[i] === 'hose' ? (colOf[pk] + 1 < cols ? 1 : -1) : 0);
        colOf[k] = c0; rowOf[k] = take(c0, rowOf[pk] + 1);
      }
      for (let i = a - 1; i >= 0; i--) {
        const k = keyOf(ends[i]), nk = keyOf(ends[i + 1]); if (!known.has(k) || k in colOf || !(nk in colOf)) continue;
        const side = by[i + 1] === 'left' ? 1 : by[i + 1] === 'right' ? -1 : 0;
        if (side) { const c0 = Math.max(0, Math.min(cols - 1, colOf[nk] + side)); colOf[k] = c0; rowOf[k] = take(c0, Math.max(1, rowOf[nk])); continue; }
        const c0 = colOf[nk] + (by[i + 1] === 'hose' ? (colOf[nk] + 1 < cols ? 1 : -1) : 0);
        colOf[k] = c0; rowOf[k] = take(c0, Math.max(1, rowOf[nk] + 1));
      }
    }
  }
  const maxRow = Math.max(0, ...Object.values(rowOf));
  const loose = pieces.filter(p => !(p.key in colOf)), perRow = Math.max(4, cols * 2), looseRows = Math.ceil(loose.length / perRow);
  const room = 0.95 - TOP - looseRows * 0.08, step = Math.min(ROW, maxRow ? room / maxRow : ROW);
  for (const k of Object.keys(colOf)) out[k] = { x: colX(colOf[k]), y: TOP + rowOf[k] * step };
  loose.forEach((p, i) => { out[p.key] = { x: ((i % perRow) + 0.5) / perRow, y: 0.95 - (looseRows - 1 - Math.floor(i / perRow)) * 0.08 }; });
  return out;
}

// A Pipe runs only across, up and down, or at 45 degrees (OakBarn Brewery, 2026-11-08): straight, then 45 degrees, then straight.
// Points in pixels; returns an SVG path.
export function pipePath(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, ax = Math.abs(dx), ay = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy);
  const f = n => n.toFixed(1);
  if (ay >= ax) { const s = (ay - ax) / 2; return `M${f(p.x)} ${f(p.y)} V${f(p.y + sy * s)} L${f(q.x)} ${f(p.y + sy * (s + ax))} V${f(q.y)}`; }
  const s = (ax - ay) / 2; return `M${f(p.x)} ${f(p.y)} H${f(p.x + sx * s)} L${f(p.x + sx * (s + ay))} ${f(q.y)} H${f(q.x)}`;
}
// A Hose hangs in a soft curve, like a hose
export function hosePath(p, q) {
  const d = Math.hypot(q.x - p.x, q.y - p.y), sag = Math.min(120, d * 0.35), f = n => n.toFixed(1);
  return `M${f(p.x)} ${f(p.y)} C${f(p.x)} ${f(p.y + sag)} ${f(q.x)} ${f(q.y + sag)} ${f(q.x)} ${f(q.y)}`;
}
