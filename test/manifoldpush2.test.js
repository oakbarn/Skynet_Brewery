// The 2 vessel Manifold push and the drain (Rule 17.32): node --no-warnings test/manifoldpush2.test.js
// OakBarn Brewery, 2026-12-29: "So Tap, alternate pumped water (Like a Digiboil) or an optional gravity drain on the manifold to drain WORT";
// his OK of the picture: "Tap water to the 1. Spot looks good"; "Optional ticks, but all three could be selected. And the optional drain on a
// Three Vessel as well, I have one"; "If a 2 Vessel brewer has more than 1, ask on brew day. On a 3 vessel with the HLT, the Drain is for cleaning"
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { premadeLayout, premadeSvg, mfOptShown, mfOptsClean, MF_OPTS, sharedSet1, sharedSet3, premadeSets, PUSH_SIDES } from '../public/premanifold.js';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- the ticks: off to start; the push ones only with 2 vessels, the drain with 2 or 3 vessels and a pump
for (const k of ['pushTap', 'pushPot', 'drain']) { assert.ok(MF_OPTS.some(([x]) => x === k), k); assert.equal(mfOptsClean({})[k], false, `${k} starts off`); }
assert.ok(mfOptShown('pushTap', { vessels: 2, pumps: 1 }) && mfOptShown('pushPot', { vessels: 2, pumps: 2 }));
assert.ok(!mfOptShown('pushTap', { vessels: 3, pumps: 1 }), 'with an HLT the HLT pushes');
assert.ok(mfOptShown('drain', { vessels: 3, pumps: 3 }) && mfOptShown('drain', { vessels: 2, pumps: 1 }) && !mfOptShown('drain', { vessels: 1, pumps: 1 }) && !mfOptShown('drain', { vessels: 2, pumps: 0 }));

// ---- the picture: each tick a valve place and an open end with its words, on every Manifold it belongs to
const all = { pushTap: true, pushPot: true, drain: true }, sides = L => L.spots.map(s => s.side);
for (const p of [1, 2]) { const L = premadeLayout(2, p, { opts: all }); for (const k of PUSH_SIDES) assert.ok(sides(L).includes(k), `2 vessels ${p} pump: ${k}`); assert.equal(L.ends.length, 3); }
for (const p of [1, 2, 3]) { const L = premadeLayout(3, p, { opts: all }); assert.ok(sides(L).includes('drain'), `3 vessels ${p} pump: the drain`); assert.ok(!sides(L).includes('pushTap') && !sides(L).includes('pushPot'), `3 vessels ${p} pump: no 2 vessel push`); }
assert.equal(premadeLayout(2, 1, {}).spots.filter(s => PUSH_SIDES.includes(s.side)).length, 0, 'nothing ticked: as before');
assert.equal(premadeLayout(2, 1, { opts: { pushTap: true } }).spots.find(s => s.side === 'pushTap').x, premadeLayout(2, 1, {}).vessels[0].outX, 'Tap Water in at the far end of the wort pipe, under the first vessel (his spot 1)');
const svg = premadeSvg({ vessels: 2, pumps: 1, labels: ['Mash Tun', 'Brew Kettle'], opts: all });
for (const w of ['>Tap Water<', '>Hot water<', '>Drain<']) assert.ok(svg.includes(w), w);

// ---- the Sets: the push row runs Tap Water in before the pump, through Pump 1 into the Boil Kettle; every other Set shuts the push and drain valves
const o = { idOf: n => n, isTap: n => n === 'Tap Water', pumpName: p => ['Pump 1', 'Pump 2'][p] ?? '' };
{ const V = [{ name: 'Mout', vessel: 'M', side: 'out', pump: 0, col: 0 }, { name: 'Min', vessel: 'M', side: 'in', pump: 0, col: 0 }, { name: 'Bout', vessel: 'B', side: 'out', pump: 0, col: 1 }, { name: 'Bin', vessel: 'B', side: 'in', pump: 0, col: 1 },
    { name: 'P1', side: 'pump', pump: 0 }, { name: 'TAP', side: 'tap', pump: 0 }, { name: 'PT', side: 'pushTap', pump: 0 }, { name: 'PP', side: 'pushPot', pump: 0 }, { name: 'D', side: 'drain', pump: 0 }];
  const m = sharedSet1(V, { name: 'Push the Manifold', from: 'Tap Water', to: 'B' }, o), open = m.steps.filter(s => s.open).map(s => s.valve);
  assert.deepEqual(open, ['PT', 'P1', 'Bin'], '2 vessels, 1 pump: the push Tap Water, the pump, into the kettle'); assert.equal(m.pump, 'Pump 1', 'the pump runs');
  const fill = sharedSet1(V, { name: 'Tap Water to Mash Tun', from: 'Tap Water', to: 'M' }, o);
  assert.deepEqual(fill.steps.filter(s => s.open).map(s => s.valve), ['TAP', 'Min'], 'a plain Tap Water fill uses the Tap Water line, no pump'); assert.equal(fill.pump, '');
  for (const r of [fill, sharedSet1(V, { name: 'M to B', from: 'M', to: 'B' }, o)]) for (const k of ['PT', 'PP', 'D']) assert.ok(r.steps.some(s => s.valve === k && !s.open), `${k} shut`);
  const made = premadeSets(V, [{ name: 'Push the Manifold', from: 'Tap Water', to: 'B', via: 'M' }], o);
  assert.equal(made.rows[0].set, 'Push the Manifold'); assert.deepEqual(made.rows[0].open, ['Pump 1']); }
{ const V = [{ name: 'Mout', vessel: 'M', side: 'out', pump: 0, col: 0 }, { name: 'Min', vessel: 'M', side: 'in', pump: 0, col: 0 }, { name: 'Bout', vessel: 'B', side: 'out', pump: 1, col: 1 }, { name: 'Bin', vessel: 'B', side: 'in', pump: 0, col: 1 },
    { name: 'A', side: 'split', row: 'a' }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 }, { name: 'PT', side: 'pushTap', pump: 0 }, { name: 'D', side: 'drain', pump: 0 }];
  const m = sharedSet3(V, { name: 'Push the Manifold', from: 'Tap Water', to: 'B' }, o);
  assert.deepEqual(m.steps.filter(s => s.open).map(s => s.valve), ['PT', 'P1', 'A', 'Bin'], '2 vessels, 2 pumps: in before Pump 1, across A into the kettle'); assert.equal(m.pump, 'Pump 1');
  assert.ok(sharedSet3(V, { name: 'B whirlpool', from: 'B', to: 'B' }, o).steps.some(s => s.valve === 'D' && !s.open), 'the drain shut'); }

