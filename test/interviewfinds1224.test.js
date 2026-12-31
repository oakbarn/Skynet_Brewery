// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Setup Interview finds of 2026-12-24: ⧉ Copy Fermentor; the Pre-Made Manifold page follows the vessels and pumps (Gravity with no pump,
// the Tap Water Supply and its pop-up)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { copyFermentor, fermentorOfType, FERM_COPY_KEYS, mfPicksFor, mfPickWords, mfPlanOf, tapNoValve, TAP_MIN_LINES } from '../public/setupinterview.js';
import { premadeLayout, premadeSvg, premadeFits } from '../public/premanifold.js';

// Copy Fermentor: Type, control and Volume only
{
  const a = { f1Type: 'conical', f1Cool: 'chamber', f1Skynet: true, f1ChMethod: 'deadband', f1Size: '7', f1SizeL: 26.5, f1Label: 'Big Bertha', f1Temp: 'electronic', f1ProbeType: 'DS18B20', f1ChTemp: 'electronic' };
  assert.deepEqual(copyFermentor(a, 1, 2), { f2Type: 'conical', f2Cool: 'chamber', f2Skynet: true, f2ChMethod: 'deadband', f2Size: '7', f2SizeL: 26.5 });
  assert.deepEqual(FERM_COPY_KEYS, ['Type', 'Fits', 'Small', 'Shape', 'Cool', 'Skynet', 'ChMethod', 'Size', 'SizeL', 'Drain', 'DrainOf']);      // its Drain goes with its kind (2026-12-28); its fittings too (2026-12-31)
  assert.deepEqual(copyFermentor({}, 1, 2), {}, 'nothing to copy yet');
  assert.equal(fermentorOfType('f3Type'), 3); assert.equal(fermentorOfType('f3Cool'), 0); assert.equal(fermentorOfType('p2Type'), 0);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /`⧉ Copy Fermentor \$\{f\}`/);
}
// the Pre-Made Manifold choices follow the vessels and pumps
{
  const keys = a => mfPicksFor(a).map(x => x[0]);
  assert.deepEqual(keys({ vesselCount: '3', pumpTotal: '1' }), ['own', 'skynet', 'skynetFerm', 'skynetFermTap']);
  assert.deepEqual(keys({ vesselCount: '4', pumpTotal: '1' }), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'more than 3 vessels: a Skynet Manifold as a starting point (2026-12-27)');
  assert.deepEqual(keys({ vesselCount: '2', pumpTotal: '4' }), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'more than 3 pumps: the Pre-Made ones too, up to 3 pumps in them (CHANGED 2026-12-31)');
  assert.match(mfPickWords({ vesselCount: '4', pumpTotal: '1' }), /Skynet's Manifolds are made for 1 to 3 vessels. You have 4: a Skynet Manifold is a starting point/);
  assert.equal(mfPickWords({ vesselCount: '3', pumpTotal: '2' }), '');
  const grav = mfPicksFor({ vesselCount: '2', pumpTotal: '0' });
  assert.deepEqual(grav.map(x => x[0]), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'no pump: Gravity ones');
  assert.match(grav[2][1], /Pre-Made Gravity Manifold with a Fermentor outlet/);
  assert.match(mfPickWords({ vesselCount: '2', pumpTotal: '0' }), /Gravity only works when the vessel being drained sits higher/);
  assert.equal(premadeFits(3, 3), true); assert.equal(premadeFits(3, 4), false);
  const pl = mfPlanOf({ vesselCount: '3', pumpTotal: '1', mfPick: 'skynetFermTap' });
  assert.equal(pl.fermenter, true); assert.equal(pl.tap, true);
}
// the Tap Water Supply: a valve place on the first Return row; Gravity: the Fermenter outlet at the bottom of the Outlet row
{
  const L = premadeLayout(3, 1, { fermenter: true, tap: true });
  // 2026-12-26: with one pump or none, a valve place on each vessel line too (the red valves)
  assert.deepEqual(L.spots.map(s => s.side).sort(), ['fermenter', 'in', 'in', 'in', 'out', 'out', 'out', 'pump', 'tap'], '3 vessel 1 pump (his drawing): the pump outlet too');
  const G = premadeLayout(2, 0, { fermenter: true, tap: true });
  assert.equal(G.gravity, true); assert.equal(G.pumps.length, 0);
  assert.deepEqual(G.spots.map(s => s.side).sort(), ['fermenter', 'in', 'in', 'out', 'out', 'tap']);
  assert.match(premadeSvg({ vessels: 2, pumps: 0 }), /Gravity outlet/);
  assert.match(premadeSvg({ vessels: 2, pumps: 1, tap: true, fermenter: true }), /Tap Water/);
  assert.equal(tapNoValve({ vesselCount: '3', pumpTotal: '1' }), true, 'no valve for it: the pop-up');
  assert.equal(tapNoValve({ vesselCount: '3', pumpTotal: '1', haveManifold: 'yes', mfPumps: '1', mfValves: 'yes', mfMotor: '2' }), false, 'a valve goes on it');
  assert.match(TAP_MIN_LINES.join(' '), /drinking water safe hose from a hose bib.*check valve or backflow preventer.*vacuum breaker, so ask yours\..*open and close the hose bib by hand.*responsible for complying with all local code requirements/);
}
console.log('interview finds 2026-12-24 ok');
// Vessel parts: a fermentor's cooler (a plain DO) is guessed from its name and its Fermentors drop down stays open; any probe can be given
// to a fermentor; a cooler whose probe names another fermentor is left; a Chiller with no number stays None
{
  const { fermGuesses, fermTickable, roleTickable, importPortsClean } = await import('../public/importports.js');
  const a = { fermentorCount: '2' };
  const items = [
    { key: 'c2', name: 'Ferm2Cool', type: 'digitalOut', iface: 'LR', port: 12 }, { key: 'c1', name: 'Ferm1Cool', type: 'digitalOut', iface: 'LR', port: 32 },
    { key: 'ch', name: 'Chiller', type: 'digitalOut', subtype: 'fermChiller', iface: 'LR', port: 18 },
    { key: 'p1', name: 'Ferm1TempProbe', type: 'temperature', iface: 'LR', probeIndex: 4 },
    { key: 'x', name: 'Ferm2Cool B', type: 'digitalOut', iface: 'LR', port: 40, probe: 'p1' },
    { key: 'amb', name: 'Fermenter Ambient', type: 'temperature', iface: 'LR', probeIndex: 1 },
    { key: 'g', name: 'HLT GAS Cntl', type: 'digitalOut', subtype: 'valve', gas: true, iface: 'BR', port: 17 }];
  const g = fermGuesses(items, {}, a);
  assert.equal(g.roles.c2, 'fv'); assert.equal(g.vessels.c2, 'f2'); assert.equal(g.vessels.c1, 'f1');
  assert.equal(g.roles.ch, undefined, 'the Chiller serves both: None');
  assert.equal(g.roles.x, undefined, 'its probe says Fermentor 1, its name Fermentor 2: left for the brewer');
  assert.equal(g.vessels.p1, 'f1');
  assert.equal(fermTickable(items[0]), true, 'a plain DO: the Fermentors drop down is open');
  assert.equal(roleTickable(items[0], 'hlt'), false, 'but no Hot Side tick');
  assert.equal(roleTickable(items[5], 'fv'), true, 'any probe, whatever its name');
  const kept = importPortsClean({ file: 'x', items, roles: { c2: 'fv', amb: 'fv' }, vessels: { c2: 'f2', amb: 'f1' } });
  assert.equal(kept.roles.c2, 'fv'); assert.equal(kept.roles.amb, 'fv');
}
console.log('vessel parts fermentors ok');

// Pre-Made Manifold with 2 or 3 pumps: the build lays out every pump's rows, as its picture (coordinator 2026-12-24)
{
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(/if \(\+plan\.pumps >= 2\) return premadeMulti\(/.test(src), 'premadeBuild hands 2-3 pumps to premadeMulti');
  const body = src.slice(src.indexOf('function premadeMulti('), src.indexOf('// ---- The Manifold Grid'));
  assert.ok(/for \(let p = 0; p < P; p\+\+\)/.test(body) && /pumps\[p\]/.test(body), 'each pump gets its own rows and hoses');
  assert.ok(/plan\.fermenter && p === P - 1/.test(body) && /plan\.tap && p === 0/.test(body), 'Fermenter outlet on the last pump, Tap Water on the first');
  console.log('premade multi pump ok');
}

// Names pop-up and ☰ Voice Commands: a Tick Box on each version, the ticked one is used ("Tick mark as to which to use")
{
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const vc = await import('../public/voicecheck.js');
  assert.ok(vc.VOICE_PICK_TIP && !/OakBarn|Rule \d/.test(vc.VOICE_PICK_TIP), 'plain tip');
  // 2026-12-26 (his Names layout): the suggestion to the right with its own Play and Use, the first Use ticked to start
  assert.ok(/'Voice Command', 'Use', 'Play ▶', '', 'Suggested Voice Command', 'Use', 'Play ▶'\]/.test(src) && !/'Imported Name', 'Display Name', 'Skynet Label'/.test(src), 'Names: Use columns, no Display Name column');
  // 2026-12-28: "if there is a suggested name, all suggested names should be the default clicked"; a pick made or saved stays
  assert.ok(src.includes("const pickOf = k => pick.has(k) ? pick.get(k) : !brewerOwn(k) && cells[k]?.sbox.value.trim() ? 1 : 0;"), 'Names: the Suggested one starts ticked');
  assert.ok(src.includes("const brewerOwn = k => ip.namesSaved || (typed.has(k) && autoNum(k, voices[k]) === null);") && src.includes('ip.namesSaved = true;'), 'Names: a pick made or saved stays');
  assert.ok(src.includes("c.box.classList.toggle('voiceNumbered', num); c.sbox.classList.toggle('voiceNumbered', snum);"), 'Names: a purple ring on a numbered one, ticked or not');
  assert.ok(/h\('th', \{ title: VOICE_PICK_TIP \}, 'Use'\)/.test(src), 'Voice Commands: the same Use column');
  assert.ok(/const v = cleanApiName\(chosen\(i\)\)/.test(src), 'Voice Commands: the ticked version is saved');
  assert.ok(!/Put these words in the Voice Command box', onclick: \(\) => \{ c\.box\.value/.test(src), 'no Use button left on Names');
  console.log('voice tick ok');
}

// Brew Process jobs on Match each Device to a Port: a Gas Burner's valve is its vessel's heater; the brewer's picks over Skynet's
{
  const si = await import('../public/setupinterview.js'), bp = await import('../lib/brewprocess.js');
  const burner = { id: 'v1_burner', t: 'v1', k: 'burner', kind: 'valve' };
  assert.ok(si.brewJobFits('HLT_Heater', burner) && !si.brewJobFits('Chill_Water', burner), 'burner = heater, never a water valve');
  const a = { vesselCount: '2', v1Use: 'hlt', v2Use: 'bk' }, list = [burner, { id: 'v1_probe', t: 'v1', k: 'probe', kind: 'probe' }, { id: 'v2_probe', t: 'v2', k: 'probe', kind: 'probe' }];
  assert.equal(si.brewJobsNow(a, list, {}).HLT_Heater, 'v1_burner', 'the HLT heater is its gas valve');
  assert.equal(si.brewJobsNow(a, list.filter(x => x.id !== 'v2_probe'), {}).Boil_Probe, undefined, 'a left-out probe is never picked');
  assert.equal(si.brewJobsNow(a, list, { Boil_Probe: '' }).Boil_Probe, '', 'None picked stays None');
  assert.ok(bp.fieldFits('HLT_Heater', { type: 'digitalOut', typeCode: 'Valve_Sgas' }), 'the Brew Process takes a Gas Valve as a heater');
  console.log('brew jobs ok');
}

// imported Hot Side Devices: temps beside their vessel, manifold parts in the Manifold Area, a left-out vessel part a quiet line
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function hotPlace\(e, key, ip\)/, 'hotPlace picks where an imported Hot Side Device goes');
  assert.match(app, /k\.vessel\) \{ const g = k\.vessel/, 'a probe goes beside its vessel');
  assert.match(app, /else if \(k\.manifold\) spot\(ws, e, manifoldFreeY\(\)\)/, 'a flow meter goes under the Manifold Area parts');
  assert.match(app, /g\.vbLeftOut\?\.\[k\]/, 'a left-out vessel part is a quiet line');
  console.log('hot side places ok');
}

