// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brew House build fixes (2026-12-31):
// 1. His Brew House after Save and Build all (his import, a Manifold drawn on the Manifold Grid): 22 imported valves were built twice. The
//    grid's valves get their Ports on the pop-up after the build, so the build of the import's other Devices did not see them, built each
//    imported valve again as a loose Device in the Manifold Area, and took its Port, so the grid's one started on none. Now an imported
//    Device whose Port a grid circle starts on is left to that circle, which keeps its Invert, Voice Command and old name.
// 2. A 5 vessel 5 pump Save and Build all with the Pre-Made 3 vessel 3 pump Manifold: the 2 pumps left out of it were built on top of
//    its valves. Now they go in the Widget Reservation Area, under what is there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fnText = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i >= 0, name); let d = 0, j = app.indexOf(') {', i) + 2;
  for (let k = j; k < app.length; k++) { if (app[k] === '{') d++; else if (app[k] === '}' && !--d) return app.slice(i, k + 1); } };

// 1. the grid's circles are not built twice
assert.ok(app.includes('function buildLeftovers(obj, ip, { tab, y, fermY, coldSpots = null, gridStart = null }) {'));
assert.ok(app.includes('coldSpots, gridStart: gridAfter?.start });'), 'Save and Build all hands the grid circles\' starting Ports to it');
assert.ok(app.includes('onPort = e => { const g = gridOf(e); return g ? carry(e, g) : onPort0(e); }'), 'a Device a grid circle starts on is taken');
{ // the same test the build runs, on a small draft
  const bl = fnText('buildLeftovers'), gridLine = bl.split('\n').find(l => l.includes('const gridOf = e =>')), carryLine = bl.split('\n').find(l => l.includes('const carry = (e, g) =>'));
  const draft = { elements: [{ name: 'ValveNew_1', label: 'Blue Pump Valve' }, { name: 'ValveNew_2', label: 'Mash Valve' }] };
  const gridStart = new Map([['ValveNew_1', { iface: 'BM', port: 30 }], ['ValveNew_2', { iface: 'VGC', port: '' }]]);
  const f = new Function('draft', 'gridStart', `${gridLine}\n${carryLine}\nreturn { gridOf, carry };`)(draft, gridStart);
  assert.equal(f.gridOf({ device: 'BM', channel: '30' })?.name, 'ValveNew_1', 'same Interface and Port');
  assert.equal(f.gridOf({ device: 'BM', channel: '31' }), null, 'another Port');
  assert.equal(f.gridOf({ device: 'VGC', channel: '' }), null, 'a circle with no Port takes nothing');
  const g = draft.elements[0]; f.carry({ invert: true, apiName: 'blue valve', bru: { name: 'MB_30_DO@Valve' } }, g);
  assert.equal(g.invert, true); assert.equal(g.apiName, 'blue valve'); assert.equal(g.bru.name, 'MB_30_DO@Valve'); assert.equal(g.label, 'Blue Pump Valve', 'keeps its own Label');
}

