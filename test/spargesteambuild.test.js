// The Sparge Return and the Steam Slayer are built on the Build Tab as the Setup Interview's Built picture shows them (Rule 19.13;
// OakBarn Brewery, 2026-12-06: "They should be built on the Build Tab like the Built in the interview")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as m from '../public/setupinterview.js';
import { VB_PIECE_TPL } from '../public/vesselbuilder.js';
import { FITTING_KINDS } from '../public/templates.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');

// the Steam Slayer: a TC Pipe Fittings Widget with the interview's drawing, its stub on the IP and its drain down
const ss = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'fitting', 'Steam_Slayer.json'), 'utf8'));
assert.equal(ss.fittings[0].kind, 'steamSlayer'); assert.ok(FITTING_KINDS.steamSlayer);
assert.equal(ss.image, 'Images/Skynet/Other_Equipment/Skynet_TC15_Steam_Slayer.svg');
assert.ok(fs.existsSync(path.join(ROOT, 'media', ss.image)), 'its picture');
assert.deepEqual(ss.ipPos, { start: '0,0.548', end: '0.176,0.995' }); assert.equal(ss.bend, '0.176,0.548', 'his picture: the short side outlet goes on the vessel');
assert.match(fs.readFileSync(path.join(ROOT, 'media', ss.image), 'utf8'), /viewBox="0 0 91 93"/, 'his own picture, pixel for pixel');
assert.ok(ss.upright, 'never turned: flipped on the left side');
assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'skynetpicids.json'), 'utf8'), /"id": 292, "file": "Other_Equipment\/Skynet_TC15_Steam_Slayer\.svg"/);
assert.match(app, /const PLAIN_FIT_KINDS = \[[^\]]*'steamSlayer'\]/);
// the chain pieces it uses
assert.deepEqual([VB_PIECE_TPL.instrumentTee, VB_PIECE_TPL.reducer, VB_PIECE_TPL.steamSlayer, VB_PIECE_TPL.tee], ['Instrument_Tee', 'Reducer_2_1_Concentric', 'Steam_Slayer', 'Tee']);

