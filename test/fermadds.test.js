// The Fermentation Schedule starts with the Recipe's fermentor additions and gives lagers a Diacetyl Rest (OakBarn Brewery, 2026-12-28:
// "One Schema per fermentor that starts with any Hops or things from the Recipe"; "Also Diacetyl Rest For Lagers"; "Add only if the
// Brewer uses a low temperature for fermentation, some brewers brew lagers at ale temps"; "Or ask the Brewer if above 15C").
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as F from '../public/fermschedule.js';
import { addFermentProcesses } from '../lib/fermrun.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { clock } from '../lib/simclock.js';
import { readFileSync } from 'node:fs';

const DAY = F.DAY_MS;
const lager = (tempC, more = {}) => ({ name: 'Helles', ingredients: { yeasts: [{ name: 'W-34/70', type: 'Lager' }], ...more } });
const rows = t => [{ name: 'Primary', status: 'fermenting', tempC: t, days: 14 }, { name: 'Lager', status: 'lagering', tempC: 1, days: 28 }];
// ---- the Diacetyl Rest
assert.equal(F.diacetylNeed(lager(), rows(10)), 'add', 'a cold lager gets one');
assert.equal(F.diacetylNeed(lager(), rows(15)), 'ask', 'at 15 °C or warmer the brewer is asked');
assert.equal(F.diacetylNeed(lager(), rows(null)), 'ask', 'no Primary temperature: asked');
assert.equal(F.diacetylNeed({ ingredients: { yeasts: [{ type: 'Ale' }] } }, rows(10)), '', 'an ale: none');
assert.equal(F.diacetylNeed({ ingredients: { yeasts: [{}] } }, rows(10)), '', 'no Type: none');
const dr = F.diacetylRows(lager(), rows(10));
assert.deepEqual(dr.map(x => x.name), ['Primary', 'Diacetyl Rest', 'Lager'], 'after the Primary');
assert.deepEqual([dr[1].tempC, dr[1].days, dr[1].status], [18, 2, 'fermenting']);
assert.equal(F.diacetylNeed(lager(), dr), '', 'one already there: none more');
assert.deepEqual(F.diacetylRows(lager(), rows(16)).length, 2, 'a warm lager is not changed in the Recipe (asked at the start)');
assert.deepEqual(F.recipeFermRows({ ...lager(), interview: { primaryTempC: 10, primaryDays: 14 } }).map(x => x.name), ['Primary', 'Diacetyl Rest'], 'from the Recipe Interview');
assert.deepEqual(F.recipeFermRows({ ...lager(), ferment: rows(10) }).map(x => x.name), ['Primary', 'Lager'], 'the Ferment tab rows are the brewer\'s: not changed');
// a BeerXML lager file
{ const { readBeerXmlRecipe } = await import('../lib/recipe.js');
  const xml = '<RECIPES><RECIPE><NAME>L</NAME><TYPE>All Grain</TYPE><FERMENTATION_STAGES>2</FERMENTATION_STAGES><PRIMARY_AGE>14</PRIMARY_AGE><PRIMARY_TEMP>10</PRIMARY_TEMP><SECONDARY_AGE>28</SECONDARY_AGE><SECONDARY_TEMP>1</SECONDARY_TEMP><YEASTS><YEAST><NAME>W-34/70</NAME><TYPE>Lager</TYPE></YEAST></YEASTS></RECIPE></RECIPES>';
  const rc = readBeerXmlRecipe(xml).recipe;
  assert.deepEqual(rc.ferment.map(x => x.name), ['Primary', 'Diacetyl Rest', 'Secondary'], JSON.stringify(rc.ferment)); }
// the Recipe Interview asks Ale or Lager
assert.match(readFileSync(new URL('../public/recipeinterview.js', import.meta.url), 'utf8'), /k: 'type', label: 'Type', kind: 'pick', choices: YEAST_KINDS/);
// ---- what goes in on its day
const r2 = { ingredients: { hops: [{ name: 'Citra', kg: 0.056, use: 'dry hop', dryDays: 3 }, { name: 'Saaz', kg: 0.028, use: 'boil', time: 60 }],
  miscs: [{ name: 'Yeast Nutrient', use: 'primary', amount: 1, unit: 'tsp' }, { name: 'Gelatin', use: 'secondary', amount: 1, unit: 'tsp', time: 3, timeUnit: 'day' }] },
  recipeSteps: [{ what: 'Taste it', step: 'Ferment', when: 'start' }, { what: 'Boil step', step: 'Boil', when: 'start' }] };
const rr = [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 10 }, { name: 'Cold Crash', status: 'lagering', tempC: 1, days: 3 }];
const adds = F.fermAdds(r2, rr);
assert.deepEqual(adds.map(a => a.what), ['Dry hop: 1.98 oz Citra', 'Add 1 tsp Yeast Nutrient', 'Add 1 tsp Gelatin', 'Taste it'], 'not the boil hop, not the Boil step');
assert.deepEqual([adds[0].row, adds[0].off, adds[0].pull], [0, 7, 3], 'its 3 days end with the Primary, before the Cold Crash');
assert.deepEqual([adds[1].row, adds[1].off], [0, 0]);
assert.equal(F.fermAdds({ ...r2, interview: { dryHopDays: [{ name: 'Citra', day: 5 }] } }, rr)[0].day, 4, 'the Recipe Interview\'s On day 5 = 4 days after the start');
assert.equal(F.fermAdds(r2, rr, true)[0].what, 'Dry hop: 56 g Citra');
assert.equal(F.addDueAt({ startedAt: 1000, rows: rr }, { row: 1, off: 0 }), 1000 + 10 * DAY);
assert.equal(F.addDueAt({ startedAt: 1000, rows: [{ days: null }, {}] }, { row: 1, off: 0 }), null, 'after a row that holds: not known yet');

