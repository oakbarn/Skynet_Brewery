// Semi_Widgets_Devices (Fritz, 2026-11-02, Skynet Rule 1.20): a class between a Widget and a Device. It lives only in the app
// like a Widget (no PLC port, Rule 1.2), but it has an on / off .state like a Device:
//   Manual Valve Widget   .state true = open; only a click on it changes it (Rule 5.15), so it never has a Device controlled
//   Switch                slides ON, slides OFF (a tap)
//   Push Button           ON only while held, OFF when let go (Rule 1.9)
//   Pulse Button          one 100 ms ON per tap (Rule 1.9)
//   LED                   a light that shows its .state; set by a Process or by its Device controlled (a tap does nothing); its
//                         Linked Device may also be a Boolean Widget that is not an LED, which it follows one way only
// Switch, Push Button, Pulse Button and LED have device_controlled (None to start). When it names a Device, the two follow each
// other like a Clone: the Switch slid ON turns the Device ON, and the Device turned OFF (on its own Tab, by a Process, by the
// Brain) slides the Switch OFF. Only a Device with an ON / OFF state can be picked: a digital output, pump or valve a Process can
// switch, or a heater control (Duty Cycle, Hysteresis, PID), which is ON while Enabled (Rule 7.9). Used by lib/store.js and the
// browser (public/app.js).
import { isProcessWidget } from './processwidget.js';
import { isGasBurner } from './flameout.js';
export const SEMI_CLASS = 'Semi_Widgets_Devices';
// element type -> what it is called, and how a tap works
export const SEMI_KINDS = {
  switch: { title: 'Switch', tap: 'toggle', look: 'switch', w: 110, h: 70, prefix: 'sw_' },
  pushButton: { title: 'Push Button', tap: 'hold', look: 'pushbutton', w: 100, h: 100, prefix: 'pb_' },
  pulseButton: { title: 'Pulse Button', tap: 'pulse', look: 'momentary', w: 100, h: 100, prefix: 'pl_' },
  led: { title: 'LED', tap: 'none', look: 'led', w: 80, h: 80, prefix: 'led_' },
};
export const SEMI_CONTROL_TYPES = Object.keys(SEMI_KINDS);       // the ones with device_controlled
export const hasDeviceControlled = el => SEMI_CONTROL_TYPES.includes(el?.type);
export const NONE = 'None';
export const PULSE_MS = 100;

