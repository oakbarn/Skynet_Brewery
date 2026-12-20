// Chiller Material, Number of Plates and IP Fittings (Rule 19.10; OakBarn Brewery, 2026-12-20: "Get rid of Copper Coil and Immersion
// Material attribute: Stainless or Copper. CounterFlow Material attribute: Stainless or Copper or Hose and Copper. Plate Chiller attribute
// NumPlates (integer). All get Fitting IPs Types"; "I think we need to get rid of those" (the blank kinds))
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chillerKind, chillerMaterials, cleanNumPlates, platesFromType, ipFromStandard, fillChiller, fillChillers, chillerPortIp } from '../public/chillerkit.js';
import { cleanVessel } from '../public/templates.js';
import { ownerIpType, fitOwnedEnds, usedIpTypes } from '../public/iptype.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const store = fs.readFileSync(path.join(ROOT, 'lib', 'store.js'), 'utf8');
const tpl = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'vessel', n + '.json'), 'utf8'));

// which chiller
assert.equal(chillerKind({ vesselType: 'ccoil' }), 'immersion');
assert.equal(chillerKind({ vesselType: 'pchiller', vtype: 'Counterflow' }), 'counterflow');
assert.equal(chillerKind({ vesselType: 'pchiller', vtype: 'Brazed plate 30' }), 'plate');
assert.equal(chillerKind({ vesselType: 'herms' }), '');

// Material: Immersion Copper or Stainless; Counterflow also Hose and Copper; a Plate chiller none
assert.deepEqual(chillerMaterials({ vesselType: 'ccoil' }).map(c => c[1]), ['Copper', 'Stainless (SS)']);
assert.deepEqual(chillerMaterials({ vesselType: 'pchiller', vtype: 'Counterflow' }).map(c => c[1]), ['Copper', 'Stainless (SS)', 'Hose and Copper']);
assert.equal(chillerMaterials({ vesselType: 'pchiller', vtype: 'Brazed plate 20' }), null);
assert.match(app, /const MATERIAL_CHOICES = g => chillerMaterials\(g\) \|\| \[\['', 'As drawn'\], \['copper', 'Copper'\], \['ss', 'Stainless \(SS\)'\]\];/, 'a HERMS coil keeps its list');

// Number of Plates: a whole number
assert.equal(cleanNumPlates('29.6'), 30); assert.equal(cleanNumPlates(0), undefined); assert.equal(cleanNumPlates('x'), undefined);
assert.equal(platesFromType({ vtype: 'Brazed plate 40' }), 40); assert.equal(platesFromType({ vtype: 'Other' }), 30);

// IP Fittings from the old Connection Standards
assert.equal(ipFromStandard('NPT 1/2 MPT'), 'MPT1/2'); assert.equal(ipFromStandard('TC 1.5'), 'TC1.5'); assert.equal(ipFromStandard('NPT 3/4 FPT'), 'FPT3/4');
assert.equal(ipFromStandard({ type: 'MPT', size: 0.5 }), 'MPT1/2'); assert.equal(ipFromStandard('MM'), '');

// filling a saved chiller once
{
  const c = { kind: 'vessel', vesselType: 'ccoil', material: '', ports: { in: { installed: true, standard: 'TC 1.5' }, out: { installed: true }, in2: { installed: false } } };
  assert.ok(fillChiller(c));
  assert.equal(c.material, 'copper'); assert.equal(c.ports.in.ipType, 'TC1.5'); assert.equal(c.ports.out.ipType, 'MPT1/2'); assert.equal(c.ports.in2.ipType, undefined);
  assert.equal(fillChiller(c), false, 'once is enough');
  const p = { kind: 'vessel', vesselType: 'pchiller', vtype: 'Brazed plate 20', ports: {} };
  fillChiller(p); assert.equal(p.numPlates, 20); assert.equal(p.material, undefined);
}

// a pipe end on a chiller IP fits the chiller's IP Fitting by itself
{
  const ch = { id: 'c1', kind: 'vessel', vesselType: 'pchiller', vtype: 'Counterflow', ports: { wortIn: { installed: true, ipType: 'FPT1/2' } } };
  const ip = { id: 'i1', kind: 'ip', attachTo: 'c1', port: 'wortIn' };
  const pipe = { id: 'p1', kind: 'pipe', from: 'i1', to: 'x', ipTypeFrom: 'TC1.5', ipTypeTo: 'TC1.5' };
  const cfg = { graphics: [ch, ip, pipe], elements: [] };
  assert.equal(ownerIpType(cfg, 'i1'), 'FPT1/2');
  assert.equal(chillerPortIp(ch, 'wortIn'), 'FPT1/2');
  fitOwnedEnds(cfg); assert.equal(pipe.ipTypeFrom, 'MPT1/2');
  assert.ok(usedIpTypes(cfg).includes('FPT1/2'), 'stays in the dropdowns');
  assert.equal(fillChillers(cfg), 1);
}

// the Templates keep them
for (const n of ['Immersion_Chiller', 'Immersion_Chiller_Same_Side', 'Counterflow_Chiller', 'Counterflow_Chiller_Small', 'Copper_Counterflow_Chiller']) {
  const t = cleanVessel(tpl(n)); assert.equal(t.material, 'copper', n);
  for (const p of Object.values(t.ports)) if (p.installed) assert.equal(p.ipType, 'MPT1/2', n);
}
{ const t = cleanVessel(tpl('Plate_Chiller')); assert.equal(t.numPlates, 30); assert.equal(t.ports.wortIn.ipType, 'MPT1/2'); }
assert.equal(cleanVessel({ vesselType: 'vessel', material: 'copper' }).material, undefined, 'only chillers and HERMS coils');

// the dialogs: Number of Plates on a Plate chiller, an IP Fitting on every chiller IP (Tab and Template)
assert.match(app, /chillerKind\(it\) === 'plate' \? \[\['numPlates', 'Number of Plates', 'num'/);
assert.match(app, /chillerKind\(w\) === 'plate' \? \[\['numPlates', 'Number of Plates', 'num'/);
assert.match(app, /chillerKind\(it\) && d\.ip \? \[k \+ '_ipt', d\.name \+ ' IP Fitting', 'sel', ipChoices/);
assert.match(app, /chiller && d\.ip \? \[\[k \+ '_ipt', portTitle\(k, d\) \+ ' IP Fitting', 'sel', ipChoices/);
// saved Schemas: once
assert.match(store, /if \(!c\.chillerKitKept\) \{\n\s+if \(fillChillers\(c\)\) fitOwnedEnds\(c\);\n\s+c\.chillerKitKept = true; styled = true;/);
console.log('chillerkit ok');