// an imported flow meter: a Flow Meter fitting with IPs in the manifold, valve size, turned by ↔ / ↕
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function meterFitFor\(e, ws, yAt\)/, 'a flow meter gets its fitting');
  assert.match(app, /e\.type === 'flowMeter'\) meterFitFor\(/, 'built for an imported flow meter');
  assert.match(app, /isMeterFit\(it\)\) meterFitTurn\(it, o\)/, '↔ / ↕ turn it');
  console.log('flow meter fitting ok');
}

// a HERMS-named import: a line on the HLT's 13. HERMS Coil, nothing added
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function ivHermsHint\(a, v\)/, 'the HERMS hint');
  assert.match(app, /w\._hermsHint && !on\('herms'\) \? \[\['_hermsHint'/, 'shown only while 13. HERMS Coil is None');
  assert.match(app, /'note', null, false, false, \{ keep: true \}\]\] : \[\]\),\n    \.\.\.\(hermsInVessel\(w\.herms\)/, 'kept as a line, not a tip');
  console.log('herms hint ok');
}

// two Nones on a Brew Process job: by hand ('') keeps the @else lines, skip it (SKIP_JOB) drops both; heating jobs are never skipped
{
  const bp = await import('../lib/brewprocess.js');
  const t = '@if Chill_Pump\nPUMP\n@else\nask "Start the chill pump by hand"\n@end';
  assert.equal(bp.expand(t, { Chill_Pump: '' }), 'ask "Start the chill pump by hand"', 'None by hand: the Process tells you');
  assert.equal(bp.expand(t, { Chill_Pump: bp.SKIP_JOB }), '', 'None skip it: left out');
  assert.ok(bp.NO_SKIP_JOBS.includes('HLT_Heater') && bp.NO_SKIP_JOBS.includes('Boil_Probe') && !bp.NO_SKIP_JOBS.includes('Chill_Pump'), 'heating and its probes are by hand only');
  const si = await import('../public/setupinterview.js');
  assert.equal(si.brewJobsClean({ Chill_Pump: bp.SKIP_JOB }, []).Chill_Pump, bp.SKIP_JOB, 'skip it is kept');
  console.log('two nones ok');
}

