// Brew Day Reminders (Rule 17.30), OakBarn Brewery 2026-12-23: "Like the Hop Alarms, Sanitize Alarm (45 Min remaining in the Boil), and
// Other Alarms make Skynet useful to all brewers even if they are beginners"
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BREW_REMINDERS, brewReminders, hopSchedule, recipeStepsDue, noBoilSanitize } from '../public/recipecalc.js';
import { fixFlowText } from '../lib/flowcatchup.js';

const allGrain = (yeastForm, extra = {}) => ({ level: 4, boilTime: 60, ingredients: { hops: [{ name: 'Magnum', use: 'boil', time: 60, kg: 0.02 }], yeasts: yeastForm ? [{ name: 'Y', form: yeastForm }] : [] }, ...extra });
const keys = (r, d) => brewReminders(r, d).map(x => x.key);

// who gets which: Sanitize always, the yeast ones by the yeast's Form, the ice bath for Extract only
assert.deepEqual(keys(allGrain('')), ['sanitize']);
assert.deepEqual(keys(allGrain('Liquid')), ['sanitize', 'yeastOut']);
assert.deepEqual(keys(allGrain('Dry')), ['sanitize', 'yeastDry']);
assert.deepEqual(keys(allGrain('Slurry')), ['sanitize', 'yeastOut'], 'a slurry is liquid yeast too');
assert.deepEqual(keys({ ...allGrain('Dry'), level: 2 }), ['sanitize', 'yeastDry', 'iceBath'], 'an Extract Recipe gets the ice bath');
assert.deepEqual(keys(null), [], 'no Recipe, no reminders');

// Default settings: off, own minutes, own words
assert.deepEqual(keys(allGrain('Dry'), { rmd_sanitize: false }), ['yeastDry']);
assert.equal(brewReminders(allGrain(''), { rmd_sanitize_min: 40 })[0].min, 40);
assert.equal(brewReminders(allGrain(''), { rmd_sanitize_min: '' })[0].min, 45, 'empty = Skynet minutes');
assert.equal(brewReminders(allGrain(''), { rmd_sanitize_text: 'Star San now.' })[0].text, 'Star San now.');
assert.equal(BREW_REMINDERS.find(x => x.key === 'sanitize').min, 45, 'Sanitize comes at 45 minutes left');

// on the boil timer, like the hop alerts: a warning (never holds), at its minutes left
const sch = hopSchedule(allGrain('Dry'), {});
const san = sch.alerts.find(a => a.parts.some(p => p.remind === 'sanitize'));
assert.ok(san, 'the Sanitize alert is on the boil timer');
assert.equal(san.at, 15); assert.equal(san.left, 45); assert.equal(san.kind, 'warn', 'a reminder never holds the Process');
assert.match(san.text, /^45 minutes left in the boil: Sanitize\. Mix the sanitizer/);
assert.ok(sch.alerts.some(a => a.left === 30 && a.parts.some(p => p.remind === 'yeastDry')));
assert.ok(san.audio.startsWith('Audio/Hops/Hop_Alert_'), 'it has its own voice file name and Drops tab row, like a hop alert');
// a boil shorter than 45 minutes: at the start of the boil
const short = hopSchedule(allGrain('', { boilTime: 30 }), {}).alerts.find(a => a.parts.some(p => p.remind === 'sanitize'));
assert.equal(short.at, 0); assert.match(short.text, /^Start of the boil: Sanitize\./m, "it shares the alert with the Start of Boil hops");
// switched off: gone from the boil
assert.ok(!hopSchedule(allGrain(''), { rmd_sanitize: false }).alerts.some(a => a.parts.some(p => p.remind)));

// the PreBrew one through recipe_steps "PreBrew", "start", ahead of the Recipe's own steps
const liq = allGrain('Liquid', { recipeSteps: [{ what: 'Buy ice', step: 'PreBrew', when: 'start', min: null }] });
assert.deepEqual(recipeStepsDue(liq, 'PreBrew', 'start'), ['Liquid yeast out of the fridge: ' + BREW_REMINDERS[1].text, 'Buy ice']);
assert.deepEqual(recipeStepsDue(liq, 'PreBrew', 'end'), []);
assert.deepEqual(recipeStepsDue(liq, 'Boil', 'start'), [], 'with a boil, the boil ones come on the boil timer');
// No Boil: no boil reminders; everything is sanitized before the brew starts, in one check that holds (never skipped)
{ const nb = { ...allGrain('Dry'), noBoil: true };
  assert.deepEqual(recipeStepsDue(nb, 'Boil', 'start'), []);
  assert.ok(!hopSchedule(nb, {}).alerts.some(a => a.parts.some(p => p.remind)));
  assert.match(noBoilSanitize(nb), /^No Boil: nothing is boiled, so sanitize everything before you start\. The fermentor \(clean it first if it is Dirty\), the mixing pot/);
  assert.equal(noBoilSanitize(allGrain('')), null); assert.equal(noBoilSanitize(nb, { rmd_sanitize: false }), null);
  assert.match(fs.readFileSync('lib/engine.js', 'utf8'), /noBoilSanitize\(this\.store\.config\.recipe[^\n]+\n\s+if \(nb\) await this\._ask\(inst, nb, null, false, null, \{ alarm: true, must: true \}\)/, 'held and never skipped');
  for (const f of ['processes/BrewDay_Flow.txt', 'sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt']) {
    const t = fs.readFileSync(f, 'utf8');
    assert.equal((t.match(/^ready_fermentor$/mg) ?? []).length, 1, f); assert.ok(t.indexOf('ready_fermentor') < t.indexOf('pick_fermentor'), f);
  }
}

// the 3 Vessel sample's 15 minute line no longer asks to sanitize the fermenter again, and a loaded Schema is caught up
for (const f of ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt']) {
  const t = fs.readFileSync(f, 'utf8');
  assert.ok(t.includes('Put the chiller in to sanitize it, and have the sanitized fermenter ready for the wort.'), f);
  assert.ok(!t.includes('get the fermenter clean, sanitized and ready'), f);
}
const old = 'x\n\t\tvSMsg = "Boiling. Put the chiller in to sanitize it, and get the fermenter clean, sanitized and ready for the wort."\ny\n';
const fixed = fixFlowText(old);
assert.ok(fixed.done.includes('Sanitize at 45 minutes') && fixed.text.includes('have the sanitized fermenter ready'));

// Default settings has the list, and the Rule and Help say it
const app = fs.readFileSync('public/app.js', 'utf8');
assert.ok(app.includes("['_rmd', 'Brew Day Reminders', 'head']") && app.includes('...REMINDER_KEYS]'));
const rules = fs.readFileSync('docs/Skynet_Rules.md', 'utf8'); assert.match(rules, /17\.30 \*\*Brew Day Reminders/); assert.match(rules, /16\.22 \*\*The Fermentor check/);
for (const f of ['help/99-recipe-tab.md', 'help/fr/99-recipe-tab.md']) assert.match(fs.readFileSync(f, 'utf8'), /Brew Day Reminders/, f);
console.log('brewreminders ok');
