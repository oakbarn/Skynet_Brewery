// The Transfer Profile (OakBarn Brewery, 2026-11-20 and 2026-12-03, Rule 16.15): node --no-warnings test/transfers.test.js
// transfer "row", litres sets the manifold, times rate x litres from when the flow starts, turns it all off, asks the Measured Volume
// (that becomes the Vessel's Current Volume) and learns the rate (Low under 12 L, Regular 12 L and over, off by more than 0.049 asks).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { clock } from '../lib/simclock.js';
import { SCHEMA_KEYS } from '../lib/schemas.js';
import * as T from '../public/transfers.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = path.join(ROOT, 'samples', 'configs');
const clone0 = x => JSON.parse(JSON.stringify(x));

// ---- lib/transfers.js ----
assert.equal(T.column(11.9), 'low'); assert.equal(T.column(12), 'regular');
assert.equal(T.rateShown(10, 'US'), 37.85412, 's/L shown as s/gal with US'); assert.equal(T.rateShown(10, 'Metric'), 10);
assert.ok(Math.abs(T.rateStored(37.85, 'US') - 10) < 0.01); assert.equal(T.rateStored('', 'US'), null);
assert.equal(T.volShown(37.854, 'US'), 10); assert.ok(Math.abs(T.volStored(10, 'US') - 37.854) < 0.01);
// Low = Regular x the Low factor, one per Schema, 0.85 to start (OakBarn Brewery, 2026-12-04)
{ const r = T.cleanRow({ name: 'x', to: 'A', regular: { rate: 2, hist: [] } }); assert.equal(T.rateFor(r, 20), 2); assert.equal(T.rateFor(r, 5), 1.7); assert.equal(T.rateFor(r, 5, 1.1), 2.2); assert.equal(T.rateFor({ regular: {} }, 5), null); assert.equal(T.cleanLowFactor('x'), 0.85); }
// off by more than 0.049 s/gal (s/L with Metric) asks; closer is good (OakBarn Brewery, 2026-12-04)
assert.equal(T.judge([], 5, null).first, true, 'no saved rate: the first one');
const sl = g => g / T.L_PER_GAL;
assert.equal(T.judge([1], sl(6.04), sl(6)).ask, false, '0.04 s/gal off: good');
assert.equal(T.judge([1], sl(6.05), sl(6)).ask, true, '0.05 s/gal off: offered');
assert.equal(T.judge([1], 1.06, 1, 'Metric').ask, true, 'Metric: 0.06 s/L off: offered');
assert.equal(T.rateShown(sl(6.123456), 'US'), 6.12346, '5 decimals');
{ const r = T.cleanRow({ name: 'x', to: 'A' }); T.learn(r, 'low', 4, true); T.learn(r, 'low', 6, 'keep'); assert.deepEqual(r.low, { hist: [4, 6], rate: 5 }, 'good: it counts, the saved rate is the average (Rule 16.15, keep 5 and average)'); T.learn(r, 'low', 9, false); assert.equal(r.low.hist.length, 2, 'Keep the saved rate keeps nothing'); T.learn(r, 'low', 5, true); assert.equal(r.low.rate, 5); for (const x of [10, 10, 10, 10, 10]) T.learn(r, 'low', x, true); assert.equal(r.low.rate, 10, 'only the last 5 count'); }
assert.equal(T.findRow([{ name: 'Tap Water to HLT' }], 'tap_water~to  hlt')?.name, 'Tap Water to HLT', 'any capitals, ~ or _');
{
  const rows = T.suggestRows([{ name: 'HLT_Vessel', label: 'HLT' }, { name: 'MLT_Vessel', label: 'Mash tun' }], [{ name: 'Mine', from: 'Tap Water', to: 'HLT_Vessel', open: ['a'] }]);
  assert.equal(rows.length, 4, 'Tap Water to each Vessel and each Vessel to the other; a row already there is kept');
  assert.equal(rows[0].name, 'Mine'); assert.deepEqual(rows[0].open, ['a']);
  assert.deepEqual(rows.map(r => r.name).slice(1), ['Tap Water to Mash tun', 'HLT to Mash tun', 'Mash tun to HLT']);
}
assert.ok(SCHEMA_KEYS.includes('transfers'), 'each Schema keeps its own Transfer Profile');
assert.equal(compile('transfer "Tap Water to HLT", 20').errors.length, 0);
assert.match(compile('transfer "Tap Water to HLT"').errors.map(e => e.msg).join(), /transfer needs the Transfer Profile row and the litres/);

// the sample and the default Schema have the same sample Transfer Profile (Rule 15.3), every name in it is on the Schema
for (const f of [path.join(SAMPLES, 'three-vessel-one-pump', 'config.json'), path.join(ROOT, 'config', 'brewery.json')]) {
  const c = JSON.parse(fs.readFileSync(f, 'utf8')), names = new Set([...c.elements.map(e => e.name), ...c.graphics.map(g => g.name).filter(Boolean)]);
  assert.equal(c.transfers?.length, 8, `${f}: eight rows (the 8th pushes the Manifold, 2026-12-29)`);
  for (const r of c.transfers) for (const n of [...r.open, ...r.close]) assert.ok(names.has(n), `${r.name}: ${n} is on the Schema`);
  // each row picks its Skynet Manifold Set of the same name (Rule 16.17, 2026-12-13): the Set sets the valves, the row turns the pump on last
  for (const r of c.transfers) { const m = c.manifoldSets.find(x => x.name === r.set); assert.ok(m?.skynet, `${r.name}: its Skynet Manifold Set`); for (const s of m.steps) assert.ok(names.has(s.valve), `${m.name}: ${s.valve} is on the Schema`); }
  assert.deepEqual(c.transfers.find(r => r.name === 'HLT to Mash tun').open, ['BM_22_DO@Pump_Pump_BH'], 'the pump starts last, after the Set');
  assert.deepEqual(c.manifoldSets.find(r => r.name === 'HLT to Mash tun').steps.filter(s => s.open).map(s => s.valve).slice(-2), ['BM_24_DO@Valve_E_HLT~out_BH', 'BM_27_DO@Valve_E_To~mash~tun_BH']);
}

