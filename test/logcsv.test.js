// Log page > Download CSV: layouts, local times, file names and CSV sets
import assert from 'node:assert/strict';
import { buildCsv, csvFileName, cleanLogSets, localTime } from '../lib/logcsv.js';

const t = Date.UTC(2026, 9, 21, 14, 5, 3);
const rows = [
  { ts: t, name: 'HLT_Temp', value: '152.5', num: 152.5, reason: 'interval' },
  { ts: t + 20, name: 'MLT_Temp', value: '150', num: 150, reason: 'interval' },
  { ts: t + 60_000, name: 'HLT_Temp', value: '153', num: 153, reason: 'interval' },
  { ts: t + 60_000, name: 'Note', value: 'dough in, "thick"', num: null, reason: 'sim ondemand' },
];
assert.equal(localTime(t, 0), '2026-10-21 14:05:03');
assert.equal(localTime(t, 300), '2026-10-21 09:05:03', 'tz is minutes behind UTC, like getTimezoneOffset');

const wide = buildCsv(rows, { names: ['HLT_Temp', 'MLT_Temp'], layout: 'wide' });
assert.ok(wide.startsWith('﻿'), 'UTF-8 mark for Excel');
assert.deepEqual(wide.slice(1).trim().split('\r\n'), [
  'Time,Minutes,HLT_Temp,MLT_Temp',
  '2026-10-21 14:05:03,0.00,152.5,150',
  '2026-10-21 14:06:03,1.00,153,',
], 'same second shares a row, unticked names left out');

const list = buildCsv(rows, { layout: 'list' }).slice(1).trim().split('\r\n');
assert.equal(list[0], 'Time,Name,Value,Trigger');
assert.equal(list[4], '2026-10-21 14:06:03,Note,"dough in, ""thick""",sim ondemand');
assert.equal(buildCsv([], { names: ['A'] }), '﻿Time,Minutes,A\r\n');

assert.equal(csvFileName('Mash Profile', rows, 0), 'Skynet_Log_Mash_Profile_20261021T1405.csv');
assert.equal(csvFileName('', [], 0, t), 'Skynet_Log_All_20261021T1405.csv');
assert.equal(csvFileName('../x?', rows, 0), 'Skynet_Log_x_20261021T1405.csv');

assert.deepEqual(cleanLogSets([{ name: ' Mash Profile ', names: ['MLT_Temp', 'MLT_Temp', ' HLT_Temp'] }]), [{ name: 'Mash Profile', names: ['MLT_Temp', 'HLT_Temp'] }]);
assert.throws(() => cleanLogSets([{ name: 'A', names: ['x'] }, { name: 'a', names: ['y'] }]), /Two CSV sets/);
assert.throws(() => cleanLogSets([{ name: 'A', names: [] }]), /at least one value/);
console.log('logcsv tests passed');
// every reading in the brewer's Units, the unit in the heading (PR 965 test run, new item 11): a °C probe beside a °F one, US Units
{ const { readingUnits } = await import('../lib/logcsv.js');
  const els = { HLT: { name: 'HLT', type: 'temperature', units: '°C' }, MT: { name: 'MT', type: 'temperature', units: '°F' }, P: { name: 'P', type: 'analogIn', units: 'bar' }, F: { name: 'F', type: 'flowMeter', units: 'L' } };
  const rows = [{ ts: 1000, name: 'HLT', num: 75, value: '75' }, { ts: 1000, name: 'MT', num: 152, value: '152' }, { ts: 1000, name: 'P', num: 1, value: '1' }, { ts: 1000, name: 'F', num: 10, value: '10' }];
  const csv = buildCsv(rows, { names: ['HLT', 'MT', 'P', 'F'], units: n => readingUnits(els[n], '', 'US') });
  assert.match(csv, /Time,Minutes,HLT \(°F\),MT \(°F\),P \(psi\),F \(gal\/min\)/);
  assert.match(csv, /,0\.00,167,152,14\.504,2\.642/);
  const m = buildCsv(rows, { names: ['HLT', 'MT'], units: n => readingUnits(els[n], '', 'Metric') });
  assert.match(m, /HLT \(°C\),MT \(°C\)\r\n.*,75,66\.667/);
  assert.match(buildCsv(rows.slice(0, 1), { layout: 'list', units: n => readingUnits(els[n], '', 'US') }), /Time,Name,Value,Unit,Trigger\r\n.*,HLT,167,°F,/);
  console.log('logcsv units ok');
}

{ // a hydrometer's gravity and temperature: two columns, each with its own unit, the temperature in the Units (PR 965 test run, item 11)
  const { csvReading, readingUnits } = await import('../lib/logcsv.js');
  const els = { Red: { name: 'Red', type: 'hydrometer', tempUnits: '°C', gravityUnits: 'SG' } };
  const rows = [{ ts: 1e12, name: 'Red', num: 1.05, value: '1.050' }, { ts: 1e12, name: 'Red.temperature', num: 20, value: '20' }];
  const u = n => { const [nm, a] = csvReading(n, x => els[x]?.type === 'hydrometer'); return readingUnits(els[nm], a, 'US'); };
  for (const names of [['Red'], []]) assert.match(buildCsv(rows, { names, units: u }), /Time,Minutes,Red \(SG\),Red Temperature \(°F\)\r\n.*,1\.05,68\r\n/);
  assert.match(buildCsv(rows, { layout: 'list', units: u }), /Red\.temperature,68,°F,/);
  assert.deepEqual(csvReading('Red|temperature'), ['Red', 'temperature']);
  console.log('logcsv hydrometer ok');
}