// imported flow meters on the easy layout (the Manifold Grid): a Flow Meter circle each, with its Label, carried to the Build Tab
{
  const { mgPrefill } = await import('../public/manifoldgrid.js');
  const m = mgPrefill({ vessels: [{ code: 'HLT', label: 'HLT' }, { code: 'MT', label: 'Mash Tun' }], pumps: [{ label: 'PUMP 1' }], meters: [{ label: 'SPARGE FLOW' }, { label: 'LAUTER RATE' }] });
  const fm = m.nodes.filter(n => n.code === 'FM');
  assert.deepEqual(fm.map(n => n.label), ['SPARGE FLOW', 'LAUTER RATE'], 'a Flow Meter circle for each imported flow meter');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /else if \(n\.code === 'FM'\) \{/, 'a placed Flow Meter circle is built as its fitting');
  assert.match(app, /frees\.find\(g => lc\(g\.label\) && lc\(g\.label\) === lc\(e\.label\)\)/, 'the imported Device takes the fitting with its Label');
  assert.match(app, /const meterFitted = e =>/, 'the fitting has the IPs while both are on the Tab');
  // 2026-12-28: the reading moves on its own in the Gauge Area, never carried by its fitting (nor the fitting by it)
  assert.doesNotMatch(app, /drag\.pal\b/, 'the fitting and its reading each move alone');
  console.log('flow meters on the grid ok');
}

