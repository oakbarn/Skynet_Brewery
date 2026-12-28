// Which imported vessel is Vessel n (2026-12-15): the drop down lists the imported Hot Side vessels not picked for another vessel,
// and a pick fills in its Label, Used for and Heated
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importLeft, importAskFor, importPickAnswers } from '../public/setupinterview.js';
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
assert.match(app, /function importVesselPop\(n, left, must\)/);
assert.match(app, /h\('option', \{ value: '' \}, 'Choose'\)/);
assert.match(app, /'None'/);
assert.match(app, /importVesselPop\(n, ask\.left, ask\.must\)/);
assert.match(app, /p\.append\(\.\.\.\(must \? \[\] : \[h\('div', \{ class: 'bar' \}/, 'must: no Close and no ✕');
assert.match(app, /if \(!must\) end\(null\)/, 'must: Esc does nothing');
assert.match(app, /a\.potKind === 'import' \? importAskFor\(a, ctx\.importVessels, q\?\.id\)/);
assert.match(app, /Choose which vessel you want for Vessel \$\{n\}\. Some items are prefilled based on your answers in the Import\. Click OK after you choose\./);
assert.match(app, /h\('p', \{ class: 'setupImpRow' \}, sel, ok\)/, 'OK beside the drop down');
// any page of a Hot Side vessel asks until every imported vessel is picked (2026-12-17)
{
  const b = { vesselCount: '3', v1Label: 'HLT' };
  assert.equal(importAskFor(b, list, 'v1Heat'), null, 'Vessel 1 is an imported vessel: not asked');
  assert.deepEqual(importAskFor(b, list, 'v2Size').left.map(v => v.label), ['Mash Tun', 'Boil Kettle'], 'any page of Vessel 2 asks');
  assert.deepEqual(importAskFor({ ...b, v2Label: 'My pot' }, list, 'v2Box').left.map(v => v.label), ['Mash Tun', 'Boil Kettle'], 'a typed Label is asked too');
  assert.equal(importAskFor({ ...b, v2Label: 'Mash Tun', v3Label: 'Boil Kettle' }, list, 'v3Use'), null, 'all picked: no more pop-ups');
  assert.equal(importAskFor({ vesselCount: '4', v1Label: 'HLT', v2Label: 'Mash Tun', v3Label: 'Boil Kettle' }, list, 'v4Use'), null, 'Vessel 4 not from the import: none left');
  assert.equal(importAskFor(b, list, 'v5Use'), null, 'only the vessels counted');
  assert.equal(importAskFor(b, list, 'vesselCount'), null, 'only vessel pages');
}
// no Close while the vessels left are no more than the imported vessels left (2026-12-19)
{
  assert.equal(importAskFor({ vesselCount: '3' }, list, 'v1Use').must, true, '3 vessels, 3 imported: no Close');
  assert.equal(importAskFor({ vesselCount: '3', v1Label: 'HLT' }, list, 'v2Use').must, true, '2 left, 2 imported left: no Close');
  assert.equal(importAskFor({ vesselCount: '4' }, list, 'v1Use').must, false, '4 vessels, 3 imported: Close');
  assert.equal(importAskFor({ vesselCount: '4', v1Label: 'My pot' }, list, 'v2Use').must, false, 'a typed Label can still be matched: 4 left, 3 imported: Close');
  assert.equal(importAskFor({ vesselCount: '4', v1Label: 'HLT' }, list, 'v2Use').must, false, '3 left, 2 imported left: Close');
  assert.equal(importAskFor({ vesselCount: '4', v1Label: 'HLT', v2Label: 'Pot' }, list, 'v3Use').must, false, 'Pot can still be matched: Close');
  assert.equal(importAskFor({ vesselCount: '3', v1Label: 'HLT', v3Label: 'Mash Tun' }, list, 'v2Use').must, true, 'last vessel, last imported vessel: no Close');
  assert.equal(importAskFor({ vesselCount: '2' }, list, 'v1Use').must, true, 'fewer vessels than imported: no Close');
}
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
// a vessel with no probe in the import starts on 4. Probe Type None (OakBarn Brewery, 2026-12-28: "The Boil Kettle had No Probe")
assert.deepEqual(importPickAnswers({ label: 'Boil Kettle', role: 'bk', heat: 'gasburner', probes: [] }, 1, {}).v1Box, { tempKind: 'none' });
assert.equal(importPickAnswers({ label: 'X', heat: 'gasburner' }, 1, {}).v1Box, undefined);      // its probes not known: nothing set
