// A transfer and the Quick Disconnect hose on its way (Rule 5.53; OakBarn Brewery, 2026-12-24: "The hose in the fermentor room is
// movable with a QD"; the blue check picked): a hose drawn somewhere else is moved first, with the words naming where it is and where
// this transfer needs it, and Done; then the hose is a line on the blue check, which a plain Transfer row now shows too, before the pump.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { transferHose } from '../lib/qdhose.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = path.join(ROOT, 'samples', 'configs');

// which hose: the one in the vessel, else the only one; several and none in it: Skynet can't tell
{
  const fv1 = { id: 'f1', kind: 'vessel', workspace: 'F', name: 'FV_1', label: 'FV 1' }, fv2 = { id: 'f2', kind: 'vessel', workspace: 'F', name: 'FV_2', label: 'FV 2' };
  const h = (id, to, ws = 'F') => ({ id, kind: 'pipe', hose: true, qd: true, workspace: ws, name: id, ...(to ? { to } : {}) });
  assert.deepEqual(transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f1')] }, fv1).inDest, true);
  const r = transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f2')] }, fv1);
  assert.equal(r.inDest, false); assert.equal(r.where, 'in FV 2');
  assert.equal(transferHose({ graphics: [fv1, h('H1')] }, fv1).where, 'loose (in nothing)');
  assert.deepEqual(transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f2'), h('H2')] }, fv1), { hose: null, inDest: false, unsure: true, where: '' }, 'two hoses, none in it: Skynet can\'t tell');
  const tl = { id: 'L', kind: 'ip', workspace: 'F', tabLink: 'Link_1' };
  assert.equal(transferHose({ graphics: [fv1, fv2, tl, h('H1', 'vtop:f2'), { ...h('H2'), from: 'L' }] }, fv1).hose.id, 'H2', 'the one hanging from a Tab Link is fed by the transfer');
  assert.equal(transferHose({ graphics: [fv1] }, fv1), null, 'no QD hose: nothing to check');
  assert.equal(transferHose({ graphics: [fv1, h('H1', 'vtop:f2', 'Other')] }, fv1), null, 'a hose on another Tab is not on the way');
  assert.equal(transferHose({ graphics: [fv1, { ...h('H1', 'ip9') }] }, fv1), null, 'a hose on an IP is not a vessel hose');
}

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'xhose'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine: eng, hw: new Hardware(store) });
store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), units: 'US' };
const bk = store.config.graphics.find(g => g.name === 'BK_Vessel');
const fv = (i, x) => ({ ...structuredClone(bk), id: 'fv' + i, name: 'FV_' + i, label: 'FV ' + i, workspace: 'Fermentors', x, ports: {}, measAt: 0, currentVolume: 0 });
store.config.workspaces.push({ name: 'Fermentors', id: 'FE', width: 1600, height: 900 });
store.config.graphics.push(fv(1, 700), fv(2, 1100),
  { id: 'tlB', kind: 'ip', workspace: 'Fermentors', x: 180, y: 180, w: 40, h: 40, tabLink: 'Link_1', label: 'Link_1', name: 'IP_TL2' },
  { id: 'hq', kind: 'pipe', hose: true, qd: true, workspace: 'Fermentors', from: 'tlB', to: 'vtop:fv2', points: [[200, 200], [1200, 320]], name: 'Hose_1', label: 'Hose_1' });
const PUMP = 'BM_22_DO@Pump_Pump_BH';
store.config.transfers.push({ name: 'Kettle to FV 1', from: 'Boil kettle', to: 'FV 1', open: [PUMP], close: [] });
const hl = store.config.graphics.find(g => g.name === 'BK_Vessel'); hl.currentVolume = 20; hl.measAt = 0;

