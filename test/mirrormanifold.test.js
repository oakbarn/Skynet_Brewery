// The Skynet Manifold mirrored for Boil Kettle, Mash Tun, HLT from the left (OakBarn Brewery, 2026-12-28: "Or The layout get flipped for
// the other Order"): no pop-up for that order; the vessels are taken in the Standard Order as seen in a mirror, each with its own Return
// kind (found by its Label, not by its number), and everything the Manifold made is mirrored back under them
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));
const rank = cut('const STD_VESSEL_RANK', 'const stdVesselOrder');
const { premadeOrder } = new Function(rank + cut('function premadeOrder', '// the mirror: everything') + 'return { premadeOrder };')();
const V = (label, x) => ({ label, x, w: 200 });
const plan = { labels: ['HLT', 'Mash Tun', 'Boil Kettle'], uses: ['hlt', 'mlt', 'bk'], returns: ['tangential', 'sparge', 'tangential'], own: [1, 2, 3], pumps: 2 };
// Standard Order on the Tab: not mirrored, left to right
let r = premadeOrder([V('HLT', 0), V('Mash Tun', 300), V('Boil Kettle', 600)], plan);
assert.equal(r.plan.mirror, false); assert.deepEqual(r.vessels.map(g => g.label), ['HLT', 'Mash Tun', 'Boil Kettle']);
// Boil Kettle, Mash Tun, HLT from the left: mirrored, taken HLT first (the right end), each with its own Return
r = premadeOrder([V('Boil Kettle', 0), V('Mash Tun', 300), V('HLT', 600)], plan);
assert.equal(r.plan.mirror, true);
assert.deepEqual(r.vessels.map(g => g.label), ['HLT', 'Mash Tun', 'Boil Kettle']);
assert.deepEqual(r.plan.returns, ['tangential', 'sparge', 'tangential']); assert.deepEqual(r.plan.own, [1, 2, 3]);
// built in another order than their numbers (Boil Kettle made first): the Returns follow the vessels, not the numbers
r = premadeOrder([V('Mash Tun', 300), V('Boil Kettle', 0), V('HLT', 600)], { ...plan, labels: ['Boil Kettle', 'HLT', 'Mash Tun'], uses: ['bk', 'hlt', 'mlt'], returns: ['qd', 'tangential', 'sparge'] });
assert.equal(r.plan.mirror, true); assert.deepEqual(r.plan.returns, ['tangential', 'sparge', 'qd']);
// the Mash Tun at an end: kept as it is (its own pop-up), not mirrored
r = premadeOrder([V('Mash Tun', 0), V('HLT', 300), V('Boil Kettle', 600)], plan);
assert.equal(r.plan.mirror, false); assert.deepEqual(r.vessels.map(g => g.label), ['Mash Tun', 'HLT', 'Boil Kettle']);
// 2 vessels, the Mash Tun left of the BK and HLT one: mirrored
r = premadeOrder([V('Mash Tun', 0), V('Kettle', 300)], { labels: ['Kettle', 'Mash Tun'], uses: ['bkhlt', 'mlt'], returns: ['tangential', 'sparge'] });
assert.equal(r.plan.mirror, true); assert.deepEqual(r.vessels.map(g => g.label), ['Kettle', 'Mash Tun']);
// the mirror itself: pipes, boxes, a fitting (turned the other way and flipped), a Hose Bib, a pump placed by the Manifold, its lines and valve places
const { premadeMirror, draft, calls } = new Function(`let draft = null; const calls = []; const placeUnitParts = g => calls.push(g.name); const ipPoint = id => id === 'a' ? [10, 20] : null;
  ${cut('function premadeMirror', '// each Manifold valve joined')} draft = { graphics: [] }; return { premadeMirror, get draft() { return draft; }, set draft(v) { draft = v; }, calls };`)();
