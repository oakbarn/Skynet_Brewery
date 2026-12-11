// Recipe Steps (Rule 17.24) and the late extract (Rule 17.23), OakBarn Brewery 2026-11-29: "it can only add to the standard process and
// we need a way to add any extra steps that are not in there on a case by case basis from the Recipe or Recipe Interview on Pre Brew"
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js';
import { PROCESS_WORDS } from '../public/names.js';
import { COMMANDS } from '../public/colorize.js';
import { SKYNET_SPECIAL } from '../public/procinsert.js';
import { cleanRecipe } from '../lib/recipe.js';
import { recipeStepsDue, hopSchedule, RECIPE_STEP_MAJORS, levelShowsTab } from '../public/recipecalc.js';
import { interviewRecipe, recipePath } from '../public/recipeinterview.js';

// the command
assert.ok(compile('recipe_steps "Boil", "start"').stmts.some(s => s.op === 'recipesteps' && s.step === 'Boil' && s.when === 'start'));
assert.ok(compile('recipe_steps Heat_Strike, end').stmts.some(s => s.op === 'recipesteps' && s.step === 'Heat Strike' && s.when === 'end'), 'bare words and _ work too');
assert.match(compile('recipe_steps "Boil"').errors[0]?.msg ?? '', /needs the major step/);
assert.match(compile('recipe_steps "Sparkle", "start"').errors[0]?.msg ?? '', /not a major step/);
assert.match(compile('recipe_steps "Boil", "middle"').errors[0]?.msg ?? '', /needs the major step/);
assert.ok(KEYWORDS.has('recipe_steps') && PROCESS_WORDS.has('recipe_steps') && COMMANDS.includes('recipe_steps') && SKYNET_SPECIAL.includes('recipe_steps'));
for (const f of ['docs/Process_Skynet_Commands.md', 'docs/Skynet_Process_Notepad++.xml', 'help/22-process-language.md', 'help/fr/22-process-language.md'])
  assert.match(fs.readFileSync(f, 'utf8'), /recipe_steps/, f);

// every Skynet Process Template only gains a line at its start and its end (the standard steps never change)
const MAJOR = { PreBrew: 'PreBrew', Heat_Strike: 'Heat Strike', Strike: 'Strike', Mash: 'Mash', Boil: 'Boil', Whirlpool_and_Chill: 'Whirlpool and Chill', Chill: 'Chill', Transfer_to_Fermentor: 'Transfer to Fermentor', Ferment: 'Ferment', Clean: 'Clean' };
for (const dir of fs.readdirSync('templates/process')) for (const f of fs.readdirSync(path.join('templates/process', dir))) {
  const t = fs.readFileSync(path.join('templates/process', dir, f), 'utf8');
  assert.ok(t.includes(`recipe_steps "${MAJOR[dir]}", "start"`) && t.includes(`recipe_steps "${MAJOR[dir]}", "end"`), f);
  assert.ok(t.indexOf('"start"') < t.indexOf('"end"'), f);
  assert.equal(compile(t.replace(/^@.*$/mg, '').replace(/\{\{(\w+)\}\}/g, 'x_$1')).errors.filter(e => /recipe_steps/.test(e.msg)).length, 0, f);
}
assert.ok(fs.readFileSync('templates/process/PreBrew/Skynet_PreBrew.txt', 'utf8').indexOf('recipe_steps') > fs.readFileSync('templates/process/PreBrew/Skynet_PreBrew.txt', 'utf8').indexOf('ask_recipe'), 'PreBrew: after the Recipe is loaded');

// which steps are due
const r = { boilTime: 60, recipeSteps: [{ what: 'Off the heat, stir in the first extract, back to a boil', step: 'Boil', when: 'start' }, { what: 'Run the wort through the hose to sanitize it', step: 'Boil', when: 'left', min: 45 },
  { what: '2 gal of cold water in the fermenter first', step: 'Transfer to Fermentor', when: 'start' }, { what: '', step: 'Boil', when: 'start' }, { what: 'Aerate', step: 'Transfer to Fermentor', when: 'end' }] };
assert.deepEqual(recipeStepsDue(r, 'Boil', 'start'), ['Off the heat, stir in the first extract, back to a boil'], 'an empty line shows nothing; a minutes-left one is an alert');
assert.deepEqual(recipeStepsDue(r, 'transfer_to_fermentor', 'END'), ['Aerate']);
assert.deepEqual(recipeStepsDue(null, 'Boil', 'start'), []);
const sch = hopSchedule(r, {});
assert.ok(sch.alerts.some(a => a.at === 15 && a.kind === 'drop' && /Run the wort through the hose/.test(a.text)), 'minutes left 45 = a boil alert 15 minutes in');
assert.equal(RECIPE_STEP_MAJORS.length, 10);
for (const l of [1, 2, 3, 4]) assert.ok(levelShowsTab({ level: l }, 'steps'), `Level ${l} has the Recipe Steps tab`);

