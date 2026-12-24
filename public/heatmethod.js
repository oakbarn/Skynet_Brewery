// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// One Heating Element, the heating method picked (Fritz, 2026-11-07: "The way I want to handle this is ONE device, but a to
// select the heating method via process or on the Device when clicked", Rule 6.19). A Heating Element (a Digital Out with the
// element subtype, on its own or built into a Vessel Device or RIMS tube) is ONE Device on its port. How it is controlled is
// its .method: On/Off, Duty Cycle, Hysteresis, PID, Deadband or Precise (Fritz, 2026-11-07: "a method of precise control"). A Process changes it (hE_PID_1.method = "PID") and so does a
// click on the Element while running. Used by the Brain (lib/store.js, lib/control.js, lib/hardware.js), the Panel and the
// BruControl Importer, so all three mean the same thing.

// [key, the word shown and read back, the short code used in Labels (Rule 18.24) and on short method buttons, what it does]
// Direct is the old On/Off (OakBarn Brewery, 2026-11-09: "On/Off Change to Direct"): "On/Off" is still read as Direct (heatMethodKey).
export const HEAT_METHODS = [
  ['onoff', 'Direct', 'DO', 'full on or off, by a click or a Process'],
  // PWM (OakBarn Brewery, 2026-11-16: "It is Both. I actually wrote a script to control a Heating element using PWM values"): PWM is how
  // the element is wired (a PWM Port) and a Method too: a % set by hand or by a Process (hE_1.power = 60), sent out on the PWM Port.
  ['pwm', 'PWM', 'PWM', 'a % you or a Process set, sent out on a PWM Port'],
  ['dutyCycle', 'Duty Cycle', 'DutyC', 'on for a % of each cycle'],
  ['hysteresis', 'Hysteresis', 'HYS', 'on below the setpoint, off at it'],
  ['pid', 'PID', 'PID', 'holds a setpoint temperature'],
  ['deadband', 'Deadband', 'DeadB', 'steps its % toward the setpoint'],
  ['precise', 'Precise', 'PREC', 'holds a setpoint to 0.1 degree'],
];
export const HEAT_KEYS = HEAT_METHODS.map(m => m[0]);
// Hysteresis, PID, Deadband and Precise read a temperature probe (the Element's Probe, .input)
export const NEEDS_PROBE = ['hysteresis', 'pid', 'deadband', 'precise'];
// the methods that work out an output % (shown as "45 % ▸ 152")
export const PERCENT_METHODS = ['pwm', 'pid', 'deadband', 'precise'];
// the methods that work the % out from the probe (they may cool with Reversed)
export const AUTO_PERCENT_METHODS = ['pid', 'deadband', 'precise'];

export const isHeatElem = el => el?.type === 'digitalOut' && el.subtype === 'element';
// Valves and Heating Elements always have a Toggle (OakBarn Brewery, 2026-11-09: "Valves and Heaters Toggle cannot have None, Default to
// Toggle", Rule 2.46): Toggle or Push Button, never None. A Manual valve has no power, so it is not one of them.
export const noNoneTap = el => isHeatElem(el) || (el?.type === 'digitalOut' && el.subtype === 'valve' && el.valveType !== 'manual');
// The Cool / Warm Pump (OakBarn Brewery, 2026-11-08, Rule 6.21): a pump that a temperature switches (a glycol pump that cools a
// fermenter, or a pump that brings warm water) is ONE Device on its port too (One Port, One Device), a Pump with a Method field,
// Type ID CPMP (MB_D5_CPMP_Cool~Pump_FR). Its methods are a pump's own: On/Off, or Hysteresis that cools (+ Offset) or warms
// (- Offset) to a Setpoint read by its Probe. The same .method, Setpoint and spots as a Heating Element, so a Process reads the same.
// The Offset's sign (OakBarn Brewery, 2026-11-10: "We need to think in plain terms No Debit a Credit Confusing", Rule 6.19): one sign
// everywhere (dialogs, the saved Schema, the Brain, a Process and the .API): the Offset says where it turns On, Setpoint + Offset. So
// HLT.onoffset = -1 heats (On 1 degree below the Setpoint) and +1 cools (On 1 degree above); a Fermentor's .heatoffset is -1, its .cooloffset 1.
// offsetSigns: the signs the predictive text offers after name.prop = ('-' Heat, '+' Cool), or null.
export const offsetSigns = el => el?.type === 'fermentor' ? { heatoffset: ['-'], cooloffset: ['+'] }
  : el?.type === 'digitalOut' && (el.subtype === 'element' || isBurnerDev(el)) ? { onoffset: ['-'] }
  : isFermChiller(el) ? { onoffset: ['+'] }
  : (el?.type === 'hysteresis' || (el?.type === 'digitalOut' && el.subtype === 'pump' && (!!el.heatMethod || el.typeCode === 'CPMP'))) ? { onoffset: ['-', '+'] } : null;
