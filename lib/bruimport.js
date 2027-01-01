// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The NEW BruControl import function (Rule 15.4, Fritz 2026-11-06): "I want to build the import step by step ... start a new
// import function and we will build it." It does not use the old import method (lib/brucontrol.js, described in
// docs/BruControl_Old_Import_Method.md). It only shares the XML reader and the Panel's own naming Rules (public/naming.js),
// so what it makes matches the Panel.
//
// Built so far (Fritz, 2026-11-06):
//  1. Interfaces: the BruControl boards (Devices).
//  2. Tabs: the BruControl workspaces, without their backgrounds ("Do not worry about the Background of a workspace").
//  3. Items on a board port: "At first only import Elements that have an Interface and Port." Named the Skynet way (Rule 3.1),
//     or keeping the BruControl name after two warnings (Rule 15.1). DisplayName is the Label; a blank one: Label = Name, not
//     shown on the Tab.
//  4. Placeholders: "for anything on a Workspace that has not yet been imported, just place a Place Holder", where BruControl
//     had it, at its size. A hidden one stays hidden.
//  5. Pictures and Sounds (Fritz, 2026-11-06): "The Picture Paths and Sounds are imported. The files stay where they were so
//     BruControl continues to work normally. You do have the option of copying those files to a new folder that consolidates
//     all the picture files and sound files ... They are never deleted in their original spot, just copies made."
//     By default each item keeps the path BruControl saved (any folder: BruControl had a Browse box). With opts.copy, each file
//     is COPIED (never moved) to media/Images/User (pictures) or media/sounds/User (sounds) and the item points to the copy.
//     The caller checks and copies the files (opts.media); a file that is not on the computer is listed, its path kept.
// Processes, and everything else BruControl has, come in later steps.
import { canFutureUse } from '../public/futureuse.js';
import { parseXml, isoSeconds, calibrations } from './brucontrol.js';
import { bruTimeFormat } from '../public/timeformat.js';
import { bruGauge } from '../public/dial.js';
import { plainName } from '../public/names.js';
import { assignIds, defaultCode, nameType, suggestName, uniqueName, oneWirePort, oneWireId, cloneName, suggestWidgetName, WIDGET_TYPE_IDS, widgetTypeId } from '../public/naming.js';
import { PROCESS_WIDGET_TYPE, PROCESS_WIDGET_CODE } from '../public/processwidget.js';
import { argbHex } from '../public/graph.js';
import { gasMethodOf, GAS_METHOD_KEYS } from '../public/gasburner.js';
import { TYPE_METHOD, heatMethodWord, heatHysProblem, heatHysRange, startMethod, FERM_CHILL_METHOD_KEYS } from '../public/heatmethod.js';
import { MANUAL_GLYCOL_TYPE } from '../public/confirm.js';
import { FERM_TYPE, FERM_SETTINGS } from '../public/fermentor.js';
import { canControl, setBoolStyle, isBoolStyle, boolStyleOf } from '../public/semi.js';
import { TILT_COLOR_NAMES } from '../public/hydrometer.js';
import { connOf, connChoices } from '../public/links.js';
import { BOARD_INFO, boardFromBru, ESP32_WROOM, WROVER_PINS } from '../public/boards.js';
import { carryBru } from './bruscripts.js';
import { OWN_LOOKS, OWN_CODES, IMPORT_KIND_SUBTYPE, ALARM_SOUND_KEYS } from '../public/owntypes.js';
import { GENERIC_TYPE, genericFits, hasPumpAndValve, pumpOrValve, itemKind, isIgniter } from '../public/importer/connect.js';

// Show Secondary Value off -> the Data Display pick (Rule 6.26): BruControl's Primary Value of each kind
const SECONDARY_OFF = { pid: 'output', deadband: 'output', hysteresis: 'state', flowMeter: 'rate', pwmOut: 'value', analogOut: 'value' };

// ---- reading the XML
const kid = (n, t) => n?.children.find(c => c.tag === t);
const kids = (n, t) => n?.children.filter(c => c.tag === t) ?? [];
const txt = (n, p) => { const k = p.split('/').reduce((x, t) => kid(x, t), n); return k && !k.nil ? k.text.trim() : ''; };
const num = (n, p, d = null) => { const v = parseFloat(txt(n, p)); return Number.isFinite(v) ? v : d; };
const yes = (n, p) => txt(n, p).toLowerCase() === 'true';

// The BruControl pin kinds this step brings in, and the Skynet Device type each one becomes. A pin kind not listed here
// (for now CounterInPort) is a Placeholder until we decide it.
export const PORT_KINDS = {
  DigitalOutPort: 'digitalOut', DigitalInPort: 'digitalIn', AnalogInPort: 'analogIn', PWMOutPort: 'pwmOut', OWTempPort: 'temperature',
  DutyCyclePort: 'dutyCycle', HysteresisPort: 'hysteresis', PIDPort: 'pid', DeadbandPort: 'deadband',
  // an RTD probe on an SPI board (MAX31865): a Skynet PT100 (or PT1000) Temperature Probe on its chip select pin (OakBarn Brewery, 2026-12-12:
  // "I think those are RTD Types in BruControl"; Rule 6.46)
  SPISensorPort: 'temperature',
  // a flow meter (OakBarn Brewery, 2026-12-18: "Yes to flow meters"): BruControl's Counter port is a Skynet Flow meter on the same pin
  CounterPort: 'flowMeter',
};
// BruControl's Hydrometer Input (a Tilt, its TILT Color) becomes a Skynet Hydrometer Device (OakBarn Brewery, 2026-11-09, Rule 6.25),
// a Tilt with the same color, on the same virtual port (200, 201 ...). Its pin kind is found by its name (HydrometerPort, TiltPort ...).
export const portType = kind => PORT_KINDS[kind] ?? (/hydro|tilt/i.test(String(kind ?? '')) ? 'hydrometer' : undefined);
// an Analog In that reads a flow or a volume (OakBarn Brewery, 2026-12-18: "There are more than Hall Effect flow meters", and his Volume
// Sensor pages): its Units (BruControl's Suffix) or its name say which. A rate (GPM, L/min, QPM ...) or "flow" = an Analog flow meter
// (FlowA, e.g. a magnetic 4-20 mA meter); a volume (gal, qt, L ...) or "vol" / "level" = a Volume sensor (Vol). Fixed rules, no AI.
export function analogHint(el, bruName = '') {
  const u = String(el.units ?? '').trim(), n = `${bruName} ${el.label ?? ''}`;
  // the temperature output of a flow meter (BK Flow Temp, an ifm SM6004's second output, 2026-12-31) is not a flow; an ifm SM meter's
  // flow output is, though its name says only Meter (MB_66_sm6004_BK_Meter_B1)
  if (/temp/i.test(n)) return undefined;
  if (/^[gqlm]p[mh]$|\/\s*(min|m|h|hr|s)$|per\s*min/i.test(u) || (!u && /flow/i.test(n)) || (/(^|[^a-z])sm\d{4}/i.test(n) && /meter|flow/i.test(n))) return 'FlowA';
  if (/^(gal(lons?)?|qts?|quarts?|l|liters?|litres?|ml|bbl)$/i.test(u) || /\bvol(ume)?\b|level/i.test(n)) return 'Volume';
  return undefined;
}
// a Tilt color as BruControl saves it: its name (Red) or its place in the list (0 = Red)
export function tiltColorOf(p) {
  const c = p?.children?.find(k => /colou?r/i.test(k.tag) && !k.nil)?.text?.trim() ?? '';
  if (/^\d+$/.test(c)) return TILT_COLOR_NAMES[+c] ?? '';
  return TILT_COLOR_NAMES.find(n => n.toLowerCase() === c.toLowerCase()) ?? '';
}
// the items that show a number, so they can show a gauge (an on / off output can't)
// a BruControl control port's settings and the Skynet keys they go to (public/heatmethod.js HEAT_SETTINGS)
const CONTROL_SETTINGS = [['Target', 'target'], ['Kp', 'kp'], ['Ki', 'ki'], ['Kd', 'kd'], ['MaxOutput', 'maxOutput'], ['MaxIntegral', 'maxIntegral'],
  ['CalcTime', 'calcTime'], ['OutTime', 'outTime'], ['OnOffset', 'onOffset'], ['OnDelay', 'onDelay'], ['DutyCycle', 'dutyCycle'], ['Interval', 'interval'],
  ['DeadbandOffset', 'deadbandOffset'], ['InnerBandOffset', 'innerBandOffset'], ['InitialOutput', 'initialOutput'], ['InnerBandDrive', 'innerBandDrive'], ['OuterBandDrive', 'outerBandDrive']];
// Pumps (Rule 5.27): found by their name, made Skynet Pump Devices with the standard drawing
const PUMP_WORD = /pump|chugger|riptide|march\b|whirlpool/i;
// a pump by its name, but a "Pump Valve" (the valve after a pump) is a valve (OakBarn Brewery's RedPumpValve, 2026-12-12)
// A name with both words (BluePumpValve, 2026-12-31: "it needs to see how used"): how it is used decides (public/importer/connect.js
// pumpOrValve), given as `used` ({ as, why }); with no such answer the valve word wins, as before
const isPumpName = (s, used = null) => PUMP_WORD.test(s) && (used ? used.as === 'pump' : !/valve|vlv/i.test(s));
// a gas burner by its BruControl name or Display Name (the same words as the Importer's Gas Burners page, public/importer/connect.js)
const GAS_WORD = /burner|(^|[^a-z])gas([^a-z]|$)|propane|natural ?gas/i;
// a glycol chiller (Rule 6.48): named for a glycol chiller, not a fermentor's own cooler (Ferm1Cool, FV2 Glycol valve), a valve or a pump,
// and not a wort chiller (plate, counterflow, immersion)
const CHILLER_WORD = /glycol|chiller/i, NOT_CHILLER = /valve|vlv|pump|wort|plate|counter|immersion|(?<![a-z0-9])(?:ferm\w*|fv[ _-]?[1-9]?|conical|unitank)(?![a-z])/i;
const GLYCOL_PIC = 'Images/Skynet/Chillers/Skynet_Glycol_Chiller.svg', GLYCOL_OVERLAY = 'Images/Skynet/On_Off/Overlay_Bolt_Center.svg';
// the Panel's Gas Burner picture (public/app.js BURNER_OFF, BURNER_ON)
const BURNER_PICTURE = ['Images/Skynet/Other_Equipment/Burner No Flame.svg', 'Images/Skynet/Other_Equipment/Burner_Jet_Flame.svg'];
export const PUMP_PICTURE = 'Images/Skynet/Pumps/Pump_Riptide_SS_Center_Inlet.svg', PUMP_OVERLAY = 'Images/Skynet/On_Off/Overlay_Glow_Ring.svg';
const NUMBER_KINDS = new Set(['analogIn', 'temperature', 'pwmOut', 'dutyCycle', 'pid', 'deadband']);
export const PLACEHOLDER_MARK = '⬚';
// BruControl's Application Elements (the items not tied to an Interface) and the Skynet Widget each one becomes (OakBarn Brewery,
// 2026-11-08: "Import all BruControl Application Elements ... as Skynet equivalent Widgets"). [Skynet type, the page they are on,
// the Widget's name in words]. A BruControl Inspector has no Skynet Widget: it stays a Placeholder. Globals are only listed.
export const APP_WIDGETS = {
  TimerElement: ['timer', 'Timers', 'Timer Widget'], AlarmElement: ['alarm', 'Alarms', 'Alarm Widget'],
  ToggleSwitchElement: ['switch', 'Switches', 'Boolean Widget'],
  // a Button (OakBarn Brewery, 2026-12-18: "Buttons are a type of Boolean Widget and similar to a switch"; "add Button Widget" on the
  // Widgets page): a Skynet Lighted Button that a tap only turns ON (tap 'on'); a Process turns it OFF, as in BruControl (one way)
  ButtonElement: ['switch', 'Switches', 'Button Widget'],
  // a Script element is an Inspector, never a Process Widget (OakBarn Brewery, 2026-12-24: "A BruControl Script becomes a SKYNET PROCESS.
  // Has nothing to do with a Process Widget"); the Process Widget type only carries it in the file until ☰ Import my Workspaces and
  // Scripts turns it into a Widget or a Clone (lib/ownimport.js). Its page is Inspectors (2026-12-15 markup)
  ScriptElement: [PROCESS_WIDGET_TYPE, 'Inspectors', 'Various Case By Case'],
};
// a BruControl Time (TimeSpan) or DateTime Global keeps its Format for the Time or DateTime Widget it becomes (Rule 2.45); Globals are
// listed only for now, so this rides along in the list until they are imported
const globalFormat = e => { const k = txt(e, 'VariableType'), f = bruTimeFormat(txt(e, 'Format'));
  return /^(TimeSpan|DateTime)$/i.test(k) ? { kind: /date/i.test(k) ? 'datetime' : 'time', widget: /date/i.test(k) ? 'dateTimeWidget' : 'timeWidget', ...(f ? { showAs: f } : {}) } : {}; };
