// Fans, Contactors and Alarm Lights (Rule 6.63, OakBarn Brewery 2026-12-31, his Digital Output page picture: MB_28_do_ManualAlarm_B1,
// MB_26_do_HotBreakFan_B1 and MB_14_do_RIMs_Contactor_Heat had no page of their own: "add Fan and Contactor types with their own dialogs";
// "the Manual Alarm is a Light (and could have optional Horn or Siren)"; "they are one unit or the SSR could run both so no need for extra
// port"; the five Alarm Light choices, Light Only first). Each has its own Importer page, comes in as its own Device, and has its own rows in
// the Panel's Add Device list and Properties.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importBruControl } from '../lib/bruimport.js';
import { itemKind, guessPartDetails, PART_PAGES, cleanPartDetails } from '../public/importer/connect.js';
import { ALARM_SOUNDS, OWN_LOOKS, isOwnType } from '../public/owntypes.js';
import { TYPE_CODES, defaultCode } from '../public/naming.js';
import { heatersOff } from '../lib/heatersoff.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// ---- the pages, in order, with their own boxes
const kinds = PART_PAGES.map(p => p.kind);
assert.ok(kinds.indexOf('gchiller') < kinds.indexOf('fan') && kinds.indexOf('fan') < kinds.indexOf('contactor') && kinds.indexOf('contactor') < kinds.indexOf('alight') && kinds.indexOf('alight') < kinds.indexOf('gdo'));
assert.deepEqual(PART_PAGES.filter(p => ['fan', 'contactor', 'alight'].includes(p.kind)).map(p => p.title), ['Fans', 'Contactors', 'Alarm Lights']);
assert.deepEqual(ALARM_SOUNDS.map(([, w]) => w), ['Light Only', 'Light and Integral Horn', 'Light and Integral Siren', 'Light and External Horn (same Voltage)', 'Light and External Siren (same Voltage)'], 'his five choices, his order');
assert.deepEqual(PART_PAGES.find(p => p.kind === 'alight').fields[0].list.slice(1), ALARM_SOUNDS, 'the Importer and the Panel use the one list (after Pick one…)');
// ---- the guesses by the name: his three items
const it = (n, type = 'digitalOut') => ({ type, bru: { name: n }, label: '' });
assert.equal(itemKind(it('MB_26_do_HotBreakFan_B1')), 'fan');
assert.equal(itemKind(it('MB_14_do_RIMs_Contactor_Heat')), 'contactor', 'a Contactor, not a heater, though its name says Heat');
assert.equal(itemKind(it('MB_28_do_ManualAlarm_B1')), 'alight');
assert.equal(itemKind(it('MB_17_do_BigMac2Contactor_Wo1')), 'contactor', 'his Big Mac Contactor (was on Other items)');
assert.equal(itemKind(it('oldMB_15_do_QuadzillaContactor_Wo1')), 'contactor', 'his OLD HERMs Bath Contactor (was on Other items)');
assert.equal(itemKind(it('HLT_Element', 'hysteresis')), 'heater', 'a heater is still a heater');
assert.equal(itemKind(it('Ferm1Cool')), 'fermcool');
assert.equal(itemKind(it('Chamber Cool Fan')), 'other', 'a fan named for cooling is not guessed a Fan');
assert.equal(guessPartDetails(it('MB_28_do_ManualAlarm_B1'), 'alight').sound, 'none', 'Light Only is the start');
assert.equal(guessPartDetails(it('Siren Light'), 'alight').sound, 'intSiren');
assert.deepEqual(cleanPartDetails('contactor', { which: 'contactor', feeds: 'MB_12_pwm_RIMs_Heat' }), { which: 'contactor', feeds: 'MB_12_pwm_RIMs_Heat' });
assert.equal(guessPartDetails(it('Element Safety Relay'), 'contactor').which, 'relay');
assert.equal(itemKind(it('Element Safety Relay')), 'contactor', 'a Safety Relay is on the Contactors page');
// ---- through the import
const port = (kind, id, n) => `<DevicePort i:type="${kind}"><ID>${id}</ID><Number>${n}</Number></DevicePort>`;
const el = (id, name, p, disp = '') => `<Element i:type="DeviceElement"><ID>${id}</ID><Name>${name}</Name><PortID>${p}</PortID>${disp ? `<DisplayName>${disp}</DisplayName>` : ''}</Element>`;
const xml = `<Configuration><Devices>
  <Device><Name>BM</Name><Interface>Serial</Interface><SerialPort>COM3</SerialPort><TypeName>Mega</TypeName><ID>d1</ID><Ports>
    ${port('DigitalOutPort', 'p28', 28)}${port('DigitalOutPort', 'p26', 26)}${port('DigitalOutPort', 'p14', 14)}${port('PWMOutPort', 'p12', 12)}</Ports></Device>
  </Devices><Workspaces><Workspace><Name>Brew</Name><Elements>
    ${el('e1', 'MB_28_do_ManualAlarm_B1', 'p28', 'Manually')}${el('e2', 'MB_26_do_HotBreakFan_B1', 'p26')}${el('e3', 'MB_14_do_RIMs_Contactor_Heat', 'p14', 'RIMs Contactor')}
    ${el('e4', 'MB_12_pwm_RIMs_Heat', 'p12', 'RIMs Heat')}
  </Elements></Workspace></Workspaces></Configuration>`;