// HERMS Temp on the easy layout: a Temperature Probe Tee circle under the HLT; the imported probe takes the Tee it builds
{
  const { mgPrefill, mgPicOf, MG_DIR_CODES } = await import('../public/manifoldgrid.js');
  const m = mgPrefill({ vessels: [{ code: 'MT', label: 'Mash Tun' }, { code: 'HLT', label: 'HLT' }], pumps: [], probes: [{ label: 'HERMS Temp' }] });
  const tp = m.nodes.find(n => n.code === 'TP'), hlt = m.nodes.find(n => n.code === 'HLT');
  assert.ok(tp && tp.label === 'HERMS Temp' && tp.c === hlt.c, 'a Temperature Probe Tee circle under the HLT');
  assert.match(mgPicOf(tp).src, /Instrument_Tee_Thermowell_Branch/);
  assert.ok(MG_DIR_CODES.includes('TP'), 'turned with H or V');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /else if \(n\.code === 'TP'\) \{/, 'a placed Temperature Probe Tee circle is built as an open Thermowell Tee');
  assert.match(app, /else if \(k\.tee\) probeIntoTee\(e, k\.tee\);/, 'the imported probe takes it');
  console.log('herms probe tee on the grid ok');
}
// more than 3 vessels (OakBarn Brewery, 2026-12-27: "They could pick any as it is easier to modify than build from scratch"; "we already
// sort the HLTs, Mash Tuns, and Brew Kettles if more than 1. The first one built is #1"): the Skynet Manifolds are offered as a starting
// point, joined to #1 of each job; a vessel or pump added after the pick: pick again, Skynet never carries the pick over
{
  const { SETUP_QUESTIONS, mfPickStale, mfCountKey, startAnswers, setupSave, mfJoinOf } = await import('../public/setupinterview.js');
  const cx = defaults => ({ defaults, boil: null, patron: false, helpLang: null, brewerTypes: [['allgrain', 'All Grain']], brewerTypeDefault: 'allgrain', pipeSizes: [['0.5', '1/2"']], hoseSizes: [['0.5', '1/2"']], helpLangs: [['en', 'English']], batchLDefault: 18.927, mashDefault: 'skynet-single-batch', boilDefault: 'skynet-boil-60' });
  const four = { vesselCount: '5', pumpTotal: '2', haveManifold: 'yes', v1Use: 'bk', v1Label: 'BK 1', v2Use: 'hlt', v2Label: 'HLT', v3Use: 'mlt', v3Label: 'Mash Tun', v4Use: 'bk', v4Label: 'BK 2', v5Use: 'hlt', v5Label: 'HLT 2' };
  assert.deepEqual(mfPicksFor(four).map(x => x[0]), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'all of them, as a starting point');
  assert.match(mfPickWords(four), /starting point that joins your first HLT, Mash Tun and Boil Kettle, and your other vessels are yours to connect/);
  assert.equal(mfJoinOf(four), null, 'nothing joined before a Skynet pick');
  const pk = { ...four, mfPick: 'skynetFerm' };
  assert.deepEqual(mfJoinOf(pk), ['v2', 'v3', 'v1'], '#1 of each job, in the order built');
  assert.deepEqual(mfJoinOf({ ...pk, mfVesselOrder: ['HLT 2', 'HLT', 'Mash Tun', 'BK 2', 'BK 1'] }), ['v5', 'v3', 'v4'], 'Order your vessels decides which is #1');
  assert.deepEqual(mfPlanOf(pk).labels, ['HLT', 'Mash Tun', 'BK 1']); assert.equal(mfPlanOf(pk).vessels, 3);
  // CHANGED 2026-12-31 (his 5.20 picture): more than 3 pumps also gets the Pre-Made ones, with up to 3 pumps ticked in (test/premadepumps.test.js)
  assert.deepEqual(mfPicksFor({ ...four, pumpTotal: '4' }).map(x => x[0]), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'more than 3 pumps: the Pre-Made ones too');
  const fm = SETUP_QUESTIONS.find(q => q.id === 'fermManifold');
  assert.equal(fm.show(four), true, 'the Fermentor Room Manifold question as for 3 vessels');
  const mp = SETUP_QUESTIONS.find(q => q.id === 'mfPick');
  const d = { vesselCount: '3', pumpTotal: '2', haveManifold: 'yes', mfPick: 'skynetFerm', mfPickFor: '3x2' };
  assert.equal(mfCountKey(d), '3x2'); assert.equal(mfPickStale(d), false);
  assert.equal(mp.start({ defaults: d }, d), 'skynetFerm', 'same counts: the pick stays');
  const two = { ...d, vesselCount: '2' };
  assert.equal(mfPickStale(two), true, 'a vessel taken away: stale');
  assert.equal(mp.start({ defaults: d }, two), '', 'not carried over to 2 vessels');
  assert.ok(mp.under({ ...two, mfRepick: true }).some(t => /changed since your last pick/.test(t)));
  assert.equal(startAnswers(cx(d)).mfPickFor, '3x2', 'the counts come along with the pick');
  const bd = { brewDefaults: { mfPick: 'skynetFerm', mfPickFor: '3x2' } };
  const r = setupSave(two, { ...cx(d), ...bd });
  const saved = r?.brewDefaults ?? r;
  assert.equal(JSON.stringify(saved).includes('"mfPickFor":"2x2"'), false, 'a stale pick is not saved for the new count: ' + JSON.stringify(saved).slice(0, 80));
  const ok = setupSave({ ...d }, { ...cx(d), ...bd }); assert.ok(JSON.stringify(ok).includes('"mfPickFor":"3x2"'), 'a fresh pick saves its counts');
  console.log('more than 3 vessels and pick again ok');
}