const HEATER_CONTROLS = ['dutyCycle', 'hysteresis', 'pid', 'deadband'];
const manualDevice = el => el?.type === 'digitalOut' && el.subtype === 'valve' && el.valveType === 'manual';
// The attribute that is a Device's ON / OFF, or null when it has none a Semi_Widgets_Device may switch. A Manual valve Device is
// turned by hand (a Process waits for its Done, Rule 5.13), and an input is read from its board, so neither can be picked.
export function onOffProp(el) {
  if (!el) return null;
  if (el.type === 'digitalOut') return manualDevice(el) ? null : 'state';
  if (HEATER_CONTROLS.includes(el.type)) return 'enabled';
  return null;
}
export const canControl = el => !!onOffProp(el);
// The Devices a device_controlled dropdown offers, by name (None comes first in the dropdown)
export const controllableNames = elements => (elements ?? []).filter(canControl).map(e => e.name).sort((a, b) => a.localeCompare(b));
// An LED may also be linked to a Boolean Widget that is not an LED (OakBarn Brewery, 2026-12-20: "LED linked to a Device or a
// different Boolean Widget that is Not an LED Type"), a Process Widget (Process Switch) or a Process itself ("Can it tell if a Process is
// running?" "Yes"). An LED can't be tapped, so it only follows that one, one way: no loop. Never another LED and never itself. A Switch,
// Push Button or Pulse Button stays Device only. A Process Widget or a Process: the LED is ON while that Process runs (or waits).
export const widgetLinkable = (led, w) => led?.type === 'led' && !!w && w.name !== led.name && ((hasDeviceControlled(w) && w.type !== 'led') || isProcessWidget(w));
export const isWidgetLink = (el, target) => widgetLinkable(el, target);
// The Boolean Widgets an LED's Linked Device dropdown also offers, by name (Process Widgets with them: they are Process Switches)
export const linkableWidgetNames = (led, elements) => led?.type !== 'led' ? [] : (elements ?? []).filter(w => widgetLinkable(led, w)).map(e => e.name).sort((a, b) => a.localeCompare(b));
// An LED's dropdown groups (OakBarn Brewery, 2026-12-20: "None (Process Only) as the default and list all other Boolean Widgets, and
// devices with On Off and Gas Burners and Heating Elements"): [group, names]. processNames: every Process on the Brain.
export const LED_NONE = 'None (Process Only)';
export function ledLinkGroups(led, elements, processNames = []) {
  const els = elements ?? [], devs = els.filter(canControl), by = f => devs.filter(f).map(e => e.name).sort((a, b) => a.localeCompare(b));
  const heat = e => HEATER_CONTROLS.includes(e.type) || (e.type === 'digitalOut' && e.subtype === 'element' && !isGasBurner(e));
  const taken = new Set(els.map(e => e.name));
  return [
    ['Devices with ON / OFF', by(e => !heat(e) && !isGasBurner(e))],
    ['Heating Elements', by(heat)],
    ['Gas Burners', by(isGasBurner)],
    ['Boolean Widgets', linkableWidgetNames(led, els).filter(n => !isProcessWidget(els.find(e => e.name === n)))],
    ['Process Switches', linkableWidgetNames(led, els).filter(n => isProcessWidget(els.find(e => e.name === n)))],
    ['Processes', [...new Set(processNames ?? [])].filter(n => n && !taken.has(n)).sort((a, b) => a.localeCompare(b))],
  ].filter(([, ns]) => ns.length);
}
// What an LED linked to a Process Widget or a Process shows: the Process it watches, or '' (elements: the layout; procs: Process names)
export function ledProcessOf(led, byName, procs) {
  if (led?.type !== 'led') return '';
  const n = controlledName(led); if (!n) return '';
  const t = byName.get(n);
  if (t) return isProcessWidget(t) && t.name !== led.name ? String(t.process ?? '').trim() : '';
  return procs.has(n) ? n : '';
}
// Every LED that follows a Process (by a Process Widget or by name) and whether it should be ON now. list: lib/engine.js list()
export function ledProcessStates(elements, list) {
  const byName = new Map((elements ?? []).map(e => [e?.name, e])), procs = new Set((list ?? []).map(s => s.name));
  const running = new Set((list ?? []).filter(s => s?.state === 'running').map(s => s.name));
  const out = [];
  for (const el of elements ?? []) { const p = ledProcessOf(el, byName, procs); if (p) out.push([el.name, running.has(p)]); }
  return out;
}
// A Process got a new name: every LED linked to it by name follows. Returns how many.
export function followProcessRenameLed(elements, from, to) {
  let n = 0;
  const names = new Set((elements ?? []).map(e => e?.name));
  for (const el of elements ?? []) if (el?.type === 'led' && controlledName(el) === from && !names.has(from)) { el.deviceControlled = to; n++; }
  return n;
}
// "" / "None" / missing = None
export const controlledName = el => { const n = String(el?.deviceControlled ?? '').trim(); return n && n.toLowerCase() !== 'none' ? n : ''; };

