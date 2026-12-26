// The Fermentors' Easy Placement (OakBarn Brewery, 2026-12-26: "the Fermentor Easy Placement after the Hotside Easy Placement with the
// Fermentors and all cold side things"): its own page after the Hot Side's, and after a Pre-Made Manifold; the cold side Devices on it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const { mgPrefill, mgToFile, mgFromFile, mgKind, mgProblems, mgLabel } = await import('../public/manifoldgrid.js');
const m = mgPrefill({ vessels: [{ code: 'FV', label: 'Fermenter 1' }, { code: 'FV', label: 'Fermenter 2' }], items: [{ label: 'Hydrometer 1', key: 'TiltRelay|h220', icon: 'Tilt' }, { label: 'CHILLER', key: 'L|18', icon: 'GC' }] });
const ds = m.nodes.filter(n => n.code === 'D');
assert.equal(ds.length, 2); assert.equal(mgKind('D'), 'item'); assert.equal(mgLabel(m, ds[0]), 'Tilt');
assert.deepEqual(mgProblems(m, null, { loose: true }), [], 'placing only: nothing to fix');
const back = mgFromFile(mgToFile(m)).m.nodes.filter(n => n.code === 'D');
assert.deepEqual(back.map(n => [n.key, n.label, n.icon]), [['TiltRelay|h220', 'Hydrometer 1', 'Tilt'], ['L|18', 'CHILLER', 'GC']], 'kept with the grid');
assert.match(app, /if \(place && side === 'hot' && grids\.ferm && sides\[1\]\)/, 'Placement Good on the Hot Side goes on to the Fermentors');
assert.match(app, /const toFerm = n > at && qs\[at\]\?\.id === 'mfPick' && \/\^skynet\//, 'after a Pre-Made Manifold too');
assert.match(app, /if \(n\.code === 'D'\) \{ if \(n\.key\) \(out\.spots \|\|= new Map\(\)\)\.set\(n\.key, at\(n\)\); continue; \}/, 'its spot on the Fermentor Tab');
assert.match(app, /else if \(x\.tab === 'ferm' && coldSpots\?\.get\(x\.key\)\)/, 'the import builds it there, once');
console.log('fermentor placement ok');
// temperature probes and hydrometers are not part of a manifold, vessel or equipment: never circles on Fermentors' Easy Placement
assert.match(app, /d\.tab === 'ferm' && !\['temperature', 'hydrometer'\]\.includes\(d\.el\.type\)/); console.log('no probes or hydrometers on the grid ok');
// a glycol chiller, pump or valve the Interview already used still gets a circle, and Save and Build all moves it there (2026-12-26)
assert.match(app, /const coldEquip = \(e, kind = ''\) => e\?\.subtype === 'fermChiller' \|\| \['gchiller', 'pump', 'valve'\]\.includes\(kind\)/);
assert.match(app, /leftoverDevices\(ex\.obj, \{ \.\.\.ip, picks: \{\} \}\)\.devices\.filter\(d => d\.tab === 'ferm' && !have\.has\(d\.key\) && coldEquip\(d\.el, ip\.kinds\?\.\[d\.key\]\)\)/);
assert.match(app, /coldEquipTo\(draft\.elements\.filter\(e => !wasEl0\.has\(e\)\), coldSpots\);/);
console.log('glycol chiller the Interview used ok');
