// Predictive text in the Process editor (Fritz, 2026-10-05; more on 2026-10-28).
//  - Typing a name lists matching names: ones already used above in this Process first, then Devices, Widgets,
//    Processes and Process words. A name also matches on any part of it after a _ (typing Pump finds MB_06_DO@Pump_Wort__HS).
//    Up / Down pick, Enter or Tab takes it, Esc closes. The best match is also shown in gray after the cursor
//    (at the end of a line), and the Right arrow takes it too.
//  - At the start of a line the commands come first, each with a short note of what it does.
//  - After a dot (my_Widget.) the list shows that item's attributes. As soon as the letters typed fit only one
//    attribute it is filled in by itself: my_Widget.b -> my_Widget.background =
//    (" = " only at the start of a line; in an if or wait just the attribute name).
//    Letters typed afterwards that spell the rest of the attribute are skipped, so typing it in full also works.
//  - After the word that comes first, the list fits it: start / stop / restart -> Processes (and timers, alarms ...),
//    play -> alarms and sound players, show tab -> Tab names, goto -> labels in this Process, new -> the kinds of variable.
//  - After = or == on something that is on/off (Pump_Red =, tm_Mash.visible ==) it offers true, false, on and off.
//  - Ctrl+Space (or the 💡 Suggest button, for phones) opens the list even before a letter is typed, with only what can
//    stand there: after if, wait, = or and, the variables, timers, gGlobals, Devices, Widgets and Processes.
//  - Picking a command or a name opens the list of what can come next, so a whole line can be made by picking:
//    if -> MB_06_DO@Pump_Wort__HS -> == (or .state, .visible ...) -> true. The line ends there, so Enter makes a new line;
//    Ctrl+Space then offers and / or to go on.
//  - Where a value goes, typing also lists the Skynet Constants that fit (skn_const_L_p_Gal; typing Gal finds every gallon one).
//  - After name.onoffset = (and a Fermentor's .heatoffset / .cooloffset) it offers (-) Heat and (+) Cool, the ones that fit the Device,
//    and puts the minus or plus in the line: the Offset's sign says where it turns On, Setpoint + Offset (Rule 6.19).
//  - Only names are ever offered: never a hidden key (Rule 3.10), and never a Clone, which is not used in Processes (Rule 4.4).
import { DEVICE_TYPES } from './colorize.js';
import { SKYNET_CONSTANTS, SKYNET_FUNCTIONS, showConstant } from './skconst.js';
import { SKN_GLOBALS } from './boilpoint.js';
import { BREW_TIMERS } from './brewtimers.js';
import { G_DECLARE } from './gkinds.js';
import { heatMethodKey, heatMethodCode } from './heatmethod.js';

