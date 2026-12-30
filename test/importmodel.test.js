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
// Skynet Control? from the import (OakBarn Brewery, 2026-12-17, his 4.17 picture: "This should have been known that it is NOT skynet
// control from the importer"): ticked only when the vessel's heater (or Igniter) is on a Port
{
  const { importPickAnswers } = await import('../public/setupinterview.js');
  assert.equal(v[0].skynet, true, 'HLT burner on a Port: Skynet Control');
  assert.equal(v[1].skynet, false, 'Mash Tun gas burner with nothing on a Port: run by hand');
  assert.equal(v[2].skynet, undefined, 'Not Heated: no Skynet Control question');
  assert.equal(v[3].skynet, undefined, 'a fermentor keeps its own');
  assert.equal(importPickAnswers(v[1], 3).v3Skynet, false);
  assert.equal(importPickAnswers(v[0], 1).v1Skynet, true);
  assert.equal(importPickAnswers(v[2], 2).v2Skynet, undefined);
  const page = pageVessels([{ name: 'Kettle', side: 'hot', details: { heat: 'element', heaters: [{ id: 'k1', label: 'Kettle Element' }] } }], []);
  assert.equal(page[0].skynet, true, 'a heater picked on the Vessels page counts');
  const lit = pageVessels([{ name: 'BK', side: 'hot', details: { heat: 'gas' } }], [{ label: 'BK', heaters: [], igniters: [{ key: 'i1', name: 'BK Igniter' }] }]);
  assert.equal(lit[0].skynet, true, 'an Igniter on a Port counts');
  console.log('import Skynet Control tests passed');
}
// How is Vessel n heated? for a vessel from the import: a blue pop-up with ✔ Acknowledge on Skynet Control (OakBarn Brewery, 2026-12-18)
{
  const { importSkyAsk } = await import('../public/setupinterview.js');
  const a = { vesselCount: '3', v1Label: 'HLT', v2Label: 'Mash Tun', v3Label: 'Boil Kettle' };
  const s1 = importSkyAsk(a, v, 'v1Heat');
  assert.equal(s1.text, 'Vessel 1 (HLT): tick Skynet Control? if the Interface will control it. Leave it unticked for Manual Control.');
  assert.match(s1.paras[0], /heater on a Port, so Skynet Control\? starts ticked/);
  assert.match(importSkyAsk(a, v, 'v2Heat').paras[0], /^The import guessed that Mash Tun is heated by a Burner, but found no controls for it on a Port \(no gas valve and no Igniter\)\. So it is total Manual Control and Skynet Control\? starts unticked\.$/);
  assert.deepEqual(importSkyAsk(a, v, 'v2Heat').paras.slice(1), ['The Brewery Gas Burner is a Manual control on the Tab. You turn it on and off by hand.',
    'When a Process needs it, a pop-up asks you to set it, and waits for your Done. Skynet can not watch it for you.'], 'Manual explained as the unticked pop-up does');
  assert.equal(s1.paras.length, 2, 'ticked: no Manual words');
  assert.equal(s1.tick, true);
  assert.match(s1.paras[1], /^This means that Skynet can control the HLT (Burner|Electric Element) by a Process \(script\)\.$/, 'the kind of control named');
  assert.equal(importSkyAsk(a, v, 'v2Heat').tick, false);
  assert.equal(importSkyAsk(a, v, 'v3Heat'), null, 'Not Heated: no Skynet Control question');
  assert.equal(importSkyAsk(a, v, 'v1Use'), null, 'only on How is Vessel n heated?');
  assert.equal(importSkyAsk({ ...a, v1Label: 'My pot' }, v, 'v1Heat'), null, 'a vessel not from the import');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /setupPop\('blue', pop\.text, \[\['✔ Acknowledge', true, 'primary'\]\], \{ paras: skyTickParas\(pop\) \}\)/);      // asked once per vessel since 2026-12-29 (skyAck)
  assert.match(app, /skyAck\(skyId, sky\)/);
  console.log('import Skynet Control pop-up tests passed');
}
// 10B. Igniter Hand Lit (No Safety) (OakBarn Brewery, 2026-12-18): a choice of its own, no Igniter row; a burner the Scripts say is lit by
// hand starts on it
{
  const S = await import('../public/setupinterview.js');
  const { POT_IGNITER } = await import('../public/vesselpot.js');
  assert.deepEqual(POT_IGNITER.at(-1), ['hand', 'Hand Lit (No Safety)']);
  const a = { vesselCount: '1', v1Label: 'BK', v1Use: 'bk', v1Heat: 'gasburner', v1Skynet: true };
  for (const ig of ['hand', 'pilot']) assert.ok(!S.deviceList({ ...a, v1Box: { igniter: ig } }).some(x => x.t === 'v1' && x.k === 'igniter'), ig + ': no Igniter row');
  const hl = pageVessels([{ name: 'BK', side: 'hot', details: { heat: 'gas', handLit: true } }], []);
  assert.equal(hl[0].handLit, true);
  const c = S.importPickAnswers(hl[0], 2, { v2Box: { outlet: 'low' } });
  assert.equal(c.v2Box.igniter, 'hand'); assert.equal(c.v2Box.outlet, 'low');
  assert.equal(S.vesselBoxClean({ igniter: 'hand' })?.igniter ?? 'hand', 'hand');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(!/\['hand', /.test(app.match(/const IGNITER_TYPES = \[[^\n]*/)[0]), 'no Igniter Device of that Type (Rule 6.49: only Electronic and Pilot pictures)');
  console.log('Hand Lit tests passed');
}
// How is Fermentor n cooled? for an imported fermentor (OakBarn Brewery, 2026-12-18, his 4.25 picture): a Heat and a Cool on one probe
// (a Fermentor Control of the import) = Dead Band under Skynet Control, by fixed rules (no AI); a blue pop-up with ✔ Acknowledge
{
  const { fermControls } = await import('../public/importports.js');
  const { fermentorNumbers } = await import('../public/importer/connect.js');
  const S = await import('../public/setupinterview.js');
  const els = [{ name: 'p1', type: 'temperature', bru: { name: 'Ferm1TempProbe' } }, { name: 'h1', type: 'digitalOut', bru: { name: 'Ferm1Heat' } }, { name: 'c1', type: 'digitalOut', bru: { name: 'Ferm1Cool' } },
    { name: 'F1', type: 'fermentor', input: 'p1', heat: 'h1', cool: 'c1' }];
  const rows = pageVessels([{ name: 'Fermenter 1', side: 'cold', details: {} }, { name: 'Fermenter 2', side: 'cold', details: {} }], []);
  fermControls(rows, els, fermentorNumbers);
  assert.deepEqual([rows[0].deadband, rows[0].skynet, rows[1].deadband, rows[1].skynet], [true, true, undefined, undefined], 'Ferm1 Heat + Cool on one probe: Fermenter 1 is Dead Band');
  const one = pageVessels([{ name: 'Fermenter', side: 'cold', details: {} }], []); fermControls(one, els, fermentorNumbers);
  assert.equal(one[0].deadband, true, 'one fermentor: its control');
  const els2 = els.map(e => ({ ...e, bru: e.bru && { name: e.bru.name.replace('Ferm1', 'Ferm') } })), two = pageVessels([{ name: 'Fermenter 1', side: 'cold', details: {} }, { name: 'Fermenter 2', side: 'cold', details: {} }], []);
  fermControls(two, els2, fermentorNumbers);
  assert.deepEqual(two.map(v => !!v.deadband), [true, false], 'a control with no number: the first fermentor left, by order');
  const els3 = els.map(e => ({ ...e, bru: e.bru && { name: e.bru.name.replace('Ferm1', 'Ferm2') } })), three = pageVessels([{ name: 'Fermenter 1', side: 'cold', details: {} }, { name: 'Fermenter 2', side: 'cold', details: {} }], []);
  fermControls(three, els3, fermentorNumbers);
  assert.deepEqual(three.map(v => !!v.deadband), [false, true], 'Ferm2 Heat + Cool: Fermenter 2');
  const a = { fermentorCount: '2', f1Cool: 'glycoljacket' };
  const f1 = S.importFermAsk(a, rows, 'f1Cool');
  assert.deepEqual(f1.fill, { f1Skynet: true, f1ChMethod: 'deadband' });
  assert.equal(f1.text, 'Fermentor 1 (Fermenter 1): tick Skynet Control? if the Interface will control it. Leave it unticked for Manual Control.');
  assert.ok(f1.paras.some(p => /Method of Control starts on Dead Band/.test(p)));
  assert.equal(f1.paras.at(-1), S.DEAD_BAND_WORDS, 'Dead Band explained');
  assert.ok(f1.paras.includes('This means that Skynet can control the Fermenter 1 Glycol Jacket by a Process (script).'), 'fermentor: its cooling named');
  assert.equal(S.skyMeans('HLT Burner', 'Burner'), 'This means that Skynet can control the HLT Burner by a Process (script).', 'no Burner Burner');
  assert.equal(S.skyMeans('Big Mac', 'Electric Element'), 'This means that Skynet can control the Big Mac Electric Element by a Process (script).');
  assert.deepEqual(S.importFermAsk(a, rows, 'f2Cool').fill, {}, 'nothing found: nothing set');
  // a Fermentation Chamber found on a Port runs on the fermentor's own probe (Chamber Temperature None), unless it has an answer
  assert.deepEqual(S.importFermAsk({ ...a, f1Cool: 'chamber' }, rows, 'f1Cool').fill, { f1Skynet: true, f1ChMethod: 'deadband', f1ChTemp: 'none' });
  assert.deepEqual(S.importFermAsk({ ...a, f1Cool: 'chamber', f1ChTemp: 'PT100' }, rows, 'f1Cool').fill, { f1Skynet: true, f1ChMethod: 'deadband' });
  assert.equal(S.importFermAsk(a, rows, 'f3Cool'), null);
  assert.equal(S.importFermAsk(a, rows, 'f1Type'), null);
  const man = S.importFermAsk(a, [{ label: 'FV', role: 'fv', heat: 'fermentor', skynet: false }], 'f1Cool');
  assert.ok(man.paras.some(p => /Glycol Jacket is a Manual control/.test(p)), 'Manual explained');
  const imp = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(imp, /fermControls\(out\.vessels, out\.schema\.elements, fermentorNumbers\)/);
  console.log('import fermentor Dead Band tests passed');
}

// 2026-12-29: the vessels' words name the file too
assert.match(importVesselWords([{ label: 'Big Mac', role: 'hlt', heat: 'element' }], 'OakBarn_2026.brucfg'), /^Your OakBarn_2026\.brucfg import found 1 vessel/);
console.log('import model: file name after Your ok');