const r = importBruControl(xml, { ownTypes: { e1: { kind: 'alight', sound: 'extSiren' }, e2: { kind: 'fan' }, e3: { kind: 'contactor', which: 'relay', feeds: 'MB_12_pwm_RIMs_Heat' } } });
const by = n => r.conv.elements.find(e => e.bru?.name === n);
const fan = by('MB_26_do_HotBreakFan_B1'), con = by('MB_14_do_RIMs_Contactor_Heat'), lit = by('MB_28_do_ManualAlarm_B1'), heat = by('MB_12_pwm_RIMs_Heat');
assert.equal(fan.subtype, 'fan'); assert.match(fan.name, /DO@Fan/); assert.equal(fan.imageOff, OWN_LOOKS.fan.imageOff);
assert.equal(con.subtype, 'contactor'); assert.equal(con.safetyKind, 'relay', 'a Safety Relay'); assert.match(con.name, /DO@Cntctr/); assert.equal(heat.safetyContactor, con.name, 'the heater picked on the Contactors page names the Contactor as its Contactor or Safety Relay');
assert.equal(lit.subtype, 'alarmLight'); assert.match(lit.name, /DO@ALight/); assert.equal(lit.alarmSound, 'extSiren');
for (const e of [fan, con, lit]) { assert.equal(e.type, 'digitalOut'); assert.ok(isOwnType(e)); assert.equal(e.channel !== undefined, true, 'keeps its Port'); assert.equal(e.heatMethod, undefined); }
assert.equal(itemKind(con), 'contactor', 'it stays on its page after the next read');
// with no pick it is left as it was (the page picks decide)
assert.notEqual(importBruControl(xml).conv.elements.find(e => e.bru?.name === 'MB_26_do_HotBreakFan_B1').subtype, 'fan');
// ---- Type IDs
assert.ok(['Fan', 'Cntctr', 'ALight'].every(c => TYPE_CODES.digitalOut.some(([k]) => k === c)));
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'contactor' }), 'Cntctr');
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'alarmLight' }), 'ALight');
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'fan' }), 'Fan');
// ---- all_heaters_off and Emergency Off step 1 turn every Contactor Off (and never On)
{ const els = [{ name: 'C', type: 'digitalOut', subtype: 'contactor', state: true }, { name: 'F', type: 'digitalOut', subtype: 'fan', state: true }], set = [];
  heatersOff(els, (e, p, v) => set.push([e.name, p, v]));
  assert.deepEqual(set, [['C', 'state', false]], 'the Contactor goes Off with the heaters; the Fan is not a heater'); }
// ---- the Panel: Add Device rows, own Properties rows, the Importer sends the picks and the server passes them on
const app = read('public/app.js'), page = read('public/importer/importer.js'), server = read('importer.js');
for (const k of ['fan', 'contactor', 'alarmLight']) assert.match(app, new RegExp(`\\['[^']+', '${k}', '(Fan|Cntctr|ALight)'\\]`), `Add Device row for ${k}`);
assert.match(app, /\['safetyContactor', 'Contactor or Safety Relay', 'sel', contactorChoices\(it\)/, 'every heater (a RIMS Tube too) names its Contactor or Safety Relay');
assert.match(app, /\['safetyKind', 'Which one', 'sel', SAFETY_KINDS/, 'a Contactor or a Safety Relay');
assert.match(app, /\['alarmSound', 'Comes on with it', 'sel', ALARM_SOUNDS/);
assert.match(page, /return \{ labels, shows, styles, links, skips, kinds, ownTypes,/);
assert.match(server, /ownTypes: ownTypes && typeof ownTypes === 'object'/);
assert.match(server, /'\/owntypes\.js'/, 'the Importer page can load the shared list');
// ---- the pictures are numbered (Rule 7.22)
for (const f of ['Other_Equipment/Skynet_Fan_Off.svg', 'Other_Equipment/Skynet_Fan_On.svg', 'Other_Equipment/Skynet_Contactor_Off.svg', 'Other_Equipment/Skynet_Contactor_On.svg', 'Lights_LEDs/Skynet_Alarm_Light_Off.svg', 'Lights_LEDs/Skynet_Alarm_Light_On.svg'])
  assert.match(read('lib/skynetpicids.json'), new RegExp(`"file": "${f.replace('.', '\\.')}"`));
console.log('fan contactor alarm light ok');