// the first fill: 1 minute, 30 s into a vessel of 5 gal or less (OakBarn Brewery, 2026-12-04)
assert.equal(T.calSec({ volume: 10 }), 60); assert.equal(T.calSec({ volume: 5 }), 30); assert.equal(T.calSec({ volume: 18.9, units: 'Metric' }), 30);
assert.equal(T.calSec({ volume: 20, units: 'Metric' }), 60); assert.equal(T.calSec(null), 60);
// the First fill seconds can be changed on the Transfer Profile
assert.equal(T.calSec({ volume: 10 }, { sec: 90, smallSec: 20 }), 90); assert.equal(T.calSec({ volume: 4 }, { sec: 90, smallSec: 20 }), 20);
assert.deepEqual(T.cleanFirst({ sec: 'x', smallSec: -3 }), { sec: 60, smallSec: 30, handSec: 20 });
assert.equal(T.cleanFirst({ handSec: 0 }).handSec, 0, '0 = no wait'); assert.equal(T.cleanFirst({ handSec: -1 }).handSec, 20);

// ---- the engine on the 3 Vessel sample ----
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'xfer'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const hw = new Hardware(store);
loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine: eng, hw });
store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), units: 'US' };
assert.equal(store.config.transfers?.length, 8, 'the sample loads its Transfer Profile');
const until = async (f, ms = 15000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const on = n => !!store.getProp(n, 'state');
const asked = p => eng.valveList().find(a => a.ask && a.process === p);
// 1. and 2. the From and To volumes are confirmed first (OakBarn Brewery, 2026-12-04); Tap Water is not asked
// a vessel measured in the last 15 minutes with nothing moved since is not asked again (Rule 16.24): here, as if measured long ago
const measuredLongAgo = () => { for (const g of store.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0; };
const passVols = async (p, words) => { for (const w of words) { measuredLongAgo(); const a = await until(() => asked(p)?.label?.includes(`(${w}), then press Done`) && asked(p)); assert.ok(a, `${p}: the ${w} volume is confirmed first`); eng.confirmValve(a.name, a.input.value); await until(() => !asked(p)?.label?.includes(`(${w}), then press Done`)); } };
// the manifold check (Rule 16.17), asked before every flow: Yes
const passCheck = async p => { const a = await until(() => asked(p)?.good && /set correctly/.test(asked(p).label) && asked(p)); assert.ok(a, `${p}: the manifold check`); eng.confirmValve(a.name, 'yes'); await until(() => asked(p) !== a); };
const row = n => store.config.transfers.find(r => r.name === n);
const vessel = n => store.config.graphics.find(g => g.name === n);
const HLTOUT = 'BM_24_DO@Valve_E_HLT~out_BH', TOMLT = 'BM_27_DO@Valve_E_To~mash~tun_BH', PUMP = 'BM_22_DO@Pump_Pump_BH', TOHLT = 'BM_34_DO@Valve_E_To~HLT_BH', MAN = 'BM_33_DO@Valve_E_Manifold~Valve_WA';

// 1) a saved Regular rate: 0.1 s/L, 30 L = 3 s. The chain opens, the pump last; all off after; Measured Volume asked
row('HLT to Mash tun').regular = { rate: 0.1, hist: [0.1, 0.1, 0.1] };
vessel('HLT_Vessel').currentVolume = 40; vessel('MLT_Vessel').currentVolume = 0;
eng.write('t_strike', '//t\ntransfer "HLT to Mash tun", 30\n');
store.setProp(TOHLT, 'state', true, 'script');
const MVHLT = 'wgt_MV_HLT~out_BH';
eng.start('t_strike', 'user');
await passVols('t_strike', ['From', 'To']);
// the Manifold Set (Rule 16.17): the motorized valves move, then ALWAYS the one blue check (the Manual outlet valve marked by hand);
// the Isolation Valve (To Mash tun) waits for the check and the pump
let blue = await until(() => asked('t_strike')?.good && asked('t_strike'));
assert.ok(blue, 'the check: the Process waits');
assert.match(blue.label, /Is the manifold "HLT to Mash tun" set correctly\? Set the valves marked by hand first\./); assert.ok(blue.label.includes('✋ by hand'));
assert.ok(blue.label.includes('(Isolation Valve: after the flow starts)'));
assert.ok(!on(PUMP), 'no flow yet: the time starts after the check');
assert.ok(on(HLTOUT) && !on(TOMLT), 'the Isolation Valve is not open yet');
eng.confirmValve(blue.name, 'yes');                       // Yes once it is open by hand
assert.ok(await until(() => on(PUMP)), 'the pump starts');
assert.ok(on(HLTOUT) && on(TOMLT), 'its valves open'); assert.ok(!on(TOHLT), 'a valve not in the path is closed first');
const t0 = clock.now();
let a = await until(() => asked('t_strike'));
assert.ok(a, 'the Measured Volume is asked');
assert.ok(clock.now() - t0 >= 2500, 'it ran about 3 s (rate x litres)');
assert.ok(clock.now() - t0 >= 5500, 'plus 3 s for the motorized valves\' travel (Flow Time Factor, a pump stops the flow), and the flow ran 3 s at full flow');
assert.ok(!on(PUMP) && !on(HLTOUT) && !on(TOMLT), 'everything Skynet switches is off before the question');
assert.ok(on(MVHLT), 'the Manual outlet valve stays open: the pump and motorized valves stopped the flow');
assert.match(a.label, /HLT to Mash tun: the flow ran 3 s\. Measure the volume in Mash tun and type it \(gal\)\./);
assert.equal(a.input.value, '', 'the box is empty (Rule 16.24): only a typed number is a Measured Volume');
assert.equal(a.input.est, '7.93 gal', 'Skynet\'s estimate beside it, in gallons');
assert.match(a.label, /Skynet estimates 7\.93 gal/);
eng.confirmValve(a.name, '7.93');            // about 30 L: close to the saved rate
a = await until(() => asked('t_strike')?.good && asked('t_strike'));
assert.match(a.label, /The SPG is good\./, 'the blue pop-up'); eng.confirmValve(a.name);
assert.ok(await until(() => eng.list().find(x => x.name === 't_strike')?.state !== 'running'), 'the Process goes on');
assert.ok(Math.abs(vessel('MLT_Vessel').currentVolume - 30.02) < 0.05, 'the Measured Volume is the Mash tun\'s Current Volume (litres)');
assert.ok(Math.abs(vessel('HLT_Vessel').currentVolume - 9.98) < 0.05, 'the HLT lost what moved');
assert.equal(row('HLT to Mash tun').regular.hist.length, 4, 'the rate is kept in the history');
// each rate is also a gGlobal, seconds per gallon (OakBarn Brewery, 2026-12-04: "gV_SPG_FromVessel_to_ToVessel")
const GR = 'gV_SPG_Hot~liquor~tank_Mash~tun';
assert.equal(T.rateGlobalName('Mash Tun', 'Brew Kettle'), 'gV_SPG_Mash~Tun_Brew~Kettle'); assert.equal(T.rateGlobalName('Tap Water', 'HLT'), 'gV_SPG_Tap_HLT');
assert.equal(T.rateGlobalName('A', 'B', 2), 'gV_SPG_A_B_2', 'a second row with the same From and To');
assert.equal(store.get(GR)?.type, 'gGlobal', 'the rate gGlobal is made'); assert.equal(store.getProp(GR, 'value'), T.spgOf(row('HLT to Mash tun').regular.rate), 'it holds the saved rate in s/gal');
assert.equal(store.get('gV_SPG_Hot~liquor~tank_Mash~tun_Low'), undefined, 'one gGlobal per path');
assert.equal(store.getProp('gV_SPG_Tap_Boil~kettle', 'value'), 0, 'no rate yet: 0');

// 1a) a Process sets the gGlobal: the next transfer uses it and the row follows
store.setProp(GR, 'value', T.spgOf(0.2), 'script');
eng.write('t_set', '//t\ntransfer "HLT to Mash tun", 1\n'); eng.start('t_set', 'user');
await passVols('t_set', ['From', 'To']);
assert.ok(await until(() => Math.abs((row('HLT to Mash tun').regular.rate ?? 0) - 0.2) < 1e-5), 'started');
assert.ok(Math.abs(row('HLT to Mash tun').regular.rate - 0.2) < 1e-5, 'the row took the rate a Process set');
eng.stop('t_set'); await until(() => eng.list().find(x => x.name === 't_set')?.state !== 'running');
row('HLT to Mash tun').regular.rate = 0.1; store.setProp(GR, 'value', T.spgOf(0.1), 'script');
// 1c) off by more than 0.049 s/gal: offered, the user decides
vessel('HLT_Vessel').currentVolume = 40; vessel('MLT_Vessel').currentVolume = 0;
eng.start('t_strike', 'user');
await passVols('t_strike', ['From', 'To']);
await passCheck('t_strike');
a = await until(() => asked('t_strike')?.label?.includes('the flow ran') && asked('t_strike'));
eng.confirmValve(a.name, '6');               // 22.7 L in 3 s: about 0.5 s/gal against 0.379
a = await until(() => asked('t_strike')?.choices && asked('t_strike'));
assert.match(a.label, /the saved rate is 0\.37854 s\/gal \(off by 0\.1\d+\)\. Save the new rate\?/);
assert.notEqual(eng.pressDone(), '', 'a choice is left for a person (voice Done does not answer it)');
eng.confirmValve(a.name, 'no');
assert.ok(await until(() => eng.list().find(x => x.name === 't_strike')?.state !== 'running'));
assert.equal(row('HLT to Mash tun').regular.rate, 0.1, 'Keep the saved rate');
// 1b) Stop while it flows: the pump and the motorized valves go off
eng.start('t_strike', 'user');
await passVols('t_strike', ['From', 'To']);
await passCheck('t_strike');
assert.ok(await until(() => on(PUMP)), 'flowing again');
eng.stop('t_strike');
assert.ok(await until(() => !on(PUMP) && !on(HLTOUT) && !on(TOMLT)), 'Stop turns the chain off');
assert.ok(await until(() => eng.list().find(x => x.name === 't_strike')?.state !== 'running'));
vessel('HLT_Vessel').currentVolume = 40;

// 1d) a hand valve in the path and no Isolation Valve (OakBarn Brewery, 2026-12-13: "Flow started (a fix amount of seconds for the
// user) unless there is a isolation valve"; "for pump flows also"): after the check and the pump, the hand valve seconds, then the time
{
  const set = store.config.manifoldSets.find(m => m.name === 'HLT to Mash tun'), isoStep = set.steps.find(x => x.iso);
  isoStep.iso = false; store.config.transferFirst = { ...(store.config.transferFirst ?? {}), handSec: 2 };
  vessel('HLT_Vessel').currentVolume = 40; vessel('MLT_Vessel').currentVolume = 0;
  const said = [], print0 = eng.print; eng.print = (pn, m) => { said.push(m); return print0.call(eng, pn, m); };
  eng.start('t_strike', 'user');
  await passVols('t_strike', ['From', 'To']);
  await passCheck('t_strike');
  const t1 = clock.now();
  assert.ok(await until(() => said.some(m => /HLT to Mash tun: 2 s to open the hand valve/.test(m))), said.join('\n'));
  const q = await until(() => asked('t_strike')?.label?.includes('the flow ran') && asked('t_strike'));
  assert.ok(clock.now() - t1 >= 2000 + 2500, 'the hand valve seconds come before the flow time');
  assert.match(q.label, /the flow ran 3 s/, 'the wait is not counted as flow');
  eng.stop('t_strike'); await until(() => eng.list().find(x => x.name === 't_strike')?.state !== 'running');
  eng.print = print0; isoStep.iso = true; delete store.config.transferFirst.handSec;
}

// 2) no rate yet: a 1 minute calibration (the HLT is 10 gal) (the clock runs 100 times as fast), then the rest at the rate just learned
clock.setSpeed(100);
vessel('HLT_Vessel').currentVolume = 0;
eng.write('t_fill', '//t\ntransfer "Tap Water to HLT", 50\n');
eng.start('t_fill', 'user');
await passVols('t_fill', ['To']);
a = await until(() => asked('t_fill')?.good && asked('t_fill'));
assert.match(a.label, /Is the manifold "Tap Water to HLT" set correctly\?/, 'asked before tap water flows, all motorized too');
assert.ok(on(TOHLT) && !on(MAN), 'the Isolation Valve (the supply) waits for the check');
assert.equal(eng.pressDone(''), '', 'Done (MQTT or voice) = Yes');
assert.ok(await until(() => on(MAN) && on(TOHLT)), 'the manifold is set and the supply valve opens');
a = await until(() => asked('t_fill'));
assert.match(a.label, /the flow ran (59|6\d) s/, 'a 60 s calibration');
assert.ok(!on(MAN), 'the supply valve closes');
eng.confirmValve(a.name, '10');             // 10 gal in 60 s = 6 s/gal
a = await until(() => asked('t_fill')?.good && asked('t_fill'));
assert.match(a.label, /this fill ran at 6(\.\d+)? s\/gal\. It is the first one measured, so it is saved as the starting rate\./);
eng.confirmValve(a.name);
assert.ok(await until(() => Math.abs(T.rateShown(row('Tap Water to HLT').regular.rate, 'US') - 6) < 0.3), 'the Regular rate is saved');
a = await until(() => asked('t_fill')?.good && /set correctly/.test(asked('t_fill').label) && asked('t_fill'));
eng.confirmValve(a.name, 'yes');
assert.ok(await until(() => on(MAN)), 'the rest (about 3.2 gal) runs at the new rate');
a = await until(() => asked('t_fill')?.label?.includes('the flow ran') && asked('t_fill'));
assert.ok(!on(MAN), 'off again');
assert.equal(a.input.est, '13.21 gal', 'it should hold 50 L now (Skynet\'s estimate beside the empty box)');
eng.confirmValve(a.name, '13.2');
a = await until(() => (asked('t_fill')?.choices || asked('t_fill')?.good) && asked('t_fill'));      // 12.1 L moved: the 2nd Regular rate
assert.ok(a, 'the 2nd rate is checked');
if (a.choices) { eng.confirmValve(a.name, 'no'); assert.ok(await until(() => !asked('t_fill'))); assert.equal(row('Tap Water to HLT').regular.hist.length, 1, 'Keep the saved rate keeps nothing'); }
else { eng.confirmValve(a.name); assert.ok(await until(() => !asked('t_fill'))); assert.equal(row('Tap Water to HLT').regular.hist.length, 2, 'good: kept in the history'); }
assert.ok(await until(() => eng.list().find(x => x.name === 't_fill')?.state !== 'running'), 'done');
assert.ok(Math.abs(vessel('HLT_Vessel').currentVolume - T.volStored(13.2, 'US')) < 0.01, 'the HLT holds what was measured');
clock.setSpeed(1);

// 2b) 0 liters (a Recipe with no sparge water): nothing moves, it goes straight on
eng.write('t_zero', '//t\ntransfer "HLT to Mash tun", 0\n');
eng.start('t_zero', 'user');
assert.ok(await until(() => eng.list().find(x => x.name === 't_zero')?.state !== 'running')); assert.ok(!asked('t_zero'), 'nothing asked');

// 3) HLT_Vessel.volume (what is in it), .capacity (Stated Vol) and .calcMax (Calc Vol) in a Process: litres inside, gallons in a message
assert.deepEqual(eng.check('//t\nHLT_Vessel.volume = 0\nprint HLT_Vessel.volume + HLT_Vessel.capacity + HLT_Vessel.calcMax\n').errors, [], 'a Vessel has .volume, .capacity, .calcMax');
assert.match(eng.check('//t\nHLT_Vessel.capacity = 10\n').errors[0]?.msg ?? '', /read only/, '.capacity is read only');
assert.match(eng.check('//t\nHLT_Vessel.calcMax = 10\n').errors[0]?.msg ?? '', /read only/, '.calcMax is read only');
assert.ok(eng.check('//t\nprint HLT_Vessel.currentVolume\n').errors.length, '.currentVolume is now .volume');
{ const hv = vessel('HLT_Vessel'); assert.ok(Math.abs(eng._vesselVolValue({ g: hv, what: 'capacity' }) - (hv.units === 'Metric' ? hv.volume : hv.volume * T.L_PER_GAL)) < 0.01, '.capacity = Stated Vol in litres');
  assert.ok(eng._vesselVolValue({ g: { ...hv, units: 'US', diameter: 16, vheight: 16 }, what: 'calcMax' }) > 50, '.calcMax from Diameter and Height'); }
assert.ok(eng.check('//t\nHLT_Vessel.nothere = 0\n').errors.length, 'but not any word');
eng.write('t_cv', '//t\nHLT_Vessel.volume = 37.854\nHLT_Vessel.volume += 1\nprint "HLT holds " + HLT_Vessel.volume + " gal"\n');
const said = []; eng.on('print', (n, t) => { if (n === 't_cv') said.push(t); });
const logs = []; const was = eng.print.bind(eng); eng.print = (n, t) => { if (n === 't_cv') logs.push(t); return was(n, t); };
eng.start('t_cv', 'user');
assert.ok(await until(() => eng.list().find(x => x.name === 't_cv')?.state !== 'running'));
assert.ok(Math.abs(vessel('HLT_Vessel').currentVolume - 38.854) < 0.001, 'set in litres');
assert.match(logs.join('|'), /HLT holds 10\.26 gal/, 'shown in gallons');
eng.print = was;

// 4) no such row: a plain error
eng.write('t_bad', '//t\ntransfer "Nowhere", 5\n');
const errs = []; eng.on('error', e => errs.push(e));
eng.start('t_bad', 'user');
assert.ok(await until(() => eng.list().find(x => x.name === 't_bad')?.state !== 'running'));

// 5) the sample's SPG_Calibrate (OakBarn Brewery, 2026-12-04: "SPG Steps in Order": tap water into each vessel, then vessel to vessel).
// The rates start empty, so each first transfer runs the First fill; a brewer answers every pop-up as Skynet fills it in.
for (const r of store.config.transfers) { r.regular = { hist: [] }; r.low = { hist: [] }; }
const calText = fs.readFileSync(path.join(SAMPLES, 'three-vessel-one-pump', 'processes', 'SPG_Calibrate.txt'), 'utf8');
assert.deepEqual(eng.check(calText).errors, [], 'SPG_Calibrate has no errors');
eng.write('SPG_Calibrate', calText);
const moved = [];
const answer = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'SPG_Calibrate') {
  if (v.widget || v.confirm) { try { eng.confirmValve(v.name); } catch { store.setProp(v.name, 'state', v.open, 'ui'); } continue; }
  const ran = v.label.match(/the flow ran (\d+) s/);
  if (ran) { moved.push(v.label.split(':')[0]); v.answer = Number(v.input.value) + Number(ran[1]) / 2; v.done = true; continue; }      // measured: 2 s for each liter
  if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; } }, 20);
