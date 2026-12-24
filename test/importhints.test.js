// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Import hints (2026-12-24): an imported item whose name hints at a part the Interview asks about only offers it (a line naming the item)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importHints, hintNames, hintLabel, isFloatItem } from '../public/importports.js';

const it = (key, name, type, more = {}) => ({ key, name, type, iface: 'BR', port: key, ...more });
const items = [
  it('1', 'HERMS Temp', 'temperature'),
  it('2', 'Sparge FM', 'flowMeter', { display: 'SPARGE FLOW' }),
  it('3', 'SPARGE FLOAT SW', 'digitalIn', { display: 'FLOAT SWITCH' }),
  it('4', 'Whirlpool Pump', 'digitalOut', { subtype: 'pump' }),
  it('5', 'RIMS Element', 'digitalOut', { subtype: 'element' }),
  it('6', 'Wort Chiller Valve', 'digitalOut', { subtype: 'valve' }),
  it('7', 'Chiller', 'digitalOut', { subtype: 'fermChiller', display: 'CHILLER' }),
  it('8', 'Glycol Chiller Pump', 'digitalOut'),
  it('9', 'ChillerTemp', 'temperature'),
  it('10', 'Old RIMS', 'digitalOut'),
  it('11', 'Ferm1 Sparge', 'digitalOut'),
];
const h = importHints({ items, roles: { 10: 'discard' } });
assert.deepEqual(h.herms, ['HERMS Temp']);
assert.deepEqual(h.sparge, ['Sparge FM (SPARGE FLOW)'], 'a float named Sparge is a float; a fermentation item gives no hint');
assert.deepEqual(h.float, ['SPARGE FLOAT SW (FLOAT SWITCH)']);
assert.deepEqual(h.whirlpool, ['Whirlpool Pump']);
assert.deepEqual(h.rims, ['RIMS Element'], 'a Discarded item gives none');
assert.deepEqual(h.chiller, ['Wort Chiller Valve'], 'a glycol chiller is not a wort chiller; a chiller probe is no chiller');
assert.equal(hintNames(['A']), 'A'); assert.equal(hintNames(['A', 'B']), 'A and B'); assert.equal(hintNames(['A', 'B', 'C']), 'A, B and C');
assert.equal(hintLabel({ name: 'HERMS Temp', display: 'HERMS Temp' }), 'HERMS Temp');
assert.ok(isFloatItem(items[2]) && !isFloatItem(items[1]));
assert.deepEqual(importHints(null), { herms: [], sparge: [], float: [], whirlpool: [], rims: [], chiller: [] });

// the Interview: a line beside its question, only while it is None; the Manifold Grid: RIMS and wort chiller lines while it has none
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /function ivHints\(a, v\)/);
for (const k of ['sparge', 'float1', 'tangential']) assert.ok(app.includes(`!on('${k}') ? [['_${k === 'float1' ? 'float' : k === 'tangential' ? 'whirlpool' : k}Hint'`), `${k}: shown only while it is None`);
assert.match(app, /impHints\.rims\.length && !hasCode\('RIMS'\)/);
assert.match(app, /impHints\.chiller\.length && !hasCode\('CH'\)/);
console.log('import hints ok');
