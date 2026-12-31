// A new Manual Valve starts as the Manual Ball Valve with its handle (Rule 5.15, changed 2026-12-30), wherever it is made;
// the plain drawn valve stays in its Picture list. Fails if any maker goes back to the plain symbol.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ivManual } from '../public/eqinterview.js';
const PIC = 'Images/Skynet/Valves/Valve_Manual_ClosedH.svg';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
test('MF_MANUAL_PIC is the valve with a handle', () => assert.ok(app.includes(`const MF_MANUAL_PIC = '${PIC}'`)));
test('Manual Valve ➕, picture row and Add Device (addIpFit) start with it; Tap and RO keep the hose bib', () => {
  assert.ok(/if \(fit === 'manualValve' && !kind\) g\.image = MF_MANUAL_PIC;/.test(app));
  assert.ok(/kind === 'tap' \|\| kind === 'ro'\) \{ g\.image = TAP_PIC/.test(app));
});
test('the equipment Interview starts each Manual Valve with it', () => { assert.equal(ivManual(0).image, PIC); assert.equal(ivManual(3).image, PIC); });
test('the Manifold Grid builds MV circles with it', () => {
  const blocks = app.match(/n\.code === 'MV'[\s\S]{0,700}/g) || []; assert.ok(blocks.length >= 2);
  for (const b of blocks) assert.ok(b.includes('image: MF_MANUAL_PIC'), b.slice(0, 120));
});
test('a vessel valve chain lists the valve with a handle first', () => assert.ok(app.includes('pic === MF_MANUAL_PIC || /Ball_Valve_Side|Butterfly_ClosedH/')));
test('Plain stays in the Picture list', () => assert.ok(app.includes("[['', 'Plain (the drawn valve)']")));
