// Cleaner in the Mash Tun (Rule 16.25; OakBarn Brewery, 2026-12-30): from the last runnings until the wort is in the Fermentor, a valve
// whose opening would join a Mash Tun to the wort gets the red Nanny (Do Not Open the default), Open Anyway gets the second chance, and
// only the second Open Anyway opens it. Skynet's own Brew Day steps are never asked; drains, the HLT and joins already made never warn.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanerHit, cleanerWords, isWortSide, CLEANER_CHOICES } from '../public/cleanerguard.js';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- the drawing walk, on the 3 Vessel 2 Pump sample ----
{
  const c = JSON.parse(fs.readFileSync(path.join(root, 'sample_schemas/three-vessel-two-pump/config.json'), 'utf8'));
  const valves = [...c.elements.filter(e => e.subtype === 'valve').map(e => e.name), ...c.graphics.filter(g => g.fitting === 'manualValve').map(g => g.name)];
  const hits = open => valves.filter(v => !open.includes(v) && cleanerHit(c, v, n => open.includes(n)));
  // everything shut: no one valve joins the Mash Tun to the wort (each pipe has a second valve on it)
  assert.deepEqual(hits([]), [], 'all valves shut: nothing warns');
  // the hand valves at the pots open, as a brewer leaves them: still nothing alone
  const hand = ['wgt_MV_Mash~tun~out_BH', 'wgt_MV_Kettle~out_BH', 'wgt_MV_Kettle~in_BH', 'wgt_MV_HLT~out_BH', 'wgt_MV_HLT~in_BH'];
  assert.deepEqual(hits(hand), [], 'hand valves open, motorized shut: nothing warns');
  // the Mash Tun's outlet open (it is being drained or cleaned): the Kettle outlet, on the same lower pipe, joins it to the wort
  assert.deepEqual(hits([...hand, 'BM_25_DO@Valve_E_Mash~tun~out_BH']), ['BM_26_DO@Valve_E_Kettle~out_BH'], 'Mash Tun outlet open: only the Kettle outlet warns');
  // the whirlpool runs (Kettle out, Pump 2 in and out, To kettle, Pump 2 on): opening the Mash Tun outlet now sends the cleaner into it
  const whirl = [...hand, 'BM_26_DO@Valve_E_Kettle~out_BH', 'BM_37_DO@Valve_E_Pump~2~in_BH', 'BM_35_DO@Valve_E_Pump~2~out_BH', 'BM_28_DO@Valve_E_To~kettle_BH', 'BM_23_DO@Pump_Pump~2_BH'];
  const h = cleanerHit(c, 'BM_25_DO@Valve_E_Mash~tun~out_BH', n => whirl.includes(n));
  assert.ok(h, 'whirlpool running: the Mash Tun outlet warns');
  assert.equal(h.mashTun.label, 'Mash tun'); assert.deepEqual(h.wort.map(w => w.label), ['Boil kettle']);
  assert.deepEqual(h.pumps.map(p => p.name), ['BM_23_DO@Pump_Pump~2_BH'], 'the running pump is named');
  assert.match(cleanerWords('Mash tun out', h), /^If there is cleaner in Mash tun, opening Mash tun out will contaminate the beer/);
  assert.match(cleanerWords('Mash tun out', h), /Pump~2_BH|is running/);
  assert.match(cleanerWords('Mash tun out', h, true), /^SECOND CHANCE\. If there is cleaner in Mash tun/);
  // the whirlpool's own valves never warn: the Mash Tun's outlet is shut
  assert.deepEqual(hits(whirl.filter(n => n !== 'BM_28_DO@Valve_E_To~kettle_BH')).filter(v => v === 'BM_28_DO@Valve_E_To~kettle_BH'), [], 'whirlpool valves: no warning');
  // the HLT is water, never the wort
  assert.equal(isWortSide(c.graphics.find(g => g.id === 'v_HLT')), false);
  assert.equal(isWortSide(c.graphics.find(g => g.id === 'v_BK')), true);
  assert.deepEqual(CLEANER_CHOICES[0], ['Do Not Open', 'shut'], 'Do Not Open is first, the default');
}

