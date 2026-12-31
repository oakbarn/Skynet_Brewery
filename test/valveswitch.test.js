// Switch Manual Valves to Motorized (Rule 6.62; OakBarn Brewery, 2026-12-31: "a quick method to switch out manual valves to motorized one
// and the Brew day to pick that up"). On both 3 Vessel samples: a full simulated Brew Day with the sample's Manual Valves, then every one
// switched (one Port and Dual Throw Open + Close Ports), then only some of them; each time the Brew Day runs to the end, the switched
// valves are never asked for by hand and are turned by Skynet, the ones left Manual are still asked for, every Process, Manifold Set and
// Transfer row names the new valves, and the boxes keep their size (Rule 5.29: a valve on a vessel stays in proportion).
// node --no-warnings test/valveswitch.test.js
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
import { HopAlerts } from '../lib/recipe.js';
import { Templates } from '../lib/templates.js';
import { followRenames } from '../lib/renames.js';
import { suggestName, uniqueName, defaultInterfaceId } from '../public/naming.js';
import { portChoices } from '../public/wiring.js';
import { MOTOR_LOOKS, switchRows, switchValves, presetOf, startLook, pickProblem, manualWords, brewDayValves, isMvWidget, brewDayUses } from '../public/valveswitch.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = [path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')];
const tpl = new Templates(path.join(ROOT, 'templates'), fs.mkdtempSync(path.join(os.tmpdir(), 'vst')));
const presets = new Map(MOTOR_LOOKS.map(([n]) => [n, presetOf(tpl.find('device', n))]));
for (const [n, p] of presets) { assert.ok(p, n + ' Template'); assert.equal(p.valveType, 'electric', n); assert.ok(p.imageOff, n + ' picture'); }

// ---- the pure parts
const mvB = { kind: 'ip', fitting: 'manualValve', id: 'g1', name: 'wgt_MV_A_BH', image: 'Images/Skynet/Valves/Manual_Butterfly_Valve_Front_Elbow_Closed.svg', workspace: 'Brew House', x: 10, y: 20, w: 46.22, h: 46.22, label: 'A', vk: 0.3, layer: 9 };
assert.equal(startLook(mvB), 'Skynet_Motorized_Butterfly_Valve_Front_Elbow');
assert.equal(startLook({ ...mvB, image: 'Images/Skynet/Valves/Manual_Ball_Valve_Front_Elbow_Closed.svg' }), 'Skynet_Motorized_Butterfly_Valve_Front_Elbow', 'a ball front elbow: the only Motorized front elbow');
assert.equal(startLook({ ...mvB, image: 'Images/Skynet/Valves/Manual_Ball_Valve_Front_Closed.svg' }), 'Skynet_Motorized_Ball_Valve_Front');
assert.equal(startLook({ ...mvB, image: 'Images/Skynet/Valves/Valve_Manual_ClosedH.svg' }), 'Skynet_Motorized_Ball_Valve_H');
assert.equal(startLook({ ...mvB, image: 'Images/Skynet/Valves/Valve_Manual_ClosedH.svg', rotate: 90 }), 'Skynet_Motorized_Ball_Valve_VL');
assert.equal(startLook({ type: 'digitalOut', subtype: 'valve', valveType: 'manual', orientation: 'v', imageOff: 'Images/Skynet/Valves/Valve_Manual_Butterfly_ClosedV_L.svg' }), 'Skynet_Motorized_Butterfly_Valve_VL');
assert.equal(manualWords(mvB), 'Butterfly, front elbow');
assert.equal(pickProblem({ on: true, look: 'x', iface: '', open: '' }), 'Pick its Interface');
assert.equal(pickProblem({ on: true, look: 'x', iface: 'M', open: '' }), 'Pick its Port');
assert.equal(pickProblem({ on: true, look: 'x', iface: 'M', open: '5', close: '5' }), 'The Close Port must be another Port');
assert.equal(pickProblem({ on: false }), '');
assert.ok(!isMvWidget({ kind: 'ip', fitting: 'manualValve', image: 'Images/Skynet/Valves/Tap_Water_Valve_Hose_Bib.svg' }), 'a Hose Bib is not on the list');

