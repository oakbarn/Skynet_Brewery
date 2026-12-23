// Ferment Chiller Device and Manual Glycol Chiller Widget (OakBarn Brewery, 2026-12-20: "two Glycol Chillers subclasses", "A manual
// Glycol Chiller is a widget", "Make it a Ferment Chiller as it could be Hysteresis, Duty Cycle, On/off", "give the user a choice on how
// controlled", "that same svg for the widget"; Rule 6.48, Help 259)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js';
import { Control } from '../lib/control.js';
import { isFermChiller, isMethodDevice, allowedMethods, offsetSigns, offsetSignProblem, coolsBy, FERM_CHILL_METHOD_KEYS, methodWhy } from '../public/heatmethod.js';
import { defaultCode, widgetTypeId, WIDGET_TYPE_IDS } from '../public/naming.js';
import { isConfirmation, isManualGlycol } from '../public/confirm.js';
import { CHILLER_AS, CHILLER_AS_KEYS, itemKind, guessPartDetails, PART_PAGES, cleanPartDetails } from '../public/importer/connect.js';
import { importBruControl } from '../lib/bruimport.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// ---- the Ferment Chiller: a Method Device that only cools
const fc = { name: 'FC', type: 'digitalOut', subtype: 'fermChiller', heatMethod: 'onoff', methodSpot_hysteresis: true };
assert.ok(isFermChiller(fc) && isMethodDevice(fc));
assert.deepEqual(FERM_CHILL_METHOD_KEYS, ['onoff', 'hysteresis', 'dutyCycle']);
assert.deepEqual(allowedMethods(fc), ['onoff', 'hysteresis'], 'Direct and the ticked Hysteresis');
assert.deepEqual(allowedMethods({ ...fc, methodSpot_dutyCycle: true, methodSpot_pid: true }), ['onoff', 'hysteresis', 'dutyCycle'], 'never PID');
assert.deepEqual(offsetSigns(fc), { onoffset: ['+'] });
assert.match(offsetSignProblem(fc, 'onoffset', -2), /Ferment Chiller: it cools/);
assert.equal(offsetSignProblem(fc, 'onoffset', 2), null);
assert.equal(coolsBy(fc), 'cool', 'it always cools');
assert.ok(methodWhy('dutyCycle', coolsBy(fc)), 'Duty Cycle: the short-cycling warning');
assert.equal(defaultCode(fc), 'FChill', 'Device Type ID FChill');

// it runs: Direct is the pin; Hysteresis cools by the glycol probe (On above the Setpoint by the Offset, Off at it)
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fermchill'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
  { name: 'Glycol_Temp', type: 'temperature', sensor: 'simulated' },
  { name: 'FC', type: 'digitalOut', subtype: 'fermChiller', device: 'MB', channel: 7, input: 'Glycol_Temp', heatMethod: 'onoff', methodSpot_hysteresis: true, target: 28, onOffset: 2, onDelay: 0, ipIn: 'left', ipOut: 'right' },
  { name: 'wgt_MGly_Glycol~1_FR', type: 'manualGlycol', subtype: 'fermChiller', confirmation: true, ipIn: 'left', ipOut: 'right' },
] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const ctl = new Control(store);
const g = p => store.getProp('FC', p);
assert.equal(g('method'), 'Direct');
store.setProp('FC', 'state', true); assert.equal(g('state'), true);
store.setProp('FC', 'state', false);
store.setProp('FC', 'method', 'Hysteresis'); store.setProp('FC', 'state', true);
let t = 0;
store.setProp('Glycol_Temp', 'value', 31); ctl.tick(t += 1000);
assert.equal(g('output'), true, 'above 28 + 2: cooling');
store.setProp('Glycol_Temp', 'value', 27.5); ctl.tick(t += 1000);
assert.equal(g('output'), false, 'at the Setpoint: off');
assert.throws(() => store.setProp('FC', 'method', 'PID'), /may only use|Direct/);

