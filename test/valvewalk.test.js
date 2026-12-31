// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Place my valves, one at a time (2026-12-31): the place Skynet guesses for each valve from its Label (made-up names here)
import assert from 'node:assert/strict';
import { placeKey, guessPlace, guessAll, walkOrder, placeWords, emptyPlaces, vesselNamed } from '../public/valvewalk.js';
import { premadeLayout, mfOptsClean } from '../public/premanifold.js';
import fs from 'node:fs';

// the 3 vessel 3 pump Pre-Made Manifold's places, with the Tap Water, the Fermentor outlet and the Drain
const L = premadeLayout(3, 3, { fermenter: true, tap: true, opts: mfOptsClean({ drain: true }) });
const places = L.spots.map(s => ({ ...s, key: placeKey(s) }));
assert.equal(new Set(places.map(p => p.key)).size, places.length, 'every place has its own key');
const ctx = { vessels: ['HLT', 'Mash Tun', 'Boil Kettle'], pumps: ['Green Pump', 'Orange Pump', 'Purple Pump'] };
const g = l => guessPlace(l, places, ctx);
assert.equal(g('Kettle Isolation'), 'out|2|2|');
assert.equal(g('Boil Kettle Tangential'), 'in|2|0|');
assert.equal(g('Mash Tun Out'), 'out|1|1|');
assert.equal(g('MLT Return'), 'in|1|0|');
assert.equal(g('HLT Outlet'), 'out|0|0|');
assert.equal(g('Orange Pump Valve'), 'pump|-1|1|', "a pump's valve by the pump's Label");
assert.equal(g('Pump 3 Valve'), 'pump|-1|2|');
assert.equal(g('Ferment Fill'), 'fermenter|-1|2|');
assert.equal(g('Back Drain'), 'drain|-1|0|');
assert.equal(g('Manifold Fill'), 'tap|-1|0|');
assert.equal(g('Cross Manifold'), 'split|-1|-1|a');
assert.equal(g('Spare Vessel Isolation'), '', 'a vessel not in this Manifold: no place');
assert.equal(g('Yellow Pump Valve'), '', 'a pump not in this Manifold: no place');
assert.equal(g('Garden Hose'), '');
assert.equal(vesselNamed('Left MLT Isolation', ctx.vessels), 1);
// two for one place: the first gets it, the second is not in this Manifold
const vs = [{ name: 'a', label: 'Left MLT Isolation' }, { name: 'b', label: 'Right MLT Isolation' }, { name: 'c', label: 'Spare Tangential' }, { name: 'd', label: 'HLT Tangential' }];
const all = guessAll(vs, places, ctx);
assert.deepEqual(all, { a: 'out|1|1|', b: '', c: '', d: 'in|0|0|' });
assert.deepEqual(walkOrder(vs, all, places).map(v => v.name), ['a', 'd', 'b', 'c'], 'the ones with a place first, in the Manifold order');
assert.equal(placeWords(places.find(p => p.key === 'pump|-1|1|'), ctx), 'the outlet of Pump 2 (Orange Pump)');
assert.equal(placeWords(places.find(p => p.key === 'in|0|0|'), ctx), 'the HLT Return line');
assert.equal(placeWords(null), 'not in this Manifold');
assert.equal(emptyPlaces(places, all).length, places.length - 2);
// the built places carry the same key (pmSpot from premadeValves)
assert.equal(placeKey({ vessel: -1, pump: 1, side: 'pump', pumpName: 'x', col: 3 }), 'pump|-1|1|');
// app.js hooks: the walk's locks are never saved, it starts after Save and Build all with a Pre-Made, and Edit layout off ends it
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const vwRelock = vwUnlockForSave\(\);/, 'Save layout lifts the walk locks first');
assert.match(app, /finally \{ vwRelock\?\.\(\); \}/, 'and puts them back after');
assert.match(app, /const wl = valveWalk \? new Set\(valveWalk\.locked\) : null;/, 'the kept Build never holds the walk locks');
assert.match(app, /startsWith\('skynet'\) && editing && draft && buildWs\(\) && wsName === buildWs\(\)\.name\) valveWalkStart\(\{ quiet: true \}\)/, 'starts after Save and Build all with a Pre-Made');
assert.match(app, /if \(!on && valveWalk\) valveWalkEnd\(\);/, 'leaving Edit layout ends it');
assert.match(app, /drawWs\(\); vwPaint\(\);/, 'the Tab marks the places');
assert.doesNotMatch(app.slice(app.indexOf('function vwPanel'), app.indexOf('function vwPanel') + 9000), /\$\{vwLabel\(p\.item\)\} stays a Manual/, 'the last card never names a place by its id');
const help = fs.readFileSync(new URL('../help/248-setup-interview.md', import.meta.url), 'utf8');
assert.match(help, /Place my valves, one at a time/);
assert.match(fs.readFileSync(new URL('../help/fr/248-setup-interview.md', import.meta.url), 'utf8'), /Place my valves, une vanne à la fois/);
assert.match(fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8'), /^5\.55 \*\*Place my valves, one at a time\*\*/m);
console.log('valvewalk ok');
