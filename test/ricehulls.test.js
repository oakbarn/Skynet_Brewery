// Rice Hulls suggestion (Rule 17.31; OakBarn Brewery, 2026-12-27: "Stuck sparges are really a pain but easy to prevent"; "You could add it as
// a suggestion during the recipe"; "Rice Hulls help prevent "Stuck" mashes"): a mashed Recipe with a big share of wheat, rye, oats or flaked
// grain gets a plain suggestion and a button that adds a Rice Hulls Adjunct line for the mash. Nothing is added until it is pressed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { blankRecipe, riceHullSuggestion, riceHullLine, stickyGrain, RICE_HULL_SHARE, RICE_HULL_RATE, RICE_HULL_WHY, COMMON_ADJUNCTS } from '../public/recipecalc.js';

const LB = 0.45359237, g = (name, lb, type = 'grain') => ({ name, kg: lb * LB, type, yieldPct: 75, color: 3 });
const recipe = (grains, level = 4) => { const r = blankRecipe(); r.level = level; r.ingredients.fermentables = grains; return r; };
assert.equal(RICE_HULL_WHY, 'Rice Hulls help prevent "Stuck" mashes.', 'his own words');
assert.equal(RICE_HULL_SHARE, 15); assert.equal(RICE_HULL_RATE, 5);

// a typical Dry Irish Stout, 5 gal: 7 lb pale, 2.5 lb flaked barley, 1 lb roasted barley -> 24% flaked: suggested, 0.5 lb
const dry = recipe([g('Pale Malt (2 Row)', 7), g('Barley, Flaked', 2.5, 'adjunct'), g('Roasted Barley', 1)]);
const s = riceHullSuggestion(dry);
assert.equal(s.pct, 24); assert.deepEqual(s.names, ['Barley, Flaked'], 'roasted barley keeps its husk: not counted');
assert.deepEqual(riceHullLine(s.kg), { name: 'Rice Hulls', type: 'Other', use: 'mash', unit: 'lb', time: 0, timeUnit: 'min', amount: 0.5 });
assert.equal(riceHullLine(s.kg, true).amount, 250, 'Metric: 5% of 4.76 kg = 238 g -> 250 g');
// an Oatmeal Stout with 15% oats + flaked barley: suggested; with 9% oats: not (pros use 5-10% oats with no trouble)
assert.ok(riceHullSuggestion(recipe([g('Maris Otter', 8), g('Oats, Flaked', 1, 'adjunct'), g('Barley, Flaked', 0.75, 'adjunct'), g('Chocolate Malt', 0.75), g('Roasted Barley', 0.5)])));
assert.equal(riceHullSuggestion(recipe([g('Maris Otter', 8), g('Flaked Oats', 1), g('Chocolate Malt', 0.75), g('Roasted Barley', 0.5), g('Crystal 60', 0.5)])), null);
// a Hefeweizen (60% wheat): suggested; a Pale Ale: not
assert.equal(riceHullSuggestion(recipe([g('Pale Wheat Malt', 6), g('Pilsner', 4)])).pct, 60);
assert.equal(riceHullSuggestion(recipe([g('Pale Malt', 10), g('Crystal 40', 1)])), null);
// the words that count, and the ones that do not
for (const n of ['Rye Malt', 'Chocolate Rye', 'Golden Naked Oats', 'Torrified Wheat', 'Flaked Corn', 'Oatmeal', 'Weyermann Pale Wheat', 'Spelt Malt', 'Unmalted Wheat']) assert.ok(stickyGrain(g(n, 1)), n);
for (const n of ['Pale Malt', 'Roasted Barley', 'Munich', 'Rice Hulls', 'Black Patent']) assert.ok(!stickyGrain(g(n, 1)), n);
assert.ok(!stickyGrain(g('Wheat DME', 1, 'dry extract')), 'an extract is not mashed');
// a Rice Hulls line anywhere (Adjuncts or a grain line from a BeerSmith file): no suggestion
const has = recipe([g('Pale Wheat Malt', 6), g('Pilsner', 4)]); has.ingredients.miscs.push(riceHullLine(0.2));
assert.equal(riceHullSuggestion(has), null);
assert.equal(riceHullSuggestion(recipe([g('Pale Wheat Malt', 6), g('Pilsner', 4), g('Rice Hulls', 0.5)])), null);
// no mash, no suggestion: Extract Levels 1 and 2; Level 3 (partial mash) gets it
assert.equal(riceHullSuggestion(recipe([g('Pale Wheat Malt', 6), g('Pilsner', 4)], 2)), null);
assert.ok(riceHullSuggestion(recipe([g('Pale Wheat Malt', 2), g('Pilsner', 1)], 3)));
assert.equal(riceHullSuggestion(recipe([])), null, 'no grain lines');
assert.equal(riceHullLine(0.01).amount, 0.25, 'never below 1/4 lb'); assert.equal(riceHullLine(0.01, true).amount, 50, 'never below 50 g');
// Rice Hulls is on Adjunct + too, for the mash
assert.ok(COMMON_ADJUNCTS.some(a => a.name === 'Rice Hulls' && a.use === 'mash'));
// the suggestion is on the Grain and Fermentable tabs (rcFerms), with its button
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(/riceHullSuggestion\(rc\)/.test(app) && /class: 'rcRiceHulls'/.test(app) && /RICE_HULL_WHY/.test(app));
console.log('rice hulls tests passed');
