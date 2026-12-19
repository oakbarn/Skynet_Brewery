// Lighted Button Style (Rule 1.20, 2026-12-19): Button or Lamp only; the Brew Day Advance switch is a Lamp only Lighted Button in the
// samples, and a Schema saved before gets it once (lib/advancelamp.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { catchUpAdvanceLamp, toAdvanceLamp } from '../lib/advancelamp.js';
const app = fs.readFileSync('public/app.js', 'utf8'), css = fs.readFileSync('public/style.css', 'utf8');
assert.match(app, /const LIGHTED_STYLES = \[\['', 'Button'\], \['lamp', 'Lamp only'\]\]/, 'the two Styles');
assert.match(app, /bs === 'lighted' \? \[\['lightedStyle', 'Button Style', 'sel', LIGHTED_STYLES/, 'a Button Style list on the Lighted Button');
// Rule 1.20 changed 2026-12-19: a Switch, Slider, Checkbox or Lighted Button changes its Style at any time (Push, Pulse, LED stay fixed)
assert.match(app, /const SWITCH_STYLES = \[\['', 'Switch'\], \.\.\.SWITCH_LOOKS\.map\(k => \[k, boolStyleName\(k\)\]\)\]/, 'the four Styles');
assert.match(app, /type === 'switch' \? \[\['boolStyle', 'Style', 'sel', SWITCH_STYLES, true/, 'a Style list on every Switch, redrawn when picked');
assert.match(app, /bst === 'lighted' && e\.lightedStyle === 'lamp'\) n\.classList\.add\('lampOnly'\)/, 'Lamp only is drawn');
assert.match(app, /key === 'lightedStyle'\) input\.addEventListener\('change'/, 'Lamp only turns the Label off');
assert.match(css, /\.el\.bs-lighted\.lampOnly, #ws \.el\.bs-lighted\.lampOnly \{ background: transparent !important; border-color: transparent !important/, 'no box');
assert.match(css, /\.el\.bs-lighted\.lampOnly \.vl \{ display: none; \}/, 'no ON / OFF words');
// the samples
for (const f of ['samples/configs/three-vessel-one-pump/config.json', 'sample_schemas/brewzilla-3/config.json', 'config/brewery.json']) {
  const a = JSON.parse(fs.readFileSync(f, 'utf8')).elements.find(e => e.name === 'wgt_SW_Advance_BH');
  assert.ok(a, `${f}: the Advance keeps its name`);
  assert.equal(a.type, 'switch'); assert.equal(a.boolStyle, 'lighted'); assert.equal(a.lightedStyle, 'lamp'); assert.equal(a.hideName, true);
  assert.deepEqual([a.w, a.h], [60, 60], `${f}: a 60 x 60 lamp`);
}
// the looper and the Brew Day still find it
assert.match(fs.readFileSync('processes/looper_Advance_Switch.txt', 'utf8'), /if wgt_SW_Advance_BH == true/);
// a Schema saved before: changed once, centered where the switch was; one the brewer changed is left alone
const old = () => ({ workspace: 'Brew House', name: 'wgt_SW_Advance_BH', type: 'switch', x: 390, y: 148, w: 130, h: 60, label: 'Advance', onText: 'GO', offText: '▶ CLICK', look: 'button', background: '2', visibility: 'hidden', layer: 89 });
let writes = 0;
const store = { config: { elements: [old(), { ...old(), name: 'wgt_SW_Advance_XX', label: 'Next' }] }, writeConfig: () => { writes++; } };
assert.deepEqual(catchUpAdvanceLamp(store), ['wgt_SW_Advance_BH']);
const a = store.config.elements[0];
assert.deepEqual([a.x, a.y, a.w, a.h, a.boolStyle, a.lightedStyle, a.hideName, a.look, a.visibility, a.layer], [425, 148, 60, 60, 'lighted', 'lamp', true, undefined, 'hidden', 89]);
assert.equal(store.config.elements[1].boolStyle, undefined, 'a changed one is left alone');
assert.equal(writes, 1);
assert.deepEqual(catchUpAdvanceLamp(store), [], 'only once'); assert.equal(writes, 1);
assert.equal(toAdvanceLamp({ x: 0, y: 0 }).w, 60);
assert.match(fs.readFileSync('server.js', 'utf8'), /catchUpAdvanceLamp\(store\)/, 'run on Brain start and load');
console.log('advancelamp ok');
