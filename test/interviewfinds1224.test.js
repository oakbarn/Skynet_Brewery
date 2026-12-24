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
  assert.deepEqual(FERM_COPY_KEYS, ['Type', 'Cool', 'Skynet', 'ChMethod', 'Size', 'SizeL']);
  assert.deepEqual(copyFermentor({}, 1, 2), {}, 'nothing to copy yet');
  assert.equal(fermentorOfType('f3Type'), 3); assert.equal(fermentorOfType('f3Cool'), 0); assert.equal(fermentorOfType('p2Type'), 0);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /`⧉ Copy Fermentor \$\{f\}`/);
}
// the Pre-Made Manifold choices follow the vessels and pumps
{
  const keys = a => mfPicksFor(a).map(x => x[0]);
  assert.deepEqual(keys({ vesselCount: '3', pumpTotal: '1' }), ['own', 'skynet', 'skynetFerm', 'skynetFermTap']);
  assert.deepEqual(keys({ vesselCount: '4', pumpTotal: '1' }), ['own'], 'more than 3 vessels: Draw my Own');
  assert.deepEqual(keys({ vesselCount: '2', pumpTotal: '4' }), ['own'], 'more than 3 pumps: Draw my Own');
  assert.match(mfPickWords({ vesselCount: '4', pumpTotal: '1' }), /made for 1 to 3 vessels and 0 to 3 pumps\. You have 4 vessels and 1 pump/);
  assert.equal(mfPickWords({ vesselCount: '3', pumpTotal: '2' }), '');
  const grav = mfPicksFor({ vesselCount: '2', pumpTotal: '0' });
  assert.deepEqual(grav.map(x => x[0]), ['own', 'skynet', 'skynetFerm', 'skynetFermTap'], 'no pump: Gravity ones');
  assert.match(grav[2][1], /Pre-Made Gravity Manifold with a Fermenter outlet/);
  assert.match(mfPickWords({ vesselCount: '2', pumpTotal: '0' }), /Gravity only works when the vessel being drained sits higher/);
  assert.equal(premadeFits(3, 3), true); assert.equal(premadeFits(3, 4), false);
  const pl = mfPlanOf({ vesselCount: '3', pumpTotal: '1', mfPick: 'skynetFermTap' });
  assert.equal(pl.fermenter, true); assert.equal(pl.tap, true);
}
// the Tap Water Supply: a valve place on the first Return row; Gravity: the Fermenter outlet at the bottom of the Outlet row
{
  const L = premadeLayout(3, 1, { fermenter: true, tap: true });
  assert.deepEqual(L.spots.map(s => s.side).sort(), ['fermenter', 'tap']);
  const G = premadeLayout(2, 0, { fermenter: true, tap: true });
  assert.equal(G.gravity, true); assert.equal(G.pumps.length, 0);
  assert.deepEqual(G.spots.map(s => s.side).sort(), ['fermenter', 'tap']);
  assert.match(premadeSvg({ vessels: 2, pumps: 0 }), /Gravity outlet/);
  assert.match(premadeSvg({ vessels: 2, pumps: 1, tap: true, fermenter: true }), /Tap Water/);
  assert.equal(tapNoValve({ vesselCount: '3', pumpTotal: '1' }), true, 'no valve for it: the pop-up');
  assert.equal(tapNoValve({ vesselCount: '3', pumpTotal: '1', haveManifold: 'yes', mfPumps: '1', mfValves: 'yes', mfMotor: '2' }), false, 'a valve goes on it');
  assert.match(TAP_MIN_LINES.join(' '), /drinking water safe hose from a hose bib.*check valve or backflow preventer.*vacuum breaker, so ask yours\..*open and close the hose bib by hand.*responsible for complying with all local code requirements/);
}
console.log('interview finds 2026-12-24 ok');
