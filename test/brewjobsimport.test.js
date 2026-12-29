// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Brew Day Processes filled from an imported brewery (OakBarn Brewery, 2026-12-29: "when we bring over a 3 vessel brewery from
// BruControl, we will need to populate the Processes with the BruControl Devices", "Yes, just the Devices"). The check of a real import found
// the mash pump wrong, the sparge pump, wort pump, float and both Flow Meters blank, and with no Boil timer the boil only slept (no time left,
// no hop alerts, no chiller sanitize). Names here are made up, like an import's (BR_ Interface, BruControl words in the name).
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js';
import { expand } from '../lib/brewprocess.js';
import { brewJobsFromBuild } from '../public/rolematch.js';

// 1. no timer picked: Skynet's own Brew Timers, never a bare sleep
const tpl = f => fs.readFileSync(`templates/process/${f}.txt`, 'utf8');
for (const f of ['Boil/Skynet_Boil', 'Mash/Skynet_Mash', 'Mash/Skynet_Mash_1_Vessel', 'Mash/Skynet_Mash_2_Vessel']) {
  const none = expand(tpl(f), {}), own = expand(tpl(f), { Boil_Timer: 'BT', Mash_Timer: 'MT' });
  assert.deepEqual(compile(none).errors, [], f + ' compiles with no timer');
  assert.deepEqual(compile(own).errors, [], f + ' compiles with timers');
  assert.doesNotMatch(none, /sleep skn_rcp_(Boil|Mash_Step_\d+)_Time/, f + ': no bare sleep for the boil or a mash step');
  assert.match(none, f.startsWith('Boil') ? /start skn_Boil_Timer/ : /start skn_Mash_Timer/, f + ': its Skynet Brew Timer');
  assert.doesNotMatch(own, /skn_(Boil|Mash)_Timer/, f + ': a picked timer is used as before');
}
const boil = expand(tpl('Boil/Skynet_Boil'), {});
assert.match(boil, /skn_Boil_Timer = skn_rcp_Boil_Time\nstart skn_Boil_Timer\nwait skn_Boil_Timer <= 00:17:00\nstep "Sanitize the chiller"/, 'the chiller sanitize step too');

// ... and they run: the boil's part on the engine, with a 3 second boil
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bji-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [] }));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
  eng.recipe = () => ({ skn_rcp_Boil_Time: { s: 3 }, skn_rcp_Mash_Steps: 1, skn_rcp_Mash_Step_1_Time: { s: 2 } });
  const out = []; eng.on('print', p => out.push(String(p.text)));
  const a = boil.indexOf('skn_Boil_Timer = '), b = boil.indexOf('stop skn_Boil_Timer') + 'stop skn_Boil_Timer'.length;
  const src = boil.slice(a, b).split('\n').filter(l => !/^\s*(ask|step) /.test(l)).join('\n') + '\nprint "boiled"\n';
  assert.deepEqual(eng.check(src).errors, []);
  eng.write('b', src); const t0 = Date.now(); eng.start('b');
  await new Promise(r => setTimeout(r, 500));
  assert.equal(eng.brewTimers.running('skn_Boil_Timer'), true, 'the Boil Timer runs (the hop alerts start with it)');
  while (!out.includes('boiled')) { if (Date.now() - t0 > 8000) throw new Error('the boil did not end'); await new Promise(r => setTimeout(r, 50)); }
  assert.ok(Date.now() - t0 >= 2500, 'it waited the boil time');
  assert.equal(eng.brewTimers.running('skn_Boil_Timer'), false, 'stopped at the end');
  eng.stopAll(); clearTimeout(store._persistTimer);
}