// The plain error when a Process (or the .API) gives an Offset the wrong sign, or null: a Heating Element and a Fermentor's Heat only
// heat (minus), a Fermentor's Cooling only cools (plus).
export function offsetSignProblem(el, prop, v) {
  const p = String(prop).toLowerCase(), n = Number(v);
  if (!el || !Number.isFinite(n) || n === 0) return null;
  // an output brought in to cool (its Offset already plus, the Importer's Direction Cooling, 2026-12-16) keeps cooling
  const heatOnly = (p === 'heatoffset' && el.type === 'fermentor') || (p === 'onoffset' && el.type === 'digitalOut' && (el.subtype === 'element' || isBurnerDev(el)) && !(Number(el.onOffset) > 0));
  if (heatOnly && n > 0) return `${el.name} heats, so its .${p} has a minus: -${n} turns it On ${n} degrees below the Setpoint (Rule 6.19).`;
  if (p === 'onoffset' && isFermChiller(el) && n < 0) return `${el.name} is a Ferment Chiller: it cools, so its .onoffset has a plus: ${-n} turns it On ${-n} degrees above the Setpoint (Rule 6.19).`;
  if (p === 'cooloffset' && el.type === 'fermentor' && n < 0) return `${el.name}'s Cooling cools, so its .cooloffset has a plus: ${-n} turns it On ${-n} degrees above the Setpoint (Rule 6.19).`;
  return null;
}
export const isCoolPump = el => el?.type === 'digitalOut' && el.subtype === 'pump' && (!!el.heatMethod || el.typeCode === 'CPMP');
export const PUMP_METHOD_KEYS = ['onoff', 'hysteresis'];
// The Ferment Chiller (OakBarn Brewery, 2026-12-20: "two Glycol Chillers subclasses. One for Manual Glycol Chiller and a Device that is
// Like a Heater but can be controlled like a freezer (On/Off, Hysteresis)"; "as well as Duty Cycle so A Glycol is on its own"; "A manual
// Glycol Chiller is a widget. And the device could be controlled or not by duty cycle or Hysteresis with a probe or just On or Off. It
// could be any"; "Make it a Ferment Chiller as it could be Hysteresis, Duty Cycle, On/off (100% or 0 DC)"; "Otherwise it could have just
// been a Direct Output"; Rule 6.48). The Ferment Chiller Device is ONE Digital Out on its Port (subtype 'fermChiller'), with Glycol Return and Glycol
// Out IPs, run by its Method as a Heating Element is: Direct (just On or Off: a chiller with its own thermostat on a switched plug),
// Hysteresis (its glycol Probe, .input; it only cools, so its Offset is plus: On above the Setpoint) or Duty Cycle. The Manual Glycol
// Chiller is a Widget with no Port (public/confirm.js).
export const isFermChiller = el => el?.type === 'digitalOut' && el.subtype === 'fermChiller';
export const FERM_CHILL_METHOD_KEYS = ['onoff', 'hysteresis', 'dutyCycle'];
// The Gas Burner (OakBarn Brewery, 2026-12-21, Rule 6.49, public/gasburner.js): its Gas Valve is ONE Digital Out on its Port with a Method
// too (Direct On/Off, Hysteresis, Duty Cycle; no PID or Deadband), run as a Heating Element is. Integrated (Control and Ignition) is Direct only,
// and so is Hand Lit (2026-12-24): Hysteresis and Duty Cycle reopen the gas by themselves with nobody there to light it
export const isBurnerDev = el => el?.type === 'digitalOut' && (el.typeCode === 'Valve_Sgas' || !!el.gasValve);
export const GAS_METHOD_KEYS = ['onoff', 'hysteresis', 'dutyCycle'];
// a Hand Lit burner (OakBarn Brewery, 2026-12-24: "A gas valve must never be opened on a Manual Gas Burner without a Confirmation of the
// ignition source is ready"): lit by a person with a lighter, no Igniter, so the Brain opens its gas only after a person says so (lib/store.js)
export const isHandLitBurner = el => isBurnerDev(el) && el.burnerKind !== 'integrated' && el.ignition === 'hand';
// a Device whose control is picked by .method: the Heating Element, the Cool / Warm Pump, the Ferment Chiller and the Gas Burner
export const isMethodDevice = el => isHeatElem(el) || isCoolPump(el) || isFermChiller(el) || isBurnerDev(el);
// the methods a Method Device may have at all
export const methodKeysOf = el => isCoolPump(el) ? PUMP_METHOD_KEYS : isFermChiller(el) ? FERM_CHILL_METHOD_KEYS
  : isBurnerDev(el) ? (el.burnerKind === 'integrated' || isHandLitBurner(el) ? ['onoff'] : GAS_METHOD_KEYS) : HEAT_KEYS;
