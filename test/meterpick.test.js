// A Flow Meter fitting whose Flow meter Device is picked by hand in its Properties joins it like a built one (OakBarn Brewery, 2026-12-25:
// "The Flow meter graphic is fine but the extra qt/min is not"): the fitting shows its Label and no reading of its own, and any reading it
// does show follows ☰ Menu > Settings > Units (Rule 2.59). Fails if the hand pick goes back to the extra reading, or to the Device's own units.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = name => { const i = src.indexOf(`function ${name}(`); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const METERS = ['flowMeter', 'flowMeterTemp'];
const make = new Function('METERS', `${fn('meterBeside')}\n${fn('meterPickedBeside')}\nreturn meterPickedBeside;`);
const meterPickedBeside = make(METERS);
const dev = (ws = 'Brew House') => ({ name: 'BM_20_FLOW@FlowM_Wort~flow_BH', type: 'flowMeter', workspace: ws });
const fit = () => ({ fittings: [{ kind: 'flowMeter', meter: 'BM_20_FLOW@FlowM_Wort~flow_BH' }] });
test('a Device picked by hand on the same Tab: the fitting shows its Label, the Device keeps the reading', () => {
  const e = dev(), work = fit();
  meterPickedBeside(work, { workspace: 'Brew House' }, { elements: [e] });
  assert.equal(work.fmBeside, true); assert.equal(work.labelVisible, true); assert.equal(e.meterFit, true);
});
test('a Device on another Tab, or none picked: nothing changes', () => {
  const e = dev('Water'), work = fit();
  meterPickedBeside(work, { workspace: 'Brew House' }, { elements: [e] });
  assert.equal(work.fmBeside, undefined); assert.equal(e.meterFit, undefined);
  const w2 = { fittings: [{ kind: 'flowMeter' }] }; meterPickedBeside(w2, { workspace: 'Brew House' }, { elements: [dev()] });
  assert.equal(w2.fmBeside, undefined);
});
test('the fitting Properties Save calls it, right after the fittings are read', () => {
  assert.match(src, /fitFromFields\(work\);\s*\n\s*meterPickedBeside\(work, item, draft\);/);
});
test('the fitting reading is in the Units, never the Device\'s own units', () => {
  const m = fn('meterText');
  assert.match(m, /qtyTxt\(e, v\.rate \?\? 0, \(e\.units \|\| 'gal'\) \+ '\/min'\)/);
  assert.match(m, /qtyTxt\(e, v\.total \?\? 0, e\.units \|\| 'gal'\)/);
  assert.doesNotMatch(m, /fmtVal\(e, v\.rate/);
});
