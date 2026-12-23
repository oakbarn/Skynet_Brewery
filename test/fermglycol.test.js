// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// PR 965 test run, new item 9: (a) the glycol chiller with the Fermentation Schedules: On when the first schedule starts, never off by
// itself, asked when no fermentor uses it (a Manual Glycol Chiller Widget: asked to turn it on by hand); (b) a BruControl Fermentor
// Control found by its probe
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { addFermentProcesses } from '../lib/fermrun.js';
import { MANUAL_GLYCOL_TYPE } from '../public/confirm.js';

const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
const batch = () => ({ recipe: 'Pale', rows: [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 10 }], filledAt: Date.now() });
function setup(chiller, extra = []) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fglyc')), cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ elements: [
    { name: 'P1', type: 'temperature', label: 'Ferm1 Temp', fermOf: 'Fermentor_1' },
    { name: 'H1', type: 'digitalOut', subtype: 'element', label: 'Ferm1Heat' }, { name: 'C1', type: 'digitalOut', label: 'Ferm1Cool' },
    { name: 'Ferm1_Temp_Fermentor', type: 'fermentor', label: 'Ferm1 Temp Fermentor', workspace: 'Fermentation', input: 'P1', heat: 'H1', cool: 'C1', mode: 'auto' },
    chiller, ...extra,
  ], graphics: [
    { id: 'g1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', label: 'Fermentor 1', workspace: 'Fermentation', fermStatus: 'fermenting', fermBatch: batch() },
    { id: 'g2', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_2', label: 'Fermentor 2', workspace: 'Fermentation', fermStatus: 'clean' },
  ] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } }); const said = []; eng.print = (p, m) => said.push(m);
  addFermentProcesses(store, eng, false);
  return { store, eng, said };
}
// (b) the BruControl control is found by its probe, and the schedule sets it (proved first: before, it was not found and the brewer
// was asked to set the fermentor by hand)
{ const { store, eng, said } = setup({ name: 'CHILLER', type: 'digitalOut', subtype: 'fermChiller', heatMethod: 'onoff', label: 'Chiller' });
  eng.start('Ferment_Fermentor_1');
  assert.ok(await until(() => store.getProp('Ferm1_Temp_Fermentor', 'state') === true), 'the imported control runs the schedule');
  assert.equal(store.getProp('Ferm1_Temp_Fermentor', 'setpoint'), 19);
  // (a) a Skynet-controlled chiller: On by itself
  assert.equal(store.getProp('CHILLER', 'state'), true, 'the chiller is On when the first schedule starts');
  // emptied (Dirty) with no other fermentor using it: asked, Keep it On is first, and nothing turns it off without an answer
  eng.write('emp', 'Fermentor_1.status = "Dirty"\n'); eng.start('emp');
  assert.ok(await until(() => eng.valveList().some(a => /No fermentor is using Chiller now/.test(a.label))), 'asked before it goes off');
  const a = eng.valveList().find(x => /No fermentor is using/.test(x.label));
  assert.deepEqual(a.choices.map(c => c[1]), ['keep', 'off']);
  assert.equal(store.getProp('CHILLER', 'state'), true, 'no answer: it stays On');
  eng.confirmValve(a.name, 'off');
  assert.ok(await until(() => store.getProp('CHILLER', 'state') === false), 'Turn it OFF: off');
  eng.stopAll?.();
}
// a Manual Glycol Chiller Widget: the brewer is asked to turn it On by hand
{ const { store, eng } = setup({ name: 'wgt_MGly_Glycol', type: MANUAL_GLYCOL_TYPE, label: 'Glycol Chiller' });
  eng.start('Ferment_Fermentor_1');
  assert.ok(await until(() => eng.valveList().some(a => /turn ON Glycol Chiller by hand/.test(a.label))), 'asked to turn it on by hand');
  assert.equal(store.getProp('wgt_MGly_Glycol', 'state'), false);
  eng.pressDone('');
  assert.ok(await until(() => store.getProp('wgt_MGly_Glycol', 'state') === true), 'Done: On');
  assert.ok(await until(() => store.getProp('Ferm1_Temp_Fermentor', 'state') === true), 'then the schedule goes on');
  eng.stopAll?.();
}
// another fermentor still has beer in it: not asked
{ const { store, eng } = setup({ name: 'CHILLER', type: 'digitalOut', subtype: 'fermChiller', heatMethod: 'onoff', label: 'Chiller' });
  store.config.graphics[1].fermBatch = batch(); store.config.graphics[1].fermStatus = 'fermenting';
  assert.equal(eng._glycolInUse(store.config.graphics[0]), true);
  eng.stopAll?.();
}
console.log('ferment glycol tests passed');
process.exit(0);