// 2026-12-29 (OakBarn Brewery, his 5.14 picture: "hose bib still backwards"): the Hose Bib's wall side away from the Manifold, its hose
// leaving the thread toward it, in the Interview picture and on the Tab the Manifold builds
{
  const svg = premadeSvg({ vessels: 3, pumps: 2, tap: true, fermenter: true });
  const img = /<image class="pmHoseBib"[^>]*x="([-\d.]+)"[^>]*width="64"[^>]*transform="translate\(([-\d.]+) 0\) scale\(-1 1\)"/.exec(svg);
  assert.ok(img, 'the Hose Bib picture is mirrored');
  assert.equal(+img[2], 2 * +img[1] + 64, 'mirrored in its own place');
  const { BIB_THREAD_X } = await import('../public/premanifold.js');
  assert.ok(BIB_THREAD_X > 32, 'the hose leaves the right half (the thread side) once mirrored');
  assert.match(svg, new RegExp(`<path d="M${+img[1] + BIB_THREAD_X} `), 'the hose starts at the thread');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const hoseBib = p => \{[^\n]*mvFlipH: true/, 'the built Hose Bib is flipped too');
  console.log('interview finds 12-24: Hose Bib faces the right way ok');
}

// 2026-12-29 (his Brew House picture: "did not connect to fermentor tab and create a hose in Fermentor Tab"): the Fermentor leg's Tab Link
// joins a Fermentor Tab the Schema already has, a hose hangs from its partner there, and a QD hose's loose end stays beside the leg
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /premadeBuild\([^\n]*, premadeFermWs\(a\)\);/, 'the Fermentor Tab is found for the build');
  assert.match(app, /function premadeFermWs\(a\) \{\n  if \(interviewTabOf\(a, 'f1'\) === 'Fermentor'\) return 'Fermentor';\n  return draft\.workspaces\.find\(w => !w\.build && \/\^fermentors\?\$\/i/, 'an existing Fermentor Tab counts');
  assert.match(app, /if \(t\) \{ hp\.from = t\.id; const c = ipCenter\(t\); hp\.points = \[c\.map/, 'the QD hose loose end is put back beside the leg');
  assert.match(app, /delete tl\.coldKey;\n[^\n]*\n      const c = ipCenter\(tl\), hp = \{ id: newId\(\), kind: 'pipe', hose: true, workspace: tl\.workspace,[^\n]*from: tl\.id/, 'a hose from the partner on the Fermentor Tab');
  console.log('interview finds 12-24: Fermentor Tab Link and hose ok');
}