// 2. the pumps a Pre-Made Manifold leaves out: off the Manifold
assert.ok(app.includes('premadeOutPumps(out.filter(e => e.workspace === bws), bws);'));
{ const BUILD_AREAS = { widget: { x: 20, w: 520 }, manifold: { x: 552, y: 310 } };
  const out = [{ label: 'Glycol Pump', workspace: 'Build Tab', x: 950, y: 370, w: 150, h: 150 }, { label: 'Radiator Pump', workspace: 'Build Tab', x: 1139, y: 370, w: 150, h: 150 },
    { label: 'Spare Pump', workspace: 'Build Tab', x: 1300, y: 370, w: 150, h: 150 }, { label: 'Fourth', workspace: 'Build Tab', x: 1500, y: 370, w: 150, h: 150 }];
  const draft = { elements: [{ label: 'RIMs Contactor', workspace: 'Build Tab', x: 20, y: 20, w: 150, h: 60 }, ...out] };
  const widgetAreaY = (els, tab) => Math.max(20, ...els.filter(e => e.workspace === tab && (+e.x || 0) < BUILD_AREAS.widget.x + BUILD_AREAS.widget.w).map(e => (+e.y || 0) + (+e.h || 60) + 20));
  new Function('BUILD_AREAS', 'widgetAreaY', 'draft', 'out', `${fnText('premadeOutPumps')}\npremadeOutPumps(out, 'Build Tab');`)(BUILD_AREAS, widgetAreaY, draft, out);
  assert.deepEqual(out.map(e => [e.x, e.y]), [[20, 100], [190, 100], [360, 100], [20, 270]], 'in rows of 3 under the Contactor');
  for (const e of out) assert.ok(e.x + e.w <= BUILD_AREAS.widget.x + BUILD_AREAS.widget.w && e.x < BUILD_AREAS.manifold.x, `${e.label} in the Widget Reservation Area`);
}
// 3. a Heating Element's readout under a small vessel: centred on its own vessel, not half on the next one
{ const line = app.split('\n').find(l => l.includes('else if (!u.n && !u.burner && u.g) {'));
  assert.ok(line, 'the first Device under a vessel with no burner is centred on it');
  const body = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}'));
  const u = { x: 618, w: 61, y: 400, n: 0, g: { label: 'Big Mac' } }, e = { w: 190 };
  new Function('u', 'e', body)(u, e);
  assert.equal(e.x, 618 + Math.round((61 - 190) / 2)); assert.equal(u.n, 1);
  assert.ok(Math.abs((e.x + e.w / 2) - (u.x + u.w / 2)) <= 1, 'its middle on the vessel\'s middle');
}
// 4. a build too tall for the Tab made smaller (fitInto): a vessel's readout keeps its middle, is as wide as the room up to the next
//    vessels (never over one, the sample size at most), never up over its vessel's Label; a reading along the top never down over the
//    Label of a vessel under it (the Labels keep their size)
assert.ok(app.includes("keepRd.push([x, lk, (+x.x || 0) + (+x.w || lk.w) * k / 2, (+x.y || 0) + (+x.h || lk.h) * k / 2]); continue;"));
assert.ok(app.includes("const vsl = items.filter(o => o.kind === 'vessel' && !o.attachTo && o.vesselType === 'vessel')"));
assert.ok(app.includes("y: Math.round(Math.max(my - h / 2, g ? +g.y || 0 : -Infinity)) }); }      // never up over its vessel's Label"));
assert.ok(app.includes("const y = Math.max(0, Math.min(ey, Math.round(top) - 30)), h = Math.max(30, Math.round(top - y));"));
// 5. (2027-01-01 replay, 5 vessels 5 pumps, How many Pumps do you want in the Manifold? 3) none were ticked, so the 2 left out stayed
//    where they were built, at the Manifold's right end, one over a pipe, and Move to Tab kept them there. Now the first ones go on the
//    Manifold and the rest to the Widget Reservation Area, as when they are ticked; Move to Tab keeps their spots
{ const line = app.split('\n').find(l => l.includes('const pOn = pIn || pMade.slice(0, Math.max(0, +plan.pumps || 0));'));
  assert.ok(line, 'the pumps on the Manifold when none were ticked');
  const pMade = ['Pump 1', 'Pump 2', 'Pump 3', 'Pump 4', 'Pump 5'].map(label => ({ label }));
  const on = (pIn, pumps) => new Function('pIn', 'pMade', 'plan', `${line.trim()}\nreturn pOn;`)(pIn, pMade, { pumps });
  assert.deepEqual(on(null, 3).map(e => e.label), ['Pump 1', 'Pump 2', 'Pump 3'], '3 of 5 on it');
  assert.deepEqual(on([pMade[4], pMade[0]], 2).map(e => e.label), ['Pump 5', 'Pump 1'], 'ticked ones as before');
  assert.equal(on(null, 5).length, 5, 'all on it: none left out');
  assert.ok(app.includes('if (pOn.length < pMade.length) { const out = pMade.filter(e => !pOn.includes(e)); premadeOutPumps(out.filter(e => e.workspace === bws), bws);'));
  // the finished Tab: Move to Tab keeps every spot when the build goes to the Tab it came from (no moving them back)
  const mv = fnText('moveBuildTo'); assert.ok(mv.includes("else if (!list.some(x => buildToOf(host(x) || x) === to.name)) centerOn(list, to); else kept.add(to);"));
  assert.ok(!/premade|pump/i.test(mv), 'Move to Tab never places pumps on its own');
}
console.log('brewhousebuild ok');
