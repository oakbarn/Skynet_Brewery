// Configuration + live element values.
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { coerce, coerceOrNull, defaultFor, plain, TimeVal, toStr } from './values.js';
import { TIME_PARTS, timePartError } from '../public/gkinds.js';
import { assignIds, checkIds, portSharers, SHARED_PORT_TYPES, instanceFamily, typeAtName, LABEL_NO, cleanLabel, oneWirePins, owCircuitOf, oneWirePort, oneWireId, pinProfile, newWidgetCodeName } from '../public/naming.js';
import { boardOf } from '../public/links.js';
import { renameElementRefs, renameGraphicRefs } from './renames.js';
import { PLAIN_NAME, plainName } from '../public/names.js';
import { defaultIpType, pumpIpType, isIpCode, toSized, fitOwnedEnds } from '../public/iptype.js';
import { fillChillers } from '../public/chillerkit.js';
import { fitValveBoxes, fitValveBox, valveCropped, VCROP } from '../public/valvebox.js';
import { TB_ATTRS, tbAlign, tbPixels, tbFont, FONTS, lookSnap } from '../public/textbox.js';
import { pumpSpeed } from '../public/pumps.js';
import { pwmVolts, pwmForVolts } from '../public/calibrations.js';
import { DISPLAY_CHOICES, displayChoices, displayKey } from '../public/datadisplay.js';
import { hasShowAs, showAsKey } from '../public/timeformat.js';
import { numFormatKey, NUM_FORMATS } from '../public/numformat.js';
import { abv, toSg, sgToPlato } from '../public/hydrometer.js';
import { addKeys, KEY } from './keys.js';
import { toMetric, defaultsToMetric } from '../public/unitconvert.js';
import { mediaDefaults, joinPath, fileOf, folderOf, isBareFile, isPicNumber, isLink, PICTURE_PROPS, USER_VIDEO } from '../public/mediapaths.js';
import { skynetPicPath, skynetPicByName } from './skynetpicids.js';
import { linkClones } from './clones.js';
import { straightenPipes } from './pipes.js';
import { flowStandard } from '../public/flowcolor.js';
import { hasDeviceControlled, onOffProp, controlledName, isWidgetLink, ledProcessStates, NONE as SEMI_NONE, PULSE_MS } from '../public/semi.js';
import { isProcessWidget } from '../public/processwidget.js';
import { CODE_VALUE_TYPE, isCodeValue, cvDataType } from '../public/codevalue.js';
import { FERM_TYPE, FERM_SETTINGS, fermModeKey, fermModeWord, fermModeWords, fermDefault } from '../public/fermentor.js';
import { isGasBurner, flameWord, flameSettings } from '../public/flameout.js';
import { burnersToday } from '../public/gasburner.js';
import { TUNE_PROPS } from '../public/autotune.js';
import { isHandLitBurner, isHeatElem, noNoneTap, isMethodDevice, hasSetpoint, heatMethodKey, heatMethodWord, startMethod, ALL_HEAT_SETTINGS, heatDefault, methodWords, allowedMethods, allowedWords, heatHysProblem, offsetSignProblem, isFermChiller, CHILLER_DUTY_START_MS } from '../public/heatmethod.js';
const PICTURE = /\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i;

export const ELEMENT_TYPES = ['gGlobal', 'digitalOut', 'switch', 'digitalIn', 'temperature', 'analogIn', 'timer', 'alarm', 'label', 'picture',
  'pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband', 'analogOut', 'flowMeter', 'scale', 'manual', 'stepper', 'soundPlayer',
  // Semi_Widgets_Devices (Fritz, 2026-11-02, public/semi.js): switch (above) and these. The Manual Valve Widget is one too (below).
  'pushButton', 'pulseButton', 'led',
  // Value, Time and DateTime Widgets (Fritz, 2026-11-05, Rule 1.23): show one value on a Tab, typed in by a tap; database and .API
  'valueWidget', 'timeWidget', 'dateTimeWidget',
  // Graph Widget (Fritz, 2026-11-08, Rule 1.26, public/graph.js): a line graph of readings from the brew database (its type was chart, Rule 3.15)
  'graph',
  // the Hydrometer Device (OakBarn Brewery, 2026-11-09, Rule 6.25, public/hydrometer.js): a Tilt, iSpindel, RAPT Pill ... on a virtual port 200+
  'hydrometer',
  // the Fermentor Control (OakBarn Brewery, 2026-11-10, Rule 6.30, public/fermentor.js): built into a Fermentor Vessel Device, it runs its Heat and Cooling
  'fermentor'];
// the data type each one holds
export const DATA_WIDGETS = { valueWidget: 'value', timeWidget: 'time', dateTimeWidget: 'datetime' };
export const isDataWidget = el => !!el && (el.type in DATA_WIDGETS || isCodeValue(el));
// the Code Value Widget (OakBarn Brewery, 2026-11-08, Rule 1.27, public/codevalue.js): a Value Widget in a chosen Format that runs its Code
ELEMENT_TYPES.push(CODE_VALUE_TYPE);

// Alarm kinds (Fritz, 2026-10-05). Only one sound plays at a time: the lowest priority number wins,
// the others wait (or pause) and play as soon as they are the highest one left.
export const ALARM_KINDS = {
  // Rule 7.18 (OakBarn Brewery, 2026-11-13): Brew Flow 1, Hop 2
  brewflow: { priority: 1, label: 'Brew Flow Alarm (1: beats every other sound; end of mash, start of boil ...)' },
  hop: { priority: 2, label: 'Hop Alarm (2: hop drops; waits only for a Brew Flow Alarm)' },
  prehop: { priority: 3, label: 'Pre-Hop Alarm (3: a set time before its Hop Alarm)' },
  general: { priority: 4, label: 'General Alarm (4)' },
  sound: { priority: 5, label: 'Sound only (5: music, beeps; pauses for any alarm)' },
};
export const SOUND_TYPES = ['alarm', 'soundPlayer'];
export const SOUND_PLAYER = 'SoundPlayer';         // the built-in Sound Player every Process can use
export const soundPriority = el => el.type === 'soundPlayer' ? 5 : (ALARM_KINDS[el.kind] ?? ALARM_KINDS.general).priority;
// Alarm Priority (Rule 7.18, OakBarn Brewery 2026-11-09): a number with two decimal places, 1.00, 1.10 ... 2.00. All the 1s play
// before the first 2, and 1.0 before 1.1 before 1.2; two decimals let an Alarm go in between (1.15) without renumbering. An Alarm with no Priority of its own has its Kind's number (Brew Flow 1.0, Hop 2.0 ... Sound only 5.0).
export function alarmPriority(v, fallback = 4) {
  const t = String(v ?? '').trim();
  if (t === '') return fallback;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n > 99) return null;
  return Math.round(n * 100) / 100;
}
// Devices whose readings come from the PLC: scripts cannot set these properties
export const INPUT_PROPS = { digitalIn: ['state', 'raw'], temperature: ['value', 'fault'], analogIn: ['value', 'raw', 'fault'], flowMeter: ['rate'], scale: ['value', 'raw'],
  hydrometer: ['value', 'sg', 'plato', 'brix', 'temperature', 'battery', 'rssi', 'angle', 'lost', 'lastseen', 'abv'],
  stepper: ['position', 'steps', 'moving', 'homed'] };

// Variable class (Fritz, 2026-10-30): gGlobal, the one class for every global variable. It was two classes, gKonstant and
// gAPI (vKonstant / vAPI until 2026-10-28). Going to the database and being reached by outside programs are now attributes
// that every Device and Widget has (.database and .API), so gAPI had no job left. Older Schemas become gGlobal with gG names
// when they load (lib/gstandard.js). (The old BruControl Global class is gone too: lib/globals.js moves them.)
// kind -> data type, and the suggested name prefix (a hint only, never enforced)
export const G_KINDS = {
  graphic: { dataType: 'string', prefix: 'gG_', label: 'gG_Global_Graphic', variable: true },
  string: { dataType: 'string', prefix: 'gS_', label: 'gS_Global_String', variable: true },
  longstring: { dataType: 'string', prefix: 'gGL_', label: 'Long String (text file)' },
  value: { dataType: 'value', prefix: 'gV_', label: 'gV_Global_Value', variable: true },
  time: { dataType: 'time', prefix: 'gT_', label: 'gT_Global_Time', variable: true },
  datetime: { dataType: 'datetime', prefix: 'gD_', label: 'gD_Global_DateTime', variable: true },
  bool: { dataType: 'bool', prefix: 'gB_', label: 'gB_Global_Boolean', variable: true },
  switch: { dataType: 'bool', prefix: 'gGSW_', label: 'Switch (slider that toggles: tap ON, tap again OFF)' },
  pushbutton: { dataType: 'bool', prefix: 'gGPB_', label: 'Push Button (ON while held, OFF when released)' },
  momentary: { dataType: 'bool', prefix: 'gGMB_', label: 'Pulse Button (one 100 ms pulse per tap)' },
  // a dropdown: each choice has a Value (what Processes read and trigger on) and a Text (what the dropdown shows)
  list: { dataType: 'value', prefix: 'gGList_', label: 'List (dropdown: Value + Text)' },
  // shows the step ("1.00003  Mash in") a Process of its class (Flow unless set) just reached: lib/scaffold.js
  step: { dataType: 'string', prefix: 'gGStep_', label: 'Step (shows the Process step reached)' },
};
export const isVar = el => el && el.type === 'gGlobal';
// .API (Fritz, 2026-10-30): off, get (outside programs may read it) or getput (they may read and change it)
export const API_MODES = ['off', 'get', 'getput'];
export const apiOf = el => API_MODES.includes(el?.api) ? el.api : 'off';
const isButton = el => el.type === 'gGlobal' && (el.kind === 'pushbutton' || el.kind === 'momentary');
const isLong = el => el.type === 'gGlobal' && el.kind === 'longstring';
const isLongFile = el => isLong(el) && !!el.file;
// Elements that drive an output pin on/off (the control ones switch it themselves)
export const PIN_OUTPUTS = ['digitalOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband'];
const STEPPER_COMMANDS = ['target', 'move', 'run', 'stop', 'home', 'reset'];
export const CONTROL_TYPES = ['pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband'];
// Valve type (Fritz, 2026-10-20): an Electro_Mechanical valve is switched by its board pin; a Manual one is turned by hand.
// A Process that opens or closes a Manual valve shows a pop-up and waits until someone confirms it was done (lib/engine.js).
// A Manual Valve Widget (Fritz, 2026-10-28) is one too: a valve drawn on a Tab (an IP of kind manualValve), no board pin.
// Its .state only changes with a click on it on its Tab (source 'ui'); a Process asks for it by hand and waits for that click.
export const MANUAL_VALVE_TYPE = 'manualValve';
export const isManualValveWidget = el => el?.type === MANUAL_VALVE_TYPE;
export const isManualValve = el => (el?.type === 'digitalOut' && el.subtype === 'valve' && el.valveType === 'manual') || isManualValveWidget(el);
export const isMvGraphic = g => g?.kind === 'ip' && g.fitting === 'manualValve';
// Confirmation Widgets and the Manual Pump Widget (OakBarn Brewery, 2026-11-08, Rule 1.28): public/confirm.js
import { MANUAL_PUMP_TYPE, MANUAL_GLYCOL_TYPE, MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE, MANUAL_HAND_TYPES, confirmOnToStart } from '../public/confirm.js';
export { MANUAL_PUMP_TYPE, isManualPump, canConfirm, isConfirmation } from '../public/confirm.js';
ELEMENT_TYPES.push(MANUAL_PUMP_TYPE, MANUAL_GLYCOL_TYPE, MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE);      // the Manual 3 Way Valve, Gas Burner and Gas Igniter Widgets (2026-12-24)
// the Process Widget (OakBarn Brewery, 2026-11-09, Rule 1.31, public/processwidget.js): shows one Process with Start / Stop
import { PROCESS_WIDGET_TYPE } from '../public/processwidget.js';
import { STD_HPA, boilC, sknValue } from '../public/boilpoint.js';
ELEMENT_TYPES.push(PROCESS_WIDGET_TYPE);
// the Video Widget (OakBarn Brewery, 2026-12-17, Rule 7.28, public/videowidget.js): plays one video on a Tab
import { VIDEO_TYPE } from '../public/videowidget.js';
import { isTempDelta } from '../public/mashdelta.js';
import { FUTURE_INPUT_TYPES } from '../public/futureuse.js';      // Tick if not wired yet: a marked input gives no reading
import { cleanerHit } from '../public/cleanerguard.js';      // cleaner in the Mash Tun (Rule 16.25)
import { isMovableFloat, floatRestartSec } from '../public/floatmount.js';      // Fixed or Movable floats (Rule 6.59)
ELEMENT_TYPES.push(VIDEO_TYPE);
// Tap water valve (Fritz, 2026-10-20): the valve sits on a tap water outlet, so opening it starts flow with no pump.
// my_Valve.tapwater (true / false) reads or changes it in a Process; the setting in the valve's properties is where it starts.
const isValve = el => el?.type === 'digitalOut' && el.subtype === 'valve';
// The Close all / Open all valve lists (Fritz, 2026-10-30, Rule 6.15): every valve a Process can switch (not a Manual one) is on
// both lists until its switch is turned off. A tap water valve is always on Close all and never on Open all.
const switchedValve = el => isValve(el) && el.valveType !== 'manual';
export const onCloseAll = el => switchedValve(el) && (!!el.tapwater || el.closeAll !== false);
export const onOpenAll = el => switchedValve(el) && !el.tapwater && el.openAll !== false;
// Pump covers (Fritz, 2026-11-02): my_Pump.cover = "Blue" puts a cover over a Skynet no-cover pump drawing, between its picture
// and its On overlay. None (the default), Red, Yellow, Blue, Green, Purple, Orange, White (RGB 250 250 250), or User, whose color is my_Pump.coverColor.
export const BOLT = 'Images/Skynet/On_Off/Overlay_Bolt.svg', BOLT_FLASH = 'Images/Skynet/On_Off/Overlay_Bolt_Flash.svg';
export const isPump = el => el?.type === 'digitalOut' && el.subtype === 'pump';
export const PUMP_COVER_CHOICES = ['None', 'Red', 'Yellow', 'Blue', 'Green', 'Purple', 'Orange', 'White', 'User'];
export function fixValveLists(el) {
  if (isValve(el) && el.tapwater) { delete el.closeAll; delete el.openAll; }      // fixed by onCloseAll / onOpenAll
  if (el) { delete el._tapClose; delete el._tapOpen; }       // only shown in the Properties (greyed out), never kept
}

// Typed runtime properties per element type (lower-case names)
const TYPE_PROPS = {
  gGlobal: { value: null, file: 'string' }, valueWidget: { value: null, setpoint: 'value' }, codeValueWidget: { value: null }, timeWidget: { value: null }, dateTimeWidget: { value: null },
  digitalOut: { state: 'bool' }, switch: { state: 'bool', device_controlled: 'string' },
  pushButton: { state: 'bool', device_controlled: 'string' }, pulseButton: { state: 'bool', device_controlled: 'string' }, led: { state: 'bool', device_controlled: 'string' }, digitalIn: { state: 'bool', raw: 'bool', count: 'value', rate: 'value', reset: 'bool', movable: 'bool', restartdelay: 'value' },
  temperature: { value: 'value', raw: 'value', fault: 'bool', setpoint: 'value' },      // .setpoint: Panel Updates 41 (see _probeHolder) analogIn: { value: 'value', raw: 'value', fault: 'bool' },
  analogOut: { value: 'value', volts: 'value' }, flowMeter: { rate: 'value', total: 'value', raw: 'value' },
  scale: { value: 'value', volume: 'value', raw: 'value', tare: 'bool', calibrate: 'value' },
  // a Hydrometer (Rule 6.25): its gravity is its value (in its Gravity units); .sg, .plato and .brix are always there too (OakBarn Brewery,
  // 2026-11-09: "List SG, Brix, and Plato all The time"); .og (Original Gravity, SG) can be set by a Process and gives .abv
  hydrometer: { value: 'value', sg: 'value', plato: 'value', brix: 'value', temperature: 'value', battery: 'value', rssi: 'value', angle: 'value', lost: 'bool', lastseen: 'string', og: 'value', abv: 'value' },
  // Stepper motor: position / steps / moving / homed come from the board; a script sets target (go to), move (go by),
  // speed (for the next moves), run (keep turning at this speed, 0 = stop), stop, home (find the home switch), reset (here = home position)
  stepper: { position: 'value', steps: 'value', moving: 'bool', homed: 'bool', target: 'value', move: 'value', speed: 'value', run: 'value', stop: 'bool', home: 'bool', reset: 'bool' },
  timer: { value: 'time', running: 'bool', type: 'string', resetvalue: 'time' },
  // playing: this one's sound is the one playing now (set by the panel, never by a Process)
  // at: Hop Alarm sounds when its timer reaches this time; before: a Pre-Hop Alarm sounds this long before its Hop Alarm
  alarm: { email: 'bool', active: 'bool', loop: 'bool', sound: 'string', fileindex: 'value', playing: 'bool', at: 'time', before: 'time', step: 'value', setgraphic: 'string', priority: 'value', finished: 'bool', waiting: 'value',
    string: 'string', playtime: 'value' },      // Rule 7.21: the text it shows (a Pre-Hop or User Alarm) and how long it stays On (seconds, 0 = until tapped)
  // Sound Player: path = the sound file, active = play / stop. It pauses while an alarm sounds and goes on after.
  // the Audio Widget (Panel Update 8): its .path_audio is its .path, and .path_image its one picture
  soundPlayer: { path: 'string', active: 'bool', loop: 'bool', playing: 'bool', path_image: 'string' },
  // the Video Widget (Rule 7.28): path = its video (.path_video), active = play / stop (.play), loop = Repeat video
  videoWidget: { path: 'string', active: 'bool', loop: 'bool' },
  label: {}, picture: {},
  // Graph Widget: the BruControl Graph (Chart) properties as attributes (Rule 1.26); a Process may change them, e.g. Graph.spanseconds = 86400
  graph: { spanseconds: 'value', refreshinterval: 'value', hgridlines: 'value', vgridlines: 'value', xaxiscolor: 'string',
    ch1element: 'string', ch1autoscale: 'bool', ch1ymin: 'value', ch1ymax: 'value', ch1linecolor: 'string', ch1axiscolor: 'string', ch1value: 'string',
    ch2element: 'string', ch2autoscale: 'bool', ch2ymin: 'value', ch2ymax: 'value', ch2linecolor: 'string', ch2axiscolor: 'string', ch2value: 'string' },
  // Manual vessel widget (BrewZilla, DigiBoil ...): app only. Scripts tell the brewer what to set by hand, the brewer confirms on screen
  // A DigiBoil or 65 L Brewzilla (Fritz, 2026-11-07, Rule 5.39, public/appliance.js) also has power (its Power switch, or the
  // Brewzilla's screen On/Off button), heat2 and heat3 (the Brewzilla's Heater 2 and 3 switches) and run (the Run button on its screen)
  manual: { setpoint: 'value', heat: 'bool', pump: 'bool', timer: 'time', volume: 'value', reading: 'value', message: 'string', waiting: 'bool', confirmed: 'bool',
    power: 'bool', heat2: 'bool', heat3: 'bool', run: 'bool' },
  pwmOut: { value: 'value', volts: 'value' },      // .volts: its Measured volts table at its % now (Rule 6.24)
  dutyCycle: { dutycycle: 'value', interval: 'value', state: 'bool' },
  hysteresis: { target: 'value', onoffset: 'value', ondelay: 'value', state: 'bool' },
  // the Fermentor Control (Rule 6.30): ON = it holds the Setpoint; .mode Heat & Cool / Heat only / Cool only; .doing is read only
  fermentor: { state: 'bool', mode: 'string', doing: 'string', ...Object.fromEntries(FERM_SETTINGS.map(x => [x[0], 'value'])) },
  pid: { target: 'value', kp: 'value', ki: 'value', kd: 'value', maxoutput: 'value', maxintegral: 'value', calctime: 'value', outtime: 'value', value: 'value', state: 'bool' },
  // Deadband (as in BruControl, Fritz 2026-11-05, Rule 6.17): output % steps up or down each Calc Time, never inside the deadband
  deadband: { target: 'value', deadbandoffset: 'value', innerbandoffset: 'value', initialoutput: 'value', innerbanddrive: 'value', outerbanddrive: 'value', maxoutput: 'value', calctime: 'value', outtime: 'value', value: 'value', state: 'bool' },
};
// One Heating Element, the heating method picked (Fritz, 2026-11-07, Rule 6.19, public/heatmethod.js). On a Heating Element
// .state (and .enabled, the same thing) is whether the heater is ON; .method says how it is controlled; .output is its pin right
// now (read only: a Duty Cycle, Hysteresis, PID, Deadband or Precise switches it); .value is the output % a PID, Deadband or Precise
// works out; .pv is the smoothed probe reading Precise holds (Fritz, 2026-11-07).
// a gas burner's Flame Out safety (Rule 6.33): .flameout On / Off (or = pause 10), .flameout_tripped (read only), .flameout_paused (minutes left)
export const FLAME_PROPS = { flameout: 'string', flameout_tripped: 'bool', flameout_paused: 'value' };
// .follow / .followpump / .followmax: a HERMS mash, the HLT heater follows another probe (2026-12-29, lib/control.js _followPv)
export const HEAT_PROPS = { method: 'string', output: 'bool', value: 'value', pv: 'value', follow: 'string', followpump: 'string', followmax: 'value', ...Object.fromEntries(ALL_HEAT_SETTINGS.map(s => [s[0], 'value'])) };
TYPE_PROPS[MANUAL_PUMP_TYPE] = { state: 'bool' };
TYPE_PROPS[MANUAL_GLYCOL_TYPE] = { state: 'bool' };
for (const t of [MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE]) TYPE_PROPS[t] = { state: 'bool' };      // Manual 3 Way Valve, Gas Burner, Gas Igniter: ON / OFF once someone confirms      // the Manual Glycol Chiller Widget (Rule 6.48): ON / OFF once someone confirms      // the Manual Pump Widget (above): ON / OFF, set only once someone confirms
// outputs that may have a Measured volts table (Rule 6.24)
const VOLT_TYPES = ['pwmOut', 'analogOut'];
const COMMON_PROPS = {
  label: 'string', visibility: 'string', background: 'string', image: 'string',
  imageon: 'string', imageoff: 'string', imageoverlay: 'string', precision: 'value', enabled: 'bool', units: 'string',
  backpath: 'string', backpath_2: 'string', backpath_3: 'string',
};
// config key for each common runtime prop
const CFG_KEY = { imageon: 'imageOn', imageoff: 'imageOff', imageoverlay: 'imageOverlay', type: 'timerType' };

