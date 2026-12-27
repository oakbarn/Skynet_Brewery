// The Quick Disconnect hose into a Fermentor (Rule 5.53, Rule 16.22; OakBarn Brewery, 2026-12-24: "The hose in the fermentor room is
// movable with a QD"; "Make it part of the general Fermentor Check on the Hotside PRIOR to sending WORT"; "No allow it to start"): one
// line on the Fermentor check names the hose, Done moves its drawing and goes on. A transfer itself has no hose ask: the pump starts.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { transferHose, connectTarget } from '../lib/qdhose.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = path.join(ROOT, 'samples', 'configs');

// which hose: the one in the vessel (inside its top or on its fitting), else the only one; several and none in it: Skynet can't tell
{
  const fv1 = { id: 'f1', kind: 'vessel', workspace: 'F', name: 'FV_1', label: 'FV 1' }, fv2 = { id: 'f2', kind: 'vessel', workspace: 'F', name: 'FV_2', label: 'FV 2' };
  const h = (id, to, ws = 'F') => ({ id, kind: 'pipe', hose: true, qd: true, workspace: ws, name: id, ...(to ? { to } : {}) });
  const q1 = { id: 'q1', kind: 'ip', workspace: 'F', attachTo: 'f1', fitting: 'qd', name: 'QD_1' }, q2 = { id: 'q2', kind: 'ip', workspace: 'F', attachTo: 'f2', fitting: 'qd', name: 'QD_2' };
  let r = transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f1')] }, fv1);
  assert.equal(r.inDest, true); assert.equal(r.at, 'is inside the top of FV 1');
  r = transferHose({ graphics: [fv1, fv2, q1, h('H1', 'q1')] }, fv1);
  assert.equal(r.inDest, true, 'on its fitting is in place too'); assert.equal(r.at, "is connected to FV 1's fitting QD_1");
  r = transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f2')] }, fv1);
  assert.equal(r.inDest, false); assert.equal(r.at, 'is inside the top of FV 2'); assert.equal(r.target.to, 'vtop:f1', 'no QD IP: inside its top');
  r = transferHose({ graphics: [fv1, fv2, q1, q2, h('H1', 'q2')] }, fv1);
  const o3 = { id: 'o3', kind: 'ip', workspace: 'F', attachTo: 'f2', name: 'IP_3' }, q3 = { id: 'q3', kind: 'ip', workspace: 'F', fitting: 'qd', qdOn: 'o3', name: 'QD_3' };
  assert.equal(transferHose({ graphics: [fv1, fv2, o3, q3, h('H1', 'q3')] }, fv2).at, "is connected to FV 2's fitting QD_3", 'a QD sitting on an opening counts as the vessel\'s fitting');
  assert.equal(r.at, "is connected to FV 2's fitting QD_2"); assert.equal(r.target.to, 'q1', 'a Fermentor with a QD IP: the hose connects to it');
  assert.equal(r.target.put, "put it on FV 1's fitting QD_1");
  assert.equal(transferHose({ graphics: [fv1, h('H1')] }, fv1).at, 'is loose (in nothing)');
  assert.equal(transferHose({ graphics: [fv1, fv2, h('H1', 'vtop:f2'), h('H2')] }, fv1).unsure, true, 'two hoses, none in it: Skynet can\'t tell');
  const tl = { id: 'L', kind: 'ip', workspace: 'F', tabLink: 'Link_1' };
  assert.equal(transferHose({ graphics: [fv1, fv2, tl, h('H1', 'vtop:f2'), { ...h('H2'), from: 'L' }] }, fv1).hose.id, 'H2', 'the one hanging from a Tab Link');
  assert.equal(transferHose({ graphics: [fv1] }, fv1), null, 'no QD hose: nothing to name');
  assert.equal(transferHose({ graphics: [fv1, h('H1', 'vtop:f2', 'Other')] }, fv1), null, 'a hose on another Tab is not on the way');
  assert.equal(transferHose({ graphics: [fv1, { id: 'ip9', kind: 'ip', workspace: 'F' }, h('H1', 'ip9')] }, fv1), null, 'a hose joined into a pipe run is not a vessel hose');
  // the same .connect as on the Hot Side: a Fermentor's QD IP and its top are both targets
  const cfg = { graphics: [fv1, q1, { ...h('H1'), from: 'L' }] };
  assert.equal(connectTarget(cfg, cfg.graphics[2], 'QD_1').to, 'q1');
  assert.equal(connectTarget(cfg, cfg.graphics[2], 'FV_1').to, 'vtop:f1');
}

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'xhose'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
loadSample(SAMPLES, 'three-vessel-one-pump', { store, engine: eng, hw: new Hardware(store) });
store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), units: 'US' };
const bk = store.config.graphics.find(g => g.name === 'BK_Vessel');
const fv = (i, x) => ({ ...structuredClone(bk), id: 'fv' + i, name: 'FV_' + i, label: 'FV ' + i, vtype: 'Fermenter', workspace: 'Fermentors', x, ports: {}, measAt: 0, currentVolume: 0 });
store.config.workspaces.push({ name: 'Fermentors', id: 'FE', width: 1600, height: 900 });
store.config.graphics.push(fv(1, 700), fv(2, 1100),
  { id: 'tlB', kind: 'ip', workspace: 'Fermentors', x: 180, y: 180, w: 40, h: 40, tabLink: 'Link_1', label: 'Link_1', name: 'IP_TL2' },
  { id: 'hq', kind: 'pipe', hose: true, qd: true, workspace: 'Fermentors', from: 'tlB', to: 'vtop:fv2', points: [[200, 200], [1200, 320]], name: 'Hose_1', label: 'Hose_1' });
