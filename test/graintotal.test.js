// Total Grain Weight and Total Fermentable Weight (Rule 17.8; OakBarn Brewery, 2026-12-19: "weight Box appears if total Grain Weight was
// ticked and Add Grains disappears"; "and grain weight cannot be zero"; "So Mandatory"; "Or fermentables the same and you can have
// fermentable with Grain weight zero or fermentables WITH ZERO IF YOU HAVE GRAIN NOT ZERO")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanRecipe } from '../lib/recipe.js';
import { blankRecipe, recipeTotals, calculateRecipe, expectedGravity, resizeRecipe, grainTotalOn, fermTotalOn, weightTotalProblem, RECIPE_FIELDS } from '../public/recipecalc.js';

const r = blankRecipe(); r.volumes.batchLiters = 20;
assert.equal(grainTotalOn(r), false, 'a new Recipe is not ticked');
assert.equal(weightTotalProblem(r), false, 'nothing ticked: no must');
r.grainTotalOnly = true;
assert.equal(weightTotalProblem(r), true, 'ticked with no weight and no fermentables: mandatory');
r.grainTotalKg = 0;
assert.equal(weightTotalProblem(r), true, 'ticked with 0 and no fermentables: cannot be zero');
// grain 0 is fine when the fermentables are not 0 (a line or the Total Fermentable Weight)
r.ingredients.fermentables.push({ name: 'DME', type: 'dry extract', kg: 1.5 });
assert.equal(weightTotalProblem(r), false, 'grain 0, fermentable line above 0');
r.ingredients.fermentables = [];
r.fermTotalOnly = true; r.fermTotalKg = 2;
assert.equal(weightTotalProblem(r), false, 'grain 0, Total Fermentable Weight above 0');
r.fermTotalKg = 0;
assert.equal(weightTotalProblem(r), true, 'both ticked, both 0');
r.grainTotalOnly = false;
assert.equal(weightTotalProblem(r), true, 'Total Fermentable Weight 0 and no grains');
r.ingredients.fermentables.push({ name: 'Pale', type: 'grain', kg: 4 });
assert.equal(weightTotalProblem(r), false, 'fermentables 0, grain line above 0');
r.ingredients.fermentables = []; r.fermTotalOnly = false; r.grainTotalOnly = true;
r.grainTotalKg = 5;
assert.equal(weightTotalProblem(r), false);
assert.equal(recipeTotals(r).grainKg, 5, 'the typed weight is the grain weight');
assert.equal(calculateRecipe(r).grainKg, 5, 'Calculate puts it in Grain Wt.');
assert.ok(calculateRecipe(r).strikeLiters > 0, 'and the strike water follows it');
assert.equal(expectedGravity(r, 72), null, 'no Expected Gravity from one weight');
r.fermTotalOnly = true; r.fermTotalKg = 1;
assert.equal(recipeTotals(r).grainKg, 5, 'a Total Fermentable Weight is not grain');
assert.equal(recipeTotals(r).fermentableKg, 6);
r.fermTotalOnly = false;
// unticked: the weight is kept but not used
r.grainTotalOnly = false;
assert.equal(recipeTotals(r).grainKg, 0);
r.grainTotalOnly = true;
// a Level with no Grain tab (Can Kit) is never stopped by the grain tick
assert.equal(weightTotalProblem({ ...r, level: 1, grainTotalKg: 0 }), false);
// resize: grain follows the Brew Length and the Efficiency, the fermentable weight the Brew Length only
r.fermTotalKg = 1;
resizeRecipe(r, 40, 72, 80);
assert.equal(r.grainTotalKg, 9); assert.equal(r.fermTotalKg, 2);
// kept through a save; a negative weight is not kept
const c = cleanRecipe({ ...r, fermTotalOnly: true });
assert.equal(c.grainTotalOnly, true); assert.equal(c.grainTotalKg, 9); assert.equal(c.fermTotalOnly, true); assert.equal(c.fermTotalKg, 2);
assert.equal(cleanRecipe({ grainTotalOnly: 'yes', grainTotalKg: -3 }).grainTotalOnly, false);
assert.equal(cleanRecipe({ grainTotalKg: -3, fermTotalKg: -1 }).grainTotalKg, null);
assert.equal(cleanRecipe({ fermTotalKg: -1 }).fermTotalKg, null);
// Skynet_Fields
const names = RECIPE_FIELDS.map(f => f[0]);
for (const f of ['skn_rcp_Grain_Total_Only', 'skn_rcp_Grain_Total_Typed', 'skn_rcp_Fermentable_Total_Only', 'skn_rcp_Fermentable_Total_Typed']) assert.ok(names.includes(f), f);
// the Grain and Fermentable tabs: tick, weight box, Add hidden while ticked, red while the must is broken, and the stop on Next/Calculate/Save
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /'or Total Grain Weight' : 'or Total Fermentable Weight'/);
assert.match(app, /op && !tot \? h\('button', \{ class: 'hopAdd'/, 'Add disappears while ticked');
assert.match(app, /classList\.toggle\('mustEmpty', weightTotalProblem\(rc\)\)/, 'red while the must is broken');
for (const at of ['if (rcWeightTotalStop(rc)) return;      // a Total Grain', 'if (rcWeightTotalStop(rc)) return false;', "const save = guard(async () => { if (rcWeightTotalStop(rcWork)) return;"])
  assert.ok(app.includes(at), at);
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md']) assert.match(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /Total Fermentable Weight/, f);
console.log('graintotal tests passed');