// potBuild builds both chains (no more "comes in the next update")
assert.match(app, /if \(openings\.sparge\) potSpargeBuild\(g, w\);/);
assert.match(app, /if \(w\.steam && w\.steam !== 'none'\) potSteamBuild\(g, w\);/);
assert.ok(!/comes in the next update`\);/.test(app), 'no "next update" notes for the Sparge Tee or Steam Slayer');
assert.ok(!/Steam Slayer \(its drawing comes next/.test(app), 'the Vessel Device Builder\'s Steam Slayer choice builds it');
// the Sparge Return: Elbow, valve, then the Tee with its probe, its branch out from the run (his picture: Elbow, Manual valve, Instrument Tee)
{ const f = app.slice(app.indexOf('function potSpargeBuild('), app.indexOf('function potSteamBuild('));
  assert.ok(f.indexOf("put('elbow')") < f.indexOf("put('valve'") && f.indexOf("put('valve'") < f.indexOf("'spargeProbe'"), 'Elbow, then the valve, then the Tee');
  assert.match(f, /kind = w\.spargeTee === 'long' \? 'Long_Branch' : 'Instrument_Branch'/);
  assert.match(f, /rot = elbow \? \(out > 0 \? 270 : 90\) : 0/, 'after an Elbow the branch points out from the vessel; in a level run, down'); }
// the Steam Slayer: Reducer on a 2.0 TC IP, then the Steam Slayer or an Elbow with its valve
{ const f = app.slice(app.indexOf('function potSteamBuild('), app.indexOf('// the Sight Glass bundled on'));
  assert.match(f, /else if \(rd \|\| fit === 'reducer'\) put\('reducer', \{ rots: \[out > 0 \? 0 : 180\] \}\)/);
  assert.match(f, /put\(rd \? 'rSteamSlayer' : 'steamSlayer', \{ rots: \[0\], flipH: out < 0 \}\)/, 'his Steam Slayer picture, or his Reducer 1.5 Steam Slayer picture, as one piece');
  assert.match(f, /out = vbSideOf\(g, 'steamSlayer'\)/, 'always out the side nearest its IP');
  assert.match(f, /vbChainBuild\(g, 'steamSlayer', pieces, how, \[out, 0\]\)/); }
// the Steam Slayer sits right on the vessel's wall, no pipe out past it (his picture)
assert.match(app, /else if \(!i && \/\^r\?steamSlayer\$\/\.test\(p\) && D\[0\]\) at = \[D\[0\] < 0 \? g\.x : g\.x \+ g\.w, prevC\[1\]\];/);
{ const rs = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'fitting', 'Steam_Slayer_Reducer.json'), 'utf8'));
  assert.equal(rs.image, 'Images/Skynet/Other_Equipment/Skynet_TC2_Reducer_Steam_Slayer.svg'); assert.equal(rs.std.size, 2); assert.equal(rs.ipPos.start, '0,0.5');
  assert.equal(VB_PIECE_TPL.rSteamSlayer, 'Steam_Slayer_Reducer'); }
assert.match(app.slice(app.indexOf('function potSteamBuild('), app.indexOf('// the Sight Glass bundled on')), /put\('elbow'\)/);
// a Reducer has no bend in its Template: one in its middle only while it is placed
assert.match(app, /const noBend = !fitOf\(u\)\?\.bend; if \(noBend\) fitOf\(u\)\.bend = '0\.5,0\.5';/);
assert.match(app, /const arms = tcArms\(u\)\.arms; if \(noBend\) delete u\.fit\.bend;/);
// the build-only keys (_devs, _placed) are not saved with the vessel's answers
assert.match(app, /const potKeep = w => .*k\[0\] !== '_'/);

// a Motorized Ball Valve on the Sparge Return (11A) or the Steam Slayer (12A) is on the Interface list, with its Port
{ const a0 = { vesselCount: '2', v1Heat: 'noheat', v1Parts: { sparge: 'fhr', steamSlayer: 'fhl' } }, keys = a => m.portNeeds(a, 'v1').map(([k]) => k);
  assert.ok(!keys(a0).includes('spargeValve') && !keys(a0).includes('steamValve'), 'Manual or none: no Port');
  assert.ok(keys({ ...a0, v1Box: { spargeShut: 'elbowMotor' } }).includes('spargeValve'));
  assert.ok(keys({ ...a0, v1Box: { spargeShut: 'motor' } }).includes('spargeValve'));
  assert.ok(!keys({ ...a0, v1Box: { steamIp: '2.0', steamFit: 'rElbowMotor' } }).includes('steamValve'), 'a Steam Slayer has no valve (2026-12-06)');
  assert.deepEqual(m.PORT_DEVS.spargeValve, ['valve', 'Sparge Return Motorized Ball Valve']); assert.deepEqual(m.PORT_DEVS.steamValve, ['valve', 'Steam Slayer Motorized Ball Valve']); }
assert.match(app, /x\.k === 'spargeValve' \? 'Sparge Return Valve' : x\.k === 'steamValve' \? 'Steam Slayer Valve'/);
// Build all hands those Devices to the vessel's build, which puts them in their chains (not under the vessel)
assert.match(app, /w\._devs = Object\.fromEntries\(\['spargeProbe', 'spargeValve', 'steamValve'\]/);
assert.match(app, /for \(const k of w\._placed \|\| \[\]\) placed\.add\(`\$\{tg\}_\$\{k\}`\);/);
console.log('sparge return and steam slayer build ok');
// a vessel's readouts never over its Sight Gauge (2026-12-06)
assert.match(app, /if \(\/\^Sight Gauge\/\.test\(p\.name \|\| ''\)\) \{ if \(\+p\.x >= 0\.5\) a1 = Math\.min\(a1, \+p\.x - 0\.08\); else a0 = Math\.max\(a0, \+p\.x \+ 0\.08\); \}/);
// Save and Build's three areas (his Build layout picture, 2026-12-06)
assert.match(app, /const BUILD_AREAS = \{ widget: \{ x: 20, w: 400 \}, vessel: \{ x: 440, y: 20 \}, manifold: \{ x: 440, y: 360 \} \};/);
assert.match(app, /let left = BUILD_AREAS\.vessel\.x;/); assert.match(app, /let mx = BUILD_AREAS\.manifold\.x, mp = 0;/);
// on the Build Tab: the three areas drawn, a new vessel (Build a Vessel, a Vessel Template) in the Vessel Reservation Area
assert.match(app, /function drawBuildAreas\(\)/); assert.match(app, /function drawBuildMark\(\) \{\n  drawBuildAreas\(\);/);
for (const word of ['Widget Reservation Area', 'Vessel Reservation Area', 'Manifold Area']) assert.ok(app.includes(`'${word}'`), word);
assert.match(app, /x: vesselAreaX\(w\.workspace, g\), y: BUILD_AREAS\.vessel\.y \+ 40/); assert.match(app, /workspace: tab, x: vesselAreaX\(tab\), y: BUILD_AREAS\.vessel\.y \+ 40/);
assert.match(app, /if \(t\[0\] !== 'f'\) Object\.assign\(w, \{ x: BUILD_AREAS\.widget\.x, y: widgetAreaY\(draft\.elements, w\.workspace\) \}\);/);
