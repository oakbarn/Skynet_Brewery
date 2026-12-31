// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// More than 3 pumps and a Pre-Made Manifold (OakBarn Brewery, 2026-12-31, his 5.20 picture: "allow 3 vessel 3 pump but with the caveat that the
// # of Pumps and or Vessels exceed what is Connected to the manifold"): the Pre-Made ones are offered, up to 3 pumps are ticked in (they start
// on the pumps whose names say a job), the caveat says how many are left out, and those are still built, beside it, named on a pop-up.
// An External HERMS with a Pre-Made Manifold: the HERMS Counterflow is built beside the vessels.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mfPumpsRaw, mfPumpsBig, mfPumpsInOf, mfPumpsInStart, mfPumpsCaveat, mfPlanOf, mfPicksFor, mfPickWords, mfCountKey, MF_PUMPS_IN_HEAD } from '../public/setupinterview.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

const his = { vesselCount: '3', pumpTotal: '5', p1Box: { label: 'Glycol Pump' }, p2Box: { label: 'Radiator Pump' }, p3Box: { label: 'HLT Pump' }, p4Box: { label: 'Mash Pump' }, p5Box: { label: 'Kettle Pump' } };
assert.equal(mfPumpsRaw(his), 5); assert.ok(mfPumpsBig(his));
assert.deepEqual(mfPicksFor(his).map(x => x[0]), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'the Pre-Made ones are offered');
assert.deepEqual(mfPumpsInStart(his), ['p3', 'p4', 'p5'], 'the pumps named for a job first');
assert.deepEqual(mfPumpsInOf(his), ['p3', 'p4', 'p5']);
assert.equal(mfPlanOf(his).pumps, 3, 'the 3 vessel 3 pump Manifold'); assert.deepEqual(mfPlanOf(his).pumpsIn, ['p3', 'p4', 'p5']);
assert.equal(mfPumpsCaveat(his), "You have 5 pumps. This Manifold uses 3: tick the ones that are in it. The other 2 are still built with their Ports, beside the Manifold, but aren't connected to it.");
assert.match(mfPickWords(his), /made for 0 to 3 pumps\. You have 5: pick one and tick the pumps that are in it/);
// ticked by hand: in the pumps' order, never more than 3; fewer makes a smaller Manifold
const two = { ...his, mfPumpsIn: ['p5', 'p1'] };
assert.deepEqual(mfPumpsInOf(two), ['p1', 'p5']); assert.equal(mfPlanOf(two).pumps, 2);
assert.match(mfPumpsCaveat(two), /uses 2: .*The other 3 are still built/);
assert.deepEqual(mfPumpsInOf({ ...his, mfPumpsIn: ['p1', 'p2', 'p3', 'p4'] }), ['p1', 'p2', 'p3'], 'never more than 3');
assert.deepEqual(mfPumpsInOf({ ...his, mfPumpsIn: ['p9'] }), ['p3', 'p4', 'p5'], 'none that exist: back to the start');
// no job names: the first 3; 3 pumps or fewer: as before
assert.deepEqual(mfPumpsInOf({ vesselCount: '3', pumpTotal: '4' }), ['p1', 'p2', 'p3']);
assert.equal(mfPumpsInOf({ vesselCount: '3', pumpTotal: '3' }), null); assert.equal(mfPlanOf({ vesselCount: '3', pumpTotal: '2' }).pumps, 2);
// the count it was picked for is the whole count of pumps (a pump added still asks for a new pick)
assert.equal(mfCountKey(his), '3x5');
// the page: the Tick Boxes under the pick; the build: those pumps first, the others named; the HERMS Counterflow beside a Pre-Made one
assert.equal(MF_PUMPS_IN_HEAD, 'Pumps in this Manifold (up to 3)');
assert.ok(app.includes("if (!done && q.id === 'mfPick' && /^skynet/.test(String(a.mfPick || '')) && mfPumpsBig(a)) { const inn = mfPumpsInOf(a);"));
assert.ok(app.includes("if (want.length && want.length <= PREMADE_MAX_PUMPS) { a.mfPumpsIn = want;"), 'never none, never more than 3');
assert.ok(app.includes("const pList = pIn ? [...pIn, ...pMade.filter(e => !pIn.includes(e))] : pMade;"));
assert.ok(app.includes("byHand.push(`Not connected to the Manifold: ${out.map(e => e.label || e.name).join(', ')}."));
assert.ok(app.includes("const g = placeTabVessel(cf, bws, nm); g.label = 'HERMS Counterflow'; keepOnBuild(g); byHand.push(MF_HERMS_BESIDE);"));
assert.ok(app.includes("if (byHand.length) bluePopup('To finish on the Build Tab', byHand);"));
assert.equal((app.match(/pKeyOf\.set\(e, `p\$\{n\}`\)/g) || []).length, 2, 'every pump built is known by its number');
console.log('premadepumps ok');
// 7.1 Save and Build your Brewery (2026-12-31, his 5.20 and 7.1 pictures; "you could have a Lock and Unlock on that page"): Draw my Own's
// picture starts 🔒 Locked; 🔓 Unlock lets a click on it (or ▦ Change it) open the same Manifold Grid, then 7.1 is drawn again
assert.ok(app.includes("let gridLocked = true;"), 'starts Locked');
assert.ok(app.includes("gridLocked ? '🔒 Locked: click to Unlock' : '🔓 Unlocked: click to Lock'"));
assert.ok(app.includes("...(a.mfPick === 'own' && !gridLocked ? { onclick: guard(gridAt71), 'data-help': GRID_71_OPEN_TIP } : {})"), 'a click opens it only when Unlocked');
assert.ok(app.includes("const gridAt71 = async () => { await manifoldGridDialog({ build: false, importer: gridImport }); ctx.defaults = S.config.brewDefaults; return draw(); };"), 'the same grid, then 7.1 again');
console.log('7.1 lock ok');
