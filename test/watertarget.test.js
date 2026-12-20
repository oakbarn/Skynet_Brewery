// Target water on the Waters tab (Rule 17.28; OakBarn Brewery, 2026-12-19: "a way to choose a Template or just do it here (and a possible
// way to save as a Template for future use)"; "Water not mandatory")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanRecipe } from '../lib/recipe.js';
import { SKYNET_PROFILES } from '../lib/profiles.js';
import { targetWater, targetFieldValues, WATER_TARGET_FIELDS, WATER_OWN, recipeField, blankRecipe } from '../public/recipecalc.js';
import { recipeValues } from '../lib/brewprocess.js';

const list = SKYNET_PROFILES.water;
// Tap Water is the start (OakBarn Brewery, 2026-12-20: "Tap Water becomes 11 and the default")
assert.equal(blankRecipe().waterTarget, '');
const tap = { id: 'tap-water', tap: true, ca: 40, so4: 30, cl: 15 };
assert.equal(targetWater(blankRecipe(), [tap, ...list]).ca, 40);
assert.equal(targetWater(blankRecipe(), list), null, 'no Tap Water profile: no Target');
assert.ok(Object.values(targetFieldValues(null)).every(v => v === 0));
// a Template
const hoppy = targetWater({ waterTarget: 'skynet-hoppy' }, list);
assert.equal(hoppy.so4, 250); assert.equal(hoppy.cl, 50); assert.equal(hoppy.so4cl, 5);
// the Recipe's own numbers, kept by the Recipe
const r = cleanRecipe({ name: 'Test', waterTarget: WATER_OWN, targetWater: { ca: 80, so4: 150, cl: 75, mg: 'x', na: -3 } });
assert.equal(r.waterTarget, 'own');
assert.deepEqual(r.targetWater, { ca: 80, mg: 0, na: 0, so4: 150, cl: 75, hco3: 0 });
assert.equal(targetWater(r, list).so4cl, 2);
// an unknown profile id = no Target
assert.equal(targetWater({ waterTarget: 'gone' }, list), null);
// Skynet_Fields
for (const [k] of WATER_TARGET_FIELDS) assert.ok(recipeField(k), k);
assert.ok(recipeField('skn_rcp_Water_Target'));
const v = recipeValues({ recipe: r, brewDefaults: {} }, { water: list });
assert.equal(v.skn_rcp_Target_SO4, 150); assert.equal(v.skn_rcp_Target_SO4_Cl, 2); assert.equal(v.skn_rcp_Water_Target, 'own');
const none = recipeValues({ recipe: cleanRecipe({ name: 'N' }), brewDefaults: {} }, { water: list });
assert.equal(none.skn_rcp_Target_Ca, 0); assert.equal(none.skn_rcp_Water_Target, '');
const noneTap = recipeValues({ recipe: cleanRecipe({ name: 'N' }), brewDefaults: {} }, { water: [tap, ...list] });
assert.equal(noneTap.skn_rcp_Target_Ca, 40, 'none picked: Tap Water');
// Help says it, in English and French
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md']) {
  const t = fs.readFileSync(f, 'utf8');
  for (const w of ['Target water', 'Save as Template', 'Copy into this Recipe', 'skn_rcp_Target_SO4_Cl']) assert.ok(t.includes(w), `${f}: ${w}`);
}
console.log('watertarget ok');