const PUMP = 'BM_22_DO@Pump_Pump_BH';
store.config.transfers.push({ name: 'Kettle to FV 1', from: 'Boil kettle', to: 'FV 1', open: [PUMP], close: [] });
const hl = store.config.graphics.find(g => g.name === 'BK_Vessel'); hl.currentVolume = 20; hl.measAt = 0;

const isF = g => g.vtype === 'Fermenter';
const until = async (f, ms = 15000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const on = n => !!store.getProp(n, 'state');
const hose = () => store.config.graphics.find(g => g.id === 'hq');
const answer = async (cur, stop) => {      // answers each ask (volumes: kept) until stop(ask) says this is the one
  for (let i = 0; i < 6; i++) {
    const a = await until(() => cur()); if (!a) return null;
    if (stop(a)) return a;
    for (const g of store.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0;
    const lab = a.label; eng.confirmValve(a.name, a.choices ? a.choices[0][1] : a.input?.value ?? ''); await until(() => cur()?.label !== lab);
  }
  return null;
};

// 1. a transfer into a Fermentor with the hose drawn in FV 2: no hose ask, no blue check, the pump starts (the Fermentor check has it)
{
  const p = 'th', cur = () => eng.valveList().find(a => a.process === p);
  eng.write(p, '//t\ntransfer "Kettle to FV 1", 1\n'); eng.start(p, 'user');
  const seen = [];
  for (let i = 0; i < 6 && !on(PUMP); i++) {
    const a = await until(() => cur() || on(PUMP)); if (on(PUMP)) break;
    const c = cur(); if (!c) continue; seen.push(c);
    for (const g of store.config.graphics.filter(x => x.kind === 'vessel')) g.measAt = 0;
    const lab = c.label; eng.confirmValve(c.name, c.input?.value ?? ''); await until(() => cur()?.label !== lab || on(PUMP));
  }
  assert.ok(await until(() => on(PUMP)), 'the pump starts');
  assert.ok(seen.every(a => !a.hose && !a.good), 'no hose move and no blue check on a plain transfer: ' + seen.map(a => a.label).join(' | '));
  assert.equal(hose().to, 'vtop:fv2', 'the hose drawing is not moved by a transfer');
  eng.stop(p); await until(() => eng.list().find(x => x.name === p)?.state !== 'running');
}

// 2. the Fermentor check before the wort goes (pick_fermentor's recheck): one line names the hose and where to put it; Done moves the
// drawing and goes on, nothing else is asked about the hose
{
  for (const id of ['fv1', 'fv2']) store.config.graphics.find(g => g.id === id).fermStatus = 'ready';
  store.config.fermPlan = { names: ['FV_1'] };
  const p = 'pf', cur = () => eng.valveList().find(a => a.process === p);
  eng.write(p, '//t\npick_fermentor\nprint "after"\n'); eng.start(p, 'user');
  const a = await answer(cur, x => /Recheck before the wort goes/.test(x.label));
  assert.ok(a, 'the recheck comes');
  assert.ok(a.label.includes('the wort supply is in place: Hose_1 is inside the top of FV 2: put it inside the top of FV 1. Press Done'), 'the hose line: ' + a.label);
  assert.ok(!eng.valveList().some(x => x.hose), 'no separate hose pop-up');
  eng.confirmValve(a.name, true);
  assert.ok(await until(() => hose().to === 'vtop:fv1'), 'Done: the hose is drawn in FV 1');
  assert.ok(await until(() => eng.list().find(x => x.name === p)?.state !== 'running'), 'it goes on');
  assert.ok(!eng.valveList().some(x => x.hose), 'still no hose pop-up');
}

// 3. the hose already in it: the line says so
{
  const p = 'pf2', cur = () => eng.valveList().find(a => a.process === p);
  for (const g of store.config.graphics.filter(isF)) { delete g.fermBatch; g.fermStatus = 'ready'; }
  eng.write(p, '//t\npick_fermentor\n'); eng.start(p, 'user');
  const a = await answer(cur, x => /Recheck before the wort goes/.test(x.label));
  assert.ok(a?.label.includes('Hose_1 (Quick Disconnect hose) is inside the top of FV 1.'), 'in place: ' + a?.label);
  eng.stop(p);
}
// 4. a Fermentor with a QD IP: Done connects the hose to it, as on the Hot Side
{
  // as Skynet builds it: an opening of FV 1, and a Quick Disconnect sitting on it (Rule 5.28)
  store.config.graphics.push({ id: 'of1', kind: 'ip', workspace: 'Fermentors', attachTo: 'fv1', x: 760, y: 120, w: 16, h: 16, name: 'IP_F1' },
    { id: 'qf1', kind: 'ip', workspace: 'Fermentors', fitting: 'qd', qdOn: 'of1', x: 750, y: 110, w: 40, h: 40, name: 'QD_F1', label: 'QD_F1' });
  hose().to = 'vtop:fv2';
  const p = 'pf3', cur = () => eng.valveList().find(a => a.process === p);
  for (const g of store.config.graphics.filter(isF)) { delete g.fermBatch; g.fermStatus = 'ready'; }
  eng.write(p, '//t\npick_fermentor\n'); eng.start(p, 'user');
  const a = await answer(cur, x => /Recheck before the wort goes/.test(x.label));
  assert.ok(a?.label.includes("Hose_1 is inside the top of FV 2: put it on FV 1's fitting QD_F1."), 'fitting: ' + a?.label);
  eng.confirmValve(a.name, true);
  assert.ok(await until(() => hose().to === 'qf1'), 'Done: connected to the QD IP');
  eng.stop(p);
}
// 5. a 1 vessel Skynet Manifold's Return hose (moved to the fermentor for the wort): one ask before cleaning puts it back in the pot's top
// (OakBarn Brewery, 2026-12-27: "There will be a nanny before the next transfer to a fermentor and one before a brewer cleans")
{
  const p = 'cl', cur = () => eng.valveList().find(a => a.process === p);
  eng.write(p, '//t\nrecipe_steps "Clean", "start"\nprint "after"\n'); eng.start(p, 'user');
  assert.ok(await until(() => eng.list().find(x => x.name === p)?.state !== 'running'), 'no Manifold hose: nothing asked before cleaning');
  store.config.graphics.push({ id: 'hr', kind: 'pipe', hose: true, qd: true, workspace: 'Fermentors', to: 'vtop:fv1', points: [[0, 0], [9, 9]], name: 'Hose_R', label: 'Hose_R', pmMove: true, pmVessel: 'Boil Kettle' });
  eng.start(p, 'user');
  const a = await until(() => cur());
  assert.ok(a?.label.startsWith('Before cleaning: put Hose_R (Quick Disconnect hose from the Manifold) back into the top of Boil Kettle'), 'the ask: ' + a?.label);
  assert.ok(/on a fermentor, on a Return Hose or hung up/.test(a.label), 'where it may be');
  eng.confirmValve(a.name, 'done');
  assert.ok(await until(() => eng.list().find(x => x.name === p)?.state !== 'running'), 'Done: cleaning goes on');
  // the Fermentor check before the next transfer names it too, wherever it is now
  const hl2 = eng._fermHoseLine({ label: 'FV 9', name: 'FV_9', workspace: 'Nowhere' });
  assert.ok(hl2.line.includes('move it into FV 9 (it may be in the top of Boil Kettle, on another fermentor, on a Return Hose or hung up)'), 'Fermentor check line: ' + hl2.line);
  store.config.graphics = store.config.graphics.filter(g => g.id !== 'hr');
}
console.log('transferhose ok');
process.exit(0);