// Checks the device_controlled of every Semi_Widgets_Device in a layout: a name that is not a Device with an ON / OFF state
// is an error (a Device deleted since is put back to None, with a note). Returns { errors, cleared }.
export function checkControlled(elements, processNames) {
  const procs = new Set(processNames ?? []);
  const byName = new Map((elements ?? []).map(e => [e?.name, e]));
  const errors = [], cleared = [];
  for (const el of elements ?? []) {
    if (!el || !('deviceControlled' in el)) continue;
    const n = controlledName(el);
    if (!hasDeviceControlled(el)) { delete el.deviceControlled; continue; }
    if (!n) { delete el.deviceControlled; continue; }
    const d = byName.get(n);
    if (!d && el.type === 'led' && procs.has(n)) continue;      // an LED following a Process
    if (!d) { cleared.push([el.name, n]); delete el.deviceControlled; continue; }
    if (widgetLinkable(el, d)) continue;
    if (el.type === 'led' && hasDeviceControlled(d)) { errors.push(`"${el.name}": an LED can't be linked to ${d.name === el.name ? 'itself' : `another LED ("${n}")`}`); continue; }
    if (!canControl(d)) errors.push(`"${el.name}": Device controlled "${n}" has no ON / OFF state a ${SEMI_KINDS[el.type].title} can switch`);
  }
  return { errors, cleared };
}

// ---- The Boolean Widgets (OakBarn Brewery, 2026-11-09: "Boolean Widgets would include sub classes: Switches, Sliders, LEDs and maybe
// others ... Think of it like a clone in the action but a Switch, slider or Led in appearance ... I like the subclass as it fits more":
// "a Slider Widget can Only be a Slider Widget"). Every ON / OFF Semi_Widgets_Device above is a Boolean Widget, and each sub-Widget is
// its own Widget, picked from Boolean ➕: its look is fixed when it is made and can't be changed in its Properties. With a Linked
// Device (device_controlled) any of them acts like a Clone of that Device. The Slider, Checkbox and Lighted Button work as a Switch
// (a tap turns it ON, another OFF), so inside they are a Switch with a boolStyle that is never changed; their own name letters (Rule
// 3.14) are in public/naming.js. [key, what it is called, its element type, a short tip]
export const BOOL_CLASS = 'Boolean Widget';
export const BOOL_STYLES = [
  ['switch', 'Switch', 'switch', 'A tap turns it ON, another tap turns it OFF.'],
  ['slider', 'Slider', 'switch', 'A sliding ON / OFF switch: the knob slides right and turns green for ON, left for OFF. A tap slides it.'],
  ['checkbox', 'Checkbox', 'switch', 'A tick box: ticked is ON. A tap ticks or unticks it.'],
  ['lighted', 'Lighted Button', 'switch', 'A button with a lamp that stays lit while ON. A tap turns it ON or OFF.'],
  ['pushButton', 'Push Button', 'pushButton', 'ON only while it is held down; OFF when let go.'],
  ['pulseButton', 'Pulse Button', 'pulseButton', 'Each tap gives one 100 ms ON.'],
  ['led', 'LED', 'led', 'A light that only shows ON or OFF. A tap does nothing.'],
];
const STYLE_BY_KEY = new Map(BOOL_STYLES.map(s => [s[0], s]));
// the Switch sub-Widgets drawn by Skynet (the plain Switch is the ON / OFF button it always was)
export const SWITCH_LOOKS = ['slider', 'checkbox', 'lighted'];
// which Boolean Widget it is: a Switch's own boolStyle, or its type ('' when it is not a Boolean Widget)
export function boolStyleOf(el) {
  if (!hasDeviceControlled(el)) return '';
  if (el.type === 'switch' && SWITCH_LOOKS.includes(el.boolStyle)) return el.boolStyle;
  return el.type;
}
export const boolStyleName = key => STYLE_BY_KEY.get(key)?.[1] ?? '';
export const boolStyleTip = key => STYLE_BY_KEY.get(key)?.[3] ?? '';
export const isBoolStyle = key => STYLE_BY_KEY.has(key);
// Makes a new element (an import) the Boolean Widget named by key: its element type and boolStyle. Only used when it is made.
export function setBoolStyle(el, key) {
  const s = STYLE_BY_KEY.get(key);
  if (!s || !el) return el;
  el.type = s[2];
  if (el.type === 'switch' && SWITCH_LOOKS.includes(key)) el.boolStyle = key; else delete el.boolStyle;
  if (el.type === 'led') el.look = 'indicator';
  return el;
}