export const COMMANDS = [
  ['if', 'test something'], ['elseif', 'another test'], ['else if', 'another test'], ['else', 'when no test fit'], ['endif', 'end of the if'],
  ['wait', 'until true, or a time'], ['sleep', 'pause, in ms'], ['delay', 'pause, in seconds'], ['goto', 'jump to a [label]'], ['goLine', 'jump to a line number'], ['step', 'start a step'],
  ['start', 'a Process or timer'], ['stop', 'a Process, timer or alarm'], ['restart', 'a Process from the top'], ['reset', 'a timer'],
  ['play', 'an alarm or sound'], ['print', 'to the console'], ['show tab', 'go to a Tab'], ['send_db', 'send to the database now'], ['send_db_group', 'send a database Group now, once'], ['start_db_group', 'start sending a database Group'], ['stop_db_group', 'stop sending a database Group'],
  ['new value', 'make a number'], ['new string', 'make a text'], ['new bool', 'make a true/false'], ['new time', 'make a time'], ['new datetime', 'make a date and time'],
  // gGlobals made in a Process (Fritz, 2026-11-06, Rule 1.24): picking one also fills in the start of the name (gV_ ...)
  ...Object.values(G_DECLARE).map(d => [`new ${d.long}`, `make a gGlobal: ${d.what}`]),
  ['lock_Equipment', 'lock the Equipment Profile'], ['unlock_Equipment', 'unlock the Equipment Profile'],
  ['ask', 'a pop-up, waits for Done'], ['close_all_valves', 'the Close all valves list'], ['open_all_valves', 'the Open all valves list'], ['all_pumps_off', 'every pump off'], ['all_heaters_off', 'every heater off'],
  ['import_recipe', 'a .bsmx or .xml file'], ['start_hop_alerts', 'hop alerts for the boil'], ['stop_hop_alerts', 'stop the hop alerts'], ['hop_alert', 'one hop alert: "Pre Boil", "Mash", "1st Wort", "Hop Stand High", "Fermentor" ...'],
  ['take_reading', 'a gravity read by hand (Refractometer or Glass), waits for it'],
  ['ask_recipe', 'no Recipe loaded: the No Recipe Found pop-up, waits for one'],
  ['pick_recipe', 'the New Brew Day pop-up: keep this Recipe or pick another, then goes on'],
  ['ask_mode', 'the Brew Day\'s first step: in Simulation, the blue Start in Real mode? pop-up; on the Real boards it goes straight on'],
  ['read_volume "preBoil"', 'asks one Brew Day volume as an empty box with Skynet\'s estimate beside it: strike, firstRun, secondRun, preBoil, postBoil, postChill, intoFerm, packaged ...'],
  ['brew_comment "hot"', 'asks a comment for the Brew Report ("hot" after the Hot Side, "cold" after kegging or bottling); it may be left empty'],
  ['ready_fermentor', 'the fermentor\'s Ready check at the end of the boil: one list with Done, and Done sets it Ready'],
  ['pick_fermentor', 'asks which Ready fermentor the wort goes into; it gets its own copy of the Fermentation Schedule'],
  ['fermentor_status "OG Sample"', 'sets the Status of the fermentor picked with pick_fermentor'],
  ['start_fermentor', 'starts the Process of the fermentor picked with pick_fermentor: its Fermentation Schedule begins'],
  ['set_fermentor_status "Fermentor_1"', 'asks the brewer for that fermentor\'s new Status, from one list of every Status'],
  ['ferment_schedule "Fermentor_1"', 'runs that fermentor\'s Fermentation Schedule by the clock, row after row'],
  ['set_manifold', 'a Manifold Set: set_manifold "HLT to Mash tun" (its valves in order; Manual ones by hand)'],
  ['move_probe', 'asks a person to move a Movable probe to one of its places: move_probe Mash_Probe, "Plate Chiller"'],
  ['calibrate_probe', 'calibrates a Temperature Probe in ice water, boiling water or beside a certified thermometer: calibrate_probe Mash_Probe, "both"'],
  ['check_equipment', 'the Equipment check: one blue list with one Done (Manual valves, pumps, chillers, hoses), once after the Recipe'],
  ['recipe_steps', 'the Recipe\'s own extra steps: recipe_steps "Boil", "start" (or "end")'],
  // the Transfer Profile (Rule 16.15): a row and the litres
  ['transfer', 'fill or move a volume: transfer "Tap Water to HLT", liters (a Transfer Profile row)'],
  ['wait_until', 'wait until a time of day: wait_until "05:30:00" (24 hour; tomorrow if it has passed today)'],
  ['transfer_time', 'run a transfer for a time: transfer_time "HLT to Mash tun", minutes (a Transfer Profile row; no volumes, no rate learned)'],
  ['wait_boil', 'until the Boil Probe reaches skn_Boil_Temp (wait_boil -1: 1 degree under)'],
  // Home Assistant on its own Pi, powered by a relay only on brew days (Rule 6.42, Help 252)
  ['ha_power_on', 'turns the Home Assistant Pi power relay On (Settings > MQTT and voice, Pi Auto Shutdown)'],
  ['wait_ha', 'waits until Home Assistant has started (wait_ha 5: up to 5 minutes)'],
  ['shutdown_ha', 'asks Home Assistant to shut down and waits until it is off'],
  ['ha_power_off', 'turns the Home Assistant Pi power relay Off (after shutdown_ha)'],
  // newSec (OakBarn Brewery, 2026-11-26, Rule 1.34): a Process variable with the seconds of a Timer, Time Widget or any time
  ['newSec', 'newSec vV_Seconds = a Timer, Time Widget or time: makes vV_Seconds the seconds'],
  // the Chiller Overlay (OakBarn Brewery, 2026-11-15, Rule 5.42): picking one opens the list of Chiller Templates, then of Vessels
  ['place_Chiller', 'draw a Chiller Template in a vessel, with its hoses'], ['remove_Chiller', 'take a placed chiller off again'],
];
// words that fit anywhere on a line, not only at its start
const ANYWHERE = [['true', ''], ['false', ''], ['now', 'date and time'], ['NULL', 'empty: no value'], ['and', ''], ['or', ''], ['not', '']];
const NEW_KINDS = [['value', 'a number'], ['string', 'a text'], ['bool', 'true or false'], ['time', '00:10:00'], ['datetime', 'date and time']];
// new gGlobalValue -> new gGlobalValue gV_ (the start of a gGlobal's name comes with its word, Rule 1.24)
const G_PREFIX = Object.fromEntries(Object.values(G_DECLARE).flatMap(d => [[d.long.toLowerCase(), d.prefix], [d.short.toLowerCase(), d.prefix]]));
const G_TEXT = Object.fromEntries(Object.values(G_DECLARE).map(d => [`new ${d.long}`, `new ${d.long} ${d.prefix}`]));
G_TEXT.place_Chiller = 'place_Chiller = '; G_TEXT.remove_Chiller = 'remove_Chiller = ';      // the = comes with it (Rule 5.42)
const ON_OFF = [['true', 'on'], ['false', 'off'], ['on', ''], ['off', '']];
const IDENT = /[A-Za-z_][A-Za-z0-9_~@°]*$/;
const IS_IDENT = /^[A-Za-z_][A-Za-z0-9_~@°]*$/;
// my_Process_Mash.running: true while it runs (read only)
const PROCESS_ATTRS = ['running'];
// which kinds of item each command works on (lib/engine.js)
const TARGETS = { start: ['timer', 'alarm', 'soundPlayer', 'videoWidget'], stop: ['timer', 'alarm', 'soundPlayer', 'videoWidget', 'stepper'], reset: ['timer', 'stepper'], restart: [] };

