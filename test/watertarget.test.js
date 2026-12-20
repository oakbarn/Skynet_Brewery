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

// where a Target water is built (OakBarn Brewery, 2026-12-20: "First choice is always the HLT ... If there are additional HLTs, then user choice")
import { waterBuild, hltsOf } from '../public/waterbuild.js';
import { questionById, interviewRecipe, WATER_TAP } from '../public/recipeinterview.js';
const V = (id, vtype, capacity) => ({ id, kind: 'vessel', vtype, label: vtype, capacity });
const three = [V('h', 'HLT', 56.8), V('m', 'Mash Tun', 56.8), V('b', 'Brew Kettle', 56.8)];
let wb = waterBuild(three, { strikeLiters: 20, spargeLiters: 25 });
assert.deepEqual(wb.parts.map(x => [x.id, x.liters]), [['h', 45]], 'all fits: HLT only');
wb = waterBuild(three, { strikeLiters: 30, spargeLiters: 40 });
assert.deepEqual(wb.parts.map(x => [x.id, x.liters]), [['h', 56.8], ['b', 13.2]], 'more than the HLT: the rest in the BK');
assert.equal(waterBuild(three, { strikeLiters: 80, spargeLiters: 60 }).short, 26.4);
assert.equal(waterBuild(three, { strikeLiters: 20, spargeLiters: 25, spargeType: 'none' }).need, 20);
assert.equal(waterBuild(three, {}).need, null);
const twoH = [...three, V('h2', 'HLT', 30)];
assert.equal(hltsOf(twoH).length, 2);
assert.equal(waterBuild(twoH, { strikeLiters: 20 }).pick, true);
assert.deepEqual(waterBuild(twoH, { strikeLiters: 20, waterVessel: 'h2' }).parts.map(x => x.id), ['h2']);
assert.equal(waterBuild([V('b', 'Brew Kettle', 40)], { strikeLiters: 20 }).none, true);
// the Recipe Interview asks the HLT only for a Target that is not Tap Water, with two or more HLTs
const box = questionById('A16').boxes.find(b => b.k === 'waterVessel');
assert.equal(box.show({ waterTarget: WATER_TAP }, { waterVessels: [[1], [2]] }), false);
assert.equal(box.show({ waterTarget: 'skynet-hoppy' }, { waterVessels: [[1]] }), false);
assert.equal(box.show({ waterTarget: 'skynet-hoppy' }, { waterVessels: [[1], [2]] }), true);
console.log('watertarget build ok');

// the salts (OakBarn Brewery, 2026-12-20: "Yes, Skynet works out the grams")
import { SALTS, saltsPerLiter, withSalts, saltGrams, saltFieldValues, SALT_FIELDS } from '../public/waterbuild.js';
assert.deepEqual(SALTS.map(s => s[0]), ['gypsum', 'cacl2', 'epsom', 'soda']);
const hop = { ca: 110, mg: 18, na: 15, so4: 250, cl: 50, hco3: 40 };
const perL = saltsPerLiter({}, hop), got = withSalts({}, perL);
for (const k of ['ca', 'so4', 'cl']) assert.ok(Math.abs(got[k] - hop[k]) / hop[k] < 0.2, `${k} ${got[k]} near ${hop[k]}`);
assert.ok(Object.values(perL).every(v => v >= 0), 'no salt below 0');
assert.deepEqual(saltGrams(saltsPerLiter(hop, hop), 40), { gypsum: 0, cacl2: 0, epsom: 0, soda: 0 }, 'already there: no salts');
assert.ok(saltsPerLiter({ so4: 400 }, { so4: 50, cl: 50 }).gypsum === 0, 'too much sulfate: salts never take it out');
for (const [f] of SALT_FIELDS) assert.ok(recipeField(f), f);
assert.equal(saltFieldValues(null, hop, 40).skn_rcp_Salt_Gypsum, 0);
const sr = cleanRecipe({ name: 'S', waterTarget: 'skynet-hoppy', strikeLiters: 20, spargeLiters: 25 });
const sv = recipeValues({ recipe: sr, brewDefaults: {} }, { water: [{ id: 'tap-water', tap: true }, ...list] });
assert.ok(sv.skn_rcp_Salt_Gypsum > 0 && sv.skn_rcp_Salt_CaCl2 >= 0, 'grams for the strike + sparge water');
const st = recipeValues({ recipe: cleanRecipe({ name: 'T', strikeLiters: 20 }), brewDefaults: {} }, { water: [{ id: 'tap-water', tap: true }, ...list] });
assert.equal(st.skn_rcp_Salt_Gypsum, 0, 'Tap Water Target: no salts');
console.log('watertarget salts ok');

