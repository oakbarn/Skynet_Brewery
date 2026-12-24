// The Fermentation Schedule rows (Rule 17.29) and the Fermentor Status (Rule 16.20), OakBarn Brewery 2026-12-21: "A Fermentation
// Schedule per fermentor that begins when Hot Side is transferred to that Fermentor and ends when it is empty and clean"; "And we need a
// status attribute for a fermenter. OG Sample, Oxygenating, Yeast, Fermenting, FG Sample, Lagering, Conditioning, Dirty, Clean, Sanitize, Ready"
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as F from '../public/fermschedule.js';
import { cleanRecipe, readRecipeFile } from '../lib/recipe.js';
import { interviewRecipe } from '../public/recipeinterview.js';
import { levelShowsTab } from '../public/recipecalc.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';

// ---- the Statuses: his eleven, in his words
assert.deepEqual(F.FERM_STATUSES.map(x => x[1]).sort(), ['Clean', 'Conditioning', 'Dirty', 'FG Sample', 'Fermenting', 'Lagering', 'OG Sample', 'Oxygenating', 'Ready', 'Sanitize', 'Yeast'].sort());
assert.equal(F.fermStatusKey('FG Sample'), 'fgsample'); assert.equal(F.fermStatusKey('fg_sample'), 'fgsample'); assert.equal(F.fermStatusKey('Sanitized'), 'sanitize');
assert.equal(F.fermStatusKey('Boiling'), null); assert.equal(F.fermStatusKey(''), null);
assert.equal(F.fermStatusWord('oxygenating'), 'Oxygenating'); assert.equal(F.fermStatusWord(undefined), 'Ready', 'a fermentor with no Status yet is Ready');

// ---- the rows
assert.deepEqual(F.cleanFermRows([{ name: ' Cold Crash ', tempC: '1', days: 2 }, { name: 'Primary', status: 'Lagering', tempC: 19, days: -1 }, null, 'x']),
  [{ name: 'Cold Crash', status: 'lagering', tempC: 1, days: 2 }, { name: 'Primary', status: 'lagering', tempC: 19, days: null }]);
assert.equal(F.cleanFermRows(Array.from({ length: 30 }, () => ({ name: 'x' }))).length, F.FERM_ROWS_MAX);
assert.equal(F.cleanFermRows([{ name: 'D rest', status: 'Dirty' }])[0].status, 'fermenting', 'a row only sets Fermenting, Lagering or Conditioning');
assert.equal(F.rowStatusOf('Conditioning'), 'conditioning'); assert.equal(F.rowStatusOf('Lager'), 'lagering'); assert.equal(F.rowStatusOf('Diacetyl Rest'), 'fermenting');
// from the Interview's answers: Secondary only when Yes
assert.deepEqual(F.fermRowsFromInterview({ primaryTempC: 19, primaryDays: 10, secondary: false, secondaryTempC: 18, secondaryDays: 7, coldCrashTempC: 1, coldCrashDays: 2 }).map(r => r.name), ['Primary', 'Cold Crash']);
assert.deepEqual(F.fermRowsFromInterview({ primaryTempC: 19, primaryDays: 10, secondary: true, secondaryTempC: 18, secondaryDays: 7 }).map(r => [r.name, r.status, r.tempC, r.days]),
  [['Primary', 'fermenting', 19, 10], ['Secondary', 'fermenting', 18, 7]]);
// from a file's ages: only the stages it uses, each with days
assert.deepEqual(F.fermRowsFromAges({ stages: 2, primary: [19.4, 4], secondary: [19.4, 10], tertiary: [null, 7] }).map(r => r.name), ['Primary', 'Secondary']);
assert.deepEqual(F.fermRowsFromAges({ primary: [19, 4], secondary: [18, 0], tertiary: [null, 7] }).map(r => r.name), ['Primary']);
// a Recipe's schedule: its own rows, else the Interview's, else one Primary at the pitch temperature that holds until ended
assert.deepEqual(F.recipeFermRows({ ferment: [{ name: 'Mine', tempC: 20, days: 3 }], interview: { primaryTempC: 19, primaryDays: 10 } }).map(r => r.name), ['Mine']);
assert.deepEqual(F.recipeFermRows({ interview: { primaryTempC: 19, primaryDays: 10 } }).map(r => r.name), ['Primary']);
assert.deepEqual(F.recipeFermRows({ pitchTempC: 18 }), [{ name: 'Primary', status: 'fermenting', tempC: 18, days: null }]);
assert.deepEqual(F.recipeFermRows({}), []);
assert.equal(F.fermRowsDays([{ days: 10 }, { days: null }, { days: 2.5 }]), 12.5);

