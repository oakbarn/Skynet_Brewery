// Resize a Recipe to the equipment on the Schema (Rule 17.26): node --no-warnings test/resize.test.js
// OakBarn Brewery, 2026-12-15: "Resize to equipment on Schema so that the recipe can be resized up or down";
// "So if ticked, it would need the gallons (or litres) of the new recipe".
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resizeRecipe, expectedGravity, tinsethIbu, calculateRecipe } from '../public/recipecalc.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = 3.78541;
const beer = () => ({ name: 'Pale', og: 1.05, boilTime: 60, volumes: { batchLiters: 5 * G, boilLiters: 6.5 * G },
  ingredients: {
    fermentables: [{ name: '2-Row', type: 'grain', kg: 4.5, yieldPct: 80 }, { name: 'Flaked Oats', type: 'adjunct', kg: 0.5, yieldPct: 70 }, { name: 'DME', type: 'dry extract', kg: 0.5, yieldPct: 95 }],
    hops: [{ name: 'Cascade', alpha: 6, alphaActual: 6, kg: 0.028, use: 'boil', time: 60 }, { name: 'Citra', alpha: 12, alphaActual: 12, kg: 0.028, use: 'dry hop', time: 0 }],
    yeasts: [{ name: 'US-05', amount: 1, unit: 'Packs', starterL: null }, { name: 'Slurry', amount: 100, unit: 'ml', starterL: 1 }],
    miscs: [{ name: 'Whirlfloc', amount: 1, unit: 'tablet' }, { name: 'Gypsum', amount: 5, unit: 'g' }],
    waters: [{ name: 'Tap', liters: 30 }],
  } });

// up: 5 gal to 10 gal on the same equipment (72 %)
let r = beer(); const og0 = expectedGravity(r, 72), ibu0 = tinsethIbu(r);
let got = resizeRecipe(r, 10 * G, 72, 72);
assert.deepEqual(got, { factor: 2, grainFactor: 2 });
assert.equal(r.volumes.batchLiters.toFixed(2), (10 * G).toFixed(2));
assert.equal(r.ingredients.fermentables[0].kg, 9); assert.equal(r.ingredients.fermentables[2].kg, 1);
assert.equal(r.ingredients.hops[0].kg, 0.056); assert.equal(r.ingredients.hops[1].kg, 0.056, 'dry hops scale too');
assert.equal(r.ingredients.yeasts[0].amount, 2, '1 pack x 2 = 2 packs'); assert.equal(r.ingredients.yeasts[1].amount, 200); assert.equal(r.ingredients.yeasts[1].starterL, 2);
assert.equal(r.ingredients.miscs[0].amount, 2); assert.equal(r.ingredients.miscs[1].amount, 10); assert.equal(r.ingredients.waters[0].liters, 60);
assert.equal(r.volumes.boilLiters.toFixed(2), (11.5 * G).toFixed(2), 'PreBoil keeps its 1.5 gal over the Brew Length');
assert.equal(expectedGravity(r, 72), og0, 'same Expected Gravity'); assert.equal(tinsethIbu(r), ibu0, 'same IBU');

// down: 5 gal to 2.5 gal: 1 pack stays 1, 1 tablet goes to a half
r = beer(); resizeRecipe(r, 2.5 * G, 72, 72);
assert.equal(r.ingredients.yeasts[0].amount, 1); assert.equal(r.ingredients.miscs[0].amount, 0.5); assert.equal(r.ingredients.fermentables[0].kg, 2.25);
assert.equal(expectedGravity(r, 72), og0); assert.equal(tinsethIbu(r), ibu0);

// another equipment: same 5 gal, a 72 % Tab to an 80 % Tab: less grain and adjunct, the same extract, same gravity
r = beer(); got = resizeRecipe(r, 5 * G, 72, 80);
assert.equal(got.factor, 1); assert.equal(got.grainFactor, 0.9);
assert.equal(r.ingredients.fermentables[0].kg, 4.05); assert.equal(r.ingredients.fermentables[1].kg, 0.45); assert.equal(r.ingredients.fermentables[2].kg, 0.5);
assert.equal(expectedGravity(r, 80), og0, 'same Expected Gravity on the new equipment');
// bigger and onto the Big Vessel (65 %) at once
r = beer(); resizeRecipe(r, 20 * G, 72, 65);
assert.equal(expectedGravity(r, 65), og0); assert.equal(tinsethIbu(r), ibu0);
// a Tab with no Efficiency: grains only follow the volume
r = beer(); got = resizeRecipe(r, 10 * G, 72, null); assert.equal(got.grainFactor, 2);
// nothing to work from
assert.equal(resizeRecipe({ volumes: {}, ingredients: {} }, 20, 72, 72), null);
assert.equal(resizeRecipe(beer(), 0, 72, 72), null);
// the Calculate numbers that follow (strike from the grain weight)
r = beer(); const s0 = calculateRecipe(r).strikeLiters; resizeRecipe(r, 10 * G); assert.equal(calculateRecipe(r).strikeLiters.toFixed(1), (s0 * 2).toFixed(1));

// the Recipe tab has the Resize tick in the Brew Length box, and it resizes on a new Brew Length or a new Brew on Tab
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
assert.ok(app.includes('rcBrewLengthBox(rc, u, vol, V, changed)') && app.includes("'Resize'") && app.includes('rcResizeTo(rc, nl, null, null, changed)'));
assert.ok(app.includes('rcResizeTo(rc, +rc.volumes.batchLiters, fromEff, rcEff(rc), changed)'));
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md'].map(x => path.join(ROOT, x))) assert.ok(/Resize/.test(fs.readFileSync(f, 'utf8')), f);
console.log('resize tests passed');
// tablets, packs and items show to the nearest half on the Drops tab and the alerts, any letter case (2026-12-17)
{ const { miscShow } = await import('../public/recipecalc.js'); const a = (await import('node:assert/strict')).default; a.deepEqual(miscShow(1.364, 'Items'), [1.5, 'Items']); a.deepEqual(miscShow(0.2, 'tablet'), [0.5, 'tablet']); }