const old = { kind: 'pipe', workspace: 'B', points: [[5, 5], [6, 6]] };
const pipe = { kind: 'pipe', workspace: 'B', points: [[100, 50], [300, 50]], from: 'a' }, tee = { id: 't', name: 'Tee_1', workspace: 'B', x: 100, y: 0, w: 55, h: 35, rot: 90 };
const arm = { id: 'a', kind: 'ip', workspace: 'B', attachTo: 't', x: 1, y: 1, w: 30 }, bib = { id: 'h', kind: 'ip', fitting: 'manualValve', workspace: 'B', x: 400, w: 90, mvFlipH: false };
draft.graphics.push(old, pipe, tee, arm, bib);
const pump = { name: 'Pump_1', x: 500, y: 700, w: 150, ipIn: 'right', ipOut: 'top' }, still = { name: 'Pump_2', x: 0, y: 0, w: 150 };
const info = { mx: x => 1000 - x, lines: [{ out: { c: [100, 5] }, ret: { c: [200, 5] } }], gaps: [[[10, 1], [20, 1], { side: 'pump' }]] };
premadeMirror('B', info, new Set([old]), [pump, still], new Map([[pump, [0, 0]], [still, [0, 0]]]));
assert.deepEqual(old.points, [[5, 5], [6, 6]], 'what was there before is not touched');
assert.deepEqual(pipe.points, [[10, 20], [700, 50]], 'a pipe mirrored, its joined end back on its IP');
assert.equal(tee.x, 845); assert.equal(tee.rot, 270); assert.equal(tee.flipH, true); assert.deepEqual(calls, ['Tee_1'], 'its IPs put back on it');
assert.equal(arm.x, 1, 'a fitting\'s IP is moved with its fitting, not on its own');
assert.equal(bib.x, 510); assert.equal(bib.mvFlipH, true);
assert.equal(pump.x, 350); assert.equal(pump.flipH, true); assert.equal(pump.ipIn, 'left'); assert.equal(pump.ipOut, 'top');
assert.equal(still.x, 0, 'a pump the Manifold did not place stays');
assert.deepEqual(info.lines[0].out.c, [900, 5]); assert.deepEqual(info.gaps[0].slice(0, 2), [[990, 1], [980, 1]]);
// wired in: laid out on the vessels seen in the mirror, then mirrored back before its valves go in
assert.match(app, /premadeLay\(vessels, pumps, plan, ws, fermWs, info\);\n  if \(info\.mx\) premadeMirror\(ws, info, g0, pumps, at0\);\n  premadeValves\(ws, info, pumps\);/);
assert.match(app, /if \(info\.mx\) for \(const l of lines\) for \(const s of \['out', 'ret'\]\)/, 'the vessels\' lines seen in the mirror');
assert.match(app, /const xOf = c => c \? \(info\.mx \? info\.mx\(\+c\[0\]\) : \+c\[0\]\) : null;/, 'a Return left of its Outlet, seen in the mirror');
// the Fermentor outlet's Tee never butts on the last vessel's Return Tee (a Return on the right, and the mirror)
assert.match(app, /plan\.fermenter && col\.co < col\.cr\) for \(const k of \['cr', 'r2'\]\) col\[k\] \+= Math\.round\(C \/ 2\);/);
console.log('mirrormanifold ok');
// the Setup Interview's picture is mirrored the same way (OakBarn Brewery, 2026-12-29: "Previous screen and this do not match", "Hose bib
// on opposite side"): Boil Kettle, Mash Tun, HLT puts the Hose Bib and Tap Water on the right, as the build does; its words stay readable
{
  const pm = await import('../public/premanifold.js');
  assert.equal(pm.premadeMirrored(['bk', 'mlt', 'hlt']), true); assert.equal(pm.premadeMirrored(['hlt', 'mlt', 'bk']), false);
  assert.equal(pm.premadeMirrored(['mlt', 'hlt', 'bk']), false, 'the Mash Tun at an end: not mirrored');
  const a = { vessels: 3, pumps: 2, fermenter: true, fermQd: true, tap: true, returns: ['tangential', 'sparge', 'tangential'], own: [{ out: true, in: true }, { out: true, in: true }, { out: true, in: true }] };
  const std = pm.premadeSvg({ ...a, labels: ['HLT', 'Mash Tun', 'Boil Kettle'], uses: ['hlt', 'mlt', 'bk'] });
  const mir = pm.premadeSvg({ ...a, labels: ['Boil Kettle', 'Mash Tun', 'HLT'], uses: ['bk', 'mlt', 'hlt'] });
  const W = +std.match(/viewBox="0 0 (\d+)/)[1], xOf = (s, t) => +s.match(new RegExp(`<text[^>]*x="([-\\d.]+)"[^>]*>${t}</text>`))[1];
  assert.ok(!/matrix/.test(std), 'the Standard Order is drawn as it is');
  assert.match(mir, /<g transform="matrix\(-1 0 0 1 \d+ 0\)">/, 'the drawing turned over');
  assert.ok(xOf(std, 'Hose Bib') < W / 2 && xOf(mir, 'Hose Bib') > W / 2, 'the Hose Bib on the right, as the build puts it');
  assert.ok(xOf(mir, 'Boil Kettle') < xOf(mir, 'Mash Tun') && xOf(mir, 'Mash Tun') < xOf(mir, 'HLT'), 'the vessels left to right as ordered');
  assert.ok(!/<g transform[^>]*>[^]*<text/.test(mir.split('</g>')[0]), 'no word inside the turned-over drawing');
}