// .setpoint is the preferred name of the temperature it holds (OakBarn Brewery, 2026-11-09, Rule 6.19): the same thing as the
// older .target, which still works for older Processes and BruControl. Read or set either one: both are the one Setpoint.
// It is on a Heating Element, a Cool / Warm Pump and the older Hysteresis, PID and Deadband Devices (a stepper's .target is
// where it moves to, not a Setpoint).
export const hasSetpoint = el => isMethodDevice(el) || ['hysteresis', 'pid', 'deadband', 'fermentor'].includes(el?.type);      // the Fermentor Control too (Rule 6.30)

// "PID", "pid", "Duty Cycle", "dutycycle", "DutyC", "HYS", "Direct", "On/Off" (the older word), "on off", "DO" ... -> the key (null when it is none of them)
const squash = s => String(s ?? '').toLowerCase().replace(/[\s_/\-]+/g, '');
export function heatMethodKey(v) {
  const s = squash(v);
  if (!s) return null;
  for (const [k, word, code] of HEAT_METHODS) if ([k, word, code].some(x => squash(x) === s)) return k;
  return { onoff: 'onoff', on: 'onoff', digital: 'onoff', digitalout: 'onoff', duty: 'dutyCycle', hyst: 'hysteresis', dband: 'deadband', prec: 'precise', precisepid: 'precise' }[s] ?? null;
}
export const heatMethodWord = k => HEAT_METHODS.find(m => m[0] === k)?.[1] ?? 'Direct';
// the word on a method button (OakBarn Brewery, 2026-11-09: "an Option to shorten the Names in the Ballon": Direct DO, Duty Cycle DutyC,
// PID, Hysteresis HYS, PWM; Deadband DeadB and Precise PREC as in their Labels). short = the Element's "Short method names" (methodShort).
export const methodButtonWord = (k, short) => short ? heatMethodCode(k) : heatMethodWord(k);
export const heatMethodCode = k => HEAT_METHODS.find(m => m[0] === k)?.[2] ?? 'DO';
// the method a Heating Element starts with (its Properties); Direct when none is set
export const startMethod = el => isHandLitBurner(el) ? 'onoff' : heatMethodKey(el?.heatMethod) ?? 'onoff';      // Hand Lit: Direct only (2026-12-24)
export const methodChoices = () => HEAT_METHODS.map(m => [m[0], `${m[1]} (${m[3]})`]);
// Recommended or not, by what it does (OakBarn Brewery, 2026-12-16: "For cooling PID and Precise should be not recommended and come with a
// red Pop Up about short cycling. The Hysteresis should get Recommended beside it for cooling. Different for Heating. And see that is the
// same in the Skynet Panel"): one list for the Panel and the Importer. use = 'heat' or 'cool'.
// Cooling: a compressor (freezer, fridge, glycol chiller) must not short cycle, so only Hysteresis (with a wide Offset and an On delay) is
// Recommended; every method that switches by a % in short windows (PWM, Duty Cycle, PID, Deadband, Precise) is not. Direct has no mark.
// Heating: no marks, every method is fine for a heater (PWM too: OakBarn Brewery, 2026-11-16). Heats AND cools on one probe is not one of
// these methods: it is the Fermentor Control (Rule 6.30), whose band between Heat On and Cool On is the Dead Band (OakBarn Brewery,
// 2026-12-16: "when Both Heating and Cooling in Fermentation, Deadband Recommended"; the Setup Interview's "Dead Band (heat and cool, 2
// Ports)"). The Deadband method here works ONE output by a %, so for cooling it short cycles like PID.
export const BOTH_WORDS = 'Dead Band (heat and cool, 2 Ports) (Recommended)';
export const COOL_SHORT_CYCLE = 'A cooling system (a freezer, fridge or glycol chiller) must not short cycle: its compressor must not turn On and Off again within a few minutes, '
  + 'or it wears out and can fail. This method switches the output by a % in short windows, so it short cycles a compressor. Use Hysteresis with a wide enough Offset and an On delay.';
