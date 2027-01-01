// The 3 vessel 2 pump sample's Fly Sparge (OakBarn Brewery, 2026-12-27: "the fly sparge Version ... two flow meters into the 2 pump",
// "a float for fly sparge", "The float needs to be drop in as it would always need to be adjusted depending on batch size"): on the
// sample's own Brew House and Sets, the drop in float is asked for (its height set for this batch) before either pump starts, both
// Sets open together, the float runs Pump 1 both ways, and the Wort flow meter heats the kettle, warns of a low flow and stops the
// sparge at the Boil Volume while the Sparge flow meter warns only while Pump 1 runs (Rule 6.59, Rule 16.23).
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js';

const DIR = 'sample_schemas/three-vessel-two-pump';
const P1 = 'BM_22_DO@Pump_Pump_BH', P2 = 'BM_23_DO@Pump_Pump~2_BH', FL = 'BM_41_DI@Float_Sparge~float_BH';
const WF = 'BM_3_FLOW@FlowM_Wort~flow_BH', SF = 'BM_2_FLOW@FlowM_Sparge~flow_BH';
const cfg = JSON.parse(fs.readFileSync(DIR + '/config.json', 'utf8'));
const el = n => cfg.elements.find(e => e.name === n);
assert.equal(el(FL)?.floatMount, 'movable', 'the sparge float is a drop in (Movable) float');
assert.equal(el(WF)?.type, 'flowMeter'); assert.equal(el(SF)?.type, 'flowMeter');
for (const f of fs.readdirSync(DIR + '/processes').filter(f => f.endsWith('.txt'))) assert.deepEqual(compile(fs.readFileSync(`${DIR}/processes/${f}`, 'utf8')).errors, [], f + ' compiles');
const flowTxt = fs.readFileSync(DIR + '/processes/BrewDay_Flow.txt', 'utf8');
assert.ok(!/Pump~out_BH/.test(flowTxt), 'no 1 pump valve names left');
const a = flowTxt.indexOf('[Fly_Sparge]\n'), b = flowTxt.indexOf('[No_Boil]\n');      // the No Boil way (Rule 17.33) comes next
assert.ok(a > 0 && b > a, 'the Fly Sparge step is there');
const fly = flowTxt.slice(a, b);
const askAt = fly.indexOf('ask "Put the drop in float'), pumpAt = Math.min(...[P1, P2].map(p => fly.indexOf(p + ' = true')));
assert.ok(askAt > 0 && askAt < pumpAt && askAt < fly.indexOf('set_manifold'), 'the float is asked for before either pump starts');
assert.match(fly, /set its height for this batch/, 'the ask says to set its height for this batch');
assert.match(flowTxt, /if skn_rcp_Sparge_Type == "fly"\n\tgoto "Fly_Sparge"\nendif\n/, 'a Fly Sparge Recipe takes it');

// the Manifold push comes after the lauter, before the boil (test/nosparge.test.js runs it); 0 here keeps this test on the sparge
assert.ok(fly.indexOf('push_manifold') > fly.indexOf('Stop the lauter'), 'Push the Manifold after the lauter');
const nap = ms => new Promise(r => setTimeout(r, ms));
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skfs2-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify(cfg));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
const real = eng.recipe; eng.recipe = () => ({ ...real(), skn_rcp_Boil_Volume: 24, skn_rcp_Sparge_Type: 'fly', skn_rcp_Sparge_Temp: 76, skn_rcp_Push_Volume: 0 })      // the brewer's units are gallons: inside a Process the Boil Volume is still litres;
const out = []; eng.on('print', p => out.push(String(p.text)));
// the step on its own: up to the boil
const src = 'new string vSMsg\n' + fly.replace('goto "Pre_Boil_Readings"', 'print "end"').replace('read_volume "secondRun"\n', '');     // the volume ask has its own tests
assert.deepEqual(eng.check(src).errors, [], 'no errors on the sample');
fs.writeFileSync(path.join(d, 'scripts', 'fs.txt'), src);
const flow = (n, rate, total) => { store.setProp(n, 'rate', rate, 'hw'); if (total !== undefined) store.setProp(n, 'total', total, 'hw'); };
const on = n => store.getProp(n, 'value') === true;
const alarms = () => cfg.elements.filter(e => e.type === 'alarm').map(e => e.name).filter(n => store.getProp(n, 'active') === true);
const words = () => alarms().map(n => String(store.getProp(n, 'string') ?? '')).join(' | ');
const tapOff = () => { for (const n of alarms()) store.setProp(n, 'active', false, 'user'); };
async function until(test, what, ms = 4000) { const t0 = Date.now(); while (!test()) { if (Date.now() - t0 > ms) throw new Error(what + ' / ' + words() + ' / ' + out.slice(-4).join(' ; ')); await nap(20); } }
flow(WF, 0, 50); flow(SF, 0, 10);       // the meters count on from earlier transfers: the sparge counts from its own start
store.setProp(FL, 'value', false, 'hw');
eng.start('fs');
await until(() => /set its height for this batch/.test(words()), 'the float ask');
assert.ok(!on(P1) && !on(P2), 'no pump runs while the float is asked for');
tapOff();
// the blue Done list of each Set (Rule 16.17)
for (let i = 0; i < 80 && !(on(P1) && on(P2)); i++) { tapOff(); if (eng.valveList().length) eng.pressDone(''); await nap(100); }
await until(() => on(P1) && on(P2), 'both pumps run');
const inst = eng.running.get('fs');
for (const v of ['BM_24_DO@Valve_E_HLT~out_BH', 'BM_36_DO@Valve_E_Pump~1~in_BH', 'BM_30_DO@Valve_E_Pump~1~out_BH', 'BM_27_DO@Valve_E_To~mash~tun_BH',
  'BM_25_DO@Valve_E_Mash~tun~out_BH', 'BM_37_DO@Valve_E_Pump~2~in_BH', 'BM_35_DO@Valve_E_Pump~2~out_BH', 'BM_28_DO@Valve_E_To~kettle_BH']) assert.ok(on(v), v + ' open: both paths at once');
