// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The items the Importer list marked "coming" (OakBarn Brewery, 2026-12-24: "Anything Coming need to be made"; Rule 5.51, Help 267):
// the Manual 3 Way Valve, Gas Burner and Gas Igniter Widgets, the RO Valve, the Y fitting, the QD Hose name and the All in One pop-up.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE, isConfirmation, byHandWords, HAND_GAS_NOTE } from '../public/confirm.js';
import { widgetTypeId, WIDGET_TYPE_IDS, suggestWidgetName } from '../public/naming.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };

// the Widget Types (Rule 3.14)
assert.equal(widgetTypeId({ type: MANUAL_VALVE3_TYPE }), 'MV3');
assert.equal(widgetTypeId({ type: MANUAL_BURNER_TYPE }), 'MGB');
assert.equal(widgetTypeId({ type: MANUAL_IGNITER_TYPE }), 'MGI');
assert.equal(widgetTypeId({ kind: 'ip', fitting: 'manualValve', ro: true }, true), 'MRO', 'the RO Valve has its own Type');
assert.equal(widgetTypeId({ kind: 'ip', fitting: 'manualValve' }, true), 'TWV', 'a Tap Water Valve is still TWV');
assert.equal(suggestWidgetName({ code: 'MGB', label: 'Burner 1', tab: 'BH' }), 'wgt_MGB_Burner~1_BH');
assert.ok(!Object.keys(WIDGET_TYPE_IDS).includes('manualValve3'), 'on its own line, not counted with the others');

// Confirmation Widgets with their own words
for (const type of [MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE]) assert.ok(isConfirmation({ type }), type);
assert.deepEqual(byHandWords({ type: MANUAL_VALVE3_TYPE }, true), { say: 'TURN to B (In to B)', is: 'turned to B' });
assert.deepEqual(byHandWords({ type: MANUAL_BURNER_TYPE }, true), { say: 'LIGHT', is: 'lit' });
assert.equal(byHandWords({ type: MANUAL_IGNITER_TYPE }, false).say, 'TURN OFF');

// a Process asks for each by hand and waits for Done; it starts OFF
{ const d = fs.mkdtempSync(path.join(os.tmpdir(), 'coming')), cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ elements: [
    { name: 'wgt_MGB_Burner~1_BH', type: MANUAL_BURNER_TYPE, label: 'Burner 1', confirmation: true, byHandNote: HAND_GAS_NOTE },
    { name: 'wgt_MV3_3~Way~1_BH', type: MANUAL_VALVE3_TYPE, subtype: 'valve', valve3: 'L', label: '3 Way 1', confirmation: true }], graphics: [] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
  assert.equal(store.getProp('wgt_MGB_Burner~1_BH', 'state'), false);
  eng.write('lite', 'wgt_MGB_Burner~1_BH.state = true\nwgt_MV3_3~Way~1_BH.state = true\n'); eng.start('lite');
  assert.ok(await until(() => eng.valveList().some(a => a.name === 'wgt_MGB_Burner~1_BH')), 'asked to light it');
  const a = eng.valveList().find(x => x.name === 'wgt_MGB_Burner~1_BH');
  assert.equal(a.say, 'LIGHT'); assert.equal(a.note, HAND_GAS_NOTE, 'the gas safety line under Done');
  assert.equal(store.getProp('wgt_MGB_Burner~1_BH', 'state'), false, 'not lit until Done');
  eng.confirmValve('wgt_MGB_Burner~1_BH');
  assert.ok(await until(() => store.getProp('wgt_MGB_Burner~1_BH', 'state') === true), 'Done: lit');
  assert.ok(await until(() => eng.valveList().some(x => x.name === 'wgt_MV3_3~Way~1_BH' && x.say === 'TURN to B (In to B)')), 'then the 3 Way Valve');
  eng.confirmValve('wgt_MV3_3~Way~1_BH');
  assert.ok(await until(() => store.getProp('wgt_MV3_3~Way~1_BH', 'state') === true));
  eng.stopAll?.();
}

// the Y fitting: a TC Pipe Fittings Template with three IPs and a Skynet picture
{ const t = JSON.parse(read('templates/fitting/Y.json'));
  assert.equal(t.fittings[0].kind, 'tee', 'flow goes any way through it, like a Tee');
  assert.deepEqual(Object.keys(t.ipPos), ['start', 'end', 'branch1']);
  assert.ok(fs.existsSync(path.join(root, 'media', t.image)));
  assert.match(read('lib/skynetpicids.json'), /"id": 313, "file": "Other_Equipment\/Skynet_TC15_Y\.svg"/);
  assert.match(read('lib/skynetpicids.json'), /"id": 314, "file": "Valves\/Manual_TC15_3Way_L_Valve_Horizontal\.svg"/); }

// the Panel: the Add rows, the 3-Way flow, the All in One pop-up and its musts
const app = read('public/app.js');
assert.match(app, /'Cross', 'Y', 'U_Bend'/, 'the Y fitting is in the fittings list');
assert.match(app, /t\.name === 'Cross' \|\| t\.name === 'Y' \? t\.name/, 'named Y_1');
assert.match(app, /if \(isThreeWay\(e\) && !tapWater\(e\)\) return end === \(on \? 'out' : 'b'\) \? \{ closed: true \}/, 'Off = In to A, On = In to B');
assert.match(app, /\(\?:Motorized\|Manual\)_TC15_3Way_L_Valve_Horizontal/, 'the manual 3-Way picture has the 3-Way ends');
assert.match(app, /const MANUAL_AIO_ROW = \['All in One \(BrewZilla, Grainfather, Anvil Foundry \.\.\.: you set it by hand\)', \(\) => addAllInOne\(\)\]/);
assert.match(app, /const good = pick\.value && label\.value\.trim\(\) && \+size\.value > 0 && \(!kettle \|\| job\.value\);/, 'Graphic, Label and Size are all musts (and a DigiBoil\'s Job)');
assert.match(app, /const AIO_LABEL_TIP = 'Shown on the Tab, and used in the words a Process shows you/);
assert.match(app, /if \(kind === 'ro'\) \{ g\.ro = true; g\.label = roLabel\(draft\.graphics\); \}/);

// the Importer list: nothing "coming" is left, and the Chimera row (OakBarn Brewery picked A)
const imp = read('public/importer/importer.js');
assert.ok(!/\(coming\)|Coming soon/.test(imp), 'no "coming" left in the Importer list');
assert.match(imp, /\[NEW, 'Chimera: Devices and Widgets joined that become One'\]/);
assert.match(imp, /'Widget: Fitting > Y \(Y_1\)'/);
assert.match(imp, /'Widget: Fitting > QD Hose \(Hose_1, drawn with Draw QD hose\)'/);
assert.ok(fs.existsSync(path.join(root, 'help/267-manual-widgets-y-fitting-all-in-one.md')) && fs.existsSync(path.join(root, 'help/fr/267-manual-widgets-y-fitting-all-in-one.md')));
console.log('coming items ok');
