// Saved Recipes that come with a sample: node --no-warnings test/samplerecipes.test.js
// OakBarn Brewery, 2026-12-28: "Make this a sample saved Recipe in the 3 Vessel Sample" (his own OakBarn's Brumalt Hefeweizen Ale, both 3 Vessel samples)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { addSampleRecipes, sampleRecipeFiles } from '../lib/samplerecipes.js';
import { RecipeStore, readBeerXmlRecipe, cleanRecipe } from '../lib/recipe.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = [path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')];
const NAME = "OakBarn's Brumalt Hefeweizen Ale";

// both 3 Vessel samples have it, the same Recipe
for (const id of ['three-vessel-one-pump', 'three-vessel-two-pump']) {
  const list = sampleRecipeFiles(SAMPLES, id);
  assert.deepEqual(list.map(r => r.name), [NAME], id);
  const r = list[0];
  // it reads back as a saved Recipe unchanged (nothing lost by cleanRecipe)
  assert.deepEqual(JSON.parse(JSON.stringify(cleanRecipe(r))), r, `${id}: a clean Recipe`);
  // the typing slips in the file are corrected (OakBarn Brewery, 2026-12-29: "yes both are correct")
  assert.equal(r.ingredients.yeasts[0].name, 'Omega Hefeweizen Ale 1');
  assert.ok(Math.abs(r.ingredients.yeasts[0].maxTempC - 23.89) < 0.01, 'yeast max 75 F');
  assert.deepEqual([r.ingredients.yeasts[0].amount, r.ingredients.yeasts[0].unit], [1, 'Packs']);
  assert.ok(Math.abs(r.waterToGrain - 2.608) < 0.001, '1.25 qt/lb');
  assert.ok(r.strikeLiters > 10 && r.strikeLiters < 11, 'about 10.6 qt of strike water (8.5 lb at 1.25 qt/lb), not 580');
  assert.ok(r.strikeTempC > 73 && r.strikeTempC < 74.5, 'strike about 164.7 F for 152 F');
  assert.ok(r.mash.steps[0].infuseL < 13);      // 1.25 qt/lb x 8.5 lb + 0.5 gal dead space
  assert.ok(Math.abs(r.ingredients.fermentables[2].kg - 0.1134) < 0.001, 'Brumalt 4 oz (OakBarn Brewery, 2026-12-29)');
  assert.deepEqual([r.og, r.fg], [1.046, 1.012]);
  assert.deepEqual(r.ingredients.fermentables.map(f => f.name), ['Pale Malt (2 Row) US', 'White Wheat Malt', 'Brumalt', 'Vienna Malt']);
  assert.ok(r.ingredients.fermentables.every(f => !f.notes) && !r.notes, 'no BeerSmith notes in the public file');
  assert.equal(r.level, 4); assert.equal(r.boilTime, 90); assert.equal(r.spargeType, 'batch');
  assert.equal(r.brewer, 'OakBarn Brewery');
  assert.ok(!JSON.stringify(r).includes('Fritz'));
  assert.ok(r.volumes.batchLiters <= 18.93 + 0.01, 'fits the sample Brew House (5 gal)');
}
assert.deepEqual(sampleRecipeFiles(SAMPLES, 'brewzilla-3'), []);
assert.deepEqual(sampleRecipeFiles(SAMPLES, null), []);

// put in the library once; never over a saved Recipe of the same name; not put back after the brewer deletes it
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'srcp'));
  const recipes = new RecipeStore(path.join(d, 'recipes'));
  let writes = 0;
  const store = { config: { sample: 'three-vessel-two-pump' }, writeConfig() { writes++; } };
  assert.deepEqual(addSampleRecipes(SAMPLES, store, recipes), [NAME]);
  assert.equal(recipes.list().length, 1); assert.equal(recipes.list()[0].name, NAME);
  assert.deepEqual(store.config.sampleRecipes, [NAME]); assert.equal(writes, 1);
  assert.deepEqual(addSampleRecipes(SAMPLES, store, recipes), []); assert.equal(writes, 1);
  recipes.remove(recipes.list()[0].id);
  assert.deepEqual(addSampleRecipes(SAMPLES, store, recipes), [], 'a deleted sample Recipe stays deleted');
  assert.equal(recipes.list().length, 0);
  // another Schema from the sample: a brewer's own Recipe of the same name is kept as it is
  recipes.save({ name: NAME, notes: 'mine' });
  const other = { config: { sample: 'three-vessel-one-pump' }, writeConfig() { } };
  assert.deepEqual(addSampleRecipes(SAMPLES, other, recipes), []);
  assert.equal(recipes.get(recipes.list()[0].id).notes, 'mine');
  assert.deepEqual(other.config.sampleRecipes, [NAME]);
  // a Schema not from a sample gets nothing
  const own = { config: {}, writeConfig() { throw new Error('no write'); } };
  assert.deepEqual(addSampleRecipes(SAMPLES, own, recipes), []);
  fs.rmSync(d, { recursive: true, force: true });
}

// BeerXML yeast with a bare DISPLAY_AMOUNT ("1.00", BeerSmith for a liquid pack) is 1 pack, never 1 L (1000 ml)
{
  const y = (disp, inv) => `<RECIPES><RECIPE><NAME>Y</NAME><YEASTS><YEAST><NAME>W</NAME><AMOUNT>1.0</AMOUNT><AMOUNT_IS_WEIGHT>FALSE</AMOUNT_IS_WEIGHT>${disp === null ? '' : `<DISPLAY_AMOUNT>${disp}</DISPLAY_AMOUNT>`}${inv ? `<INVENTORY>${inv}</INVENTORY>` : ''}</YEAST></YEASTS></RECIPE></RECIPES>`;
  const got = (d, i) => { const x = readBeerXmlRecipe(y(d, i)).recipe.ingredients.yeasts[0]; return [x.amount, x.unit]; };
  assert.deepEqual(got('1.00', '0.0 pkg'), [1, 'Packs']);
  assert.deepEqual(got('2', ''), [2, 'Packs']);
  assert.deepEqual(got('11.5', '0.0 g'), [11.5, 'g']);
  assert.deepEqual(got('1.00', '0.0 ml'), [1, 'Packs']);
  assert.deepEqual(got('1 pkg', ''), [1, 'Packs']);      // as before
  assert.deepEqual(got(null, ''), [1000, 'ml']);      // no DISPLAY_AMOUNT: BeerXML liters, as before
}
console.log('samplerecipes ok');
