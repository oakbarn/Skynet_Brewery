// Estimated and Measured Volumes, the Brew Day readings and the numbers Skynet learns (OakBarn Brewery, 2026-12-24, Rule 16.24):
// node --no-warnings test/volumes.test.js
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { KEY } from '../lib/keys.js';
import * as V from '../public/volumes.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = path.join(ROOT, 'samples', 'configs');

// ---- hot and cold ----
assert.ok(Math.abs(V.waterDensity(20) - 0.99821) < 0.0001, 'water at 20 °C');
assert.ok(Math.abs(V.waterDensity(100) - 0.95835) < 0.0002, 'water at 100 °C');
assert.equal(V.to20(10, 20), 10); assert.equal(V.to20(10, null), 10, 'no temperature: as read');
assert.ok(V.to20(100, 100) < 96.1 && V.to20(100, 100) > 95.9, '100 L boiling is about 96 L at 20 °C');
// ---- significant: 2 standard deviations of the last 5, at least 2 % ----
assert.equal(V.significant([1, 1, 1, 1], 5), false, 'under 5 brews: never');
assert.equal(V.significant([4, 4.1, 3.9, 4, 4], 4.05), false, 'close');
assert.equal(V.significant([4, 4.1, 3.9, 4, 4], 5), true, 'far off');
assert.equal(V.significant([4, 4, 4, 4, 4], 4.05), false, 'no spread: the 2 % floor');
assert.equal(V.learnMode(null, 3), 'tell'); assert.equal(V.learnMode({ hist: [4, 4, 4, 4, 4] }, 4), 'quiet'); assert.equal(V.learnMode({ hist: [4, 4, 4, 4, 4] }, 6), 'ask');
const e1 = V.learnInto({ hist: [1, 2, 3, 4, 5] }, 6); assert.deepEqual(e1.hist, [2, 3, 4, 5, 6], 'the newest 5'); assert.equal(e1.value, 4, 'their average');
// ---- the losses: only Measured readings teach ----
const m = (l, t = null) => ({ l, t, l20: V.to20(l, t), measured: true });
const L = V.lossesFrom({ strike: m(30), firstRun: m(22), preBoil: m(28), postBoil: m(24), postChill: m(23), intoFerm: m(21), packaged: m(19) }, { grainKg: 7, mashDeadL: 1, boilHours: 1 });
assert.equal(L.grainAbsorption, 1, '(30 - 22 - 1) / 7 = 1 L/kg');
assert.equal(L.boilOff, 4, '28 - 24 in one hour');
assert.equal(L.systemLoss, 2); assert.equal(L.fermLoss, 2);
assert.equal(L.coolShrink, 4.2, '24 hot to 23 cold');
assert.deepEqual(V.lossesFrom({ preBoil: { l: 28, measured: false }, postBoil: m(24) }, { boilHours: 1 }), {}, 'an estimate teaches nothing');
assert.equal(V.lossesFrom({ strike: m(30), firstRun: m(5) }, { grainKg: 7 }).grainAbsorption, undefined, 'over 3 L/kg is a wrong reading');
assert.deepEqual(V.lossesFrom({ preBoil: m(0), postBoil: m(0) }, { boilHours: 1 }), {}, 'a 0 teaches nothing');
// ---- Skynet's estimate from the Recipe, for a vessel no transfer filled ----
const rc = { strikeLiters: 20, spargeLiters: 15, grainKg: 5, boilTime: 60 };
assert.equal(V.recipeEstimate('firstRun', {}, rc, { absorb: 1, deadL: 1 }), 14, '20 - 5 x 1 - 1');
assert.equal(V.recipeEstimate('secondRun', { firstRun: m(13) }, rc), 28, 'the 1st Running read + the sparge');
assert.equal(V.recipeEstimate('preBoil', { secondRun: m(28), flushPre: m(10), flushPost: m(8) }, rc), 30, 'the flush is part of the Pre Boil');
assert.equal(V.recipeEstimate('postBoil', { preBoil: m(30) }, rc, { boilOffLh: 4 }), 26);
assert.equal(V.recipeEstimate('intoFerm', { postChill: m(25) }, rc, { systemL: 2 }), 23);
assert.equal(V.recipeEstimate('strikeAdd', {}, rc), null, 'no estimate for an addition');
// ---- units ----
assert.equal(V.learnedShown('perHr', V.L_PER_GAL, 'US'), 1); assert.equal(V.learnedStored('perHr', 1, 'US'), 3.785);
assert.ok(Math.abs(V.learnedShown('perKg', 1, 'US') - 0.12) < 0.001, '1 L/kg = 0.12 gal/lb');
// ---- the store: by Tab (its hidden key), Boil Off by Boil Profile, a new Boil Profile borrows ----
const cfg = {};
V.setEntry(cfg, 'k1', 'boilOff', { value: 4, hist: [4] }, 'bp60');
assert.equal(V.entryOf(cfg, 'k1', 'boilOff', 'bp60').value, 4);
assert.deepEqual(V.boilOffFor(cfg, 'k1', 'bp90'), { value: 4, borrowed: 'bp60' });
assert.deepEqual(V.boilOffFor(cfg, 'k1', 'bp60'), { value: 4, borrowed: false });
assert.equal(V.boilOffFor(cfg, 'k2', 'bp60'), null, 'another Tab has its own');
assert.equal(V.entryOf({ learned: [{ tab: { _ref: 'r1' }, key: 'fermLoss', bp: '', value: 2 }] }, 'r1', 'fermLoss', '', t => t?._ref).value, 2, 'the browser finds it by _ref');
// ---- the Brew Report ----
const rows = V.reportRows({ recipe: 'Pale, "Ale"', date: '2026-12-24', readings: { preBoil: m(28, 60) }, learned: { boilOff: 3.785 }, eff: 72, comments: { hot: 'good day' } }, 'US');
assert.ok(rows.some(r => r[0] === 'Pre Boil Volume in the Boil Kettle' && r[2] === 'measured' && r[3] === '140 °F'));
assert.ok(rows.some(r => r[0] === 'Worked out: Boil Off' && r[1] === '1 gal/hr'));
assert.ok(rows.some(r => r[1] === 'good day')); assert.ok(rows.some(r => r[1] === '72 %'));
assert.ok(V.csvOf(rows).startsWith('Recipe,"Pale, ""Ale"""'), 'CSV quotes');