// ---- the Build: the places on the Pre-Made Manifolds (premadeShared), the push row with no HLT, the valves named
const app = read('public/app.js');
for (const w of ["const pushKinds = ls.length === 2 ? ['pushTap', 'pushPot'].filter(k => opts[k]) : [];", 'if (leftK.length) stub(oaD, leftK[0], [col.ao, yO], DN);',
  "const st = lineStubs(x, yR + 40, k22, col.r1 < x ? RT : LT);", "const st = lineStubs(x, yR + 150, ['drain'], col.p2 > x ? LT : RT);", 'if (drainL) stubsDown(oaD, col.ao, yO, [\'drain\']);',
  "const pushFrom = hlt ? hlt.name : pm.some(g => g.pmSpot.side === 'pushTap') ? XFER_TAP : '';", "const PUSH_VALVE_WORDS = { pushTap: 'Push Tap Water', pushPot: 'Push Hot Water', drain: 'Drain' };",
  '&& mfOptShown(k, mfPlanOf(a))']) assert.ok(app.includes(w), w);

// ---- Brew Day: push_manifold
const SAMPLES = [path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')];
const { loadSample } = await import('../lib/samples.js');
const { Hardware } = await import('../lib/hardware.js');
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mp2'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { d, store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
const { d, store, engine, hw } = scratch();
loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine, hw });
assert.deepEqual(engine.check('push_manifold').errors, [], 'a Process command');
assert.match(engine.check('push_manifold 2').errors.map(e => e.msg).join(), /push_manifold takes nothing after it/);
const pm = (side, name) => ({ id: 'pm' + side, kind: 'ip', fitting: 'manualValve', workspace: 'BH', name, x: 0, y: 0, w: 60, h: 60, pmSpot: { side, vessel: '', pump: 0 } });
store.config.graphics.push(pm('drain', 'Drain'));
let w = engine.pushWays(); assert.ok(w.hlt); assert.deepEqual(w.ways, ['row'], 'with an HLT: the HLT pushes, the drain is for cleaning'); assert.equal(w.row, 'Push the Manifold');
// a 2 vessel Brewery: no HLT
for (const g of store.config.graphics) if (g.kind === 'vessel' && g.vtype === 'HLT') g.vtype = 'Other';
store.config.transfers = (store.config.transfers ?? []).filter(r => !/^push the manifold/i.test(r.name));
w = engine.pushWays(); assert.ok(!w.hlt); assert.deepEqual(w.ways, ['drain'], 'only the drain');
store.config.graphics.push(pm('pushPot', 'Push Hot Water'));
assert.deepEqual(engine.pushWays().ways, ['pot', 'drain']);
store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), units: 'Metric', pushL: 1 };
async function run(answer) {
  fs.writeFileSync(path.join(d, 'scripts', 'P.txt'), 'push_manifold\nprint "end"\n');
  const asks = [], out = []; engine.on('print', p => out.push(String(p.text)));
  const t = setInterval(() => { for (const v of engine.valveAsks.values()) if (v.ask && !v.done && v.process === 'P') { asks.push([v.label, (v.choices ?? []).map(c => c[1])]); if (v.choices?.length) v.answer = answer; v.done = true; } }, 20);
  engine.start('P', 'user');
  for (let i = 0; i < 300 && !out.includes('end'); i++) await new Promise(r => setTimeout(r, 20));
  clearInterval(t); engine.removeAllListeners('print'); return { asks, out };
}
let r = await run('drain');
assert.deepEqual(r.asks[0][1], ['pot', 'drain', 'skip'], 'more than one: Brew Day asks which (or skip)');
assert.match(r.asks[1][0], /Drain valve and let the wort left in the pipe and the pump run into a pitcher/);
r = await run('pot'); assert.match(r.asks[1][0], /pump about 1 L of hot water from your other pot/);
r = await run('skip'); assert.equal(r.asks.length, 1); assert.ok(r.out.some(x => /Push the Manifold: skipped/.test(x)));
store.config.graphics = store.config.graphics.filter(g => g.id !== 'pmpushPot');
r = await run('x'); assert.equal(r.asks.length, 1, 'one way: no question'); assert.match(r.asks[0][0], /Drain valve/);
store.config.brewDefaults.pushL = 0;
r = await run('x'); assert.equal(r.asks.length, 0); assert.ok(r.out.some(x => /Manifold Push Water is 0/.test(x)), '0: no push');
engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
// the Templates and the Brew Days use it
assert.ok(read('templates/process/Mash/Skynet_Mash_2_Vessel.txt').includes('push_manifold'));
console.log('manifold push 2 vessel: ok');
process.exit(0);