// ---- the Recipe keeps them; every Level has the Ferment tab
assert.deepEqual(cleanRecipe({ ferment: [{ name: 'Primary', tempC: 19, days: 14 }] }).ferment, [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 14 }]);
assert.deepEqual(cleanRecipe({}).ferment, []);
for (const l of [1, 2, 3, 4]) assert.ok(levelShowsTab({ level: l }, 'ferment'), `Level ${l} has the Ferment tab`);
// a BeerXML file's stages
{ const xml = `<RECIPES><RECIPE><NAME>T</NAME><TYPE>All Grain</TYPE><FERMENTATION_STAGES>2</FERMENTATION_STAGES><PRIMARY_AGE>4</PRIMARY_AGE><PRIMARY_TEMP>19.4444444</PRIMARY_TEMP>
  <SECONDARY_AGE>10</SECONDARY_AGE><SECONDARY_TEMP>19.4444444</SECONDARY_TEMP><TERTIARY_AGE>7</TERTIARY_AGE><AGE>30</AGE><AGE_TEMP>18.3</AGE_TEMP></RECIPE></RECIPES>`;
  const r = cleanRecipe(readRecipeFile(xml, 't.xml').recipe);
  assert.deepEqual(r.ferment.map(x => [x.name, Math.round(x.tempC * 10) / 10, x.days]), [['Primary', 19.4, 4], ['Secondary', 19.4, 10]], 'FERMENTATION_STAGES 2: no Tertiary, no bottle AGE');
}
// a BeerSmith file's age profile (°F in the file, °C in the Recipe)
{ const bsmx = `<Recipe><F_R_NAME>B</F_R_NAME><F_R_AGE><F_A_PRIM_DAYS>7</F_A_PRIM_DAYS><F_A_PRIM_TEMP>68</F_A_PRIM_TEMP><F_A_SEC_DAYS>0</F_A_SEC_DAYS><F_A_SEC_TEMP>66</F_A_SEC_TEMP></F_R_AGE></Recipe>`;
  const r = cleanRecipe(readRecipeFile(bsmx, 'b.bsmx').recipe);
  assert.deepEqual(r.ferment.map(x => [x.name, x.tempC, x.days]), [['Primary', 20, 7]]);
}
// the Recipe Interview's answers become the rows
{ const r = interviewRecipe({ R1: false, R2: true, E2_kind: '2', kitUnits: 'us', batch: 5, primaryTemp: 66, primaryDays: 10, secondary: true, secondaryTemp: 64, secondaryDays: 7, crashTemp: 34, crashDays: 2 }, { metric: false });
  assert.deepEqual(r.ferment.map(x => [x.name, x.status, Math.round(x.tempC * 10) / 10, x.days]), [['Primary', 'fermenting', 18.9, 10], ['Secondary', 'fermenting', 17.8, 7], ['Cold Crash', 'lagering', 1.1, 2]]);
}