export function methodAdvice(k, use = 'heat') {
  if (use === 'cool') return k === 'hysteresis' ? 'rec' : ['pwm', 'dutyCycle', 'pid', 'deadband', 'precise'].includes(k) ? 'not' : '';
  return '';
}
export const adviceWords = { rec: ' (Recommended)', not: ' (not recommended)', '': '' };
export const methodLabel = (word, k, use) => word + adviceWords[methodAdvice(k, use)];
// why a method is not recommended (the red pop-up), or ''
export const methodWhy = (k, use) => methodAdvice(k, use) === 'not' ? COOL_SHORT_CYCLE : '';
// a Heating Element or Cool / Warm Pump set up to cool: its Offset is plus (Rule 6.19: Setpoint + Offset, minus heats, plus cools)
export const coolsBy = el => Number(el?.onOffset) > 0 || isFermChiller(el) ? 'cool' : 'heat';      // a Ferment Chiller only cools (Rule 6.48)
export const methodWords = () => HEAT_METHODS.map(m => m[1]).join(', ');
// Every Device with more than one method of control (Fritz, 2026-11-07: "for things that have more than on method of control
// to choose the one you want to use"): a Process picks one with .method. Today that is the Heating Element; a new kind of Device
// with more than one way of control is added here, and .method, the Process editor's list and Help follow it.
// Only the methods its Build allows (Fritz, 2026-11-07: "we ask the primary Control Method, and then have check boxes of other
// available Methods. Only Checked Methods are allowed. If a Method is Checked, it needs a Hot Spot or Icon on the Screen Display of
// the device to switch between methods"): its starting method (heatMethod) and every method ticked in its Build (methodSpot_<key>).
// Direct (full power, the old On/Off) is always allowed and always has its spot: it is not a choice (Fritz, 2026-11-08: "It should not be a choice.
// Always displayed").
export const allowedMethods = el => isMethodDevice(el) ? methodKeysOf(el).filter(k => k === 'onoff' || k === startMethod(el) || el['methodSpot_' + k]) : [];
export const allowedWords = el => allowedMethods(el).map(heatMethodWord).join(', ');
// Returns the words .method takes, or null for a Device with only one way of control (one method allowed).
export const controlMethods = el => { const l = allowedMethods(el); return l.length > 1 ? l.map(heatMethodWord) : null; };

