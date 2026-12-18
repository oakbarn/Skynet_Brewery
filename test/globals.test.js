// Retiring the Global class: node test/globals.test.js
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { retireGlobals, reportLines, kindName } from '../lib/globals.js';
import { Store } from '../lib/store.js';

const cfg = {
  elements: [
    { name: 'gblV_Strike', type: 'global', dataType: 'value', initial: 160, precision: 1, log: { mode: 'seconds', every: 10 } },
    { name: 'gblS_Msg', type: 'global', dataType: 'string' },
    { name: 'RP_v_Pitch_Temp', type: 'global', dataType: 'value', log: { mode: 'minutes', every: 5 } },
    { name: 'RP_dt_BrewDate', type: 'global', dataType: 'datetime' },
    { name: 'xgblT_Old', type: 'global', dataType: 'time' },
    { name: 'glbV_Typo', type: 'global', dataType: 'value' },
    { name: 'DX_gblV_Mash_Temp_DE', type: 'global', dataType: 'value' },
    { name: 'insp_Pix_Pump', type: 'global', dataType: 'string', precision: 3, initial: '', images: ['a.png', 'b.png', ''], background: 1 },
    { name: 'Odd_Name', type: 'global', dataType: 'bool' },
    { name: 'Pitch_Show', type: 'picture', follow: 'RP_v_Pitch_Temp', note: 'RP_v_Pitch_Temp is shown' },
    { name: 'Old_Show', type: 'picture', follow: 'xgblT_Old' },
  ],
  graphics: [{ kind: 'pipe', id: 'p1', heater: 'RP_dt_BrewDate' }],
  beerxml: { recipe: { og: 'RP_v_Pitch_Temp' }, hops: { oz: 'RP_v_Hop{n}_Oz' } },
};
const scripts = [
  { name: 'Brew', text: '"RP_v_Pitch_Temp" value = 68\nprint "RP_v_Pitch_Temp"\n"xgblT_Old" value = 0\nsXRP_y = 1' },
  { name: 'Plain', text: '"gblV_Strike" value = 165' },
  { name: 'Odd', text: 'v = "glbV_Typo" value\n"DX_gblV_Mash_Temp_DE" value = 150\n"insp_Pix_Pump" background = 2\nprint "xglbV_Typo"' },
];
const r = retireGlobals(cfg, scripts);
const el = n => r.cfg.elements.find(e => e.name === n);
assert.equal(cfg.elements[0].type, 'global', 'input is not changed');
// every kept Global gets its Kind's start, capitals as Rule 1.24 says (Fritz, 2026-12-17): gV_ gS_ gT_ gD_ gB_
assert.equal(el('gblV_Strike'), undefined);
assert.equal(el('gV_Strike').type, 'gGlobal'); assert.equal(el('gV_Strike').kind, 'value'); assert.equal(el('gV_Strike').initial, 160);
assert.equal(el('gV_Strike').dataType, undefined); assert.equal(el('gV_Strike').log, undefined);
assert.deepEqual(el('gV_Strike').database, { frequency: 'seconds', every: 10 }); assert.equal(el('gV_Strike').api, undefined);   // a gbl keeps its database setting, .API Off
assert.equal(el('gS_Msg').kind, 'string');
assert.equal(el('RP_v_Pitch_Temp'), undefined);
assert.equal(el('gV_v_Pitch_Temp').type, 'gGlobal'); assert.deepEqual(el('gV_v_Pitch_Temp').database, { frequency: 'minutes', every: 5 }); assert.equal(el('gV_v_Pitch_Temp').api, 'getput');
assert.equal(el('gD_dt_BrewDate').kind, 'datetime');
assert.equal(el('xgblT_Old'), undefined);
assert.equal(el('glbV_Typo'), undefined); assert.equal(el('gV_Typo').type, 'gGlobal');
assert.equal(el('gV_Mash_Temp_DE').type, 'gGlobal');
assert.equal(el('insp_Pix_Pump'), undefined);
assert.equal(el('gB_Odd_Name').type, 'gGlobal'); assert.equal(el('gB_Odd_Name').api, 'getput'); assert.equal(el('gB_Odd_Name').kind, 'bool');
assert.equal(r.scripts[2].text, 'v = "gV_Typo" value\n"gV_Mash_Temp_DE" value = 150\n"insp_Pix_Pump" background = 2\nprint "xglbV_Typo"');
assert.equal(el('Pitch_Show').follow, 'gV_v_Pitch_Temp'); assert.equal(el('Pitch_Show').note, 'RP_v_Pitch_Temp is shown');
assert.equal(r.cfg.graphics[0].heater, 'gD_dt_BrewDate');
assert.deepEqual(r.cfg.beerxml, { recipe: { og: 'gV_v_Pitch_Temp' }, hops: { oz: 'RP_v_Hop{n}_Oz' } });
assert.equal(r.scripts[0].text, '"gV_v_Pitch_Temp" value = 68\nprint "gV_v_Pitch_Temp"\n"xgblT_Old" value = 0\nsXRP_y = 1');
assert.equal(r.scripts[1].text, '"gV_Strike" value = 165');
assert.deepEqual(r.report.scriptsChanged, ['Brew', 'Plain', 'Odd']);
assert.deepEqual(r.report.brokenScripts, [{ script: 'Brew', line: 3, name: 'xgblT_Old', text: '"xgblT_Old" value = 0' },
  { script: 'Odd', line: 3, name: 'insp_Pix_Pump', text: '"insp_Pix_Pump" background = 2' }]);
assert.deepEqual(r.report.brokenItems, [{ name: 'xgblT_Old', where: 'elements > Old_Show > follow' }]);
assert.deepEqual(r.report.other, ['gB_Odd_Name']);
assert.ok(reportLines(r.report)[0].startsWith('Globals retired: 7 → gGlobal (7 renamed to start with their Kind, 4 with .API Get and Put), 2 deleted (x and insp_)'), reportLines(r.report)[0]);
// gbl was one brewer's own way of naming: the data type decides, not the letter after gbl, and capitals do not matter coming in
const t = retireGlobals({ elements: [{ name: 'gblV_Note', type: 'global', dataType: 'string' }, { name: 'gblv_SPG_Tap', type: 'global', dataType: 'value' },
  { name: 'gbl_HLT_ID', type: 'global', dataType: 'value' }, { name: 'gV_Kept', type: 'global', dataType: 'value' }, { name: 'gblDT_Start', type: 'global', dataType: 'datetime' }] });
assert.deepEqual(t.cfg.elements.map(e => e.name), ['gS_Note', 'gV_SPG_Tap', 'gV_HLT_ID', 'gV_Kept', 'gD_Start']);
assert.equal(kindName('gblTimerOn', 'bool'), 'gB_TimerOn', 'the T is part of the word'); assert.equal(kindName('gblVCalGrain', 'value'), 'gV_VCalGrain');
// a name that already exists is not overwritten
const clash = retireGlobals({ elements: [{ name: 'RP_a', type: 'global' }, { name: 'gV_a', type: 'gGlobal' }] });
assert.deepEqual(clash.report.notRenamed, [{ name: 'RP_a', to: 'gV_a' }]); assert.equal(clash.cfg.elements[0].type, 'gGlobal');

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bpg'));
for (const s of ['config', 'data']) fs.mkdirSync(path.join(d, s));
const configPath = path.join(d, 'config', 'brewery.json');
// the Global class itself is gone
fs.writeFileSync(configPath, JSON.stringify({ elements: [{ name: 'g', type: 'global' }] }));
assert.throws(() => new Store(configPath, path.join(d, 'data')).load(), /unknown type "global"/);
console.log('globals OK');