const ifaceIdOf = (cfg, n) => { const d = (cfg.devices || []).find(x => x.name === n); return d ? d.id || defaultInterfaceId(d.name, cfg.devices.filter(x => x !== d).map(x => x.id)) : ''; };
const nameFor = cfg => (e, taken) => { const tab = (cfg.workspaces || []).find(w => w.name === e.workspace)?.id || '';
  return uniqueName(suggestName({ iface: ifaceIdOf(cfg, e.device), port: String(e.channel), code: e.typeCode, type: e.type, label: e.label, tab }), n => taken.has(n.toLowerCase()), tab); };

// the picks for some rows: free Ports of the sample's Interface, one Port each, or an Open and a Close Port (Dual Throw) for `dual`
function picksFor(cfg, keys, dual = new Set()) {
  const iface = cfg.devices[0].name, picks = new Map(), used = [...cfg.elements];
  for (const r of switchRows(cfg).filter(r => keys.includes(r.key))) {
    const free = portChoices({ type: 'digitalOut', subtype: 'valve', name: '\0x' }, iface, used, cfg.devices).filter(p => +p >= 22);
    const p = { on: true, look: startLook(r.item), iface, open: free[0], close: dual.has(r.key) ? free[1] : '', delay: 100, run: dual.has(r.key) ? 8 : '' };
    used.push({ type: 'digitalOut', subtype: 'valve', name: 'tmp' + used.length, device: iface, channel: +p.open, ...(p.close ? { dualThrowChannel: +p.close } : {}) });
    picks.set(r.key, p);
  }
  return picks;
}