const hms = s => { s = Math.max(0, Math.round(s)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };      // the dashed box at the start of a Placeholder's text

// Board settings (Rule 6.27): BruControl's Response Timeout (ms) becomes the Answer wait (seconds). Logging Enabled is NOT copied: Skynet's
// Diagnostic logging writes every line (about 60 MB a day), so it is only listed in the notes, to turn on while finding a problem. The
// Refresh Interval is not copied (Skynet boards report every second by themselves).
function boardSettings(d) {
  const out = {}, ms = num(d, 'ReceiveTimeout', NaN);
  if (Number.isFinite(ms) && ms > 0) out.answerSec = Math.max(2, Math.min(600, Math.round(ms / 1000)));
  return out;
}
// Step 1: a BruControl board becomes an Interface
// BruControl's network link (TCP) on each board, as its wiring map FW46A allows it (OakBarn Brewery, 2026-12-24: "Make sure all the
// intefaces can be imported ... as they are allowed in BruControl"): an ESP32 or ESP8266 is on its own WiFi; a Mega, Grand Central, Due or
// Uno on an Ethernet shield (BruControl's default; a WINC1500 WiFi shield can't be told from the file); a Feather M0 on WiFi (its WINC1500)
// unless the file says Ethernet. The Interface pop-up and the Panel can change it.
export function netLinkOf(board, link = '') {
  if (/ethernet/i.test(link) && board !== 'esp8266') return 'ethernet';
  if (/wifi/i.test(link)) return 'esp32';
  return ['mega', 'grandCentral', 'due', 'uno', 'unoR4', 'nano', 'nanoEvery', 'micro', 'leonardo', 'giga'].includes(board) ? 'ethernet' : 'esp32';
}
function readInterface(d) {
  const link = txt(d, 'Interface'), net = /tcp|network|ethernet|wifi/i.test(link), sp = txt(d, 'SerialPort');
  const type = txt(d, 'TypeName'), board = boardFromBru(type);
  return {
    name: txt(d, 'Name') || 'Interface',
    ...(net ? { connection: netLinkOf(board, link), host: txt(d, 'Address'), port: num(d, 'Port', 5000) }
      : { connection: 'serial', port: /^\d+$/.test(sp) ? 'COM' + sp : sp }),      // no Baud: Skynet's own board programs always talk at 115200 (Rule 6.27)
    board,      // every BruControl board type Skynet lists (public/boards.js); '' = not known: the Interface pop-up asks for the board
    enabled: !/^false$/i.test(txt(d, 'Enabled')),
    ...boardSettings(d),      // Board settings (Rule 6.27)
    bru: { id: txt(d, 'ID'), interface: link, typeName: type },
  };
}

// The consolidated folders (the option): media/Images/User for pictures, media/sounds/User for sounds. Two different files
// with the same file name get _2, _3 ...; the same file (any capitals) is copied once.
export const USER_PICTURES = 'Images/User';
export const USER_SOUNDS = 'sounds/User';
// BruControl's 11 stock pictures (OakBarn Brewery, 2026-11-15: "BruControl Images we need to remove") and the Skynet backup picture each
// one becomes (Set B, Skynet Pictures 198-208). Found by the file name (Liquid Temp.png, On-Off.png ...), as their own pictures are not kept.
export const STOCK_PICTURES = { valve: 'Valve', clock: 'Clock', fan: 'Fan', guage: 'Gauge', gauge: 'Gauge', kettle: 'Kettle', liquidlevel: 'Liquid_Level',
  liquidtemp: 'Liquid_Temp', onoff: 'On_Off', pid: 'PID', pump: 'Pump', pwm: 'PWM' };
export function stockSwap(from) {
  const file = String(from ?? '').trim().split(/[\\/]/).pop() ?? '';
  const m = /^(.*)\.(png|jpe?g|bmp|gif)$/i.exec(file); if (!m) return '';
  const k = STOCK_PICTURES[m[1].toLowerCase().replace(/[\s_-]+/g, '')];
  return k ? `Images/Skynet/Miscellaneous/Skynet_Icon_${k}.svg` : '';
}
export function pictureNamer(folder = USER_PICTURES) {
  const byFrom = new Map(), used = new Set();
  return from => {
    const key = String(from).trim().toLowerCase();
    if (byFrom.has(key)) return byFrom.get(key);
    const file = String(from).trim().split(/[\\/]/).pop() || 'file';
    const dot = file.lastIndexOf('.'), stem = dot > 0 ? file.slice(0, dot) : file, ext = dot > 0 ? file.slice(dot) : '';
    let name = file, i = 2;
    while (used.has(name.toLowerCase())) name = `${stem}_${i++}${ext}`;
    used.add(name.toLowerCase());
    const to = `${folder}/${name}`;
    byFrom.set(key, to);
    return to;
  };
}

// names: 'skynet' (the default) or 'bru' (keep the BruControl names: only after the two warnings, Rule 15.1)
// copy: also copy every picture and sound into the consolidated folders (the option; off by default)
// media(from, to): to is null when not copying: say whether the file is there (true/false). With a to: copy it there.
// A cooler BruControl ran with a heating control (its Hysteresis On below the Setpoint, a Skynet Offset of 0 or less) and Active Low to turn
// it round (a brewer's own trick, 2026-11-12): in Skynet it becomes a cooler, On above the Setpoint, so for its pin to go the way BruControl's
// went, Invert is the other way round from BruControl's Active Low. Without Active Low the same holds: the pin goes as it did.
export function coolFromHeat(el) {
  if (typeof el?.bruActiveLow !== 'boolean' || Number(el.onOffset) > 0 || !(el.type === 'hysteresis' || startMethod(el) === 'hysteresis')) return;
  if (el.bruActiveLow) delete el.activeLow; else el.activeLow = true;
}
export function importBruControl(xml, { names = 'skynet', copy = false, media = () => true, ids = {}, labels = {}, shows = {}, styles = {}, links = {}, skips = [], kinds = {}, ownTypes = {}, burnerAs = {}, chillerAs = {}, chillerProbe = {}, future = [], sides = {}, skyTabs = {}, newTabs = [], generic = {} } = {}) {
  const doc = parseXml(String(xml).replace(/^\uFEFF/, ''));
  const cfg = kid(doc, 'Configuration');
  if (!cfg) throw new Error('This is not a BruControl config file (it has no <Configuration>).');
  const notes = [];
  const gasMade = [];      // the gas burners made Solenoid Gas Valves (Rule 2.75)
  const chillersMade = [];      // the glycol chillers made a Ferment Chiller or a Manual Glycol Chiller (Rule 6.48)
  // ---- 5. pictures and sounds: each one checked (and, with copy, copied) once, by the caller
  const stockSwapped = new Map();
  const files = new Map(), namers = { picture: pictureNamer(USER_PICTURES), sound: pictureNamer(USER_SOUNDS) };
  const use = (kind, from) => {
    from = String(from ?? '').trim(); if (!from) return '';
    if (/^https?:\/\//i.test(from)) return from;      // a web link (Rule 7.20): kept as it is, nothing to copy
    // BruControl's own stock pictures are not carried over (copyright; OakBarn Brewery, 2026-11-15): each becomes its Skynet backup
    // picture, and the brewer normally picks a Skynet Device or Widget instead
    const stock = kind === 'picture' ? stockSwap(from) : '';
    if (stock) { stockSwapped.set(from.toLowerCase(), { from, to: stock }); return stock; }
    const key = kind + '|' + from.toLowerCase();
    if (!files.has(key)) {
      const to = copy ? namers[kind](from) : null;
      files.set(key, { kind, from, path: to ?? from, found: media(from, to) !== false });
    }
    return files.get(key).path;
  };
  const picsOf = e => {
    const ap = kid(e, 'Appearance');
    const bg = kids(kid(ap, 'BackgroundImages'), 'string').map(x => (x.nil ? '' : x.text.trim())).map(f => use('picture', f));
    const more = ['OnImagePath', 'OffImagePath'].map(t => use('picture', txt(e, t)));
    const sounds = ['SoundFile', 'SoundFile2', 'SoundFile3'].map(t => use('sound', txt(e, t)));
    return { bg, on: more[0], off: more[1], sounds, index: num(ap, 'BackgroundImageIndex', 0) };
  };

  // ---- 1. Interfaces, and every pin by its BruControl ID
  const devices = [], pins = new Map();
  for (const d of kids(kid(cfg, 'Devices'), 'Device')) {
    const dev = readInterface(d);
    devices.push(dev);
    // 1-Wire probes (OakBarn Brewery, 2026-12-12: "the one wire are different virtual Ports and not the same"): each BruControl 1-Wire
    // Port (its own Number) is its own probe, never merged. Its probe number on the circuit is its SensorIndex + 1 unless another Port
    // already has it; then the next free number (Rule 6.37: numbers go up per probe and are never reused)
    const owUsed = new Set();
    for (const p of kids(kid(d, 'Ports'), 'DevicePort')) {
      const ow = /^OW/i.test(p.type || '') ? num(p, 'SensorIndex') : null;
      let probe = null;
      if (ow !== null) { probe = ow + 1; if (owUsed.has(probe)) { probe = 1; while (owUsed.has(probe)) probe++; } owUsed.add(probe); }
      pins.set(txt(p, 'ID'), { dev, p, kind: p.type, ...(probe ? { probe } : {}) });
    }
  }
  const bruLogging = kids(kid(cfg, 'Devices'), 'Device').filter(d => yes(d, 'LoggingEnabled')).map(d => txt(d, 'Name') || 'Interface');      // Rule 6.27: listed, not copied

  // ---- 2. Tabs (no backgrounds)
  const wsNodes = kids(kid(cfg, 'Workspaces'), 'Workspace');
  const scriptTexts = kids(kid(cfg, 'Processes'), 'Process').map(p => ({ name: txt(p, 'Name') || '(no name)', text: (kid(p, 'Script')?.text ?? '').replace(/\r\n?/g, '\n') }));
  // every item's BruControl name, and how a name with a pump word and a valve word is used (2026-12-31), decided once per name
  const allBruNames = wsNodes.flatMap(w => kids(kid(w, 'Elements'), 'Element')).filter(e => e.type === 'DeviceElement').map(e => txt(e, 'Name')).filter(Boolean);
  const usedAsOf = new Map(), bothWords = [];
  const usedAs = (...ss) => { const n = ss.find(x => x && hasPumpAndValve(x)); if (!n) return null;
    if (!usedAsOf.has(n)) usedAsOf.set(n, pumpOrValve(n, { names: allBruNames, scripts: scriptTexts })); return usedAsOf.get(n); };
  const workspaces = wsNodes.map(w => ({ name: txt(w, 'Name') || 'Tab', ...(yes(w, 'Hidden') ? { hidden: true } : {}) }));
  // the brewer's own Interface IDs, typed on the Importer's ID page (OakBarn Brewery, 2026-11-08); a bad or taken one gets the usual ID
  for (const d of devices) if (typeof ids?.[d.name] === 'string' && ids[d.name].trim()) d.id = ids[d.name].trim().toUpperCase();
  assignIds({ devices, workspaces });          // Interface IDs and Tab IDs, the same way the Panel gives them (Rule 3.2)

  // ---- 3. items on a board port, 4. a Placeholder for everything else
  const elements = [], graphics = [], renames = [], taken = new Set(), byKind = {}, globals = [], widgets = [];
  // an item left out (Import unticked, or the one not picked of two with the same BruControl name) never takes a name, so the one kept
  // gets the plain Skynet name with no _2, the name the Importer's pages show (OakBarn Brewery, 2026-12-28: "Only one will be selected so the
  // name can be a normal Skynet one")
  const skipSet = new Set(Array.isArray(skips) ? skips : []);
  const keepName = (e, el, bruName) => { if (skipSet.has(txt(e, 'ID'))) return; taken.add(el.name.toLowerCase()); if (el.name !== bruName) renames.push({ from: bruName, to: el.name }); };
  const size = { w: 0, h: 0 }, gauges = {}, graphs = [], pumpPics = new Map();
  let pumps = 0;
  const primaryOnly = [];  // Show Secondary Value off: Data Display shows only the Primary Value (Rule 6.26)
  const emailed = [];      // Alarms with BruControl's Email Notification on (Rule 7.17)
  const pwmCals = [];      // PWM outputs whose BruControl calibrations were not copied (Rule 6.24)
  const smoothed = [];     // readings that kept BruControl's Avg Weight as their Smoothing (Rule 6.24)
  const coolPumps = [];
  const thermistors = [];  // 10K thermistors that are now NTC Temperature Probes (Rule 6.46)
  const placed = [];      // every Element on every Workspace, where it sits (what covers what, for the same-name dialog)
  wsNodes.forEach((w, wi) => {
    const tab = workspaces[wi];
    let maxX = 0, maxY = 0, z = 0;
    for (const e of kids(kid(w, 'Elements'), 'Element')) {
      // Layer Order (Rule 1.29, OakBarn Brewery 2026-11-09: "Have Skynet work the same as BruControl"): BruControl's Z Order is the
      // order of its Elements list (its file has no Z Order field), the first one on top: Layer Order 1, the next 2 ...
      const place = { x: num(e, 'X', 0), y: num(e, 'Y', 0), w: num(e, 'Width', 100), h: num(e, 'Height', 60), layer: ++z };
      maxX = Math.max(maxX, place.x + place.w); maxY = Math.max(maxY, place.y + place.h);
      placed.push({ name: txt(e, 'Name') || '', id: txt(e, 'ID'), tab: tab.name, ...place, hidden: /hidden/i.test(txt(e, 'Appearance/Visibility')) });
      if (e.type === 'ChartElement') { graphs.push({ e, tab, place }); continue; }
      // Globals are only LISTED for now (OakBarn Brewery, 2026-11-08: "Globals will be dealt with later. For now, only list them"):
      // no Placeholder, no question; the list is on the Boards and Tabs summary and in the Schema's import report
      if (e.type === 'GlobalVariableElement') { globals.push({ name: txt(e, 'Name') || '(no name)', tab: tab.name, id: txt(e, 'ID'), ...globalFormat(e) }); continue; }      // made after every item has its Skynet name
      const pin = e.type === 'DeviceElement' ? pins.get(txt(e, 'PortID')) : null;
      const type = pin && portType(pin.kind);
      if (type) elements.push(portItem(e, pin, type, tab, place));
      else if (APP_WIDGETS[e.type]) widgets.push({ e, tab, place });       // made once every item has its Skynet name
      else graphics.push(placeholder(e, tab, place, pin));
    }
    tab.width = Math.max(800, Math.ceil(maxX / 10) * 10 + 20);
    tab.height = Math.max(600, Math.ceil(maxY / 10) * 10 + 20);
    size.w = Math.max(size.w, tab.width); size.h = Math.max(size.h, tab.height);
  });

  function portItem(e, { dev, p, kind, probe }, type, tab, place) {
    const bruName = txt(e, 'Name') || '(no name)', display = txt(e, 'DisplayName');
    const el = { name: bruName, type, workspace: tab.name, ...place, device: dev.name, channel: num(p, 'Number', 0) };
    if (/^false$/i.test(txt(p, 'Enabled'))) el.enabled = false;
    // an ESP32's GPIO3 (its USB receive line): this Device keeps it, on WiFi or Ethernet only (Rule 6.34, OakBarn Brewery, 2026-12-24)
    if (dev.board === 'esp32' && String(el.channel) === '3') el.importedGpio3 = true;
    // Active Low (OakBarn Brewery, 2026-12-22: "in BruContol the output is set to low if it is, so skynet would be set to low as well?" and
    // "High is standard"): On is HIGH in both programs, so BruControl's Active Low is Skynet's Invert, for outputs and inputs alike, and a
    // pin is driven the same way it was in BruControl. bruActiveLow keeps BruControl's own setting for the coolers below.
    if (kid(p, 'ActiveLow')) { const al = /^true$/i.test(txt(p, 'ActiveLow')); el.bruActiveLow = al; if (al) el.activeLow = true; else delete el.activeLow; }
    // DisplayName is the Label; a blank one: the Label is the Name and it is not shown on the Tab (Fritz, 2026-11-06)
    if (display) el.label = display; else { el.label = bruName; el.hideName = true; }
    if (/^hidden$/i.test(txt(e, 'Appearance/NameVisibility'))) el.hideName = true;      // BruControl did not show its name on the Tab
    // the user's own Label from the items page (OakBarn Brewery, 2026-11-08), by the BruControl element ID: it is the Label part of the
    // suggested Skynet name; a space becomes ~ in the name
    const own = labels?.[txt(e, 'ID')];
    if (typeof own === 'string' && own.trim()) el.label = own.trim().slice(0, 40);
    showLabel(el, txt(e, 'ID'));
    if (/hidden/i.test(txt(e, 'Appearance/Visibility'))) el.visibility = 'hidden';
    // Data Display (Rule 6.26): BruControl's Show Secondary Value switched off shows only its Primary Value
    if (/^false$/i.test(txt(e, 'Appearance/ShowSecondaryValue') || txt(e, 'ShowSecondaryValue')) && SECONDARY_OFF[type]) { el.display = SECONDARY_OFF[type]; primaryOnly.push(bruName); }
    const pics = picsOf(e);       // BruControl's 3 background pictures are .backpath, .backpath_2, .backpath_3; .background picks one
    ['backpath', 'backpath_2', 'backpath_3'].forEach((k, i) => { if (pics.bg[i]) el[k] = pics.bg[i]; });
    if (pics.bg.some(Boolean)) { el.background = Math.max(1, Math.min(3, pics.index)); el.backpathsImported = true; }
    // an SPI RTD: its RTD Calibration's Ref is the board's reference resistor, 430 for a PT100 and 4300 for a PT1000 (MAX31865)
    if (kind === 'SPISensorPort') { const ref = calibrations(kid(p, 'CalValue')).find(c => /^rtd$/i.test(c.type))?.ref; el.sensor = +ref >= 1000 ? 'pt1000' : 'pt100'; if (el.channel !== undefined && el.channel !== '') el.importedCs = String(el.channel); }   // Rule 6.9 import exception: it keeps the select pin it came with
    else if (type === 'temperature' && probe) { el.probeIndex = probe; el.owCircuit = 1; }      // BruControl has one 1-Wire bus per Interface: circuit 1 (Rule 6.37)
    if (type === 'hydrometer') {      // Rule 6.25: a Tilt (a Tilt Pro when BruControl says so), told apart by its color
      const pro = /pro/i.test(`${kind} ${txt(p, 'Type')} ${txt(p, 'HydrometerType')}`);
      Object.assign(el, { model: pro ? 'tiltPro' : 'tilt', connection: 'bluetooth', gravityUnits: 'SG', tempUnits: '°F', precision: pro ? 4 : 3, w: 190 });
      const c = tiltColorOf(p); if (c) el.color = c;
      if (el.channel < 200) el.channel = 200 + Math.max(0, el.channel);      // a virtual port as BruControl numbers them (Rule 6.2)
    }
    // a flow meter (Rule 6.46): BruControl's Rate is pulses a second, and a Divider calibration turns it into units a minute (7.1 with
    // QPM: quarts a minute), so the Skynet Pulses per unit is the Divider x 60; its Suffix gives the units (QPM qt, GPM gal, LPM L). With
    // no Divider, 60 pulses a unit keeps the same number. BruControl's Count is the plain number of pulses (no calibration on it), so a
    // Process's total is in units now: .bru.countPulses tells the Processes step (lib/ownimport.js) to change a number it is compared to
    if (type === 'flowMeter') {
      const rv = kid(p, 'RateValue'), div = calibrations(rv).find(c => /^divider$/i.test(c.type) && c.enabled !== false)?.divider;
      const suf = txt(rv, 'Suffix');
      el.pulsesPerUnit = +div > 0 ? Math.round(+div * 60 * 100) / 100 : 60;
      el.units = /^q/i.test(suf) ? 'qt' : /^g/i.test(suf) ? 'gal' : /^l/i.test(suf) ? 'L' : (+div > 0 ? 'L' : 'pulses');
      const dec = num(rv, 'Precision'); if (dec !== null && dec >= 0) el.precision = Math.min(6, Math.round(dec));
      el._countPulses = !calibrations(kid(p, 'CountValue')).some(c => c.enabled !== false);
    }
    // a control port's own settings come over (Rule 6.19 keeps them on the one Heating Element), and its probe: BruControl's
    // InputPortID becomes .input once every item has its Skynet name (the SetPoint click, Rule 2.43, finds it by .input)
    for (const [tag, key] of CONTROL_SETTINGS) { const v = num(p, tag); if (v !== null) el[key] = v; }
    // the Offset's sign (Rule 6.19): BruControl's plus heats; in Skynet the Offset says where it turns On, Setpoint + Offset, so minus heats
    if (typeof el.onOffset === 'number' && el.onOffset !== 0) el.onOffset = -el.onOffset;
    // Calibrations and their Text Format (OakBarn Brewery, 2026-11-09, Rule 6.24: "similar to other programs and not proprietary to
    // BruControl"): a reading's layered calibrations come over as they are (an Analog In from its raw reading, a probe after its
    // temperature), with Decimal Places, Prefix and Suffix (Skynet's Units). A PWM output's are not copied: BruControl counts it 0-255,
    // Skynet in % (listed in the notes). Both programs: the Panel's Properties show the same list in plain boxes
    {
      const cv = kid(p, 'CalValue') ?? kid(p, 'Temperature');
      if (cv && (type === 'analogIn' || type === 'temperature')) {
        const cals = calibrations(cv).filter(c => !/^rtd$/i.test(c.type)); if (cals.length) el.calibrations = cals;      // an RTD's Ref is its sensor type, not a calibration
        const dec = num(cv, 'Precision'); if (dec !== null && dec >= 0) el.precision = Math.min(6, Math.round(dec));
        if (txt(cv, 'Prefix')) el.prefix = txt(cv, 'Prefix');
        if (txt(cv, 'Suffix')) el.units = txt(cv, 'Suffix');
        // no Suffix: a probe's last °C / °F calibration says which units its reading ends in (Rule 2.59, its "Kept in" box), so the
        // Tab and a Graph turn it into the Units the right way (OakBarn Brewery, 2026-12-15: "start with the Degree F fix")
        if (!el.units && type === 'temperature') {
          const last = [...(el.calibrations ?? [])].reverse().find(c => /^(celsius|kelvin|fahrenheit)To(Fahrenheit|Celsius)$/.test(c.type));
          if (last) el.units = /Fahrenheit$/.test(last.type) ? '°F' : '°C';
        }
      } else if (cv && type === 'pwmOut' && calibrations(cv).length) pwmCals.push(bruName);
      // Smoothing (Rule 6.24): BruControl's Avg Weight is Skynet's Smoothing %, on every reading that has it
      const aw = num(p, 'AvgWeight');
      if (aw !== null && aw > 0 && (type === 'analogIn' || type === 'temperature')) { el.avgWeight = Math.min(100, aw); if (aw < 100) smoothed.push(bruName); }
    }
    // a 10K thermistor (OakBarn Brewery, 2026-12-12): an Analog In whose calibrations start with Steinhart-Hart then Kelvin to °F (or °C)
    // is a Skynet NTC Temperature Probe. Its own A, B, C and pad resistor come with it (Rule 6.46), so it reads as it did; any
    // calibration after those two stays as a layer after the probe's formula
    if (type === 'analogIn' && /^steinhartHart$/.test(el.calibrations?.[0]?.type) && /^kelvinTo(Fahrenheit|Celsius)$/.test(el.calibrations?.[1]?.type)) {
      const [sh, to] = el.calibrations, rest = el.calibrations.slice(2);
      Object.assign(el, { type: 'temperature', sensor: 'ntc', r0: 10000, series: +sh.resistor || 10000, shA: +sh.a, shB: +sh.b, shC: +sh.c, units: /Celsius/.test(to.type) ? '°C' : '°F' });
      if (rest.length) el.calibrations = rest; else delete el.calibrations;
      thermistors.push(bruName);
    }
    // Dual Throw (OakBarn Brewery, 2026-11-09, Rule 6.22): BruControl's DualThrowPortNum (-1 = none) is the second Port, the opposite of
    // this one; DualThrowDelay (ms) the wait between them. Both programs: the Panel's ⬢ Pin attributes hold the same two settings
    if (type === 'digitalOut') {
      const dt = num(p, 'DualThrowPortNum', -1);
      if (dt >= 0 && dt !== el.channel) { el.dualThrowChannel = dt; el.dualThrowDelay = Math.max(0, num(p, 'DualThrowDelay', 0)); }
    }
    const inPort = txt(p, 'InputPortID'); if (inPort) el.inputPortId = inPort;
    // BruControl "not user controlled": a click does nothing (Rule 2.44 keeps the user's own choice). Only for things a click turns
    // On or Off or sets; a probe's click opens its SetPoint (Rule 2.43)
    if (/^false$/i.test(txt(e, 'UserControl')) && type !== 'temperature' && type !== 'analogIn') el.tap = 'none';
    const look = gaugeLook(e, type);
    if (look) { Object.assign(el, look.el); gauges[look.kind] = (gauges[look.kind] ?? 0) + 1; }
    // a pump is a Skynet Pump Device that follows the Pump Standard (Rule 5.27, OakBarn Brewery 2026-11-08: "if we import a BruControl
    // have it conform to the newest standard"): the Skynet pump drawing in the 300 x 300 box shown 150 x 150, so its inlet and outlet
    // IPs sit in the standard spots and any Skynet pump swaps in. BruControl's own pictures are kept in .bru.pictures.
    // a Cool / Warm Pump (OakBarn Brewery, 2026-11-08, Rule 6.21): a pump that BruControl ran by a Hysteresis (or another control) on
    // its port is ONE Pump with a Method (One Port, One Device), Type ID CPMP; its settings and probe come with it
    // Pumps or Valves picked for it on the Importer (Belongs To, OakBarn Brewery 2026-12-31: a valve left as a pump, or a pump left as a
    // valve, put right on a later page): that pick wins over the name; the guess by the name and how it is used otherwise
    const picked = ['pump', 'valve'].includes(kinds?.[txt(e, 'ID')]) ? kinds[txt(e, 'ID')] : '';
    const guess = usedAs(bruName, el.label);
    if (guess && !picked) bothWords.push({ name: bruName, ...guess });
    const byName = isPumpName(`${el.label} ${bruName}`, guess);
    const asPump = picked ? picked === 'pump' : byName;
    const both = picked ? { as: picked } : guess;
    // moved to Valves: a motorized valve (one the Importer already calls a valve is left to find its Close circuit below, as before)
    if (picked === 'valve' && type === 'digitalOut' && (byName || itemKind({ type, label: el.label, bru: { name: bruName } }) !== 'valve')) el.subtype = 'valve';
    if (type in TYPE_METHOD && type !== 'digitalOut' && asPump) { el.type = 'digitalOut'; el.heatMethod = TYPE_METHOD[type]; coolPumps.push(el); }
    if (el.type === 'digitalOut' && asPump) {
      const kept = ['backpath', 'backpath_2', 'backpath_3'].map(k => el[k]).filter(Boolean);
      for (const k of ['backpath', 'backpath_2', 'backpath_3', 'background', 'backpathsImported']) delete el[k];
      Object.assign(el, { subtype: 'pump', w: 150, h: 150, imageOff: PUMP_PICTURE, imageOverlay: PUMP_OVERLAY, cover: 'Red', hideValue: true, onText: 'ON', offText: 'OFF' });
      if (!el.tap) el.tap = 'toggle';
      if (kept.length) pumpPics.set(el, kept);
      pumps++;
    }
    // A Gas Burner (OakBarn Brewery, 2026-12-19, his Gas Burners page: "They are likely valves"; 2026-12-21: "Gas Burner as sort of a bundled
    // Skynet Device type (that cannot be un bundled", Rule 6.49): an output or control named for gas (HLT GAS Cntl, a BruControl Hysteresis)
    // comes in as the ONE Gas Burner Device (DO@Valve_Sgas) on its Port, its probe kept (it controls in Hysteresis, Flame Out watches it), run
    // by the Method picked on the Gas Burners page (burnerAs): Direct, Hysteresis or Duty Cycle (a PID or Deadband: Hysteresis, the nearest),
    // or Integrated (Control and Ignition). BruControl's own settings (Setpoint, Offset, Duty cycle ...) stay on it for that Method.
    const gasBru = el.subtype !== 'pump' && (type in TYPE_METHOD || type === 'pwmOut') && GAS_WORD.test(`${bruName} ${display}`) && !/ignit|spark/i.test(`${bruName} ${display}`);
    let bruControl = null;
    if (gasBru) {
      const method = TYPE_METHOD[type] ?? (type === 'pwmOut' ? 'pwm' : 'onoff'), pick = burnerAs?.[txt(e, 'ID')];
      const integrated = pick === 'integrated', start = integrated ? 'onoff' : GAS_METHOD_KEYS.includes(pick) ? pick : gasMethodOf(method);
      bruControl = { method, ...Object.fromEntries(CONTROL_SETTINGS.filter(([, k]) => el[k] !== undefined).map(([, k]) => [k, el[k]])) };
      for (const k of ['backpath', 'backpath_2', 'backpath_3', 'background', 'backpathsImported', 'imageOverlay']) delete el[k];
      Object.assign(el, { type: 'digitalOut', subtype: 'valve', gasValve: 'solenoid', gasPower: '12vdc', burnerKind: integrated ? 'integrated' : 'separate', ignition: 'elec',
        heatMethod: start, gasBurner: true, imageOff: BURNER_PICTURE[0], imageOn: BURNER_PICTURE[1], hideValue: true });
      if (start !== 'onoff') el['methodSpot_' + start] = true;
      if (el.tap !== 'none') el.tap = 'toggle';
      gasMade.push(`${bruName} (was ${method === 'onoff' ? 'an On/Off output' : heatMethodWord(method)}, now ${integrated ? 'Integrated' : heatMethodWord(start)})`);
    }
    // Hot Side (Brewery) or Cold Side (Fermentation), one per Device, from the Importer's Review page (OakBarn Brewery, 2026-12-21)
    const side = sides?.[txt(e, 'ID')];
    if (side === 'hot' || side === 'cold') el.brewSide = side;
    const sky = skyTabs?.[txt(e, 'ID')];      // the Skynet Tab picked on the Importer's Interface/Ports page (2026-12-28)
    if (['hot', 'ferm', 'hold'].includes(sky)) el.skyTab = sky;
    // a Tab of the brewer's own (+ Add Tab, 2026-12-31): its Name and ID go with the Device, so the Panel's build makes that Tab and puts it there
    else if (/^tab:/.test(sky ?? '')) { const own = newTabs.find(t => 'tab:' + t.id === sky); if (own) Object.assign(el, { skyTab: 'own', skyTabName: own.name, skyTabId: own.id }); }
    if (future?.includes?.(txt(e, 'ID'))) el.futureMark = true;      // Future Use: No Hardware Yet (item 6): kept for any Device on a Port (inputs too, 2026-12-23)
    // A Glycol Chiller (OakBarn Brewery, 2026-12-20: "if you run into something like this in the scripts, give the user a choice on how
    // controlled"; Rule 6.48): an output named for a glycol chiller (Abenaki's "Chiller", a Script turns it on for the whole fermentation)
    // is the Ferment Chiller Device on its Port, run by the method BruControl ran it by (an output: On/Off) or the one picked on the
    // Glycol Chillers page (OakBarn Brewery, 2026-12-21: "Since this has a Port, Manual is out"; On/Off = a plain output)
    const chillBru = !gasBru && el.subtype !== 'pump' && el.subtype !== 'valve' && (type === 'digitalOut' || type in TYPE_METHOD) && CHILLER_WORD.test(`${bruName} ${display}`) && !NOT_CHILLER.test(`${bruName} ${display}`);
    if (chillBru) {
      const as0 = chillerAs?.[txt(e, 'ID')] ?? '', as = as0 === 'onoffNC' ? 'onoff' : as0;
      el.chillerBru = FERM_CHILL_METHOD_KEYS.includes(as) ? as : FERM_CHILL_METHOD_KEYS.includes(TYPE_METHOD[type]) ? TYPE_METHOD[type] : 'onoff';
      // On/Off (Not Controlled) (PR 965 test run, item 12): switched like On/Off, marked as having no temperature control of its own
      if (as0 === 'onoffNC') el.chillerNoControl = true;
      if (chillerProbe?.[txt(e, 'ID')]) el.chillerProbeBru = String(chillerProbe[txt(e, 'ID')]);
      // Duty Cycle (item 12, a safe start, not a limit): a 30 minute cycle, so a compressor is not switched every second; the brewer
      // can shorten it (one warning under about 5 minutes Off, in the Panel)
      if (el.chillerBru === 'dutyCycle' && !(Number(el.interval) > 1000)) el.interval = 30 * 60 * 1000;
      for (const k of ['backpath', 'backpath_2', 'backpath_3', 'background', 'backpathsImported', 'imageOn']) delete el[k];
      Object.assign(el, { type: 'digitalOut', subtype: 'fermChiller', ipIn: 'left', ipOut: 'right', w: 150, h: 150, imageOff: GLYCOL_PIC, imageOverlay: GLYCOL_OVERLAY, hideValue: true, onText: 'ON', offText: 'OFF', heatMethod: el.chillerBru });
      if (el.tap !== 'none') el.tap = 'toggle';
      coolFromHeat(el);
      if (!(Number(el.onOffset) > 0)) el.onOffset = Math.abs(Number(el.onOffset)) || 2;      // it cools: a plus Offset (Rule 6.19)
      if (el.onDelay === undefined) el.onDelay = 300;      // 5 minutes: a compressor never short cycles
      chillersMade.push(`${bruName} (Ferment Chiller, ${el.chillerBru === 'onoff' ? 'On/Off, controlled externally' : `${heatMethodWord(el.heatMethod)}, Skynet controlled`})`);
    }
    // A burner's igniter (OakBarn Brewery, 2026-12-31: "The ignitors need their own category as they are DO@Igniter"): an output named for an
    // igniter or spark, or one put on the Importer's Igniters page (Belongs To), is the Panel's Electronic igniter (Rule 6.49) on its own Port,
    // DO@Igniter; the Igniters page joins it to the Gas Burner it lights. One moved off the Igniters page is a plain output again
    const igPick = kinds?.[txt(e, 'ID')];
    if (el.type === 'digitalOut' && !el.gasBurner && el.subtype !== 'pump' && el.subtype !== 'valve' && !el.chillerBru
      && (igPick === 'igniter' || (!igPick && isIgniter({ type: el.type, label: el.label, bru: { name: bruName } })))) {
      Object.assign(el, { igniter: 'flat', igniterLook: 'integrated', igniterGlow: 'orange' });
    }
    el.typeCode = el.type === MANUAL_GLYCOL_TYPE ? '' : defaultCode(el, type === 'analogIn' ? analogHint(el, bruName) : undefined);
    if (names === 'skynet' && el.type === MANUAL_GLYCOL_TYPE) el.name = uniqueName(suggestWidgetName({ code: WIDGET_TYPE_IDS.manualGlycol, label: el.label, tab: tab.id }), isTaken, tab.id);
    else if (names === 'skynet') {
      const port = type === 'temperature' && el.probeIndex ? oneWirePort(el.probeIndex, 1) : String(el.channel);
      el.name = uniqueName(suggestName({ iface: dev.id, port, code: el.typeCode, type: el.type, label: el.label, tab: tab.id }), isTaken, tab.id);
    } else el.name = uniqueName(plainName(bruName.trim().replace(/\s+/g, '_')), isTaken);     // Rule 3.4: a plain name, spaces _
    keepName(e, el, bruName);
    const countPulses = el._countPulses; delete el._countPulses;
    el.bru = { id: txt(e, 'ID'), name: bruName, ...(display ? { display } : {}), elementType: e.type, portId: txt(p, 'ID'), portKind: kind, ...(/^false$/i.test(txt(e, 'Enabled')) ? { off: true } : {}), ...(countPulses ? { countPulses: true } : {}), ...(look ? { gauge: look.bru } : {}), ...(pumpPics.has(el) ? { pictures: pumpPics.get(el) } : {}), ...(bruControl ? { control: bruControl } : {}), ...(both ? { usedAs: both.as } : {}) };
    return el;
  }
  // BruControl's gauges are DevExpress drawings Skynet never copies (Fritz, 2026-11-07, Rule 2.40). Each one comes over as the
  // closest Skynet look: a round or bar gauge as the Skynet Dial, with its lowest and highest numbers; digits as LCD digits.
  // Its decimals come too. The DevExpress style name is only kept in .bru, for the record.
  function gaugeLook(e, type) {
    const ap = kid(e, 'Appearance'), kind = txt(ap, 'DisplayKind');
    if (!/Gauge$/.test(kind) || !NUMBER_KINDS.has(type)) return null;
    const o = kid(ap, kind + 'Options'), out = {};
    const dec = num(ap, 'TextDisplayOptions/Precision');
    if (dec !== null) out.precision = Math.max(0, Math.min(2, Math.round(dec)));
    // its lowest and highest numbers, tick marks, shape or direction, and the nearest Skynet color style (Rule 2.40 point 4)
    Object.assign(out, bruGauge(kind, gaugeOpts(o)));
    return { kind: out.look, el: out, bru: { kind, style: txt(o, 'Style') } };
  }
  function gaugeOpts(o) { return Object.fromEntries((o?.children ?? []).map(c => [c.tag[0].toLowerCase() + c.tag.slice(1), c.text.trim()])); }
  // a kept BruControl name is a plain name too (Rule 3.4, 2026-11-11): spaces _, every other mark ~
  function safeBru(n) { return plainName(String(n).trim().replace(/\s+/g, '_')); }
  function isTaken(n) { return taken.has(String(n).toLowerCase()); }
  // the Show box on the items and Widget pages (OakBarn Brewery, 2026-11-08): ticked = the Label is shown on the Tab
  function showLabel(el, id) { const v = shows?.[id]; if (v === true) delete el.hideName; else if (v === false) el.hideName = true; }

  function placeholder(e, tab, place, pin) {
    const name = txt(e, 'Name') || '(no name)', kind = String(e.type || 'Element').replace(/Element$/, '') || 'Element';
    const why = e.type === 'DeviceElement' ? (pin ? `${pin.kind} pins come later` : 'its pin is not in the file') : 'not imported yet';
    const key = e.type === 'DeviceElement' ? `Device (${pin ? pin.kind : 'no pin'})` : kind;
    byKind[key] = (byKind[key] ?? 0) + 1;
    const pics = picsOf(e), list = [...pics.bg, pics.on, pics.off].filter(Boolean), snd = pics.sounds.filter(Boolean);
    return {
      id: `ph_${graphics.length + 1}`, kind: 'text', workspace: tab.name,
      x: place.x, y: place.y, w: Math.max(60, place.w), h: Math.max(30, place.h), layer: place.layer,
      text: `${PLACEHOLDER_MARK} ${name}`, fontSize: 12, color: '#555555', backColor: '#EDEDED',
      ...(/hidden/i.test(txt(e, 'Appearance/Visibility')) ? { visible: false } : {}),
      placeholder: { bruName: name, bruType: e.type || '', bruKind: key, bruId: txt(e, 'ID'), why, ...(list.length ? { pictures: list } : {}), ...(snd.length ? { sounds: snd } : {}) },
    };
  }

  // ---- One Heating Element, the heating method picked (Fritz, 2026-11-07, Rule 6.19). BruControl controls one physical element
  // with two Devices on the same port (Tartan.brucfg: "M_HLT Heat" Duty Cycle and "HLT PID" on port 42). In Skynet that is ONE
  // Heating Element: its heating method is picked by a Process or a click. The first one becomes the Heating Element, starting in
  // its method; every one of them is listed in .heatControls, so a Process that still says "HLT_PID" switches it to PID. A second
  // one placed on a Tab becomes a Clone of the Heating Element there.
  const merged = mergeHeaters();

  // ---- a valve with an Open and a Close circuit (OakBarn Brewery, 2026-12-12: "My Valves require 2 ports ... Mine have separate on
  // off circuits. Some do reverse polarity"). BruControl has two Digital Outs, X_On and X_Off, on the same Interface. In Skynet that is
  // ONE Motorized Valve whose second Port is the Close circuit: Dual Throw (Rule 6.22). The pair is found by the names (the same words
  // with On and Off), so it is a guess listed for the brewer to check; a Process that turned the Off one On now turns the valve Off.
  const valvePairs = pairOnOffValves();
  function pairOnOffValves() {
    const out = [], keyOf = e => {
      const t = String(e.bru?.name ?? '').split(/[_\s]+/).filter(Boolean), i = t.findIndex(w => /^(on|off)$/i.test(w));
      if (i < 1) return null;
      const words = t.slice(0, i).filter(w => !/^\d+$/.test(w) && !/^do$/i.test(w));
      while (words.length > 1 && /^[A-Z]{1,4}$/.test(words[0]) && !/^(bk|hlt|mlt|mt)$/i.test(words[0])) words.shift();      // a board prefix (VGC, MB)
      return words.length ? { key: `${e.device}|${words.join('_').toLowerCase()}`, on: /^on$/i.test(t[i]), words } : null;
    };
    const groups = new Map();
    for (const e of elements) {
      // an On one the Valves page already made a valve is still paired (OakBarn rehearsal, 2027-01-01: only his 4 pump valves were
      // paired; his other 18 valves had been made valves on the Valves page first, so their Off Ports were left over as plain outputs)
      if (e.type !== 'digitalOut' || (e.subtype && e.subtype !== 'valve') || e.gasValve || e.heatMethod || e.dualThrowChannel !== undefined) continue;
      const k = keyOf(e); if (!k) continue;
      if (!groups.has(k.key)) groups.set(k.key, { on: [], off: [], words: k.words });
      groups.get(k.key)[k.on ? 'on' : 'off'].push(e);
    }
    for (const g of groups.values()) {
      if (g.on.length !== 1 || g.off.length !== 1) continue;
      const [on] = g.on, [off] = g.off;
      if (on.channel === off.channel) continue;
      Object.assign(on, { subtype: 'valve', dualThrowChannel: off.channel, dualThrowDelay: 0 });
      if (on.hideName && on.label === on.bru.name) on.label = g.words.join(' ').replace(/([a-z])([A-Z])/g, '$1 $2');      // no Display Name: the shared words (Back Drain)
      else if (/\S\s+on$/i.test(String(on.label ?? ''))) on.label = String(on.label).replace(/\s+on$/i, '');      // the whole valve now: Back Drain On is Back Drain (OakBarn rehearsal, 2027-01-01)
      const dev = devices.find(d => d.name === on.device), tab = workspaces.find(w => w.name === on.workspace);
      taken.delete(on.name.toLowerCase());
      const was = on.name;
      on.typeCode = defaultCode(on);
      if (names === 'skynet') on.name = uniqueName(suggestName({ iface: dev?.id, port: String(on.channel), code: on.typeCode, type: on.type, label: on.label, tab: tab?.id }), isTaken, tab?.id);
      taken.add(on.name.toLowerCase());
      for (const r of renames) if (r.to === was) r.to = on.name;
      on.bru = { ...on.bru, closePort: { name: off.bru.name, id: off.bru.id, port: off.channel } };
      taken.delete(off.name.toLowerCase());
      for (let i = renames.length - 1; i >= 0; i--) if (renames[i].to === off.name) renames.splice(i, 1);
      elements.splice(elements.indexOf(off), 1);
      out.push(`${on.name} (Open port ${on.channel} = ${on.bru.name}, Close port ${off.channel} = ${off.bru.name})`);
    }
    return out;
  }

  // ---- each control's probe by its Skynet name (BruControl InputPortID, a port ID)
  {
    const byPort = new Map(elements.filter(x => x.bru?.portId).map(x => [x.bru.portId, x.name]));
    for (const el of elements) if (el.inputPortId) { const n = byPort.get(el.inputPortId); if (n) el.input = n; delete el.inputPortId; }
  }

  // ---- The Fermentor Control (OakBarn Brewery, 2026-11-10, Rule 6.30): BruControl holds a fermentor with two Hysteresis controls on the
  // same probe, one that heats (a minus Offset in Skynet, plus in BruControl) and one that cools (a plus Offset in Skynet). In Skynet that is ONE Fermentor Control with one
  // Setpoint that runs both, never both On, with a Changeover wait and short-cycle protection. The two outputs keep their names and Ports
  // and become plain on / off outputs it switches (a heater a Heating Element in Direct); it is listed in the Import notes.
  const fermMade = [];
  // a heater or cooler a Fermentor Control runs: { ferm: its Label, fermSide 'heat' | 'cool', fermWith: the other one's BruControl name }
  const fermOf = e => { const f = elements.find(x => x.type === FERM_TYPE && (x.heat === e.name || x.cool === e.name)); if (!f) return {};
    const other = elements.find(x => x.name === (f.heat === e.name ? f.cool : f.heat));
    return { ferm: f.label, fermSide: f.heat === e.name ? 'heat' : 'cool', fermWith: other?.bru?.name || other?.label || other?.name || '' }; };
  {
    const isHys = e => e.type === 'hysteresis' || (e.type === 'digitalOut' && startMethod(e) === 'hysteresis');
    const byProbe = new Map();
    for (const e of elements) if (isHys(e) && e.input) byProbe.set(e.input, [...(byProbe.get(e.input) ?? []), e]);
    for (const [probe, list] of byProbe) {
      let heat = list.find(e => Number(e.onOffset) < 0 && e.subtype !== 'pump'), cool = list.find(e => Number(e.onOffset) > 0);
      // no Offset that says which (OakBarn Brewery, 2026-12-19, Abenaki: Ferm1Heat and Ferm1Cool both On Offset 0, targets 39.5 and 40.5, a
      // Script moving them): the words in their names say it, by fixed rules: exactly one Heat and exactly one Cool (Chill, Freezer, Glycol)
      let byWords = false;
      if (!heat || !cool) {
        const said = e => `${e.bru?.name ?? ''} ${e.bru?.display ?? ''} ${e.label ?? ''}`;
        const free = list.filter(e => !e.gasBurner && e.subtype !== 'pump');
        const heats = free.filter(e => /heat/i.test(said(e)) && !/cool|chill|freez|glycol/i.test(said(e)));
        const cools = free.filter(e => /cool|chill|freez|glycol/i.test(said(e)) && !/heat/i.test(said(e)));
        if (heats.length !== 1 || cools.length !== 1) continue;
        [heat, cool] = [heats[0], cools[0]]; byWords = true;
      }
      const p = elements.find(e => e.name === probe);
      // two targets around one Setpoint (Heat 39.5, Cool 40.5): the Setpoint is half way and each Offset half the gap
      const ht = Number(heat.target), ct = Number(cool.target), split = byWords && Number.isFinite(ht) && Number.isFinite(ct) && ct > ht;
      const sp = split ? (ht + ct) / 2 : Number(heat.target ?? cool.target);
      coolFromHeat(cool);
      for (const [e, isHeat] of [[heat, true], [cool, false]]) {
        if (e.type === 'hysteresis') { e.type = 'digitalOut'; if (isHeat) e.subtype = 'element'; else delete e.subtype; }
        if (isHeat || e.subtype === 'pump') e.heatMethod = 'onoff';
        e.typeCode = defaultCode(e);
      }
      const base = `${String(p?.label || probe).replace(/[^\w~]+/g, '_')}_Fermentor`;
      const name = uniqueName(base, isTaken); taken.add(name.toLowerCase());
      const f = { name, type: FERM_TYPE, label: `${p?.label || probe} Fermentor`, workspace: heat.workspace, input: probe, heat: heat.name, cool: cool.name, mode: 'auto',
        ...Object.fromEntries(FERM_SETTINGS.map(([, k, , d]) => [k, d])), x: heat.x ?? 0, y: (heat.y ?? 0) + (heat.h ?? 60) + 10, w: 190, h: 60 };
      if (Number.isFinite(sp)) f.target = sp;
      f.heatOffset = -Math.abs(Number(heat.onOffset)) || f.heatOffset; f.coolOffset = Math.abs(Number(cool.onOffset)) || f.coolOffset;
      if (split && !Number(heat.onOffset) && !Number(cool.onOffset)) { f.heatOffset = -(ct - ht) / 2; f.coolOffset = (ct - ht) / 2; }
      if (Number(heat.onDelay) > 0) f.heatDelay = Math.max(f.heatDelay, Number(heat.onDelay));
      if (Number(cool.onDelay) > 0) f.coolDelay = Math.max(f.coolDelay, Number(cool.onDelay));
      elements.push(f);
      fermMade.push(`${name} (Heat ${heat.bru?.name ?? heat.name}, Cooling ${cool.bru?.name ?? cool.name}, probe ${probe})`);
    }
  }

  // ---- 5b. BruControl Application Elements become Skynet Widgets (OakBarn Brewery, 2026-11-08), named the Skynet way (Rule 3.14,
  // wgt_TMR_Mash~Timer_BR). Like the items on a board port: the DisplayName is the Label (the user's own Label from the Widget pages
  // wins), the Show box says whether the Label is shown, and what BruControl had is kept in .bru.
  const portByIdName = new Map(elements.filter(x => x.bru?.portId).map(x => [x.bru.portId, x.name]));
  // BruControl's Scripts by their ID, for the Inspectors (Script elements) that name one
  const scriptNames = new Map(kids(kid(cfg, 'Processes'), 'Process').map(p => [txt(p, 'ID'), txt(p, 'Name')]).filter(([id, n]) => id && n));
  const appMade = [];
  const timerAlarms = [];
  for (const { e, tab, place } of widgets) {
    const [type, page, what] = APP_WIDGETS[e.type];
    const bruName = txt(e, 'Name') || '(no name)', display = txt(e, 'DisplayName');
    const el = { name: bruName, type, workspace: tab.name, ...place, label: display || bruName };
    if (!display || /^hidden$/i.test(txt(e, 'Appearance/NameVisibility'))) el.hideName = true;
    const own = labels?.[txt(e, 'ID')];
    if (typeof own === 'string' && own.trim()) el.label = own.trim().slice(0, 40);
    showLabel(el, txt(e, 'ID'));
    if (/hidden/i.test(txt(e, 'Appearance/Visibility'))) el.visibility = 'hidden';
    const bru = { id: txt(e, 'ID'), name: bruName, ...(display ? { display } : {}), elementType: e.type };
    if (type === 'timer') {
      el.timerType = /down/i.test(txt(e, 'Type')) ? 'countdown' : 'countup';
      const rv = isoSeconds(txt(e, 'ResetValue')); if (rv) el.resetValue = hms(rv);
      const v = isoSeconds(txt(e, 'Value')); if (v) el.initial = hms(v);
      if (yes(e, 'InitRunning')) el.initRunning = true;
      { const f = bruTimeFormat(txt(e, 'Format')); if (f) el.timerFormat = f === 'hh:mm' ? 'hm' : f; }      // its Format (Rule 2.45)
      timerAlarms.push({ el, e });      // its 2 TimerAlarms are joined to their Alarms below (Timer Alarm Chain, Rule 7.16)
    } else if (type === 'alarm') {
      el.loop = yes(e, 'Loop');
      if (yes(e, 'EmailNotification')) { el.emailNotify = true; emailed.push(el.name); }      // Alarm Email (Rule 7.17): the mail server is picked in Skynet's Settings
      el.sounds = ['SoundFile', 'SoundFile2', 'SoundFile3'].map(k => use('sound', txt(e, k)));
      el.fileIndex = Math.max(1, Math.min(3, num(e, 'FileIndex', 1)));
      el.sound = el.sounds[el.fileIndex - 1] || el.sounds.find(Boolean) || '';
      const out = portByIdName.get(txt(e, 'DigitalOutputID')); if (out) el.digitalOutput1 = out;      // Alarm Digital Output slot 1 (Rule 7.19)
    } else if (type === PROCESS_WIDGET_TYPE) {
      // an Inspector (a BruControl Script element): the BruControl Script it names, by its name in the file. The Script itself becomes a
      // Skynet Process of that name when the Processes come in. BruControl's variable is kept.
      bru.script = txt(e, 'ProcessID'); bru.variable = txt(e, 'VariableName');
      // its background pictures, carried for ☰ Menu > Import my Workspaces and Scripts, where an Inspector becomes a Widget (OakBarn Brewery,
      // 2026-12-20: "an Inspector could not display a Graphic except as a Background"); the Importer itself does nothing more with them
      { const pics = picsOf(e); if (pics.bg.some(Boolean)) bru.pictures = { bg: pics.bg, background: Math.max(1, Math.min(3, pics.index)) }; }
      el.process = scriptNames.get(bru.script) ?? '';
    } else if (type === 'switch') {
      // a Toggle Switch is a Boolean Widget (Rule 1.20, OakBarn Brewery 2026-11-09): its Style from the Switches page (Switch to
      // start), and its Linked Device, an imported Device with an ON / OFF state, which it then acts like a Clone of
      const st = styles?.[txt(e, 'ID')]; if (isBoolStyle(st)) setBoolStyle(el, st);
      // a BruControl Button is one way (its manual: a click turns a False Button True, a click on a True one does nothing; a Script
      // turns it False): a Lighted Button that a tap only turns ON (tap 'on'); the Process turns it OFF
      else if (e.type === 'ButtonElement') setBoolStyle(el, 'lighted');
      if (e.type === 'ButtonElement') el.tap = 'on';
      const ln = links?.[txt(e, 'ID')], d = ln && elements.find(x => x.bru?.id === ln);
      if (d && canControl(d)) el.deviceControlled = d.name;
    }
    if (/^false$/i.test(txt(e, 'UserControl')) && e.type !== 'ButtonElement') el.tap = 'none';
    if (names === 'skynet') el.name = uniqueName(suggestWidgetName({ code: widgetTypeId(el) || (type === PROCESS_WIDGET_TYPE ? PROCESS_WIDGET_CODE : ''), label: el.label, tab: tab.id }), isTaken, tab.id);
    else el.name = uniqueName(safeBru(bruName), isTaken);
    keepName(e, el, bruName);
    el.bru = bru;
    elements.push(el);
    appMade.push({ bruId: bru.id, bru: bruName, display, noDisplay: !display, show: !el.hideName, label: el.label, name: el.name, tab: tab.name, page,
      widget: what, type: el.type,
      ...(type === 'switch' ? { style: boolStyleOf(el), link: links?.[bru.id] && el.deviceControlled ? links[bru.id] : '' } : {}),
      // every BruControl Script element is an Inspector (BruControl has no Process Widget, OakBarn Brewery 2026-12-24)
      ...(type === PROCESS_WIDGET_TYPE ? { inspector: true } : {}),
      pre: 'wgt_' + widgetTypeId(el), tabId: tab.id });
  }
  if (appMade.length) notes.push(`${appMade.length} BruControl Application Element(s) (not on a board) are now Skynet Widgets: ${Object.entries(appMade.reduce((m, x) => ({ ...m, [x.widget]: (m[x.widget] ?? 0) + 1 }), {})).map(([k, n]) => `${n} ${k}(s)`).join(', ')}.`);
  // The Timer Alarm Chain (Rule 7.16; OakBarn Brewery, 2026-11-09): a BruControl Timer has 2 TimerAlarms, each naming an Alarm and
  // the time (Threshold) it goes off. Skynet puts the time on the Alarm instead: the Alarm becomes a Hop Alarm on that Timer, the first
  // time is its own time, and each other time is a step on its Alarm Chain (no limit on how many a Timer has in Skynet).
  const timerJoined = [], timerSkipped = [];
  for (const { el: t, e } of timerAlarms) {
    for (const ta of kids(kid(e, 'Alarms'), 'TimerAlarm')) {
      const id = txt(ta, 'AlarmID');
      if (!id || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(id) || !yes(ta, 'Enabled')) continue;
      const a = elements.find(x => x.type === 'alarm' && x.bru?.id === id), at = hms(isoSeconds(txt(ta, 'Threshold')) ?? 0);
      if (!a) { timerSkipped.push(`${t.name} (its Alarm is not in this file)`); continue; }
      if (a.timer && a.timer !== t.name) { timerSkipped.push(`${t.name} at ${at} -> ${a.name} (already on ${a.timer}; join it by hand)`); continue; }
      if (!a.timer) { a.kind = 'hop'; a.timer = t.name; a.at = at; }
      else if (a.at !== at && !(a.chain ?? []).some(s => s.at === at)) (a.chain ??= []).push({ label: `At ${at}`, at });
      else continue;
      timerJoined.push(`${t.name} at ${at} -> ${a.name}`);
    }
  }
  if (timerJoined.length) notes.push(`${timerJoined.length} BruControl Timer alarm(s) joined to their Alarms (the Alarm is now a Hop Alarm on that Timer; a second time is a step on its Alarm Chain): ${timerJoined.join('; ')}.`);
  if (timerSkipped.length) notes.push(`BruControl Timer alarm(s) not joined: ${timerSkipped.join('; ')}.`);

  // ---- 6. Graphs (Charts in the .brucfg file; Fritz, 2026-11-08: "build a chart method so we can import BruControl charts"; "Closely match BruControl Chart
  // properties as attributes", Rule 1.26). Each BruControl Graph (a ChartElement in the file) becomes a Skynet Graph Widget with the same Span, Refresh interval,
  // grid lines, time axis color and its two Channels (the item drawn, Auto scale, axis lowest and highest, line and axis colors).
  // A Channel names a BruControl element or port by its ID; it becomes that item's Skynet name. An item a Graph draws must be sent to
  // the database, so one with no Database setting is set to send its reading every Refresh interval.
  const byId = new Map();
  for (const el of elements) {
    for (const id of [el.bru?.id, el.bru?.portId, ...(el.bru?.merged ?? []).map(m => m.id)]) if (id) byId.set(id, el);
  }
  const holderName = new Map(graphics.filter(g => g.placeholder).map(g => [g.placeholder.bruId, g.placeholder.bruName]));
  const graphMade = [], recorded = new Set(), notInSchema = new Set();
  for (const { e, tab, place } of graphs) {
    const bruName = txt(e, 'Name') || 'Graph', display = txt(e, 'DisplayName');
    const el = { name: bruName, type: 'graph', workspace: tab.name, ...place, label: display || bruName };
    // the Widget pages (OakBarn Brewery, 2026-11-08): its Label and Show box, like every other Widget
    if (!display || /^hidden$/i.test(txt(e, 'Appearance/NameVisibility'))) el.hideName = true;
    { const own = labels?.[txt(e, 'ID')]; if (typeof own === 'string' && own.trim()) el.label = own.trim().slice(0, 40); }
    showLabel(el, txt(e, 'ID'));
    if (/hidden/i.test(txt(e, 'Appearance/Visibility'))) el.visibility = 'hidden';
    const span = num(e, 'SpanSeconds'), refresh = num(e, 'RefreshInterval');
    el.spanSeconds = span !== null && span > 0 ? span : 3600;
    el.refreshInterval = refresh !== null && refresh > 0 ? refresh : 60;
    el.hGridLines = Math.max(0, Math.round(num(e, 'ChartAppearance/HGridLines', 0)));
    el.vGridLines = Math.max(0, Math.round(num(e, 'ChartAppearance/VGridLines', 0)));
    const xc = argbHex(txt(e, 'ChartAppearance/XAxisColor')); if (xc) el.xAxisColor = xc;
    const bruCh = [];
    kids(kid(e, 'Channels'), 'ChartChannelOptions').slice(0, 2).forEach((c, k) => {
      const i = k + 1, id = txt(c, 'ChannelID/ElementID');
      el[`ch${i}AutoScale`] = !/^false$/i.test(txt(c, 'AutoScale'));
      let lo = num(c, 'AxisYMin'), hi = num(c, 'AxisYMax');
      // a temperature's axis is kept in °C (Rule 2.59; OakBarn Brewery, 2026-12-15: "start with the Degree F fix"): BruControl's numbers
      // are in the probe's own units (°F unless it says °C), so 70 to 170 °F comes over as 21.1111 to 76.6667 °C
      const it = id ? byId.get(id) : null;
      // a Tilt's Channel draws one of its two readings: BruControl's Index 0 is its temperature, 1 its gravity (Rule 1.26, .chNvalue)
      const hydTemp = it?.type === 'hydrometer' && num(c, 'ChannelID/Index', 1) === 0;
      if (hydTemp) el[`ch${i}Value`] = 'temperature';
      const own = it?.type === 'temperature' ? it.units || '°F' : hydTemp ? it.tempUnits || '°F' : null;
      if (own && !/c/i.test(String(own)) && lo !== null && hi !== null) {
        const toC = x => Math.round((x - 32) * 5 / 9 * 1e4) / 1e4;
        lo = toC(lo); hi = toC(hi);
      }
      if (lo !== null && hi !== null && hi > lo) { el[`ch${i}YMin`] = lo; el[`ch${i}YMax`] = hi; }
      const lc = argbHex(txt(c, 'Appearance/LineColor')), ac = argbHex(txt(c, 'Appearance/AxisColor'));
      if (lc) el[`ch${i}LineColor`] = lc;
      if (ac) el[`ch${i}AxisColor`] = ac;
      if (!id) return;
      const item = byId.get(id);
      if (item) {
        el[`ch${i}Element`] = item.name;
        if (!item.database?.frequency || item.database.frequency === 'none') {
          const r = el.refreshInterval;
          item.database = r >= 60 && r % 60 === 0 ? { frequency: 'minutes', every: r / 60 } : { frequency: 'seconds', every: Math.max(1, Math.round(r)) };
          recorded.add(item.name);
        }
      } else {
        const n = holderName.get(id) || id;      // not imported yet (a Global): the BruControl name, so it joins up when it comes in
        el[`ch${i}Element`] = safeBru(n); notInSchema.add(n);
      }
      bruCh.push({ id, index: num(c, 'ChannelID/Index', 0) });
    });
    if (names === 'skynet') el.name = uniqueName(suggestWidgetName({ code: WIDGET_TYPE_IDS.graph, label: el.label, tab: tab.id }), isTaken, tab.id);
    else el.name = uniqueName(safeBru(bruName), isTaken);
    keepName(e, el, bruName);
    el.bru = { id: txt(e, 'ID'), name: bruName, graph: { channels: bruCh } };
    elements.push(el); graphMade.push(el.name);
    appMade.push({ bruId: el.bru.id, bru: bruName, display, noDisplay: !display, show: !el.hideName, label: el.label, name: el.name, tab: tab.name, page: 'Graphs', widget: 'Graph Widget', type: 'graph', pre: 'wgt_' + WIDGET_TYPE_IDS.graph, tabId: tab.id,
      channels: [el.ch1Element, el.ch2Element].filter(Boolean), span: el.spanSeconds });      // its lines and time span: its suggested Voice Command (PR 965 test run, new item 6)
  }
  if (graphMade.length) notes.push(`${graphMade.length === 1 ? "1 BruControl Graph (Chart) is now a Skynet Graph Widget" : `${graphMade.length} BruControl Graphs (Charts) are now Skynet Graph Widgets`}, with the same span, refresh, grid lines, colors and channels.` +
    (recorded.size ? ` So their lines can be drawn, ${recorded.size} item(s) they draw are now sent to the database every Refresh interval: ${[...recorded].join(', ')}.` : '') +
    (notInSchema.size ? ` ${notInSchema.size} item(s) a Graph draws are not imported yet (their line stays empty until they are): ${[...notInSchema].join(', ')}.` : ''));
  function mergeHeaters() {
    const mOf = e => e.heatMethod ?? TYPE_METHOD[e.type] ?? (e.type === 'pwmOut' ? 'pwm' : undefined);
    const out = [], groups = new Map();
    for (const el of elements) {
      if (!(el.type in TYPE_METHOD) && el.type !== 'pwmOut') continue;
      const k = `${el.device}|${el.channel}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(el);
    }
    for (let list of groups.values()) {
      if (list.some(e => e.subtype === 'pump' || isPumpName(`${e.label} ${e.bru?.name ?? ''}`, usedAs(e.bru?.name, e.label)))) list = list.filter(e => e.type !== 'pwmOut');
      // two plain outputs on a port stay as they are (Rule 6.1); a PWM output joins only a port that has a control (Hysteresis, PID ...)
      // on it, as that Heating Element's PWM method (OakBarn Brewery, 2026-12-12); a pump's on/off and PWM speed stay as they are
      const control = e => (e.type !== 'digitalOut' && e.type !== 'pwmOut') || e.heatMethod;
      if (!list.some(control)) continue;
      if (list.length < 2) continue;
      const first = list.find(control), dev = devices.find(d => d.name === first.device), tab = workspaces.find(w => w.name === first.workspace);
      // a pump on the port (a Cool / Warm Pump, Rule 6.21) stays a Pump, with a Method; anything else is a Heating Element
      const pump = list.find(e => e.subtype === 'pump') ?? (list.some(e => isPumpName(`${e.label} ${e.bru?.name ?? ''}`, usedAs(e.bru?.name, e.label))) ? list[0] : null);
      const el = pump ? { ...(list.find(e => e.subtype === 'pump') ?? first), type: 'digitalOut', subtype: 'pump', heatMethod: mOf(first) }
        : { ...first, type: 'digitalOut', subtype: 'element', heatMethod: mOf(first) };
      if (pump) { for (const e of list) { const i = coolPumps.indexOf(e); if (i >= 0) coolPumps.splice(i, 1); } coolPumps.push(el); }
      for (const e of list) for (const [, k] of [...CONTROL_SETTINGS, ['', 'inputPortId']]) if (el[k] === undefined && e[k] !== undefined) el[k] = e[k];
      // a Heating Element is Toggle or Push Button, never None (OakBarn Brewery, 2026-11-09, Rule 2.46): BruControl's "not user
      // controlled" can not stop its click; the Toggle starts it
      if (list.some(e => e.tap !== 'none')) delete el.tap; else el.tap = 'toggle';
      el.typeCode = defaultCode(el);
      for (const e of list) taken.delete(e.name.toLowerCase());
      if (names === 'skynet') el.name = uniqueName(suggestName({ iface: dev?.id, port: String(el.channel), code: el.typeCode, type: el.type, label: el.label, tab: tab?.id }), isTaken, tab?.id);
      taken.add(el.name.toLowerCase());
      // each control by its BruControl name made safe (HLT PID -> HLT_PID), the name a Process from BruControl will say
      el.heatControls = list.map(e => ({ name: safeBru(e.bru.name), bruName: e.bru.name, method: heatMethodWord(mOf(e)) }))
        .filter(c => c.name.toLowerCase() !== el.name.toLowerCase());
      // a one-click spot on the Tab for each method it had in BruControl (shown since there are 2 or more, Rule 6.19)
      for (const e of list) el['methodSpot_' + mOf(e)] = true;
      el.bru = { ...first.bru, merged: list.map(e => ({ name: e.bru.name, kind: e.bru.portKind, id: e.bru.id })) };
      // one Heating Element made of several BruControl Elements on its Port (OakBarn Brewery, 2026-12-15: "combine the ports on the
      // heating element and give it a generic name HE and label Big Mac Heating Element"): its Label is the vessel words of the
      // Display Name + Heating Element, unless the brewer typed one
      if (!pump) {
        el.generic = heaterLabel(first.bru?.display || first.label || '');
        const own = labels?.[first.bru?.id];
        if (!(typeof own === 'string' && own.trim()) && el.generic) {
          el.label = el.generic;
          if (names === 'skynet') { taken.delete(el.name.toLowerCase()); el.name = uniqueName(suggestName({ iface: dev?.id, port: String(el.channel), code: el.typeCode, type: el.type, label: el.label, tab: tab?.id }), isTaken, tab?.id); taken.add(el.name.toLowerCase()); }
        }
      }
      for (const r of renames) if (list.some(e => e.name === r.to)) r.to = el.name;
      if (!renames.some(r => r.from === first.bru.name)) renames.push({ from: first.bru.name, to: el.name });
      for (const e of list) {
        if (e !== first) {
          if (!renames.some(r => r.from === e.bru.name)) renames.push({ from: e.bru.name, to: el.name });
          // a Method Clone (Rule 4.4): the tile stands for this control's method, with its BruControl Label (HLT PID)
          const g = { id: `cl_${graphics.length + 1}`, kind: 'clone', of: el.name, workspace: e.workspace, x: e.x, y: e.y, w: e.w, h: e.h, method: heatMethodWord(mOf(e)), label: e.label };
          g.name = cloneName(el.name, n => isTaken(n));
          taken.add(g.name.toLowerCase());
          graphics.push(g);
        }
        elements.splice(elements.indexOf(e), 1, ...(e === first ? [el] : []));
      }
      out.push({ name: el.name, pump: !!pump, port: `${el.device} port ${el.channel}`, controls: el.heatControls.map(c => `${c.bruName} (${c.method})`) });
    }
    return out;
  }
  // the vessel words of a heater's Display Name, without its control words, + Heating Element: Big Mac Hystersis -> Big Mac Heating Element
  function heaterLabel(s) {
    const v = String(s).replace(/\b(hyst[a-z]*|hys|duty\s*cyc?l?e?|duty\d*|pwm|pid|on\s*\/?\s*off|control|element\d*|heater|heating|heat)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    return v ? `${v} Heating Element`.slice(0, 40) : 'Heating Element';
  }
  // ---- The plain Panel types (OakBarn Brewery, 2026-12-21, his pick: "Plain Panel types"): an item the brewer put on Digital Output,
  // Digital Input, Analog Input or PWM Output comes in as that plain Device: what its name made the Importer guess (a pump, a valve, a
  // heater, a gas valve, a glycol chiller) is dropped, and its suggested name is made again with the plain type. Only when its Port fits
  for (const el of elements) {
    const g = generic?.[el.bru?.id]; if (!g || !GENERIC_TYPE[g] || !genericFits(g, el.bru?.portKind)) continue;
    for (const k of ['subtype', 'heatMethod', 'heatControls', 'gasBurner', 'gasValve', 'chillerBru', 'valveType', 'dualThrowChannel', 'imageOff', 'imageOn', 'imageOverlay', 'ipIn', 'ipOut', 'pumpModel', 'cover']) delete el[k];
    el.type = GENERIC_TYPE[g]; el.plainType = true;
    el.typeCode = defaultCode(el);
    if (names === 'skynet') {
      const dev = devices.find(d => d.name === el.device), tab = workspaces.find(w => w.name === el.workspace);
      taken.delete(el.name.toLowerCase());
      el.name = uniqueName(suggestName({ iface: dev?.id, port: String(el.channel), code: el.typeCode, type: el.type, label: el.label, tab: tab?.id }), isTaken, tab?.id);
      taken.add(el.name.toLowerCase());
    }
  }
  // ---- Fans, Contactors and Alarm Lights (Rule 6.63, OakBarn Brewery 2026-12-31): an output on one of those Importer pages comes in as that
  // Device, with its Skynet picture and Type ID; what its name made the Importer guess (a heater, a pump ...) is dropped, its name made again.
  // A Contactor keeps the heater it powers (the Skynet name of the heater picked, by its BruControl name); an Alarm Light what comes on with it
  const byBru = new Map(elements.filter(x => x.bru?.name).map(x => [x.bru.name, x]));
  for (const el of elements) {
    const o = ownTypes?.[el.bru?.id], sub = IMPORT_KIND_SUBTYPE[o?.kind];
    if (!sub || !(['digitalOut', 'pwmOut'].includes(el.type) || el.type in TYPE_METHOD)) continue;
    const keep = { tap: el.tap };
    for (const k of ['subtype', 'heatMethod', 'heatControls', 'gasBurner', 'gasValve', 'chillerBru', 'valveType', 'dualThrowChannel', 'imageOff', 'imageOn', 'imageOverlay', 'ipIn', 'ipOut', 'pumpModel', 'cover',
      'backpath', 'backpath_2', 'backpath_3', 'background', 'backpathsImported', 'setpoint', 'onOffset', 'onDelay', 'input']) delete el[k];
    if (el.type !== 'pwmOut') el.type = 'digitalOut';
    Object.assign(el, { ...OWN_LOOKS[sub], type: el.type });
    if (keep.tap === 'none') el.tap = 'none';
    if (sub === 'contactor') el.safetyKind = o.which === 'relay' ? 'relay' : 'contactor';
    if (sub === 'alarmLight') el.alarmSound = ALARM_SOUND_KEYS.includes(o.sound) ? o.sound : 'none';
    el.typeCode = OWN_CODES[sub];
    if (names === 'skynet') {
      const dev = devices.find(d => d.name === el.device), tab = workspaces.find(w => w.name === el.workspace);
      taken.delete(el.name.toLowerCase());
      el.name = uniqueName(suggestName({ iface: dev?.id, port: String(el.channel), code: el.typeCode, type: el.type, label: el.label, tab: tab?.id }), isTaken, tab?.id);
      taken.add(el.name.toLowerCase());
    }
  }
  // the heater a Contactor powers (picked on the Contactors page by its BruControl name): that heater names the Contactor as its Contactor or
  // Safety Relay, the same box as in its Properties (one Contactor may power several heaters)
  for (const el of elements) if (el.subtype === 'contactor' && ownTypes?.[el.bru?.id]?.feeds) { const h = byBru.get(ownTypes[el.bru.id].feeds); if (h && h !== el) h.safetyContactor = el.name; }
  // One Interface Port, one Device (Rule 6.1): anything else still sharing a port (for example a pump's on/off and its PWM speed)
  // is listed, so the brewer can pick which one to keep
  const byPort = new Map();
  for (const e of elements) if (e.device && e.channel !== undefined && e.type !== 'temperature') { const k = `${e.device} port ${e.channel}`; byPort.set(k, [...(byPort.get(k) ?? []), e.bru.name]); }
  // a Dual Throw second Port is taken by its Device too (Rule 6.22)
  for (const e of elements) if (e.device && e.dualThrowChannel !== undefined) { const k = `${e.device} port ${e.dualThrowChannel}`; byPort.set(k, [...(byPort.get(k) ?? []), `${e.bru.name} (Dual Throw)`]); }
  // Heat Hysteresis by what switches it (Rule 6.29): BruControl does not say what switches a heater, so each one starts as an Optical SSR,
  // and a heating Hysteresis Offset outside -0.5 to -3 °F is brought to the nearest end of that range and listed
  const hysFixed = [];
  for (const e of elements) {
    if (!heatHysProblem(e, elements.find(p => p.name === e.input))) continue;
    const r = heatHysRange(e, elements.find(p => p.name === e.input)), was = Number(e.onOffset);
    e.onOffset = -Math.min(r.max, Math.max(r.min, Math.abs(was)));
    hysFixed.push(`${e.name} (${was} is now ${e.onOffset} ${r.u})`);
  }
  if (hysFixed.length) notes.push(`${hysFixed.length} heating element(s) had a Hysteresis Offset outside what an Optical SSR (solid state relay) may use, -0.5 to -3 °F: ${hysFixed.join(', ')}. If a Contactor or Mechanical relay switches it, pick that in its Properties > Hardware Controller (On offset 1 to 5 °F, On delay at least 10 seconds).`);
  // Future Use: No Hardware Yet (PR 965 test run, item 6): every Device on a Port keeps the mark (inputs too, 2026-12-23)
  for (const el of elements) if (el.futureMark) { if (canFutureUse(el)) el.futureUse = true; delete el.futureMark; }
  // a Ferment Chiller with no probe of its own: the probe named for the chiller or the glycol (Abenaki's ChillerTemp). Every method (PR 965
  // test run, new item 8): with Hysteresis the chiller is run by it, with Direct or Duty Cycle it only shows the glycol temperature
  for (const c of elements.filter(x => x.subtype === 'fermChiller' && x.type === 'digitalOut' && !x.input)) {
    const picked = c.chillerProbeBru && elements.find(x => x.bru?.name === c.chillerProbeBru);      // the Glycol probe picked on the page (item 12)
    delete c.chillerProbeBru;
    if (picked) { c.input = picked.name; continue; }
    const pr = elements.find(x => (x.type === 'temperature' || (x.type === 'analogIn' && /temp|probe/i.test(`${x.bru?.name ?? ''}`))) && /chill|glycol/i.test(`${x.bru?.name ?? ''} ${x.label ?? ''}`));
    if (pr) c.input = pr.name;
  }
  if (chillersMade.length) notes.push(`${chillersMade.length} glycol chiller(s) came in as Skynet glycol chillers: ${chillersMade.join(', ')}. The Glycol Chillers page of the Importer picks how each one is controlled.`);
  if (gasMade.length) notes.push(`${gasMade.length} gas burner(s) came in as one Gas Burner Device each (DO@Valve_Sgas, its Igniter built in), run by the Method picked on the Importer's Gas Burners page (a PID or Deadband starts on Hysteresis: a gas valve is open or shut). Set its Igniter and Gas Valve Type in its Properties: ${gasMade.join(', ')}.`);
  if (fermMade.length) notes.push(`${fermMade.length} BruControl fermentor(s) had a heating and a cooling Hysteresis on the same probe. Each is now ONE Fermentor Control: one Setpoint, Heat below it and Cooling above it, never both On, with a Changeover wait and short-cycle protection: ${fermMade.join('; ')}. The two outputs keep their names and Ports; a Process turns the Fermentor Control On or Off (FV1 = on) instead of enabling them. Build each into its Fermentor with the Vessel Device Builder.`);
  const calMade = elements.filter(e => e.calibrations?.length);
  if (calMade.length) notes.push(`${calMade.length} reading(s) kept their BruControl calibrations, in the same order: ${calMade.map(e => e.name).join(', ')}. Check them in each one's Properties > Calibrations.`);
  if (smoothed.length) notes.push(`${smoothed.length} reading(s) kept BruControl's Avg Weight as their Smoothing %: ${smoothed.join(', ')}.`);
  if (primaryOnly.length) notes.push(`${primaryOnly.length} item(s) had BruControl's Show Secondary Value off, so their Data Display shows only the main value: ${primaryOnly.join(', ')}.`);
  if (bruLogging.length) notes.push(`BruControl logging was on for ${bruLogging.join(', ')}. Skynet's Diagnostic logging (Interface settings) is left off, because it writes every line to a file; turn it on while finding a problem, and use Board Talk (💬 on the Devices page) to see each line in plain words.`);
  if (emailed.length) notes.push(`${emailed.length} Alarm(s) had BruControl's Email Notification on and keep it: ${emailed.join(', ')}. Pick your mail server (Gmail, Outlook.com or any other) in Skynet's Settings > Sending codes; BruControl's own email settings are not copied.`);
  if (pwmCals.length) notes.push(`${pwmCals.length} PWM output(s) had BruControl calibrations that were not copied, because BruControl counts a PWM output 0-255 and Skynet counts it in %: ${pwmCals.join(', ')}. Use Measured volts in its Properties if it drives a DAC.`);
  const dual = elements.filter(e => e.dualThrowChannel !== undefined && !e.bru?.closePort);
  if (valvePairs.length) notes.push(`${valvePairs.length} valve(s) had an On and an Off Digital Out with the same name. Each is now ONE Motorized Valve whose Dual Throw second Port is its Close circuit; found by the names, so check each one: ${valvePairs.join('; ')}. A Process that turned an Off one On now turns its valve Off.`);
  if (thermistors.length) notes.push(`${thermistors.length} 10K thermistor(s) (Steinhart-Hart, then Kelvin to degrees) are now NTC Temperature Probes with their own A, B, C and pad resistor, so they read as before: ${thermistors.join(', ')}.`);
  if (dual.length) notes.push(`${dual.length} Digital Out(s) have a BruControl Dual Throw second Port, kept as Dual Throw: ${dual.map(e => `${e.name} (port ${e.channel}, second Port ${e.dualThrowChannel}, delay ${e.dualThrowDelay} ms)`).join('; ')}.`);
  const shared = [...byPort].filter(([, l]) => l.length > 1);
  if (shared.length) notes.push(`In Skynet one Interface Port has one Device. These ports still have more than one: ${shared.map(([k, l]) => `${k} (${l.join(', ')})`).join('; ')}. They work as they did in BruControl (the one turned on last wins); keep one of each, so each Port has one Device.`);
  // a name with a pump word and a valve word (2026-12-31): what each became, and why, so a wrong one is easy to put right on the Review page
  if (bothWords.length) notes.push(`${bothWords.length} item(s) have both Pump and Valve in their name; how each is used decided: ${bothWords.map(b => `${b.name} is a ${b.as === 'valve' ? 'Valve' : 'Pump'} (${b.why})`).join('; ')}.`);
  if (coolPumps.length) notes.push(`${coolPumps.length} pump(s) that BruControl ran by a temperature control are now ONE Cool / Warm Pump each (One Port, One Device), Type ID CPMP, with a Method (On/Off or Hysteresis) a Process or a click picks: ${coolPumps.map(e => e.name).join(', ')}.`);
  if (merged.some(m => !m.pump)) notes.push(`${merged.filter(m => !m.pump).length} heating element(s) had more than one BruControl control on the same port. Each is now ONE Heating Element whose heating method a Process or a click picks: ` +
    merged.filter(m => !m.pump).map(m => `${m.name} (${m.port}: ${m.controls.join(' or ')})`).join('; ') + '.');

  if (pumps) notes.push(`${pumps} pump(s) are now Skynet Pump Devices that follow the Pump Standard: the Skynet pump drawing at 150 x 150 with its inlet and outlet in the standard spots, so any Skynet pump can be swapped in later (Properties > Picture). BruControl's own pump pictures are kept in the file for the record.`);
  if (gauges.dial || gauges.lcd || gauges.bar) notes.push(`BruControl's gauges are drawings Skynet does not copy: ${[gauges.dial ? `${gauges.dial} round gauge(s) are now the Skynet Dial (an arc with a needle and the reading under it, with BruControl's lowest and highest numbers; set its Setpoint in Properties to color the reading blue, green or red)` : '', gauges.bar ? `${gauges.bar} bar gauge(s) are now the Skynet Bar (a straight bar that fills up to the reading)` : '', gauges.lcd ? `${gauges.lcd} digit gauge(s) now show LCD digits` : '', 'each keeps its lowest and highest numbers and tick marks, and gets the nearest Skynet color style'].filter(Boolean).join(', and ')}.`);
  if (names === 'skynet' && renames.length) notes.push(`${renames.length} item(s) got their Skynet name, for example ${renames.slice(0, 3).map(r => `"${r.from}" is now ${r.to}`).join(', ')}.`);
  if (names === 'bru') notes.push('You kept your BruControl names. The Skynet names are the better choice: each one can still be changed in its Properties.');
  const probes = elements.filter(e => e.type === 'temperature').length;
  if (probes) notes.push(`${probes} OneWire temperature probe(s) need their probe picked on the Devices page.`);
  const holders = graphics.filter(g => g.kind !== 'clone').length;
  if (globals.length) notes.push(`${globals.length} BruControl Global(s) are listed only, not imported: Globals will be dealt with in a later step.`);
  if (holders) notes.push(`${holders} item(s) are not imported yet and are a Placeholder on their Tab: ${Object.entries(byKind).map(([k, c]) => `${c} ${k}`).join(', ')}.`);

  // Label examples for the items page (OakBarn Brewery, 2026-11-08): a Heater, a Probe and a Valve all with the Label HLT, so three
  // different suggested names share one Label. Built from the user's own items (an HLT one first), or made-up samples when none is found.
  function labelExamples() {
    const hlt = e => /(^|[^a-z])hlt([^a-z]|$)|hot\s*liquor/i.test(`${e.label} ${e.bru?.name ?? ''}`);
    const pick = test => { const l = elements.filter(e => e.device && test(e)); return l.find(hlt) ?? l[0]; };
    const kinds = [
      ['Heater', e => e.subtype === 'element', { iface: 'MB', port: '25', code: 'H_Element', type: 'digitalOut' }],
      ['Temperature Probe', e => e.type === 'temperature' || (e.type === 'analogIn' && /temp|probe/i.test(`${e.label} ${e.bru?.name ?? ''}`)), { iface: 'MB', port: 'A0', code: '10KNTC', type: 'temperature' }],
      ['Drain Valve', e => /valve|vlv|mbv/i.test(`${e.label} ${e.bru?.name ?? ''}`), { iface: 'MB', port: '30', code: 'MBV', type: 'digitalOut' }]];
    // its Skynet Tab's ID, as the Importer's Skynet Tab column (2026-12-23): fermentation on the Fermentor Tab (FE), the rest on Brew House (BH)
    const devId = n => devices.find(d => d.name === n)?.id, skyTabId = e => /ferm|fv|glycol|tilt|hydrometer|lager|conical|chill/i.test(`${e.workspace ?? ''} ${e.bru?.name ?? ''} ${e.label ?? ''}`) ? 'FE' : 'BH';
    return kinds.map(([what, test, sample]) => {
      const e = pick(test);
      if (!e) return { what, sample: true, name: suggestName({ ...sample, label: 'HLT', tab: 'BR' }) };
      const port = e.type === 'temperature' && e.probeIndex ? oneWirePort(e.probeIndex, 1) : String(e.channel);
      return { what, sample: false, from: e.bru?.name || e.label, name: suggestName({ iface: devId(e.device), port, code: e.typeCode, type: e.type, label: 'HLT', tab: skyTabId(e) }) };
    });
  }
  const all = [...files.values()], missing = all.filter(f => !f.found);
  const count = k => all.filter(f => f.kind === k).length;
  if (all.length) notes.push(`${count('picture')} picture(s) and ${count('sound')} sound(s) are imported by their path. ` + (copy
    ? `They were copied (not moved) to media/${USER_PICTURES} and media/${USER_SOUNDS}; the originals stay where they were.`
    : 'The files stay where they were, so BruControl keeps working.') +
    (missing.length ? ` ${missing.length} are not on this computer (their path is kept): ${missing.slice(0, 5).map(f => f.from).join('; ')}${missing.length > 5 ? ' ...' : ''}` : ''));
  if (stockSwapped.size) notes.push(`${stockSwapped.size} BruControl stock picture(s) are not copied (they belong to BruControl); each now shows its Skynet backup picture. A Skynet Device or Widget is the better pick: ${[...stockSwapped.values()].map(x => `${x.from} -> ${x.to}`).join('; ')}.`);
  // the items the brewer left out (Import tick unticked on the Importer's pages, OakBarn Brewery markup 2026-12-15): not in the Schema,
  // but still listed on the pages (report) so they can be ticked again
  // an ESP32 board that already ran a Device on GPIO16 or GPIO17 in BruControl is a WROOM (OakBarn Brewery, 2026-12-17: "if they already are using
  // Ports 16 and 17 in BruControl can it not be assumed they are WROOM boards"): a WROVER module keeps those two for its extra memory (PSRAM)
  // and does not bring them out, so a Device there could not have worked. Marked module WROOM: the Panel gives it no GPIO16 / GPIO17 warning.
  for (const d of devices) if (d.board === 'esp32' && elements.some(e => e.device === d.name && !e.probeIndex
    && [e.channel, e.dualThrowChannel].some(c => c !== undefined && c !== null && WROVER_PINS.includes(String(c))))) d.module = ESP32_WROOM;
  for (const e of elements) delete e.bruActiveLow;      // only needed for the coolers above
  // TWO ITEMS WITH THE SAME NAME are a BruControl glitch (OakBarn Brewery, 2026-12-18: "If two items have the exact same name, we can
  // only import one. If they are layered on top of one another, then the top one get imported and the other gets flagged and a Dialog
  // need to appear to let the user sort it out. So we enforce the rule in Skynet before the import"): each group, top one first (Layer
  // Order = BruControl's Z Order, the first in the file is on top, Rule 1.29); stacked = all on one Tab, each one overlapping the top one
  const sameName = sameNameGroups(elements, { placed, scripts: scriptTexts });
  const skipIds = new Set(Array.isArray(skips) ? skips : []);
  const kept = skipIds.size ? elements.filter(x => !(x.bru?.id && skipIds.has(x.bru.id))) : elements;
  if (elements.length > kept.length) notes.push(`${elements.length - kept.length} item(s) were left out (Import unticked): ${elements.filter(x => !kept.includes(x)).map(x => x.bru?.name || x.name).slice(0, 20).join(', ')}${elements.length - kept.length > 20 ? ' ...' : ''}.`);
  return {
    leftOut: elements.filter(x => !kept.includes(x)),      // the items left out, so the Importer's pages still know their kind
    // the BruControl Elements and Scripts, carried as they are for a later step (OakBarn Brewery, 2026-12-14; lib/bruscripts.js)
    conv: { devices, workspaces, elements: kept, graphics, probes: [], autostart: [], scripts: [], media: all.map(f => f.path), mediaFiles: all.map(f => ({ kind: f.kind, from: f.from, to: f.path, found: f.found })), warnings: notes, bru: carryBru(cfg, { elements: kept, graphics, skip: skipIds, later: laterOf(elements.filter(x => !kept.includes(x))) }) },
    report: {
      names,
      // every item on a board port, for the page that lists them by Interface (OakBarn Brewery, 2026-11-08)
      portItems: elements.filter(e => e.device && e.type !== 'graph').map(e => ({ device: e.device, port: e.channel, type: e.type, subtype: e.subtype || '', bru: e.bru?.name || e.label || e.name,
        bruId: e.bru?.id || '', display: e.generic || (e.bru?.display ?? ''), label: e.label || '', noDisplay: !(e.generic || e.bru?.display),
        // a Heating Element made of several BruControl Elements on one Port: shown as HE, with their names (2026-12-15)
        portKind: e.bru?.portKind || '',
        ...(e.generic ? { generic: true, merged: (e.bru?.merged ?? []).map(m => m.name) } : {}), show: !e.hideName, name: e.name, tab: e.workspace,
        // likely not used (OakBarn Brewery, 2026-12-21: "If not used in a Script and likely not wired (if an onboard LED) so have Do Not
        // Import clicked with explanation not used"): no Script names it, and it is an on-board LED or was turned off in BruControl
        ...unusedOf(e, scriptTexts),
        // the heater or cooler of a Fermentor Control made above (heats and cools on one probe, 2026-12-16): its Primary Control is the Dead Band
        ...fermOf(e),
        // the parts of its suggested name around the Label, so the Importer page shows the name with any Label live
        pre: e.type === 'temperature' && e.probeIndex ? oneWireId(devices.find(d => d.name === e.device)?.id ?? '', oneWirePort(e.probeIndex, 1)) : [devices.find(d => d.name === e.device)?.id, String(e.channel), nameType(e.type, e.typeCode)].join('_'), tabId: workspaces.find(w => w.name === e.workspace)?.id ?? '' })),
      labelExamples: labelExamples(),
      // the BruControl Application Elements made Skynet Widgets, for the Widget pages (OakBarn Brewery, 2026-11-08); and what stays a
      // Placeholder because Skynet has no such Widget (an Inspector)
      appItems: appMade,
      sameName,
      // the imported Devices a Boolean Widget may be linked to (an ON / OFF state, Rule 1.20), by BruControl element ID
      linkable: elements.filter(x => x.bru?.id && canControl(x)).map(x => ({ key: x.bru.id, bru: x.bru?.name || x.label || x.name, label: x.label || '', name: x.name, tab: x.workspace })),
      appHolders: graphics.filter(g => g.placeholder && g.placeholder.bruType !== 'DeviceElement').map(g => ({ bru: g.placeholder.bruName, kind: g.placeholder.bruKind, tab: g.workspace, bruId: g.placeholder.bruId })),
      interfaces: devices.map(d => ({ name: d.name, id: d.id, items: elements.filter(e => e.device === d.name).length, board: d.board || '', ...(d.module ? { module: d.module } : {}),
        typeName: d.bru?.typeName || (d.board === 'esp32' ? 'ESP32' : BOARD_INFO[d.board]?.name ?? ''), enabled: d.enabled !== false,
        connection: connOf(d) !== 'serial' ? `TCP: ${d.host || '?'} Port: ${d.port}` : `Serial: ${d.port || '?'}`,
        // the Connection picked from BruControl's "TCP" and the board's choices, for the list on the Interfaces page (coordinator, 2026-12-24)
        link: connOf(d), links: d.board ? connChoices(d.board) : [] })),
      // a Tab with items (or a Clone) is always imported; one with none is imported only when ticked (Fritz, 2026-11-08). globals: how
      // many BruControl Globals were on it (listed only)
      tabs: workspaces.map(w => {
        const holders = graphics.filter(g => g.workspace === w.name && g.kind !== 'clone');
        const kinds = {};
        for (const g of holders) if (g.placeholder?.bruKind) kinds[g.placeholder.bruKind] = (kinds[g.placeholder.bruKind] ?? 0) + 1;
        return { name: w.name, id: w.id, items: elements.filter(e => e.workspace === w.name).length, placeholders: holders.length, kinds,
          always: elements.some(e => e.workspace === w.name) || graphics.some(g => g.workspace === w.name && g.kind === 'clone'),
          globals: globals.filter(g => g.tab === w.name).length };
      }),
      items: elements.filter(e => e.device).length, widgets: appMade.length, graphs: elements.filter(e => e.type === 'graph').length, placeholders: graphics.filter(g => g.kind !== 'clone').length, byKind, renames, heaters: merged, globals,
      media: { copy, pictures: count('picture'), sounds: count('sound'), found: all.length - missing.length, missing: missing.map(f => ({ kind: f.kind, from: f.from, path: f.path })) },
    },
  };
}

// Items with the same BruControl name (a BruControl glitch, 2026-12-18): groups of 2 or more, by name (any case, spaces at the ends
// ignored, as a Script finds them), each sorted top one first; stacked when all are on one Tab and each overlaps the top one, and then
// the top one is the one kept to start
// What a Script line does with a name (OakBarn Brewery, 2026-12-18: "Those things should help decide which to keep. The more info the
// user has here, the better"): every line that names it (comments left out), in plain words
// An item on a Port that is likely not used, so the Importer starts it on Do Not Import (2026-12-21, fixed rules, no AI): no Script names
// it (nor, for a Heating Element made of several, any of its parts), and it is an on-board LED (BoardLED, Onboard LED, LED_BUILTIN).
// { unused: 'led' } or nothing. One turned off in BruControl is NOT left out (OakBarn Brewery, 2026-12-21: "Were the Hydrometers displayed
// on a Worksheet? Also the Ambient Temperatures. Even hidden they could be set to view with the show all"): every Device is on a Tab,
// shown or hidden, so it can still be looked at
// An Emergency Off type of button (OakBarn Brewery, 2026-12-31, his MB_43_di_EmergencyOff_DINS: "just add it to be imported later like a
// script"): an input named for an emergency stop starts on Do Not Import and is carried in the file for the later import of the Workspaces and
// Scripts. Pressing it would not run Skynet's Emergency Off (Rule 6.41), and what his Script did with it is not translated
export const EOFF_WORDS = /emergency|e[ _-]?stop|estop/i;
export const isEoffButton = e => (e?.type === 'digitalIn' || e?.type === 'flowSwitch') && EOFF_WORDS.test(`${e?.bru?.name ?? ''} ${e?.bru?.display ?? ''} ${e?.label ?? ''}`);
function laterOf(leftOut) {
  const m = new Map();
  for (const e of leftOut) if (isEoffButton(e) && e.bru?.id) m.set(e.bru.id, { why: 'Emergency Off button: for the later import of the Workspaces and Scripts', device: e.device ?? '', port: String(e.channel ?? '') });
  return m;
}
export const BOARD_LED = /(?:on[ _-]?)?board[ _-]?led|led[ _-]?builtin|builtin[ _-]?led/i;
export function unusedOf(e, scripts = []) {
  if (isEoffButton(e)) return { unused: 'eoff' };      // even when a Script uses it: that Script comes later too
  const names = [e.bru?.name, ...(e.bru?.merged ?? []).map(m => m.name)].filter(Boolean);
  if (names.some(n => scriptUses(n, scripts).length)) return {};
  if (BOARD_LED.test(`${e.bru?.name ?? ''} ${e.bru?.display ?? ''}`)) return { unused: 'led' };
  return {};
}
export function scriptUses(name, scripts = []) {
  const n = String(name ?? '').trim(); if (!n) return [];
  const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hit = new RegExp(`"${esc}"|(^|[^\\w"])${esc}(?![\\w"])`, 'i');
  const out = [];
  for (const s of scripts) (s.text ?? '').split('\n').forEach((l, k) => {
    const line = l.trim(); if (!line || line.startsWith('//') || !hit.test(line.replace(/\/\/.*$/, ''))) return;
    const L = line.replace(/\/\/.*$/, '').toLowerCase();
    const does = /visibility\s*=\s*visible/.test(L) ? 'shows it' : /visibility\s*=\s*hidden/.test(L) ? 'hides it'
      : /active\s*=\s*(true|on)/.test(L) ? 'turns it on' : /active\s*=\s*(false|off)/.test(L) ? 'turns it off'
      : /enabled\s*=\s*(true|on)/.test(L) ? 'enables it' : /enabled\s*=\s*(false|off)/.test(L) ? 'disables it'
      : /^start\b/.test(L) ? 'starts it' : /^stop\b/.test(L) ? 'stops it' : /^wait\b/.test(L) ? 'waits on it'
      : new RegExp(`^("${esc.toLowerCase()}"|${esc.toLowerCase()})\\s+\\w+\\s*=`).test(L) ? 'sets it' : 'reads it';
    out.push({ script: s.name, line: k + 1, does, text: line.slice(0, 90) });
  });
  return out;
}
export function sameNameGroups(elements, { placed = [], scripts = [] } = {}) {
  const by = new Map();
  for (const e of elements ?? []) {
    const n = String(e.bru?.name ?? '').trim(); if (!n || !e.bru?.id) continue;
    const k = n.toLowerCase(); by.set(k, [...(by.get(k) ?? []), e]);
  }
  const over = (a, b) => a.x < b.x + (b.w ?? 0) && b.x < a.x + (a.w ?? 0) && a.y < b.y + (b.h ?? 0) && b.y < a.y + (a.h ?? 0);
  return [...by.values()].filter(g => g.length > 1).map(g => {
    const list = [...g].sort((a, b) => (a.layer ?? 0) - (b.layer ?? 0));
    const top = list[0], stacked = list.every(e => e.workspace === top.workspace && (e === top || over(e, top)));
    // what sits over each one on its Workspace (an Element earlier in the list = on top), and whether a Script ever shows that one
    const coverOf = e => placed.filter(o => o.tab === e.workspace && o.id !== e.bru.id && (o.layer ?? 0) < (e.layer ?? 0) && over(o, e))
      .map(o => ({ name: o.name, hidden: o.hidden, shownBy: scriptUses(o.name, scripts).filter(u => u.does === 'shows it').map(u => ({ script: u.script, line: u.line })) }));
    return { name: String(top.bru.name).trim(), stacked, keep: stacked ? top.bru.id : '', scripts: scriptUses(top.bru.name, scripts),
      items: list.map(e => ({ bruId: e.bru.id, label: e.label || '', display: e.bru?.display ?? '', tab: e.workspace ?? '', where: e.device ? `${e.device} ${e.probeIndex ? `1-Wire ${e.probeIndex}` : e.channel}` : 'Widget',
        type: e.type, x: e.x ?? 0, y: e.y ?? 0, layer: e.layer ?? 0,
        // what it was in BruControl (OakBarn Brewery, 2026-12-18: "Show the BruControl name and Workspace Name and Element Type as well
        // and then the Skynet Conversion")
        bruName: String(e.bru.name ?? ''), bruType: e.bru.elementType || (e.bru.graph ? 'ChartElement' : ''), portKind: e.bru.portKind || '', skynetName: e.name, hidden: e.visibility === 'hidden', coveredBy: coverOf(e),
        // an Alarm's sound: the file its File Index picks, by file name only (OakBarn Brewery, 2026-12-18: "basically make a sound ... The
        // fileindex1 is different")
        ...(Array.isArray(e.sounds) ? { fileIndex: e.fileIndex ?? 1, soundFile: String(e.sounds[(e.fileIndex ?? 1) - 1] || '').split(/[\\/]/).pop() } : {}) })) };
  });
}
