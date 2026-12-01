// The Gas Burner Valve of the Setup Interview: built off the real valve, On / Off only, the gas warning, a user_ Label (OakBarn Brewery, 2026-11-30)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAS_VALVE_TYPES, GAS_VALVE_POWER } from '../public/setupinterview.js';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('gas valve types come from real valves, each with a power it opens on', () => {
  const powers = GAS_VALVE_POWER.map(([k]) => k);
  assert.ok(GAS_VALVE_TYPES.length >= 4);
  assert.match(GAS_VALVE_TYPES[0][1], /Solenoid/);
  assert.ok(GAS_VALVE_TYPES.some(([, w]) => /Ball Valve/.test(w)));
  for (const [, , p] of GAS_VALVE_TYPES) assert.ok(powers.includes(p), p);
});

test('the Gas Burner Valve asks its type first, then shows the warning, On / Off only, user_GV Label', () => {
  assert.match(app, /x\.k === 'burner'[\s\S]{0,200}choose\(`Type of Gas Valve/);
  assert.match(app, /e\.gasValve \? \[\['_gasWarn', POT_GAS_WARNING, 'warn'\]\]/);
  assert.match(app, /it\.gasValve \? \[\['toggle', 'On \/ Off'\]\]/);
  assert.match(app, /'GasValveNew', \.\.\.clone\(PRESETS\.valve\), imageOff: 'Images\/Skynet\/Valves\/Valve_Gas_Solenoid_ClosedH\.svg'/);
  assert.match(app, /autoLabel\(e\.gasValve \? 'user_GV' : 'mBV'\)/);
  assert.match(app, /if \(e\.gasValve\) \{[^}]*e\.tap = 'toggle'/);
});

test('a SAVED Device opens whole with Change: no shortened box, no new As its picture is drawn', () => {
  assert.match(app, /let e = was \? \{ \.\.\.clone\(was\), _ivSaved: true \} : null;/);
  assert.match(app, /if \(ivSaved\) confirmed = wireKey\(work\);/);
  assert.doesNotMatch(app, /'As its picture is drawn'/);
});