// the Brew Day water steps (Rule 17.28 pt 6; OakBarn Brewery, 2026-12-20: "New RO Source like a Tap Source. If none then Fill by Hand"; All in
// One: "Mix in the all in one and move to store all but Strike to where the Sparge Water will be heated"; "done manually"; "Gets Manual RO water")
import { waterPlan, fillWords, saltWords, moveWords, storeWords, RO, rowFor, SPARGE_POT } from '../public/waterbuild.js';
import { RO as XRO, isSupply, rateGlobalName } from '../public/transfers.js';
import { fixFlowText } from '../lib/flowcatchup.js';
assert.equal(RO, XRO); assert.ok(isSupply('ro water') && isSupply('Tap Water') && !isSupply('HLT_Vessel'));
assert.equal(rateGlobalName(RO, 'HLT'), 'gV_SPG_RO_HLT');
const G = [{ kind: 'vessel', id: 'h', name: 'HLT_Vessel', label: 'Hot liquor tank', vtype: 'HLT', capacity: 40 }, { kind: 'vessel', id: 'b', name: 'BK_Vessel', label: 'Brew kettle', vtype: 'Brew Kettle', capacity: 60 }];
const T = { ca: 110, mg: 18, na: 15, so4: 250, cl: 50, hco3: 0 }, half = { tap: true, ca: 40, hco3: 120, distilledPct: 50 };
assert.equal(waterPlan(G, { strikeLiters: 30 }, { your: half, target: T }), null, 'Tap Water Target: no steps');
const rows = [{ name: 'RO Water to HLT', from: 'RO Water', to: 'HLT_Vessel' }, { name: 'Tap Water to HLT', from: 'Tap Water', to: 'HLT_Vessel' }];
const wp = waterPlan(G, { waterTarget: 'own', strikeLiters: 30, spargeLiters: 40 }, { your: half, target: T, transfers: rows });
assert.deepEqual(wp.parts.map(p => [p.label, p.liters]), [['Hot liquor tank', 40], ['Brew kettle', 30]]);
assert.deepEqual(wp.parts[0].fills.map(f => [f.src, f.liters, f.row]), [[RO, 20, 'RO Water to HLT'], ['Tap Water', 20, 'Tap Water to HLT']]);
assert.ok(wp.parts[1].fills.every(f => f.row === null), 'no BK rows: by hand');
assert.match(fillWords(wp.parts[1], wp.parts[1].fills[0], 'US'), /fill the Brew kettle with 4 gal of RO or distilled water by hand/);
assert.match(saltWords(wp.parts[0], 'Metric'), /add to the Hot liquor tank \(40 L\):\n- [\d.]+ g Gypsum/);
assert.equal(wp.move.length, 1); assert.match(moveWords(wp.move[0], wp.hlt, 'US'), /move the 7.9 gal of built water in the Brew kettle to the Hot liquor tank/);
const pure = waterPlan(G, { waterTarget: 'own', strikeLiters: 20 }, { your: { id: 'x', ca: 0, mg: 0, na: 0, so4: 0, cl: 0, hco3: 0 }, target: T });
assert.deepEqual(pure.parts[0].fills.map(f => f.src), [RO], 'a Water Profile with every mineral at 0 is all RO');
assert.equal(rowFor(rows, 'ro water', 'hlt vessel'), 'RO Water to HLT');
// an All In One: all by hand, all in it, then all but the strike to the sparge pot
const A = [{ kind: 'vessel', id: 'z', name: 'Brewzilla', label: 'Brewzilla', vtype: 'All In One' }];
const ap = waterPlan(A, { waterTarget: 'own', strikeLiters: 25, spargeLiters: 10 }, { your: half, target: T, transfers: [{ name: 'Tap Water to Brewzilla', from: 'Tap Water', to: 'Brewzilla' }] });
assert.deepEqual(ap.parts.map(p => [p.label, p.liters]), [['Brewzilla', 35]]);
assert.ok(ap.parts[0].fills.every(f => f.row === null), 'All In One: by hand'); assert.equal(ap.parts[0].fills[0].src, RO);
assert.equal(ap.store.liters, 10); assert.match(storeWords(ap.store, 'Metric'), new RegExp(`move 10 L .+ from the Brewzilla to the ${SPARGE_POT} by hand`));
const small = waterPlan([{ ...A[0], capacity: 30 }], { waterTarget: 'own', strikeLiters: 25, spargeLiters: 10 }, { target: T });
assert.deepEqual(small.parts.map(p => [p.label, p.liters]), [['Brewzilla', 25], [SPARGE_POT, 10]]); assert.equal(small.store, null);
// the field, and saved Brew Days get the Flow changes once
const bv = recipeValues({ recipe: cleanRecipe({ name: 'W', waterTarget: 'own', targetWater: T, strikeLiters: 20 }), graphics: G, brewDefaults: {} }, { water: [{ id: 'tap-water', ...half }] });
assert.equal(bv.skn_rcp_Water_Built, true);
assert.equal(recipeValues({ recipe: cleanRecipe({ name: 'W', strikeLiters: 20 }), graphics: G, brewDefaults: {} }, { water: [] }).skn_rcp_Water_Built, false);
for (const p of ['processes/BrewDay_Flow.txt', 'sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt']) {
  const t = fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  assert.match(t, /skn_rcp_Water_Built/, p); assert.deepEqual(fixFlowText(t).done, [], `${p}: nothing left to fix`);
}
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md']) assert.match(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /skn_rcp_Water_Built/, f);
console.log('watertarget brew day ok');
