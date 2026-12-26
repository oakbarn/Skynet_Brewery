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
assert.equal((premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true }).match(/stroke="#e02424"/g) || []).length, 14, 'every place with no valve answered is a red valve');
assert.equal((premadeSvg({ vessels: 3, pumps: 2, fermenter: true, tap: true, manual: 2 }).match(/stroke="#e02424"/g) || []).length, 12, 'a valve answered fills a place, not red');
assert.match(app, /const mvOpen = g => \{ if \(g\?\.redValve\) return true;/, 'drawn open: flow goes through');
assert.match(app, /if \(g\.redValve\) \{ toast\(RED_VALVE_WORDS/, 'a click does not shut it');
assert.match(store, /if \(el\?\.redValve\) return true;/, 'the Brain never shuts it');
assert.match(store, /state: !!g\.open \|\| !!g\.redValve/, 'the Brain starts it open');
assert.match(engine, /if \(el\.redValve\) return;/, 'a Process never asks for it');
assert.match(app, /function premadeValves\(ws, info\)/, 'built on every valve place');
assert.match(app, /redValve: true, open: true, image: MF_MANUAL_PIC/);
assert.match(app, /function redToPipe\(g\)/); assert.match(app, /function redToMine\(g, e\)/); assert.match(app, /function redAllToPipes\(\)/);
assert.match(html, /id="redToPipes"/, 'the Build Tab button');
console.log('red valves ok');
// a red valve set up as a Manual or Motorized Valve (2026-12-26)
{ const { readFileSync: rf } = await import('node:fs'); const a = rf(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const w of ['function redToManual(g)', 'async function redToNewMotor(g)', "'✋ Manual Valve'", "'➕ New Motorized Valve (pick its Interface and Port)'", "bluePopup('Wire it to work'"]) if (!a.includes(w)) throw new Error('missing ' + w);
  console.log('red valve setup ok'); }
