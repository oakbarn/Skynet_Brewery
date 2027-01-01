// The Interfaces and Ports list (Rule 6.65, Help 253): Name, Label, Interface ID, Port, as CSV, sorted by Interface, then Port
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { portReportRows, portReportCsv, portReportFile, PORT_REPORT_HEAD } from '../public/portreport.js';

const c = JSON.parse(fs.readFileSync(new URL('../sample_schemas/three-vessel-two-pump/config.json', import.meta.url)));
const rows = portReportRows(c);
// every Device on a Port is listed, with its Label and the Interface's ID
const wired = c.elements.filter(e => e.device);
for (const e of wired) assert.ok(rows.some(r => r.name === e.name && r.label === (e.label ?? '') && r.ifaceId === 'BM'), `${e.name} is listed`);
// the 1-Wire circuit's data pin is listed too, with its probes right after it
const ow = rows.findIndex(r => r.name === 'BM_1wire_1');
assert.equal(rows[ow].port, 'D40');
assert.deepEqual(rows.slice(ow + 1, ow + 4).map(r => r.port), ['D40 (1-Wire 1x1)', 'D40 (1-Wire 1x2)', 'D40 (1-Wire 1x3)']);
// Ports sort as numbers: D2, D3, D8, D9, then D22 ... (never D2, D22, D3 as text would)
const nums = rows.map(r => +/\d+/.exec(r.port)[0]);
assert.deepEqual(nums, [...nums].sort((a, b) => a - b), 'sorted by Port number');
assert.deepEqual(rows.slice(0, 4).map(r => r.port), ['D2', 'D3', 'D8', 'D9']);

// two Interfaces: by Interface ID, then Port; a Dual Throw valve has a row for its Close Port; an Interface with nothing on it still shows
const two = {
  devices: [{ name: 'Valves GC', id: 'VG', board: 'mega' }, { name: 'Main Brewery', id: 'MB', board: 'mega' }, { name: 'Spare', id: 'SP', board: 'mega' }],
  elements: [
    { name: 'VG_10_DO@Valve_E_A_BH', label: 'A, "main"', type: 'digitalOut', subtype: 'valve', device: 'Valves GC', channel: 10, dualThrowChannel: 11, workspace: 'Brew House' },
    { name: 'VG_2_DO@Pump_P_BH', label: 'P', type: 'digitalOut', subtype: 'pump', device: 'Valves GC', channel: 2, workspace: 'Brew House' },
    { name: 'MB_5_DO@H_Element_H_BH', label: 'H', type: 'digitalOut', subtype: 'element', device: 'Main Brewery', channel: 5, workspace: 'Brew House' },
    { name: 'wgt_MV_X_BH', label: 'Manual', type: 'manualValve', workspace: 'Brew House' },
  ],
  workspaces: [{ name: 'Brew House', id: 'BH' }],
};
const r2 = portReportRows(two);
assert.deepEqual(r2.map(r => [r.ifaceId, r.port]), [['MB', 'D5'], ['SP', ''], ['VG', 'D2'], ['VG', 'D10'], ['VG', 'D11 (Close)']]);
assert.equal(r2[1].label, '(no Ports used)');
assert.ok(!r2.some(r => r.name === 'wgt_MV_X_BH'), 'a Widget is on no Port');

// the CSV: a header row, commas and quotes quoted, Excel-friendly
const csv = portReportCsv(two);
assert.ok(csv.startsWith('\ufeff' + PORT_REPORT_HEAD.join(',') + '\r\n'));
assert.ok(csv.includes('VG_10_DO@Valve_E_A_BH,"A, ""main""",VG,D10\r\n'));
assert.equal(csv.trim().split('\r\n').length, 6);
assert.equal(portReportFile('3 Vessel #2', new Date(2027, 0, 1)), '3_Vessel_2_Interfaces_and_Ports_2027-01-01.csv');
assert.equal(portReportFile('', new Date(2027, 0, 1)), 'Interfaces_and_Ports_2027-01-01.csv');
console.log('portreport ok');
