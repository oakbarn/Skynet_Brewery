// Red valves (OakBarn Brewery, 2026-12-26): Skynet's Pre-Made Manifolds get a valve on every valve place with a red circle; "All Red Valves
// are like Pipes (no control and Open Flow)"; on the Build Tab one can be swapped for one of the brewer's valves or made a joined pipe.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const store = readFileSync(new URL('../lib/store.js', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const { premadeLayout, premadeSvg } = await import('../public/premanifold.js');
assert.equal(premadeLayout(3, 1).spots.length, 6, 'one pump: a place on each vessel line');
assert.equal(premadeLayout(2, 0, { fermenter: true }).spots.length, 5, 'gravity: each line and the Fermentor outlet');
assert.equal((premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true }).match(/stroke="#e02424"/g) || []).length, 12, 'every place with no valve answered is a red valve');
assert.equal((premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true, manual: 2 }).match(/stroke="#e02424"/g) || []).length, 10, 'a valve answered fills a place, not red');
assert.match(app, /const mvOpen = g => \{ if \(g\?\.redValve\) return true;/, 'drawn open: flow goes through');
assert.match(app, /if \(g\.redValve\) \{ toast\(RED_VALVE_WORDS/, 'a click does not shut it');
assert.match(store, /if \(el\?\.redValve\) return true;/, 'the Brain never shuts it');
assert.match(store, /state: !!g\.open \|\| !!g\.redValve/, 'the Brain starts it open');
assert.match(engine, /if \(el\.redValve\) return;/, 'a Process never asks for it');
assert.match(app, /function premadeValves\(ws, info, pumps = \[\]\)/, 'built on every valve place');
assert.match(app, /confirmation: true, open: false, image: MF_MANUAL_PIC/);
assert.match(app, /function redToPipe\(g\)/); assert.match(app, /function redToMine\(g, e\)/); assert.match(app, /function redAllToPipes\(\)/);
assert.match(html, /id="redToPipes"/, 'the Build Tab button');
console.log('red valves ok');
// a red valve set up as a Manual or Motorized Valve (2026-12-26)
{ const { readFileSync: rf } = await import('node:fs'); const a = rf(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const w of ['function redToManual(g)', 'async function redToNewMotor(g)', "'✋ Manual Valve'", "'➕ New Motorized Valve (pick its Interface and Port)'", "bluePopup('Wire it to work'"]) if (!a.includes(w)) throw new Error('missing ' + w);
  console.log('red valve setup ok'); }
// a Pre-Made Manifold starts with Manual Valves and Skynet fills its Manifold Sets; the caveat; ↩ Choose a different Manifold; 🧩 Manifold Sets (2026-12-26)
{
  const pm = await import('../public/premanifold.js');
  const V = [{ name: 'A', vessel: 'h', pump: 0, side: 'out' }, { name: 'B', vessel: 'h', pump: 0, side: 'in' }, { name: 'C', vessel: 'm', pump: 0, side: 'out' }, { name: 'D', vessel: 'm', pump: 0, side: 'in' }, { name: 'T', vessel: '', pump: 0, side: 'tap' }];
  const r = pm.premadeSets(V, [{ name: 'Tap Water to HLT', from: 'Tap Water', to: 'HLT' }, { name: 'HLT to MT', from: 'HLT', to: 'MT' }, { name: 'Mine', from: 'HLT', to: 'MT', set: 'X' }],
    { idOf: n => ({ HLT: 'h', MT: 'm' })[n], isTap: n => n === 'Tap Water', pumpName: () => 'P1' });
  assert.equal(r.sets.length, 2);
  assert.deepEqual(r.sets[1].steps.filter(s => s.open).map(s => s.valve), ['A', 'D']);
  assert.deepEqual(r.sets[1].steps.filter(s => !s.open).map(s => s.valve), ['B', 'C', 'T']);
  assert.deepEqual(r.sets[0].steps.filter(s => s.open).map(s => s.valve), ['T', 'B']);
  assert.deepEqual(r.rows[1].open, ['P1']); assert.deepEqual(r.rows[0].open, []); assert.equal(r.rows[2].set, 'X');
  const g = pm.premadeSets(V, [{ name: 'HLT to MT', from: 'HLT', to: 'MT' }], { idOf: n => ({ HLT: 'h', MT: 'm' })[n], isTap: () => false, gravity: true });
  assert.equal(g.sets.length, 0, 'no vessel to vessel Set with no pump');
  const app2 = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app2, /color: '#8a8f96', confirmation: true, open: false, image: MF_MANUAL_PIC,\n\s+pmSpot:/, 'Pre-Made places start as Manual Valves');
  assert.match(app2, /'↩ Choose a different Manifold'/); assert.match(app2, /async function valveSetsPop\(v\)/); assert.match(app2, /\.\.\.\(gone\.length \? \{ gone \} : \{\}\)/);
  const si = await import('../public/setupinterview.js');
  assert.match(si.MF_PARTS_CAVEAT, /needs real piping, hoses, fittings and valves/);
  const q = si.SETUP_QUESTIONS.find(x => x.id === 'mfPick'); assert.ok(q.onPickPop.skynet && q.onPickPop.skynetFermTap);
  assert.match(readFileSync(new URL('../server.js', import.meta.url), 'utf8'), /Array\.isArray\(body\.gone\)/);
  console.log('Pre-Made Manual Valves and Sets ok');
}
// the Skynet Manifold for 3 vessels and 2 pumps (OakBarn Brewery, 2026-12-26, his simpler drawing, with the two split valves): a row on one
// pump's side runs with both splits Closed (a fly sparge runs both pumps at once); a row that crosses opens the upper split
{ const { sharedSet } = await import('../public/premanifold.js');
  const V = [['H', 'out', 0], ['H', 'in', 0], ['M', 'out', 1], ['M', 'in', 1], ['B', 'out', 2], ['B', 'in', 2]].map(([v, s, c]) => ({ name: v + s, vessel: v, side: s, pump: 0, col: c }));
  V.push({ name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 }, { name: 'SL', side: 'split', row: 'out' }, { name: 'SU', side: 'split', row: 'in' }, { name: 'TAP', side: 'tap' }, { name: 'F', side: 'fermenter', pump: 1 });
  const o = { idOf: n => n, isTap: n => n === 'Tap', pumpName: p => ['Pump 1', 'Pump 2'][p] };
  const on = (f, t) => { const m = sharedSet(V, { from: f, to: t }, o); return [m.pump, m.steps.filter(x => x.open).map(x => x.valve).join(' ')]; };
  assert.deepEqual(on('H', 'M'), ['Pump 1', 'Hout P1 Min'], 'HLT to Mash Tun: Pump 1, splits Closed');
  assert.deepEqual(on('M', 'B'), ['Pump 2', 'Mout P2 Bin'], 'Mash Tun to Boil Kettle: Pump 2, splits Closed, so both run at once');
  assert.deepEqual(on('H', 'B'), ['Pump 1', 'Hout P1 SU Bin'], 'HLT to Boil Kettle crosses the upper split');
  assert.deepEqual(on('Tap', 'H'), ['', 'TAP Hin'], 'Tap Water: no pump');
  assert.deepEqual(on('B', 'F1'), ['Pump 2', 'Bout P2 F'], 'to the Fermentor on Pump 2');
  assert.equal(sharedSet(V, { from: 'H', to: 'M' }, { ...o, pumpName: p => p ? 'Pump 2' : '' }).steps.filter(x => x.open).map(x => x.valve).join(' '), 'Hout P2 SL SU Min', 'no Pump 1: Pump 2 across both splits');
  assert.match(app, /premadeIsShared\(lines\.length, \+plan\.pumps\)\) return premadeShared\(/, 'the Panel builds it for 3 vessels and 2 pumps'); }