// The settings each method uses: [runtime name, Properties key, label, starting value]. The runtime names are the ones the
// separate Duty Cycle, Hysteresis, PID and Deadband Devices have, so a Process line reads the same (hE_1.setpoint = 152; the older hE_1.target is the same).
export const HEAT_SETTINGS = {
  onoff: [],
  pwm: [['power', 'pwmPower', 'Power %', 0], ['outtime', 'outTime', 'Output window (s)', 1]],
  dutyCycle: [['dutycycle', 'dutyCycle', 'Duty cycle %', 0], ['interval', 'interval', 'Cycle time (ms)', 1000]],
  hysteresis: [['target', 'target', 'Setpoint', 0], ['onoffset', 'onOffset', 'Offset', -1], ['ondelay', 'onDelay', 'On delay (s)', 0]],
  pid: [['target', 'target', 'Setpoint', 0], ['kp', 'kp', 'Kp', 10], ['ki', 'ki', 'Ki', 0.1], ['kd', 'kd', 'Kd', 0], ['maxoutput', 'maxOutput', 'Max output %', 100],
    ['maxintegral', 'maxIntegral', 'Max integral', 100], ['calctime', 'calcTime', 'Calc time (s)', 1], ['outtime', 'outTime', 'Output window (s)', 1]],
  deadband: [['target', 'target', 'Setpoint', 0], ['deadbandoffset', 'deadbandOffset', 'Deadband offset', 0.5], ['innerbandoffset', 'innerBandOffset', 'Inner band offset', 2],
    ['initialoutput', 'initialOutput', 'Initial output %', 0], ['innerbanddrive', 'innerBandDrive', 'Inner band drive %', 1], ['outerbanddrive', 'outerBandDrive', 'Outer band drive %', 5],
    ['maxoutput', 'maxOutput', 'Max output %', 100], ['calctime', 'calcTime', 'Calc time (s)', 10], ['outtime', 'outTime', 'Output window (s)', 2]],
  // Precise (Fritz, 2026-11-07: "a method of precise control built if possible using offsets to get to .1 F or .1 C", Rule 6.19): a
  // PID made calm for a still's column or anything that must hold to 0.1 degree. Setpoint, Kp, Ki, Kd and Max output are the PID's own
  // (switching between the two carries on with the same numbers); Hold output is the % it needs to just stay at the Setpoint (it starts
  // there, so it does not have to build it up), Smoothing the seconds it averages the probe over. See lib/control.js _precise.
  precise: [['target', 'target', 'Setpoint', 0], ['kp', 'kp', 'Kp', 10], ['ki', 'ki', 'Ki', 0.1], ['kd', 'kd', 'Kd', 0], ['maxoutput', 'maxOutput', 'Max output %', 100],
    ['holdoutput', 'holdOutput', 'Hold output % (what it needs to stay at the Setpoint)', 0], ['smoothing', 'smoothing', 'Smoothing (s, averages the probe)', 10],
    ['calctime', 'calcTime', 'Calc time (s)', 1], ['outtime', 'outTime', 'Output window (s)', 2]],
};
// every setting once (the first starting value wins; PID's Calc time 1 s is overridden by Deadband's own when it runs)
export const ALL_HEAT_SETTINGS = (() => {
  const m = new Map();
  for (const list of Object.values(HEAT_SETTINGS)) for (const s of list) if (!m.has(s[0])) m.set(s[0], s);
  return [...m.values()];
})();
// The main setting of each method, shown on the click pop-up with + and -
export const HEAT_MAIN = { pwm: ['power', 'Power %'], dutyCycle: ['dutycycle', 'Duty cycle %'], hysteresis: ['target', 'Setpoint'], pid: ['target', 'Setpoint'], deadband: ['target', 'Setpoint'], precise: ['target', 'Setpoint'] };