// ---- a small Brewery: Mash Tun -> V_MT_BK -> Boil Kettle, and Mash Tun -> V_Drain -> an open end ----
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cleaner'));
const cfgFile = path.join(d, 'c.json');
const ws = 'Brew House';
fs.writeFileSync(cfgFile, JSON.stringify({
  workspaces: [{ name: ws }],
  elements: [
    { name: 'V_MT_BK', type: 'digitalOut', subtype: 'valve', label: 'Mash Tun to Kettle', workspace: ws },
    { name: 'V_Drain', type: 'digitalOut', subtype: 'valve', label: 'Mash Tun drain', workspace: ws },
    { name: 'Done', type: 'gGlobal', kind: 'value' },
  ],
  graphics: [
    { id: 'mt', kind: 'vessel', vesselType: 'vessel', vtype: 'Mash Tun', name: 'MT', label: 'Mash Tun', workspace: ws },
    { id: 'bk', kind: 'vessel', vesselType: 'vessel', vtype: 'Brew Kettle', name: 'BK', label: 'Boil Kettle', workspace: ws },
    { id: 'mt_out', kind: 'ip', attachTo: 'mt', port: 'cOutlet', workspace: ws },
    { id: 'bk_in', kind: 'ip', attachTo: 'bk', port: 'lTangential', workspace: ws },
    { id: 'end', kind: 'ip', name: 'IP_Drain', workspace: ws },
    { id: 'p1', kind: 'pipe', from: 'mt_out', to: 'dev:V_MT_BK:in', workspace: ws, points: [[0, 0], [10, 0]] },
    { id: 'p2', kind: 'pipe', from: 'dev:V_MT_BK:out', to: 'bk_in', workspace: ws, points: [[10, 0], [20, 0]] },
    { id: 'p3', kind: 'pipe', from: 'mt_out', to: 'dev:V_Drain:in', workspace: ws, points: [[0, 0], [0, 10]] },
    { id: 'p4', kind: 'pipe', from: 'dev:V_Drain:out', to: 'end', workspace: ws, points: [[0, 10], [0, 20]] },
  ],
}));
const store = new Store(cfgFile, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
const st = n => store.getProp(n, 'state');
const redAsk = () => eng.valveList().find(a => a.bad && a.choices);

// the guard is off: a click opens the valve at once
store.setProp('V_MT_BK', 'state', true, 'ui'); assert.equal(st('V_MT_BK'), true, 'no guard: opens'); store.setProp('V_MT_BK', 'state', false, 'ui');

// the Brew Day reaches the end of the last runnings: the guard turns on, and its own valve line is not asked (Skynet's own step)
eng.write('BrewDay_Flow', 'recipe_steps "Boil", "start"\nV_MT_BK = true\nwait Done == 9\nrecipe_steps "Transfer to Fermentor", "end"\nDone = 10\n');
eng.start('BrewDay_Flow');
assert.ok(await until(() => st('V_MT_BK') === true), 'the Brew Day\'s own line opens it, no Nanny');
assert.equal(store.config.cleanerGuard?.process, 'BrewDay_Flow', 'guard on, kept in the Schema');
assert.equal(JSON.parse(fs.readFileSync(cfgFile, 'utf8')).cleanerGuard?.process, 'BrewDay_Flow', 'written to the file: a Brain restart keeps it');
store.setProp('V_MT_BK', 'state', false, 'ui');

// a click on the valve: it stays shut, the red Nanny goes to every screen; Do Not Open keeps it shut
assert.equal(store.setProp('V_MT_BK', 'state', true, 'ui'), false, 'a click is held');
assert.equal(st('V_MT_BK'), false);
assert.ok(await until(() => !!redAsk()), 'the red Nanny is up');
assert.match(redAsk().label, /^If there is cleaner in Mash Tun, opening Mash Tun to Kettle will contaminate the beer/);
eng.confirmValve(redAsk().name, 'shut');
assert.ok(await until(() => !redAsk()), 'Do Not Open: the Nanny goes');
await new Promise(r => setTimeout(r, 150)); assert.equal(st('V_MT_BK'), false, 'Do Not Open: still shut');

// Open Anyway once: the second chance comes, the valve is still shut; Open Anyway again opens it
store.setProp('V_MT_BK', 'state', true, 'ui');
assert.ok(await until(() => !!redAsk()));
eng.confirmValve(redAsk().name, 'open');
assert.ok(await until(() => /^SECOND CHANCE/.test(redAsk()?.label ?? '')), 'Open Anyway: the second chance');
assert.equal(st('V_MT_BK'), false, 'not open after the first Open Anyway');
eng.confirmValve(redAsk().name, 'open');
assert.ok(await until(() => st('V_MT_BK') === true), 'the second Open Anyway opens it');
assert.ok(!redAsk());
store.setProp('V_MT_BK', 'state', false, 'ui');

// voice and MQTT are held the same way
assert.equal(store.setProp('V_MT_BK', 'state', true, 'mqtt'), false, 'MQTT is held');
assert.ok(await until(() => !!redAsk())); eng.confirmValve(redAsk().name, 'shut'); await until(() => !redAsk());

// the drain only lets the cleaner out to an open end: never asked
assert.notEqual(store.setProp('V_Drain', 'state', true, 'ui'), false); assert.equal(st('V_Drain'), true, 'the drain opens at once'); store.setProp('V_Drain', 'state', false, 'ui');

// a brewer's own Process (not started by the Brew Day) is asked; Do Not Open STOPS it there (its next lines would run as if it were
// open), an error stop in plain words, the valve shut and the guard kept
eng.write('Clean_MT', 'V_MT_BK = true\nDone = 5\n');
eng.start('Clean_MT');
assert.ok(await until(() => !!redAsk()), 'a User Process gets the Nanny');
assert.equal(redAsk().process, 'Clean_MT');
// voice or MQTT Done can't answer it: only a screen's buttons
assert.match(eng.pressDone(), /^no pop-up with a Done button is showing/, 'Done by voice does not answer the Nanny');
assert.ok(!!redAsk(), 'still up after a voice Done');
eng.confirmValve(redAsk().name, 'shut');
assert.ok(await until(() => !eng.running.has('Clean_MT')), 'Do Not Open: the Process stops');
assert.equal(store.getProp('Done', 'value'), 0, 'the line after it did not run');
assert.equal(st('V_MT_BK'), false, 'and the valve stayed shut');
const es = eng.errorStopList().find(e => e.process === 'Clean_MT');
assert.ok(es, 'an error stop: the brewer picks Resume, Skip or Stop');
assert.match(es.msg, /^Mash Tun to Kettle was not opened: Do Not Open was picked, because cleaner in Mash Tun could reach the beer/);
assert.equal(store.config.cleanerGuard?.process, 'BrewDay_Flow', 'the guard stays on');
eng.closeErrorStop('Clean_MT');
// Open Anyway twice from a Process opens it
eng.start('Clean_MT');
assert.ok(await until(() => !!redAsk())); eng.confirmValve(redAsk().name, 'open');
assert.ok(await until(() => /^SECOND CHANCE/.test(redAsk()?.label ?? ''))); eng.confirmValve(redAsk().name, 'open');
assert.ok(await until(() => st('V_MT_BK') === true), 'Process: opened after the second Open Anyway');
store.setProp('V_MT_BK', 'state', false, 'ui');
store.setProp('Done', 'value', 0, 'ui');

// the wort is in the Fermentor: the guard goes off, and the click opens at once
store.setProp('Done', 'value', 9, 'ui');
assert.ok(await until(() => store.getProp('Done', 'value') === 10));
assert.equal(store.config.cleanerGuard, undefined, 'off after the Fermentor transfer');
store.setProp('V_MT_BK', 'state', true, 'ui'); assert.equal(st('V_MT_BK'), true, 'after the transfer: opens at once'); store.setProp('V_MT_BK', 'state', false, 'ui');

// Stop clears it; a Brain shutting down keeps it; New Brew Day clears it
eng.write('BrewDay_Flow', 'recipe_steps "Boil", "start"\nwait Done == 99\n');
eng.start('BrewDay_Flow'); assert.ok(await until(() => !!store.config.cleanerGuard));
eng.stop('BrewDay_Flow'); assert.ok(await until(() => !eng.running.has('BrewDay_Flow')));
assert.equal(store.config.cleanerGuard, undefined, 'Stop clears it');
eng.start('BrewDay_Flow'); assert.ok(await until(() => !!store.config.cleanerGuard));
eng.closing = true; eng.stopAll(); assert.ok(await until(() => !eng.running.has('BrewDay_Flow')));
assert.equal(store.config.cleanerGuard?.process, 'BrewDay_Flow', 'a Brain shutting down keeps it');
eng.closing = false;
// after the restart the Schema still has it, so a click is still held
const store2 = new Store(cfgFile, path.join(d, 'data')); store2.load();
assert.equal(store2.config.cleanerGuard?.process, 'BrewDay_Flow', 'loaded again after a restart');
assert.equal(store2.setProp('V_MT_BK', 'state', true, 'ui'), false, 'after a restart a click is still held');
// New Brew Day (pick_recipe) clears it
eng.write('BrewDay_New', 'pick_recipe\n');
eng.start('BrewDay_New'); assert.ok(await until(() => store.config.cleanerGuard === undefined), 'New Brew Day clears it');
eng.stopAll();

// a Schema with no Mash Tun (an All in One): the guard never turns on
{
  const f = path.join(d, 'aio.json');
  fs.writeFileSync(f, JSON.stringify({ elements: [], graphics: [{ id: 'a', kind: 'vessel', vesselType: 'vessel', vtype: 'All In One', name: 'AIO', workspace: ws }] }));
  const s3 = new Store(f, path.join(d, 'data3')); s3.load();
  const e3 = new Engine(s3, path.join(d, 'scripts3'), { logNow() { } });
  e3.write('BrewDay_Flow', 'recipe_steps "Boil", "start"\n');
  e3.start('BrewDay_Flow'); await until(() => !e3.running.has('BrewDay_Flow'));
  assert.equal(s3.config.cleanerGuard, undefined, 'no Mash Tun: no guard');
}
// ---- a transfer on the 3 Vessel 1 Pump sample whose Isolation Valve is refused: the pump it started goes off, and the Process stops ----
{
  const d4 = fs.mkdtempSync(path.join(os.tmpdir(), 'cleanxfer'));
  fs.mkdirSync(path.join(d4, 'config')); fs.mkdirSync(path.join(d4, 'scripts'));
  fs.writeFileSync(path.join(d4, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(root, 'media')], chooseSample: true, elements: [] }));
  const s4 = new Store(path.join(d4, 'config', 'brewery.json'), path.join(d4, 'data')); s4.load();
  const e4 = new Engine(s4, path.join(d4, 'scripts'), { logNow() { }, scriptStarted() { } });
  loadSample(path.join(root, 'samples', 'configs'), 'three-vessel-one-pump', { store: s4, engine: e4, hw: new Hardware(s4) });
  s4.config.cleanerGuard = { process: 'BrewDay_Flow', since: Date.now() };
  for (const g of s4.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0;
  const PUMP = 'BM_22_DO@Pump_Pump_BH', ISO = 'BM_28_DO@Valve_E_To~kettle_BH';
  e4.write('My_Move', '//t\ntransfer "Mash tun to Boil kettle", 5\nprint "moved"\n');
  e4.start('My_Move', 'user');
  const ask4 = () => e4.valveList().find(a => a.process === 'My_Move' && !a.widget);
  let red = null;
  for (let i = 0; i < 400 && !red; i++) {
    const a = ask4();
    if (a?.bad && a.choices) { red = a; break; }
    try { if (a?.input) e4.confirmValve(a.name, a.input.value ?? ''); else if (a?.choices) e4.confirmValve(a.name, a.choices[0][1]); else if (a) e4.confirmValve(a.name); } catch { }
    await new Promise(r => setTimeout(r, 50));
  }
  if (!red) console.log(e4.list().filter(x => x.name === 'My_Move'), e4.valveList());
  assert.ok(red, 'the transfer reaches the red Nanny');
  assert.match(red.label, /opening .*will contaminate the beer/);
  assert.equal(s4.getProp(PUMP, 'state'), true, 'the pump was on when the Isolation Valve was asked for (it opens after the flow starts)');
  assert.match(red.label, /is running, so it would move at once/, 'the running pump is named');
  e4.confirmValve(red.name, 'shut');
  assert.ok(await until(() => !e4.running.has('My_Move')), 'Do Not Open: the transfer stops');
  assert.equal(s4.getProp(PUMP, 'state'), false, 'the pump it started is off again');
  assert.equal(s4.getProp(ISO, 'state'), false, 'the valve stayed shut');
  assert.ok(e4.errorStopList().some(e => e.process === 'My_Move' && /was not opened: Do Not Open was picked/.test(e.msg)), 'an error stop in plain words');
  e4.stopAll();
}
console.log('cleaner guard tests passed');
process.exit(0);