// the kind of each item, in the order a value list shows them
const GROUP = e => e.type === 'timer' ? [1, 'Timer'] : e.type === 'gGlobal' ? [2, 'gGlobal'] : DEVICE_TYPES.includes(e.type) ? [4, 'Device'] : [5, 'Widget'];

// how well a name fits the letters typed: 0 = it starts with them, 1 = a part of it after a _ does, -1 = not at all
export function fit(name, typed) {
  const n = name.toLowerCase(), t = typed.toLowerCase();
  if (n.startsWith(t)) return 0;
  return t.length >= 2 && n.split(/_+/).slice(1).some(part => part.startsWith(t)) ? 1 : -1;
}

// commands that take something after them: the pick ends in a space and the next list opens by itself
const TAKES = new Set(['take_reading', 'if', 'elseif', 'else if', 'wait', 'sleep', 'delay', 'goto', 'goline', 'step', 'start', 'stop', 'reset', 'play', 'print', 'show tab', 'send_db', 'send_db_group', 'start_db_group', 'stop_db_group',
  'new value', 'new string', 'new bool', 'new time', 'new datetime']);
const COMPARE = [['= ', 'is equal to'], ['== ', 'is equal to (the same as =)'], ['!= ', 'is not'], ['> ', 'more than'], ['< ', 'less than'], ['>= ', 'at least'], ['<= ', 'at most']];
const SET = [['= ', 'set it to'], ['+= ', 'add to it'], ['-= ', 'take from it'], ['++', 'add 1']];
const MATH = [['+ ', ''], ['- ', ''], ['* ', ''], ['/ ', '']];
const JOIN = [['and ', 'both must be true'], ['or ', 'one must be true']];
const NEW_RE = /^\s*(?:new|declare)\s+(\w+)\s+([A-Za-z_]\w*)/gim;