// ---- a full simulated Brew Day (the pretend brewer of test/samples.test.js): who was asked for by hand, which valves Skynet turned
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vsw'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
const hop = (name, use, time, extra = {}) => ({ name, kg: 0.028, alpha: 8, use, time, ...extra });
function fast(store) {
  store.config.recipe = { name: 'Sample Pale Ale', boilTime: 12, strikeTempC: 72, spargeTempC: 76, pitchTempC: 20, batchL: 19, grainKg: 4.5, waterToGrain: 2.6, strikeLiters: 12, spargeLiters: 16,
    mash: { steps: [{ name: 'Saccharification', tempC: 66, min: 2 }] },
    ingredients: { fermentables: [{ name: 'Pale', type: 'grain', kg: 4.5, yieldPct: 80, color: 2 }], yeasts: [], miscs: [], hops: [hop('Centennial', 'boil', 12), hop('Mosaic', 'boil', 1), hop('Amarillo', 'whirlpool', 10)] } };
  for (const e of store.list('temperature')) if (e.sim) { e.sim.heatRate = 40; e.sim.coolRate = 200; e.sim.followRate = 0.9; }
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
}
// switch the picked rows as the dialog's Save does: the layout save (the swaps named) and every name that follows it (lib/renames.js)
function applySwitch(store, engine, picks) {
  const cfg = store.config, r = switchValves(cfg, picks, presets, nameFor(cfg));
  assert.deepEqual(r.errors, [], 'no problem in the picks');
  const renames = new Map(r.swaps.map(s => [s.from, s.to]));
  store.saveLayout({ elements: r.elements, graphics: r.graphics, renames });
  followRenames(store, engine, renames);
  return { ...r, renames };
}
async function brewDay(id, picks = null, dual = new Set()) {
  const { store, engine, hw } = scratch();
  loadSample(SAMPLES, id, { store, engine, hw });
  const before = JSON.parse(JSON.stringify(store.config));
  let sw = null;
  if (typeof dual === 'function') dual = dual(store.config);
  if (picks) sw = applySwitch(store, engine, picksFor(store.config, picks(store.config), dual));
  fast(store);
  const control = new Control(store); control.start();
  const hops = new HopAlerts({ store, send: () => { }, recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const seen = [], byHand = new Set(), turned = new Set(), handWords = [];
  const motor = brewDayValves(store.config).motor;
  const brewer = setInterval(() => {
    const st = store.getProp('gV_Brew_Status', 'value'); if (!seen.includes(st)) seen.push(st);
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask) { byHand.add(v.name); if (!!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui'); }
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { const m = String(v.label ?? '').match(/[^\n]*✋ by hand/g); if (m) handWords.push(...m); if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
    for (const n of motor) if (store.getProp(n, 'state') === true) turned.add(n);
  }, 60);
  engine.start('BrewDay_Flow', 'user');
  const t0 = Date.now();
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(`${id}: ${s.error}`);
    if (Date.now() - t0 > 150000) throw new Error(`${id}: stuck at status ${store.getProp('gV_Brew_Status', 'value')} (${seen})`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
  seen.push(999);
  const flow = engine.read('BrewDay_Flow');
  return { store, engine, before, sw, dual, seen, byHand, turned, handWords, flow, secs: (Date.now() - t0) / 1000 };
}
// every Manual Valve of both samples is in a Manifold Set or a Process: once Motorized, the Brew Day turns it (a valve nothing names would
// stay shut: the table warns of one)
for (const id of ['three-vessel-one-pump', 'three-vessel-two-pump']) {
  const dir = SAMPLES.map(d => path.join(d, id)).find(d => fs.existsSync(d)), cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
  const texts = fs.readdirSync(path.join(dir, 'processes')).map(f => fs.readFileSync(path.join(dir, 'processes', f), 'utf8'));
  for (const r of switchRows(cfg)) assert.ok(brewDayUses(cfg, texts, r.item.name), `${id}: ${r.item.name} is in a Manifold Set or a Process`);
  assert.ok(!brewDayUses({ manifoldSets: [], transfers: [] }, ['x = 1'], 'wgt_MV_Nowhere_BH'));
}
const MUST = [100, 120, 150, 400, 500, 600, 612, 999];
const vesselValves = cfg => switchRows(cfg).filter(r => r.kind === 'widget').map(r => r.key);

// all six Brew Days (three a sample) run side by side (each on its own scratch Brain), to keep the test run short
const some = cfg => switchRows(cfg).slice(0, 2).map(r => r.key);
const firstTwo = cfg => new Set(switchRows(cfg).slice(0, 2).map(r => r.key));
const IDS = ['three-vessel-one-pump', 'three-vessel-two-pump'];
const runs = await Promise.all(IDS.map(id => Promise.all([brewDay(id), brewDay(id, vesselValves, firstTwo), brewDay(id, some)])));
for (const [i, id] of IDS.entries()) {
  const [a, b, c] = runs[i];
  // 1) as shipped: its Manual Valves are asked for by hand
  for (const st of MUST) assert.ok(a.seen.includes(st), `${id} before: reaches ${st} (${a.seen})`);
  const manualBefore = switchRows(a.before).map(r => r.item.name);
  assert.ok(manualBefore.length >= 4, `${id}: has Manual Valves to switch (${manualBefore})`);
  assert.ok([...a.byHand].length > 0, `${id} before: some valves asked for by hand`);
  console.log(`${id} before: ${a.secs.toFixed(1)} s, asked by hand: ${[...a.byHand].join(', ')}`);

  // 2) every Manual Valve switched: Dual Throw for the first two, one Port for the rest
  const dual = b.dual;
  for (const st of MUST) assert.ok(b.seen.includes(st), `${id} all switched: reaches ${st} (${b.seen})`);
  assert.equal(b.byHand.size, 0, `${id} all switched: nothing asked for by hand (${[...b.byHand]})`);
  assert.equal(b.handWords.length, 0, `${id} all switched: no Manifold Set row marked by hand (${b.handWords})`);
  const to = [...b.sw.renames.values()];
  assert.equal(to.length, manualBefore.length, `${id}: every Manual Valve renamed to its Motorized one`);
  for (const [from, n] of b.sw.renames) {
    const e = b.store.config.elements.find(x => x.name === n), old = b.before.graphics.find(g => g.name === from);
    assert.ok(e && e.valveType === 'electric' && e.device === 'Brewery Mega' && e.channel !== undefined, `${n}: a Motorized valve on a Port`);
    assert.match(n, /^BM_\d+_DO@Valve_E_[A-Za-z0-9~]+_BH$/, `${n}: its Suggested Name`);
    assert.ok(!b.store.config.graphics.some(g => g.name === from), `${from} is gone`);
    // Rule 5.29: the same box (a valve on a vessel stays in proportion), the same spot and Layer
    for (const k of ['x', 'y', 'w', 'h', 'layer', 'vk']) assert.equal(e[k], old[k], `${n}: ${k} kept`);
    assert.deepEqual(e.pmSpot, old.pmSpot, `${n}: its place on the manifold kept`);
    // its pipes stay joined: no pipe end on the old valve, each old end on the new valve's same end
    for (const g of b.before.graphics.filter(g => g.kind === 'pipe')) for (const k of ['from', 'to']) {
      const m = typeof g[k] === 'string' && /^eq:(.*):(in|out)$/.exec(g[k]);
      if (m && m[1] === old.id) assert.equal(b.store.config.graphics.find(x => x.id === g.id)?.[k], `dev:${n}:${m[2]}`, `${g.name} ${k} on ${n}`);
    }
    assert.ok(!b.flow.includes(from), `${id}: BrewDay_Flow has no ${from} left`);
    const opens = a.flow.includes(from + ' = true') || b.store.config.manifoldSets.some(m => m.steps.some(st => st.valve === n && st.open));
    if (opens) assert.ok(b.turned.has(n), `${id}: Skynet turned ${n} on the Brew Day`);
    assert.ok(!JSON.stringify(b.store.config.manifoldSets).includes(`"${from}"`) && !JSON.stringify(b.store.config.transfers).includes(`"${from}"`), `${from}: out of every Set and Transfer row`);
  }
  // the Dual Throw ones have an Open and a Close Port; the others one
  const dualNames = [...dual].map(k => b.sw.renames.get(a.before.graphics.find(g => 'g:' + g.id === k).name));
  for (const n of dualNames) { const e = b.store.config.elements.find(x => x.name === n); assert.ok(e.dualThrowChannel !== undefined && String(e.dualThrowChannel) !== String(e.channel) && e.runTime === 8, `${n}: Dual Throw`); }
  for (const n of to.filter(x => !dualNames.includes(x))) assert.equal(b.store.config.elements.find(x => x.name === n).dualThrowChannel, undefined, `${n}: one Port`);
  for (const f of b.engine.names()) assert.deepEqual(compile(b.engine.read(f)).errors, [], `${id} ${f} still compiles`);
  console.log(`${id} all switched: ${b.secs.toFixed(1)} s, nothing by hand, Skynet turned ${[...b.turned].filter(n => to.includes(n)).length} of ${to.length} switched valves`);

  // 3) only some switched: the first two; the rest still asked for by hand, and a Set that mixes them still runs
  for (const st of MUST) assert.ok(c.seen.includes(st), `${id} some switched: reaches ${st} (${c.seen})`);
  const sw2 = [...c.sw.renames], left = manualBefore.filter(n => !c.sw.renames.has(n));
  assert.equal(sw2.length, 2);
  for (const [from, n] of sw2) assert.ok(!c.byHand.has(from) && !c.byHand.has(n), `${id} some: ${n} never asked by hand`);
  for (const n of left) if (a.byHand.has(n)) assert.ok(c.byHand.has(n), `${id} some: ${n} (still Manual) asked by hand as before`);
  assert.deepEqual(brewDayValves(c.store.config).manual.sort(), left.sort(), `${id} some: the rest are still Manual`);
  console.log(`${id} some switched (${sw2.map(([f]) => f).join(', ')}): ${c.secs.toFixed(1)} s, still by hand: ${[...c.byHand].join(', ')}`);
}

// ---- a Dual Throw valve on the Interface: Open Port on and Close Port off to open, the other way to close, both off after its run time
{
  const { store, engine, hw } = scratch();
  loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine, hw });
  const keys = switchRows(store.config).slice(0, 1).map(r => r.key);
  const r = applySwitch(store, engine, picksFor(store.config, keys, new Set(keys)));
  const n = [...r.renames.values()][0], e = store.get(n), sent = [];
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}) };
  const dev = { send: l => sent.push(l), close() { } };
  hw.devices = new Map([[e.device, dev]]);
  store.setProp(n, 'state', true, 'ui'); hw._dualSend({ ...e, runTime: 0.2 }, dev);
  await new Promise(res => setTimeout(res, 500));
  const s = sent.join(' | ');
  assert.ok(s.includes(`DO ${e.dualThrowChannel} 0`) && s.includes(`DO ${e.channel} 1`), `opened: Close Port off, Open Port on (${s})`);
  assert.ok(s.indexOf(`DO ${e.dualThrowChannel} 0`) < s.lastIndexOf(`DO ${e.channel} 1`), 'the Port that goes off goes off first');
  assert.ok(/DO \d+ 0 \| DO \d+ 0$/.test(s), `both Ports off after its run time (${s})`);
  hw.stop(); engine.stopAll(); clearTimeout(store._persistTimer);
}
console.log('valve switch ok');
process.exit(0);
