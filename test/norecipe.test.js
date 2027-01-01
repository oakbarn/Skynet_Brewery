// No Recipe Found (OakBarn Brewery, 2026-11-25, Rule 16.14): ask_recipe, the Brewer Type, and Save this Recipe dated with the Actual AAU at 0 (Rule 17.21)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js';
import { PROCESS_WORDS } from '../public/names.js';
import { COMMANDS } from '../public/colorize.js';
import { SKYNET_SPECIAL, commandText } from '../public/procinsert.js';
import { datedName, datedCopy, RecipeStore } from '../lib/recipe.js';
import { BREWER_TYPES, brewerTypeOf } from '../public/recipecalc.js';

// the command
assert.ok(compile('ask_recipe').stmts.some(s => s.op === 'askrecipe'), 'ask_recipe is a command');
assert.match(compile('ask_recipe now').errors[0]?.msg ?? '', /takes nothing after it/);
assert.ok(KEYWORDS.has('ask_recipe') && PROCESS_WORDS.has('ask_recipe') && COMMANDS.includes('ask_recipe'), 'a reserved word, colored');
assert.ok(SKYNET_SPECIAL.includes('ask_recipe') && commandText('ask_recipe') === 'ask_recipe', 'Skynet Special, a whole line');
for (const f of ['templates/process/PreBrew/Skynet_PreBrew.txt', 'processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt'])
  assert.match(fs.readFileSync(f, 'utf8'), /^ask_recipe$/m, `${f} starts the Brew Day with ask_recipe`);

// the Brewer Type: his six kinds (BIAB and All In One Brewer added 2026-11-27, both Level 4), All Grain unless changed
assert.deepEqual(BREWER_TYPES.map(t => t.name), ['No Boil Kit', 'Extract Can Kit', 'Extract Partial Grain and Hops', 'BIAB (Brew in a Bag)', 'All In One Brewer', 'All Grain', 'All Grain (own Grain Mill)']);
assert.equal(brewerTypeOf({ brewerType: 'biab' }).level, 4); assert.equal(brewerTypeOf({ brewerType: 'allinone' }).level, 4);
assert.equal(brewerTypeOf({}).key, 'allgrain'); assert.equal(brewerTypeOf({ brewerType: 'cankit' }).level, 1);

// Save this Recipe: "Name yyyy:mm:dd", then (2), (3) ... on the same date; a date already on the name is taken off; Actual AAU 0
const day = new Date(2026, 10, 25), have = new Set();
const has = n => have.has(n);
assert.equal(datedName('Pale Ale', has, day), 'Pale Ale 2026:11:25');
have.add('Pale Ale 2026:11:25'); assert.equal(datedName('Pale Ale', has, day), 'Pale Ale 2026:11:25 (2)');
have.add('Pale Ale 2026:11:25 (2)'); assert.equal(datedName('Pale Ale 2026:11:20 (4)', has, day), 'Pale Ale 2026:11:25 (3)');
const d0 = fs.mkdtempSync(path.join(os.tmpdir(), 'skr-')), rs = new RecipeStore(path.join(d0, 'recipes'));
const rc = { name: 'IPA', ingredients: { hops: [{ name: 'Cascade', alpha: 5.5, alphaActual: 6.1, kg: 0.03 }] } };
const c1 = rs.save(datedCopy(rc, rs, day)), c2 = rs.save(datedCopy(rc, rs, day));
assert.equal(c1.name, 'IPA 2026:11:25'); assert.equal(c2.name, 'IPA 2026:11:25 (2)'); assert.notEqual(c1.id, c2.id, 'two saved Recipes');
assert.equal(c1.ingredients.hops[0].alphaActual, 0, 'the saved Actual AAU is 0'); assert.equal(rc.ingredients.hops[0].alphaActual, 6.1, 'the open Recipe keeps it');

// the Process: with no Recipe it waits; a NEW one alone does not end it; a Recipe that comes in does. With one loaded it goes straight on.
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skr-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const out = []; let lastAsks = [];
eng.on('print', p => out.push(String(p.text))); eng.on('valves', l => { lastAsks = l; });
fs.writeFileSync(path.join(d, 'scripts', 'pb.txt'), 'ask_recipe\nprint "after"\n');
eng.start('pb');
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(300);
assert.ok(lastAsks.some(a => a.recipe && a.process === 'pb'), 'the No Recipe Found pop-up is asked for');
assert.ok(!out.includes('after'), 'it waits');
store.config.recipe = { name: '' }; await wait(300);
assert.ok(!out.includes('after'), 'a NEW Recipe alone does not end it');
eng.recipeIn(); await wait(300);
assert.ok(out.includes('after'), 'a Recipe saved, opened or imported: it goes on');
assert.ok(!lastAsks.some(a => a.recipe), 'the pop-up is gone');
out.length = 0; eng.start('pb'); await wait(300);
assert.ok(out.includes('after'), 'a Recipe loaded: straight on');
// Done back to the PreBrew Process (2026-12-18): the Recipe tab opened from the ask holds the Process; a save (Calculate) does not let
// it go on, ✔ Done (recipeHold off) does
{ delete store.config.recipe; out.length = 0; eng.start('pb'); await wait(300);
  assert.ok(eng.recipeHold('pb', true), 'the ask is held');
  assert.ok(lastAsks.some(a => a.recipe && a.hold), 'the bar knows it is held');
  store.config.recipe = { name: 'X' }; eng.recipeIn(); await wait(300);
  assert.ok(!out.includes('after'), 'a Calculate (save) while held: it still waits');
  assert.ok(eng.recipeHold('pb', false)); await wait(300);
  assert.ok(out.includes('after'), 'Done: it goes on');
  assert.ok(!eng.recipeHold('pb', true), 'no ask: nothing to hold'); }
{ const app = fs.readFileSync('public/app.js', 'utf8');
  assert.match(app, /api\('POST', '\/ui\/recipe\/done'/, 'Done tells the Brain');
  assert.match(app, /if \(!rcFlowNext\(rc\) && rcBackToProcess\(\)\) return rcDoneToProcess\(\);/, 'Done on the last tab goes back to the Process'); }
// Rule 17.15 changed 2026-11-26: Save this Recipe after an import saves dated too
{ const app = fs.readFileSync('public/app.js', 'utf8'), fn = app.slice(app.indexOf('async function askSaveImported'), app.indexOf('async function askSaveImported') + 600);
  assert.match(fn, /mode: 'dated'/, 'an imported Recipe saves dated'); assert.doesNotMatch(fn, /'overwrite'/, 'no Overwrite question after an import'); }
console.log('No Recipe Found tests passed');
process.exit(0);