// How fine a probe can see (Fritz, 2026-11-07: a precise method "to get to .1 F or .1 C"). Precise can only hold as close as its
// probe sees, so its Properties warn when the probe is too coarse. Returns { step (in the probe's own units), ok, text }.
// DS18B20: 0.0625 °C steps at its finest (12-bit) setting; PT100 / PT1000 on a MAX31865: about 0.03 °C; MAX31856 thermocouple
// board: about 0.01 °C (but a thermocouple drifts); MAX31855: 0.25 °C; a thermistor, LM35 or TMP36 on a 10-bit analog pin: about
// 0.1 to 0.5 °C (much finer on an ADS1115 16-bit board).
export function probeStep(probe) {
  if (!probe) return null;
  const s = probe.sensor || 'ds18b20', c = /c/i.test(String(probe.units ?? '')) && !/f/i.test(String(probe.units ?? ''));
  const stepC = s === 'ds18b20' ? 0.0625 : s === 'pt100' || s === 'pt1000' ? 0.03 : s === 'thermocouple' ? (probe.tcChip === 'max31855' ? 0.25 : 0.01)
    : probe.adc === 'ads1115' ? 0.02 : s === 'ntc' ? 0.2 : 0.5;
  const step = c ? stepC : stepC * 9 / 5, u = c ? '°C' : '°F', ok = step <= 0.1;
  const r = x => Math.round(x * 1000) / 1000;
  const text = ok ? `Its probe sees steps of ${r(step)} ${u}, fine enough to hold 0.1 ${u}.`
    : s === 'ds18b20' ? `Its probe (a DS18B20) sees steps of ${r(step)} ${u}: it holds about ±0.1 ${u}. For finer, use a PT100 probe on a MAX31865 board.`
    : `Its probe sees steps of about ${r(step)} ${u}, too coarse to hold 0.1 ${u}. Use a PT100 probe on a MAX31865 board (or a DS18B20).`;
  return { step, ok, text };
}

// A Ferment Chiller on Duty Cycle (PR 965 test run, item 12, OakBarn Brewery 2026-12-22: "even Duty Cycle might be for a DIY Glycol (bad
// idea but maybe not if the Duty cycle was long enough in between"; "Could be he is not cooling with a compressor"): a safe start, not a
// limit. Its Cycle time starts at 30 minutes, not 1 second; the brewer can shorten it, with one warning once its Off time is under 5
// minutes (a pump does not mind; a compressor does). No hard minimum, since not every chiller has a compressor.
export const CHILLER_DUTY_START_MS = 30 * 60 * 1000, CHILLER_DUTY_MIN_OFF_MS = 5 * 60 * 1000;
export function chillerDutyShort(el) {
  if (!isFermChiller(el) || startMethod(el) !== 'dutyCycle') return null;
  const cyc = Number(el.interval ?? CHILLER_DUTY_START_MS), pct = Number(el.dutyCycle ?? 0);
  if (!(cyc > 0) || !(pct > 0) || pct >= 100) return null;
  const off = cyc * (1 - pct / 100);
  return off < CHILLER_DUTY_MIN_OFF_MS ? `${el.name || 'This Ferment Chiller'} is Off for only ${Math.round(off / 1000)} seconds of each Duty Cycle. Fine for a pump. Hard on a compressor.` : null;
}
// A setting's starting value for this method (Calc time and Output window differ between PID and Deadband)
export function heatDefault(method, prop) {
  const own = HEAT_SETTINGS[method]?.find(s => s[0] === prop);
  return own ? own[3] : ALL_HEAT_SETTINGS.find(s => s[0] === prop)?.[3] ?? 0;
}

// BruControl and the old Skynet Schemas had one Device per way of controlling (Rule 6.1's old exception): its type -> method
export const TYPE_METHOD = { digitalOut: 'onoff', dutyCycle: 'dutyCycle', hysteresis: 'hysteresis', pid: 'pid', deadband: 'deadband' };

