// Importer finds of 2026-12-31 (OakBarn Brewery importing his own brewery) that live in the page's layout and lists.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8');

// "brucontrol name word wrap" (Volume Meters page): MB_62_Analog_Big_Mac_Volume_Sensor_B1 ran over the Display Name once the table
// wrapped (.fitWrap kept the 17em cap but stopped long words breaking). A one-word cell now keeps its full width on one line, and breaks
// inside its own column only when the table is still too wide. Checked in Chromium at 1920 wide: it fits on one line with no overlap.
assert.match(page, /td\.classList\.toggle\('oneWord', !td\.querySelector\('input, select, textarea, button'\) && \/\^\\S\{13,\}\$\/\.test\(td\.textContent\.trim\(\)\)\)/);
assert.match(page, /if \(fitOne\(t\)\) t\.classList\.add\('fitOneWordBreak'\);/);
assert.match(page, /t\.classList\.remove\('fitNarrow', 'fitWrap', 'fitOneWordBreak'\);/);
assert.match(css, /\.itemTable\.fitWrap td\.oneWord[^{]*\{ max-width: none; white-space: nowrap; \}/);
assert.match(css, /\.itemTable\.fitOneWordBreak td\.oneWord[^{]*\{ max-width: 17em; white-space: normal; overflow-wrap: anywhere; \}/);
// the old overlap: a capped cell that may not break its word. Every capped wrap rule must let a one-word cell out or break it.
assert.match(css, /\.itemTable\.fitWrap td, \.ifTable\.fitWrap td, \.vesTable\.fitWrap td, \.tabTable\.fitWrap td \{ white-space: normal; overflow-wrap: normal; \}/);
console.log('one-word cells ok');

// His ifm SM6004 4-20 mA flow meters (Ports 65, 66, 69) and their temperature outputs (Ports 67, 68): "It is not a probe but part of the
// flow meter". The temperatures come in as plain Analog Inputs (no Probe Type to pick, no FlowA name); the meters are FlowA and ask no pulses.
{ const { itemKind, PART_PAGES } = await import('../public/importer/connect.js');
  const { analogHint } = await import('../lib/bruimport.js');
  const temp = { type: 'analogIn', bru: { name: 'MB_67_sm6004_BK_Temp_B1', display: 'BK Flow Temp' }, label: 'BK Flow Temp' };
  const meter = { type: 'analogIn', bru: { name: 'MB_66_sm6004_BK_Meter_B1' }, label: '' };
  assert.equal(itemKind(temp), 'gai', 'a flow meter\'s temperature output is an Analog Input, not a Temperature Probe');
  assert.equal(itemKind(meter), 'flow');
  assert.equal(analogHint({ label: 'BK Flow Temp' }, 'MB_67_sm6004_BK_Temp_B1'), undefined, 'not named as a flow (was AI@FlowA)');
  assert.equal(analogHint({ label: 'Strike Flow Temp' }, 'MB_68_sm6004_HLT_Temp_B1'), undefined);
  assert.equal(analogHint({ label: '' }, 'MB_66_sm6004_BK_Meter_B1'), 'FlowA', 'the meter itself is an Analog flow meter (was plain AI)');
  assert.equal(analogHint({ label: 'Wort Flow' }, 'MB_70_Flow_B1'), 'FlowA', 'a plain flow reading still is');
  const pulses = PART_PAGES.find(p => p.kind === 'flow').fields.find(f => f.k === 'pulses');
  assert.equal(pulses.need({ analog: true }), false, 'no pulses for a 4-20 mA meter (greyed)');
  assert.equal(pulses.need({}), undefined, 'a Hall effect meter still has its Pulses box');
  assert.match(page, /if \(page\.kind === 'flow'\) for \(const e of found\) \{ const d = p\.items\[itemKey\(e\)\]; if \(e\.type === 'analogIn'\) \{ d\.analog = true;/); }
console.log('4-20 mA flow meters ok');

// His Big Mac Volume Sensor (Volume Meters page) was headed for the Hold Tab (_HO): a vessel's Volume or Level sensor is Hot Side, on the
// Brew House Tab, the same in the Importer's name and in the Setup Interview's build
{ const { leftoverTabOf } = await import('../public/importports.js');
  assert.equal(leftoverTabOf({ type: 'analogIn', name: 'BM_62_AI@Vol_Volume_HO', bru: { name: 'MB_62_Analog_Big_Mac_Volume_Sensor_B1' }, label: 'Volume', workspace: 'Control' }), 'hot');
  assert.equal(leftoverTabOf({ type: 'analogIn', name: 'X_1_AI_Spare', bru: { name: 'Spare_AI' }, label: 'Spare', workspace: 'Control' }), 'hold', 'a plain spare input still waits on Hold');
  assert.match(page, /\['pump', 'valve', 'flow', 'float', 'burner', 'igniter', 'heater', 'volume'\]\.includes\(kindOfItem\(e\)\)/); }
console.log('volume meter tab ok');
