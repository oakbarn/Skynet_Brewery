// Brew again while a fermentor ferments (OakBarn Brewery, 2026-12-28: "I think that a Fermentation needs to be on its own. It can last a
// long time and a brewer could not brew again till it was over"; "OK as long as a brewer can brew again and the fermenter schedule
// continues"; Rule 16.20): Brew Day Stop, New Brew Day, a new Recipe and a new Brew Day leave a running Fermentation Schedule, its
// heating and cooling, and its alarms alone.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { addFermentProcesses } from '../lib/fermrun.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fagain'));
fs.mkdirSync(path.join(d, 'scripts'));
const cfgFile = path.join(d, 'c.json');
fs.writeFileSync(cfgFile, JSON.stringify({ title: 'x', devices: [{ name: 'MB', connection: 'simulator' }], workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Fermenting', id: 'FM' }], elements: [
  { name: 'T1', type: 'temperature', sensor: 'simulated', units: '°F', workspace: 'Fermenting' },
  { name: 'Mat', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', device: 'MB', channel: 5, input: 'T1', target: 150, onOffset: 1, workspace: 'Fermenting' },
  { name: 'GlycolPump', type: 'digitalOut', subtype: 'pump', device: 'MB', channel: 6, workspace: 'Fermenting' },
  { name: 'FV1_Ctl', type: 'fermentor', fermentor: 'Fermentor_1', input: 'T1', heat: 'Mat', cool: 'GlycolPump', target: 66, heatOffset: -1, coolOffset: 1, workspace: 'Fermenting', x: 200, y: 80, w: 190, h: 60 },
  { name: 'Kettle', type: 'digitalOut', subtype: 'element', device: 'MB', channel: 8, workspace: 'Brew House' },
  { name: 'Pump1', type: 'digitalOut', subtype: 'pump', device: 'MB', channel: 9, workspace: 'Brew House' }],
graphics: [{ id: 'g1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', label: 'Fermentor 1', workspace: 'Fermenting', x: 40, y: 60, w: 130, h: 200 }] }));
const store = new Store(cfgFile, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const lines = []; eng.on('print', p => lines.push(p.text ?? p));
const until = async (f, ms = 5000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const state = n => eng.list().find(x => x.name === n)?.state;
const g1 = () => store.config.graphics.find(x => x.name === 'Fermentor_1');
addFermentProcesses(store, eng, false, Date.now());
// the first brew: the wort goes into Fermentor 1 and its schedule starts
const rows = [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 10 }, { name: 'Cold Crash', status: 'lagering', tempC: 1, days: 3 }];
store.config.recipe = { name: 'Pale', ingredients: { yeasts: [{ name: 'US-05', type: 'Ale' }] }, ferment: rows };
g1().fermStatus = 'ready';
eng.write('t_hot', '//t\npick_fermentor\nstart_fermentor\n');
eng.start('t_hot', 'user');
const a = await until(() => eng.valveList().find(x => x.process === 't_hot' && x.choices));
eng.confirmValve(a.name, 'Fermentor_1');
const chk = await until(() => eng.valveList().find(x => x.process === "t_hot" && /^(Fermentor check|Recheck)/.test(x.label ?? "")));
if (chk) eng.confirmValve(chk.name, true);
assert.ok(await until(() => state("Ferment_Fermentor_1") === "running"), "the schedule runs: " + lines.join(" | ") + JSON.stringify(eng.valveList()));
assert.ok(await until(() => store.getProp('FV1_Ctl', 'state') === true));
store.setProp('Mat', 'state', true, 'script'); store.setProp('GlycolPump', 'state', true, 'script');
store.setProp('Kettle', 'state', true, 'script'); store.setProp('Pump1', 'state', true, 'script');
const fermOn = () => state('Ferment_Fermentor_1') === 'running' && store.getProp('FV1_Ctl', 'state') === true && store.getProp('FV1_Ctl', 'setpoint') === 66.2
  && g1().fermBatch?.recipe === 'Pale';
// a Brew Day Stop that turns every heater and pump off and closes every valve: the Brew House goes off, the fermentor keeps going
eng.write('BrewDay_Flow', '//t\nstep "Mash"\nsleep 600000\n');
eng.write('BrewDay_Stop', '//t\nstop "BrewDay_Flow"\nall_heaters_off\nall_pumps_off\nclose_all_valves\n');
eng.start('BrewDay_Flow', 'user'); assert.ok(await until(() => state('BrewDay_Flow') === 'running'));
lines.length = 0; eng.start('BrewDay_Stop', 'user');
assert.ok(await until(() => state('BrewDay_Stop') !== 'running' && state('BrewDay_Flow') !== 'running'));
assert.equal(store.getProp('Kettle', 'state'), false, 'the Brew House heater is off: ' + lines.join(' | ')); assert.equal(store.getProp('Pump1', 'state'), false);
assert.ok(fermOn(), 'Brew Day Stop leaves the Fermentation Schedule and its control running');
assert.equal(store.getProp('Mat', 'state'), true, 'the fermentor heater stays as its control set it'); assert.equal(store.getProp('GlycolPump', 'state'), true);
assert.ok(lines.some(t => /Kept for the Fermentation Schedule: .*Mat/.test(t)), lines.join(' | '));
// New Brew Day: pick_recipe, a different Recipe comes in, then the Brew Day starts again
store.config.recipe = { name: 'Pale', ingredients: { yeasts: [{ name: 'US-05' }] }, ferment: rows };
eng.write('BrewDay_New', '//t\npick_recipe\nstop "BrewDay_Flow"\nall_heaters_off\nrestart "BrewDay_Flow"\n');
eng.start('BrewDay_New', 'user');
assert.ok(await until(() => eng.valveList().find(x => x.process === 'BrewDay_New' && x.recipe)));
store.config.recipe = { name: 'Helles', ingredients: { yeasts: [{ name: 'W-34/70', type: 'Lager' }] }, ferment: [{ name: 'Primary', status: 'fermenting', tempC: 10, days: 14 }] };
eng.recipeMark = (eng.recipeMark || 0) + 1;
assert.ok(await until(() => state('BrewDay_Flow') === 'running'), 'the new Brew Day started');
assert.ok(fermOn(), 'a new Recipe and a new Brew Day: Fermentor 1 still runs Pale at its own temperature');
// the second brew picks a fermentor: the one with beer in it is not offered
eng.write('t_hot2', '//t\npick_fermentor\n');
eng.start('t_hot2', 'user');
const b = await until(() => eng.valveList().find(x => x.process === 't_hot2'));
assert.ok(b && !(b.choices ?? []).some(c => c[1] === 'Fermentor_1'), 'Fermentor 1 is Filled, so it is never offered');
eng.stop('t_hot2');
eng.stop('BrewDay_Flow');
assert.ok(fermOn());
// Emergency Off is not changed: it still turns everything off (lib/hardware.js)
eng.stop('Ferment_Fermentor_1');
console.log('fermbrewagain ok');
process.exit(0);