// the Brain keeps them (a line with no words yet too)
const c = cleanRecipe(r);
assert.equal(c.recipeSteps.length, 5); assert.deepEqual(c.recipeSteps[1], { what: 'Run the wort through the hose to sanitize it', step: 'Boil', when: 'left', min: 45 });
assert.deepEqual(cleanRecipe({ recipeSteps: [{ what: 'x', step: 'nope', when: 'soon', min: -3 }] }).recipeSteps, [{ what: 'x', step: 'Boil', when: 'start', min: null }]);

// the Recipe Interview's last page fills them
const a = { R1: false, R2: true, E2_kind: '2', boilMin: 60, inHand: true, recipeSteps: [{ name: 'Run the wort through the hose', step: 'Mash', when: 'left', min: 45 }, { name: 'Aerate', step: 'Transfer to Fermentor', when: 'end' }, { name: '' }] };
assert.ok(recipePath(a, {}).rows.some(q => q.id === 'B4') && recipePath(a, {}).rows.some(q => q.id === 'E4a'), 'B4 asked; E4a the extract instruction');
assert.deepEqual(interviewRecipe(a).recipeSteps, [{ what: 'Run the wort through the hose', step: 'Boil', when: 'left', min: 45 }, { what: 'Aerate', step: 'Transfer to Fermentor', when: 'end', min: null }]);

// the Process: each due step is an ask with Done, in order; none: straight on
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skrs-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [{ name: 'BD', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true }] }));      // its Alarm shows them (Rule 16.5)
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const out = []; let asks = [];
eng.on('print', p => out.push(String(p.text))); eng.on('valves', l => { asks = l; });
fs.writeFileSync(path.join(d, 'scripts', 'tf.txt'), 'recipe_steps "Transfer to Fermentor", "start"\nprint "middle"\nrecipe_steps "Boil", "end"\nprint "after"\n');
const wait = ms => new Promise(res => setTimeout(res, ms));
store.config.recipe = cleanRecipe(r);
eng.start('tf'); await wait(300);
assert.ok(asks.some(x => x.ask && /2 gal of cold water/.test(x.label)), 'the step is asked');
assert.ok(!out.includes('middle'), 'it waits for Done');
eng.valveAsks.get('ask:tf').done = true; await wait(400);
assert.ok(out.includes('middle') && out.includes('after'), 'Done: it goes on; no Boil end steps: straight on');
delete store.config.recipe; out.length = 0; eng.start('tf'); await wait(400);
assert.ok(out.includes('after'), 'no Recipe: nothing shows');

// a grain line in an Extract (Level 2) file is hidden (no Grain tab): the notice after IMPORT offers to make it Liquid Extract
{
  const { hiddenGrains } = await import('../public/recipecalc.js');
  const k = { level: 2, ingredients: { fermentables: [{ name: 'Wheat Malt, Ger', type: 'grain', kg: 2.72 }, { name: 'Wheat Dry Extract', type: 'dry extract', kg: 0.45 }] } };
  assert.deepEqual(hiddenGrains(k).map(f => f.name), ['Wheat Malt, Ger']);
  assert.deepEqual(hiddenGrains({ ...k, level: 3 }), [], 'Level 3 shows the Grain tab');
  const app0 = fs.readFileSync('public/app.js', 'utf8');
  assert.match(app0, /hiddenGrains\(rcWork\)[\s\S]{0,900}'Steeping grain: make it Level 3'[\s\S]{0,80}'Malt syrup: make it Liquid Extract'/);
}
// every non-grain Fermentable can have Add at (DME, honey, dextrose ...)
{
  const { lateMinOf } = await import('../public/recipecalc.js');
  for (const type of ['extract', 'dry extract', 'sugar', 'fruit', 'juice', 'adjunct', 'other']) assert.equal(lateMinOf({ type, lateMin: 10 }), 10, type);
  assert.equal(lateMinOf({ type: 'grain', lateMin: 10 }), null);
  assert.match(fs.readFileSync('public/app.js', 'utf8'), /some\(f => LATE_TYPES\.includes\(f\.type\)\)\) return;/, 'the notice after IMPORT covers sugar, honey ... too');
}
// the screens
const app = fs.readFileSync('public/app.js', 'utf8');
assert.match(app, /\['steps', 'Recipe Steps'/); assert.match(app, /function rcSteps\(/); assert.match(app, /await rcExtractNote\(\)/);
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md']) assert.match(fs.readFileSync(f, 'utf8'), /Recipe Steps/, f);
console.log('Recipe Steps tests passed');
