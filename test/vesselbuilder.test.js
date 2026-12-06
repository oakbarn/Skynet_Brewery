// The vessel's General Type, the pieces on its openings and its real volume (OakBarn Brewery, 2026-11-08, Rule 19.5, Help 166). The old
// template builder's questions and the BruControl Import's go-between were taken out 2026-12-05 (Delete/Dead_Code.md).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VB_GENERAL, vbUserType, vbChainClean, vbChainProblems, vbPieceList, vbRealGallons } from '../public/vesselbuilder.js';

assert.ok(VB_GENERAL.includes('HLT') && VB_GENERAL.includes('Fermentor'));
assert.equal(vbUserType('Hop Pot Strainer'), 'USER: Hop Pot Strainer', 'Other: the General Type the user types');
assert.equal(vbUserType('user:  Grant'), 'USER: Grant');
assert.equal(vbUserType('  '), '');
// the Priming Tee (2026-11-09): an Instrument Tee with a Manual Valve always up, openings at the run ends only
const pt = JSON.parse(fs.readFileSync('templates/fitting/Priming_Tee.json', 'utf8'));
assert.equal(pt.upright, true); assert.deepEqual(Object.keys(pt.ipPos), ['start', 'end']); assert.ok(fs.existsSync('media/' + pt.image));
// a Vessel Device's parts (OakBarn Brewery, 2026-11-09, Rule 18.31): their own Properties like an independent Device; a section each
// in the vessel's Properties, greyed out when None; a double-click or long press on the part opens the part, never the vessel
const app = fs.readFileSync('public/app.js', 'utf8');
assert.ok(app.includes('(the Three Vessel sample\'s too) is not listed'), 'built-in parts are never offered');
assert.ok(app.includes("if (isVpDrill(it)) return vpPartFields(it, item);"), 'the part opens its own Device Properties');
assert.ok(app.includes("isVpDrill(item) && item.vpKind === 'element' ? elemTitle(item)"), 'titled like a Heating Element of its own');
assert.ok(app.includes("...(vdev ? vpSections(it) : []),"), 'a section per part in the Vessel Device Properties');
assert.ok(app.includes("`${word}: None`"), 'None: the section is there, greyed out');
assert.ok(app.includes("const vpPartAt = ev =>") && app.includes("vp ? vpPartOpen(vp)() :"), 'double-click and long press open the part');
assert.deepEqual(vbChainClean(['valve', 'none', 'tee']), ['valve']);
assert.deepEqual(vbChainClean(['valve', 'elbow', 'tee', 'tee']), ['valve', 'elbow', 'tee']);
assert.ok(vbPieceList('drain').some(([k]) => k === 'primingTee'));
assert.ok(!vbPieceList('tangential').some(([k]) => k === 'primingTee'), 'no Priming Tee on a Tangential Inlet');
assert.deepEqual(vbChainProblems(['valve', 'elbow', 'primingTee'], 'v', 'drain'), []);
assert.match(vbChainProblems(['primingTee'], 'v', 'drain').join(' '), /only goes in a level run/);
assert.match(vbChainProblems(['primingTee'], 'h', 'tangential').join(' '), /can not have a Priming Tee/);
assert.deepEqual(vbChainProblems(['elbow', 'elbow', 'tee'], 'h', 'sparge'), []);
assert.ok(app.includes('function vbChainBuild(') && app.includes("[VB_NEW_MBV, '➕ Add New Motorized Ball Valve…']"), 'the chains and the Valve picker');
assert.ok(app.includes('const spargeArm = ') || app.includes('function spargeArm('), 'the Sparge Arm drawn inside the vessel');
// no go-between left: the Importer no longer opens a builder, and the Build page has no #vb= start
const impPage = fs.readFileSync('public/importer/importer.js', 'utf8');
assert.ok(!impPage.includes('vbFromImport') && !impPage.includes('vBuild'), 'the Importer does not open the old builder');
assert.ok(!app.includes('vbFromHash') && !app.includes('potFromVb') && !app.includes('g.vbPre'), 'no #vb= start, no imported part picked first');
// drawn by its real size (2026-11-09): the real volume from Diameter and Height, never the advertised Gallons
assert.equal(Math.round(vbRealGallons(15.5, 19) * 10) / 10, 15.5);
assert.equal(Math.round(vbRealGallons(15.5 * 2.54, 19 * 2.54, true) * 10) / 10, 15.5);
assert.equal(vbRealGallons('', 19), 0);
assert.ok(app.includes('...vSizeFields(it),       // Gallons and Size'), 'Gallons and Size on an integrated Vessel Device');
console.log('vesselbuilder tests passed');
