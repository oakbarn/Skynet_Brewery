// Rule 10.15: a new or imported Schema starts in Simulation until it is first switched to Real; ask_mode, the Brew Day's first step,
// asks Start in Real mode? in Simulation; brewing_now keeps the Schema and the mode for Resume (Rule 6.31).  Run: node test/simstart.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { Hardware } from '../lib/hardware.js';
import { clock } from '../lib/simclock.js';
import { Simulation } from '../lib/simulation.js';
import { Schemas } from '../lib/schemas.js';
import { EquipmentProfiles } from '../lib/equipment.js';
import { BrainPower } from '../lib/brainpower.js';
import { modeFlowText, catchUpFlow } from '../lib/flowcatchup.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timed out'); await wait(20); } };
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'simstart'));
fs.mkdirSync(path.join(d, 'config'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ schema: { id: 'mine', name: 'Mine' }, workspaces: [{ name: 'Main' }], devices: [], elements: [{ name: 'Pump', type: 'digitalOut', device: 'X', channel: 5 }], graphics: [] }));
const scripts = path.join(d, 'scripts'); fs.mkdirSync(scripts);
fs.writeFileSync(path.join(scripts, 'BrewDay_Flow.txt'), 'step 1.00000 "Start"\nask_mode\nprint "past the mode"\nsleep 600000\n');
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, scripts, { logNow() { } });
const hw = new Hardware(store); hw.restart = () => {};
const sim = new Simulation({ store, engine, hw });
engine.onRealMode = name => sim.realForBrewDay(name);
const schemas = new Schemas(store, { engine, hw, profiles: new EquipmentProfiles(path.join(d, 'config', 'equipment')) });
schemas.ensure();
schemas.onLoaded = () => sim.forNewSchema();
const prints = []; engine.on('print', p => prints.push(p.text));

// the command is known to the checker, and takes nothing after it
assert.equal(engine.check('ask_mode\n').errors.length, 0);
assert.ok(engine.check('ask_mode 3\n').errors.length);

// 1. on the Real boards ask_mode goes straight on
assert.equal(clock.active, false);
engine.start('BrewDay_Flow');
await until(() => prints.includes('past the mode'));
assert.equal(engine.valveList().filter(a => a.name === 'ask:BrewDay_Flow').length, 0, 'no pop-up on the Real boards');
engine.stopAll(); await wait(100);

// 2. a new Schema is marked and puts the panel in Simulation; a Schema made before this (no mark) changes nothing
assert.equal(store.config.startSim, undefined);
schemas.create('New one', { empty: true });
assert.equal(store.config.startSim, true);
assert.equal(sim.cfg.on, true, 'new Schema: Simulation');
assert.equal(clock.active, true);

// 3. in Simulation: the blue pop-up with the two choices; Stay goes on
prints.length = 0;
engine.start('BrewDay_Flow');
await until(() => engine.valveList().some(a => a.name === 'ask:BrewDay_Flow'));
let a = engine.valveList().find(a => a.name === 'ask:BrewDay_Flow');
assert.ok(a.good, 'blue');
assert.deepEqual(a.choices.map(c => c[1]), ['real', 'sim']);
engine.confirmValve('ask:BrewDay_Flow', 'sim');
await until(() => prints.includes('past the mode'));
assert.equal(sim.cfg.on, true);
engine.stopAll(); await wait(100);

// 4. Start in Real mode: the panel goes Real (mark off), the Brew Day starts again from its top and goes straight on
prints.length = 0;
engine.start('BrewDay_Flow');
await until(() => engine.valveList().some(a => a.name === 'ask:BrewDay_Flow'));
engine.confirmValve('ask:BrewDay_Flow', 'real');
await until(() => prints.some(t => t.startsWith('Started again in Real mode')));
assert.equal(sim.cfg.on, false);
assert.equal(clock.active, false);
assert.equal(store.config.startSim, undefined, 'first switch to Real takes the mark off');
await until(() => prints.includes('past the mode'));
assert.ok(engine.running.has('BrewDay_Flow'));
engine.stopAll(); await wait(100);
// the mark is gone from the Schema file too, so loading it again stays Real
store.writeConfig(); schemas.mirror();
assert.equal(JSON.parse(fs.readFileSync(schemas.file(store.config.schema.id), 'utf8')).startSim, undefined);

// 5. an imported Schema is marked; loading it goes to Simulation; at start-up (boot) too
const made = schemas.addFromFile({ name: 'Imported', workspaces: [{ name: 'Main' }] });
assert.equal(JSON.parse(fs.readFileSync(schemas.file(made.id), 'utf8')).startSim, true);
schemas.load(made.id);
assert.equal(sim.cfg.on, true);
store.config.simulation = { ...store.config.simulation, on: false }; sim.apply();
assert.equal(sim.forNewSchema({ boot: true }), true);
assert.equal(sim.cfg.on, true);
assert.equal(clock.active, true);

// 7. the catch-up puts ask_mode under the first step once, and never twice
const old = 'step 1.00000 "Start"\nnew string vSMsg\n';
const m = modeFlowText(old);
assert.match(m.text, /^step 1\.00000 "Start"\n\/\/Simulation or Real[^\n]*\nask_mode\nnew string vSMsg\n$/);
assert.equal(modeFlowText(m.text).done.length, 0);
assert.equal(modeFlowText('print "no start step"\n').done.length, 0);
// every shipped BrewDay_Flow has it right under its first step, and passes the checker
for (const f of ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', ...fs.readdirSync('sample_schemas').map(s => `sample_schemas/${s}/processes/BrewDay_Flow.txt`).filter(f => fs.existsSync(f))]) {
  const t = fs.readFileSync(f, 'utf8');
  assert.match(t, /step 1\.00000 "Start"\n\/\/Simulation or Real[^\n]*\nask_mode\n/, f);
  assert.equal(modeFlowText(t).done.length, 0, f);
}
{ const e2 = { t: old, exists: () => true, read() { return this.t; }, write(n, t) { this.t = t; } };
  const done = catchUpFlow(e2); assert.ok(done.some(x => x.includes('ask_mode')), done.join()); assert.match(e2.t, /\nask_mode\n/); }

// 8. brewing_now keeps the Schema and the mode; Resume only into the same
const bp = new BrainPower({ store, engine, hw, dataDir: path.join(d, 'data'), checkUpdate: null, platform: 'none' });
const st = bp.status();
assert.deepEqual(st.schema, { id: store.config.schema.id, name: store.config.schema.name });
assert.equal(st.real, false);
const stamp = Date.now();
fs.writeFileSync(bp.file, JSON.stringify({ brewing: true, at: stamp, stoppedAt: stamp, reason: 'crash', on: ['Pump'], items: [{ name: 'Pump', set: { state: true } }], processes: [], schema: { id: 'other', name: 'Other brewery' }, real: true }));
bp.start(); clearInterval(bp.timer);
const n = bp.notices.find(x => x.id === 'stopped');
assert.match(n.text, /Schema: Other brewery, on the Real boards\./);
assert.throws(() => bp.resume('stopped'), /Load "Other brewery" first/);
n.resume.schema = { id: store.config.schema.id, name: store.config.schema.name };
assert.throws(() => bp.resume('stopped'), /panel is in Simulation now/);
n.resume.real = false;
const r = bp.resume('stopped');
assert.match(r.failed.join(), /Pump \(not in this Schema\)/);      // the checks let it through (the imported Schema has no Pump)

clearInterval(sim.autoTimer);
console.log('simstart ok');
process.exit(0);