// 2. the jobs from the built brewery: pumps by their transfer rows, the float and the Flow Meters by their words
const el = (name, type, x = {}) => ({ name, type, ...x });
const vessel = (name, vtype) => ({ kind: 'vessel', name, vtype });
const row = (from, to, pump) => ({ from, to, open: ['BR_9_DO@Valve_V1', pump] });
const P1 = 'BR_25_DO@Pump_PUMP~1_BH', P2 = 'BR_26_DO@Pump_PUMP~2_BH';
const cfg = {
  elements: [el(P1, 'digitalOut', { subtype: 'pump' }), el(P2, 'digitalOut', { subtype: 'pump' }), el('BR_9_DO@Valve_V1', 'digitalOut', { subtype: 'valve' }),
    el('BR_4_DI_FLOAT~SWITCH_BH', 'digitalIn', { label: 'FLOAT SWITCH', bru: { name: 'SPARGE FLOAT SW' } }), el('BR_7_DI_FV~1~LEVEL', 'digitalIn'),
    el('BR_15_FLOW@FlowM_SPARGE~FLOW_BH', 'flowMeter', { label: 'SPARGE FLOW' }), el('BR_14_FLOW@FlowM_LAUTER~RATE_BH', 'flowMeter', { label: 'LAUTER RATE' })],
  graphics: [vessel('HLT_Vessel', 'HLT'), vessel('Mash~Tun_Vessel', 'Mash Tun'), vessel('Boil~Kettle_Vessel', 'Brew Kettle'), vessel('Fermentor_1', 'Fermenter')],
  transfers: [row('HLT_Vessel', 'Mash~Tun_Vessel', P1), row('Mash~Tun_Vessel', 'Boil~Kettle_Vessel', P2), row('Mash~Tun_Vessel', 'Mash~Tun_Vessel', P2), row('Boil~Kettle_Vessel', 'Fermentor_1', P2)],
};
assert.deepEqual(brewJobsFromBuild(cfg), { Mash_Pump: P2, Wort_Pump: P2, Sparge_Pump: P1, Whirlpool_Pump: P2, Chill_Pump: P2, Transfer_Pump: P2,
  Sparge_Float: 'BR_4_DI_FLOAT~SWITCH_BH', Sparge_Flow: 'BR_15_FLOW@FlowM_SPARGE~FLOW_BH', Wort_Flow: 'BR_14_FLOW@FlowM_LAUTER~RATE_BH' }, 'the import check, filled right');
// a probe that says HERMS is the HERMS coil probe (one only)
{ const c = structuredClone(cfg); c.elements.push(el('BR_3_TEMP@RTD_HERMS~Temp_BH', 'temperature'));
  assert.equal(brewJobsFromBuild(c).HERMS_Probe, 'BR_3_TEMP@RTD_HERMS~Temp_BH');
  c.elements.push(el('BR_5_TEMP@RTD_HERMS~In_BH', 'temperature')); assert.equal(brewJobsFromBuild(c).HERMS_Probe, undefined, 'two: not guessed'); }
// one pump for everything: no sparge pump (it can't send the sparge water and the wort at once)
{ const c = structuredClone(cfg); c.transfers = c.transfers.map(r => ({ ...r, open: r.open.map(n => n === P1 ? P2 : n) }));
  const o = brewJobsFromBuild(c); assert.equal(o.Mash_Pump, P2); assert.equal(o.Sparge_Pump, undefined); }
// a Wort Grant float and a mash tun float; two meters, only one says Sparge: the other is the wort's
{ const c = structuredClone(cfg); c.elements.push(el('BR_5_DI_GRANT~FLOAT', 'digitalIn'));
  c.elements.find(e => e.label === 'LAUTER RATE').label = 'FM 2'; c.elements.find(e => e.label === 'FM 2').name = 'BR_14_FLOW@FlowM_FM~2';
  const o = brewJobsFromBuild(c); assert.equal(o.Grant_Float, 'BR_5_DI_GRANT~FLOAT'); assert.equal(o.Sparge_Float, 'BR_4_DI_FLOAT~SWITCH_BH'); assert.equal(o.Wort_Flow, 'BR_14_FLOW@FlowM_FM~2'); }
// none in the file: none filled (no Flow Meters = no Flow Meter jobs), and no transfer rows = no pump jobs
{ const c = { elements: cfg.elements.filter(e => e.type !== 'flowMeter' && !/FLOAT/.test(e.name)), graphics: cfg.graphics };
  assert.deepEqual(brewJobsFromBuild(c), {}, 'nothing guessed'); }
// two floats that don't say which: neither is guessed
{ const c = structuredClone(cfg); c.elements.find(e => e.name.startsWith('BR_4')).bru.name = 'FS 1'; c.elements.find(e => e.name.startsWith('BR_4')).label = 'FS 1';
  c.elements[3].name = 'BR_4_DI_FLOAT'; c.elements.push(el('BR_6_DI_FLOAT', 'digitalIn'));
  assert.equal(brewJobsFromBuild(c).Sparge_Float, undefined); }
console.log('brew jobs from import tests passed');
process.exit(0);
