// 🧲 Force Join (OakBarn Brewery, 2026-12-28: a force join idea "and with the numbers on a tee as to which to join with what"): a click
// on an open (red) IP or pipe end, at any distance, opens the numbered pick of the open IPs nearest it, and the one picked is joined
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onAngle, dirOf } from '../public/pipefit.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const fr = JSON.parse(fs.readFileSync(new URL('../public/hoverhelp-fr.json', import.meta.url), 'utf8'));
// the button beside 🔗 Rejoin ends, with its hover help in English and French
const tip = (html.match(/<button id="forceJoin" title="([^"]+)">🧲 Force Join<\/button>/) || [])[1];
assert.ok(tip, 'the 🧲 Force Join button is on the edit bar');
assert.ok(html.indexOf('id="forceJoin"') > html.indexOf('id="rejoinEnds"'), 'right after Rejoin ends');
assert.ok(fr[tip], 'its hover help has a French line');
// the pieces: on/off, Esc, the click, the numbered pick (pickJoin, zoomed out to show every number), the join
assert.match(app, /\$\('#forceJoin'\)\?\.addEventListener\('click', \(\) => setForceJoin\(!forceJoinOn\)\);/);
assert.match(app, /if \(forceJoinOn && ev\.key === 'Escape' && !document\.querySelector\('dialog\[open\]'\)\) \{ setForceJoin\(false\);/);
assert.match(app, /pickJoin\(\{ near: near\.map\(x => \(\{ id: x\.id, c: x\.c \}\)\) \}, a\.c, pick => \{/);
assert.match(app, /, far: true \}\);/);
assert.match(app, /const why = fjJoin\(a, b, ws\);\n\s*if \(why\) \{ undoList\.pop\(\); toast\(why, true, 9000\); return; \}/);
// a pipe end goes to the IP only along its line (Horizontal, Vertical or 45); with its far end free the whole pipe moves; else it can't
{
  const src = app.slice(app.indexOf('function fjEndTo('), app.indexOf('\n}\n', app.indexOf('function fjEndTo(')) + 3);
  const T = new Function('onAngle', 'dirOf', `const ownCoupling = (id, p) => p.own && p.own[id] || null; ${src} return fjEndTo;`)(onAngle, dirOf);
  const along = { points: [[0, 100], [200, 100]], from: 'A', to: 'C', own: { C: { x: 190, y: 90 } } };
  const f1 = T(along, 'to', [320, 100]); assert.ok(f1, 'in line: the pipe gets longer'); f1(); assert.deepEqual(along.points, [[0, 100], [320, 100]]);
  const fixed = { points: [[0, 100], [200, 100]], from: 'A', to: 'C', own: { C: {} } };
  assert.equal(T(fixed, 'to', [260, 160]), null, 'off its line with the far end joined: it would tilt, so no');
  const free = { points: [[0, 100], [200, 100]], from: 'F', to: 'C', own: { C: {}, F: { x: -10, y: 90 } } };
  const f2 = T(free, 'to', [260, 160]); assert.ok(f2, 'far end free: the whole pipe moves'); f2();
  assert.deepEqual(free.points, [[60, 160], [260, 160]]); assert.deepEqual([free.own.F.x, free.own.F.y], [50, 150], 'its far end coupling goes with it');
  const hose = { hose: true, points: [[0, 0], [50, 50], [100, 0]], from: 'A', to: 'C', own: {} };
  T(hose, 'to', [140, 30])(); assert.deepEqual(hose.points[2], [140, 30], 'a hose just bends to it');
}
console.log('forcejoin ok');
// a Tee deleted takes its own IPs with it (OakBarn Brewery, 2026-12-29: "I deleted the Tee but the couplings stayed")
assert.match(app, /if \(type !== 'vessel' && isUnit\(item\)\) \{ const own = draft\.graphics\.filter\(g => g\.kind === 'ip' && g\.attachTo === item\.id\); gone\.push\(\.\.\.own\.map\(g => g\.id\)\); draft\.graphics = draft\.graphics\.filter\(g => !own\.includes\(g\)\); \}/);
// ⇆ Flip H and ⇅ Flip V flip a Manual Valve or Hose Bib (OakBarn Brewery, 2026-12-29: "Hose bib will not flip")
assert.match(app, /if \(k === 'turn' && typeof op !== 'number' && keyFlipsValve\(g\)\) return flipValveKey\(g, op\);/);
assert.match(app, /b\.disabled = k !== 'all' && !\(k === 'turn' && keyFlipsValve\(item\)\);/);
// the hint line never makes the page wider than the screen (OakBarn Brewery, 2026-12-29: "NO Scrolling unless absolutely necessary")
assert.match(fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8'), /#editBar \.hintRow \{ min-width: 0; max-width: 100%; overflow: hidden; flex-wrap: nowrap; \}/);
console.log('forcejoin finds ok');
