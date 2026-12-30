// Red valves (OakBarn Brewery, 2026-12-26): Skynet's Pre-Made Manifolds get a valve on every valve place with a red circle; "All Red Valves
// are like Pipes (no control and Open Flow)"; on the Build Tab one can be swapped for one of the brewer's valves or made a joined pipe.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const store = readFileSync(new URL('../lib/store.js', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const { premadeLayout, premadeSvg } = await import('../public/premanifold.js');
assert.equal(premadeLayout(3, 1).spots.length, 7, 'one pump: a place on each vessel line and the pump outlet');
assert.equal(premadeLayout(2, 0, { fermenter: true }).spots.length, 5, 'gravity: each line and the Fermentor outlet');
// the picture shows what the build makes: every place a Manual Valve, no red (2026-12-26 ~22:25Z)
assert.equal((premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true }).match(/stroke="#e02424"/g) || []).length, 0, 'no red valves in the picture');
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
// his markup of the 3 vessel 2 pump Manifold (2026-12-27): a valve on each pump's inlet and outlet, the Fly Sparge valve, the vessel line
// valves optional where the vessel has its own, the Tap Water valve optional, Flow Meter places, the QD hose with no Fermentor outlet
{
  const pm = await import('../public/premanifold.js'), own = [{ out: true, in: true }, { out: true, in: true }, { out: true, in: true }], returns = ['tangential', 'sparge', 'tangential'];
  const sides = o => pm.premadeLayout(3, 2, { fermenter: true, tap: true, returns, own, opts: o }).spots.map(s => s.side).sort().join(',');
  assert.equal(sides({}), 'fermenter,pump,pump,pumpIn,pumpIn,split,split,tap', 'his starting picks: Fly Sparge, the Tap Water valve, the vessels\' own valves');
  assert.equal(sides({ fly: false, tapValve: false }), 'fermenter,pump,pump,pumpIn,pumpIn', 'Batch Sparge, the Hose Bib by hand: no splits, no Tap Water valve');
  assert.equal(pm.premadeLayout(3, 2, { returns, own, opts: { vvalves: true } }).spots.filter(s => ['out', 'in'].includes(s.side)).length, 6, 'a valve on every vessel line');
  assert.equal(pm.premadeLayout(3, 2, { returns, own, opts: { flow: true } }).flows.length, 2, 'two Flow Meter places');
  assert.equal(pm.premadeLayout(3, 2, { returns, own }).qds.filter(q => q.up).length, 1, 'no Fermentor outlet: the Boil Kettle\'s Tangential is a QD hose');
  assert.equal(pm.premadeLayout(3, 2, { fermenter: true, returns, own }).qds.length, 0);
  assert.deepEqual(pm.mfOptsClean({ fly: false, x: 1 }), { fly: false, vvalves: false, tapValve: true, flow: false, pushTap: false, pushPot: false, drain: false }, 'the push and drain ticks start off');
  // the Sets open the pump's Inlet valve too, both valves on a line, and no upper split with Batch Sparge
  const V = [{ name: 'Hout', vessel: 'h', side: 'out', col: 0 }, { name: 'Hin', vessel: 'h', side: 'in', col: 0 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Mout2', vessel: 'm', side: 'out', col: 1 },
    { name: 'Min', vessel: 'm', side: 'in', col: 1 }, { name: 'Bin', vessel: 'b', side: 'in', col: 2 }, { name: 'P1in', side: 'pumpIn', pump: 0 }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2in', side: 'pumpIn', pump: 1 }, { name: 'P2', side: 'pump', pump: 1 }];
  const o = { idOf: n => ({ HLT: 'h', MT: 'm', BK: 'b' })[n], isTap: () => false, pumpName: p => ['Pump 1', 'Pump 2'][p] };
  assert.deepEqual(pm.sharedSet(V, { from: 'HLT', to: 'MT' }, o).steps.filter(s => s.open).map(s => s.valve), ['Hout', 'P1in', 'P1', 'Min']);
  assert.deepEqual(pm.sharedSet(V, { from: 'MT', to: 'BK' }, o).steps.filter(s => s.open).map(s => s.valve), ['Mout', 'Mout2', 'P2in', 'P2', 'Bin'], 'Batch Sparge: the pipes are open, no split to open');
  for (const w of ["const flow = (cx, job = '') => opts.flow ? [[cx, { pump: -1, side: 'flow', ...(job ? { job } : {}) }]] : [];", "gap([x, yO + 30], [x, yO + 100], { pump: p, side: 'pumpIn' })", "else if (!opts.tapValve) hoseBib(run(ts, open([x - 110, yR + 50])));",
    "if (own && opts.vvalves) own.pmSpot", "gaps.filter(([, , tag]) => tag?.side !== 'flow')", "hose(top.id, ipCenter(top), end.id, end.c, qd ? { qd: true } : {});", "if (!done && q.optTicks?.(a))"]) assert.ok(app.includes(w), w);
  console.log('3 vessel 2 pump markup ok');
}
// "Do you ever Fly Sparge?" (2026-12-27): its own page before the Manifold pick, only for 3 vessels and 2 pumps; its answer sets the two valves
{
  const si = await import('../public/setupinterview.js');
  const q = si.SETUP_QUESTIONS.find(x => x.id === 'flySparge'), at = id => si.SETUP_QUESTIONS.findIndex(x => x.id === id);
  assert.ok(q && at('flySparge') < at('mfPick'), 'asked before the Manifold is picked');
  assert.ok(q.show({ vesselCount: '3', pumpTotal: '2', mfPlanNow: 'yes' }) && q.show({ vesselCount: '3', pumpTotal: '1', mfPlanNow: 'yes' }) && !q.show({ vesselCount: '3', pumpTotal: '3', mfPlanNow: 'yes' }), 'only where it changes the Manifold (1 pump: a line that it needs 2)');
  assert.equal(si.mfPlanOf({ vesselCount: '3', pumpTotal: '2', flySparge: 'no' }).opts.fly, false);
  assert.equal(si.mfPlanOf({ vesselCount: '3', pumpTotal: '2', flySparge: 'yes', mfOpts: { fly: false } }).opts.fly, true, 'the answer wins');
  assert.ok(app.includes('function premadeAlign(vessels, pumps, ws, info, g0)'), 'each vessel over its own lines');
  console.log('fly sparge question ok');
}
// the 3 vessel 3 pump Skynet Manifold (2026-12-27, his drawing; "OK Move it"): each Outlet to its own pump, a valve on each pump's
// outlet, A and B in the upper pipe (B left of Pump 2's riser), the Fermentor outlet on Pump 3's riser
{
  const pm = await import('../public/premanifold.js'), own = [{ out: true, in: true }, { out: true, in: true }, { out: true, in: true }], returns = ['tangential', 'sparge', 'tangential'];
  const L3 = pm.premadeLayout(3, 3, { fermenter: true, tap: true, returns, own });
  assert.equal(L3.spots.map(s => s.side).sort().join(','), 'fermenter,pump,pump,pump,split,split,split,tap', '7 always (A, B and the Boil Kettle isolation C), the Tap Water valve by choice');
  assert.equal(pm.premadeLayout(3, 3, { fermenter: true, tap: true, returns, own, opts: { vvalves: true } }).spots.length, 14, '14 in all');
  assert.ok(pm.PM3_COLS.br < pm.PM3_COLS.B && pm.PM3_COLS.B < pm.PM3_COLS.p2, 'B between the Sparge Arm\'s Tee and Pump 2\'s riser');
  const V = [{ name: 'Hout', vessel: 'h', side: 'out', col: 0 }, { name: 'Hin', vessel: 'h', side: 'in', col: 0 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Min', vessel: 'm', side: 'in', col: 1 },
    { name: 'Bout', vessel: 'b', side: 'out', col: 2 }, { name: 'Bin', vessel: 'b', side: 'in', col: 2 }, { name: 'A', side: 'split', row: 'a' }, { name: 'B', side: 'split', row: 'b' }, { name: 'C', side: 'split', row: 'c' },
    { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 }, { name: 'P3', side: 'pump', pump: 2 }, { name: 'F', side: 'fermenter', pump: 2 }, { name: 'T', side: 'tap', pump: 0 }];
  const o = { idOf: n => ({ HLT: 'h', MT: 'm', BK: 'b', Fermentor: 'f' })[n], isTap: n => n === 'Tap Water', pumpName: p => ['Pump 1', 'Pump 2', 'Pump 3'][p] };
  const opened = (f, t) => { const m = pm.sharedSet3(V, { from: f, to: t }, o); return m && [m.pump, ...m.steps.filter(s => s.open).map(s => s.valve)].join(' '); };
  assert.equal(opened('HLT', 'MT'), 'Pump 1 Hout P1 A Min', 'the sparge water: A only');
  assert.equal(opened('MT', 'BK'), 'Pump 2 Mout P2 C Bin', 'the wort: B stays shut, so both run at once');
  assert.equal(opened('MT', 'MT'), 'Pump 2 Mout P2 B Min', 'Mash Tun recirculation: B open, A shut');
  assert.equal(opened('BK', 'Fermentor'), 'Pump 3 Bout P3 F');
  assert.equal(opened('Tap Water', 'BK'), ' T A B C Bin');
  // two rows at once (OakBarn Brewery: "so the Mash Tun could be cleaning while whirlpooling"): neither shuts the other's valves
  const shutBy = (f, t) => pm.sharedSet3(V, { from: f, to: t }, o).steps.filter(s => !s.open).map(s => s.valve);
  assert.deepEqual(shutBy('MT', 'MT').filter(v => ['P3', 'Bout', 'Bin', 'F'].includes(v)), [], 'Mash Tun cleaning leaves the whirlpool alone');
  assert.ok(shutBy('MT', 'MT').includes('C') && shutBy('BK', 'BK').includes('C'), 'C shut for both');
  assert.deepEqual(shutBy('BK', 'BK').filter(v => ['P2', 'Mout', 'Min', 'B'].includes(v)), [], 'the whirlpool leaves the Mash Tun alone');
  assert.deepEqual(shutBy('HLT', 'MT').filter(v => ['P2', 'Mout', 'Bin'].includes(v)), [], 'a fly sparge: the sparge water leaves the wort alone');
  const r = pm.premadeSets(V, [{ name: 'HLT to MT', from: 'HLT', to: 'MT' }], o); assert.equal(r.sets.length, 1, 'premadeSets picks the 3 pump Sets');
  for (const w of ["if (P3 || P22 || P11) {", "[[col.B, { pump: -1, side: 'split', row: 'b' }]]", "const premadeIsShared = (vessels, pumps) => mfShared(vessels, pumps);"]) assert.ok(app.includes(w), w);
  console.log('3 vessel 3 pump ok');
}
// the 3 vessel 1 pump Skynet Manifold (2026-12-27, his drawing): no valve in either pipe, one on the pump's outlet, a Flow Meter place after
// the riser, the Fermentor outlet at the right end; one transfer at a time, so Fly Sparge with one pump only gets a line on the pick page
{
  const pm = await import('../public/premanifold.js'), si = await import('../public/setupinterview.js'), own = [{ out: true, in: true }, { out: true, in: true }, { out: true, in: true }], returns = ['tangential', 'sparge', 'tangential'];
  assert.equal(pm.premadeLayout(3, 1, { fermenter: true, tap: true, returns, own }).spots.map(s => s.side).sort().join(','), 'fermenter,pump,tap');
  assert.equal(pm.premadeLayout(3, 1, { fermenter: true, tap: true, returns, own, opts: { vvalves: true } }).spots.length, 9, '9 in all');
  assert.equal(pm.premadeLayout(3, 1, { returns, own, opts: { flow: true } }).flows.length, 1);
  const V = [{ name: 'Hout', vessel: 'h', side: 'out', col: 0 }, { name: 'Min', vessel: 'm', side: 'in', col: 1 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Bin', vessel: 'b', side: 'in', col: 2 },
    { name: 'P1', side: 'pump', pump: 0 }, { name: 'F', side: 'fermenter', pump: 0 }, { name: 'T', side: 'tap', pump: 0 }];
  const o = { idOf: n => ({ HLT: 'h', MT: 'm', BK: 'b', Fermentor: 'f' })[n], isTap: n => n === 'Tap Water', pumpName: () => 'Pump 1' };
  const r = pm.premadeSets(V, [{ name: 'a', from: 'HLT', to: 'MT' }, { name: 'b', from: 'Tap Water', to: 'BK' }, { name: 'c', from: 'BK', to: 'Fermentor' }], o);
  assert.deepEqual(r.sets.map(x => x.steps.filter(s => s.open).map(s => s.valve).join(' ')), ['Hout P1 Min', 'T Bin']);
  assert.deepEqual(r.rows[0].open, ['Pump 1']);
  assert.ok(si.SETUP_QUESTIONS.find(q => q.id === 'mfPick').under({ vesselCount: '3', pumpTotal: '1', flySparge: 'yes', mfPlanNow: 'yes' }).includes(si.MF_FLY_ONE_PUMP));
  assert.equal(si.mfPlanOf({ vesselCount: '3', pumpTotal: '1', flySparge: 'yes' }).pumps, 1);
  assert.ok(app.includes('if (P1) {'));
  console.log('3 vessel 1 pump ok');
}
// the 2 vessel 1 pump Skynet Manifold (2026-12-27, his drawing): as the 3 vessel one, the Fermentor outlet straight on from the upper pipe's
// right end (its valve, then the Tab Link); 7 valves with every option on. And a vessel whose Return opening is on its left gets its two lines
// swapped, so its hoses never cross
{
  const pm = await import('../public/premanifold.js'), si = await import('../public/setupinterview.js'), own = [{ out: true, in: true }, { out: true, in: true }], returns = ['tangential', 'sparge'];
  assert.ok(pm.mfShared(2, 1) && pm.mfShared(3, 3) && pm.mfShared(2, 2) && !pm.mfShared(2, 3) && !pm.mfShared(4, 1));
  const L = pm.premadeLayout(2, 1, { fermenter: true, tap: true, returns, own, opts: { vvalves: true } });
  assert.equal(L.spots.length, 7, '7 in all'); assert.equal(L.shared, true); assert.equal(L.fermEnd.y, L.spots.find(s => s.side === 'fermenter').y, 'the Fermentor valve on the upper pipe, no drop');
  assert.equal(pm.premadeLayout(2, 1, { fermenter: true, tap: true, returns, own }).spots.map(s => s.side).sort().join(','), 'fermenter,pump,tap');
  assert.ok(!si.SETUP_QUESTIONS.find(q => q.id === 'flySparge').show({ vesselCount: '2', pumpTotal: '1', mfPlanNow: 'yes' }), '2 vessels: no Fly Sparge question');
  const V = [{ name: 'Kout', vessel: 'k', side: 'out', col: 0 }, { name: 'Kin', vessel: 'k', side: 'in', col: 0 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Min', vessel: 'm', side: 'in', col: 1 },
    { name: 'P1', side: 'pump', pump: 0 }, { name: 'F', side: 'fermenter', pump: 0 }];
  const o = { idOf: n => ({ BK: 'k', MT: 'm', Fermentor: 'f' })[n], isTap: () => false, pumpName: () => 'Pump 1' };
  const r = pm.premadeSets(V, [{ name: 'a', from: 'BK', to: 'MT' }, { name: 'b', from: 'MT', to: 'BK' }, { name: 'c', from: 'BK', to: 'Fermentor' }], o);
  assert.deepEqual(r.sets.map(x => x.steps.filter(s => s.open).map(s => s.valve).join(' ')), ['Kout P1 Min', 'Mout P1 Kin', 'Kout P1 F']);
  for (const w of ['const two = ls.length === 2;', 'const retLeft = (l, i) =>', 'info.shared ? [(ca[0] + cb[0]) / 2']) assert.ok(app.includes(w), w);
  console.log('2 vessel 1 pump ok');
}
// the 2 vessel 2 pump Skynet Manifold (2026-12-27, his drawing; "Move it": the Fermentor outlet between the kettle's Return and A): 9 valves
// with every option on; A shut, Pump 1 whirlpools the kettle while Pump 2 cleans the Mash Tun, neither shutting the other's valves
{
  const pm = await import('../public/premanifold.js'), own = [{ out: true, in: true }, { out: true, in: true }], returns = ['tangential', 'sparge'];
  const L = pm.premadeLayout(2, 2, { fermenter: true, tap: true, returns, own, opts: { vvalves: true } });
  assert.equal(L.spots.length, 9, '9 in all'); assert.equal(L.shared, true);
  const f = L.spots.find(s => s.side === 'fermenter'), a = L.spots.find(s => s.side === 'split'), kin = L.spots.find(s => s.side === 'in' && s.vessel === 0);
  assert.ok(kin.x < f.x && f.x < a.x, 'the Fermentor outlet between the kettle Return and A');
  const V = [{ name: 'Kout', vessel: 'k', side: 'out', col: 0 }, { name: 'Kin', vessel: 'k', side: 'in', col: 0 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Min', vessel: 'm', side: 'in', col: 1 },
    { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 }, { name: 'A', side: 'split', row: 'a' }, { name: 'F', side: 'fermenter', pump: 0 }, { name: 'T', side: 'tap', pump: 0 }];
  const o = { idOf: n => ({ BK: 'k', MT: 'm', Fermentor: 'f' })[n], isTap: n => n === 'Tap Water', pumpName: p => ['Pump 1', 'Pump 2'][p] };
  const set = (f, t) => pm.premadeSets(V, [{ name: 'x', from: f, to: t }], o).sets[0]?.steps || [];
  const opened = (f, t) => set(f, t).filter(s => s.open).map(s => s.valve).join(' '), shut = (f, t) => set(f, t).filter(s => !s.open).map(s => s.valve);
  assert.equal(opened('BK', 'MT'), 'Kout P1 A Min'); assert.equal(opened('MT', 'BK'), 'Mout P2 A Kin');
  assert.equal(opened('BK', 'BK'), 'Kout P1 Kin'); assert.equal(opened('MT', 'MT'), 'Mout P2 Min');
  assert.equal(opened('BK', 'Fermentor'), 'Kout P1 F', 'the wort stays on Pump 1\'s side of A'); assert.equal(opened('Tap Water', 'BK'), 'T Kin');
  assert.deepEqual(shut('BK', 'BK').filter(v => ['P2', 'Mout', 'Min'].includes(v)), [], 'the whirlpool leaves the Mash Tun alone');
  assert.deepEqual(shut('MT', 'MT').filter(v => ['P1', 'Kout', 'Kin', 'F'].includes(v)), [], 'Mash Tun cleaning leaves the kettle alone');
  assert.deepEqual(shut('BK', 'Fermentor').filter(v => ['P2', 'Mout', 'Min'].includes(v)), [], 'cleaning goes on during the transfer');
  assert.ok(shut('BK', 'BK').includes('A') && shut('MT', 'MT').includes('A'));
  console.log('2 vessel 2 pump ok');
}
// the 1 vessel 1 pump Skynet Manifold (2026-12-27, his drawing): no Manifold valve on the Outlet, the Fermentor outlet straight on from the
// Return's Tee; 4 valves with every option on; fill, recirculate and to the Fermentor
{
  const pm = await import('../public/premanifold.js'), si = await import('../public/setupinterview.js');
  assert.ok(pm.mfShared(1, 1) && !pm.mfShared(1, 2));
  const L = pm.premadeLayout(1, 1, { fermenter: true, tap: true, returns: ['tangential'], own: [{ out: true, in: true }], opts: { vvalves: true } });
  assert.equal(L.spots.map(s => s.side).sort().join(','), 'fermenter,in,pump,tap', '4 in all, none on the Outlet');
  assert.equal(pm.premadeLayout(1, 1, { fermenter: true, tap: true }).spots.length, 4, 'the Return line gets the Manifold\'s valve when the vessel has none');
  assert.ok(!si.SETUP_QUESTIONS.find(q => q.id === 'flySparge').show({ vesselCount: '1', pumpTotal: '1', mfPlanNow: 'yes' }));
  const V = [{ name: 'Kin', vessel: 'k', side: 'in', col: 0 }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'F', side: 'fermenter', pump: 0 }, { name: 'T', side: 'tap', pump: 0 }];
  const o = { idOf: n => ({ BK: 'k', Fermentor: 'f' })[n], isTap: n => n === 'Tap Water', pumpName: () => 'Pump 1' };
  const r = pm.premadeSets(V, [{ name: 'a', from: 'Tap Water', to: 'BK' }, { name: 'b', from: 'BK', to: 'BK' }, { name: 'c', from: 'BK', to: 'Fermentor' }], o);
  assert.deepEqual(r.sets.map(x => x.steps.filter(s => s.open).map(s => s.valve).join(' ')), ['T Kin', 'P1 Kin', 'P1 F']);
  assert.ok(app.includes('if (P11) { const x = col.ao;'));
  console.log('1 vessel 1 pump ok');
}
// an All in One's built-in pump is not counted on Number of Pumps (2026-12-27): its line shows only with an All in One that has one
{
  const si = await import('../public/setupinterview.js'), q = si.SETUP_QUESTIONS.find(x => x.id === 'pumpTotal');
  assert.deepEqual(q.under({ vesselCount: '1', vesselHeat: 'aiocontrol', vesselAio: 'brewzilla' }), [si.AIO_PUMP_COUNT_LINE]);
  assert.deepEqual(q.under({ vesselCount: '1', vesselHeat: 'gasburner' }), []);
  assert.deepEqual(q.under({ vesselCount: '3', v1Heat: 'gasburner', v2Heat: 'noheat', v3Heat: 'gasburner' }), []);
  const fr = JSON.parse(readFileSync(new URL('../public/hoverhelp-fr.json', import.meta.url), 'utf8')); assert.ok(fr[si.AIO_PUMP_COUNT_LINE], 'its French');
  console.log('All in One pump line ok');
}
// no Tangential Inlet (2026-12-27, "If no Tangential"; "A Move the Hose, This applies to any vessel that has no tangential"): its Return is a
// hose over the rim. 1 vessel: no valve on it and no Fermentor leg, the hose is moved (the Fermentor check asks); 2 and 3 vessels: the line
// always keeps the Manifold's valve, so other transfers can't run into it, and the Fermentor leg stays
{
  const pm = await import('../public/premanifold.js'), eng = readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
  const L1 = pm.premadeLayout(1, 1, { fermenter: true, tap: true, returns: ['qd'], own: [{ out: true }] });
  assert.equal(L1.spots.map(s => s.side).sort().join(','), 'pump,tap', '1 vessel: 2 valves'); assert.equal(L1.qds.length, 1); assert.ok(!L1.fermEnd, 'no Fermentor leg');
  for (const [v, p] of [[3, 1], [3, 2], [3, 3], [2, 1], [2, 2]]) {
    const returns = Array.from({ length: v }, (_, i) => i === v - 1 ? 'qd' : 'tangential'), own = Array.from({ length: v }, (_, i) => ({ out: true, in: i !== v - 1 }));
    const L = pm.premadeLayout(v, p, { fermenter: true, tap: true, returns, own });
    assert.ok(L.spots.some(s => s.side === 'in' && s.vessel === v - 1), `${v} vessels ${p} pumps: the hose line keeps its valve`);
    assert.ok(L.spots.some(s => s.side === 'fermenter'), `${v} vessels ${p} pumps: the Fermentor leg stays`);
  }
  const V = [{ name: 'P1', side: 'pump', pump: 0 }, { name: 'T', side: 'tap', pump: 0 }], o = { idOf: n => ({ BK: 'k', Fermentor: 'f' })[n], isTap: n => n === 'Tap Water', pumpName: () => 'Pump 1' };
  const r = pm.premadeSets(V, [{ name: 'a', from: 'BK', to: 'BK' }, { name: 'b', from: 'BK', to: 'Fermentor' }, { name: 'c', from: 'Tap Water', to: 'BK' }], o);
  assert.deepEqual(r.sets.map(x => x.steps.filter(s => s.open).map(s => s.valve).join(' ')), ['P1', 'P1', 'T']);
  assert.ok(app.includes("{ pmMove: true, pmVessel: g.label || g.name, ...(plan.fermRoom ? { pmRoom: true } : {}) }") && eng.includes("find(p => isQdHose(p) && p.pmMove)"), 'the Fermentor check asks to move it');
  console.log('no Tangential ok');
}
// the Fermentor Room Manifold (2026-12-27: "Interview question if they have a fermentor room manifold if not, QD Hose"): asked before the pick;
// No, the Fermentor leg ends on a QD hose, no Tab Link
{
  const pm = await import('../public/premanifold.js'), si = await import('../public/setupinterview.js'), q = si.SETUP_QUESTIONS.find(x => x.id === 'fermManifold');
  const ids = si.SETUP_QUESTIONS.map(x => x.id); assert.ok(ids.indexOf('fermManifold') < ids.indexOf('mfPick'));
  assert.ok(q.show({ mfPlanNow: 'yes' }) && !q.show({ haveManifold: 'no' }));
  assert.equal(si.mfPlanOf({ fermManifold: 'no' }).fermQd, true); assert.equal(si.mfPlanOf({ fermManifold: 'yes' }).fermRoom, true);
  const svg = o => pm.premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true, ...o });
  // changed 2026-12-29 ("did not connect to fermentor tab and create a hose in Fermentor Tab"): the Tab Link always, the QD hose on the Fermentor Tab
  assert.match(svg({ fermQd: true }), /QD hose there/); assert.match(svg({ fermQd: true }), /Tab Link/); assert.match(svg({}), /Tab Link/); assert.doesNotMatch(svg({}), /QD hose/);
  assert.ok(app.includes('const linkEnd = c => { if (!fermTab) {') && app.includes('for (const hp of info.qdPend || [])') && app.includes("...(tl.coldQd ? { qd: true } : {})"));
  console.log('Fermentor Room Manifold ok');
}
// the 2 pump one's Fly Sparge: its two rows run at once, neither shuts the other's valves (2026-12-27)
{
  const pm = await import('../public/premanifold.js');
  const V = [{ name: 'Hout', vessel: 'h', side: 'out', col: 0 }, { name: 'Hin', vessel: 'h', side: 'in', col: 0 }, { name: 'Mout', vessel: 'm', side: 'out', col: 1 }, { name: 'Min', vessel: 'm', side: 'in', col: 1 },
    { name: 'Bout', vessel: 'b', side: 'out', col: 2 }, { name: 'Bin', vessel: 'b', side: 'in', col: 2 }, { name: 'P1in', side: 'pumpIn', pump: 0 }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2in', side: 'pumpIn', pump: 1 }, { name: 'P2', side: 'pump', pump: 1 },
    { name: 'SL', side: 'split', row: 'out' }, { name: 'SU', side: 'split', row: 'in' }, { name: 'T', side: 'tap', pump: 0 }, { name: 'F', side: 'fermenter', pump: 1 }];
  const o = { idOf: n => ({ HLT: 'h', MT: 'm', BK: 'b' })[n], isTap: n => n === 'Tap Water', pumpName: p => ['Pump 1', 'Pump 2'][p] };
  const st = (f, t) => pm.sharedSet(V, { from: f, to: t }, o).steps;
  const sp = st('HLT', 'MT'), wo = st('MT', 'BK');
  assert.deepEqual(sp.filter(s => !s.open).map(s => s.valve).filter(v => ['Mout', 'P2in', 'P2', 'Bin'].includes(v)), [], 'the sparge water leaves the wort\'s valves alone');
  assert.deepEqual(wo.filter(s => !s.open).map(s => s.valve).filter(v => ['Hout', 'P1in', 'P1', 'Min'].includes(v)), [], 'the wort leaves the sparge water\'s valves alone');
  assert.ok(sp.some(s => s.valve === 'SL' && !s.open) && sp.some(s => s.valve === 'SU' && !s.open), 'both splits shut');
  console.log('fly sparge rows side by side ok');
}
// Tab Settings' Delete sits on the left, away from Save (Fritz 2026-12-27, the one exception to one look for dialogs); put back on close
{
  const i = app.indexOf('async function editWorkspace()'), body = app.slice(i, app.indexOf('\nasync function ', i + 10));
  assert.ok(/dlgDeleteLeft/.test(body) && /bar\.insertBefore\(b, bar\.firstChild\)/.test(body), 'Delete moved to the left of the bar');
  assert.ok(/finally \{\s*for \(const back of delBack\) back\(\);/.test(body), 'Delete put back for the other dialogs');
  console.log('Tab Settings Delete left ok');
}
// the QD Hose label past the picture's right edge widens the picture (it was cut to "QD Hos", 2026-12-27)
{
  const svg = premadeSvg({ vessels: 1, pumps: 1, labels: ['Boil Kettle HLT'], returns: ['qd'], own: [{ out: true }], fermenter: true, tap: true, opts: { flow: true, tapValve: true } });
  const W = +svg.match(/viewBox="0 0 (\d+) /)[1], x = +svg.match(/<text x="([\d.]+)"[^>]*>QD Hose</)[1];
  assert.ok(x + 'QD Hose'.length * 7.2 <= W, 'the QD Hose label fits');
  console.log('QD Hose label fits ok');
}
