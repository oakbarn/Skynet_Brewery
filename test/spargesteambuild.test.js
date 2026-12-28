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
assert.match(app, /const PLAIN_FIT_KINDS = \[[^\]]*'steamSlayer'[^\]]*\]/);
// the chain pieces it uses
assert.deepEqual([VB_PIECE_TPL.instrumentTee, VB_PIECE_TPL.reducer, VB_PIECE_TPL.steamSlayer, VB_PIECE_TPL.tee], ['Instrument_Tee', 'Reducer_2_1_Concentric', 'Steam_Slayer', 'Tee']);

// potBuild builds both chains (no more "comes in the next update")
assert.match(app, /if \(openings\.sparge\) potSpargeBuild\(g, w\);/);
assert.match(app, /if \(w\.steam && w\.steam !== 'none'\) potSteamBuild\(g, w\);/);
assert.ok(!/comes in the next update`\);/.test(app), 'no "next update" notes for the Sparge Tee or Steam Slayer');
assert.ok(!/Steam Slayer \(its drawing comes next/.test(app), 'the Vessel Device Builder\'s Steam Slayer choice builds it');
// the Sparge Return: Elbow, valve, then the Tee with its probe, its branch out from the run (his picture: Elbow, Manual valve, Instrument Tee)
{ const f = app.slice(app.indexOf('function potSpargeBuild('), app.indexOf('function potSteamBuild('));
  assert.ok(f.indexOf("put('elbow'") < f.indexOf("put('valve'") && f.indexOf("put('valve'") < f.indexOf("'spargeProbe'"), 'Elbow, then the valve, then the Tee');
  assert.match(f, /kind = w\.spargeTee === 'long' \? 'Long_Branch' : 'Instrument_Branch'/);
  assert.match(f, /rot = elbow \? \(out > 0 \? 270 : 90\) : 0/, 'after an Elbow the branch points out from the vessel; in a level run, down'); }
// the Steam Slayer: Reducer on a 2.0 TC IP, then the Steam Slayer or an Elbow with its valve
{ const f = app.slice(app.indexOf('function potSteamBuild('), app.indexOf('// the Sight Glass bundled on'));
  assert.match(f, /else if \(rd \|\| fit === 'reducer'\) put\('reducer', \{ rots: \[out > 0 \? 0 : 180\] \}\)/);
  assert.match(f, /put\(rd \? 'rSteamSlayer' : 'steamSlayer', \{ rots: \[0\], flipH: out < 0, fitH: /, 'his Steam Slayer picture, or his Reducer 1.5 Steam Slayer picture, as one piece');
  assert.match(f, /out = vbSideOf\(g, 'steamSlayer'\)/, 'always out the side nearest its IP');
  assert.match(f, /vbChainBuild\(g, 'steamSlayer', pieces, how, \[out, 0\]\)/); }
// the Steam Slayer sits right on the vessel's wall, no pipe out past it (his picture)
assert.match(app, /const onWall = !face && !i && \(tight \|\| \/\^r\?\[sS\]teamSlayer\$\/\.test\(p\)\) && !!D\[0\];/);
assert.match(app, /else if \(onWall\) at = \[g\.pot \? g\.x \+ g\.w \* potWalls\(\{ \.\.\.g\.pot, \.\.\.vDrawDims\(g\) \}\)\[D\[0\] < 0 \? 0 : 1\] : D\[0\] < 0 \? g\.x : g\.x \+ g\.w, prevC\[1\]\];/, 'on the wall, not the handle');
assert.match(app, /join = face \|\| onWall \|\| \(tight && i\) \? id => \{ const jp = directJoin\(from, id, ws\);/, 'no pipe out of the wall');
// the Sparge Return: one tight daisy chain on the vessel's wall, sized to the vessel like the interview's Built picture (Fritz, 2026-12-06)
assert.match(app, /function vbChainBuild\(g, k, pieces, valves, dir = null, tight = false, pipeIn = 0\)/);
assert.match(app, /else if \(tight\) at = \[\.\.\.prevC\];/, 'each piece straight on the one before');

assert.match(app, /if \(pieces\.length\) spargeEnds\.set\(g, vbChainBuild\(g, 'sparge', pieces, how, null, true\)\);/);
assert.match(app, /const W = chainBase\(g\), EL = Math\.round\(W \* 0\.08\), VL = Math\.round\(EL \* 0\.56 \* 150 \/ 40\.7\), TW = Math\.round\(W \* 0\.168\);/, 'in proportion to each other, sized by the fittings on its Tab (2026-12-07)');
assert.match(app, /if \(elbow\) put\('elbow', \{ fitH: EL \}\);/);
assert.match(app, /put\('valve', \{ mv: POT_MV_SIDE, px: VL,/);
{ const rs = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'fitting', 'Steam_Slayer_Reducer.json'), 'utf8'));
  assert.equal(rs.image, 'Images/Skynet/Other_Equipment/Skynet_TC2_Reducer_Steam_Slayer.svg'); assert.equal(rs.std.size, 2); assert.equal(rs.ipPos.start, '0,0.6'); assert.deepEqual(rs.size, [145, 100], 'his second Reducer 1.5 Steam Slayer picture');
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
assert.match(app, /\.filter\(k => \['spargeProbe', 'spargeValve', 'steamValve'\]\.includes\(k\) \|\| isOpeningValve\(k\)\)/);
assert.match(app, /for \(const k of w\._placed \|\| \[\]\) placed\.add\(`\$\{tg\}_\$\{k\}`\);/);
console.log('sparge return and steam slayer build ok');
// a vessel's readouts never over its Sight Gauge (2026-12-06)
assert.match(app, /if \(\/\^Sight Gauge\/\.test\(p\.name \|\| ''\)\) \{ if \(\+p\.x >= 0\.5\) a1 = Math\.min\(a1, \+p\.x - 0\.08\); else a0 = Math\.max\(a0, \+p\.x \+ 0\.08\); \}/);
// Save and Build's three areas (his Build layout picture, 2026-12-06)
assert.match(app, /const BUILD_AREAS = \{ widget: \{ x: 20, w: 520 \}, vessel: \{ x: 552, y: 0 \}, manifold: \{ x: 552, y: 310 \}, control: \{ x: 552, y: 795 \} \};/);
assert.match(app, /let left = BUILD_AREAS\.vessel\.x;/); assert.match(app, /let mx = BUILD_AREAS\.manifold\.x, mp = 0;/);
// on the Build Tab: the three areas drawn, a new vessel (Build a Vessel, a Vessel Template) in the Vessel Reservation Area
assert.match(app, /function drawBuildAreas\(\)/); assert.match(app, /function drawBuildMark\(\) \{\n  drawBuildAreas\(\);/);
for (const word of ['Widget Reservation Area', 'Vessel Reservation Area', 'Manifold Area']) assert.ok(app.includes(`'${word}'`), word);
assert.match(app, /x: vesselAreaX\(w\.workspace, g\), y: BUILD_AREAS\.vessel\.y \+ 40/); assert.match(app, /workspace: tab, x: vesselAreaX\(tab\), y: BUILD_AREAS\.vessel\.y \+ 40/);
assert.match(app, /if \(t\[0\] !== 'f'\) Object\.assign\(w, \{ x: BUILD_AREAS\.widget\.x, y: widgetAreaY\(draft\.elements, w\.workspace\) \}\);/);
// the Sparge Return's Manual Ball Valve under its Elbow: its handle toward the vessel (OakBarn Brewery, 2026-12-06: "Handle was on wrong side")
assert.match(app, /put\('valve', \{ mv: POT_MV_SIDE, px: VL, \.\.\.\(elbow && out < 0 \? \{ mvFlipH: false, mvFlipV: true \} : \{\}\) \}\)/);
assert.match(app, /if \(v\.mvFlipH !== undefined \|\| v\.mvFlipV !== undefined\) Object\.assign\(m, \{ mvFlipH: !!v\.mvFlipH, mvFlipV: !!v\.mvFlipV \}\);/);
assert.match(app, /part\(sv, ML, MA, 0, 0\.5, cx, yy, svTip, out < 0 \? 'rotate\(90deg\) scaleY\(-1\)' : 'rotate\(90deg\)'\)/);
console.log('sparge valve handle away from the vessel ok');
// vessels at the Three Vessel sample's scale; the Steam Slayer sized by its vessel; chains move with their vessel (2026-12-06)
assert.match(app, /const BUILD_V_SCALE = 128\.3514;/);
assert.match(app, /\[g\.w, g\.h\] = vBox\(g, vMaster\(draft\.workspaces\.find\(x => x\.name === w\.workspace\)\) \? vScaleFor\(w\.workspace\) : BUILD_V_SCALE\);/);
assert.match(app, /if \(\+g\.fitH > 0\) \{ hh = Math\.round\(\+g\.fitH\); w = Math\.round\(hh \* tw \/ th\); \}/);
assert.match(app, /fitH: Math\.round\(Math\.round\(chainBase\(g\) \* 0\.168\) \* 0\.183 \* SLAYER_TUBE\[rd \? 'rSteamSlayer' : 'steamSlayer'\]\)/, "the Steam Slayer body as thick as the Tee");
assert.match(app, /SH = Math\.round\(210 \* 0\.3 \* 0\.183 \* SLAYER_TUBE\[rd \? 'rSteamSlayer' : 'steamSlayer'\]\)/, 'in the Built picture too');
assert.match(app, /const SLAYER_TUBE = \{ steamSlayer: 93 \/ 10\.7, rSteamSlayer: 100 \/ 13\.4 \};/);
assert.match(app, /if \(Array\.isArray\(x\.points\)\) x\.points = x\.points\.map\(\(\[px, py, \.\.\.r\]\) => \[px \+ dx, py, \.\.\.r\]\); else x\.x = \(\+x\.x \|\| 0\) \+ dx;/);
assert.match(app, /left = Math\.max\(ext\(\)\[1\], \(\+g\.x \|\| 0\) \+ \(\+g\.w \|\| 200\)\) \+ 60;/);
console.log('build scale and chains ok');

// Fritz 2026-12-06: Instrument Tee shows its thermowell and probe in its short branch (that end closed); the Steam Slayer's Reducer chain on the wall
{ const fs = await import('node:fs'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /fitW: TW, \.\.\.\(w\.spargeTee === 'long' \? \{\} : \{ image: t\.img, shut: 'branch1' \}\) \}\);/, 'the Instrument Tee with its probe picture');
  assert.match(app, /if \(how\.image\) u\.image = how\.image;/);
  assert.match(app, /if \(how\.shut\) \{ const ip = draft\.graphics\.find\(x => x\.kind === 'ip' && x\.attachTo === u\.id && x\.port === how\.shut\);/, 'the probe end has no IP');
  console.log('sparge tee probe ok'); }
// Fritz 2026-12-06: "Center the vessel horizontal in the Vessel area"; "Default the Voice Command same as Label to checked on all dialogs"
{ const fs = await import('node:fs'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const was0 = new Set\(draft\.graphics\.map\(x => x\.id\)\), wasEl0 = new Set\(draft\.elements\);/);
  assert.match(app, /dx = Math\.round\(A \+ Math\.max\(0, \(R - A - \(hi - lo\)\) \/ 2\) - lo\);/, 'centered across the Vessel Reservation Area');
  assert.match(app, /for \(const u of Object\.values\(under\)\) u\.x \+= dx;/, 'the Devices under them go with them');
  assert.match(app, /const apiSameStart = w => \{ const typed = String\(w\.apiName \?\? ''\)\.trim\(\); w\._apiSame = typed \? cleanApiName\(w\.apiName\) === cleanApiName\(w\.label\) \|\| cleanApiName\(w\.apiName\) === apiFromLabel\(w\.label\) : w\._voiceNone \? false : voiceOn\(\); \};/, 'ticked to start while Voice Commands is ticked (Rule 6.18)');
  assert.ok(!/if \(ivDevice\) apiSameStart\(work\);/.test(app), 'every Device dialog, not only the interview');
  console.log('vessels centered, Voice Command same as Label ticked ok'); }
