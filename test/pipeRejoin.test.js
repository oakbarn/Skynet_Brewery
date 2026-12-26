// Rejoin let-go pipe ends (OakBarn Brewery, 2026-12-10/11): red ends can be picked in the join area, picking joins, the bend of a
// fitting is offered only with no real IP near, a pipe with a free other end moves over to an off-line IP, and 🔗 Rejoin ends
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const body = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i > 0, name); return app.slice(i, app.indexOf('\n}\n', i)); };

test('a red or plain pipe end is a numbered choice in the join area', () => {
  const s = body('drawSnap');
  assert.match(s, /id: `pend:\$\{q\.id\}:\$\{k\}`/);
  assert.match(s, /if \(ipPoint\(q\[k\], wsName\)\) continue;/, 'an end on a real IP is offered as that IP');
  assert.match(s, /near\.sort\(\(a, b\) => a\.d - b\.d\)/, 'closest first');
});

test('the bend of a fitting is left out when a real IP is in the join area', () => {
  assert.match(body('drawSnap'), /if \(near\.some\(x => !x\.id\.startsWith\('bend:'\)\)\)/);
});

test('picking an open end joins it: it gets its coupling, which the new pipe joins', () => {
  const s = body('bendJoint');
  assert.match(s, /startsWith\('pend:'\)/);
  assert.match(s, /q\[k\] = endCoupling\(/);
  assert.match(app, /if \(x\.id\.startsWith\('pend:'\)\) return pipeWord\(/, 'the picker names it: Left pipe ... (2026-12-26 plain words)');
});

test('a red end counts as a let-go end', () => {
  assert.match(body('rejoinEnds'), /ipPoint\(p\[k\], p\.workspace\) \? null : \{ gone: true \}/);
});

test('an end near an off-line IP brings its pipe over when the other end is free', () => {
  const s = body('rejoinEnds');
  assert.match(s, /else if \(freeEnd\(p, other\)\)/);
  assert.ok(s.indexOf('freeEnd(p, other)') < s.indexOf('isFitting(g)'), 'tried before the IP-moves fallback');
});

test('🔗 Rejoin ends joins ends to IPs and to each other, with Put back', () => {
  assert.match(html, /<button id="rejoinEnds"[^>]*>🔗 Rejoin ends<\/button>/);
  assert.match(app, /\$\('#rejoinEnds'\)\.addEventListener\('click', rejoinAll\)/);
  const s = body('rejoinAll');
  assert.match(s, /pushUndo\('rejoin ends'\)/);
  assert.match(s, /rejoinEnds\(\)/);
  assert.match(s, /> REJOIN_PX\) continue;/);
  assert.match(s, /undoNote\(/);
  assert.match(s, /undoList\.pop\(\)/, 'nothing joined: no empty Put back step');
});