// what to offer for the line before the cursor (no DOM, so test/autofill.test.js can check it)
//   words = { elements: [{ name, type, main, attrs, bools }], processes: [...], tabs: [...] }, above = the text above the cursor,
//   all = the whole Process, forced = Ctrl+Space or the Suggest button (a list even with nothing typed).
//   Returns { list: [{ text, label?, hint, back? }], typed } (typed = the letters the picks replace; back = also the space
//   before them, for .value after "if Pump "), or null. A pick that ends in a space opens the next list.
export function suggest(line, words = {}, above = '', all = above, forced = false) {
  const W = words || {}, els = W.elements || [];
  const elOf = n => els.find(e => e.name === n);
  const isProc = n => (W.processes || []).includes(n);
  const declared = new Map([...all.matchAll(NEW_RE)].map(m => [m[2], m[1].toLowerCase()]));
  const quote = n => IS_IDENT.test(n) ? n : `"${n}"`;
  const q = (line.match(/"/g) || []).length % 2 === 1;
  const w = q ? /"([^"]*)$/.exec(line)[1] : (IDENT.exec(line)?.[0] ?? '');
  const pre = line.slice(0, line.length - w.length - (q ? 1 : 0));
  const inCond = /^\s*(if|elseif|else\s+if|wait)\b/i.test(pre);
  const seen = new Set(), first = [], second = [];
  const add = (text, hint, label, back) => {
    const l = label ?? text.trim();
    if (seen.has(text) || (w && l === w)) return;
    const f = fit(l, w); if (f < 0) return;
    seen.add(text); (f ? second : first).push({ text, hint, label: l === text ? undefined : l, ...(back ? { back } : {}) });
  };
  // a space on both sides of = == != < > <= >= += -= (Fritz, 2026-11-21: "if Pump =true" -> "if Pump = true")
  const opGap = /([^\s=!<>+\-]?)(==|!=|<=|>=|\+=|-=|=|<|>)$/.exec(pre);
  const spaced = it => !opGap || it.back ? it : opGap[1] ? { ...it, text: ' ' + opGap[2] + ' ' + it.text, label: it.label ?? it.text.trim(), back: opGap[2].length } : { ...it, text: ' ' + it.text, label: it.label ?? it.text.trim() };
  const done = () => { const list = [...first, ...second].map(spaced); return list.length ? { list, typed: q ? w.length + 1 : w.length } : null; };
  // in quotes the pick keeps its quotes; a name that needs quotes gets them
  const named = (n, hint) => q ? add(`"${n}"`, hint, n) : add(quote(n), hint, n);
  const command = (k, h) => add(G_TEXT[k] ?? (TAKES.has(k) ? k + ' ' : k), h, k);

  // what can come after a whole name: "if Pump " -> == != > < and .state .visible ...; "Pump " -> = += and .visible = ...
  function after(name, attr, before) {
    const el = elOf(name), proc = isProc(name);
    if (!el && !proc && !declared.has(name)) return null;
    const props = attr ? [] : el ? [...new Set([el.main, ...el.attrs].filter(Boolean))] : proc ? PROCESS_ATTRS : [];
    const pHint = p => p === el?.main ? 'the same as the name alone' : el?.bools?.includes(p) ? 'true or false' : p === 'method' && el?.methods ? 'how it is controlled: ' + el.methods.join(', ') : '';
    const out = [];
    const isValue = /\S/.test(before) && /(==|!=|<=|>=|<|>|=|\+|-|\*|\/|\bnot)\s*$/i.test(before);
    const lineStart = !/\S/.test(before);
    if (isValue) {
      if (!forced) return null;          // a space after a value: maybe the line is done, so no list until Ctrl+Space
      for (const [k, h] of inCond ? JOIN : MATH) out.push({ text: k, hint: h });
      for (const p of props) out.push({ text: '.' + p, hint: pHint(p), back: 1 });
    } else if (inCond) {
      for (const [k, h] of COMPARE) out.push({ text: k, hint: h });
      for (const p of props) out.push({ text: '.' + p + ' ', hint: pHint(p), back: 1 });
    } else if (lineStart) {
      if (!proc) for (const [k, h] of SET) out.push({ text: k, hint: h });
      if (!proc) for (const p of props) out.push({ text: '.' + p + ' = ', label: '.' + p, hint: pHint(p), back: 1 });
      // the short way to switch its method (Fritz, 2026-11-07: "MB_25_DO@H_Element_HLT_BR.HYS or MB_25_DO@H_Element_HLT_BR.DutyC", Rule 6.19)
      if (el?.methods && !attr) for (const m of el.methods) out.push({ text: '.' + heatMethodCode(heatMethodKey(m)), hint: `switch it to ${m} (the same as .method = "${m}")`, back: 1 });
    } else return null;
    return out;
  }
  // Ctrl+Space right after a value in an if or a wait (if Pump == true): and / or
  if (forced && inCond && !q && /(==|!=|<=|>=|<|>|=)\s*([^\s=!<>]+)$/.test(line) && (!w || /^(true|false|on|off|now)$/i.test(w) || elOf(w) || declared.has(w)))
    return { list: JOIN.map(([text, hint]) => ({ text: ' ' + text, hint })), typed: 0 };
  // Ctrl+Space right after a whole name ("if Pump" with no space yet): the same list, a space put in front where needed
  if (forced && w && !q) {
    const nx = after(w, null, pre);
    if (nx) return { list: nx.map(i => i.back ? { ...i, back: 0 } : { ...i, text: ' ' + i.text }), typed: 0 };
  }
  if (!w && !q) {
    const prev = /(?:"([^"\n]+)"|([A-Za-z_][\w~@]*))(?:\.([A-Za-z_]\w*))?\s+$/.exec(pre);
    const nx = prev && !/^\s*(start|stop|restart|reset|play|show|goto|new|print|log|sleep|step)\b/i.test(pre) && after(prev[1] ?? prev[2], prev[3], pre.slice(0, prev.index));
    if (nx) return { list: nx, typed: 0 };
    // after true / false / a number / a text in an if or a wait: and, or
    if (forced && inCond && /(\btrue|\bfalse|\bon|\boff|\bnow|\d|")\s+$/i.test(pre) && !/(==|!=|<=|>=|<|>|=)\s*$/.test(pre)) return { list: JOIN.map(([text, hint]) => ({ text, hint })), typed: 0 };
  }

  // place_Chiller = (a Chiller Template), (a Vessel: the Brew Kettle first) and remove_Chiller = (a Vessel) (Rule 5.42)
  const chl = /^\s*(place_chiller|remove_chiller)\s*=\s*(?:([^,\n]*?)\s*,\s*)?$/i.exec(pre);
  if (chl && !q) {
    const place = chl[1].toLowerCase() === 'place_chiller';
    if (place && chl[2] === undefined) { for (const t of W.chillers || []) add(t + ', ', 'Chiller Template', t); return done(); }
    (W.vessels || []).forEach((v, i) => add(v, i === 0 ? 'Vessel (the Brew Kettle comes first)' : 'Vessel'));
    return done();
  }
  // new gGlobalValue (or new gV) typed by hand: the start of the name, gV_
  const gw = /^\s*(?:new|declare)\s+(\w+)\s+$/i.exec(pre)?.[1].toLowerCase();
  if (gw && G_PREFIX[gw] && !q) { add(G_PREFIX[gw], 'a gGlobal name starts with this'); return done(); }
  // after the word that comes first (declare is the same as new)
  const cmd = /^\s*(start|stop|restart|reset|play|show(?:\s+tab|\s+workspace)?|goto|new|declare)\s+$/i.exec(pre)?.[1].toLowerCase().replace(/\s+/g, ' ').replace('declare', 'new');
  if (cmd === 'new') {
    if (!q) for (const [k, h] of NEW_KINDS) add(k + ' ', h, k);
    if (!q) for (const d of Object.values(G_DECLARE)) { add(`${d.long} ${d.prefix}`, `a gGlobal: ${d.what}`, d.long); add(`${d.short} ${d.prefix}`, `short for ${d.long}`, d.short); }
    return done();
  }
  if (cmd === 'goto') { for (const m of all.matchAll(/^\s*\[([^\]\n]+)\]/gm)) add(m[1], 'label'); return done(); }
  if (cmd?.startsWith('show')) { for (const t of W.tabs || []) named(t, 'Tab'); return done(); }
  if (cmd === 'play') { for (const e of els) if (e.type === 'alarm' || e.type === 'soundPlayer') named(e.name, e.type); return done(); }
  if (cmd) {
    if (cmd !== 'reset') for (const n of W.processes || []) named(n, 'Process');
    for (const e of els) if (TARGETS[cmd].includes(e.type)) named(e.name, e.type);
    return done();
  }
  if (q) {
    for (const e of els) add(e.name, e.type);
    for (const n of W.processes || []) add(n, 'Process');
    return w || forced ? done() : null;
  }

  // after = or == : true / false for something that is on or off
  const op = /(?:"([^"\n]+)"|([A-Za-z_][\w~@]*))(?:\.([A-Za-z_]\w*))?\s*(?:==|!=|=)\s*$/.exec(pre);
  if (op) {
    const el = elOf(op[1] ?? op[2]); let attr = (op[3] ?? '').toLowerCase();
    if (el && attr === el.main) attr = '';
    if (el?.bools?.includes(attr) || declared.get(op[1] ?? op[2]) === 'bool') for (const [k, h] of ON_OFF) add(k, h);
    // name.onoffset = : (-) Heat and (+) Cool (OakBarn Brewery, 2026-11-10, Rule 6.19)
    if (el?.signs?.[attr]) { for (const s of el.signs[attr]) add(s, s === '-' ? 'Heat: On below the Setpoint' : 'Cool: On above the Setpoint', s === '-' ? '(-) Heat' : '(+) Cool'); if (!w) return done(); }
    // name.method = : the ways this Device can be controlled (Rule 6.19), for example "PID" or "Duty Cycle" on a Heating Element
    if (attr === 'method' && el?.methods) { for (const m of el.methods) add(`"${m}"`, 'method of control', m); if (!w) return done(); }
    // Hose_1.connect = : the Quick Disconnects, Vessels and IPs on the hose's Tab (Rule 5.34)
    if (attr === 'connect' && el?.connect) { for (const [n, h] of el.connect) add(quote(n), h, n); if (!w) return done(); }
    if (!w && !forced) return done();
  }
  if (!w && !forced) return null;

  const atStart = /^\s*$/.test(pre);
  if (atStart) {
    for (const [k, h] of COMMANDS) command(k, h);
    // names used above in this Process come next (the ones nearest the cursor first)
    for (const m of [...above.slice(0, above.length - w.length).matchAll(/[A-Za-z_][A-Za-z0-9_~@°]*/g)].reverse()) {
      if (COMMANDS.some(([k]) => k.toLowerCase() === m[0].toLowerCase()) || ANYWHERE.some(([k]) => k === m[0].toLowerCase())) continue;
      if (elOf(m[0]) || declared.has(m[0]) || isProc(m[0])) add(m[0] + ' ', 'used above', m[0]);
    }
  } else {
    // a value: in an if, a wait, after = or an operator. Only what can stand there, in this order (Fritz, 2026-10-28):
    // variables made in this Process, timers, gGlobals, Devices, Widgets, Processes, then true / false / now / not
    for (const [n, k] of declared) add(n + (/(==|!=|<=|>=|<|>|=|\+|-|\*|\/)\s*$/.test(pre) ? '' : ' '), /^g[vstdb]_/i.test(n) ? 'gGlobal' : `variable (${k})`, n);
  }
  // a name the line goes on after (if Pump ...) ends in a space and opens the next list; a value after = or == ends the line
  const isRhs = /(==|!=|<=|>=|<|>|=|\+|-|\*|\/)\s*$/.test(pre);
  const nsp = isRhs ? '' : ' ';
  const ranked = [...els].sort((a, b) => GROUP(a)[0] - GROUP(b)[0] || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));     // each kind A to Z
  for (const e of ranked) add(e.name + nsp, GROUP(e)[0] < 4 ? GROUP(e)[1] : `${GROUP(e)[1]} (${e.type})`, e.name);     // gGlobal, not gGlobal (gGlobal)
  for (const n of W.processes || []) add(n + nsp, 'Process', n);
  // Skynet Constants (skn_const_L_p_Gal ...) where a value goes, once a letter is typed (all of them would fill the list)
  if (!atStart && w) for (const [n, v, , , label] of SKYNET_CONSTANTS) add(n + nsp, `Skynet Constant ${showConstant(v)}, ${label}`, n);     // skn_const_L_p_Gal: Liters per Gallon
  if (!atStart && w.length >= 2) for (const [n, , what] of SKYNET_FUNCTIONS) add(n + '(', `Skynet temperature: ${what}`, n);      // toF( toC(
  // Skynet internal Globals (skn_Boil_Temp ...: ☰ Menu > Default settings > Boil temperature, Rule 1.18), read only, where a value goes
  if (!atStart && w) for (const [n, what] of SKN_GLOBALS) add(n + nsp, `Skynet internal Global, read only: ${what}`, n);
  // the Skynet Brew Timers (Rule 2.68): after start, stop, reset and where a value goes (never at the start of a line, like the other Skynet names)
  if (!atStart && w) for (const [n, , what] of BREW_TIMERS) add(n + nsp, `Skynet Brew Timer: ${what}`, n);
  // and / or only after a value (if Pump == true an...)
  const afterValue = /\S\s+$/.test(pre) && !/(==|!=|<=|>=|<|>|=|\+|-|\*|\/|\(|\bif|\belseif|\bwait|\bnot|\band|\bor)\s*$/i.test(pre);
  if (!atStart) for (const [k, h] of ANYWHERE) if (afterValue || !['and', 'or'].includes(k)) add(['and', 'or', 'not'].includes(k) ? k + ' ' : k, h, k);
  // a one-line if: if (X > 3) Pump = true. After the ) a command can come
  if (!atStart && /\)\s*$/.test(pre)) for (const [k, h] of COMMANDS) if (!k.includes(' ')) command(k, h);
  return done();
}

