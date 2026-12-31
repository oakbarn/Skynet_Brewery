// What each On / Off Port runs (OakBarn Brewery, 2026-12-31): "For a light with a siren or horn, could pick Both Light and Siren or Light and
// Horn Or just Light. A Horn or Siren Ticked by itself is only that"; his RIMS Contactor and Little Mac Ignitor had no column (Rule 6.63)
import assert from 'node:assert/strict';
import { ONOFF_KINDS, kindHas, kindOfTicks, ticksOff, kindGuesses, onOffLook, importPortsClean, importSuggested, matchChoices } from '../public/importports.js';
import { OWN_LOOKS } from '../public/owntypes.js';
import { readFileSync } from 'node:fs';

const cols = ONOFF_KINDS.map(([k]) => k);
assert.ok(cols.includes('contactor') && cols.includes('igniter'), 'Contactor or Safety Relay and Igniter have their own columns');
assert.equal(ONOFF_KINDS.find(([k]) => k === 'contactor')[1], 'Contactor or Safety Relay');
// the Ticks of one row
assert.deepEqual(ticksOff('siren', ['light', 'siren']), [], 'Siren keeps the Light');
assert.deepEqual(ticksOff('horn', ['light', 'siren', 'horn']), ['siren'], 'never both Siren and Horn');
assert.deepEqual(ticksOff('light', ['light', 'horn']), [], 'Light keeps the Horn');
assert.deepEqual(ticksOff('pump', ['light', 'siren', 'pump']), ['light', 'siren'], 'any other Tick: one per row');
assert.deepEqual(ticksOff('siren', ['pump', 'siren']), ['pump']);
assert.equal(kindOfTicks(['siren', 'light']), 'light+siren');
assert.equal(kindOfTicks(['light', 'horn']), 'light+horn');
assert.equal(kindOfTicks(['siren']), 'siren', 'a Siren ticked alone is only that');
assert.equal(kindOfTicks([]), '');
assert.ok(kindHas('light+horn', 'light') && kindHas('light+horn', 'horn') && !kindHas('light+horn', 'siren') && !kindHas(undefined, 'light'));
// kept on the answers
const items = [
  { key: 'B|28', name: 'MB_28_do_ManualAlarm_B1', display: '', type: 'digitalOut', port: '28', iface: 'B', also: [] },
  { key: 'B|29', name: 'MB_29_do_Beacon', display: '', type: 'digitalOut', subtype: 'alarmLight', sound: 'extSiren', port: '29', iface: 'B', also: [] },
  { key: 'B|14', name: 'MB_14_do_RIMs_Contactor_Heat', display: '', type: 'digitalOut', port: '14', iface: 'B', also: [] },
  { key: 'B|22', name: 'MB_22_do_LittleMacIgnitor_Wo1', display: '', type: 'digitalOut', port: '22', iface: 'B', also: [] },
  { key: 'B|30', name: 'MB_30_do_Stack', display: '', type: 'digitalOut', subtype: 'alarmLight', sound: 'intHorn', port: '30', iface: 'B', also: [] },
  { key: 'B|31', name: 'MB_31_do_Exhaust', display: '', type: 'digitalOut', subtype: 'fan', port: '31', iface: 'B', also: [] },
];
const c = importPortsClean({ file: 'f', items, picks: {}, roles: {}, kinds: { 'B|28': 'light+siren', 'B|29': 'light+horn', 'B|14': 'contactor', 'B|22': 'siren+horn' } });
assert.deepEqual(c.kinds, { 'B|28': 'light+siren', 'B|29': 'light+horn', 'B|14': 'contactor' }, 'Light with Siren or Horn is kept; Siren with Horn is not a choice');
// the Importer's own pages carry over, so he is not asked twice
assert.deepEqual(kindGuesses(items), { 'B|28': 'light', 'B|29': 'light+siren', 'B|14': 'contactor', 'B|22': 'igniter', 'B|30': 'light+horn', 'B|31': 'fan' });
// the Device each Tick makes
const el = x => ({ name: 'MB_28', type: 'digitalOut', device: 'B', channel: '28', label: 'Manual Alarm', bru: { name: 'MB_28_do_ManualAlarm_B1' }, typeCode: 'DO', ...x });
let e = onOffLook(el(), 'light+siren');
assert.equal(e.subtype, 'alarmLight'); assert.equal(e.alarmSound, 'intSiren', 'Light and Siren: an Alarm Light on Integral Siren'); assert.equal(e.typeCode, 'ALight'); assert.equal(e.imageOn, OWN_LOOKS.alarmLight.imageOn);
assert.equal(onOffLook(el(), 'light+horn').alarmSound, 'intHorn');
assert.equal(onOffLook(el({ ...OWN_LOOKS.alarmLight, alarmSound: 'extHorn' }), 'light+horn').alarmSound, 'extHorn', 'an External one the Importer set is kept');
assert.equal(onOffLook(el({ ...OWN_LOOKS.alarmLight, alarmSound: 'extSiren' }), 'light+horn').alarmSound, 'intHorn', 'ticked Horn: a Horn');
e = onOffLook(el(), 'light'); assert.equal(e.subtype, 'alarmLight'); assert.equal(e.alarmSound, 'none', 'Light alone named for an alarm: Alarm Light, Light Only');
e = onOffLook(el({ label: 'Panel Lamp', bru: { name: 'MB_28_do_PanelLamp' } }), 'light'); assert.equal(e.subtype, undefined, 'a plain light stays plain'); assert.equal(e.typeCode, 'Light');
e = onOffLook(el({ ...OWN_LOOKS.alarmLight, alarmSound: 'intSiren' }), 'siren'); assert.equal(e.subtype, undefined, 'a Siren ticked alone is only a Siren'); assert.equal(e.alarmSound, undefined); assert.equal(e.typeCode, 'Siren'); assert.equal(e.imageOn, undefined);
e = onOffLook(el({ label: 'RIMS Contactor' }), 'contactor'); assert.equal(e.subtype, 'contactor'); assert.equal(e.safetyKind, 'contactor'); assert.equal(e.typeCode, 'Cntctr');
e = onOffLook(el({ ...OWN_LOOKS.contactor, safetyKind: 'relay' }), 'contactor'); assert.equal(e.safetyKind, 'relay', 'a Safety Relay the Importer set is kept');
e = onOffLook(el(), 'igniter'); assert.equal(e.igniter, 'flat'); assert.equal(e.typeCode, 'Igniter');
assert.equal(onOffLook(el(), 'fan').subtype, 'fan');
e = onOffLook(el({ ...OWN_LOOKS.fan }), 'pump'); assert.equal(e.subtype, 'fan', 'Pump and Valve stay as the Importer made them');
// names
assert.equal(importSuggested(items[0], 'BR', 'Manual Alarm', 'light+siren'), 'BR_28_DO@ALight_Manual~Alarm');
assert.equal(importSuggested(items[2], 'BR', 'RIMS Contactor', 'contactor'), 'BR_14_DO@Cntctr_RIMS~Contactor');
assert.equal(importSuggested(items[3], 'BR', 'Little Mac Ignitor', 'igniter'), 'BR_22_DO@Igniter_Little~Mac~Ignitor');
// the Interview's Contactor row puts the Contactor ticks first
const { best } = matchChoices({ id: 'v1_contactor', k: 'contactor', kind: 'relay', t: 'v1' }, items, new Map(), new Set(['B']), { 'B|31': 'contactor' });
assert.deepEqual(best.map(it => it.key).sort(), ['B|14', 'B|31']);
// the pop-up lets Light go with Siren or Horn
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /ticksOff\(k, bs\.filter/, 'the On / Off Ticks follow ticksOff');
assert.match(app, /onOffLook\(e, ip\.kinds\?\.\[x\.key\]\)/, 'the build makes the Device its Tick says');
console.log('onoffalarm tests passed');
