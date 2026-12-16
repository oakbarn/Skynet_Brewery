// Which imported vessel is Vessel n (2026-12-15): the drop down lists the imported Hot Side vessels not picked for another vessel,
// and a pick fills in its Label, Used for and Heated
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importLeft, importPickAnswers } from '../public/setupinterview.js';
const list = [{ label: 'HLT', role: 'hlt', heat: 'gasburner' }, { label: 'Mash Tun', role: 'mlt', heat: 'gasburner' },
  { label: 'Boil Kettle', role: 'bk', heat: 'none' }, { label: 'Fermenter', role: 'fv', heat: 'fermentor' }];
assert.deepEqual(importLeft({ vesselCount: '3' }, list, 1).map(v => v.label), ['HLT', 'Mash Tun', 'Boil Kettle']);
// Vessel 1 picked HLT: Vessel 2 is offered the other two; Vessel 1 itself still sees HLT
const a = { vesselCount: '3', v1Label: 'hlt' };
assert.deepEqual(importLeft(a, list, 2).map(v => v.label), ['Mash Tun', 'Boil Kettle']);
assert.deepEqual(importLeft(a, list, 1).map(v => v.label), ['HLT', 'Mash Tun', 'Boil Kettle']);
assert.deepEqual(importPickAnswers(list[2], 3), { v3Label: 'Boil Kettle', v3Use: 'bk', v3Heat: 'noheat' });
assert.deepEqual(importPickAnswers(list[0], 1), { v1Label: 'HLT', v1Use: 'hlt', v1Heat: 'gasburner' });
assert.deepEqual(importPickAnswers({ label: 'Pot', role: '', heat: '' }, 2), { v2Label: 'Pot' });
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /function importVesselPop\(n, left\)/);
assert.match(app, /h\('option', \{ value: '' \}, 'Choose'\)/);
assert.match(app, /'None'/);
assert.match(app, /a\.potKind === 'import' && !impAsked\.has\(q\.id\)/);
console.log('importpick ok');

// its probe's Probe Type from the import (OakBarn Brewery, 2026-12-16: "It was Choose, I picked the One wire which is wrong")
{
  const hlt = { label: 'HLT', role: 'hlt', heat: 'gasburner', probes: [{ key: 'BR|27', name: 'HLT Temp', probeType: 'PT100 RTD (MAX31865 board)', heaterProbe: true }] };
  const c = importPickAnswers(hlt, 1, { v1Box: { outlet: 'low' } });
  assert.deepEqual(c.v1Box, { outlet: 'low', tempKind: 'electronic', probeType: 'PT100 RTD (MAX31865 board)' }, 'the vessel box starts on the imported Probe Type');
  assert.equal(importPickAnswers({ ...hlt, probes: [{ name: 'X', probeType: 'Not a kind' }] }, 1).v1Box, undefined, 'only a Panel Probe Type');
  const imp = (await import('node:fs')).readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(imp, /vesselProbeTypes\(out\.vessels, out\.schema\.elements, out\.itemDetails\);/, 'the Importer puts each vessel probe\'s Probe Type in the file');
  console.log('import vessel Probe Type tests passed');
}
