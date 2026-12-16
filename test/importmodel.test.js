// Number of Hot Side Vessels after a .brucfg import (2026-12-15): the Importer's Vessels page rows are the file's vessels (a Not Heated
// Boil Kettle counted), the words under the box name them and say the number is the total for the Tab; no Model vessels button
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pageVessels } from '../public/importports.js';
import { importHotVessels, importVesselWords } from '../public/setupinterview.js';
const rows = [
  { key: 'V1', name: 'HLT', side: 'hot', details: { use: 'hlt', heat: 'gas' } },
  { key: 'V2', name: 'Mash Tun', side: 'hot', details: { use: 'mlt', heat: 'gas' } },
  { key: 'V3', name: 'Boil Kettle', side: 'hot', details: { use: 'bk', heat: 'none' } },
  { key: 'V4', name: 'Fermenter', side: 'cold', details: {} }];
const guessed = [{ label: 'HLT', role: 'hlt', heat: 'gasburner', heaters: [{ key: 'h1', name: 'HLT Burner' }], probes: [] }];
const v = pageVessels(rows, guessed);
assert.equal(v.length, 4);
assert.deepEqual(v.map(x => x.heat), ['gasburner', 'gasburner', 'none', 'fermentor']);
assert.deepEqual(v.map(x => x.role), ['hlt', 'mlt', 'bk', 'fv']);
assert.deepEqual(v[0].heaters, [{ key: 'h1', name: 'HLT Burner' }]);
assert.deepEqual(importHotVessels(v).map(x => x.label), ['HLT', 'Mash Tun', 'Boil Kettle']);
assert.equal(importVesselWords(v), 'Your .brucfg import found 3 vessels: HLT, Mash Tun and Boil Kettle. You can also create more vessels. '
  + 'The number above is the total number of Hot Side vessels to put on the Tab, the imported ones included.');
// a name that is not its use still says the use
assert.match(importVesselWords([{ label: 'Big Mac', role: 'hlt', heat: 'element' }]), /found 1 vessel: Big Mac \(HLT\)\./);
// the Importer writes the page rows; the button is gone and Next adds nothing
const imp = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
assert.match(imp, /out\.vessels = pageVessels\(cn\.parts\.vessels, out\.vessels, converted\.conv\.units\)/);
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(!app.includes('ivModelVessels') && !app.includes('modelImport'));
// the pages use the width: the import words and the Plan page words full width, 4.1/5.1 lists side by side
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.match(css, /\.setupDlg \.setupTailText, \.setupDlg \.setupImportFound \{ max-width: none; \}/);
assert.match(css, /\.setupDlg \.setupAskCols \{ display: grid; grid-template-columns: repeat\(3/);
assert.match(app, /h\('div', \{ class: 'setupAskCols' \}/);
console.log('importmodel ok');