// ---- Fermentor_1.status in a Process, kept on the fermentor
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ferm'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', elements: [], workspaces: [{ name: 'Fermenting' }], graphics: [
  { id: 'g1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', label: 'Fermentor 1', workspace: 'Fermenting' },
  { id: 'g2', kind: 'vessel', vesselType: 'vessel', vtype: 'Brew Kettle', name: 'BK_Vessel', label: 'Brew Kettle', workspace: 'Fermenting' }] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const until = async (f, ms = 5000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const fv = () => store.config.graphics.find(g => g.name === 'Fermentor_1');
assert.equal(eng.check('Fermentor_1.status = "FG Sample"').errors.length, 0);
assert.match(eng.check('Fermentor_1.status = "Boiling"').errors[0]?.msg ?? '', /not a Fermentor Status: use Ready, OG Sample/);
assert.ok(eng.check('BK_Vessel.status = "Ready"').errors.length, 'a kettle has no Status');
eng.write('t_st', '//t\nnew string vSWas\nnew string vSOk\nvSWas = Fermentor_1.status\nFermentor_1.status = "Oxygenating"\nif Fermentor_1.status == "Oxygenating"\n  vSOk = "yes"\nendif\nprint "was " + vSWas + ", now " + Fermentor_1.status\n');
const lines = []; eng.on('print', p => lines.push(p.text ?? p));
eng.start('t_st', 'user');
assert.ok(await until(() => eng.list().find(x => x.name === 't_st')?.state !== 'running'));
assert.equal(fv().fermStatus, "oxygenating", "kept on the fermentor (the Schema), so a restart keeps it");
assert.ok(lines.some(t => /was Ready, now Oxygenating/.test(t)), lines.join(' | '));
eng.write('t_bad', '//t\nnew string vSx\nvSx = "Boiling"\nFermentor_1.status = vSx\n'); eng.start('t_bad', 'user');
assert.ok(await until(() => eng.list().find(x => x.name === 't_bad')?.state !== 'running'));
assert.equal(fv().fermStatus, 'oxygenating', 'a word that is not a Status changes nothing');
// ---- the Brew Day asks which fermentor, and its Status follows the wort (the samples, and a Brain's shipped BrewDay_Flow caught up once)
{ const { fixFlowText, catchUpFlow } = await import('../lib/flowcatchup.js'); const { mashDeltaFlow } = await import('../lib/mashdelta.js'); const { execSync } = await import('node:child_process');
  for (const [f] of [['processes/BrewDay_Flow.txt'], ['sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt']]) {
    const t = fs.readFileSync(f, 'utf8');
    assert.equal((t.match(/^pick_fermentor$/mg) ?? []).length, 1, `${f}: asks once`);
    assert.ok(t.indexOf('pick_fermentor') < t.indexOf('fermentor_status "OG Sample"'), `${f}: picked before the wort is in`);
    assert.equal((t.match(/^start_fermentor$/mg) ?? []).length, 1, `${f}: the fermentor's own Process starts once`);
    assert.ok(t.indexOf('fermentor_status "Yeast"') < t.indexOf('start_fermentor') && t.indexOf('start_fermentor') < t.indexOf('recipe_steps "Clean", "start"'), `${f}: once the yeast is in, before the Clean`);
    assert.deepEqual(fixFlowText(t).done, [], `${f}: fixed once only`);
    assert.equal(eng.check(t).errors.filter(e => /fermentor/i.test(e.msg)).length, 0, f);
    // shipped before the schedule (7be11e48) and with the vessel roles (33c982b7, PR 944)
    for (const c of ['7be11e48', '33c982b7']) { let was = null; try { was = execSync(`git show ${c}:${f}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
    if (was) {      // a Brain's shipped one becomes the sample's (fixed, or replaced by the sample when Skynet shipped it as it was)
      let out = was; const fake = { exists: () => true, read: () => was, write: (_, x) => { out = x; }, check: () => ({ errors: [] }), backup() { } };
      const done = catchUpFlow(fake); assert.ok(done.length >= 1, `${f}: ${done}`);
      // the Mash Delta lines (PR 976) are added by their own catch-up (lib/mashdelta.js), once a Mash Delta is on the Tab
      assert.equal(mashDeltaFlow(out), t.replace(/\r\n/g, '\n'), `${c} ${f}: ${done}`);
    } }
  }
  for (const f of ['templates/process/Transfer_to_Fermentor/Skynet_Transfer_to_Fermentor.txt', 'templates/process/Ferment/Skynet_Ferment.txt'])
    assert.match(fs.readFileSync(f, 'utf8'), /fermentor_status "/, f);
}
// pick_fermentor: the Ready fermentors are the buttons; the one picked keeps its own copy of the schedule
{ store.config.graphics.push({ id: 'g3', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_2', label: 'Fermentor 2', workspace: 'Fermenting' });
  fv().fermStatus = 'dirty';
  store.config.recipe = cleanRecipe({ name: 'Pale', ingredients: { yeasts: [{ name: 'US-05' }] }, ferment: [{ name: 'Primary', tempC: 19, days: 10 }, { name: 'Cold Crash', tempC: 1, days: 2 }] });
  eng.write('t_pick', '//t\npick_fermentor\nfermentor_status "OG Sample"\n'); eng.start('t_pick', 'user');
  const a = await until(() => eng.valveList().find(x => x.process === 't_pick' && x.choices));
  assert.deepEqual(a.choices, [['Fermentor 2', 'Fermentor_2']], 'only the Ready one (Fermentor 1 is Dirty)');
  eng.confirmValve(a.name, 'Fermentor_2');
  // the Fermentor check (Rule 16.22): before any wort goes in, it holds until Done; no control, so no heating or cooling line
  const chk = await until(() => eng.valveList().find(x => x.process === 't_pick' && /^Fermentor check/.test(x.label ?? '')));
  assert.match(chk.label, /^Fermentor check: Fermentor 2 \(Status: Ready\)/); assert.match(chk.label, /clean and sanitized/); assert.ok(!/cooling lines/.test(chk.label));
  assert.equal(eng.list().find(x => x.name === 't_pick')?.state, 'running', 'held until Done');
  eng.confirmValve(chk.name, true);
  assert.ok(await until(() => eng.list().find(x => x.name === 't_pick')?.state !== 'running'));
  const g2 = store.config.graphics.find(g => g.name === 'Fermentor_2');
  assert.equal(g2.fermStatus, 'ogsample'); assert.equal(g2.fermBatch.recipe, 'Pale'); assert.equal(g2.fermBatch.yeast, 'US-05');
  assert.deepEqual(g2.fermBatch.rows.map(r => r.name), ['Primary', 'Cold Crash']);
  store.config.recipe.ferment = []; assert.equal(g2.fermBatch.rows.length, 2, 'its own copy: a new Recipe does not touch it');
  // none Ready: every fermentor, with its Status
  eng.write('t_pick2', '//t\npick_fermentor\n'); eng.start('t_pick2', 'user');
  const b = await until(() => eng.valveList().find(x => x.process === 't_pick2' && x.choices));
  assert.match(b.label, /No fermentor is Ready/); assert.deepEqual(b.choices.map(c => c[0]), ['Fermentor 1 (Dirty)', 'Fermentor 2 (OG Sample)']);
  // a Dirty one picked anyway: the check names its Status, and Done makes it Ready (the brewer says so)
  eng.confirmValve(b.name, 'Fermentor_1');
  const c2 = await until(() => eng.valveList().find(x => x.process === 't_pick2' && /^Fermentor check/.test(x.label ?? '')));
  assert.match(c2.label, /its Status says Dirty: clean it first, then sanitize it/); assert.match(c2.label, /sanitizer is drained/);
  eng.confirmValve(c2.name, true);
  assert.ok(await until(() => fv().fermStatus === 'ready'));
  // one the brewer set Ready: pick_fermentor gives the short recheck just before the wort goes (always asked)
  eng.write('t_pick3', '//t\npick_fermentor\n'); eng.start('t_pick3', 'user');
  const p3 = await until(() => eng.valveList().find(x => x.process === 't_pick3' && x.choices)); eng.confirmValve(p3.name, 'Fermentor_1');
  const c3 = await until(() => eng.valveList().find(x => x.process === 't_pick3' && /^Recheck before the wort goes/.test(x.label ?? '')));
  assert.match(c3.label, /Fermentor 1 is Ready\. Its drain and outlet valves are closed/);
  eng.stop('t_pick3');
  // ready_fermentor at the end of the boil, then pick_fermentor: the fermentor is asked once, the whole check first, the recheck after
  fv().fermStatus = 'clean';
  eng.write('t_ready', '//t\nready_fermentor\npick_fermentor\nprint "sent"\n'); lines.length = 0; eng.start('t_ready', 'user');
  const p4 = await until(() => eng.valveList().find(x => x.process === 't_ready' && x.choices)); eng.confirmValve(p4.name, 'Fermentor_1');
  const c4 = await until(() => eng.valveList().find(x => x.process === 't_ready' && /^Fermentor check: Fermentor 1 \(Status: Clean\)/.test(x.label ?? '')));
  eng.confirmValve(c4.name, true);
  assert.ok(await until(() => fv().fermStatus === 'ready'), 'Done = the brewer sets it Ready');
  const c5 = await until(() => eng.valveList().find(x => x.process === 't_ready' && /^Recheck before the wort goes/.test(x.label ?? '')));
  assert.ok(c5 && !eng.valveList().some(x => x.process === 't_ready' && x.choices), 'not asked which fermentor again');
  eng.confirmValve(c5.name, true);
  assert.ok(await until(() => lines.some(t => /sent/.test(t))));
  assert.match(eng.check('ready_fermentor 1').errors[0]?.msg ?? '', /takes nothing after it/);
  eng.stop('t_pick3');
  eng.stop('t_pick2');
  // fermentor_status with none picked: goes on
  eng.write('t_none', '//t\nfermentor_status "Yeast"\nprint "after"\n'); lines.length = 0; eng.start('t_none', 'user');
  assert.ok(await until(() => lines.some(t => /after/.test(t)))); assert.ok(lines.some(t => /no fermentor is picked yet/.test(t)));
  assert.match(eng.check('fermentor_status "Boiling"').errors[0]?.msg ?? '', /not a Fermentor Status/);
}
console.log('fermschedule ok');
process.exit(0);