for (const v of ['BM_38_DO@Valve_E_Fly~sparge~upper_BH', 'BM_39_DO@Valve_E_Fly~sparge~lower_BH', 'BM_29_DO@Valve_E_To~fermenter_BH', 'BM_34_DO@Valve_E_To~HLT_BH', 'BM_26_DO@Valve_E_Kettle~out_BH']) assert.ok(!on(v), v + ' shut: the two paths kept apart');
flow(WF, 1); flow(SF, 1);
// the float, both ways
store.setProp(FL, 'value', true, 'hw'); await until(() => !on(P1), 'float made: Pump 1 off');
assert.ok(on(P2), 'the wort runs on');
store.setProp(FL, 'value', false, 'hw'); await until(() => on(P1), 'float open: Pump 1 on again');
// Light the Boil Kettle at its Safe Element Volume, counted from the sparge's start
const bk = cfg.graphics.find(g => g.kind === 'vessel' && /Kettle/i.test(g.vtype ?? ''));
const lightAt = Number(bk?.safeVolume) > 0 ? Number(bk.safeVolume) * (bk.units === 'US' ? 3.785 : 1) : 6;
flow(WF, 1, 50 + lightAt - 0.5); await nap(2300); assert.ok(!/Boil Kettle/.test(words()), 'not yet: the earlier total does not count: ' + words());
flow(WF, 1, 50 + lightAt + 0.5); await until(() => /Boil Kettle/.test(words()), 'the kettle heat alarm', 3000);
assert.ok(eng.running.get('fs') && !inst.waiting, 'it did not hold the sparge');
tapOff(); await nap(700);
// Low Flow: the wort, after the first minute
inst.vars.get('vV_Fly_Loops').val = 40;
flow(WF, 0.05); await until(() => /wort to the boil kettle has slowed/.test(words()), 'low wort flow', 9000);
flow(WF, 1); await until(() => !/wort to the boil kettle has slowed/.test(words()), 'the wort flow came back');
// the sparge water: not while the float holds Pump 1 off, yes while it runs
store.setProp(FL, 'value', true, 'hw'); flow(SF, 0); await nap(7500);
assert.ok(!/sparge water into the mash tun has slowed/.test(words()), 'no sparge Low Flow while the float stops Pump 1 on purpose');
store.setProp(FL, 'value', false, 'hw'); await until(() => /sparge water into the mash tun has slowed/.test(words()), 'low sparge flow', 22000);
flow(SF, 1); await until(() => !/sparge water into the mash tun has slowed/.test(words()), 'the sparge flow came back');
// Stop the Lauter at the Boil Volume: both pumps and every valve off, the ask holds
assert.equal(real().skn_rcp_Volume_Units, 'gal', 'this run is in gallons');
flow(WF, 1, 50 + 23); await nap(2300); assert.ok(on(P2), 'not at 23 litres (24 litres is 6.34 gal): no unit mix-up');
assert.equal(inst.vars.get('vV_Boil_L').val, 24, 'the Boil Volume in litres');
flow(WF, 1, 50 + 24.1); await until(() => !on(P1) && !on(P2), 'Skynet stopped the sparge');
await until(() => /Stop the lauter: the boil kettle has its [\d.]+ \w+ of wort, so Skynet turned both pumps off/.test(words()) && /Take the drop in float out/.test(words()), 'Stop the lauter ask');
for (const v of ['BM_24_DO@Valve_E_HLT~out_BH', 'BM_25_DO@Valve_E_Mash~tun~out_BH', 'BM_28_DO@Valve_E_To~kettle_BH']) assert.ok(!on(v), v + ' shut');
assert.ok(!out.includes('end'), 'held until it is answered');
tapOff(); await until(() => out.includes('end'), 'on to the boil');
eng.stopAll(); clearTimeout(store._persistTimer);
console.log('3 vessel 2 pump fly sparge tests passed');
process.exit(0);