clock.setSpeed(1000);
eng.start('SPG_Calibrate', 'user');
const calEnd = await until(() => eng.list().find(x => x.name === 'SPG_Calibrate')?.state !== 'running', 60000);
assert.ok(calEnd, 'SPG_Calibrate ends');
clearInterval(answer); clock.setSpeed(1);
for (const n of ['Tap Water to HLT', 'Tap Water to Mash tun', 'Tap Water to Boil kettle', 'HLT to Boil kettle', 'HLT to Mash tun', 'Mash tun to Boil kettle'])
  assert.ok(moved.includes(n), `SPG_Calibrate moved ${n} (${moved})`);
assert.ok(moved.indexOf('Tap Water to Boil kettle') < moved.indexOf('HLT to Boil kettle'), 'tap water first, then vessel to vessel');
for (const n of ['Tap Water to HLT', 'HLT to Mash tun', 'Mash tun to Boil kettle']) assert.ok(row(n).regular.rate > 0, `${n} has a rate now`);
// 6) the Water Tab fill buttons (OakBarn Brewery, 2026-12-04: "This same Transfer Process became part of the Water Tab"): asked how
// much in the Units, then the same transfer. 10 gal with US fills by the "Tap Water to HLT" rate and becomes its Measured Volume.
{
  const fillText = fs.readFileSync(path.join(SAMPLES, 'three-vessel-one-pump', 'processes', 'Manifold_Fill_HLT.txt'), 'utf8');
  assert.deepEqual(eng.check(fillText).errors, [], 'Manifold_Fill_HLT has no errors');
  assert.ok(store.get('gV_Fill_Volume'), 'the sample has the gGlobal gV_Fill_Volume');
  assert.ok(store.config.elements.some(e => e.type === 'processWidget' && e.process === 'Manifold_Fill_HLT' && e.workspace === 'Water'), 'Fill Hot liquor tank is on the Water Tab');
  eng.write('Manifold_Fill_HLT', fillText);
  const asked = [];
  const ans = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'Manifold_Fill_HLT') {
    if (v.widget || v.confirm) { try { eng.confirmValve(v.name); } catch { store.setProp(v.name, 'state', v.open, 'ui'); } continue; }
    asked.push(v.label);
    if (v.input && !v.input.keep && v.input.name === 'gV_Fill_Volume') { store.setProp('gV_Fill_Volume', 'value', 10, 'ui'); v.done = true; continue; }
    if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; } }, 20);
  clock.setSpeed(1000);
  eng.start('Manifold_Fill_HLT', 'user');
  const fillEnd = await until(() => eng.list().find(x => x.name === 'Manifold_Fill_HLT')?.state !== 'running', 60000);
  clearInterval(ans); clock.setSpeed(1);
  assert.ok(fillEnd, 'Manifold_Fill_HLT ends');
  assert.ok(asked.some(t => /How much water into the Hot liquor tank\? Type it in (gal|L)/.test(t)), `asked how much (${asked})`);
  assert.ok(asked.some(t => /^Tap Water to HLT/.test(t)), `the transfer ran (${asked})`);
}
// 7) the Water Tab and the SPG Tab made for any Schema (OakBarn Brewery, 2026-12-04: "Water is Option in setup interview then on
// Hamburger Menu"; "if water chosen a second option for SPG"; public/watertabs.js): the Fill and SPG Calibrate Processes are written for
// the Schema's own vessels and rows, have no errors, and SPG Calibrate moves tap water into each vessel, then each vessel to every other.
{
  const W = await import('../public/watertabs.js');
  const vs = W.waterVessels(store.config.graphics), rows = store.config.transfers;
  assert.deepEqual(vs.map(v => v.name), ['HLT_Vessel', 'MLT_Vessel', 'BK_Vessel'], 'the vessels on a Tab, left to right');
  assert.equal(W.fillProcName(vs[1]), 'Manifold_Fill_Mash_tun');
  for (const v of vs) assert.deepEqual(eng.check(W.fillProcText(v, rows)).errors, [], `${W.fillProcName(v)} has no errors`);
  assert.match(W.fillProcText(vs[0], rows), /transfer "Tap Water to HLT", vVFill/, 'it fills by the row from Tap Water to that vessel');
  const all = T.suggestRows(vs, rows); store.config.transfers = all;
  for (const r of all) { r.regular = { hist: [] }; r.low = { hist: [] }; }
  const cal = W.spgCalText(vs, all, 'SPG_Calibrate_W');
  assert.deepEqual(eng.check(cal).errors, [], 'the SPG Calibrate made for the Schema has no errors');
  eng.write('SPG_Calibrate_W', cal);
  const moved2 = [];
  const ans2 = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'SPG_Calibrate_W') {
    if (v.widget || v.confirm) { try { eng.confirmValve(v.name); } catch { store.setProp(v.name, 'state', v.open, 'ui'); } continue; }
    const ran = v.label.match(/the flow ran (\d+) s/);
    if (ran) { moved2.push(v.label.split(':')[0]); v.answer = Number(v.input.value) + Number(ran[1]) / 2; v.done = true; continue; }
    if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; } }, 20);
  clock.setSpeed(1000);
  eng.start('SPG_Calibrate_W', 'user');
  assert.ok(await until(() => eng.list().find(x => x.name === 'SPG_Calibrate_W')?.state !== 'running', 120000), 'SPG Calibrate ends');
  clearInterval(ans2); clock.setSpeed(1);
  const vn = vs.map(v => v.name), paths = all.filter(r => (r.from === T.TAP || vn.includes(r.from)) && vn.includes(r.to) && !/^push the manifold/i.test(r.name));
  assert.equal(paths.length, 9, '3 from the tap and 6 vessel to vessel (Push the Manifold runs the same two vessels, so it is timed once)');
  for (const r of paths) assert.ok(moved2.includes(r.name), `SPG Calibrate moved ${r.name} (${moved2})`);
  assert.ok(moved2.indexOf('Tap Water to Boil kettle') < moved2.indexOf('HLT to Mash tun'), 'tap water first, then vessel to vessel');
  // a Process of the same name is never written over: the same words use it, other words get _2
  assert.equal(W.freeProcName('P', 'a', n => (n === 'P' ? '//P\na' : null)), 'P');
  assert.equal(W.freeProcName('P', 'b', n => (n === 'P' ? '//P\na' : null)), 'P_2');
  // what goes on the Tabs: nothing that is already there; SPG only with Water
  const have = { elements: clone0(store.config.elements), graphics: clone0(store.config.graphics) };
  assert.deepEqual(W.waterPlan({ vessels: vs, rows: all, pick: 'none', have }).tabs, [], 'No Water Tab: nothing');
  const pw = W.waterPlan({ vessels: vs, rows: all, pick: 'water', have });
  assert.deepEqual(pw.tabs, ['Water']);
  assert.equal(pw.elements.filter(e => e.type === 'processWidget' && !/^Manifold_Move_/.test(e.process)).length, 0, 'the sample already has its three Fill buttons');
  const empty = W.waterPlan({ vessels: vs, rows: all, pick: 'spg', have: { elements: [], graphics: [] } });
  assert.deepEqual(empty.tabs, ['Water', 'SPG']);
  assert.equal(empty.elements.filter(e => e.type === 'processWidget' && e.workspace === 'Water' && /^Manifold_Fill_/.test(e.process)).length, 3, 'a Fill button for each vessel');
  assert.equal(empty.graphics.filter(g => g.kind === 'override' && g.showWhen === 'water').length, 3, 'each with its Override, only while the water flows (Rule 16.11)');
  const spg = empty.elements.filter(e => e.type === 'gGlobal' && e.workspace === 'SPG');
  assert.equal(spg.length, all.length, 'one gV_SPG_ gGlobal on the SPG Tab for each row');
  assert.ok(spg.some(e => e.name === 'gV_SPG_Tap_Hot~liquor~tank') && spg.every(e => e.kind === 'value'), spg.map(e => e.name).join());
  assert.ok(empty.elements.some(e => e.workspace === 'SPG' && e.process === 'SPG_Calibrate'), 'the SPG Calibrate button');
  assert.ok(empty.elements.some(e => e.name === 'gV_Fill_Volume'), 'gV_Fill_Volume is made when it is missing');
  // the Vessel to Vessel grid (OakBarn Brewery, 2026-12-19, Interview 5.6: "a grid for Vessel to Vessel transfer were you can provide a
  // time for the transfer to take place"): a button per pair, a row per From vessel, a column per To vessel, under the Fill buttons
  const ew = W.waterPlan({ vessels: vs, rows: all, pick: 'water', have: { elements: [], graphics: [] } });
  const mv = ew.elements.filter(e => e.type === 'processWidget' && /^Manifold_Move_/.test(e.process));
  assert.equal(mv.length, 6, 'each vessel to each other vessel');
  const at = l => mv.find(e => e.label === l);
  assert.equal(at('Hot liquor tank to Mash tun').process, 'Manifold_Move_Hot_liquor_tank_to_Mash_tun');
  assert.equal(at('Hot liquor tank to Mash tun').y, at('Hot liquor tank to Boil kettle').y, 'one row per From vessel');
  assert.equal(at('Hot liquor tank to Mash tun').x, at('Boil kettle to Mash tun').x, 'one column per To vessel');
  const fillsBottom = Math.max(...ew.elements.filter(e => /^Manifold_Fill_/.test(e.process ?? '')).map(e => e.y + e.h));
  assert.ok(mv.every(e => e.y > fillsBottom), 'the grid is under the Fill buttons');
  const mo = ew.graphics.filter(g => g.kind === 'override' && /^Manifold_Move_/.test(g.process));
  assert.equal(mo.length, 6, 'each grid button has its Override');
  assert.ok(mo.every(g => g.showWhen === 'wait' && g.x === mo[0].x && g.y === mo[0].y), 'all in one spot, each only while its own transfer runs');
  assert.ok(ew.graphics.some(g => g.kind === 'text' && g.label === 'Vessel to Vessel'), 'the grid has its heading');
  // 2026-12-29 (OakBarn Brewery: "Water Tab is the same Water Tab on the Water Tab and SPG"): no minutes on either pick
  assert.ok(!ew.elements.some(e => e.name === 'gV_Transfer_Minutes'), 'Water Tab only: the grid asks how much too, no minutes gGlobal');
  assert.ok(!empty.elements.some(e => e.name === 'gV_Transfer_Minutes'), 'with the SPG Tab the grid asks how much');
  assert.equal(W.waterPlan({ vessels: vs, rows: all, pick: 'water', have: { elements: [...ew.elements], graphics: [...ew.graphics] } }).elements.filter(e => e.type === 'processWidget').length, 0, 'made twice: nothing added again');
  const tw = W.moveProcText(vs[0], vs[1], all, 'water'), ts = W.moveProcText(vs[0], vs[1], all, 'spg');
  assert.deepEqual(eng.check(tw).errors, [], 'the timed grid Process has no errors'); assert.deepEqual(eng.check(ts).errors, [], 'the SPG grid Process has no errors');
  assert.match(ts, /transfer "HLT to Mash tun", vVMove/); assert.equal(tw, ts, 'Water Tab only: the same Process as with the SPG Tab (2026-12-29)');
  assert.doesNotMatch(tw, /transfer_time|minutes/i, 'Water Tab only no longer asks minutes');
  assert.equal(W.moveProcText(vs[0], vs[0], all, 'water'), null, 'not a vessel to itself');
  // transfer_time: the row runs the minutes given; no volumes asked, no Measured Volume, no rate learned
  assert.match(compile('transfer_time "HLT to Mash tun"').errors.map(e => e.msg).join(), /transfer_time needs the Transfer Profile row and the minutes/);
  const row = all.find(r => r.name === 'HLT to Mash tun'), hist0 = JSON.stringify(row.regular);
  eng.write('Timed_W', 'transfer_time "HLT to Mash tun", 0.5\n');
  const asked3 = [];
  const ans3 = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'Timed_W') { asked3.push(v.label); if (v.choices) v.answer = v.choices[0][1]; v.done = true; } }, 20);
  clock.setSpeed(1000);
  eng.start('Timed_W', 'user');
  assert.ok(await until(() => eng.list().find(x => x.name === 'Timed_W')?.state !== 'running', 60000), 'transfer_time ends');
  clearInterval(ans3); clock.setSpeed(1);
  const log3 = eng.logs?.get?.('Timed_W')?.map?.(x => x.text ?? x).join('\n') ?? '';
  assert.ok(!asked3.some(t => /Measured Volume|confirm what is in/.test(t)), `no volumes asked (${asked3})`);
  assert.equal(JSON.stringify(row.regular), hist0, 'no rate learned');
  if (log3) assert.match(log3, /running 30 s/);
  // No Water Tab on the Setup Interview: a transfer asks its minutes and runs that long (no volumes, no rate learned); the minutes are kept
  { const bd0 = store.config.brewDefaults; store.config.brewDefaults = { ...(bd0 || {}), waterTabs: 'none' };
    eng.write('NoWT', 'transfer "HLT to Mash tun", 10\n');
    const asked4 = [];
    const ans4 = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'NoWT') { asked4.push(v.label); if (v.choices) v.answer = v.choices[0][1]; else if (/how many minutes/.test(v.label)) v.answer = '0.5'; v.done = true; } }, 20);
    clock.setSpeed(1000); eng.start('NoWT', 'user');
    assert.ok(await until(() => eng.list().find(x => x.name === 'NoWT')?.state !== 'running', 60000), 'the No Water Tab transfer ends');
    clearInterval(ans4); clock.setSpeed(1);
    assert.ok(asked4.some(t => /how many minutes/.test(t)), `the minutes are asked (${asked4})`);
    assert.ok(!asked4.some(t => /Measure the volume|confirm what is in/.test(t)), `no volumes asked (${asked4})`);
    assert.equal(JSON.stringify(row.regular), hist0, 'no rate learned');
    assert.equal(store.config.transfers.find(r => r.name === 'HLT to Mash tun').askMinutes, 0.5, 'the minutes typed are kept for next time');
    store.config.brewDefaults = bd0; }
  // Rule 16.15 (2026-12-24): a timed transfer into a vessel measured just before it asks its volume after; typed teaches the rate, empty does not
  for (const [typedAfter, learns] of [['', false], ['5', true]]) {
    const dest = eng._vesselOf('Mash tun') ?? eng._vesselOf('Mash_tun_Vessel'); assert.ok(dest, 'the Mash tun vessel');
    Object.assign(dest, { measVolume: 0, measAt: Date.now(), volAt: Date.now() - 1, currentVolume: 0 });
    const r0 = JSON.stringify(store.config.transfers.find(r => r.name === 'HLT to Mash tun').regular ?? null);
    eng.write('TimedM', 'transfer_time "HLT to Mash tun", 0.5\n');
    const asked5 = [];
    const ans5 = setInterval(() => { for (const v of eng.valveAsks.values()) if (!v.done && v.process === 'TimedM') { asked5.push(v.label); if (v.choices) v.answer = v.choices[0][1]; else if (/Measure it again/.test(v.label)) v.answer = typedAfter === '' ? null : typedAfter; v.done = true; } }, 20);
    clock.setSpeed(1000); eng.start('TimedM', 'user');
    assert.ok(await until(() => eng.list().find(x => x.name === 'TimedM')?.state !== 'running', 60000), 'the measured timed transfer ends');
    clearInterval(ans5); clock.setSpeed(1);
    assert.ok(asked5.some(t => /Measure it again/.test(t)), `measured before: the volume is asked after (${asked5})`);
    const r1 = JSON.stringify(store.config.transfers.find(r => r.name === 'HLT to Mash tun').regular ?? null);
    assert.equal(r1 !== r0, learns, learns ? 'a typed volume teaches the rate' : 'an empty box teaches nothing');
  }
  // Heat at a time (OakBarn Brewery, 2026-12-19: "a Delay of when to start but only for an electric heater to start"; a clock time):
  // a Heat button for each vessel with an electric element, right of the grid; it waits until the time of day, then heats
  const ehave = { elements: store.config.elements.filter(e => e.workspace !== 'Water' && !['gT_Heat_Start', 'gV_Heat_Temp'].includes(e.name)), graphics: store.config.graphics.filter(g => g.workspace !== 'Water') };
  const eh = W.waterPlan({ vessels: vs, rows: all, pick: 'water', have: ehave });
  const mvh = eh.elements.filter(e => e.type === 'processWidget' && /^Manifold_Move_/.test(e.process));
  const hb = eh.elements.filter(e => e.type === 'processWidget' && /^Heat_At_Time_/.test(e.process));
  assert.deepEqual(hb.map(e => e.label), ['Heat Hot liquor tank', 'Heat Boil kettle'], 'only the vessels with an electric element (no Mash tun)');
  assert.ok(hb.every(e => e.x > Math.max(...mvh.map(m => m.x + m.w))), 'right of the grid');
  assert.equal(eh.graphics.filter(g => g.kind === 'override' && /^Heat_At_Time_/.test(g.process) && g.showWhen === 'wait').length, 2, 'each with its Override');
  assert.ok(eh.elements.some(e => e.name === 'gT_Heat_Start' && e.kind === 'time') && eh.elements.some(e => e.name === 'gV_Heat_Temp'), 'the start time and temperature gGlobals');
  for (const v of [vs[0], vs[2]]) assert.deepEqual(eng.check(W.heatProcText(v, store.config.elements)).errors, [], `${W.heatProcName(v)} has no errors`);
  assert.equal(W.heatProcText(vs[1], store.config.elements), null, 'the Mash tun has no electric element');
  const ht = W.heatProcText(vs[0], store.config.elements);
  assert.match(ht, /wait_until gT_Heat_Start\nHLT_Vessel\.BM_8_DO@H_Element_HLT~element_BH\.setpoint = gV_Heat_Temp\nHLT_Vessel\.BM_8_DO@H_Element_HLT~element_BH = on/);
  const E = await import('../lib/engine.js');
  { const n = new Date(2026, 11, 19, 22, 0, 0).getTime(), hr = x => x / 3600000;
    assert.equal(hr(E.msUntil('05:30', n)), 7.5, 'tomorrow when the time has passed today'); assert.equal(hr(E.msUntil('23:00:00', n)), 1, 'later today');
    assert.throws(() => E.msUntil('soon', n), /not a time of day/); }
  assert.deepEqual(compile('wait_until "05:30:00"').errors, []);
  // it runs: waits until the time, then the element is on at the temperature
  eng.write('Heat_W', ht.replace('wait_until gT_Heat_Start', 'wait_until vTAt').replace(/^ask .*\n/gm, '').replace('wait_until vTAt', 'new datetime vTAt = now\nvTAt = now + 60000\nwait_until vTAt'));
  store.setProp('gV_Heat_Temp', 'value', 66, 'ui');
  const el = 'BM_8_DO@H_Element_HLT~element_BH';
  store.setProp(el, 'state', false, 'ui');
  clock.setSpeed(1000); eng.start('Heat_W', 'user');
  assert.ok(await until(() => eng.list().find(x => x.name === 'Heat_W')?.state !== 'running', 60000), 'Heat at a time ends');
  clock.setSpeed(1);
  assert.equal(store.getProp(el, 'state'), true, 'the element is on'); assert.equal(Number(store.getProp(el, 'setpoint')), 66, 'at the temperature typed');
}
console.log('transfers.test.js: ok');
process.exit(0);
