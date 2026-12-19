// Quick Adjunct ticks on the Adjuncts tab (Rule 17.9; OakBarn Brewery, 2026-12-19: "Quick Add Whirlfloc or Irish Moss, Not Both and Add
// Yeast Nutrient at 15 Minutes to end of Boil like it was manually added. Not Mandatory, then show in the list like they were manually added")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { blankRecipe, QUICK_ADJUNCTS, quickAdjunctOn, setQuickAdjunct, COMMON_ADJUNCTS } from '../public/recipecalc.js';

const r = blankRecipe();
assert.deepEqual(QUICK_ADJUNCTS, ['Whirlfloc', 'Irish Moss', 'Yeast Nutrient']);
QUICK_ADJUNCTS.forEach(n => assert.equal(quickAdjunctOn(r, n), false, 'not mandatory: a new Recipe has none ticked'));
setQuickAdjunct(r, 'Whirlfloc', true);
const wf = r.ingredients.miscs[0];
const pick = COMMON_ADJUNCTS.find(a => a.name === 'Whirlfloc');
assert.deepEqual(wf, { ...pick, use: 'boil', time: 15, timeUnit: 'min', amount: null }, 'the same line Adjunct + adds, Boil Min 15');
assert.equal(quickAdjunctOn(r, 'Whirlfloc'), true);
setQuickAdjunct(r, 'Whirlfloc', true);
assert.equal(r.ingredients.miscs.length, 1, 'ticking again never adds a second line');
setQuickAdjunct(r, 'Irish Moss', true);
assert.equal(quickAdjunctOn(r, 'Whirlfloc'), false, 'Irish Moss takes Whirlfloc away: not both');
assert.equal(quickAdjunctOn(r, 'Irish Moss'), true);
setQuickAdjunct(r, 'Yeast Nutrient', true);
const yn = r.ingredients.miscs.find(m => m.name === 'Yeast Nutrient');
assert.equal(yn.time, 15, 'Yeast Nutrient at 15 minutes too'); assert.equal(yn.use, 'boil');
setQuickAdjunct(r, 'Whirlfloc', true);
assert.deepEqual(r.ingredients.miscs.map(m => m.name), ['Yeast Nutrient', 'Whirlfloc'], 'Whirlfloc takes Irish Moss away; Yeast Nutrient stays');
// a line typed or imported by hand counts: the tick shows it, and unticking takes it away
r.ingredients.miscs.push({ name: ' yeast nutrient ', amount: 1, unit: 'tsp', type: 'Other', use: 'boil', time: 10, timeUnit: 'min' });
setQuickAdjunct(r, 'Yeast Nutrient', false);
assert.deepEqual(r.ingredients.miscs.map(m => m.name), ['Whirlfloc'], 'unticking takes every line of that name away');
// a hand-changed line is kept as it is while ticked
r.ingredients.miscs[0].amount = 2; setQuickAdjunct(r, 'Whirlfloc', true);
assert.equal(r.ingredients.miscs[0].amount, 2);
// the ticks are on the Adjuncts tab, after Adjunct +
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(/class: 'rcQuickAdj'/.test(app) && /setQuickAdjunct\(rc, name, t\.checked\)/.test(app));
console.log('quick adjunct tests passed');
