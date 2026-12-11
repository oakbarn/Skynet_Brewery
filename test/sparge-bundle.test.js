// The Sparge Return and the Steam Slayer are one bundle (OakBarn Brewery, 2026-12-11: "steam slayer and sparge move with vessel unless
// the IP connection to vessel is unlocked, then as a unit by itself")
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const body = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i > 0, name); return app.slice(i, app.indexOf('\n}\n', i)); };

test('every piece built for a Sparge Return or Steam Slayer run is tagged with its vessel and opening', () => {
  const s = body('vbChainBuild');
  assert.match(s, /const before = new Set\(draft\.graphics\);/);
  assert.match(s, /if \(isChainRun\(k, pieces\)\) chainTag\(g, k, before, valves\);/);
  assert.match(app, /const isChainRun = \(k, pieces\) => \/sparge\|steamSlayer\/i\.test\(k\)/);
  assert.match(body('chainTag'), /chainOf: g\.id, chainK: k/);
  assert.match(body('chainTag'), /v\?\.dev && draft\.elements\.find/, 'its valve and probe Devices too');
});

test('joined = one of its pipes still ends on the vessel IP', () => {
  assert.match(body('chainJoined'), /p\.chainOf === v\.id && p\.chainK === k && \(p\.from === ip\.id \|\| p\.to === ip\.id\)/);
});

test('joined: a drag on the vessel or a piece moves the vessel with the run, no pop-up for it', () => {
  assert.match(app, /if \(cHost\) \{ hitUnit \|\|= item\.id; item = cHost;/);
  assert.match(app, /if \(drag\.mode === 'move' && item\.kind === 'vessel' && chainsOn\(item\)\.length\) drag\.chain = chainGroup\(chainsOn\(item\)\);/);
  assert.match(app, /if \(drag\.chain\) moveGroup\(drag\.chain, mx, my\);/);
  assert.match(app, /grabJoins\(it\)\.some\(j => !\(it\.kind === 'vessel' && j\.p\.chainOf === it\.id\)\)/);
});

test('unlocked: a drag on a piece moves the run as one unit, the vessel stays', () => {
  assert.match(app, /const cRun = !cHost && item\?\.chainOf && !item\.locked \? \[\[item\.chainOf, item\.chainK\]\] : null;/);
  assert.match(app, /if \(drag\.mode === 'move' && cRun\) Object\.assign\(drag, \{ mode: 'group' \}, chainGroup\(cRun\)\);/);
  const g = body('chainGroup');
  assert.match(g, /k: 'all'/); assert.match(g, /a && b \? 'all' : a \? 'from' : 'to'/, 'a pipe on to something else keeps its far end');
});