const until = async (f, ms = 15000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const on = n => !!store.getProp(n, 'state');
const p = 'th'; const said = []; eng.print = (q, m) => said.push(m); process.on('exit', () => { if (process.exitCode) console.log(said.slice(-6), JSON.stringify(eng.list().find(x => x.name === p))); });
const cur = () => eng.valveList().find(a => a.process === p);
eng.write(p, '//t\ntransfer "Kettle to FV 1", 1\n');
eng.start(p, 'user');
// the volumes first (as every transfer), then the hose
for (let i = 0; i < 4; i++) {
  const a = await until(() => cur()); assert.ok(a, 'something is asked');
  if (a.hose) break;
  assert.ok(a.ask && /then press Done/.test(a.label), `a volume check: ${a.label}`);
  for (const g of store.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0;
  const lab = a.label; eng.confirmValve(a.name, a.input?.value ?? ''); await until(() => cur()?.label !== lab);
}
let a = await until(() => cur()?.hose && cur());
assert.ok(a, 'the hose is asked to move');
assert.equal(a.note, 'Hose_1 is in FV 2, this transfer needs FV 1.', 'it names where it is and where this transfer needs it');
assert.match(a.where, /FV 1/);
assert.equal(store.config.graphics.find(g => g.id === 'hq').to, 'vtop:fv1', 'drawn in FV 1 now');
assert.ok(!on(PUMP), 'no pump while the hose is moved');
eng.confirmValve(a.name, true);
a = await until(() => cur()?.good && /set correctly/.test(cur().label) && cur());
assert.ok(a, 'a plain row with a QD hose: the blue check');
assert.match(a.label, /Is the transfer "Kettle to FV 1" set correctly\?/);
assert.ok(a.label.includes('Hose_1 is in FV 1  (Quick Disconnect hose)'), 'the hose line');
assert.ok(a.label.includes('On or Open: Pump'), 'the pump is listed');
assert.ok(!on(PUMP), 'the pump waits for Yes');
eng.confirmValve(a.name, 'yes');
assert.ok(await until(() => on(PUMP)), 'Yes: the pump starts');
eng.stop(p);
await until(() => eng.list().find(x => x.name === p)?.state !== 'running');

// already in FV 1: no move, the blue check still has the hose line
eng.write('th2', '//t\ntransfer "Kettle to FV 1", 1\n'); eng.start('th2', 'user');
const cur2 = () => eng.valveList().find(x => x.process === 'th2');
for (let i = 0; i < 4; i++) {
  const b = await until(() => cur2()); assert.ok(b);
  assert.ok(!b.hose, 'no hose move: it is already there');
  if (b.good && /set correctly/.test(b.label)) { assert.ok(b.label.includes('Hose_1 is in FV 1')); break; }
  for (const g of store.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0;
  const lab = b.label; eng.confirmValve(b.name, b.input?.value ?? ''); await until(() => cur2()?.label !== lab);
}
eng.stop('th2');
await until(() => eng.list().find(x => x.name === 'th2')?.state !== 'running');

// a row with a Manifold Set: the hose line is on the Set's own blue check
store.config.manifoldSets.push({ name: 'Kettle to FV 1 set', steps: [{ valve: 'BM_29_DO@Valve_E_To~fermenter_BH', open: true }] });
store.config.transfers.push({ name: 'Kettle to FV 1 by Set', from: 'Boil kettle', to: 'FV 1', open: [PUMP], close: [], set: 'Kettle to FV 1 set' });
eng.write('th3', '//t\ntransfer "Kettle to FV 1 by Set", 1\n'); eng.start('th3', 'user');
const cur3 = () => eng.valveList().find(x => x.process === 'th3');
let seen = false;
for (let i = 0; i < 5; i++) {
  const b = await until(() => cur3()); assert.ok(b);
  if (b.good && /set correctly/.test(b.label)) { assert.match(b.label, /Is the manifold "Kettle to FV 1 set" set correctly\?/); assert.ok(b.label.includes('Hose_1 is in FV 1  (Quick Disconnect hose)')); assert.ok(!on(PUMP)); seen = true; break; }
  const lab = b.label; eng.confirmValve(b.name, b.input?.value ?? ''); await until(() => cur3()?.label !== lab);
}
assert.ok(seen, 'the Set\'s blue check came');
eng.stop('th3');
// two QD hoses, none in FV 1 and none on a Tab Link: none moved, the blue check says so, the pump waits for Yes
store.config.graphics.find(g => g.id === 'hq').to = 'vtop:fv2'; store.config.graphics.find(g => g.id === 'hq').from = 'ipX';
store.config.graphics.push({ id: 'hq2', kind: 'pipe', hose: true, qd: true, workspace: 'Fermentors', from: 'ipY', points: [[0, 0], [9, 9]], name: 'Hose_2', label: 'Hose_2' });
eng.write('th4', '//t\ntransfer "Kettle to FV 1", 1\n'); eng.start('th4', 'user');
const cur4 = () => eng.valveList().find(x => x.process === 'th4');
let blue4 = null;
for (let i = 0; i < 5; i++) {
  const b = await until(() => cur4()); assert.ok(b); assert.ok(!b.hose, 'no hose is moved when Skynet can\'t tell which');
  if (b.good && /set correctly/.test(b.label)) { blue4 = b; break; }
  const lab = b.label; eng.confirmValve(b.name, b.input?.value ?? ''); await until(() => cur4()?.label !== lab);
}
assert.ok(blue4, 'the blue check still comes');
assert.ok(blue4.label.includes('No QD hose is shown in FV 1. Connect one before the pump starts.'));
assert.ok(!on(PUMP), 'the pump waits');
eng.stop('th4');
console.log('transferhose ok');
process.exit(0);
