// The 3 vessel 2 pump Skynet Manifold's Flow Meter places and Fermentor outlet (OakBarn Brewery, 2026-12-28, his pictures):
// the left meter on the shared pipe right after Pump 1's riser when the Tap Water is on it and the Mash Tun has the Sparge Arm, so one
// meter reads the tap fill and the fly sparge ("would this not be a better placement ... Tap to HLT"); the Fermentor outlet (QD hose or
// Tab Link) on the upper pipe between the Fly Sparge valve and the Boil Kettle's Return, with its valve ("It has to have a valve"), so the
// right meter reads the lauter into the Boil Kettle and the wort to the fermentor; Save and Build all puts each meter in its place.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const pm = await import('../public/premanifold.js');

// the Interview picture
const opts = { fly: true, flow: true, tapValve: true, vvalves: false };
const L = pm.premadeLayout(3, 2, { fermenter: true, tap: true, returns: ['tangential', 'sparge', 'tangential'], opts });
const C = pm.PM_SH, r1 = Math.min(...L.pipes.map(p => Math.min(p[0], p[2]))) + 0;
const riser = L.elbows.reduce((m, e) => Math.min(m, e.x), Infinity);
const tee = x => L.tees.some(t => Math.abs(t.x - x) < 1);
const hltIn = L.vessels[0].retX, bkOut = L.vessels[2].outX, bkIn = L.vessels[2].retX, split = L.spots.find(s => s.side === 'split' && s.row === 'in').x;
assert.ok(L.flows[0].x > riser && L.flows[0].x < hltIn, 'the left meter between Pump 1\'s riser and the HLT\'s Return: it reads the tap fill too');
const f = L.spots.find(s => s.side === 'fermenter');
assert.ok(f && f.x > split && f.x > bkOut && f.x < bkIn && f.pump === 1, 'the Fermentor outlet between the Fly Sparge valve and the Boil Kettle\'s Return, past its Outlet line');
assert.ok(tee(f.x) && L.fermEnd.x === f.x && L.fermEnd.y > f.y, 'a Tee on the upper pipe, the valve going down, then the hose');
assert.ok(L.flows[1].x > bkIn, 'the right meter on Pump 2\'s line before the Boil Kettle\'s Return and the Fermentor outlet');
assert.ok(!L.tees.some(t => t.y > L.flows[0].y + 1 && t.x > bkIn), 'no Fermentor outlet on Pump 2\'s riser any more');
{ const L2 = pm.premadeLayout(3, 2, { fermenter: true, tap: true, returns: ['tangential', 'tangential', 'tangential'], opts });
  assert.ok(L2.flows[0].x > L2.vessels[0].retX, 'no Sparge Arm on the Mash Tun: the left meter stays before the Mash Tun\'s Return'); }
{ const L3 = pm.premadeLayout(3, 2, { fermenter: false, tap: true, returns: ['tangential', 'sparge', 'tangential'], opts });
  assert.ok(!L3.spots.some(s => s.side === 'fermenter'), 'no fermentor: no Fermentor outlet'); }

// the Sets on these pipes
{ const V = [['H', 'out', 0], ['H', 'in', 0], ['M', 'out', 1], ['M', 'in', 1], ['B', 'out', 2], ['B', 'in', 2]].map(([v, s, c]) => ({ name: v + s, vessel: v, side: s, pump: 0, col: c }));
  V.push({ name: 'P1in', side: 'pumpIn', pump: 0 }, { name: 'P2in', side: 'pumpIn', pump: 1 }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 },
    { name: 'SL', side: 'split', row: 'out' }, { name: 'SU', side: 'split', row: 'in' }, { name: 'TAP', side: 'tap' }, { name: 'F', side: 'fermenter', pump: 1 });
  const o = { idOf: n => n === 'Fermentor 1' ? 'f1' : n, isTap: n => n === 'Tap', pumpName: p => ['Pump 1', 'Pump 2'][p] };
  const set = (a, b) => { const m = pm.sharedSet(V, { from: a, to: b }, o); return { pump: m.pump, open: m.steps.filter(x => x.open).map(x => x.valve), shut: m.steps.filter(x => !x.open).map(x => x.valve) }; };
  let s = set('B', 'Fermentor 1');
  assert.equal(s.pump, 'Pump 2'); assert.deepEqual(s.open, ['Bout', 'P2in', 'P2', 'F'], 'Boil Kettle to the fermentor: Pump 2, the right meter, the QD hose');
  assert.ok(s.shut.includes('Bin') && s.shut.includes('SU'), 'with the Boil Kettle\'s Return and the Fly Sparge valve Closed');
  s = set('M', 'B');
  assert.deepEqual(s.open, ['Mout', 'P2in', 'P2', 'Bin'], 'the lauter: Pump 2, the right meter, the Boil Kettle\'s Return'); assert.ok(s.shut.includes('F'), 'the Fermentor outlet Closed');
  s = set('H', 'M');
  assert.deepEqual(s.open, ['Hout', 'P1in', 'P1', 'Min'], 'the fly sparge: Pump 1, the left meter, the Sparge Arm'); assert.ok(s.shut.includes('SU') && !s.shut.includes('F'), 'the Fly Sparge valve Closed; the other side left alone');
  s = set('Tap', 'H');
  assert.deepEqual([s.pump, ...s.open], ['', 'TAP', 'Hin'], 'tap fill: no pump, through the left meter');
  s = set('Tap', 'Fermentor 1');
  assert.deepEqual([s.pump, ...s.open], ['', 'TAP', 'SU', 'F'], 'tap water to the fermentor (cleaning): the left meter, the Fly Sparge valve, the QD hose');
  for (const v of ['Hin', 'Min', 'Bin', 'P1', 'P2']) assert.ok(s.shut.includes(v), v + ' Closed for tap water to the fermentor'); }

// the Build: the same places, tagged for the meters
assert.ok(app.includes("const tapShared = !!plan.tap && plan.returns?.[1] === 'sparge'"), 'the shared pipe place when the Tap Water and the Sparge Arm are on it');
assert.ok(app.includes("if (opts.flow && plan.tap && plan.returns?.[1] === 'sparge' && col.ar - col.r1 < 2 * C) col.r1 = col.ar - 2 * C;"), 'room for the meter when the first vessel is swapped');
assert.ok(app.includes("gap([fq, yR + 30], [fq, yR + 100], { pump: 1, side: 'fermenter' })"), 'the Fermentor outlet\'s valve on its drop');
assert.ok(app.includes("extra = p ? plan.fermenter && fq == null : plan.tap"), 'no second Fermentor outlet on Pump 2\'s riser');
assert.ok(app.includes("if (tag?.side === 'flow' && tag.job) for (const c of [a, b]) { const g = cp(c); if (g) g.flowPlace = tag.job; }"), 'the place keeps its job');
const fn = app.slice(app.indexOf('function meterFitsIntoPipes('), app.indexOf('// the other half of a Flow Meter fitting and its Device:'));
assert.ok(fn.includes("if (intoPlace(u, want === 'sparge' ? 'sparge' : 'wort')) continue;"), 'a meter goes in its Manifold place first, else the drop as before');
assert.ok(fn.includes('draft.graphics = keepG;'), 'a place it can\'t use is left as it was');
console.log('flowplaceshared: ok');