// Heat Hysteresis by what switches it (OakBarn Brewery, 2026-11-10: "Heat Only Hysteresis: Offset Range from .5 to 3 is allowed for
// heating elements with Optical SSRs"; a Contactor (and a mechanical relay) 1 to 5 with an On delay of at least 10 seconds, Rule 6.29).
// A Heating Element says what switches it (Hardware Controller, saved as switchedBy; empty = Optical SSR). Its Hysteresis that heats (a minus or 0
// Offset) may only use an Offset whose size is inside that range (-0.5 to -3 °F on an Optical SSR), and on a Contactor or Relay an On delay of
// at least 10 s, so the contacts do not wear out. The numbers in the table are the Offset's size in °F; with a °C probe they are converted.
export const SWITCHED_BY = [
  ['ssr', 'Optical SSR', 0.5, 3, 0, 0.5, 0],
  ['contactor', 'Contactor', 1, 5, 10, 1, 10],
  ['relay', 'Mechanical relay', 1, 5, 10, 1, 10],
  // a PWM-to-0-10 V module and a 0-10 V power controller (OakBarn Brewery, 2026-11-19, "Hardware Controller decides"): the only one
  // that gets a % as PWM, and only on a PWM Port (Rule 6.19). Its Hysteresis is full On / Off, the same range as an Optical SSR.
  ['dac', 'DAC / 0-10 V', 0.5, 3, 0, 0.5, 0],
];
// [key, word, smallest Offset size, largest Offset size, shortest On delay (s), the Offset size and On delay it gets when picked] (°F)
// Picking a Hardware Controller sets its On offset and On delay (OakBarn Brewery, 2026-11-10: Optical SSR .5 and 0, Contactor 1 and 10,
// Mechanical relay 1 and 10)
export const switchedBy = el => SWITCHED_BY.some(s => s[0] === el?.switchedBy) ? el.switchedBy : 'ssr';
export const switchedByChoices = () => SWITCHED_BY.map(s => [s[0], s[1]]);
// Does this Heating Element send its % as PWM? Only when its Hardware Controller is DAC / 0-10 V and its Port can do true PWM
// (Rule 6.19, OakBarn Brewery, 2026-11-19): an SSR, Contactor or relay on a PWM Port gets the plain-Port way (a Pseudo PID).
export const heatSendsPwm = (el, pwmPortOk) => switchedBy(el) === 'dac' && !!pwmPortOk;
const isCelsius = u => /c/i.test(String(u ?? '')) && !/f/i.test(String(u ?? ''));
// { min, max, delay, u } for this Heating Element; probe = its Temperature Probe (for °C), or null (°F)
export function heatHysRange(el, probe) {
  const s = SWITCHED_BY.find(x => x[0] === switchedBy(el)), c = isCelsius(probe?.units);
  const f = x => c ? Math.round(x * 5 / 9 * 10) / 10 : x, x = v => c ? v * 5 / 9 : v;
  // min / max: the list's ends, to 0.1; minX / maxX: the exact ends, for the checks, so -0.5 °F typed in the Units (kept as
  // -0.2778 °C, Rule 2.59) is still in range for an Optical SSR
  return { min: f(s[2]), max: f(s[3]), minX: x(s[2]), maxX: x(s[3]), delay: s[4], u: c ? '°C' : '°F', word: s[1], start: f(s[5]), startDelay: s[6] };
}
// The plain error when its heat Hysteresis Offset or On delay is outside the range, or null. Only a Heating Element that may use
// Hysteresis is checked; offset and delay default to the element's own saved ones. A plus Offset on a Heating Element is an error too:
// it only heats, so it turns On below the Setpoint (Rule 6.19).
export function heatHysProblem(el, probe, offset = el?.onOffset ?? -1, delay = el?.onDelay ?? 0) {
  if (!isHeatElem(el) || !allowedMethods(el).includes('hysteresis')) return null;
  const o = Number(offset), d = Number(delay) || 0, r = heatHysRange(el, probe), who = el.name || 'This Heating Element';
  if (Number.isFinite(o) && o > 0) return `${who} heats, so its Hysteresis Offset has a minus: -${o} turns it On ${o} ${r.u} below the Setpoint (Rule 6.19).`;
  if (Number.isFinite(o) && (-o < Math.min(r.min, r.minX) - 1e-6 || -o > Math.max(r.max, r.maxX) + 1e-6))
    return `${who} (Hardware Controller: ${r.word}): its Hysteresis Offset (-) must be -${r.min} to -${r.max} ${r.u} (Rule 6.29). It is ${o}.`;
  if (Number.isFinite(o) && d < r.delay)
    return `${who} (Hardware Controller: ${r.word}): its Hysteresis On delay must be at least ${r.delay} seconds, so it does not wear out (Rule 6.29). It is ${d}.`;
  return null;
}
// Brew Process jobs (2026-12-24): a job set to None can be done by hand ('': the Process tells you to do it) or skipped (SKIP_JOB: left
// out of the Process). Heating the strike water, the mash and the boil, and the temperatures those steps wait on, are never skipped.
export const SKIP_JOB = '-';
export const NO_SKIP_JOBS = ['HLT_Heater', 'HLT_Probe', 'Mash_Heater', 'Mash_Probe', 'Boil_Heater', 'Boil_Probe'];