// ---- the Brain runs them
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fadds'));
fs.mkdirSync(path.join(d, 'scripts'));
const cfgFile = path.join(d, 'c.json');
fs.writeFileSync(cfgFile, JSON.stringify({ title: 'x', devices: [{ name: 'MB', connection: 'simulator' }], workspaces: [{ name: 'Fermenting', id: 'FM' }], elements: [
  { name: 'T1', type: 'temperature', sensor: 'simulated', units: '°C', workspace: 'Fermenting' },
  { name: 'FV1_Ctl', type: 'fermentor', fermentor: 'Fermentor_1', input: 'T1', target: 19, heatOffset: -1, coolOffset: 1, workspace: 'Fermenting', x: 200, y: 80, w: 190, h: 60 }],
graphics: [{ id: 'g1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', label: 'Fermentor 1', workspace: 'Fermenting', x: 40, y: 60, w: 130, h: 200 }] }));
const store = new Store(cfgFile, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const lines = []; eng.on('print', p => lines.push(p.text ?? p));
const until = async (f, ms = 5000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const g1 = () => store.config.graphics.find(x => x.name === 'Fermentor_1');
const ask = re => until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1' && re.test(x.label ?? '')));
addFermentProcesses(store, eng, false, Date.now());
store.config.brewDefaults = { units: 'Metric' };
store.config.recipe = { name: 'Warm Lager', ingredients: { yeasts: [{ name: 'W-34/70', type: 'Lager' }], hops: [{ name: 'Citra', kg: 0.05, use: 'dry hop', dryDays: 3 }] },
  ferment: [{ name: 'Primary', status: 'fermenting', tempC: 18, days: 10 }, { name: 'Cold Crash', status: 'lagering', tempC: 1, days: 3 }] };
g1().fermStatus = 'ready';
eng.write('t_hot', '//t\npick_fermentor\nstart_fermentor\n');
eng.start('t_hot', 'user');
const a = await until(() => eng.valveList().find(x => x.process === 't_hot' && x.choices)); eng.confirmValve(a.name, 'Fermentor_1');
const chk = await until(() => eng.valveList().find(x => x.process === 't_hot' && /^(Fermentor check|Recheck)/.test(x.label ?? ''))); if (chk) eng.confirmValve(chk.name, true);
// a warm lager: asked once
const q = await ask(/is a lager fermented at 18 °C\. Add a Diacetyl Rest after the Primary \(18 °C for 2 days\)\?/);
assert.ok(q, JSON.stringify(eng.valveList()));
assert.deepEqual(q.choices.map(c => c[1]), ['add', 'no']);
eng.confirmValve(q.name, 'add');
assert.ok(await until(() => g1().fermBatch?.rows?.length === 3 && !g1().fermBatch.drAsk));
assert.deepEqual(g1().fermBatch.rows.map(x => x.name), ['Primary', 'Diacetyl Rest', 'Cold Crash']);
// the dry hop: its 3 days end with the Diacetyl Rest, so it goes in on day 10 (2 days of it, then 1 more back in the Primary: day 9)
assert.deepEqual([g1().fermBatch.adds[0].row, g1().fermBatch.adds[0].off], [0, 9]);
assert.ok(!eng.valveList().some(x => x.process === 'Ferment_Fermentor_1'), 'nothing yet');
clock.jump(9 * DAY + 1000);
const dh = await ask(/Fermentor 1: Dry hop: 50 g Citra \(out again in 3 days\)\. Press Done when it is in\./);
assert.ok(dh, JSON.stringify(eng.valveList()));
eng.confirmValve(dh.name, true);
assert.ok(await until(() => g1().fermBatch.adds[0].done));
clock.jump(3 * DAY + 1000);
// the Cold Crash starts the same day: its FG comes first, then the pull
const fgA = await ask(/take a gravity reading \(the FG\)/); assert.ok(fgA); eng.confirmValve(fgA.name, true);
const pull = await ask(/take out the 50 g Citra now \(in for 3 days\)/);
assert.ok(pull, JSON.stringify(eng.valveList()));
eng.confirmValve(pull.name, true);
assert.ok(await until(() => g1().fermBatch.adds[0].pulled));
eng.stop('Ferment_Fermentor_1');
// a cold lager: added at the Fill, no question
g1().fermBatch = undefined; g1().fermStatus = 'ready';
store.config.recipe = { name: 'Cold Lager', ingredients: { yeasts: [{ type: 'Lager' }] } , interview: { primaryTempC: 10, primaryDays: 14 } };
eng.write('t_hot2', '//t\npick_fermentor\n');
eng.start('t_hot2', 'user');
const a2 = await until(() => eng.valveList().find(x => x.process === 't_hot2' && x.choices)); eng.confirmValve(a2.name, 'Fermentor_1');
const c2 = await until(() => eng.valveList().find(x => x.process === 't_hot2' && /^(Fermentor check|Recheck)/.test(x.label ?? ''))); if (c2) eng.confirmValve(c2.name, true);
assert.ok(await until(() => g1().fermBatch));
assert.deepEqual(g1().fermBatch.rows.map(x => x.name), ['Primary', 'Diacetyl Rest']); assert.equal(g1().fermBatch.drAsk, undefined);
console.log('fermadds ok');
process.exit(0);