// ---- the Manual Glycol Chiller Widget: no Port, a Confirmation Widget, ON / OFF
const mg = store.get('wgt_MGly_Glycol~1_FR');
assert.ok(isManualGlycol(mg) && isConfirmation(mg));
assert.equal(store.getProp('wgt_MGly_Glycol~1_FR', 'state'), false, 'starts OFF');
assert.equal(WIDGET_TYPE_IDS.manualGlycol, 'MGly'); assert.equal(widgetTypeId(mg), 'MGly');

// ---- the Panel: one picture for both, IPs, the Add rows
const app = read('public/app.js');
assert.match(app, /const GLYCOL_PIC = 'Images\/Skynet\/Chillers\/Skynet_Glycol_Chiller\.svg';/);
assert.ok(fs.existsSync(path.join(root, 'media/Images/Skynet/Chillers/Skynet_Glycol_Chiller.svg')));
assert.ok(JSON.parse(read('lib/skynetpicids.json')).pictures?.some?.(p => p.id === 310 && p.file === 'Chillers/Skynet_Glycol_Chiller.svg') ?? /"id": 310, "file": "Chillers\/Skynet_Glycol_Chiller.svg"/.test(read('lib/skynetpicids.json')));
assert.match(app, /\['Ferment Chiller \(a glycol chiller on a relay output: Direct On \/ Off, Hysteresis by its Probe, or Duty Cycle\)', 'fermChiller', 'FChill'\]/);
assert.match(app, /const MANUAL_GLYCOL_ROW = \['Manual Glycol Chiller \(Widget, no Port:/);
assert.match(app, /isManualPump\(e\) \|\| isManualGlycol\(e\)\) && \(e\.subtype === 'pump' \|\| e\.subtype === 'valve' \|\| e\.subtype === 'fermChiller'\)/, 'both have IPs');
assert.match(app, /if \(e\.subtype === 'fermChiller'\) return \{ key: 'dev:' \+ dn, pass: true \};/, 'glycol passes like a pipe');
assert.match(app, /gly \? 'Glycol Return' : 'inlet'/);
assert.match(app, /isGlycol|isFermChiller\(it\) \? glycolMethodFields\(it\)/);

// ---- the Importer: Abenaki's Chiller (a plain output a Script turns on) is a Ferment Chiller on Direct; the Glycol Chillers page
// gives the choice of how it is controlled
assert.deepEqual(CHILLER_AS_KEYS, ['onoff', 'onoffNC', 'hysteresis', 'dutyCycle'], 'it has a Port: no Manual; On/Off is the plain output (OakBarn Brewery markup); On/Off (Not Controlled) added (PR 965 item 12)');
assert.equal(CHILLER_AS[1][1], 'On/Off (Glycol Chiller Controlled Externally)');
assert.equal(CHILLER_AS[2][1], 'On/Off (Not Controlled)');
assert.ok(CHILLER_AS.slice(3).every(([, w]) => /Skynet Controlled/.test(w)));
assert.match(read('public/importer/importer.css'), /\.itemTable\.partTable td select\.pf \{ max-width: none; \}/, 'a picked choice is never cut off');
assert.match(read('public/importer/importer.css'), /\.itemTable td:has\(select\), \.ifTable td:has\(select\), \.vesTable td:has\(select\), \.tabTable td:has\(select\) \{ max-width: none;/, 'a column with a list is as wide as its longest choice ("make wider so DDLB does not hide things")');
assert.ok(PART_PAGES.some(p => p.kind === 'gchiller' && p.fields[0].list === CHILLER_AS));
assert.equal(itemKind({ type: 'digitalOut', subtype: 'fermChiller', name: 'x' }), 'gchiller');
assert.equal(guessPartDetails({ type: 'digitalOut', subtype: 'fermChiller', heatMethod: 'onoff', name: 'x' }, 'gchiller').as, 'onoff');
assert.deepEqual(cleanPartDetails('gchiller', { as: 'hysteresis', junk: 1 }), { as: 'hysteresis' });
assert.deepEqual(cleanPartDetails('gchiller', { as: 'onoff', probe: 'ChillerTemp' }), { as: 'onoff', probe: 'ChillerTemp' }, 'the Glycol probe with every choice: it shows the glycol temperature (PR 965 test run, new item 8)');
assert.match(read('importer.js'), /chillerAs: chillerAs && typeof chillerAs === 'object'/);
const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices><Device><Name>BR</Name><Interface>Serial</Interface><Ports>
<DevicePort i:type="AnalogInPort"><ID>t1</ID><Number>54</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d1</ID><Number>18</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d2</ID><Number>19</Number></DevicePort></Ports></Device></Devices>
<Workspaces><Workspace><Name>Ferment</Name><Elements>
<Element i:type="DeviceElement"><DisplayName>ChillerTemp</DisplayName><ID>e0</ID><Name>ChillerTemp</Name><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>t1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>CHILLER</DisplayName><ID>e1</ID><Name>Chiller</Name><Width>100</Width><Height>60</Height><X>0</X><Y>100</Y><PortID>d1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>Ferm1Cool</DisplayName><ID>e2</ID><Name>Ferm1Cool</Name><Width>100</Width><Height>60</Height><X>0</X><Y>200</Y><PortID>d2</PortID></Element>
</Elements></Workspace></Workspaces></Configuration>`;
const els = o => importBruControl(xml, { names: 'skynet', ids: { BR: 'BR' }, ...o }).conv.elements;
const ch = o => els(o).find(e => e.bru?.name === 'Chiller');
const c0 = ch({});
{
  assert.equal(c0.subtype, 'fermChiller'); assert.equal(c0.heatMethod, 'onoff'); assert.equal(c0.onOffset, 2);
  assert.ok(!els({}).find(e => e.bru?.name === 'Ferm1Cool')?.subtype, 'a fermentor\'s own cooler is not a glycol chiller');
  const hy = ch({ chillerAs: { e1: 'hysteresis' } }); assert.equal(hy.heatMethod, 'hysteresis');
  assert.equal(hy.input, els({}).find(e => e.bru?.name === 'ChillerTemp')?.name, 'the probe named for the chiller is its probe');
  assert.match(c0.name, /^BR_18_DO@FChill_/);
  const m = ch({ chillerAs: { e1: 'manual' } }); assert.equal(m.type, 'digitalOut'); assert.equal(m.subtype, 'fermChiller'); assert.equal(m.heatMethod, 'onoff', 'an old Manual or Plain pick comes in On/Off');
  assert.equal(ch({ chillerAs: { e1: 'dutyCycle' } }).heatMethod, 'dutyCycle');
}

// ---- Setup Interview "What each On / Off Port runs": a Glycol Chiller column (OakBarn Brewery: "Here a slot for Glycol Chiller")
{
  const ip = await import('../public/importports.js');
  assert.ok(ip.ONOFF_KINDS.some(([k, w]) => k === 'gchiller' && w === 'Glycol Chiller'));
  const its = [{ key: 'a', type: 'digitalOut', name: 'Chiller', port: 18 }, { key: 'b', type: 'digitalOut', name: 'Wort Chiller Pump' }, { key: 'c', type: 'digitalOut', name: 'Glycol_Pump' },
    { key: 'd', type: 'digitalOut', name: 'X', subtype: 'fermChiller' }, { key: 'e', type: 'digitalOut', name: 'Plate Chiller' }];
  assert.deepEqual(ip.kindGuesses(its), { a: 'gchiller', b: 'pump', c: 'pump', d: 'gchiller' });
  assert.equal(ip.importSuggested(its[0], 'LR', 'Chiller', 'gchiller'), 'LR_18_DO@FChill_Chiller');
}

// ---- Rules and Help
const rules = read('docs/Skynet_Rules.md');
assert.match(rules, /^6\.48 \*\*Ferment Chiller and Manual Glycol Chiller\*\*/m);
assert.match(rules, /\*\*Wort chillers only\*\* \(OakBarn Brewery, 2026-12-20: "A Glycol is on its own"\)/);
assert.ok(fs.existsSync(path.join(root, 'help/259-ferment-chiller.md')) && fs.existsSync(path.join(root, 'help/fr/259-ferment-chiller.md')));
console.log('fermchiller ok');