// ---- the engine on the 3 Vessel sample: read_volume, the learning pop-ups, brew_comment ----
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vols'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const hw = new Hardware(store);
loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine: eng, hw });
const c = store.config;
c.brewDefaults = { ...(c.brewDefaults ?? {}), units: 'Metric' };
const tab = c.workspaces.find(w => !w.build && w[KEY]);
c.recipe = { ...(c.recipe ?? {}), name: 'Test Ale', boilTime: 60, boilProfile: 'bp60', brewOn: { [KEY]: tab[KEY] } };
tab.equip = { units: 'Metric', ...(tab.equip ?? {}) };
const until = async (f, ms = 15000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const asked = p => eng.valveList().find(a => a.ask && a.process === p);
const answer = async (p, re, v) => { const a = await until(() => re.test(asked(p)?.label ?? '') && asked(p)); assert.ok(a, `${p}: asked ${re}`); eng.confirmValve(a.name, v); await until(() => asked(p) !== a); return a; };
eng.write('t_vol', '//t\nread_volume "preBoil"\nread_volume "postBoil"\nbrew_comment "hot"\n');
eng.start('t_vol', 'user');
const pre = await answer('t_vol', /Pre Boil Volume/, '28');
assert.equal(pre.input.value, '', 'an empty box'); assert.ok(/L$/.test(pre.input.est), 'with Skynet\'s estimate beside it');
await answer('t_vol', /Post Boil Volume/, '24');
await answer('t_vol', /Boil Off.*learned from this brew/, true);
await answer('t_vol', /Any comment/, 'went well');
await until(() => c.brewLog?.at(-1)?.comments?.hot);
const b = c.brewLog.at(-1);
assert.equal(b.recipe, 'Test Ale'); assert.equal(b.readings.preBoil.measured, true); assert.equal(b.comments.hot, 'went well');
assert.ok(b.learned.boilOff > 0, 'Boil Off worked out');
const en = V.entryOf(c, tab[KEY], 'boilOff', 'bp60'); assert.ok(en && en.hist.length === 1, 'saved by itself, by Boil Profile');
assert.equal(c.brewNow, null, 'the Hot Side comment closes the Hot Side');
// a blank box keeps the estimate and teaches nothing
eng.write('t_blank', '//t\nread_volume "postChill"\n');
eng.start('t_blank', 'user');
await answer('t_blank', /Post Chill Volume/, '');
await until(() => !asked('t_blank'));
assert.equal(c.brewLog.at(-1).readings.postChill.measured, false, 'blank = estimated');
console.log('volumes tests passed');
process.exit(0);
