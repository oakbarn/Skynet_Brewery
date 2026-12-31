// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The optional Contactor step (Rule 6.63, OakBarn Brewery 2026-12-31: "Process turns it on but it can be clicked"; "Add the optional
// Contactor step Branch in turning on a electric element"; most breweries have no Contactor, so nothing about a heater needs one).
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { watchContactors } from '../lib/contactor.js';

const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
const els = [
  { name: 'RIMS_HE', type: 'digitalOut', subtype: 'element', heatMethod: 'onoff', safetyContactor: 'RIMS_Cont' },
  { name: 'BK_HE', type: 'digitalOut', subtype: 'element', heatMethod: 'onoff', safetyContactor: 'RIMS_Cont' },      // one Contactor, two heaters
  { name: 'HLT_HE', type: 'digitalOut', subtype: 'element', heatMethod: 'onoff' },
  { name: 'RIMS_Cont', type: 'digitalOut', subtype: 'contactor' },
  { name: 'Spare_Cont', type: 'digitalOut', subtype: 'contactor' },      // powers nothing: never switched
  { name: 'Out', type: 'gGlobal', kind: 'string', dataType: 'string' }];
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cont-')), cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ elements: els }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
const printed = []; eng.on('print', (...a) => printed.push(JSON.stringify(a)));
const said = []; watchContactors(store, { log: t => said.push(t) });
const order = []; store.on('change', (n, p, v) => { if (p === 'state' && v === true) order.push(n); });
const run = async (name, text) => { eng.write(name, text + '\nOut = "' + name + '"\n'); eng.start(name); assert.ok(await until(() => store.getProp('Out', 'value') === name), name + ' ran'); };

// a click on the heater never turns the Contactor On
store.setProp('RIMS_HE', 'state', true, 'ui');
assert.equal(store.getProp('RIMS_Cont', 'state'), false, 'a click: the Contactor stays Off (the brewer turns it On)');
store.setProp('RIMS_HE', 'state', false, 'ui'); order.length = 0;
// a Process turns the heater On: its Contactor first
await run('on', 'RIMS_HE = on');
assert.equal(store.getProp('RIMS_Cont', 'state'), true, 'the Contactor goes On');
assert.deepEqual(order, ['RIMS_Cont', 'RIMS_HE'], 'the Contactor first, then the heater');
assert.ok(printed.some(t => /Contactor RIMS_Cont On \(it powers RIMS_HE\)/.test(t)));
assert.equal(store.getProp('Spare_Cont', 'state'), false, 'a Contactor that powers nothing is never switched');
// a heater with no Contactor runs as before
await run('hlt', 'HLT_HE = on');
assert.equal(store.getProp('HLT_HE', 'state'), true);
// turned Off by hand mid step: left Off, said once
store.setProp('RIMS_Cont', 'state', false, 'ui');
assert.equal(store.getProp('RIMS_Cont', 'state'), false, 'Skynet leaves it Off');
assert.equal(said.length, 1); assert.match(said[0], /RIMS_HE has no power until the Contactor is On again/);
// the next time a Process turns the heater On, the Contactor goes On again
await run('again', 'RIMS_HE = on');
assert.equal(store.getProp('RIMS_Cont', 'state'), true);
// two heaters on one Contactor: it stays On while the other is On, Off when the last goes Off
await run('bk', 'BK_HE = on');
await run('off1', 'RIMS_HE = off');
assert.equal(store.getProp('RIMS_Cont', 'state'), true, 'still On: BK_HE is On');
await run('off', 'BK_HE = off');
assert.equal(store.getProp('RIMS_Cont', 'state'), false, 'Off once no heater it powers is On');
// all_heaters_off turns the Contactor Off too
store.setProp('RIMS_Cont', 'state', true, 'ui');
await run('all', 'all_heaters_off');
assert.equal(store.getProp('RIMS_Cont', 'state'), false);
eng.stopAll?.();
console.log('contactorstep.test: all passed');
process.exit(0);