// Background pictures (Fritz, 2026-11-02, Rule 7.10): every Device and Widget has .backpath, .backpath_2 and .backpath_3
// (they were imagePath_1, _2, _3). .background picks which one shows: 1 = .backpath, 2 = .backpath_2, 3 = .backpath_3;
// 0 or any number over 3 shows no background picture; a blank .background is set to 0.
// A Process can also use the Skynet shortcut: my_widget.image = "Images/RedPump.png" sets .backpath and .background = 1.
// Every item has at most 3 (Fritz, 2026-11-02): a 4th path or more is dropped when the Schema loads.
// backpathsImported marks imported BruControl pictures (they fill the item).
export const BACKPATH = /^backpath(?:_(\d+))?$/i;
export const slotKey = n => n === 1 ? 'backpath' : 'backpath_' + n;       // the config key and the Process attribute are the same
export const slotOf = k => { const m = BACKPATH.exec(k); return m ? +(m[1] ?? 1) : 0; };
export const backpaths = el => Object.keys(el).filter(k => BACKPATH.test(k)).map(slotOf).filter(n => n >= 1).sort((a, b) => a - b);
// .background as a number: blank is 0 (Fritz, 2026-11-02). A color word stays a color (no picture).
export const bgValue = v => { const b = String(v ?? '').trim(); return b === '' ? '0' : b; };
const IS_NUM = /^-?\d+$/;
// Older configs (Rule 15.2, nothing old is kept): imagePath_N becomes backpath / backpath_N, a list "images" (BruControl
// import) and one "image" path become backpath, backpath_2 ...; a blank background becomes 1 when there is a picture (it
// showed the first picture before), else 0; a color in background with a picture moves to Back Colour so the picture still shows.
// A clock time in .database belongs only to At clock time and At a date and time (Fritz, 2026-11-04, Rule 6.14): on the
// other choices it is dropped.
export function clockTimeOnly(d) {
  if (!d || typeof d !== 'object' || !d.at) return d;
  if (!['clock', 'datetime'].includes(d.frequency)) delete d.at;
  return d;
}
export function toBackpaths(el, imported = false) {
  let old = false;
  for (const k of Object.keys(el)) {
    const m = /^imagepath_(\d+)$/i.exec(k);
    if (!m) continue;
    if (el[k] && +m[1] <= 3) el[slotKey(+m[1])] ??= el[k];
    delete el[k]; old = true;
  }
  if (Array.isArray(el.images)) {
    el.images.forEach((p, i) => { if (p && i < 3) el[slotKey(i + 1)] ??= p; });
    delete el.images; imported = true; old = true;
  }
  if (typeof el.image === 'string') { if (el.image) el.backpath ??= el.image; delete el.image; old = true; }
  if ('imagePathsLocked' in el) { if (el.imagePathsLocked) imported = true; delete el.imagePathsLocked; }
  if (imported) el.backpathsImported = true;
  for (const n of backpaths(el)) if (n > 3) delete el[slotKey(n)];      // only 3 background pictures (Fritz, 2026-11-02)
  // only an older item is changed here; on a new item a blank .background simply means 0
  if (old && backpaths(el).some(n => el[slotKey(n)])) {
    const b = String(el.background ?? '').trim();
    if (b === '') el.background = 1;
    else if (!IS_NUM.test(b)) { if (!el.bgColor) el.bgColor = b; el.background = 1; }
  }
  return el;
}
// Process text (Rule 15.2): .imagePath_1 -> .backpath, .imagePath_2 -> .backpath_2 ... (also the old "name" imagepath_1 spelling)
export const toBackpathText = text => String(text).replace(/(?<=[.\s"])imagepath_(\d+)\b/gi, (_, n) => slotKey(+n));
// Label (Fritz, 2026-10-27): the text shown on a Device or Widget is its "label". In a Process, label is the only word (Fritz,
// 2026-11-22: "displayname is label"); the Importer changes displayname to label (lib/modernize.js).
// x_hPosition / y_vPosition (Fritz, 2026-10-28: x is horizontal, y is vertical, so nobody has to remember which):
// the names a Process uses for a place on the Tab. The old xPosition / yPosition still work, and so do the short
// .x / .xh and .y / .yv (Fritz, 2026-10-29, Text Widget Properties). .fore / .back are .foreColor / .backColor and
// .hiddenlock is .hidden.
const PROP_ALIAS = { displayname: 'label', x_hposition: 'xposition', y_vposition: 'yposition', x: 'xposition', xh: 'xposition', y: 'yposition', yv: 'yposition',
  fore: 'forecolor', back: 'backcolor', hiddenlock: 'hidden', w: 'width', h: 'height', skynet_layer_2: 'setgraphic' };      // .w / .h / .skynet_Layer_2 (Rule 7.21)
// An Alarm's own words (Rule 7.21, OakBarn Brewery's Alarm spec): .path is its sound file, .label_fore / .label_back its Label's colors,
// .skynet_Layer_2 its Layer 2 picture (its Set Graphic), .state its On / Off
const ALARM_ALIAS = { path: 'sound', label_fore: 'namecolor', label_back: 'namebg', skynet_layer_2: 'setgraphic', state: 'active' };
// set by the panel itself, never by a Process (Rule 7.21): .visible follows On / Off, .toggle is the click on its picture
// An Audio Widget shows only while it plays, on top (OakBarn Brewery, 2026-11-21, Panel Update 9, item 2h: "Exception to any rule: Audio
// Files have no process command accessible by user for .visible"; Rule 7.26)
// the Video Widget (Rule 7.28): .path_video is its .path, .play its .active
const VIDEO_ALIAS = { path_video: 'path', play: 'active' };
const AUDIO_HIDDEN = { visible: 'is set by itself: an Audio Widget shows (on top) while it plays (.play = true) and hides when it stops (.play = false)', hidden: 'is set by itself: an Audio Widget shows only while it plays', hiddenlock: 'is set by itself: an Audio Widget shows only while it plays' };
const ALARM_HIDDEN = { visible: 'is set by itself: an Alarm shows while it is On and hides while it is Off', toggle: 'is not set by a Process: a click on the Alarm turns it Off (or On)' };
// a Pre-Hop Alarm's three watermarks are Skynet pictures (Rule 7.21): only .background (1, 2 or 3) picks one
export const PREHOP_MARKS = ['Images/Skynet/Alarms/Alarm_PreHop_Mark_1.svg', 'Images/Skynet/Alarms/Alarm_PreHop_Mark_2.svg', 'Images/Skynet/Alarms/Alarm_PreHop_Mark_3.svg'];
// the Hop Drop Alarm's own Skynet picture (Rule 7.12): see-through, so the alert's green or red shows behind it. Each alert can show
// another picture, picked on the Recipe's Drops tab (Rule 17.5)
export const HOPDROP_PIC = 'Images/Skynet/Alarms/Alarm_HopDrop.svg';
const SHOWN_NAME = { xposition: 'x_hPosition', yposition: 'y_vPosition', covercolor: 'coverColor', skynet_layer_2: 'skynet_Layer_2' };
// The Alarm Chain (Rule 7.16): an Alarm Widget's steps, el.chain = [{ label, foreColor, backColor, setGraphic, imageOverlay, sound, backpath }].
// A choice that is not there is No Change. For Set Graphic and Active overlay "" is None (nothing on that layer).
export const CHAIN_PROPS = [['foreColor', 'forecolor'], ['backColor', 'backcolor'], ['setGraphic', 'setgraphic'], ['imageOverlay', 'imageoverlay'], ['sound', 'sound'], ['backpath', 'backpath']];
// a step's time on its Alarm's timer, in seconds
export const chainAt = s => coerce('time', s?.at || 0).s ?? 0;
export const alarmChain = el => (Array.isArray(el?.chain) ? el.chain : []).filter(s => s && typeof s === 'object')
  .map((s, i) => ({ ...s, label: String(s.label ?? '').trim() || `Step ${i + 1}` }));
// The look of a device or widget (Fritz, 2026-10-20). It starts from the tab's Tab Profile and can be changed in its
// properties or by a Process, e.g. Pump_1.valueColor = "Red", Pump_1.nameAlign = "TopLeft", BK_Temp.valueType = "Gauge" (or "Dial", the Skynet Dial, Rule 2.40).
// "" puts back the look set in its properties.
const ALIGNS = ['TopLeft', 'TopCenter', 'TopRight', 'MiddleLeft', 'MiddleCenter', 'MiddleRight', 'BottomLeft', 'BottomCenter', 'BottomRight'];
const STATE_TYPES = ['digitalOut', 'switch', 'digitalIn', 'alarm', 'soundPlayer', 'pushButton', 'pulseButton', 'led'];
const hasState = el => STATE_TYPES.includes(el.type) || (isVar(el) && (el.dataType === 'bool' || el.kind === 'bool'));
const pick = (list, what) => (v, el) => {
  const t = toStr(v).trim(); if (!t) return '';
  const hit = list.find(x => x.toLowerCase() === t.toLowerCase());
  if (!hit) throw new Error(`"${el.name}": ${what} must be one of ${list.join(', ')}`);
  return hit;
};
// the longest wait a timer can hold (about 24 days); a longer On time would make the computer fire it at once (Code scanning)
const MAX_TIMER_MS = 2147483647;
const timerMs = ms => (ms <= MAX_TIMER_MS ? ms : MAX_TIMER_MS);
// the BruControl names work too (Fritz: Name Fore Text Color, Value Background Text Color ...)
const LOOK_ALIAS = { nameforecolor: 'namecolor', namebackcolor: 'namebg', valueforecolor: 'valuecolor', valuebackcolor: 'valuebg' };
const LOOK_PROPS = {
  namecolor: v => toStr(v).trim().slice(0, 40), namebg: v => toStr(v).trim().slice(0, 40),
  valuecolor: v => toStr(v).trim().slice(0, 40), valuebg: v => toStr(v).trim().slice(0, 40),
  namealign: pick(ALIGNS, 'nameAlign'), valuealign: pick(ALIGNS, 'valueAlign'),
  valuetype: (v, el) => {
    const t = pick(['LED', 'Text', 'Gauge', 'Dial', 'Bar'], 'valueType')(v, el).toLowerCase();
    if ((t === 'gauge' || t === 'dial' || t === 'bar') && hasState(el)) throw new Error(`"${el.name}" has an ON / OFF state, so its valueType can only be LED or Text`);
    return t;
  },
  digits: (v, el) => { const d = toStr(v).trim() === '' ? '' : Math.round(Number(v)); if (d !== '' && !(d >= 1 && d <= 12)) throw new Error(`"${el.name}": digits must be 1 to 12`); return d; },
  // text box attributes (public/textbox.js): the whole item's text, its size and its place on the Tab
  forecolor: v => toStr(v).trim().slice(0, 40), backcolor: v => toStr(v).trim().slice(0, 40),
  alignment: (v, el) => { const a = tbAlign(v); if (a === null) throw new Error(`"${el.name}": alignment must be Left, Center or Right`); return a; },
  width: px('width', 1), height: px('height', 1), xposition: px('xPosition', 0), yposition: px('yPosition', 0),
  // Layer Order (Rule 1.29, BruControl's Z Order): 1 is on top, 2 under it ...; a Process moves the item to that place on its Tab
  // (the others move down one on the screen); "" puts back its Properties' number
  // Data Display (Rule 6.26): which of its values it shows, by key or by its words (Flow_1.display = "Total"); "" = its Properties' pick
  display: (v, el) => {
    if (!displayChoices(el)) throw new Error(`"${el.name}" has only one value to show, so it has no display to pick`);
    return displayKey(el, v);
  },
  // Time and DateTime formats (Rule 2.45): how a Timer or a Time / DateTime Widget shows its time (wgt_TM_Boil_BR.showas = "mm:ss")
  showas: (v, el) => {
    if (!hasShowAs(el)) throw new Error(`"${el.name}" shows no time, so it has no showas (format)`);
    return toStr(v).trim().slice(0, 60);
  },
  // a Value Widget's Format (Panel Update 8): Fixed, Number, Percent, Scientific, Accounting, Financial, Currency, Currency rounded
  numformat: (v, el) => {
    if (el.type !== 'valueWidget') throw new Error(`"${el.name}" is not a Value Widget, so it has no number format`);
    const k = numFormatKey(v); if (k === null) throw new Error(`"${el.name}".format must be one of ${NUM_FORMATS.map(f => f[1]).join(', ')}`);
    return k;
  },
  layer: (v, el) => { const t = toStr(v).trim(); if (t === '') return ''; const n = Number(t); if (!Number.isInteger(n) || n < 1) throw new Error(`"${el.name}": layer (Layer Order) must be a whole number from 1 up (1 is on top)`); return n; },
};
function px(what, min) {
  return (v, el) => { const n = tbPixels(v); if (n === null || (n !== '' && n < min)) throw new Error(`"${el.name}": ${what} must be a number of pixels${min ? ' above 0' : ', 0 or more'}`); return n; };
}
// the text box attributes start empty: the item shows what its properties say until a Process changes one
const TB_START = { forecolor: '', backcolor: '', alignment: '', width: '', height: '', xposition: '', yposition: '', layer: '' };
// an empty size or place reads as the one in its properties (Text_1.width is 220, not "")
const GEOM_KEY = { width: 'w', height: 'h', xposition: 'x', yposition: 'y', layer: 'layer' };
const GEOM_DFLT = { w: 120, h: 60, x: 0, y: 0, layer: 0 };
// Text added with "+ Text" in Edit layout is a Text Widget a Process can change too. A new one is named w_Text_1, w_Text_2 ...
// (Fritz, 2026-10-29); the name can be changed with ✏ Change name like any other (Rule 3.11).
export const TEXT_TYPE = 'text';
export const TEXT_PREFIX = 'w_Text_';
export function nameTexts(graphics, taken = []) {
  const used = new Set([...taken, ...graphics.map(g => g.name)].filter(Boolean).map(n => String(n).toLowerCase()));
  for (const g of graphics) {
    if (g.kind !== 'text' || g.name) continue;
    let n = 1;
    while (used.has((TEXT_PREFIX + n).toLowerCase())) n++;
    g.name = TEXT_PREFIX + n; used.add(g.name.toLowerCase());
  }
}
// The Text Widget's attributes a Process can use (Fritz, 2026-10-29), besides .text (.value = .text) and the text box ones
// (TB_ATTRS). Each one starts empty (''), which reads as what its Properties say; "" in a Process puts that back.
// attribute -> [its key in the Properties, its kind]
export const TEXT_ATTRS = {
  label: ['label', 'string'], label_visible: ['labelVisible', 'bool'], font_label: ['labelFont', 'font'], size_label: ['labelSize', 'size'],
  fore_label: ['labelColor', 'color'], back_label: ['labelBg', 'color'], bold_label: ['labelBold', 'bool'], alignment_label: ['labelAlign', 'align'],
  font: ['font', 'font'], size: ['fontSize', 'size'], bold: ['bold', 'bool'], tab: ['workspace', 'tab'], lock: ['locked', 'bool'],
};
const TEXT_START = Object.fromEntries(Object.keys(TEXT_ATTRS).map(k => [k, '']));
const fontName = css => FONTS.find(([c]) => c && c === css)?.[1].replace(/\s*\(.*\)$/, '') ?? '';

// Manual Valve Widgets have fixed names too: ManualValve_1, ManualValve_2 ... for older ones; new ones are wgt_MV_Label_TabID or
// wgt_TWV_Label_TabID (Fritz, 2026-11-06, Rule 3.14), as the Edit layout gives them
export function nameManualValves(graphics, taken = []) {
  const used = new Set([...taken, ...graphics.map(g => g.name)].filter(Boolean).map(n => String(n).toLowerCase()));
  for (const g of graphics) {
    if (!isMvGraphic(g) || /^(ManualValve_|wgt_MV_|wgt_TWV_)/.test(g.name ?? '')) continue;      // wgt_MV_ / wgt_TWV_: the Widget names (Rule 3.14)
    let n = 1; while (used.has('manualvalve_' + n)) n++;
    g.name = 'ManualValve_' + n; used.add('manualvalve_' + n);
  }
}

export const cleanName = n => String(n ?? '').trim();
// Names have no spaces from now on (Fritz, 2026-10-05): "Test Timer" -> Test_Timer, "sw_Advance_ BrewStatus" -> sw_Advance_BrewStatus
export const noSpaces = n => { n = cleanName(n); return /\s/.test(n) ? n.replace(/_*\s+_*/g, '_') : n; };

// The main value of each type: what the name alone means in a Process (Pump_Red = true, alm_Hops == false, Kettle_SP = 185.5)
const MAIN_PROP = { digitalOut: 'state', switch: 'state', pushButton: 'state', pulseButton: 'state', led: 'state', digitalIn: 'state', dutyCycle: 'state', hysteresis: 'state', fermentor: 'state', alarm: 'active', soundPlayer: 'active', videoWidget: 'active', flowMeter: 'rate' };
const NO_MAIN = ['label', 'picture', 'manual'];
MAIN_PROP[MANUAL_VALVE_TYPE] = 'state';
MAIN_PROP[MANUAL_PUMP_TYPE] = 'state';
MAIN_PROP[MANUAL_GLYCOL_TYPE] = 'state';
for (const t of [MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE]) MAIN_PROP[t] = 'state';
NO_MAIN.push(PROCESS_WIDGET_TYPE);       // a Process Widget has no value of its own
TYPE_PROPS[PROCESS_WIDGET_TYPE] = { phase: 'string' };      // ... what it shows comes from its Process (a Process uses start / stop on the Process itself)
// .phase: the Process Widgets of one Group act together (OakBarn Brewery, 2026-11-21, Panel Update 9, item 12; Rule 1.31): "" (free),
// delay or running. Set on any one of the Group, it is set on all of them (public/processwidget.js).
// Two-part paths (Rule 7.23): which runtime props of an item hold a picture or a sound path (each has .path and .file in a Process)
export function pathKind(el, prop) {
  if (!el) return null;
  if (PICTURE_PROPS.includes(prop)) return 'picture';
  if (prop === 'sound' && el.type === 'alarm') return 'sound';
  if (prop === 'path' && el.type === 'soundPlayer') return 'sound';
  if (prop === 'path' && el.type === VIDEO_TYPE) return 'video';       // the Video Widget's video (Rule 7.28)
  if (prop === 'value' && el.type === 'gGlobal' && el.kind === 'graphic') return 'picture';
  return null;
}
// .path / .file of Image Path 1, 2 and 3 (or the sound of an Alarm or Sound Player), Rule 7.23
const PATH_ATTRS = ['path', 'file', 'path_2', 'file_2', 'path_3', 'file_3'];
export const mainProp = el => !el || NO_MAIN.includes(el.type) ? null : (isVar(el) ? 'value' : MAIN_PROP[el.type] ?? 'value');
// Attributes written with a dot (name.visible), for autofill and Help. Two-choice ones are true/false.
export function attrsOf(el) {
  if (!el) return [];
  return attrKeys(el).map(a => SHOWN_NAME[a] ?? a);
}
function attrKeys(el) {
  const own = Object.keys(TYPE_PROPS[el.type] ?? {}).filter(p => !(isVar(el) && p === 'value') && p !== mainProp(el));
  if (el.type === 'timer') { own.push('countdown'); const i = own.indexOf('type'); if (i >= 0) own.splice(i, 1); }      // .countdown, never .type (Fritz, 2026-11-22)
  if (el.type === 'soundPlayer') own.push('play');      // the same as .active (the Insert bar, 2026-11-21)
  if (el.type === VIDEO_TYPE) { own.push('play', 'path_video'); const i = own.indexOf('path'); if (i >= 0) own.splice(i, 1); }      // .play and .path_video (Rule 7.28)
  if (isValve(el)) own.push('tapwater');
  if (isPump(el)) own.push('cover', 'covercolor', 'speed');
  if (el.type === 'alarm') own.push('path', 'label_fore', 'label_back', 'skynet_layer_2', 'state', 'w', 'h', 'x', 'y');      // Rule 7.21
  if (isVar(el) && el.kind === 'time') own.push('minute', 'seconds');      // Rule 1.30
  if (isMethodDevice(el)) own.push(...Object.keys(HEAT_PROPS));
  if (isGasBurner(el)) own.push(...Object.keys(FLAME_PROPS));
  if (isHeatElem(el)) own.push(...Object.keys(TUNE_PROPS));      // PID Auto-tune (Rule 6.39)
  if (el.type === TEXT_TYPE) return ['text', ...TB_ATTRS, ...Object.keys(TEXT_ATTRS)].sort();
  if (isManualValveWidget(el)) return [];
  // the Setpoint is .setpoint (OakBarn Brewery, 2026-11-09, Rule 6.19); a Process has no .target for it (Fritz, 2026-11-22)
  if (hasSetpoint(el)) { const i = own.indexOf('target'); if (i >= 0) own.splice(i, 1); own.push('setpoint'); }
  // a Heating Element or Fermentor Control is turned On or Off, never "Enabled" (Fritz, 2026-11-07: "I prefer on and Off rather than
  // enabled"; 2026-11-22: "enabled is gone"): a Process has no .enabled for it
  const all = [...new Set([...own, ...TB_ATTRS, ...Object.keys(COMMON_PROPS).filter(p => p !== 'visibility' && !(p === 'enabled' && (isMethodDevice(el) || el.type === FERM_TYPE))), ...PATH_ATTRS])];
  // an Alarm offers OakBarn Brewery's words (.path, .skynet_Layer_2); .sound and .setgraphic still work. .visible and .toggle are its own.
  if (el.type === 'soundPlayer') return all.filter(a => !AUDIO_HIDDEN[a]).sort();      // .visible follows .play (Panel Update 9)
  return (el.type === 'alarm' ? all.filter(a => !ALARM_HIDDEN[a] && !['setgraphic', 'sound'].includes(a)) : all).sort();
}
// Which attributes take true / false (and the main value, as ''), so predictive text can offer true and false after the =
export function boolAttrs(el) {
  if (!el) return [];
  if (isManualValveWidget(el)) return ['', 'state'];
  const kinds = isVar(el) ? G_KINDS : null;
  const out = [];
  const main = mainProp(el);
  if (main && (kinds ? (el.dataType ?? kinds[el.kind]?.dataType) === 'bool' : TYPE_PROPS[el.type]?.[main] === 'bool')) out.push('');
  for (const a of attrKeys(el)) if (['visible', 'hidden', 'countdown', 'tapwater', 'play'].includes(a) || (el.type === TEXT_TYPE ? TEXT_ATTRS[a]?.[1] : TYPE_PROPS[el.type]?.[a] ?? COMMON_PROPS[a]) === 'bool') out.push(a);
  return out;
}
// The Process Editor's Insert bar (OakBarn Brewery, 2026-11-21): which of its dropdowns lists this item. Each dropdown lists only
// what is already in the Schema (nothing is added from there); null = on none of them
export function insertGroup(el) {
  if (!el) return null;
  if (isPump(el) || el.type === MANUAL_PUMP_TYPE) return 'pumps';
  if (isManualValveWidget(el)) return 'mvalves';
  if (isValve(el)) return 'valves';
  if (isHeatElem(el) || isGasBurner(el)) return 'heat';
  return { pwmOut: 'pwm', [TEXT_TYPE]: 'text', soundPlayer: 'audio', picture: 'graphic', valueWidget: 'value', codeValueWidget: 'value', timeWidget: 'time', dateTimeWidget: 'datetime', temperature: 'probe' }[el.type] ?? null;
}
// A Heating Element's runtime: the method it starts with and every method's settings (its Properties, or the starting values)
function heatRuntime(el, r) {
  const k = startMethod(el);
  r.method = heatMethodWord(k); r.output = false; r.value = 0; r.enabled = r.state;
  for (const [p, key] of ALL_HEAT_SETTINGS) { const v = el[key]; r[p] = v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? (p === 'interval' && isFermChiller(el) ? CHILLER_DUTY_START_MS : heatDefault(k, p)) : Number(v); }
}
// Future Use: No Hardware Yet (PR 965 test run, items 6 and 8; OakBarn Brewery, 2026-12-22): the words when something tries to turn it on,
// and what counts as turning it on (On, Enabled, its output, or a value or power above 0)
export const futureUseWords = name => `${name} is marked Not wired yet, so Skynet never turns it on. Once it is wired, untick "Tick if not wired yet" in its Properties or the Wiring Table.`;
// A Hand Lit burner (OakBarn Brewery, 2026-12-24: "A gas valve must never be opened on a Manual Gas Burner without a Confirmation of the
// ignition source is ready"): its gas opens only with a person's Done on a screen, one Done for one opening. Every other way in (a click,
// voice, MQTT, a Process, a restart) is refused; a click, voice or MQTT puts the question on every screen (lib/engine.js lightAsk).
export const LIGHT_OK_MS = 10000;      // a Done is good for the opening that follows it at once
export const HAND_LIT_ASK_SOURCES = ['ui', 'mqtt', 'voice', 'api', 'user', 'ha'];
export const handLitWords = name => `${name} is a Hand Lit burner: its gas opens only after a person presses Done on a screen to say the lighter is ready.`;
export const lightAskWords = label => `Hand Lit burner ${label}: have the lighter ready. The gas opens when you press Done: light it at once.`;
// cleaner in the Mash Tun (Rule 16.25): a valve opened by a click, voice, MQTT, the API or an Alarm while the guard is on, that would join a
// Mash Tun to the wort, stays shut and the red Nanny goes to every screen (lib/engine.js cleanerAsk). Processes are asked in lib/engine.js.
export const CLEANER_ASK_SOURCES = ['ui', 'mqtt', 'voice', 'api', 'user', 'ha', 'alarm'];
function turnsOn(el, prop, value) {
  if (['state', 'enabled', 'output', 'active'].includes(prop)) return yes(value);
  if (prop === 'value') return typeof value === 'number' || /^-?\d/.test(String(value ?? '')) ? Number(value) > 0 : yes(value);
  if (['power', 'pwmpower', 'dutycycle'].includes(prop)) return Number(value) > 0 && ['pwmOut', 'dutyCycle'].includes(el.type);
  return false;
}
const coverName = v => PUMP_COVER_CHOICES.find(x => x.toLowerCase() === String(v ?? '').trim().toLowerCase()) ?? 'None';
const yes = v => v === true || /^(true|1|on|yes|visible|countdown)$/i.test(String(v ?? '').trim());

// ---- saved gGlobal values (Rule 1.22) ----
const PERSIST_MS = 300, PERSIST_MAX_MS = 1000;
// Written so a power cut can't leave a half-written file: the new values go to state.json.tmp, are flushed to the disk,
// the last good state.json becomes state.json.bak, then the new file takes its place.
export function writeSafely(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeSync(fd, text); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch { /* keep going */ } }
  // Works on every Brain (Pi, Linux, Mac, Windows; Rule 1.7). On Windows a virus checker can hold the file for a moment and
  // refuse the swap, so then the new values are copied over it instead.
  try { fs.renameSync(tmp, file); } catch { fs.copyFileSync(tmp, file); try { fs.unlinkSync(tmp); } catch { /* left for next time */ } }
}
// The saved values: state.json, or state.json.bak when state.json is missing or broken. Nothing saved yet: {}.
export function readState(file) {
  for (const f of [file, file + '.bak']) {
    try { const o = JSON.parse(fs.readFileSync(f, 'utf8')); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch { /* next */ }
  }
  return {};
}

export class Store extends EventEmitter {
  // a person's Done for a Hand Lit burner (burner name -> when): the next opening of its gas, at once
  grantLight(name) { (this.lightOk ||= new Map()).set(this.now(name), Date.now()); }
  grantCleaner(name) { (this.cleanerOk ||= new Map()).set(this.now(name), Date.now()); }      // the second Open Anyway (Rule 16.25): one opening
  // the cleaner guard's question (Rule 16.25): would opening this valve now join a Mash Tun to the wort? (null: no, or the guard is off)
  cleanerHitFor(name) {
    if (!this.config?.cleanerGuard) return null;
    const on = n => { try { return yes(this.getProp(n, 'state')); } catch { return false; } };
    try { return cleanerHit(this.config, this.now(name), on); } catch { return null; }
  }
  constructor(configPath, dataDir) {
    super();
    this.configPath = configPath;
    this.dataDir = dataDir;
    this.statePath = path.join(dataDir, 'state.json');
    this.config = null;
    this.els = new Map();     // name -> element definition (from config)
    this.rt = new Map();      // name -> runtime props
    this.texts = new Map();   // name -> { el, g }: text added with "+ Text" (its runtime props are in rt too)
    this.byKey = new Map();   // hidden key -> name now (lib/keys.js)
    this.former = new Map();  // a name given up by a rename -> the hidden key, so a running Process keeps finding it
    this.heatAlias = new Map();  // an old Duty Cycle / PID ... name merged into a Heating Element -> { to, method } (Rule 6.19)
    this.warned = new Set();
    this._persistTimer = null;
    this._pulses = new Map();  // momentary buttons waiting to turn off
    this.skn = { hpa: STD_HPA, boilC: boilC(STD_HPA) };   // air pressure and boil temperature now (lib/boiltemp.js sets it)
    this._soundSeq = 0;        // order alarms / sound players were turned on (the newest wins a tie)
    this.setMaxListeners(0);   // every waiting script listens for changes
  }

  load() {
    this.config = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
    const c = this.config;
    c.workspaces ??= [{ name: 'Main' }];
    // vessels live on the Equipment tab (Fritz, 2026-10-04)
    if (!c.workspaces.some(w => w.name === 'Equipment')) c.workspaces.push({ name: 'Equipment', width: 1600, height: 900 });
    c.elements ??= []; c.graphics ??= []; c.devices ??= []; c.autostart ??= [];
    c.mediaRoots ??= ['./media'];
    c.probes ??= [];
    assignIds(c);            // every Interface gets its 1-4 letter ID and every tab its 2 letter ID (public/naming.js)
    addSoundPlayer(c);
    const keyed = addKeys(c);  // every named item has its hidden key (a new item gets its own now)
    const was = JSON.stringify(c.graphics);
    linkClones(c.graphics, c.elements);      // Cloned Devices follow their parent by its key (a rename in the Config Editor too)
    // pipes run only Horizontal, Vertical or 45 and turn only at a fitting (Rule 5.19): older pipes with bends are cut at them
    const straightened = straightenPipes(c);
    if (straightened.length) console.log(`Pipes straightened (Horizontal, Vertical or 45 only): ${straightened.join('; ')}`);
    flowStandard(c.graphics);   // a pipe's Flow color is a color or None (Rule 5.21, public/flowcolor.js)
    // The General Type in a Device name (OakBarn Brewery, 2026-11-11: "use @ symbol", Rule 3.1): once per Schema, a Device named in the
    // Suggested Name form gets its General Type@ in front of its Type ID (BM_22_Pump_Pump_BH -> BM_22_DO@Pump_Pump_BH). Its hidden key
    // stays; what points to it follows here, and the Processes follow when the Brain picks up loadRenames (server.js).
    // Plain names (OakBarn Brewery, 2026-11-11: the "trouble" marks are "No No also", Rule 3.4): once per Schema, a Device, Widget or
    // other item whose name has a mark other than letters, numbers, _ ~ @ ° gets a ~ for each (an accent dropped, _2 if taken).
    let styled = false;
    this.loadRenames = new Map();
    if (!c.typeAtNames || !c.plainNames) {
      const taken = new Set([...c.elements, ...c.graphics].map(e => e?.name).filter(Boolean));
      const free = n => { if (!taken.has(n)) return n; let i = 2; while (taken.has(`${n}_${i}`)) i++; return `${n}_${i}`; };
      const want = (x, isEl) => {
        let n = x.name;
        if (!c.plainNames && n && !PLAIN_NAME.test(n)) n = plainName(n);
        if (isEl && !c.typeAtNames) n = typeAtName({ ...x, name: n }) || n;
        if (n && n !== x.name) { n = free(n); taken.add(n); this.loadRenames.set(x.name, n); }
      };
      for (const el of c.elements) if (!el.instanceOf) want(el, true);      // an Integrated Instance is VesselName.DeviceName (Rule 6.28)
      for (const g of c.graphics) if (g?.name && !g.of) want(g, false);
      if (this.loadRenames.size) {
        for (const el of c.elements) { const n = this.loadRenames.get(el.name); renameElementRefs(el, this.loadRenames); if (n) el.name = n; }
        for (const g of c.graphics) { const n = this.loadRenames.get(g.name); renameElementRefs(g, this.loadRenames); renameGraphicRefs(g, this.loadRenames); if (n && !g.of) g.name = n; }
        if (c.logSets) c.logSets = c.logSets.map(x => renameElementRefs(x, this.loadRenames));
        console.log(`Names brought up to date (General Type@, plain names): ${[...this.loadRenames].map(([a, b]) => `${a} -> ${b}`).join('; ')}`);
      }
      c.typeAtNames = true; c.plainNames = true; styled = true;
    }
    if (!c.oneWireCircuits) {      // 1-Wire circuits (Rule 6.37)
      const r = oneWireCircuitsUp(c);
      for (const [a, b] of r) this.loadRenames.set(a, b);
      if (r.size) console.log(`1-Wire probes on circuits: ${[...r].map(([a, b]) => `${a} -> ${b}`).join('; ')}`);
      styled = true;
    }
    // The Widget Type codes of 2026-12-20 (Rule 3.14; OakBarn Brewery: "Yes" to renaming once on load): once per Schema, an Alarm
    // named wgt_ALM_ gets its subclass code (ALM~SB, ALM~USR, ALM~PH, ALM~HD) and a Manual Pump wgt_MP_ gets MPmp. Its hidden key
    // stays; what points to it follows here (settings, Transfer rows, Manifold Sets ...), the Processes when the Brain picks up loadRenames.
    if (!c.widgetCodes) {
      const taken = new Set([...c.elements, ...c.graphics].map(e => e?.name).filter(Boolean)), map = new Map();
      for (const x of [...c.elements, ...c.graphics]) {
        let n = x?.name && !x.of && !x.instanceOf && newWidgetCodeName(x); if (!n || n === x.name) continue;
        if (taken.has(n)) { let i = 2; while (taken.has(`${n}_${i}`)) i++; n = `${n}_${i}`; }
        taken.add(n); map.set(x.name, n);
      }
      if (map.size) {
        for (const el of c.elements) { const n = map.get(el.name); renameElementRefs(el, map); if (n) el.name = n; }
        for (const g of c.graphics) { const n = map.get(g.name); renameElementRefs(g, map); renameGraphicRefs(g, map); if (n && !g.of) g.name = n; }
        for (const k of ['logSets', 'transfers', 'manifoldSets', 'hopDropAlarms']) if (c[k] && typeof c[k] === 'object') c[k] = renameElementRefs(c[k], map, false);
        if (c.brewProcess?.fields) renameElementRefs(c.brewProcess.fields, map, false);
        for (const [a, b] of map) this.loadRenames.set(a, b);
        console.log(`Widget names given their new Type codes: ${[...map].map(([a, b]) => `${a} -> ${b}`).join('; ')}`);
      }
      c.widgetCodes = true; styled = true;
    }
    // a Label can't have © ® ™ (kept for copyright notices) or @ ~ (kept for the Suggested Name) (OakBarn Brewery, 2026-11-11, Rule 3.4):
    // on load © ® ™ are taken out and @ ~ become a space
    // and a Label never starts or ends with a space (OakBarn Brewery, 2026-11-11: an issue in BruControl, removed from Skynet)
    for (const x of [...c.elements, ...c.graphics]) {
      if (!x || typeof x.label !== 'string') continue;
      const t = LABEL_NO.test(x.label) ? cleanLabel(x.label).replace(/ {2,}/g, ' ').trim() : x.label.trim();
      if (t !== x.label) { x.label = t; styled = true; }
    }
    // Defaults are for new things only (OakBarn Brewery, 2026-11-14: "New Things Only", Rule 2.42): once per Schema, every item keeps
    // the Labels, Text Boxes and Default pipe size the Default tab gives it today (newLook), so a later change there only reaches new things
    if (!c.newLookKept) {
      const look = lookSnap(c.brewDefaults);
      if (look) for (const x of [...c.elements, ...c.graphics]) if (x && !x.newLook) x.newLook = { ...look };
      c.newLookKept = true; styled = true;
    }
    // IP Type (Rule 5.40, public/iptype.js): once per Schema, every pipe and hose already made gets the Default IP Type of that day
    // on both ends, and every pump its In and Out IP Type (from its Ports, else the Default pipe IP Type)
    if (!c.ipTypeKept) {
      const d = c.brewDefaults || {};
      for (const g of c.graphics) if (g?.kind === 'pipe' && !g.ipTypeFrom)
        g.ipTypeFrom = g.ipTypeTo = defaultIpType(d, { hose: !!g.hose, qd: !!g.qd, inch: g.size === 'custom' ? 0.5 : +g.size || 0.5 });
      for (const e of c.elements) if (isPump(e) && !e.ipTypeIn) e.ipTypeIn = e.ipTypeOut = pumpIpType(e.pumpPorts, d);
      c.ipTypeKept = true; styled = true;
    }
    // Sized IP Types (Rule 5.40, OakBarn Brewery 2026-11-16): once per Schema, an old plain type (Tri-Clamp, NPT, BSP, Quick Disconnect)
    // becomes its size: a pipe or hose end from its own size (a thread is male, MPT), a pump from its Ports (female), a Stove Top outlet
    // female; then every pipe or hose end on a pump or Stove Top outlet fits it, and a hose's Quick Disconnect ends are set
    if (!c.ipSizesKept) {
      const inch = g => g.size === 'custom' ? (g.sizeUnits === 'mm' ? +g.sizeCustom / 25.4 : +g.sizeCustom) || 0.5 : +g.size || 0.5;
      for (const g of c.graphics) if (g?.kind === 'pipe') for (const k of ['ipTypeFrom', 'ipTypeTo']) if (g[k] && !isIpCode(g[k])) g[k] = toSized(g[k], inch(g));
      for (const g of c.graphics) if (g?.vesselType === 'stoveTopOut' && g.ipTypeOut && !isIpCode(g.ipTypeOut)) g.ipTypeOut = toSized(g.ipTypeOut, 0.5, { female: true });
      for (const e of c.elements) if (isPump(e)) for (const k of ['ipTypeIn', 'ipTypeOut']) if (e[k] && !isIpCode(e[k])) e[k] = pumpIpType(e.pumpPorts, c.brewDefaults || {});
      fitOwnedEnds(c);
      c.ipSizesKept = true; styled = true;
    }
    // The Gas Burner (Rule 6.49, public/gasburner.js): a Gas Valve (the Burner) or a Heating Element with Gas burner On saved before it is
    // the one Gas Burner Device now (Burner kind, Method, one Igniter and flame safety list), changed over when the Schema loads (no old ways)
    if (burnersToday(c.elements) | burnersToday(c.buildDraft?.elements)) { styled = true; console.log('Gas Burners brought up to date'); }
    // Chiller Material, Number of Plates and IP Fittings (Rule 19.10, OakBarn Brewery 2026-12-20): once per Schema, a chiller with no
    // Material (As drawn, or a Copper Coil row) is Copper, a Plate chiller gets its Number of Plates, every chiller IP its IP Fitting
    // (from its Connection Standard, else MPT1/2), and the pipe and hose ends on them fit by themselves
    if (!c.chillerKitKept) {
      if (fillChillers(c)) fitOwnedEnds(c);
      c.chillerKitKept = true; styled = true;
    }
    for (const x of [...c.elements, ...c.graphics]) if (x && '_old' in x) { delete x._old; styled = true; }      // an Edit layout mark, never kept
    // the Graph Widget's hidden type is graph, like its shown name (Rule 3.15, OakBarn Brewery, 2026-12-20): one saved as chart changes once
    for (const x of c.elements) if (x?.type === 'chart') { x.type = 'graph'; styled = true; }
    if (fitValveBoxes(c)) styled = true;      // a Skynet side-view valve's box is as long as the valve, 300 across (Rule 5.29)
    // a pipe's old "Only when ALL of these are on" list is gone (OakBarn Brewery, 2026-11-16: background TMI): Skynet works out the flow
    // and its old Reverse flow switch (OakBarn Brewery, 2026-11-16: only a Check Valve sets a direction, in its own Properties), and its
    // old Show when nothing flows switch (a pipe or hose always shows: "Pipes are physically there and cannot disappear in the real world")
    for (const g of c.graphics) if (g?.kind === 'pipe') for (const k of ['flowWhen', 'reverse', 'baseVisible']) if (k in g) { delete g[k]; styled = true; }
    const saved = readState(this.statePath);
    for (const [a, b] of this.loadRenames) if (saved[a] !== undefined && saved[b] === undefined) saved[b] = saved[a];
    this.els.clear(); this.rt.clear(); this.byKey.clear(); this.former.clear(); this.heatAlias.clear();
    for (const el of c.elements) this._addRuntime(el, saved[cleanName(el.name)]);
    this._syncControlled();
    this._addTexts();
    // Tab Styles (Fritz, 2026-10-30): once per Schema, a Recipe Tab with no Tab Style of its own gets Tennyson (changeable later)
    if (!c.recipeTennyson) {
      for (const w of c.workspaces ?? []) if (/^recipe$/i.test(String(w.name).trim()) && !w.style) w.style = 'sky_tab_tennyson';
      c.recipeTennyson = true; styled = true;
    }
    // One click toggles a Pump (Fritz, 2026-11-04, Rule 2.33): once per Schema, a Pump Device (and a Picture Widget that follows one)
    // stops asking ON / OFF first. "Ask before changing" can still be switched back on in its Properties.
    if (!c.pumpOneClick) {
      for (const el of c.elements) if (el.confirm && (isPump(el) || (el.type === 'picture' && isPump(c.elements.find(x => x.name === el.follow))))) delete el.confirm;
      c.pumpOneClick = true; styled = true;
    }
    // One click toggles a Heating Element too (Fritz, 2026-11-08: "Individual elements toggle on off. I really do not like the popup to
    // turn any thing on", Rule 2.33): once per Schema, a Heating Element (and a Picture Widget that follows one) stops asking ON / OFF
    // first. "Ask before changing" can still be switched back on in its Properties.
    if (!c.elementOneClick) {
      for (const el of c.elements) if (el.confirm && (isHeatElem(el) || (el.type === 'picture' && isHeatElem(c.elements.find(x => x.name === el.follow))))) delete el.confirm;
      c.elementOneClick = true; styled = true;
    }
    // Valves and Heating Elements always have a Toggle (OakBarn Brewery, 2026-11-09: "Valves and Heaters Toggle cannot have None, Default
    // to Toggle", Rule 2.46): one with None (or none set) is Toggle; Push Button stays. Every time a Schema loads, since None is not allowed.
    for (const el of c.elements) if (noNoneTap(el) && (!el.tap || el.tap === 'none')) { el.tap = 'toggle'; styled = true; }
    // The Pump Standard (Fritz, 2026-11-05, Rule 5.27): every Skynet pump picture is drawn in the same 300 x 300 box with its IPs in
    // the same spots, shown 150 x 150. Once per Schema, a Pump Device or Picture Widget showing one becomes 150 x 150 about its middle,
    // so a pump can be swapped for another in the same place and stay joined. A user's own pump picture and the sump pump are left as they are.
    if (!c.pumpStandard) {
      const std = p => /(?:^|\/)Images\/Skynet\/Pumps\/Pump_(?!Sump)[A-Za-z0-9_]+\.(?:svg|png)$/.test(String(p || ''));
      for (const el of c.elements) {
        if (!(isPump(el) || el.type === 'picture') || !(std(el.imageOff) || std(el.imageOn))) continue;
        const w = el.w || 120, h = el.h || 60;
        if (w === 150 && h === 150) continue;
        el.x = Math.round((el.x || 0) + (w - 150) / 2); el.y = Math.round((el.y || 0) + (h - 150) / 2); el.w = 150; el.h = 150;
      }
      c.pumpStandard = true; styled = true;
    }
    // The Valve Standard (Fritz, 2026-11-05, Rule 5.29): every valve picture is drawn in the same 300 x 300 box with its pipe through the
    // middle, so its IPs are always on the same spots. Once per Schema, a valve Device (on/off or Proportional) with a picture, or a
    // Picture Widget showing a Skynet valve picture, becomes square about its middle: 150 x 150, or smaller where a pipe joined to it
    // is too short for its IPs to move out that far (never smaller than it was across its IPs), so no pipe is turned round.
    if (!c.valveStandard) {
      const vpic = p => /(?:^|\/)Images\/Skynet\/Valves\/(?:Valve_(?!Check)|Motorized_TC15_Ball_Valve_)[A-Za-z0-9_]+\.svg$/.test(String(p || ''));
      const isV = el => ['valve', 'propValve'].includes(el.subtype) && el.type !== 'flowMeter' && !el.inline && (el.imageOff || el.imageOn);
      for (const el of c.elements) {
        if (!(isV(el) || (el.type === 'picture' && (vpic(el.imageOff) || vpic(el.imageOn) || vpic(el.image))))) continue;
        const w = el.w || 120, h = el.h || 60, cx = (el.x || 0) + w / 2, cy = (el.y || 0) + h / 2;
        let side = 150;
        for (const p of (c.graphics || []).filter(g => g.kind === 'pipe' && !g.hose && Array.isArray(g.points) && g.points.length >= 2)) {
          const on = id => id === `dev:${el.name}:in` || id === `dev:${el.name}:out`;
          const far = on(p.from) ? p.points[p.points.length - 1] : on(p.to) ? p.points[0] : null;
          // a side-view valve's box is then cut to half its length (Rule 5.29), so its IPs are only a quarter of this out from its middle
          if (far) side = Math.min(side, (valveCropped(el) ? 4 : 2) * (Math.hypot(far[0] - cx, far[1] - cy) - 6));
        }
        side = Math.round(Math.max(side, Math.max(w, h), 40));
        if (side === w && side === h) continue;
        el.x = Math.round(cx - side / 2); el.y = Math.round(cy - side / 2); el.w = side; el.h = side;
      }
      c.valveStandard = true; styled = true;
    }
    // All valves the same size (Fritz, 2026-12-04: "Why are these Smaller? All Valves same size!"): the square step above once cut a
    // valve down by twice the gap to its pipe's far end, not four times, so a Skynet side-view valve with a short pipe stub came out about
    // half size. Once per Schema, such a valve smaller than the standard 75 long (93 across) grows back to it about its middle, still
    // fitted to its valve band, as far as its pipes let it (no pipe turned round).
    if (!c.valveSameSize) {
      const STD = VCROP.long / 2;
      for (const el of c.elements) {
        if (!['valve', 'propValve'].includes(el.subtype) || el.type === 'flowMeter' || el.inline || !valveCropped(el)) continue;
        const w = +el.w || 0, h = +el.h || 0, along = Math.min(w, h); if (!w || !h || along >= STD) continue;
        const cx = (+el.x || 0) + w / 2, cy = (+el.y || 0) + h / 2;
        let a = STD;
        for (const p of (c.graphics || []).filter(g => g.kind === 'pipe' && !g.hose && Array.isArray(g.points) && g.points.length >= 2)) {
          const on = id => id === `dev:${el.name}:in` || id === `dev:${el.name}:out`;
          const far = on(p.from) ? p.points[p.points.length - 1] : on(p.to) ? p.points[0] : null;
          if (far) a = Math.min(a, 2 * (Math.hypot(far[0] - cx, far[1] - cy) - 6));
        }
        a = Math.round(a); if (a <= along) continue;
        const sq = { ...el, x: Math.round(cx - a), y: Math.round(cy - a), w: 2 * a, h: 2 * a };     // as a square of twice its length,
        fitValveBox(sq); Object.assign(el, { x: sq.x, y: sq.y, w: sq.w, h: sq.h });               // then cut to the valve, pipe line kept
      }
      c.valveSameSize = true; styled = true;
    }
    // The bolt (Fritz, 2026-11-04, Rule 7.16): once per Schema, every valve a Process can switch, Proportional Valve and Pump with no
    // On overlay gets the red and yellow lightning bolt (steady). Picking (none) after that keeps none.
    const powered = el => (isValve(el) && el.valveType !== 'manual') || el.subtype === 'propValve' || isPump(el);
    if (!c.boltOverlay) {
      for (const el of c.elements) if (!el.imageOverlay && powered(el)) el.imageOverlay = BOLT;
      c.boltOverlay = true; styled = true;
    }
    // Fritz, 2026-11-04 later: the default is the steady bolt, the flashing one only a choice. Once per Schema, the flashing bolt
    // the first version gave out becomes the steady one.
    if (!c.boltSteady) {
      for (const el of c.elements) if (el.imageOverlay === BOLT_FLASH && powered(el)) el.imageOverlay = BOLT;
      c.boltSteady = true; styled = true;
    }
    // Confirmation Widgets (OakBarn Brewery, 2026-11-08: "Update all the Manual Valve Widgets in Skynet ... to the .confirmation true",
    // Rule 1.28): once per Schema, every Manual Valve Widget and Manual valve Device gets .confirmation ticked (it can be unticked after)
    if (!c.confirmationStd) {
      for (const g of c.graphics ?? []) if (isMvGraphic(g) && g.confirmation === undefined) g.confirmation = true;
      for (const el of c.elements) if (confirmOnToStart(el) && el.confirmation === undefined) el.confirmation = true;
      c.confirmationStd = true; styled = true;
    }
    // Word wrap is always on (OakBarn Brewery, 2026-11-17: "Get rid of slider Word Wrap is on 100%"): once per Schema, the old
    // switch's value goes
    if (!c.wrapAlways) {
      for (const el of c.elements) delete el.wrap;
      if (c.brewDefaults) delete c.brewDefaults.textWrap;
      c.wrapAlways = true; styled = true;
    }
    // every number is kept in metric (OakBarn Brewery, 2026-11-17: "switching units only affects display, not the data which is always
    // metric", Rule 2.59): a Vessel or Default settings number an older save kept in US units is turned into metric
    if (keepMetric(c)) styled = true;
    if (styled || keyed || JSON.stringify(c.graphics) !== was) this.writeConfig();
    if (this.loadRenames.size) this.emit('loadRenames', this.loadRenames);
  }

  // the "+ Text" text boxes: named (w_Text_1 ...) and given live attributes. Their names are saved with the next layout save.
  _addTexts() {
    for (const n of this.texts.keys()) this.rt.delete(n);
    this.texts.clear();
    nameTexts(this.config.graphics, [...this.els.keys()]);
    for (const g of this.config.graphics) {
      if (g.kind !== 'text' || this.els.has(g.name)) continue;
      this.texts.set(g.name, { el: { name: g.name, type: TEXT_TYPE, workspace: g.workspace }, g });
      if (g[KEY]) this.byKey.set(g[KEY], g.name);
      this.rt.set(g.name, { text: toStr(g.text ?? ''), visibility: g.visible === false ? 'hidden' : 'visible', hidden: g.hidden === true, ...TB_START, ...TEXT_START });
    }
    // Manual Valve Widgets: a Process reads ManualValve_1.state (true = open) and asks for it to be turned by hand
    nameManualValves(this.config.graphics, [...this.els.keys(), ...this.texts.keys()]);
    for (const g of this.config.graphics) {
      if (!isMvGraphic(g) || this.els.has(g.name) || this.texts.has(g.name)) continue;
      // a Hose Bib's Database and .API (Panel Update Final 3 #4, OakBarn Brewery, 2026-11-18: "My aim is not to restrict a User from the
      // Database or API"; Rule 18.49) ride along on it
      const db = { ...(g.api ? { api: g.api } : {}), ...(g.apiName ? { apiName: g.apiName } : {}), ...(g.database ? { database: g.database } : {}) };
      this.texts.set(g.name, { el: { name: g.name, type: MANUAL_VALVE_TYPE, label: g.label || g.name, workspace: g.workspace, confirmation: g.confirmation, ...(g.redValve ? { redValve: true } : {}), ...db }, g });
      if (g[KEY]) this.byKey.set(g[KEY], g.name);
      this.rt.set(g.name, { state: !!g.open || !!g.redValve });      // a red valve (a Pre-Made Manifold's, not set up yet) is always open: a pipe (OakBarn Brewery, 2026-12-26)
    }
  }

  // A Manual Valve Widget is opened or closed only by a click on its Tab (source 'ui'). It is kept in the layout (its .open),
  // so it is the same after a restart and on every screen.
  _setManualValve(name, el, prop, value, source) {
    if (!['state', 'value'].includes(prop)) throw new Error(`"${name}" is a Manual Valve: it has state (true = open)`);
    if (el?.redValve) return true;      // a red valve (not set up yet) is a pipe: always open, never shut (OakBarn Brewery, 2026-12-26)
    // 'confirm': someone pressed Done on the pop-up a Process showed (a Confirmation Widget, Rule 1.28)
    // an outside program or a Voice Command (its .API Read & Control, Rule 18.49): it is asked for by hand, the same as a Process line
    // (Rule 5.15). The Tab shows "Open it by hand" and the valve changes when someone turns it and clicks it; its .state tells when
    if (source === 'api') { const r0 = this.rt.get(name); if (r0.state !== yes(value)) this.emit('mvask', name, yes(value)); return r0.state; }
    if (source !== 'ui' && source !== 'confirm') throw new Error(`"${name}" is a Manual Valve: only a click on it on its Tab opens or closes it`);
    const v = yes(value), r = this.rt.get(name), g = this.texts.get(name)?.g;
    if (r.state === v) return v;
    r.state = v; if (g) { if (v) g.open = true; else delete g.open; }
    this.writeConfig();
    this.emit('change', name, 'state', v, source);
    return v;
  }

  _addRuntime(el, savedValue) {
    el.name = cleanName(el.name);
    toBackpaths(el); clockTimeOnly(el.database);
    if (!ELEMENT_TYPES.includes(el.type)) throw new Error(`Element "${el.name}": unknown type "${el.type}"`);
    if (this.els.has(el.name)) throw new Error(`Duplicate element name "${el.name}"`);
    if (isDataWidget(el)) el.dataType = DATA_WIDGETS[el.type] ?? cvDataType(el);      // a Code Value Widget: its Format (Rule 1.27)
    if (el.type === 'gGlobal') {
      const kinds = G_KINDS;
      el.kind ??= 'value';
      if (!kinds[el.kind]) throw new Error(`Element "${el.name}": unknown ${el.type} kind "${el.kind}"`);
      el.dataType = kinds[el.kind].dataType;
      // No Database and no .API on a gGlobal (OakBarn Brewery, 2026-11-13, Rule 1.33: "The only real use for a gGlobal is as a
      // variable with Global Scope"): outside programs read a Device's or Widget's own attributes; a Process sends a gGlobal to
      // the database with send_db / DBSend
      delete el.database; delete el.api; delete el.apiName;
    }
    const r = {
      label: el.label || el.name,      // an empty Label shows the Name
      visibility: el.visibility ?? 'visible', hidden: el.hidden === true && !el.integratedIn, ...TB_START,      // no Hidden Lock on an Integrated Item (Rule 2.47)
      ...(DISPLAY_CHOICES[isHeatElem(el) ? 'heat' : el.type] ? { display: '' } : {}),      // Data Display (Rule 6.26): '' = its Properties' pick
      ...(hasShowAs(el) ? { showas: '' } : {}),      // its format (Rule 2.45): '' = its Properties' pick
      ...(el.type === 'valueWidget' ? { numformat: '' } : {}),
      ...(isTempDelta(el) ? { setpoint: null } : {}),      // the Mash Delta's Setpoint in °C (Rule 2.90): NULL = no mash, it shows ---      // a Value Widget's Format (Panel Update 8): '' = its Properties' pick
      background: bgValue(el.background),
      image: el.backpath ?? '', imageon: el.imageOn ?? '', imageoff: el.imageOff ?? '', imageoverlay: el.imageOverlay ?? '',
      precision: el.precision ?? null, enabled: el.enabled ?? (el.type === 'pwmOut' || !CONTROL_TYPES.includes(el.type)), units: el.units ?? '',
    };
    for (const i of [1, 2, 3]) r[slotKey(i)] = el[slotKey(i)] ?? '';
    if (hasDeviceControlled(el)) r.device_controlled = controlledName(el) || SEMI_NONE;      // read only in a Process (set in its Properties)
    switch (el.type) {
      case 'gGlobal': case 'valueWidget': case 'codeValueWidget': case 'timeWidget': case 'dateTimeWidget': {
        // Every gGlobal is non-volatile (Rule 1.22, Fritz 2026-11-03): its saved value always comes back, there is no
        // "Keep value on restart" switch any more. Only a button (always starts let go) and a Long String with a file
        // (its value is the file) start from their own source.
        delete el.retain;
        const keep = savedValue !== undefined && !isButton(el);
        const init = keep ? savedValue : (isButton(el) ? false : (el.initial ?? defaultFor(el.dataType)));
        r.value = coerceOrNull(el.dataType, revive(init), el.precision);      // a saved NULL stays empty (Rule 1.32)
        if (isLong(el)) { r.file = el.file ?? ''; this._readLong(el, r, true); }
        break;
      }
      case 'digitalOut': case 'switch': r.state = !!el.initial; if (isValve(el)) r.tapwater = !!el.tapwater; if (isPump(el)) { r.cover = coverName(el.cover); r.covercolor = el.coverColor ?? ''; r.speed = pumpSpeed(el.speed); }
        if (isMethodDevice(el)) heatRuntime(el, r);
        if (isGasBurner(el)) { r.flameout = flameSettings(el).on ? 'On' : 'Off'; r.flameout_tripped = false; r.flameout_paused = 0; }
        if (isHeatElem(el)) for (const [k, t] of Object.entries(TUNE_PROPS)) r[k] = t === 'string' ? '' : 0;      // PID Auto-tune (Rule 6.39)
        break;
      case 'led': r.state = !!el.initial; break;                         // Semi_Widgets_Devices
      case 'pushButton': case 'pulseButton': r.state = false; break;      // a button always starts let go
      case 'digitalIn': r.state = !!el.initial; r.raw = false; r.count = 0; r.rate = 0; r.reset = false; break;
      case 'temperature': r.value = Number(el.initial ?? 0); r.raw = r.value; r.fault = false; r.setpoint = el.setpoint === '' || el.setpoint === null || el.setpoint === undefined || !Number.isFinite(Number(el.setpoint)) ? null : Number(el.setpoint); break;
      case 'analogIn': r.value = Number(el.initial ?? 0); r.raw = 0; r.fault = false; break;
      case 'analogOut': r.value = Number(el.initial ?? 0); break;
      case 'flowMeter': r.rate = 0; r.total = 0; r.raw = 0; break;
      case 'scale': r.value = 0; r.volume = 0; r.raw = 0; r.tare = false; r.calibrate = 0; break;
      case 'hydrometer': r.value = 0; r.sg = 0; r.plato = 0; r.brix = 0; r.temperature = 0; r.battery = 0; r.rssi = 0; r.angle = 0; r.lost = true; r.lastseen = ''; r.og = Number(el.og) || 0; r.abv = 0; break;
      case 'stepper':
        r.position = 0; r.steps = 0; r.moving = false; r.homed = false; r.target = 0; r.move = 0;
        r.speed = Number(el.maxSpeed) || 1; r.run = 0; r.stop = false; r.home = false; r.reset = false; break;
      case 'timer':
        r.value = coerce('time', el.initial ?? 0); r.running = !!el.initRunning; r.type = el.timerType ?? 'countup';
        r.resetvalue = coerce('time', el.resetValue ?? 0); break;
      case 'alarm':
        r.active = false; r.loop = el.loop ?? false; r.sound = el.sound ?? ''; r.email = el.emailNotify === true;      // Alarm Email (Rule 7.17)
        r.fileindex = el.fileIndex ?? 1; delete el.soundMode;      // no Custom / Default / None (OakBarn Brewery, 2026-11-21): a sound is a path to a file, or the Missing Alarm Sound plays (Rule 7.20)
        r.playing = false; r.at = coerce('time', el.at ?? 0); r.before = coerce('time', el.before ?? '00:10:00');
        r.step = 0; r.setgraphic = ''; r._queue = []; r.waiting = 0;      // the Alarm Chain (Rule 7.16): no step yet, Layer 2 is its Properties' Set Graphic
        r.priority = alarmPriority(el.priority, soundPriority(el)) ?? soundPriority(el); r.finished = false;      // Rule 7.18
        r.string = String(el.string ?? ''); r.playtime = Math.max(0, Number(el.playTime) || 0);      // Rule 7.21
        if (el.alarmClass === 'prehop') { PREHOP_MARKS.forEach((p, i) => { r[slotKey(i + 1)] = p; }); r.image = PREHOP_MARKS[0]; if (!(Number(r.background) >= 1 && Number(r.background) <= 3)) r.background = '1'; }
        if (el.alarmClass === 'hopdrop') { r.backpath = r.image = el.backpath || HOPDROP_PIC; r.background = '1'; }      // one picture (Rule 7.12)
        break;
      case PROCESS_WIDGET_TYPE: r.phase = ''; r.pressed = false; break;
      case 'soundPlayer': r.path = el.path ?? ''; r.path_image = el.pathImage ?? ''; r.active = false; r.loop = el.loop ?? false; r.playing = false; break;
      case VIDEO_TYPE: r.path = el.path ?? ''; r.active = !!el.autoPlay; r.loop = el.loop ?? false; break;      // the Video Widget (Rule 7.28)
      case 'graph': {
        const n = (x, d) => (x === '' || x === undefined || x === null || !Number.isFinite(Number(x)) ? d : Number(x));
        r.spanseconds = n(el.spanSeconds, 3600); r.refreshinterval = n(el.refreshInterval, 60); r.hgridlines = n(el.hGridLines, 4); r.vgridlines = n(el.vGridLines, 0);
        r.xaxiscolor = el.xAxisColor ?? '';
        for (const i of [1, 2]) {
          r[`ch${i}element`] = el[`ch${i}Element`] ?? ''; r[`ch${i}autoscale`] = el[`ch${i}AutoScale`] !== false;
          r[`ch${i}ymin`] = n(el[`ch${i}YMin`], 0); r[`ch${i}ymax`] = n(el[`ch${i}YMax`], 0);
          r[`ch${i}linecolor`] = el[`ch${i}LineColor`] ?? ''; r[`ch${i}axiscolor`] = el[`ch${i}AxisColor`] ?? ''; r[`ch${i}value`] = el[`ch${i}Value`] ?? '';
        }
        break;
      }
      case 'pwmOut': r.value = Number(el.initial ?? 0); break;
      case 'manual':
        r.setpoint = Number(el.setpoint ?? 0); r.heat = false; r.pump = false; r.timer = coerce('time', 0); r.volume = Number(el.volume ?? 0);
        r.reading = 0; r.message = ''; r.waiting = false; r.confirmed = false; r.power = false; r.heat2 = false; r.heat3 = false; r.run = false; break;
      case 'dutyCycle': r.dutycycle = Number(el.dutyCycle ?? 0); r.interval = Number(el.interval ?? 1000); r.state = false; break;
      case FERM_TYPE: r.state = false; r.mode = fermModeWord(fermModeKey(el.mode) ?? 'auto'); r.doing = 'Off';
        for (const [p, key] of FERM_SETTINGS) { const v = el[key]; r[p] = v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? fermDefault(p) : Number(v); }
        break;
      case 'hysteresis': r.target = Number(el.target ?? 0); r.onoffset = Number(el.onOffset ?? 0); r.ondelay = Number(el.onDelay ?? 0); r.state = false; break;
      case 'pid':
        r.target = Number(el.target ?? 0); r.value = 0; r.state = false;
        for (const k of ['kp', 'ki', 'kd']) r[k] = Number(el[k] ?? 0);
        r.maxoutput = Number(el.maxOutput ?? 100); r.maxintegral = Number(el.maxIntegral ?? 100);
        r.calctime = Number(el.calcTime ?? 1); r.outtime = Number(el.outTime ?? 1); break;
      case 'deadband':
        r.target = Number(el.target ?? 0); r.value = 0; r.state = false;
        r.deadbandoffset = Number(el.deadbandOffset ?? 0.5); r.innerbandoffset = Number(el.innerBandOffset ?? 2);
        r.initialoutput = Number(el.initialOutput ?? 0); r.innerbanddrive = Number(el.innerBandDrive ?? 1); r.outerbanddrive = Number(el.outerBandDrive ?? 5);
        r.maxoutput = Number(el.maxOutput ?? 100); r.calctime = Number(el.calcTime ?? 10); r.outtime = Number(el.outTime ?? 2); break;
    }
    if (MANUAL_HAND_TYPES.includes(el.type)) r.state = false;       // a Manual Pump starts OFF (Rule 5.15a)
    this.els.set(el.name, el);
    this.rt.set(el.name, r);
    // the old Devices merged into this Heating Element (Rule 6.19): a Process that still says "HLT_PID" finds it, in PID
    if (isMethodDevice(el)) for (const a of el.heatControls ?? []) { const k = heatMethodKey(a?.method), n = cleanName(a?.name); if (k && n && n !== el.name) this.heatAlias.set(n, { to: el.name, method: k }); }
    if (el[KEY]) this.byKey.set(el[KEY], el.name);
  }

  // ---- media folders: images and text files are paths that must be inside one of them ----
  mediaRoots() { return (this.config?.mediaRoots ?? ['./media']).map(r => path.resolve(path.dirname(this.configPath), '..', r)); }
  resolveMedia(p) {
    if (!p) return null;
    const roots = this.mediaRoots();
    const full = path.isAbsolute(p) ? path.resolve(p) : path.resolve(roots[0], p);
    const norm = s => process.platform === 'win32' ? s.toLowerCase() : s;
    if (!roots.some(r => norm(full).startsWith(norm(r + path.sep)) || norm(full) === norm(r))) return null;
    return full;
  }

  // A media path that exists: upper/lower case is ignored (BruControl ran on Windows, so "Wave/X.WAV" finds "wave/x.wav").
  findMedia(p) {
    const full = this._findMedia(p);
    if (!full || fs.existsSync(full)) return full;
    // a picture moved into a picture group (a folder in Images) is still found by its old path, e.g. Images/MyPump.png
    const name = String(p).replace(/\\/g, '/').split('/').pop();
    if (/^(\.?\/)?(images\/)?[^/]+$/i.test(String(p).replace(/\\/g, '/')) && PICTURE.test(name)) {
      const images = this._findMedia('Images');
      let groups = []; try { groups = fs.readdirSync(images, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('.')); } catch { }
      for (const e of groups) { const alt = this._findMedia(`Images/${e.name}/${name}`); if (alt && fs.existsSync(alt)) return alt; }
      for (const e of groups.filter(e => /^skynet$/i.test(e.name))) {       // and the Skynet groups
        let sub = []; try { sub = fs.readdirSync(path.join(images, e.name), { withFileTypes: true }).filter(x => x.isDirectory()); } catch { }
        for (const x of sub) { const alt = this._findMedia(`Images/${e.name}/${x.name}/${name}`); if (alt && fs.existsSync(alt)) return alt; }
      }
    }
    return full;
  }
  _findMedia(p) {
    const full = this.resolveMedia(p);
    if (!full || fs.existsSync(full)) return full;
    const root = this.mediaRoots().find(r => full.startsWith(r + path.sep));
    if (!root) return full;
    let cur = root;
    for (const part of path.relative(root, full).split(path.sep)) {
      let names; try { names = fs.readdirSync(cur); } catch { return full; }
      const hit = names.find(n => n === part) ?? names.find(n => n.toLowerCase() === part.toLowerCase());
      if (!hit) return full;
      cur = path.join(cur, hit);
    }
    return cur;
  }

  // Long String gGlobals: the value is the text of a file. Re-read when the file changes (checked at most once a second).
  _readLong(el, r, quiet) {
    r._checked = Date.now();
    if (!r.file) return;
    const f = this.resolveMedia(r.file);
    if (!f) { if (!quiet) this.emit('warn', `"${el.name}": ${r.file} is not inside a media folder (Settings > Media folders)`); return; }
    try {
      const st = fs.statSync(f);
      if (st.mtimeMs === r._mtime) return;
      r._mtime = st.mtimeMs;
      const text = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
      if (text !== r.value) { r.value = text; if (!quiet) this.emit('change', el.name, 'value', text, 'file'); }
    } catch { r._mtime = undefined; }
  }
  _writeLong(el, r, text) {
    if (!r.file) return;
    const f = this.resolveMedia(r.file);
    if (!f) throw new Error(`"${el.name}": ${r.file} is not inside a media folder (Settings > Media folders)`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text ?? '');          // NULL empties the file (Rule 1.32)
    try { r._mtime = fs.statSync(f).mtimeMs; } catch { }
  }
  pollFiles() {
    for (const el of this.els.values()) if (isLong(el)) { const r = this.rt.get(el.name); if (Date.now() - (r._checked ?? 0) >= 1000) this._readLong(el, r); }
  }

  // skn_Boil_Temp ... (Rule 1.18): skn_Boil_Temp is in the panel's Units (☰ Menu > Default settings > Units)
  sknValue(name) { return sknValue(name, this.skn, this.config?.brewDefaults?.units === 'Metric' ? 'Metric' : 'US'); }
  has(name) { return this.els.has(cleanName(name)) || this.texts.has(cleanName(name)) || this._alias(name) !== null || !!this._dotted(cleanName(name)); }
  // an old Device name merged into a Heating Element (Rule 6.19), when no Device has that name now
  _alias(name) { const n = cleanName(name); if (this.els.has(n) || this.texts.has(n)) return null; const a = this.heatAlias.get(n); return a && this.els.has(a.to) ? a : null; }
  // The name an item has now. A Process that was running when an item was renamed still says the old name: it is found
  // through the item's hidden key, so the Process keeps working (and uses the new name from its next start).
  // has() knows only the names of now, so a Process checked or started today must use the new name.
  now(name) {
    const n = cleanName(name);
    if (!this.els.has(n) && !this.texts.has(n)) { const d = this._dotted(n); if (d) return d; }
    if (this.has(n)) return n;
    const k = this.former.get(n), cur = k && this.byKey.get(k);
    return cur && this.has(cur) ? cur : n;
  }
  get(name) { const n = this.now(name); return this.els.get(n) ?? this.texts.get(n)?.el ?? (this._alias(n) ? this.els.get(this._alias(n).to) : undefined); }
  list(type) { return [...this.els.values()].filter(e => !type || e.type === type); }
  manualValves() { return [...this.texts.values()].map(t => t.el).filter(isManualValveWidget); }
  textWidgets() { return [...this.texts.values()].map(t => t.el).filter(el => el.type === TEXT_TYPE); }

  propType(el, prop) {
    const tp = TYPE_PROPS[el.type] ?? {};
    if (BACKPATH.test(prop)) return 'string';
    if (prop === 'tapwater' && isValve(el)) return 'bool';
    if ((prop === 'cover' || prop === 'covercolor') && isPump(el)) return 'string';
    if (prop === 'speed' && isPump(el)) return 'value';
    if (isMethodDevice(el) && prop in HEAT_PROPS) return HEAT_PROPS[prop];
    if (isGasBurner(el) && prop in FLAME_PROPS) return FLAME_PROPS[prop];
    if (isHeatElem(el) && prop in TUNE_PROPS) return TUNE_PROPS[prop];
    if (prop in tp) return tp[prop] ?? el.dataType;
    if (prop in COMMON_PROPS) return COMMON_PROPS[prop];
    return undefined;
  }

  // An Integrated Instance in a Process (OakBarn Brewery, 2026-11-09: "VesselName.DeviceName = on"): its name is VesselName.DeviceName,
  // so HLT_Vessel.hE_1 alone is the Instance's main value (a Heating Element's On / Off) and HLT_Vessel.hE_1.setpoint its Setpoint.
  // Returns [its name, the prop] when name.prop is one, or null.
  // Rule 5.31 (OakBarn Brewery, 2026-11-09: "you must use the Vessel_Device_Name.Integrated_Device_Name", HLT_Vessel.BM_8_DO@H_Element_HLT~element_BH
  // = On): the name of the Device built into the Vessel Device called VesselName, or null
  // VesselName.DeviceName, any capitals: an Integrated Instance's own name, or a Device built into that Vessel Device (null if none)
  _dotted(n) {
    if (!String(n).includes('.')) return null;
    const l = String(n).toLowerCase(); for (const k of this.els.keys()) if (k.toLowerCase() === l) return k;
    return this.builtInByVessel(n);
  }
  builtInByVessel(n) {
    const i = n.indexOf('.'); if (i < 1) return null;
    const v = n.slice(0, i).toLowerCase(), d = n.slice(i + 1).toLowerCase();
    const g = (this.config?.graphics || []).find(x => String(x.name ?? '').toLowerCase() === v); if (!g) return null;
    for (const [k, e] of this.els) if (e.integratedIn === g.id && e.vpKind && k.toLowerCase() === d) return k;
    return null;
  }
  // the Vessel Device a Device is built into, when a Process must call it VesselName.DeviceName (Rule 5.31); null for anything else
  // (an Integrated Instance's own name already has its vessel's)
  builtInVessel(name) {
    const e = this.els.get(name); if (!e?.integratedIn || !e.vpKind || e.instanceOf || String(name).includes('.')) return null;
    const g = (this.config?.graphics || []).find(x => x.id === e.integratedIn);
    return g?.name ? g.name : null;
  }
  instanceRef(name, prop) {
    if (this.has(name) || this._alias(name) || !prop) return null;
    const n = this.now(`${cleanName(name)}.${prop}`), el = this.els.get(n);
    return el ? [n, isMethodDevice(el) ? 'state' : 'value'] : null;
  }
  // Two-part paths (Rule 7.23, OakBarn Brewery 2026-11-13): MyAlarm.backpath.path / MyAlarm.backpath.file. The Process reader keeps
  // the first two words together (as for VesselName.DeviceName), so the name is "MyAlarm.backpath" and the prop "path" or "file".
  // A Graphic gGlobal's own value and a Sound Player's sound are paths too: gG_Pic.path, gG_Pic.file, SoundPlayer_1.file.
  // Returns [item name, path prop, 'path' | 'file'] or null.
  // The item's own .path / .file, .path_2 / .file_2 and .path_3 / .file_3 (OakBarn Brewery, 2026-11-13, "yes" to this mapping):
  // on a Device or Widget they are Image Path 1, 2 and 3 (.backpath, .backpath_2, .backpath_3); on an Alarm or a Sound Player .path
  // and .file are its sound; on a Graphic gGlobal its picture. A Long String gGlobal keeps its own .file (its text file).
  pathRef(name, prop) {
    const m = /^(path|file)(?:_([23]))?$/.exec(String(prop ?? '').toLowerCase());
    if (!m) return null;
    const part = m[1], slot = +(m[2] ?? 1);
    if (this.has(name)) {
      const el = this.get(name), nm = this.now(name), r = this.rt.get(nm);
      if (!el || !r) return null;
      if (slot === 1) {
        if (el.type === 'gGlobal' && el.kind === 'graphic') return [nm, 'value', part];
        if (el.type === 'soundPlayer' || el.type === VIDEO_TYPE) return part === 'file' ? [nm, 'path', 'file'] : null;      // its .path is its sound (or video) already
        if (el.type === 'alarm') return [nm, 'sound', part];
        if (part === 'file' && isLong(el)) return null;
      }
      const k = slotKey(slot);
      return k in r ? [nm, k, part] : null;
    }
    if (m[2]) return null;
    const n = cleanName(name), i = n.lastIndexOf('.');
    if (i < 1) return null;
    const base = n.slice(0, i); let attr = n.slice(i + 1).toLowerCase(); attr = PROP_ALIAS[attr] || attr;
    if (!this.has(base)) return null;
    const el = this.get(base), r = this.rt.get(this.now(base));
    if (el?.type === 'alarm') attr = ALARM_ALIAS[attr] ?? attr;      // alm_Hops.path.file is its sound's file name (Rule 7.21)
    return pathKind(el, attr) && r && attr in r ? [this.now(base), attr, part] : null;
  }
  // A Process Widget Group (Panel Update 9, item 12): name.phase = "delay", "running" or "" / "stopped" sets it on every Process Widget of
  // name's Group (just name when it has no Group). pressed: the one whose click started it (only when it is started by a click).
  groupOf(name) {
    const el = this.get(name), g = String(el?.group ?? '').trim().toLowerCase();
    return g ? this.config.elements.filter(e => e.type === PROCESS_WIDGET_TYPE && String(e.group ?? '').trim().toLowerCase() === g).map(e => e.name) : [name];
  }
  setGroupPhase(name, value, source, pressed = null) {
    const w = toStr(value).trim().toLowerCase(), v = ['', 'stopped', 'stop', 'free', 'off', 'false'].includes(w) ? '' : w === 'delay' ? 'delay' : ['running', 'run', 'on', 'true'].includes(w) ? 'running' : null;
    if (v === null) throw new Error(`"${name}".phase is delay, running or stopped`);
    for (const n of this.groupOf(name)) {
      const r = this.rt.get(n); if (!r) continue;
      const pr = v === '' ? false : pressed === null ? !!r.pressed : n === pressed;
      if (r.phase !== v || r.pressed !== pr) { r.phase = v; r.pressed = pr; this.emit('change', n, 'phase', v, source); this.emit('change', n, 'pressed', pr, source); }
    }
    return v;
  }
  // A click on a Process Widget of a Group: refused while its Group is busy; else the Group goes to delay with it as the pressed one
  pressGroup(name) {
    const el = this.get(name);
    if (el?.type !== PROCESS_WIDGET_TYPE || !String(el.group ?? '').trim()) return true;
    if (this.groupOf(name).some(n => this.rt.get(n)?.phase)) return false;
    this.setGroupPhase(name, 'delay', 'user', name);
    return true;
  }
  // A file name alone ("Bell.svg") -> its full path (Rule 7.23): first the User folder (and the folders in it), then the Skynet
  // folder (and its groups). Not found anywhere: the User folder and the name (the Process log then says it is missing).
  // sound: true looks in the User Audio and Skynet Audio folders.
  findByName(file, sound) {
    const d = mediaDefaults(this.config), name = String(file ?? '').trim();
    if (sound === 'video') return this._lookIn(USER_VIDEO, name) ?? null;      // a video: only the User Video folder (Skynet has none, Rule 7.28)
    const user = sound ? d.userAudio : d.userGraphic, sky = sound ? d.skynetAudio : d.skynetGraphic;
    return this._lookIn(user, name, sky) ?? (sound ? null : skynetPicByName(name)) ?? this._lookIn(sky, name) ?? null;
  }
  mediaFor(file, sound) { return this.findByName(file, sound) ?? joinPath(sound === 'video' ? USER_VIDEO : mediaDefaults(this.config)[sound ? 'userAudio' : 'userGraphic'], String(file).trim()); }
  _lookIn(folder, name, skip) {
    const root = this.resolveMedia(folder || '.'); if (!root) return null;
    const want = name.toLowerCase(), skipFull = skip ? this.resolveMedia(skip) : null;
    const norm = s => process.platform === 'win32' ? s.toLowerCase() : s;
    const walk = (dir, rel, depth) => {
      let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
      const f = ents.find(e => e.isFile() && e.name.toLowerCase() === want);
      if (f) return joinPath(rel, f.name);
      if (depth >= 4) return null;
      for (const e of ents.filter(e => e.isDirectory() && !e.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name))) {
        const full = path.join(dir, e.name);
        if (skipFull && norm(full) === norm(skipFull)) continue;      // the User pictures never include the Skynet ones
        const hit = walk(full, joinPath(rel, e.name), depth + 1); if (hit) return hit;
      }
      return null;
    };
    return walk(root, folder === '.' ? '' : folder, 0);
  }
  // A value for a picture or sound prop, made whole (Rule 7.22, 7.23): a file name alone gets its folder, a number is a Skynet
  // Picture ID (picture props only). Anything else (a full path, a web link, a word like none) is kept as it is.
  _mediaValue(name, el, prop, value) {
    const kind = pathKind(el, prop);
    if (!kind || value === null || value === undefined || typeof value === 'boolean') return value;
    const s = toStr(value).trim();
    if (kind === 'picture' && isPicNumber(s)) {
      const p = skynetPicPath(s);
      if (!p) throw new Error(`"${name}".${prop}: there is no Skynet Picture number ${s.replace(/^#/, '')} (Media > Skynet Picture numbers lists them)`);
      return p;
    }
    const snd = kind === 'video' ? 'video' : kind === 'sound';      // a video file name alone is looked for in the User Video folder (Rule 7.28)
    if (isBareFile(s, snd)) return this.mediaFor(s, snd);
    return value;
  }
  _getPart(base, attr, part) { const cur = toStr(this.getProp(base, attr) ?? ''); return part === 'path' ? cur : fileOf(cur); }
  _setPart(base, attr, part, value, source) {
    const el = this.get(base), k = pathKind(el, attr), sound = k === 'video' ? 'video' : k === 'sound', v = value === null || value === undefined ? '' : toStr(value).trim();
    if (part === 'path') return this.setProp(base, attr, v, source);        // a full path (a file name alone still finds its folder)
    if (/[\/]/.test(v) || isLink(v)) throw new Error(`"${base}".${attr}.file is only the file name, for example "Bell.svg": a full path goes in .path`);
    if (!v) return this.setProp(base, attr, '', source);
    // the same folder as now when the file is there, else the file is looked for in the User and Skynet folders
    const folder = folderOf(toStr(this.getProp(base, attr) ?? '')), here = folder && joinPath(folder, v), f = here && this.findMedia(here);
    return this.setProp(base, attr, f && fs.existsSync(f) ? here : this.mediaFor(v, sound), source);
  }
  getProp(name, prop) {
    { const ir = this.instanceRef(name, prop); if (ir) return this.getProp(...ir); }
    { const pr = this.pathRef(name, prop); if (pr) return this._getPart(...pr); }      // .path and .file (Rule 7.23)
    const alias = this._alias(name);
    if (alias) {            // "HLT_PID" (merged into hE_PID_1): ON only while hE_PID_1 is ON and controlled by PID
      const p = PROP_ALIAS[prop.toLowerCase()] || prop.toLowerCase();
      if (['state', 'enabled'].includes(p)) return !!this.getProp(alias.to, 'state') && heatMethodKey(this.getProp(alias.to, 'method')) === alias.method;
      return this.getProp(alias.to, prop);
    }
    name = this.now(name); prop = prop.toLowerCase(); prop = PROP_ALIAS[prop] || prop;
    { const fe = this.get(name); if (fe?.futureUse && FUTURE_INPUT_TYPES.includes(fe.type) && INPUT_PROPS[fe.type]?.includes(prop)) return undefined; }      // a marked input: no reading (Tick if not wired yet); undefined, so Number() of it is never 0
    const el = this.get(name);
    { const t = prop === 'setpoint' && el?.type === 'temperature' && this._probeHolder(name); if (t) return this.getProp(t.name, 'setpoint'); }      // one Setpoint (Panel Updates 41)
    if (prop === 'setpoint' && hasSetpoint(el)) prop = 'target';       // .setpoint = .target, one Setpoint (Rule 6.19)
    if (isMethodDevice(el) && prop === 'enabled') prop = 'state';      // a Heating Element: Enabled = ON (Rule 7.9)
    if (!el) throw new Error(`Element not found: "${name}"`);
    if (prop === 'movable' && el.type === 'digitalIn') return isMovableFloat(el);      // a Movable float (Rule 6.59), read only
    if (prop === 'restartdelay' && el.type === 'digitalIn') return floatRestartSec(el);      // the fly sparge pump restart delay, seconds (2026-12-29), read only
    const r = this.rt.get(name);
    // a PWM or Analog output's measured volts (Rule 6.24): read from its Measured volts table at its % now
    if (prop === 'volts' && VOLT_TYPES.includes(el.type)) return pwmVolts(el, r.value) ?? '';
    if (GEOM_KEY[prop] && r[prop] === '') {                                // Text_1.width: its size in its properties
      const k = GEOM_KEY[prop], c = this.texts.get(name)?.g ?? el;
      return Number(c[k] ?? GEOM_DFLT[k]);
    }
    if (isVar(el) && el.kind === 'time' && TIME_PARTS[prop]) return Math.trunc(r.value.s / TIME_PARTS[prop]);   // gT_X.minute (Rule 1.30)
    if (el.type === TEXT_TYPE && prop === 'value') prop = 'text';        // .value = .text (Fritz, 2026-10-29)
    if (el.type === TEXT_TYPE && !['visible', 'text', ...TB_ATTRS, ...Object.keys(TEXT_ATTRS)].includes(prop)) throw new Error(`"${name}" is a Text Widget: it has ${attrsOf(el).join(', ')}`);
    if (el.type === TEXT_TYPE && TEXT_ATTRS[prop] && r[prop] === '') {     // not set by a Process: what its Properties say
      const g = this.texts.get(name).g, [k, kind] = TEXT_ATTRS[prop], v = g[k];
      if (prop === 'label') return toStr(v || g.name);                      // an empty Label shows the Name (Rule 1.13)
      if (kind === 'bool') return v === true;
      if (kind === 'font') return fontName(v);
      if (kind === 'size') return Number(v) || (prop === 'size' ? 16 : 14);
      return v ?? '';
    }
    if (isManualValveWidget(el)) { if (!['state', 'value'].includes(prop)) throw new Error(`"${name}" is a Manual Valve: it has state (true = open)`); return r.state; }
    if (el.type === 'alarm') {      // Rule 7.21
      prop = ALARM_ALIAS[prop] ?? prop;
      if (prop === 'visible' && el.alarmClass) return r.active === true && r.visibility !== 'hidden' && r.hidden !== true;      // it shows while it is On
      if (prop === 'toggle') throw new Error(`"${name}".toggle ${ALARM_HIDDEN.toggle}`);
      if (LOOK_PROPS[prop] && r[prop] === undefined) return '';
    }
    if ((prop === 'state' || prop === 'value') && !(prop in r) && 'active' in r) prop = 'active';   // an alarm: alm_Hops == true
    if (prop === 'state' && isVar(el) && el.dataType === 'bool') prop = 'value';
    if (prop === 'value' && el.type === 'stepper') prop = 'position';      // a stepper's value is where it is
    if (prop === 'value' && el.type === 'flowMeter') prop = (r.display || el.display) === 'total' ? 'total' : 'rate';     // its Primary Value follows its Data Display (Rule 6.26)
    if (prop === 'display' && r?.display === '') return el.display || 'both';
    if (prop === 'format' && hasShowAs(el) && el.type !== 'codeValueWidget') prop = 'showas';      // a Timer's .format = .showas (Panel Update 8)
    if (prop === 'format' && el.type === 'valueWidget') prop = 'numformat';
    if (prop === 'path_audio' && el.type === 'soundPlayer') prop = 'path';      // the Audio Widget's sound (Panel Update 8)
    if (prop === 'play' && el.type === 'soundPlayer') prop = 'active';      // Audio_1.play = true plays it, false stops it (the Insert bar, 2026-11-21)
    if (el.type === VIDEO_TYPE) prop = VIDEO_ALIAS[prop] ?? prop;      // the Video Widget's .path_video and .play (Rule 7.28)
    if (prop === 'visible' && el.type === 'soundPlayer') return r.active === true;      // it shows while it plays (Panel Update 9)
    if (prop === 'numformat' && r?.numformat === '') return el.numFormat || '';
    if (prop === 'showas' && r?.showas === '') return el[showAsKey(el)] || '';
    if (prop === 'visible') return r.visibility !== 'hidden';             // name.visible: true / false
    if (prop === 'hidden') return r.hidden === true;                       // name.hidden = true wins over name.visible = true
    if (prop === 'countdown' && el.type === 'timer') return r.type === 'countdown';
    if (prop === 'value' && isLong(el) && Date.now() - (r._checked ?? 0) >= 1000) this._readLong(el, r);
    if (!(prop in r)) {
      if (prop === 'value' && 'state' in r) return r.state;
      throw new Error(`"${name}" has no property "${prop}"`);
    }
    return r[prop];
  }

  // a Hydrometer (Rule 6.25): its gravity in all three units whatever it shows (.sg, .plato, .brix), and its ABV from its Original
  // Gravity (.og, SG) and the gravity now
  // (the Brain sets .sg from the report itself after .value, so a rounded °Plato never changes its SG)
  _hydroDerived(el, r, prop) {
    const sg = prop === 'value' ? (r.value ? toSg(Number(r.value), el.gravityUnits) : 0) : Number(r.sg) || 0, p = sg ? sgToPlato(sg) : 0;
    const want = { sg: Math.round(sg * 10000) / 10000, plato: Math.round(p * 100) / 100, brix: Math.round(p * 100) / 100, abv: Math.round(abv(r.og, sg) * 100) / 100 };
    for (const [k, v] of Object.entries(want)) if (r[k] !== v) { r[k] = v; this.emit('change', el.name, k, v, 'hw'); }
  }
  // A Temperature Probe's .setpoint (Panel Updates 41, OakBarn Brewery, 2026-11-19: "we will also need a SetPoint Field associated with
  // the Temperture Probe visible to a users"). One Setpoint, never two: a probe held by a Fermentor Control, a Heating Element or an older
  // Hysteresis, PID or Deadband Device reads and sets that one's Setpoint (two or more: the one that is ON, else the first, the same as its
  // SV box on a Tab). A probe nothing holds keeps its own (its Properties' Setpoint to start) for Processes and Alarms.
  _probeHolder(name) {
    const els = [...this.els.values()], ferm = els.filter(e => e.type === FERM_TYPE && e.input === name);
    const hs = ferm.length ? ferm : els.filter(e => e.input === name && (isHeatElem(e) || ['hysteresis', 'pid', 'deadband'].includes(e.type)));
    const on = e => { const r = this.rt.get(e.name) || {}; return isHeatElem(e) || e.type === FERM_TYPE ? !!r.state : !!r.enabled; };
    return hs.find(on) || hs[0] || null;
  }
  setProp(name, prop, value, source = 'script') {
    { const ir = this.instanceRef(name, prop); if (ir) return this.setProp(ir[0], ir[1], value, source); }
    { const pr = this.pathRef(name, prop); if (pr) return this._setPart(...pr, value, source); }      // .path and .file (Rule 7.23)
    const alias = this._alias(name);
    if (alias) {            // HLT_PID = true (merged into hE_PID_1): hE_PID_1 is switched to PID, then turned ON
      const p = PROP_ALIAS[prop.toLowerCase()] || prop.toLowerCase();
      if (p === 'state' || p === 'enabled' || (p === 'value' && typeof value === 'boolean')) {
        if (yes(value)) { this.setProp(alias.to, 'method', alias.method, source); return this.setProp(alias.to, 'state', true, source); }
        if (heatMethodKey(this.getProp(alias.to, 'method')) === alias.method) this.setProp(alias.to, 'state', false, source);
        return false;
      }
      return this.setProp(alias.to, prop, value, source);
    }
    name = this.now(name); prop = prop.toLowerCase(); prop = PROP_ALIAS[prop] || prop;
    const el = this.get(name);
    if (!el) throw new Error(`Element not found: "${name}"`);
    // Future Use: No Hardware Yet (PR 965 test run, items 6 and 8): its Port is held, but nothing turns it on, not a click, a Process,
    // voice or MQTT. A Process that reaches it stops with this one message (engine: a refused line is an Error stop)
    // a marked input (2026-12-23): no reading is taken from it (an unwired probe or switch reads nonsense)
    if (el.futureUse && source !== 'script' && INPUT_PROPS[el.type]?.includes(prop) && FUTURE_INPUT_TYPES.includes(el.type)) return false;
    if (el.futureUse && turnsOn(el, prop, value)) {
      if (source === 'schema' || source === 'hw') value = false;
      else throw new Error(futureUseWords(name));
    }
    if (isHandLitBurner(el) && ['state', 'output', 'value'].includes(prop) && turnsOn(el, prop, value) && !yes(this.rt.get(name)?.state)) {
      const ok = this.lightOk?.get(name); this.lightOk?.delete(name);
      if (!(ok && Date.now() - ok <= LIGHT_OK_MS)) {
        if (source === 'script') throw new Error(handLitWords(name));
        if (HAND_LIT_ASK_SOURCES.includes(source)) this.emit('lightask', name, source);
        return false;
      }
    }
    if (CLEANER_ASK_SOURCES.includes(source) && this.config?.cleanerGuard && (isValve(el) || isManualValveWidget(el)) && ['state', 'value'].includes(prop) && yes(value)) {
      const ok = this.cleanerOk?.get(name); this.cleanerOk?.delete(name);
      if (!(ok && Date.now() - ok <= LIGHT_OK_MS) && !yes(this.getProp(name, 'state')) && this.cleanerHitFor(name)) { this.emit('cleanerask', name, source); return false; }
    }
    if (prop === 'path_audio' && el.type === 'soundPlayer') prop = 'path';      // the Audio Widget's sound (Panel Update 8)
    if (prop === 'play' && el.type === 'soundPlayer') prop = 'active';      // Audio_1.play = true plays it, false stops it (the Insert bar, 2026-11-21)
    if (el.type === VIDEO_TYPE) prop = VIDEO_ALIAS[prop] ?? prop;      // the Video Widget's .path_video and .play (Rule 7.28)
    if (el.type === PROCESS_WIDGET_TYPE && prop === 'phase') return this.setGroupPhase(name, value, source);      // Panel Update 9, item 12
    if (el.type === 'soundPlayer' && ['visible', 'visibility', 'hidden'].includes(prop) && source === 'script') throw new Error(`"${name}".visible ${AUDIO_HIDDEN.visible}`);
    { const t = prop === 'setpoint' && el.type === 'temperature' && this._probeHolder(name); if (t) return this.setProp(t.name, 'setpoint', value, source); }      // one Setpoint (Panel Updates 41)
    if (prop === 'setpoint' && hasSetpoint(el)) prop = 'target';       // .setpoint = .target, one Setpoint (Rule 6.19)
    const r = this.rt.get(name);
    value = this._mediaValue(name, el, prop === 'value' && el.type === 'gGlobal' ? 'value' : LOOK_ALIAS[prop] || prop, value);      // "Bell.svg" or 17 (Rule 7.22, 7.23)
    // a Time gGlobal's .minute / .seconds (Rule 1.30): a whole number, turned into a time that becomes the whole value
    if (isVar(el) && el.kind === 'time' && TIME_PARTS[prop]) {
      const bad = timePartError(name, prop, value);
      if (bad) throw new Error(bad);
      return this.setProp(name, 'value', new TimeVal(value * TIME_PARTS[prop]), source);
    }
    if (isGasBurner(el)) { const f = this._flameProp(name, el, r, prop, value, source); if (f) return f.v; }
    // PID Auto-tune (Rule 6.39): what it is doing and the numbers it found are set only by the Brain (lib/control.js)
    if (isHeatElem(el) && prop in TUNE_PROPS && source !== 'control') throw new Error(`"${name}".${prop} is read only: the Brain sets it while it auto-tunes`);
    if (isMethodDevice(el)) { const h = this._heatProp(name, el, r, prop, value, source); if (h) return h.v; if (prop === 'enabled') prop = 'state'; }
    // the Fermentor Control (Rule 6.30): its Mode is one of three words, what it is doing is read only, and ON / OFF is .state
    if (el.type === FERM_TYPE) {
      if (prop === 'enabled') prop = 'state';
      if (prop === 'doing' && source !== 'control') throw new Error(`"${name}".doing is read only: it says what the Fermentor is doing (${Object.values({ a: 'Heating', b: 'Cooling', c: 'Idle' }).join(', ')} ...)`);
      if (prop === 'mode') {
        const k = fermModeKey(value); if (!k) throw new Error(`"${name}".mode is one of ${fermModeWords()}`);
        value = fermModeWord(k);
      }
    }
    // My_DAC.volts = 7.5 sets the % its Measured volts table says gives 7.5 V (Rule 6.24)
    if (prop === 'volts' && VOLT_TYPES.includes(el.type)) {
      const pct = pwmForVolts(el, value);
      if (pct === null) throw new Error(`"${name}" has no Measured volts table yet: fill it in its Properties`);
      return this.setProp(name, 'value', Math.round(pct * 10) / 10, source);
    }
    if (el.type === TEXT_TYPE && !['visible', 'text', 'value', ...TB_ATTRS, ...Object.keys(TEXT_ATTRS)].includes(prop)) throw new Error(`"${name}" is a Text Widget: it has ${attrsOf(el).join(', ')}`);
    if (el.type === TEXT_TYPE && prop === 'value') prop = 'text';     // w_Text_1 = "Mashing" sets its text (.value = .text)
    if (el.type === TEXT_TYPE && prop === 'text') { const v = toStr(value), old = r.text; r.text = v; if (old !== v) this.emit('change', name, 'text', v, source); return v; }
    if (el.type === TEXT_TYPE && TEXT_ATTRS[prop]) {
      const v = this._textAttr(name, prop, value), old = r[prop];
      r[prop] = v;
      if (!sameValue(old, v)) this.emit('change', name, prop, v, source);
      return v;
    }
    if (isManualValveWidget(el)) return this._setManualValve(name, el, prop, value, source);
    if (el.type === 'alarm') {      // Rule 7.21: an Alarm's own words, and what only the panel sets
      prop = ALARM_ALIAS[prop] ?? prop;
      if (el.alarmClass && ALARM_HIDDEN[prop]) throw new Error(`"${name}".${prop} ${ALARM_HIDDEN[prop]}`);
      // a Pre-Hop Alarm's watermarks are Skynet pictures: only .background (1, 2 or 3) changes which one shows
      if (el.alarmClass === 'prehop' && (BACKPATH.test(prop) || prop === 'image') && !['schema', 'control'].includes(source)) throw new Error(`"${name}" is a Pre-Hop Alarm: its three watermarks are Skynet pictures; pick one with ${name}.background = 1, 2 or 3`);
      if (prop === 'playtime') { const n = Number(toStr(value).trim() || 0); if (!Number.isFinite(n) || n < 0) throw new Error(`"${name}".playtime is a number of seconds, 0 or more (0 = it stays On until it is tapped)`); value = n; }
    }
    if (el.type === 'alarm' && prop === 'step') return this._alarmStep(name, el, r, value, source);
    if ((prop === 'state' || prop === 'value') && !(prop in r) && 'active' in r) prop = 'active';   // alm_Hops = true
    if (prop === 'value' && !('value' in r) && 'state' in r) prop = 'state';
    prop = LOOK_ALIAS[prop] || prop;
    if (prop === 'format' && hasShowAs(el) && el.type !== 'codeValueWidget') prop = 'showas';      // a Timer's .format = .showas (Panel Update 8)
    if (prop === 'format' && el.type === 'valueWidget') prop = 'numformat';
    if (Object.hasOwn(LOOK_PROPS, prop)) {      // only its own look settings, never a built-in name such as toString (Code scanning)
      const v = LOOK_PROPS[prop](value, el), old = r[prop];
      r[prop] = v;
      if (!sameValue(old, v)) this.emit('change', name, prop, v, source);
      return;
    }
    if (prop === 'visible') { prop = 'visibility'; value = yes(value) ? 'visible' : 'hidden'; }        // name.visible = true (visible / hidden work too)
    // name.hidden = true keeps it hidden whatever .visible says (Fritz, 2026-10-23). Only true / false here: visible / hidden are .visible's words
    if (prop === 'hidden') {
      const w = toStr(value).trim().toLowerCase();
      if (!(typeof value === 'boolean' || ['true', 'false', 'on', 'off', '1', '0'].includes(w))) throw new Error(`"${name}".hidden is true or false (visible / hidden are only for .visible)`);
      const v = (value === true || ['true', 'on', '1'].includes(w)) && !el.integratedIn, old = r.hidden;      // an Integrated Item has no Hidden Lock (Rule 2.47)
      r.hidden = v;
      if (old !== v) this.emit('change', name, 'hidden', v, source);
      return v;
    }
    // the old BruControl word: "name" visibility = hiddenlocked is .visible = false and .hidden = true
    if (prop === 'visibility' && toStr(value).trim().toLowerCase() === 'hiddenlocked') this.setProp(name, 'hidden', true, source);
    if (prop === 'countdown' && el.type === 'timer') { prop = 'type'; value = yes(value) ? 'countdown' : 'countup'; }
    if (prop === 'device_controlled') throw new Error(`"${name}".device_controlled is read only: pick the Device controlled in its Properties`);
    if (prop === 'movable' && el.type === 'digitalIn') throw new Error(`"${name}".movable is read only: Fixed or Movable is picked in its Properties`);
    if (prop === 'restartdelay' && el.type === 'digitalIn') throw new Error(`"${name}".restartDelay is read only: set the Pump restart delay in its Properties`);
    if (prop === 'tapwater' && !isValve(el)) throw new Error(`"${name}" has no property "tapwater" (only valves have it)`);
    if ((prop === 'cover' || prop === 'covercolor') && !isPump(el)) throw new Error(`"${name}" has no property "${prop}" (only pumps have it)`);
    if (prop === 'cover') {
      const c = PUMP_COVER_CHOICES.find(x => x.toLowerCase() === toStr(value).trim().toLowerCase());
      if (!c) throw new Error(`"${name}".cover is one of ${PUMP_COVER_CHOICES.join(', ')}`);
      value = c;
    }
    if (prop === 'state' && isVar(el) && el.dataType === 'bool') prop = 'value';
    if (prop === 'value' && el.type === 'stepper') prop = source === 'hw' ? 'position' : 'target';   // setting a stepper's value moves it there
    // Pictures: name.image = "path" is the Skynet way: it becomes .backpath and shows it (background = 1)
    if (BACKPATH.test(prop)) { prop = slotKey(slotOf(prop)); if (!(prop in r)) throw new Error(`"${name}" has no ${prop}`); }
    if (prop === 'image' || prop === 'backpath') {
      const p = toStr(value).trim();
      for (const [k, x] of [['backpath', p], ['image', p], ...(prop === 'image' ? [['background', '1']] : [])]) {
        const was = r[k]; r[k] = x;
        if (!sameValue(was, x)) this.emit('change', name, k, x, source);
      }
      if (p && !this.resolveMedia(p)) this.emit('warn', `"${name}": ${p} is not inside a media folder, so it cannot be shown`);
      return;
    }
    if (prop === 'background') value = bgValue(toStr(value));     // blank is 0: no background picture (Fritz, 2026-11-02)
    if (prop === 'file' && !isLong(el)) throw new Error(`"${name}" has no property "file" (only Long String gGlobals have one)`);
    if (prop === 'setpoint' && el.type === 'valueWidget' && !isTempDelta(el)) throw new Error(`"${name}" has no property "setpoint": only a Value Widget with Temperature Delta On has one`);
    const t = this.propType(el, prop);
    let v;
    if (value === null && t && source !== 'hw') {          // NULL (Rule 1.32): only a gGlobal's or a Value Widget's value can be empty
      if (!(prop === 'value' && (isVar(el) || isDataWidget(el))) && !(prop === 'setpoint' && isTempDelta(el))) throw new Error(`"${name}".${prop} can't be NULL: only a Process variable, a gGlobal or a Value Widget can be empty`);
      v = null;
    } else if (t) v = coerce(t, value, prop === 'value' ? r.precision : undefined);
    else {
      v = value;
      const key = el.type + '.' + prop;
      if (!this.warned.has(key)) { this.warned.add(key); this.emit('warn', `"${name}": property "${prop}" is not used by ${el.type} elements (stored but ignored)`); }
    }
    if (prop === 'visibility') v = /^hidden(locked)?$/i.test(toStr(v).trim()) ? 'hidden' : 'visible';
    // name.label = "Transferring 1st Run" shows new words on the screens while the panel runs (the Schema keeps its Label); "" puts
    // back its Properties' Label (Brew Day Step timer, 2026-11-25)
    if (prop === 'label' && el.type !== TEXT_TYPE) v = toStr(v ?? '').trim() || el.label || el.name;
    // Alarm Priority (Rule 7.18): up to two decimal places, 0 to 99; "" puts back its Properties' (or its Kind's) number
    if (el.type === 'alarm' && prop === 'priority') {
      const p = alarmPriority(value, alarmPriority(el.priority, soundPriority(el)) ?? soundPriority(el));
      if (p === null) throw new Error(`"${name}".priority is a number from 0 to 99 with up to two decimal places, such as 1, 1.1 or 1.15`);
      v = p;
    }
    if (prop === 'waiting') throw new Error(`"${name}".waiting is read only: how many Alarm Chain steps wait their turn`);
    // a sound that does not repeat has played to its end (the screens say so): the next Alarm in line may play
    if (prop === 'finished' && !['sound', 'ui'].includes(source)) throw new Error(`"${name}".finished is set by the panel when its sound has played to the end`);
    if (prop === 'playing' && source !== 'sound') throw new Error(`"${name}" playing is set by the panel (only one sound plays at a time); set "${name}" to true or false instead`);
    if (prop === 'path' && (el.type === 'soundPlayer' || el.type === VIDEO_TYPE) && v && !/^https?:\/\//i.test(String(v).trim()) && !this.resolveMedia(v)) this.emit('warn', `"${name}": ${v} is not inside a media folder, so it cannot be played`);
    if (INPUT_PROPS[el.type]?.includes(prop) && source === 'script' && el.device) {
      throw new Error(`"${name}" is an input from ${el.device} and cannot be set by a process`);
    }
    if (prop === 'value' && isLong(el) && v !== r.value) this._writeLong(el, r, v);
    if (prop === 'value' && el.type === 'gGlobal' && el.kind === 'graphic' && v && !this.resolveMedia(v)) this.emit('warn', `"${name}": ${v} is not inside a media folder, so it cannot be shown`);
    const old = r[prop];
    r[prop] = v;
    if (el.type === 'hydrometer' && ['og', 'value', 'sg'].includes(prop)) this._hydroDerived(el, r, prop);      // Rule 6.25: SG, °Plato, °Brix and the ABV
    // a stepper command counts every time it is given ("go to 30" again after it was turned by hand or homed)
    if (!sameValue(old, v) || (el.type === 'stepper' && source !== 'hw' && STEPPER_COMMANDS.includes(prop))) {
      this.emit('change', name, prop, v, source);
      if ((isVar(el) || isDataWidget(el)) && prop === 'value' && !isButton(el)) this._schedulePersist();
    }
    if (prop === 'file' && !sameValue(old, v)) { r._mtime = undefined; this._readLong(el, r); }
    if (!sameValue(old, v) && source !== 'port') this._takePort(el, prop, v);
    // an Integrated Instance family (Rule 6.1 exception): an Off asked for by a person or a Process turns the Port Off even when this one
    // was already Off ("last one on or off Rules")
    else if (sameValue(old, v) && prop === 'state' && v === false && !['port', 'schema', 'control', 'hw'].includes(source)) this._takePort(el, prop, v);
    if (SOUND_TYPES.includes(el.type) && !sameValue(old, v)) {
      if (prop === 'active') { r._since = ++this._soundSeq; r._on = Date.now(); if ('finished' in r) r.finished = false; }
      // .playtime (Rule 7.21): an Alarm with a Play time turns itself Off that many seconds after it went On (a tap turns it Off sooner)
      if (prop === 'active' && el.type === 'alarm') {
        const k = name + '\u0000playtime'; clearTimeout(this._pulses.get(k)); this._pulses.delete(k);
        if (v === true && r.playtime > 0) this._pulses.set(k, setTimeout(() => { this._pulses.delete(k); if (this.rt.get(name) === r && r.active) this.setProp(name, 'active', false, 'timer'); }, r.playtime * 1000));
      }
      // an Alarm tapped off with Alarm Chain steps waiting goes straight on to the next one (Rule 7.18)
      if (prop === 'active' && v === false && r._queue?.length) { const i = r._queue.shift(); r.waiting = r._queue.length; this.emit('change', name, 'waiting', r.waiting, source); this.setProp(name, 'step', i, 'timer'); this.setProp(name, 'active', true, 'timer'); return v; }
      if (['active', 'sound', 'path', 'fileindex', 'priority', 'finished', 'loop'].includes(prop)) this.arbitrateSound();
      if (prop === 'at' || prop === 'before') r._left = undefined;
    }
    // a boil video stopped (its end, a click): the Alarm sounds that waited for it play now (Rule 7.28)
    if (el.type === VIDEO_TYPE && prop === 'active' && v === false && this._soundHold?.has(name)) { this._soundHold.delete(name); this.arbitrateSound(); }
    // Momentary button: true for a moment (100 ms unless set), then off again
    if (prop === 'value' && v === true && el.type === 'gGlobal' && el.kind === 'momentary') {
      clearTimeout(this._pulses.get(name));
      this._pulses.set(name, setTimeout(() => { this._pulses.delete(name); if (this.rt.get(name) === r) this.setProp(name, 'value', false, 'pulse'); }, timerMs(Math.max(10, Number(el.pulseMs) || 100))));
    }
    // A Pulse Button (Semi_Widgets_Devices): a tap or a Process gives one 100 ms ON (its Device controlled gets the same pulse).
    // When it only follows its Device (source 'follow'), it shows ON as long as the Device is ON, and never turns it off itself.
    if (prop === 'state' && v === true && el.type === 'pulseButton' && source !== 'follow') {
      clearTimeout(this._pulses.get(name));
      this._pulses.set(name, setTimeout(() => { this._pulses.delete(name); if (this.rt.get(name) === r) this.setProp(name, 'state', false, 'pulse'); }, timerMs(Math.max(10, Number(el.pulseMs) || PULSE_MS))));
    }
    if (!sameValue(old, v)) this._followControlled(el, prop, v);
    return v;
  }

  // The Alarm Chain (Rule 7.16, OakBarn Brewery 2026-11-09): alm_Brew.step = 3 (or the step's name, alm_Brew.step = "Strike") gives the
  // Alarm the look and sound of that step. Each choice a step leaves on No Change is skipped, so the Alarm keeps what it has.
  // alm_Brew.step = 0 puts back what its Properties say.
  _alarmStep(name, el, r, value, source) {
    const steps = alarmChain(el), t = toStr(value).trim();
    let i = t === '' ? 0 : /^\d+$/.test(t) ? +t : steps.findIndex(s => s.label.toLowerCase() === t.toLowerCase()) + 1;
    if (!/^\d+$/.test(t) && t !== '' && i === 0) throw new Error(`"${name}" has no Alarm Chain step named "${t}"${steps.length ? ` (its steps: ${steps.map(s => s.label).join(', ')})` : ''}`);
    if (i > steps.length) throw new Error(`"${name}".step is 0 to ${steps.length}: its Alarm Chain has ${steps.length} step${steps.length === 1 ? '' : 's'}`);
    const set = (k, v) => this.setProp(name, k, v, source);
    if (i === 0) {
      for (const k of ['forecolor', 'backcolor', 'setgraphic', 'imageoverlay']) set(k, '');
      set('sound', el.sound ?? ''); set('backpath', el.backpath ?? '');
    } else {
      const s = steps[i - 1];
      for (const [key, prop] of CHAIN_PROPS) if (key in s) set(prop, ['setGraphic', 'imageOverlay'].includes(key) && !s[key] ? 'none' : s[key]);
    }
    const old = r.step; r.step = i;
    if (old !== i) this.emit('change', name, 'step', i, source);
    return i;
  }

  // A Heating Element's own props (Rule 6.19). Returns { v } when it was handled here, or nothing to go on as usual.
  // A gas burner's Flame Out safety (OakBarn Brewery, 2026-11-14, Rule 6.33). name.flameout = On / Off, or = pause 10 (minutes; the
  // Brain watches again by itself after them). .flameout_tripped is set only by the Brain, and turning the burner back On clears it.
  _flameProp(name, el, r, prop, value, source) {
    const emit = (k, v) => { const old = r[k]; r[k] = v; if (!sameValue(old, v)) this.emit('change', name, k, v, source); };
    if (prop === 'flameout') {
      const w = flameWord(value, flameSettings(el).flamePause);
      if (!w) throw new Error(`"${name}".flameout is On, Off or pause 10 (minutes)`);
      if (w.pause !== undefined) { emit('flameout_paused', Math.max(0, w.pause)); return { v: r.flameout }; }
      emit('flameout', w.on ? 'On' : 'Off'); if (!w.on) emit('flameout_paused', 0);
      return { v: r.flameout };
    }
    if (prop === 'flameout_paused') { const n = Number(value); if (!Number.isFinite(n) || n < 0) throw new Error(`"${name}".flameout_paused is the minutes left (0 = watching)`); emit(prop, Math.round(n * 10) / 10); return { v: r[prop] }; }
    if (prop === 'flameout_tripped') {
      if (source !== 'control') throw new Error(`"${name}".flameout_tripped is read only: the Brain sets it when the Flame Out safety shuts the gas; turning "${name}" back On clears it`);
      emit(prop, !!value); return { v: r[prop] };
    }
    if ((prop === 'state' || prop === 'enabled') && source !== 'control' && yes(value) && r.flameout_tripped) emit('flameout_tripped', false);
    return null;
  }

  _heatProp(name, el, r, prop, value, source) {
    const emit = (k, v) => { const old = r[k]; r[k] = v; if (!sameValue(old, v)) this.emit('change', name, k, v, source); };
    // In Duty Cycle the % is its On / Off too (Fritz, 2026-11-08: "Duty Cycle % is good. 0 turns it off. Above zero turns it on if it
    // was off", Rule 6.19): set by a person, a Process or the .API, 0 turns the Element OFF and above 0 turns it ON. Loading a Schema
    // or the control itself never does.
    if (prop === 'dutycycle' && heatMethodKey(r.method) === 'dutyCycle' && !['schema', 'control', 'port', 'hw'].includes(source) && !this._dcSet) {
      this._dcSet = true;
      try {
        const v = this.setProp(name, 'dutycycle', value, source), n = Number(r.dutycycle) || 0;
        if (n <= 0 && r.state) this.setProp(name, 'state', false, source);
        else if (n > 0 && !r.state) this.setProp(name, 'state', true, source);
        return { v };
      } finally { this._dcSet = false; }
    }
    // The Offset's sign (Rule 6.19): a Process or the .API may not give a heater a plus Offset, or a Fermentor's Cooling a minus one
    if (['onoffset', 'heatoffset', 'cooloffset'].includes(prop) && !['schema', 'control', 'port', 'hw'].includes(source)) {
      const bad = offsetSignProblem({ ...el, name }, prop, value);
      if (bad) throw new Error(bad);
    }
    // Heat Hysteresis by what switches it (Rule 6.29): a Process or the .API may not set an Offset or On delay outside its range
    if ((prop === 'onoffset' || prop === 'ondelay') && !['schema', 'control', 'port', 'hw'].includes(source)) {
      const bad = heatHysProblem({ ...el, name }, this.els.get(el.input), prop === 'onoffset' ? value : r.onoffset, prop === 'ondelay' ? value : r.ondelay);
      if (bad) throw new Error(bad);
    }
    if (prop === 'method') {
      const k = heatMethodKey(value);
      if (!k) throw new Error(`"${name}".method is one of ${methodWords()}`);
      // only the methods its Build allows (Rule 6.19): its starting method and the ones ticked
      if (!allowedMethods(el).includes(k)) throw new Error(`"${name}" may only use ${allowedWords(el)} (switch its Use Method On to allow it: Properties, Method Settings, ⬢ ${heatMethodWord(k)})`);
      const was = heatMethodKey(r.method), word = heatMethodWord(k);
      if (was === k) return { v: word };
      // to On/Off from a control method: it is turned OFF first, so an Element never goes from 40 % to full on by itself
      if (k === 'onoff' && r.state) { emit('state', false); r.enabled = false; }
      if (k === 'onoff') { emit('output', false); emit('value', 0); }
      if (was === 'onoff' && r.state) emit('output', false);       // the control method switches the pin from here on
      emit('method', word);
      if (k === 'deadband' || k === 'pid' || k === 'precise') for (const p of ['calctime', 'outtime']) if (el[p === 'calctime' ? 'calcTime' : 'outTime'] === undefined) emit(p, heatDefault(k, p));
      if (r.state) this._takePort(el, 'state', true);
      return { v: word };
    }
    if (prop === 'output' && !['control', 'port', 'hw', 'schema'].includes(source)) throw new Error(`"${name}".output is its pin right now: the ${r.method} control switches it. Turn it on or off with "${name}" = true / false`);
    if (prop === 'enabled' || prop === 'state') {
      const on = typeof value === 'boolean' ? value : yes(value);
      r.enabled = on;
      if (!on && heatMethodKey(r.method) !== 'onoff') { emit('output', false); if (r.value) emit('value', 0); }
    }
    return null;
  }

  // device_controlled (Fritz, 2026-11-02): a Switch, Push Button, Pulse Button or LED and the Device it names follow each other,
  // like a Clone. Each one only changes what is different, so the two (and any other Semi_Widgets_Device on the same Device)
  // settle at once. Source 'follow', so the hardware still switches the pin (only 'hw' is skipped there).
  // An LED linked to a Boolean Widget (not an LED) only follows it, one way (OakBarn Brewery, 2026-12-20): the LED set by a Process
  // changes only the LED, and the Widget changed (by a tap, a Process or its own Linked Device) turns the LED ON or OFF.
  _followControlled(el, prop, v) {
    if (hasDeviceControlled(el) && prop === 'state') {
      const d = this.els.get(controlledName(el)), dp = !isWidgetLink(el, d) && onOffProp(d);
      if (dp && !sameValue(this.rt.get(d.name)?.[dp], v)) this.setProp(d.name, dp, v, 'follow');
      if (el.type !== 'led') for (const s of this.els.values()) {
        if (s.type !== 'led' || controlledName(s) !== el.name || !isWidgetLink(s, el)) continue;
        if (!sameValue(this.rt.get(s.name)?.state, !!v)) this.setProp(s.name, 'state', !!v, 'follow');
      }
      return;
    }
    if (onOffProp(el) !== prop) return;
    for (const s of this.els.values()) {
      if (!hasDeviceControlled(s) || controlledName(s) !== el.name) continue;
      if (!sameValue(this.rt.get(s.name)?.state, !!v)) this.setProp(s.name, 'state', !!v, 'follow');
    }
  }

  // At start and after a layout save: each Semi_Widgets_Device with a Device controlled shows what its Device is now
  _syncControlled() {
    for (const s of this.els.values()) {
      const d = hasDeviceControlled(s) && this.els.get(controlledName(s)), dp = !isWidgetLink(s, d) && onOffProp(d);
      if (dp) { const on = !!this.rt.get(d.name)?.[dp]; if (this.rt.get(s.name).state !== on) this.setProp(s.name, 'state', on, 'follow'); }
    }
    // then each LED linked to a Boolean Widget shows that Widget (now in step with its own Device)
    for (const s of this.els.values()) {
      const w = s.type === 'led' && this.els.get(controlledName(s));
      if (w && isWidgetLink(s, w) && !isProcessWidget(w)) { const on = !!this.rt.get(w.name)?.state; if (this.rt.get(s.name).state !== on) this.setProp(s.name, 'state', on, 'follow'); }
    }
    if (this._procList) this.followProcesses(this._procList);
  }

  // An LED linked to a Process Widget or to a Process is ON while that Process runs (OakBarn Brewery, 2026-12-20: "Can it tell if a
  // Process is running?" "Yes"). server.js calls this with lib/engine.js list() at start and each time a Process starts or stops.
  followProcesses(list) {
    this._procList = list;
    for (const [n, on] of ledProcessStates([...this.els.values()], list)) if (this.rt.get(n) && this.rt.get(n).state !== on) this.setProp(n, 'state', on, 'follow');
  }

  // A Text Widget attribute from a Process, checked ('' puts back what its Properties say)
  _textAttr(name, prop, value) {
    const kind = TEXT_ATTRS[prop][1], t = toStr(value).trim(), bad = what => new Error(`"${name}".${prop} must be ${what}`);
    if (prop === 'lock') throw new Error(`"${name}".lock is read only: it is locked or unlocked in Edit layout`);
    if (t === '' && kind !== 'string') return '';
    switch (kind) {
      case 'bool': if (typeof value === 'boolean') return value; if (!/^(true|false|on|off|1|0)$/i.test(t)) throw bad('true or false'); return /^(true|on|1)$/i.test(t);
      case 'size': { const n = Number(t); if (!(n > 0 && n <= 400)) throw bad('a font size in pixels (1 to 400)'); return Math.round(n); }
      case 'font': { const f = tbFont(t); if (f === null) throw bad(`one of the fonts: ${FONTS.filter(([c]) => c).map(([, n]) => n.replace(/\s*\(.*\)$/, '')).join(', ')}`); return f; }
      case 'color': return t.slice(0, 40);
      case 'align': { const a = tbAlign(t); if (a === null) throw bad('Left, Center or Right'); return a; }
      case 'tab': { const w = (this.config.workspaces ?? []).find(x => String(x.name).toLowerCase() === t.toLowerCase()); if (!w) throw bad('the name of a Tab'); return w.name; }
      default: return toStr(value).slice(0, 500);
    }
  }

  // Fritz, 2026-10-23: outputs sharing a port (a Hysteresis and a PID on one heater): the one turned on or enabled last wins,
  // so the others on that port are turned off
  _takePort(el, prop, v) {
    if (!SHARED_PORT_TYPES.includes(el.type)) return;
    const control = ['dutyCycle', 'hysteresis', 'pid', 'deadband'].includes(el.type);
    if (isMethodDevice(el) && prop === 'output') return;      // its control switching the pin is not "turned on"
    const on = control ? prop === 'enabled' && v === true : el.type === 'digitalOut' ? prop === 'state' && v === true : prop === 'value' && Number(v) > 0;
    // Integrated Instances on one Port (Rule 6.1 exception, OakBarn Brewery, 2026-11-09: "last one on or off Rules"): the last one turned
    // On takes the Port and the others go Off; the last one turned Off turns the Port Off, so the others go Off too.
    if (!on && el.type === 'digitalOut' && prop === 'state' && v === false) {
      for (const o of portSharers(el, [...this.els.values()])) if (instanceFamily(el, o) && this.getProp(o.name, 'state')) this.setProp(o.name, 'state', false, 'port');
      return;
    }
    if (!on) return;
    for (const o of portSharers(el, [...this.els.values()])) {
      if (!SHARED_PORT_TYPES.includes(o.type)) continue;
      if (['dutyCycle', 'hysteresis', 'pid', 'deadband'].includes(o.type)) { if (this.getProp(o.name, 'enabled')) this.setProp(o.name, 'enabled', false, 'port'); }
      else if (o.type === 'digitalOut') { if (this.getProp(o.name, 'state')) this.setProp(o.name, 'state', false, 'port'); }
      else if (Number(this.getProp(o.name, 'value')) > 0) this.setProp(o.name, 'value', 0, 'port');
    }
  }

  snapshotOne(name) {
    const r = this.rt.get(name); const o = {};
    for (const [k, v] of Object.entries(r)) if (k[0] !== '_') o[k] = plain(v);
    { const fe = this.get(name); if (fe?.futureUse && FUTURE_INPUT_TYPES.includes(fe.type)) for (const k of INPUT_PROPS[fe.type] ?? []) if (k in o) o[k] = null; }      // a marked input shows no reading
    if ('target' in o && hasSetpoint(this.get(name))) o.setpoint = o.target;   // .setpoint and .target: the one Setpoint (Rule 6.19)
    return o;
  }
  snapshot() { const o = {}; for (const n of [...this.els.keys(), ...this.texts.keys()]) o[n] = this.snapshotOne(n); return o; }

  // ---- timers ----
  tickTimers(dtSec) {
    for (const el of this.els.values()) {
      if (el.type !== 'timer') continue;
      const r = this.rt.get(el.name);
      if (!r.running) continue;
      if (r.type === 'countdown') {
        let s = r.value.s - dtSec;
        if (s <= 0) { s = 0; this.setProp(el.name, 'running', false, 'timer'); }
        this.setProp(el.name, 'value', new TimeVal(s), 'timer');
      } else this.setProp(el.name, 'value', new TimeVal(r.value.s + dtSec), 'timer');
    }
    this.tickHopAlarms();
  }

  // ---- alarms and sounds ----
  // A sound element makes a sound when it is on. An Alarm is never silent (Rule 7.20): with no sound file, or one that can't play,
  // it plays the Missing Alarm Sound. A Sound Player needs its sound file.
  hasSound(el) {
    const r = this.rt.get(el.name);
    if (el.type === 'soundPlayer') return !!r.path;
    return true;
  }
  // Only one sound at a time: the lowest priority number plays, the newest one wins a tie; the rest wait.
  // Which sound plays (Rule 7.18): the lowest Priority. Between two of the same Priority the one that went On first (so the one
  // playing goes on); two that went On within a second of each other are picked at random (fixed when they went On), and the
  // other follows. An Alarm whose sound does not repeat and has played to its end lets the next one play.
  arbitrateSound() {
    const cands = [];
    for (const el of this.els.values()) {
      if (!SOUND_TYPES.includes(el.type)) continue;
      const r = this.rt.get(el.name);
      if (!r.active || !this.hasSound(el) || (r.finished && !r.loop)) continue;
      cands.push({ el, r, p: el.type === 'alarm' ? r.priority ?? soundPriority(el) : soundPriority(el) });
    }
    const before = (a, b) => {
      if (a.p !== b.p) return a.p < b.p;
      // the same Priority: the first one On plays first, then the next (1a, 1b ...), even within the same second
      // (OakBarn Brewery, 2026-11-13: "First one on is priority"; replaced: a random pick for two within a second)
      return (a.r._since ?? 0) < (b.r._since ?? 0);
    };
    let best = null;
    for (const c of cands) if (!best || before(c, best)) best = c;
    if (this.soundHeld()) best = null;      // a boil video's song plays first; the Alarm sounds wait (Rule 7.28)
    for (const el of this.els.values()) {
      if (!SOUND_TYPES.includes(el.type)) continue;
      const play = best?.el === el;
      if (this.rt.get(el.name).playing !== play) this.setProp(el.name, 'playing', play, 'sound');
    }
    return best?.el.name ?? null;
  }
  // The boil video's song plays first (OakBarn Brewery, 2026-12-18, Rule 7.28: picked "Song first, hop sound waits"): while a Video
  // Widget the Brain played at the start or end of the boil plays, no Alarm or Audio Widget sounds. Its Alarms still turn On (a hop
  // drop still holds its Process); their sounds start when the video ends or is clicked away, and after 60 seconds at the most, so a
  // Brain with no screen open never keeps an Alarm silent.
  holdSounds(names, seconds = 60) {
    const list = names.filter(n => this.get(n)?.type === VIDEO_TYPE && this.rt.get(n)?.active);
    if (!list.length) return;
    this._soundHold ??= new Map();
    const until = Date.now() + seconds * 1000;
    for (const n of list) this._soundHold.set(n, until);
    clearTimeout(this._soundHoldT); this._soundHoldT = setTimeout(() => this.arbitrateSound(), seconds * 1000 + 50); this._soundHoldT.unref?.();
    this.arbitrateSound();
  }
  soundHeld() {
    if (!this._soundHold?.size) return false;
    const now = Date.now();
    for (const [n, until] of this._soundHold) if (until <= now || !this.rt.get(n)?.active) this._soundHold.delete(n);
    return this._soundHold.size > 0;
  }
  // Alarm Off (voice or MQTT, Rule 6.14): the Alarm that went On first is turned Off. Sound only Alarms (music) are left alone.
  // Returns its name, or '' when no Alarm is On.
  alarmOff() {
    let first = null;
    for (const el of this.els.values()) {
      if (el.type !== 'alarm' || el.kind === 'sound') continue;
      const r = this.rt.get(el.name);
      if (r?.active && (!first || (r._since ?? 0) < (first.r._since ?? 0))) first = { el, r };
    }
    if (!first) return '';
    this.setProp(first.el.name, 'active', false, 'mqtt');
    return first.el.name;
  }
  // Time left until a Hop Alarm's timer reaches its "at" time (null when it has no timer)
  hopLeft(el) {
    const t = el.timer && this.els.get(cleanName(el.timer));
    if (!t || t.type !== 'timer') return null;
    const tr = this.rt.get(t.name), at = this.rt.get(el.name).at?.s ?? 0;
    return { left: tr.type === 'countdown' ? tr.value.s - at : at - tr.value.s, running: tr.running };
  }
  // Hop Alarms with a timer sound when it reaches their time; a Pre-Hop Alarm sounds "before" earlier (10 minutes unless set)
  tickHopAlarms() {
    for (const el of this.els.values()) {
      if (el.type !== 'alarm' || !['hop', 'prehop'].includes(el.kind)) continue;
      const r = this.rt.get(el.name);
      const hop = el.kind === 'hop' ? el : this.els.get(cleanName(el.hopAlarm ?? ''));
      const h = hop?.type === 'alarm' ? this.hopLeft(hop) : null;
      if (!h) { r._left = undefined; continue; }
      const left = h.left - (el.kind === 'prehop' ? (r.before?.s ?? 600) : 0);
      // fire once, when the time left goes from above zero to zero or less while the timer runs
      if (h.running && r._left !== undefined && r._left > 0 && left <= 0) this.setProp(el.name, 'active', true, 'timer');
      r._left = left;
      if (el.kind === 'hop') this._tickChain(el, r);
    }
  }
  // A Hop Alarm's Alarm Chain on its timer (Rule 7.16): a step with a time goes to that step and sounds the Alarm when the timer
  // reaches it, once, like the Alarm's own time
  _tickChain(el, r) {
    const steps = alarmChain(el), t = el.timer && this.els.get(cleanName(el.timer));
    if (!steps.some(s => s.at) || t?.type !== 'timer') { r._chainLeft = undefined; return; }
    const tr = this.rt.get(t.name), was = r._chainLeft ?? [];
    r._chainLeft = steps.map((s, i) => {
      if (!s.at) return undefined;
      const at = chainAt(s), left = tr.type === 'countdown' ? tr.value.s - at : at - tr.value.s;
      if (tr.running && was[i] !== undefined && was[i] > 0 && left <= 0) {
        // a step comes due while the Alarm still sounds the last one: it waits its turn (Rule 7.18) and follows when that one is tapped off
        if (r.active) { r._queue.push(i + 1); r.waiting = r._queue.length; this.emit('change', el.name, 'waiting', r.waiting, 'timer'); }
        else { this.setProp(el.name, 'step', i + 1, 'timer'); this.setProp(el.name, 'active', true, 'timer'); }
      }
      return left;
    });
  }

  // ---- persistence of variable values ----
  // gGlobals are non-volatile (Rule 1.22): a change is on the Brain's disk within PERSIST_MS (several changes close together
  // are written once, but never later than PERSIST_MAX_MS after the first), and again when the panel is stopped.
  _schedulePersist() {
    const now = Date.now();
    this._persistFirst ??= now;
    clearTimeout(this._persistTimer);
    const wait = Math.max(0, Math.min(PERSIST_MS, this._persistFirst + PERSIST_MAX_MS - now));
    this._persistTimer = setTimeout(() => this.persistNow(), wait);
  }
  persistNow() {
    clearTimeout(this._persistTimer); this._persistTimer = null; this._persistFirst = undefined;
    const o = {};
    for (const el of this.els.values()) {
      if ((isVar(el) || isDataWidget(el)) && !isButton(el) && !isLongFile(el)) { const v = this.rt.get(el.name).value; o[el.name] = v?.toJSON ? v.toJSON() : v; }
    }
    writeSafely(this.statePath, JSON.stringify(o, null, 1));
  }

  // ---- layout / element edits from the browser ----
  saveLayout(update) {
    const c = this.config;
    if (update.workspaces) c.workspaces = checkIds(update.workspaces, 'tab');
    if (update.graphics) c.graphics = update.graphics;
    if (update.probes) c.probes = cleanProbes(update.probes);
    if (update.elements) {
      // validate first, then rebuild runtime keeping current values where the element still exists
      const names = new Set();
      for (const el of update.elements) {
        const n = cleanName(el.name);
        if (!n) throw new Error('Element with empty name');
        if (names.has(n)) throw new Error(`Duplicate element name "${n}"`);
        if (!ELEMENT_TYPES.includes(el.type)) throw new Error(`Element "${n}": unknown type "${el.type}"`);
        names.add(n);
      }
      const keep = new Map();
      for (const [n, r] of this.rt) keep.set(n, r);
      // a renamed Device or Widget keeps its value (lib/renames.js): new name -> old name
      const was = new Map([...(update.renames ?? new Map())].map(([from, to]) => [to, from]));
      // a scale's tare is set by the scale itself (Tare button, auto tare), not by the layout editor
      for (const el of update.elements) { const old = this.els.get(cleanName(el.name)); if (el.type === 'scale' && old?.type === 'scale' && old.tareRaw !== undefined) el.tareRaw = old.tareRaw; }
      c.elements = update.elements;
      addSoundPlayer(c);
      addKeys(c);
      this.els.clear(); this.rt.clear(); this.byKey.clear(); this.heatAlias.clear();
      for (const el of c.elements) {
        this._addRuntime(el);
        const old = keep.get(was.get(el.name) ?? el.name);
        if (old) {
          const r = this.rt.get(el.name);
          for (const k of ['value', 'state', 'active', 'playing', 'path', 'running', 'total', 'count', 'raw', 'setpoint', 'heat', 'heat2', 'heat3', 'power', 'run', 'pump', 'timer', 'volume', 'reading', 'message', 'waiting', 'position', 'steps', 'homed', 'moving', 'target', 'method', 'output']) {
            if (!(k in old && k in r) || (k === 'value' && (isLongFile(el) || isButton(el)))) continue;
            r[k] = (k === 'value' && (isVar(el) || isDataWidget(el))) ? coerceOrNull(el.dataType, old[k], el.precision) : old[k];
          }
        }
      }
      for (const [from, to] of update.renames ?? []) { const k = this.els.get(to)?.[KEY]; if (k) this.former.set(from, k); }
      this._syncControlled();
      this.persistNow();
      for (const r of this.rt.values()) if ('playing' in r) r._since ??= 0;
      this.arbitrateSound();
    }
    if (update.graphics || update.elements) {
      this._addTexts();
      // a Text Widget renamed in its Properties: a running Process that still says the old name keeps finding it
      for (const [from, to] of update.renames ?? []) { const k = this.texts.get(to)?.g?.[KEY]; if (k) this.former.set(from, k); }
    }
    addKeys(c);
    linkClones(c.graphics, c.elements);      // Cloned Devices follow their parent by its key (lib/clones.js)
    this.writeConfig();
    this.emit('config');
  }

  // a gGlobal made by a Process line such as new gV gV_X = 10 (Rule 1.24): it is saved in the Schema like one made on the
  // Variables screen. first is its first value (none: 0, '' or false). A name already used is left as it is.
  addGlobal(name, kind, first) {
    const n = cleanName(name);
    if (this.has(n)) return this.get(n);
    if (!G_KINDS[kind]?.variable || kind === 'graphic') throw new Error(`A Process can't make a gGlobal of kind "${kind}"`);
    const el = { name: n, type: 'gGlobal', kind };
    if (first !== undefined) {
      const v = coerce(G_KINDS[kind].dataType, first);
      el.initial = kind === 'datetime' ? new Date(v.ms).toISOString() : plain(v);
    }
    this.config.elements.push(el);
    addKeys(this.config);
    this._addRuntime(el);
    this.writeConfig();
    this._schedulePersist();
    this.emit('config');
    return el;
  }

  writeConfig() {
    keepMetric(this.config);       // kept in metric, whatever Units a box gave it (Rule 2.59)
    addKeys(this.config);          // a new item gets its hidden key before it is first written (lib/keys.js)
    if (fs.existsSync(this.configPath)) fs.copyFileSync(this.configPath, this.configPath + '.bak');
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
    this.emit('written');          // lib/schemas.js copies it to the loaded Schema's own file
  }
}

// Rule 2.59: the Vessels on the Tabs (their sizes) and the Default settings, in metric. Gives true when something changed.
export function keepMetric(c) {
  let changed = false;
  if (Array.isArray(c?.graphics)) c.graphics.forEach((g, i) => { const m = g?.kind === 'vessel' ? toMetric.vessel(g) : null; if (m) { c.graphics[i] = m; changed = true; } });
  const d = defaultsToMetric(c?.brewDefaults); if (d) { c.brewDefaults = d; changed = true; }
  return changed;
}

// OneWire probe index: numbered slots that temperature elements point to (probeIndex).
// The probe's ROM id is set on the slot, so a probe is replaced by giving the slot the new ROM id.
// Each slot is on one 1-Wire circuit of one Interface (Rule 6.37): { device, circuit, index }, so its Index ID is BM_1wire_1x2.
export function cleanProbes(list) {
  const out = [], idx = new Set(), roms = new Set();
  for (const p of list) {
    const index = Number(p.index), circuit = owCircuitOf(p), at = `${p.device ?? ''}|${circuit}|${index}`;
    if (!Number.isInteger(index) || index < 1) throw new Error(`1-Wire probe Index must be a whole number from 1 up (got "${p.index}")`);
    if (idx.has(at)) throw new Error(`1-Wire probe Index ${oneWirePort(index, circuit)}${p.device ? ' on ' + p.device : ''} is used twice`);
    const rom = String(p.rom ?? '').trim().toUpperCase();
    if (rom && !/^[0-9A-F]{16}$/.test(rom)) throw new Error(`1-Wire probe ${oneWirePort(index, circuit)}: ROM id must be 16 hex digits`);
    if (rom && roms.has(rom)) throw new Error(`ROM id ${rom} is on two 1-Wire Indexes`);
    idx.add(at); if (rom) roms.add(rom);
    out.push({ index, circuit, name: String(p.name ?? '').trim(), rom, ...(p.device ? { device: p.device } : {}) });
  }
  return out.sort((a, b) => String(a.device ?? '').localeCompare(String(b.device ?? '')) || a.circuit - b.circuit || a.index - b.index);
}
// 1-Wire circuits (OakBarn Brewery, 2026-11-19, Rule 6.37), once per Schema: a DS18B20 probe on the old one-list Probe # (port 700 + #)
// goes on circuit 1 of its Interface (the Interface's usual 1-Wire pin, Board 5V, 12-bit) with the same number as its Index, and a name
// in the old Suggested Name form becomes the new one (BM_700_TEMP@1W_HLT_BH -> BM_1wire_1x1_HLT_BH). Its hidden key stays; what uses it follows.
export function oneWireCircuitsUp(c, renames = new Map()) {
  const isOw = e => e?.type === 'temperature' && (!e.sensor || e.sensor === 'ds18b20');
  const devs = c.devices ?? [], first = devs[0];
  const taken = new Set([...(c.elements ?? []), ...(c.graphics ?? [])].map(e => e?.name).filter(Boolean));
  const ensure = d => { if (!d) return; if (!Array.isArray(d.oneWire) || !d.oneWire.length) { const P = pinProfile(boardOf(d)); d.oneWire = [{ n: 1, pin: oneWirePins(d, P)[0], power: 'board', bits: 12 }]; } };
  for (const e of c.elements ?? []) {
    if (!isOw(e) || e.probeIndex === undefined || e.probeIndex === null || e.probeIndex === '') continue;
    if (!e.device && first) e.device = first.name;
    const d = devs.find(x => x.name === e.device); ensure(d);
    if (e.owCircuit) continue;      // already on a circuit (an import or a new Schema): its Interface just gets circuit 1
    e.owCircuit = 1;
    const m = d?.id && new RegExp(`^${d.id}_7\\d\\d_TEMP@1W_(.+)$`).exec(e.name || '');
    if (m) { let n = `${oneWireId(d.id, oneWirePort(e.probeIndex, 1))}_${m[1]}`; if (taken.has(n)) { let i = 2; while (taken.has(`${n}_${i}`)) i++; n = `${n}_${i}`; } taken.add(n); renames.set(e.name, n); }
  }
  for (const p of c.probes ?? []) { if (!p.circuit) p.circuit = 1; if (!p.device && first) p.device = first.name; }
  if (renames.size) {
    for (const el of c.elements ?? []) { const n = renames.get(el.name); renameElementRefs(el, renames); if (n) el.name = n; }
    for (const g of c.graphics ?? []) { renameElementRefs(g, renames); renameGraphicRefs(g, renames); }
    if (c.logSets) c.logSets = c.logSets.map(x => renameElementRefs(x, renames));
  }
  c.oneWireCircuits = true;
  return renames;
}


// Every panel has one Sound Player named SoundPlayer (not on any tab) that every Process can use
function addSoundPlayer(c) {
  if (!c.elements.some(e => cleanName(e.name) === SOUND_PLAYER)) c.elements.push({ name: SOUND_PLAYER, type: 'soundPlayer', builtIn: true });
}

function revive(v) {
  if (v && typeof v === 'object') {
    if ('time' in v) return new TimeVal(v.time);
    if ('datetime' in v) return new Date(v.datetime).toISOString();
  }
  return v;
}

function sameValue(a, b) {
  if (a === b) return true;
  if (a && b && typeof a === 'object' && typeof b === 'object') return a.toString() === b.toString();
  return false;
}

export { CFG_KEY };