// the attributes offered after a dot (Pump.st -> state): the main value first, then the others A to Z.
// Typing after the dot narrows them by their first letters (.h -> hidden, height; .he -> height).
export function attrsAfterDot(name, words, declared = new Set()) {
  if (declared.has(name)) return ['precision'];
  const el = words?.elements?.find(e => e.name === name);
  if (el) return [...new Set([el.main, ...(el.attrs || [])].filter(Boolean))];
  return words?.processes?.includes(name) ? PROCESS_ATTRS : null;
}

// on() = the Predictive text switch: when it is off nothing pops up by itself, but Ctrl+Space and 💡 Suggest still work
export function attachAutofill(ta, box, words, on = () => true) {
  let items = [], sel = 0, ctx = null, skip = null, busy = false;
  const ghost = document.createElement('div');
  ghost.className = 'afGhost hidden'; ghost.setAttribute('aria-hidden', 'true');
  box.after(ghost);

  const close = () => { box.classList.add('hidden'); ghost.classList.add('hidden'); items = []; ctx = null; };
  const lineBefore = () => { const v = ta.value, p = ta.selectionStart; return v.slice(v.lastIndexOf('\n', p - 1) + 1, p); };
  const atLineEnd = () => { const c = ta.value[ta.selectionEnd]; return ta.selectionStart === ta.selectionEnd && (c === undefined || c === '\n' || c === '\r'); };
  const declared = () => new Set([...ta.value.matchAll(/^\s*(?:new|declare)\s+(?!gglobal|g[vstdb]\s)\w+\s+(?!g[VSTDB]_)([A-Za-z_]\w*)/gim)].map(m => m[1]));

  function insert(from, text) {
    const p = ta.selectionStart;
    ta.setSelectionRange(from, p);
    busy = true;
    try {
      if (!document.execCommand('insertText', false, text)) {      // keeps Undo working where the browser allows it
        ta.value = ta.value.slice(0, from) + text + ta.value.slice(p);
        ta.setSelectionRange(from + text.length, from + text.length);
        ta.dispatchEvent(new Event('input'));                      // the editor marks the Process as not saved
      }
    } finally { busy = false; }
  }

  const attrsFor = name => attrsAfterDot(name, words(), declared());

  // where the cursor is, in pixels inside the editor
  function caret() {
    const cs = getComputedStyle(ta), lh = parseFloat(cs.lineHeight) || 19.5;
    const before = ta.value.slice(0, ta.selectionStart).split('\n');
    const col = before[before.length - 1].replace(/\t/g, '    ').length;
    const cw = (caret.cw ??= (() => { const c = document.createElement('canvas').getContext('2d'); c.font = cs.font; return c.measureText('0000000000').width / 10; })());
    // the editor box, measured from the list's own frame (the line numbers sit to its left)
    const r = ta.getBoundingClientRect(), f = box.offsetParent?.getBoundingClientRect() ?? { top: 0, left: 0 };
    const x0 = r.left - f.left + ta.clientLeft, y0 = r.top - f.top + ta.clientTop;
    const top = y0 + parseFloat(cs.paddingTop) + (before.length - 1) * lh - ta.scrollTop;
    const left = x0 + parseFloat(cs.paddingLeft) + col * cw - ta.scrollLeft;
    return { top, left, lh, font: cs.font, x0, y0 };
  }

  function place() {
    const { top: t, left, lh, x0, y0 } = caret(), top = t + lh + 2;
    const hgt = box.offsetHeight || 120, bottom = y0 + ta.clientHeight;
    box.style.top = (top + hgt > bottom ? Math.max(0, top - lh - hgt - 4) : top) + 'px';     // above the line when there is no room below
    box.style.left = Math.max(0, Math.min(left, x0 + ta.clientWidth - 220)) + 'px';
  }

  // the rest of the best pick, in gray after the cursor (only at the end of a line, so it covers nothing)
  function paintGhost() {
    const it = items[sel], typed = ctx?.typed ?? '';
    const rest = it && !it.back && atLineEnd() && it.text.toLowerCase().startsWith(typed.toLowerCase()) ? it.text.slice(typed.length) : '';
    if (!rest) { ghost.classList.add('hidden'); return; }
    const { top, left, font } = caret();
    ghost.textContent = rest; ghost.style.font = font;
    ghost.style.top = top + 'px'; ghost.style.left = left + 'px';
    ghost.classList.remove('hidden');
  }

  function show(list, from, kind) {
    items = list.slice(0, 40); sel = 0; ctx = { from, kind, typed: ta.value.slice(from, ta.selectionStart) };
    if (!items.length) return close();
    box.innerHTML = '';
    items.forEach((it, i) => {
      const li = document.createElement('li');
      li.textContent = (it.label ?? it.text).trim();
      if (it.hint) { const s = document.createElement('span'); s.className = 'muted'; s.textContent = '  ' + it.hint; li.append(s); }
      if (i === sel) li.className = 'sel';
      li.onmousedown = ev => { ev.preventDefault(); sel = i; accept(); };
      box.append(li);
    });
    box.classList.remove('hidden');
    place(); paintGhost();
  }

  function accept() {
    const it = items[sel]; if (!it || !ctx) return;
    const { from } = ctx; close();
    insert(from - (it.back ?? 0), it.text);
    // a pick that ends in a space: the list of what can come next opens by itself
    if (it.text.endsWith(' ')) update(true);
  }

  function update(forced = false) {
    if (ta.readOnly) return close();
    const line = lineBefore(), p = ta.selectionStart;
    if (/^\s*(\/\/|#|')/.test(line)) return close();
    // after a dot: attributes
    const dot = /(?:"([^"\n]+)"|([A-Za-z_][\w~@]*))\.([A-Za-z_]*)$/.exec(line);
    // with Predictive text off only .x and .y are filled in (x_hPosition, y_vPosition: Fritz, 2026-10-28)
    const live = forced || on();
    if (!live && !(dot && /^[xy]$/i.test(dot[3]))) return close();
    if (dot) {
      const name = dot[1] ?? dot[2], typed = dot[3].toLowerCase(), attrs = attrsFor(name);
      if (!attrs) return close();
      const hits = attrs.filter(a => a.toLowerCase().startsWith(typed));
      if (!live && !(typed && hits.length === 1)) return close();
      const atStart = attrs !== PROCESS_ATTRS && /^\s*$/.test(line.slice(0, dot.index));     // a Process's attributes are read only: no " = "
      // in an if or a wait the line goes on: if gG_Tulip.visible -> = == != ... -> true (lib/engine.js reads a single = there as ==)
      const inCond = /^\s*(if|elseif|else\s+if|wait)\b/i.test(line);
      const tail = atStart ? ' = ' : inCond ? ' ' : '';
      if (typed && hits.length === 1) {                       // only one fits: fill it in now
        close();
        insert(p - typed.length, hits[0] + tail);
        skip = { pos: ta.selectionStart, rest: hits[0].slice(typed.length) + tail };
        if (inCond && live) update(true);                     // and show what can come next
        return;
      }
      const el = words()?.elements?.find(e => e.name === name);
      const hint = a => a === el?.main ? 'the same as the name alone' : el?.bools?.includes(a) ? 'true or false' : '';
      return show(hits.map(a => ({ text: a + tail, label: a, hint: hint(a) })), p - typed.length, 'attr');
    }
    const s = suggest(line, words(), ta.value.slice(0, p), ta.value, forced);
    if (!s) return close();
    show(s.list, p - s.typed, 'name');
  }

  ta.addEventListener('keydown', ev => {
    // letters that spell the rest of an attribute filled in by itself are skipped
    if (skip && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey) {
      if (ta.selectionStart === skip.pos && ta.selectionEnd === skip.pos && skip.rest && ev.key.toLowerCase() === skip.rest[0].toLowerCase()) {
        ev.preventDefault();
        skip.rest = skip.rest.slice(1);
        if (!skip.rest) skip = null;
        return;
      }
      skip = null;
    }
    // Ctrl+Space: show what can go here, even with nothing typed yet
    if (ev.ctrlKey && (ev.code === 'Space' || ev.key === ' ')) { ev.preventDefault(); ev.stopImmediatePropagation(); update(true); return; }
    if (box.classList.contains('hidden')) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      sel = (sel + (ev.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      [...box.children].forEach((li, i) => li.classList.toggle('sel', i === sel));
      box.children[sel]?.scrollIntoView({ block: 'nearest' });
      paintGhost();
    } else if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); ev.stopImmediatePropagation(); accept(); }
    else if (ev.key === 'ArrowRight' && !ghost.classList.contains('hidden') && !ev.shiftKey) { ev.preventDefault(); ev.stopImmediatePropagation(); accept(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); close(); }
  }, true);
  ta.addEventListener('input', ev => { if (!busy && ev.inputType) update(); });   // typed or deleted (not our own inserts)
  ta.addEventListener('blur', () => setTimeout(close, 150));
  ta.addEventListener('scroll', close);
  ta.addEventListener('click', close);
  return { open: () => { ta.focus(); update(true); } };
}
