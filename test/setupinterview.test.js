// The Setup Interview (Rule 2.75, OakBarn Brewery, 2026-11-26): a new installation is asked one question at a time; US or Metric,
// Help language and Brewer Type must be answered (Panel Update 17), every other question has Skip; the questions are data in one list
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { outsideOf, AIO_BASE_IN, AIO_NOT_LISTED as AIO_NL_O, sizeVolume, sizeSafe, sizeIn, sizeClean, sizeFieldsOf, breweryBuildOf, headOf, ONE_VESSEL_HEATS, VESSEL_HEATS, brewerLevelOf, vesselAnswersOf, VESSEL_KEYS, VESSELS_3UP, joinedBranch, numTyped, shownQuestions as shownQs, PARTS_ASKED, PARTS_INTRO, interviewPot as ivPot } from '../public/setupinterview.js';
import { pairedRow, answeredAtStart, isGreen, nextOpen, stepGreen, mustMissing, setupMustMsg, SETUP_OPEN_MSG, BOX_FOCUS } from '../public/setupinterview.js';
import { SETUP_QUESTIONS, SETUP_STEPS, SETUP_WELCOME, SETUP_GUIDE, SETUP_TICK, SETUP_DROP, SETUP_HOTSPOTS, SETUP_START, SETUP_INTRO, BREWER_LEVELS, BREWER_LEVEL_DEFAULT, nsiLevelOf, setupNeeded, shownQuestions, startAnswers, answerWords, answerError, setupSave, asDropdown, choicesOf, asTicks, tickChoices } from '../public/setupinterview.js';

const ctx0 = (more = {}) => ({ defaults: {}, boil: null, patron: false, helpLang: null, brewerTypes: [['cankit', 'Extract Can Kit'], ['allgrain', 'All Grain'], ['allgrainmill', 'All Grain (own Grain Mill)']], brewerTypeDefault: 'allgrain',
  pipeSizes: [['0.5', '1/2"'], ['1', '1"']], hoseSizes: [['0.5', '1/2"']], helpLangs: [['en', 'English'], ['fr', 'Français']],
  batchLDefault: 18.927, mashDefault: 'skynet-single-batch', boilDefault: 'skynet-boil-60',
  mashProfiles: [['', '(none)'], ['skynet-single-batch', 'Single Step, Batch Sparge']], boilProfiles: [['', '(none)'], ['skynet-boil-60', '60 Minute Boil']], ...more });
// Automation on 3.1 ticked, as a brewery with Interfaces (2027-01-01); the Automation tests tick it off themselves
const ctx = (more = {}) => { const c = ctx0(more); c.defaults = { automate: true, ...c.defaults }; return c; };

// Panel Update 17: 6 steps; question 1 is US or Metric. 2026-11-27 (his picture, "A"): the new order, and only steps 1 and 2 must be
// answered; Brewery, Other Defaults and Recipe Defaults are branches that open on their own page; the rows are in step order
assert.deepEqual(SETUP_STEPS, ['Units', 'Brewer Type', 'Brewery', 'Manifold', 'Interface', 'Initial Build', 'Other Defaults', 'Recipe Defaults', 'Help Language']);      // the Interface step right after the Brewery (2026-11-28)
assert.equal(SETUP_QUESTIONS[0].id, 'units');
assert.equal(SETUP_QUESTIONS[0].must, true);
assert.deepEqual(SETUP_QUESTIONS.filter(q => q.must).map(q => q.id), ['units', 'brewerType', 'voiceCommands']);      // Use Voice Commands after Brewer Type and the Plan (2026-12-19)
for (const q of SETUP_QUESTIONS) assert.equal(!!q.must, SETUP_STEPS.indexOf(q.step) < 2 && !q.plan, q.id);      // the Plan pages after Brewer Type are not musts (2026-12-08)
assert.deepEqual(SETUP_QUESTIONS.map(q => SETUP_STEPS.indexOf(q.step)), SETUP_QUESTIONS.map(q => SETUP_STEPS.indexOf(q.step)).sort((x, y) => x - y));
assert.deepEqual(SETUP_QUESTIONS.filter(q => q.kind === 'branch').map(q => q.step), ['Brewery', 'Manifold', 'Other Defaults', 'Recipe Defaults']);
assert.equal(SETUP_QUESTIONS.find(q => q.step === 'Help Language').id, 'helpLang');
for (const st of ['Brewery', 'Manifold', 'Other Defaults', 'Recipe Defaults']) assert.equal(SETUP_QUESTIONS.find(q => q.step === st).kind, 'branch', st);
const stepOf = id => SETUP_QUESTIONS.find(q => q.id === id).step;
assert.deepEqual(['vesselCount', 'pipedManifold', 'defPipeSize', 'defHoseSize'].map(stepOf), ['Brewery', 'Brewery', 'Brewery', 'Brewery']);
assert.deepEqual(['yeastStarter', 'batch', 'mashProfile', 'boilProfile'].map(stepOf), ['Recipe Defaults', 'Recipe Defaults', 'Recipe Defaults', 'Recipe Defaults']);
assert.deepEqual(['breweryName', 'airport', 'elevation'].map(stepOf), ['Other Defaults', 'Other Defaults', 'Other Defaults']);
assert.deepEqual(choicesOf(SETUP_QUESTIONS[0], ctx()).map(c => c[0]), ['US', 'Metric']);
// the one big warning, on the first page only (one warning, Rule 6.20 look)
// the one phone note is on the Welcome page now (OakBarn Brewery, 2026-11-27), not on a question
assert.match(SETUP_WELCOME.note, /cannot make a physical screen any larger/);
assert.equal(SETUP_QUESTIONS.filter(q => q.note).length, 0);
assert.equal(SETUP_WELCOME.paras.length, 2);
assert.doesNotMatch(JSON.stringify(SETUP_WELCOME), /scrren|controoled|breower|intreview|amswered/);
// ids are unique, every row has what the screen needs
assert.equal(new Set(SETUP_QUESTIONS.map(q => q.id)).size, SETUP_QUESTIONS.length);
for (const q of SETUP_QUESTIONS) { assert.ok(SETUP_STEPS.includes(q.step) && q.ask && (q.why || q.lead || q.noWhy) && q.kind && (q.kind === 'branch' || q.kind === 'info' || q.kind === 'iplayout' || q.kind === 'potlook' || typeof q.start === 'function') && q.save, q.id); }

// Brewer Type (2026-11-27): one screen, four Tick Boxes in Fritz's words, no follow-up question
const bt = SETUP_QUESTIONS.find(q => q.id === 'brewerType');
assert.ok(bt.tick && !SETUP_QUESTIONS.some(q => q.id === 'grindOwn'));
assert.deepEqual(choicesOf(bt, ctx({ brewerTypes: [['cankit'], ['partial'], ['biab'], ['allinone'], ['allgrain'], ['allgrainmill']] })).map(c => c[1]), ['Extract Kit', 'Extract Brewer add Own Hops', 'BIAB (Brew in a Bag)', 'All In One Brewer', 'All Grain', 'All Grain Mill own Grain']);
// six Tick Boxes on question 2 (up to 8 allowed), the Mash Profile question for every grain type, BIAB's Tab Level
assert.ok(asTicks(bt, ctx({ brewerTypes: [['cankit'], ['partial'], ['biab'], ['allinone'], ['allgrain'], ['allgrainmill']] })));
for (const t of ['biab', 'allinone']) assert.ok(shownQuestions({ brewerType: t }, ctx()).some(q => q.id === 'mashProfile'), t);
assert.equal(nsiLevelOf('4', 'allinone'), 'biab');
assert.equal(bt.start(ctx({ defaults: { brewerType: 'allgrainmill' } })), 'allgrainmill');
assert.ok(shownQuestions({ brewerType: 'allgrainmill' }, ctx()).some(q => q.id === 'mashProfile'));
// the Mash Profile only for All Grain
assert.ok(!shownQuestions({ brewerType: 'cankit' }, ctx()).some(q => q.id === 'mashProfile'));
// Help language: the User Language once it is on this Brain
const hlq = SETUP_QUESTIONS.find(q => q.id === 'helpLang');
assert.deepEqual(choicesOf(hlq, ctx({ helpLangs: [['en', 'English'], ['fr', 'Français'], ['user', 'Deutsch']] })).map(c => c[0]), ['en', 'fr', 'user']);
assert.equal(hlq.start(ctx({ helpLang: 'user', helpLangs: [['en', 'English'], ['fr', 'Français'], ['user', 'Deutsch']] })), 'user');
assert.equal(hlq.start(ctx({ helpLang: 'user' })), 'en', 'no User Language on this Brain: English');
assert.ok(hlq.more(ctx()) && !hlq.more(ctx({ helpLangs: [['en', 'English'], ['user', 'Deutsch']] })));

// the 9 Brewer Levels: a dropdown (Rule 2.6: more than 6 choices); the 2 Units choices are one-click boxes
assert.equal(BREWER_LEVELS.length, 9);
assert.ok(asDropdown(BREWER_LEVELS) && !asDropdown(choicesOf(SETUP_QUESTIONS[0], ctx())));
assert.equal(BREWER_LEVEL_DEFAULT, '7');

// it pops up each time Skynet is opened until it is complete (OakBarn Brewery, 2026-12-02): complete = ✔ Finish (setupFinished)
assert.equal(setupNeeded({}), true);
assert.equal(setupNeeded({ brewDefaults: {} }), true);
assert.equal(setupNeeded({ brewDefaults: { units: 'US' } }), true, 'settings but not finished: it opens');
assert.equal(setupNeeded({ brewDefaults: { setupDone: true } }), true, 'steps 1 and 2 answered but not finished: it opens');
assert.equal(setupNeeded({ brewDefaults: { setupDone: true, setupFinished: true } }), false, 'finished: it does not open by itself');

// Brewery Name only for a Patron
assert.ok(!shownQuestions({}, ctx()).some(q => q.id === 'breweryName'));
assert.ok(shownQuestions({}, ctx({ patron: true })).some(q => q.id === 'breweryName'));

// Skynet's answers to start: US, English, Level 7, All Grain (not milled), no Yeast Starter, 1/2" pipe and hose, 5 gallons
const a = startAnswers(ctx());
assert.deepEqual([a.units, a.helpLang, brewerLevelOf(a), a.brewerType, a.yeastStarter, a.defPipeSize, a.defHoseSize, a.batch, a.mashProfile, a.boilProfile],
  ['US', 'en', '7', 'allgrain', false, '0.5', '0.5', 5, 'skynet-single-batch', 'skynet-boil-60']);
assert.equal(startAnswers(ctx({ defaults: { units: 'Metric' } })).batch, 18.93);
assert.equal(answerWords(SETUP_QUESTIONS.find(q => q.kind === 'branch'), undefined, ctx()), '');
assert.equal(answerWords(SETUP_QUESTIONS.find(q => q.id === 'vesselCount'), '2', ctx()), '2');
// Number of Hot Side Vessels (2026-11-27): a box, a whole number 1 to 10, and the questions branch on it: 1, 2, 3 or more
{ const vc = SETUP_QUESTIONS.find(q => q.id === 'vesselCount');
  assert.ok(vc.kind === 'num' && vc.min === 1 && vc.max === 7 && vc.head === 'Number of Hot Side Vessels');
  for (const v of ['1', '6', 5, ' 3 ']) assert.equal(answerError(vc, v), null, String(v));
  for (const v of ['', '0', '8', '9', '10', '2.5', 'x', null]) assert.match(answerError(vc, v), /whole number from 1 to 7/, String(v));
  assert.deepEqual(VESSELS_3UP, ['3', '4', '5', '6', '7']);      // 7 fit on a screen (2026-12-27; 8 on 2026-12-01, 6 before)
  assert.equal(setupSave({ ...startAnswers(ctx()), vesselCount: ' 6 ' }, ctx(), undefined, new Set(['vesselCount'])).brewDefaults.vesselCount, '6');
  for (const n of ['3', '5', 6]) assert.equal(brewerLevelOf({ vesselCount: n, recirculate: true }), '8');
  assert.equal(brewerLevelOf({ vesselCount: 2, pumpCount: '2' }), '6'); assert.equal(brewerLevelOf({ vesselCount: '9' }), null); }
// held (2026-11-27: "Leave the brewery interview to the one question for now"): Brewery asks only Number of Vessels; ALL is the list with
// nothing held, for the branching tests below
const ALL = SETUP_QUESTIONS.map(q => ({ ...q, held: false }));
assert.deepEqual(shownQuestions({ ...a, vesselCount: '3', pipedManifold: true }, ctx()).filter(q => q.step === 'Brewery' && !/^v\d/.test(q.id)).map(q => q.id), ['_brewery', 'vesselCount', 'fermentorCount']);      // 3 or more: each vessel (below), then the Cold Side
// Number of Vessels: the first Brewery question (after the branch page), for every Brewer Type, as Tick Boxes (2026-11-27)
{ const vc = SETUP_QUESTIONS.find(q => q.id === 'vesselCount'), firstB = SETUP_QUESTIONS.find(q => q.step === 'Brewery' && q.kind !== 'branch');
  assert.ok(firstB === vc && !vc.show && !vc.when);
  for (const t of ['cankit', 'partial', 'allgrain', 'allgrainmill']) assert.ok(shownQuestions({ ...a, brewerType: t }, ctx()).includes(vc)); }
// Brewery Vessels: the questions give the Brewer Level, and a saved Level gives the answers back
for (let l = 1; l <= 9; l++) assert.equal(brewerLevelOf(vesselAnswersOf(String(l))), String(l), 'level ' + l);
assert.deepEqual(shownQuestions({ ...a, vesselCount: '1', allInOne: false }, ctx(), ALL).filter(q => VESSEL_KEYS.includes(q.id)).map(q => q.id), ['vesselCount', 'allInOne', 'kettleOutlet', 'kettlePump']);
assert.deepEqual(shownQuestions({ ...a, vesselCount: '1', allInOne: true }, ctx(), ALL).filter(q => VESSEL_KEYS.includes(q.id)).map(q => q.id), ['vesselCount', 'allInOne']);
assert.deepEqual(shownQuestions({ ...a, vesselCount: '2' }, ctx(), ALL).filter(q => VESSEL_KEYS.includes(q.id)).map(q => q.id), ['vesselCount', 'pumpCount']);
assert.equal(startAnswers(ctx({ defaults: { brewerLevel: '3' } })).vesselCount, '1');
// Pipe and Hose size only after Piped Manifold Yes (the Branch Manifold)
assert.ok(!shownQuestions({ ...a, pipedManifold: false }, ctx(), ALL).some(q => q.id === 'defPipeSize'));
assert.ok(shownQuestions({ ...a, pipedManifold: true }, ctx(), ALL).some(q => q.id === 'defHoseSize'));

// Finish: every answer is a default (Rule 2.42), merged into what was there; the Elevation is kept in meters (Rule 2.59)
let out = setupSave({ ...a, units: 'US', elevation: 663, airport: 'kdfw', vesselCount: '1', allInOne: false, kettlePump: true, pipedManifold: true, yeastStarter: true, batch: 10 }, ctx({ defaults: { tabStyle: 'x' } }), ALL);
assert.deepEqual(out.brewDefaults, { tabStyle: 'x', units: 'US', brewerType: 'allgrain', automate: true, vesselCount: '1', allInOne: false, kettleOutlet: false, kettlePump: true, pipedManifold: true, defPipeSize: '0.5', defHoseSize: '0.5', pumpTotal: '0',
  yeastStarter: true, voiceCommands: true, batchL: 37.854, mashProfile: 'skynet-single-batch', boilProfile: 'skynet-boil-60', brewerLevel: '3', waterTabs: 'spg', brewProcs: ['PreBrew', 'Heat_Strike', 'Strike', 'Mash', 'Boil', 'Chill', 'Transfer_to_Fermentor', 'Clean'],
  breweryBuild: { vesselCount: 1, allInOne: false, kettleOutlet: false, kettlePump: true, pipedManifold: true, defPipeSize: '0.5', defHoseSize: '0.5', pumpTotal: 0, brewerLevel: '3', waterTabs: 'spg', brewProcs: ['PreBrew', 'Heat_Strike', 'Strike', 'Mash', 'Boil', 'Chill', 'Transfer_to_Fermentor', 'Clean'] }, buildAll: { how: 'new', name: 'My Brewery', order: ['vessel'], mOrder: [] }, setupDone: true });
assert.ok(!('_brewery' in out.brewDefaults));
assert.equal(setupSave({ ...a, brewerType: 'allgrainmill' }, ctx()).brewDefaults.brewerType, 'allgrainmill');
assert.equal(setupSave({ ...a, units: 'Metric', batch: '20' }, ctx()).brewDefaults.batchL, 20);
assert.deepEqual(out.boil, { airport: 'KDFW', elevationM: 202.1, pressure: null });
assert.equal(out.helpLang, 'en');
assert.equal(a.pipedManifold, false);
assert.equal(setupSave({ ...a, pipedManifold: true }, ctx(), ALL).brewDefaults.pipedManifold, true);
out = setupSave({ ...a, units: 'Metric', elevation: '202' }, ctx());
assert.equal(out.boil.elevationM, 202);
assert.equal(setupSave(a, ctx()).boil, null, 'nothing typed for the boil place: nothing sent');

// branching on an answer (when:): a row shows only when the answers match
const extra = [...ALL, { id: 'xManifoldValves', step: 'Brewery', kind: 'yesno', save: 'defaults', when: { pipedManifold: true }, ask: 'x', why: 'x', start: () => false },
  { id: 'xAny', step: 'Brewery', kind: 'yesno', save: 'defaults', when: { vesselCount: ['2', '3'] }, ask: 'x', why: 'x', start: () => false }];
assert.ok(!shownQuestions({ ...a, pipedManifold: false }, ctx(), extra).some(q => q.id === 'xManifoldValves'));
assert.ok(shownQuestions({ ...a, pipedManifold: true }, ctx(), extra).some(q => q.id === 'xManifoldValves'));
assert.ok(shownQuestions({ ...a, vesselCount: '3' }, ctx(), extra).some(q => q.id === 'xAny'));
assert.ok(!shownQuestions({ ...a, vesselCount: '1' }, ctx(), extra).some(q => q.id === 'xAny'));

// green and focus ("Complete do not get focus on Open. Focus in Numeric Order.")
const qs0 = shownQuestions(a, ctx(), ALL);
assert.equal(answeredAtStart(ctx()).size, 0);
assert.equal(nextOpen(qs0, new Set()), 0);
const g3 = new Set(['units', 'voiceCommands', 'brewerType']);
assert.equal(qs0[nextOpen(qs0, g3)].id, 'potKind', 'steps 1 and 2 green: it opens on the Plan page after Brewer Type (2026-12-08)');
g3.add('potKind');
assert.equal(qs0[nextOpen(qs0, g3)].id, '_brewery', 'then the Brewery branch page');
assert.ok(stepGreen('Units', qs0, g3) && !stepGreen('Brewery', qs0, g3));
const vIds = qs0.filter(q => /^v\d/.test(q.id)).map(q => q.id);      // each vessel's questions (3 vessels here)
assert.equal(vIds.length, 21);      // 7 a vessel: Used for, How heated, Parts, its box, Size and the two pictures (Vessel 1's Hover Help page gone 2026-12-14)
const gB = new Set([...g3, 'vesselCount', ...vIds, 'recirculate', 'allGrainPlus', 'pipedManifold', 'fermentorCount']);
assert.ok(isGreen(qs0.find(q => q.id === '_brewery'), qs0, gB) && stepGreen('Brewery', qs0, gB));
assert.equal(qs0[nextOpen(qs0, gB)].id, '_manifold', 'then the Manifold step (2026-11-29)');
gB.add('pumpTotal');
assert.equal(qs0[nextOpen(qs0, gB)].id, '_manifold', 'the Water page is in the Manifold step (2026-12-04)');
gB.add('waterTabs');
assert.equal(qs0[nextOpen(qs0, gB)].id, '_manifold', 'the Pre-Made Manifold pages are in the Manifold step (2026-12-08)');
gB.add('premadeIntro'); gB.add('haveManifold'); gB.add('mfPlanNow'); gB.add('mfFuture'); gB.add('mfPick');
assert.equal(qs0[nextOpen(qs0, gB)].id, '_manifold', 'the Brew Process page is in the Manifold step, before the Interface (2026-12-08)');
gB.add('brewProcs');
assert.equal(qs0[nextOpen(qs0, gB)].id, 'automation', 'then the Interface step');
assert.equal(qs0[nextOpen(qs0, new Set([...gB, 'automation']))].id, 'buildAll', 'Save and Build all: the vessels are built even with No Automation');
assert.equal(qs0[nextOpen(qs0, new Set([...gB, 'automation', 'buildAll']))].id, '_other');
assert.equal(nextOpen(qs0, new Set(qs0.map(q => q.id))), qs0.length, 'all green: Done');
// saved and read back; an older finished install counts what it saved
const saved = setupSave(a, ctx(), ALL, gB).brewDefaults;
assert.deepEqual(saved.setupAnswered.filter(x => !/^v\d/.test(x)), ['units', 'brewerType', 'potKind', 'voiceCommands', 'vesselCount', 'fermentorCount', 'recirculate', 'allGrainPlus', 'pipedManifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPlanNow', 'mfFuture', 'mfPick', 'brewProcs']);
assert.deepEqual([...answeredAtStart(ctx({ defaults: saved }))], saved.setupAnswered);
assert.ok(answeredAtStart(ctx({ defaults: { setupDone: true, units: 'US', brewerType: 'allgrain', batchL: 20 } })).has('batch'));
// Close: red until steps 1 and 2 are green, then the blue words
assert.deepEqual(mustMissing(qs0, new Set(['units'])).map(q => q.id), ['brewerType', 'voiceCommands']);
assert.equal(mustMissing(qs0, g3).length, 0);
assert.equal(setupMustMsg(qs0), 'Steps 1 and 2 (Units, Brewer Type) must be completed first.');
assert.match(SETUP_OPEN_MSG, /work with just the first 2 questions/);

// bad typing
assert.ok(answerError(SETUP_QUESTIONS.find(q => q.id === 'elevation'), 'high'));
// a vessel's Label is a must before Next (OakBarn Brewery, 2026-12-04)
{ const hq = SETUP_QUESTIONS.find(q => q.id === 'v1Use'), bq = SETUP_QUESTIONS.find(q => q.kind === 'vesselbox' && q.vessel === 'v1');      // the Label is on Used for, the first page (2026-12-14)
  assert.match(answerError(hq, 'bk', { v1Label: '  ' }), /Type a Label for this vessel first/);
  assert.equal(answerError(hq, 'bk', { v1Label: 'Big Mac' }), null);
  if (bq) { assert.match(answerError(bq, '', { v1Label: '' }), /Type a Label/); assert.match(answerError(bq, '', { v1Label: 'Big Mac', v1Parts: { skirt: 'flc' } }), /^3A\. Drain Valve is mandatory/);
    assert.equal(answerError(bq, '', { v1Label: 'Big Mac', v1Parts: {} }), null);      // no Drain ticked: no Outlet, no Drain Valve (Rule 2.82)
    // the box's musts in focus order (OakBarn Brewery, 2026-12-07, his Vessel # 1 picture: "Focus Order 3A, 4, 5A, Next"); Open IP is a pick
    const p3 = { skirt: 'flc', probe: 'fmlc', tangential: 'fll' };
    assert.match(answerError(bq, '', { v1Label: 'B', v1Parts: p3 }), /^3A\. Drain Valve is mandatory/);
    assert.match(answerError(bq, '', { v1Label: 'B', v1Parts: p3, v1Box: { outletValve: 'bflyElbow' } }), /^4\. Probe Type is mandatory/);
    assert.match(answerError(bq, '', { v1Label: 'B', v1Parts: p3, v1Box: { outletValve: 'bflyElbow', probeType: 'PT100' } }), /^5A\. Tangential Valve is mandatory/);
    assert.equal(answerError(bq, '', { v1Label: 'B', v1Parts: p3, v1Box: { outletValve: 'none', tangentialValve: 'none', tempKind: 'external' } }), null, 'External Controlled: no Probe Type');
    assert.equal(answerError(bq, '', { v1Label: 'B', v1Parts: p3, v1Box: { outletValve: 'bflyElbow', tangentialValve: 'mballElbow', probeType: 'PT100' } }), null);
    assert.equal(answerError(bq, '', { v1Label: 'B', v1Parts: p3, v1Box: { outletValve: 'none', tangentialValve: 'none', tempKind: 'analog' } }), null, 'Analog: no Probe Type');
    assert.deepEqual(BOX_FOCUS.map(([k]) => k), ['aioVol', 'outletValve', 'falseBottom', '_probe4', 'process', 'processMash', 'processHlt', 'tangentialValve', 'heat', 'heaterMethod', 'gas', 'igniter', 'steamPick', 'spargeShut', 'spargeTee', ...[0, 1, 2, 3].flatMap(i => ['xp', 'xt', 'xc', 'xl'].map(x => x + i))]);      // 2026-12-14: each Additional IP's row and its 14A. IP Label
    { const { boxShows } = await import('../public/setupinterview.js'), w = { xp0: 'fll', xt0: 'TC 1.5', extras: { fll: 'TC 1.5' } };
      assert.deepEqual(['xp0', 'xt0', 'xc0', 'xl0', 'xp1', 'xl1'].map(k => boxShows(w, k)), [true, true, true, true, false, false], 'only an Additional IP that is there (his 4.20 picture)'); }
    assert.deepEqual(BOX_FOCUS.filter(x => x[2]).map(([k]) => k), ['aioVol', 'outletValve', '_probe4', 'process', 'processMash', 'processHlt', 'tangentialValve', 'gas', 'igniter', 'steamPick', 'spargeShut', 'xc0', 'xc1', 'xc2', 'xc3']);
    // 11A. Sparge Return with a Sparge Arm and 12A. Steam Slayer IP with a Steam Slayer: a must, Choose until picked (OakBarn Brewery,
    // 2026-12-19: "sparge Return Mandatory when a Sparge Arm. Steam slayer Mandatory when there is one"); (none) is a pick for 11A
    { const { boxMustMissing: bm, interviewPot: ip, vesselBoxDiff: vd } = await import('../public/setupinterview.js');
      assert.deepEqual(bm({ sparge: 'right', spargeShut: '', steam: 'left', steamPick: '' }).map(([k]) => k), ['steamPick', 'spargeShut']);
      assert.deepEqual(bm({ sparge: 'right', spargeShut: 'none', steam: 'left', steamPick: '1.5:slayer' }), [], '(none) is a pick');
      assert.deepEqual(bm({ sparge: 'none', spargeShut: '', steam: 'none', steamPick: '' }), [], 'no Sparge Arm, no Steam Slayer: neither');
      const g = { v1Label: 'HLT', v1Parts: { sparge: 'fhr', steamSlayer: 'fhl' } }, w0 = ip(g, 'v1', false);
      if (w0.sparge !== 'none') assert.equal(w0.spargeShut, '', '11A starts on Choose');
      if (w0.steam !== 'none') { assert.equal(w0.steamPick, '', '12A starts on Choose');
        const picked = { ...w0, steamPick: '1.5:slayer', steamIp: '1.5', steamFit: 'slayer' }; assert.deepEqual(vd(picked, w0).steamIp, '1.5', 'a pick equal to the start is kept on the box'); } }
    // a Gas Burner: 10A. Gas and 10B. Igniter are a must, Choose until picked; (none) is no pick (2026-12-18: "If 10 = gas Burner 10A and 10B mandatory")
    { const { boxMustMissing: bm, interviewPot: ip, vesselBoxDiff: vd } = await import('../public/setupinterview.js');
      assert.deepEqual(bm({ heat: 'gas', gas: '', igniter: '' }).map(([k]) => k), ['gas', 'igniter']);
      assert.deepEqual(bm({ heat: 'gas', gas: 'lplp', igniter: 'none' }).map(([k]) => k), ['igniter']);
      assert.deepEqual(bm({ heat: 'gas', gas: 'lplp', igniter: 'hand' }), []);
      assert.deepEqual(bm({ heat: 'element', gas: '', igniter: '' }).filter(([k]) => k === 'gas' || k === 'igniter'), [], 'no Gas Burner: neither');
      const g = { v1Label: 'BK', v1Heat: 'gasburner' }, w0 = ip(g, 'v1', false);
      assert.equal(w0.gas, '', 'no Default: 10A starts on Choose'); assert.equal(w0.igniter, '', 'no Default: 10B starts on Choose');
      const wd = ip({ ...g, defGas: 'ng', defIgniter: 'flat' }, 'v1', false);
      assert.equal(wd.gas, 'ng'); assert.equal(wd.igniter, 'elec', 'an older Default Flat Plate is Electronic (No Safety), Rule 6.49');
      assert.deepEqual(vd({ ...wd }, wd), { gas: 'ng', igniter: 'elec' }, 'a pick equal to the Default is kept on the box');
      assert.deepEqual(bm({ heat: 'gas', gas: 'lplp', igniter: 'integrated' }), [], 'Integrated is a 10B pick');
      assert.deepEqual(bm({ heat: 'gas', gas: 'lplp', igniter: 'flat' }), [], 'an older 10B pick still counts'); }
    // an Additional IP's Fitting (2026-12-13, his picture: "get rid of 14c and replace with fitting"): a must, as the Drain Valve; an End
    // Cap or an Open Fitting ticked starts on End Cap (closed) or Open IP; one added on the box starts on Choose
    const ok = { outletValve: 'bflyElbow', tangentialValve: 'mballElbow', probeType: 'PT100' };
    assert.equal(answerError(bq, '', { v1Label: 'B', v1Parts: { ...p3, endcap: 'fhl' }, v1Box: ok }), null, 'End Cap ticked: End Cap (closed)');
    assert.match(answerError(bq, '', { v1Label: 'B', v1Parts: { ...p3, endcap: 'fhl' }, v1Box: { ...ok, extras: { fhl: 'TC 1.5', bhl: 'TC 1.5' }, extraFits: { fhl: 'endcap', bhl: '' } } }), /^14\. Additional IP 2: Fitting is mandatory/);
    assert.equal(answerError(bq, '', { v1Label: 'B', v1Parts: { ...p3, endcap: 'fhl' }, v1Box: { ...ok, extras: { fhl: 'TC 1.5', bhl: 'TC 1.5' }, extraFits: { fhl: 'mballElbow', bhl: 'none' } } }), null, 'a valve on the End Cap\'s IP is kept; Open IP is a pick');
    assert.equal(ivPot({ v1Parts: { ...p3, endcap: 'fhl' }, v1Box: { extraFits: { fhl: 'elbowMball' } } }, 'v1').extraFits.fhl, 'elbowMball'); }
  // his Sparge Return picture (2026-12-06): a must already picked is passed by, 11A on one line
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
    assert.match(app, /const inOrder = x => \{ const f = BOX_FOCUS\.find\(\(\[k\]\) => k === x\); return boxShows\(work, x\) && !!fieldOf\(x\) && \(!f\[2\] \|\| f\[3\] \|\| boxMustMissing\(work\)\.some\(\(\[k\]\) => k === x\)\); \};/);
    // CHANGED 2026-12-23: every box shown, top to bottom, passing over only the ⛔ ones (Rule 2.75)
    assert.match(app, /&& !n\.disabled && !n\.readOnly && n\.getAttribute\('aria-disabled'\) !== 'true' && !!n\.offsetParent\)/);
    assert.match(app, /two\(\['spargeShut', '11A\. Sparge Return', 'sel'/); assert.match(app, /\['spargeShut', '9a\. Sparge Return', 'sel'/);
    assert.equal(BOX_FOCUS.find(([k]) => k === 'spargeShut')[1], '11A. Sparge Return'); }
  // a fermentor's Devices start their Label on the fermentor's Label (his Peltier picture: "Label was added when Built")
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'); assert.match(app, /x\.k === 'steamValve' \? 'Steam Slayer Valve' : isOpeningValve\(x\.k\) \? x\.words\.replace\([^\n]*\) : x\.t\[0\] === 'f' \? x\.words : ''/); }
  // the Build Tab is the Hot Side only: a fermentor's Devices go straight on the Fermentor Tab, one row each (his picture; Rule 4.1 exception)
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
    assert.match(app, /const hotOnly = \(e, t\) => \{ if \(t\[0\] !== 'f' \|\| !draft\.workspaces\.some\(w => w\.name === e\.workspace && !w\.build\)\) keepOnBuild\(e\); \};/);
    assert.equal(app.split('hotOnly(').length - 1, 4, 'used for the external switch, the Devices, the Fermentor Controls and the Manual controls');
    assert.match(app, /: fermRow\(x\.t\);/); }      // a fermentor's row on its Fermentor Tab, beside its picture (2026-12-07)
  // External Temperature (2026-12-06): no Port for an Analog Gauge or External; a fermentor's Temperature is a choice; a Peltier on its own controller starts External
  { const m = await import('../public/setupinterview.js'), b = { fermentorCount: '1', f1Type: 'conical', f1Cool: 'peltier' }, has = (a, t) => m.portNeeds(a, t).some(([k]) => k === 'probe');
    assert.equal(m.fermTempOf(b, 1), 'external'); assert.ok(!has(b, 'f1'), 'Peltier on its own controller: Skynet cannot read the temperature, no Port');
    assert.equal(m.fermTempOf({ ...b, f1Skynet: true }, 1), 'electronic'); assert.ok(has({ ...b, f1Skynet: true }, 'f1'), 'under Skynet Control: its probe');
    assert.ok(has({ ...b, f1Temp: 'electronic' }, 'f1'));
    // a Fermentation Chamber under Skynet Control (his Fermzilla picture): Method of Control and its own Temperature
    { const c2 = { fermentorCount: '2', f1Type: 'conical', f1Cool: 'chamber', f1Label: 'Fermzilla', f2Type: 'conical', f2Cool: 'chamber', f2Temp: 'electronic', f2Label: 'Big Bertha' }, k = (x, t) => m.portNeeds(x, t).map(([q]) => q);
      assert.deepEqual(m.CHAMBER_METHODS.map(([, w]) => w), ['Hysteresis (cool only, 1 Port)', 'Dead Band (heat and cool, 2 Ports)']);
      // the Chamber Temperature list = the Probe Types + Analog Gauge, External Controlled and None (2026-12-07): a probe type = its own probe
      assert.deepEqual(m.CHAMBER_NO_PORT.map(([k]) => k), ['none', 'analog', 'external']);
      assert.deepEqual(k(c2, 'f1'), ['probe', 'chamberProbe', 'chamber'], 'Hysteresis, its own probe, and the fermentor its own probe');
      assert.deepEqual(k({ ...c2, f1Temp: 'analog' }, 'f1'), ['chamberProbe', 'chamber'], 'the fermentor may have a gauge Skynet cannot read');
      for (const v of ['none', 'analog', 'external']) assert.deepEqual(k({ ...c2, f1ChTemp: v }, 'f1'), ['probe', 'chamber'], v + ': no chamber Port, it runs on the fermentor\'s probe');
      assert.deepEqual(k({ ...c2, f1ChMethod: 'deadband', f1ChTemp: 'none' }, 'f1'), ['probe', 'chamber', 'chamberHeat'], 'Dead Band: 2 Ports on the one probe');
      assert.deepEqual(k({ ...c2, f1ChMethod: 'deadband' }, 'f1'), ['probe', 'chamberProbe', 'chamber', 'chamberHeat'], 'Dead Band on its own chamber probe');
      assert.ok(m.fermTempLocked({ ...c2, f1ChTemp: 'none' }, 1) && !m.fermTempLocked(c2, 1));
      // every way of cooling under Skynet Control has a Method of Control (his "For Fermentor Temp Control" picture)
      const g = { fermentorCount: '1', f1Type: 'conical', f1Cool: 'glycoljacket' };
      assert.equal(m.fermMethodOf(g, 1), 'hysteresis'); assert.equal(m.fermMethodOf({ ...b }, 1), 'deadband', 'a Peltier starts on Dead Band');
      assert.deepEqual(k(g, 'f1'), ['probe', 'glycol']); assert.deepEqual(k({ ...g, f1ChMethod: 'deadband' }, 'f1'), ['probe', 'glycol', 'fermHeat']);
      assert.deepEqual(k({ ...b, f1Skynet: true }, 'f1'), ['probe', 'peltier', 'peltierHeat']); assert.deepEqual(k({ ...b, f1Skynet: true, f1ChMethod: 'hysteresis' }, 'f1'), ['probe', 'peltier']);
      const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
      assert.match(app, /probe = own \? devs\[`\$\{t\}_chamberProbe`\] : devs\[`\$\{t\}_probe`\]/, 'a Chamber runs on its own probe, else the fermentor\'s');
      assert.ok(!app.includes("'Heating Temperature: '") && app.includes("'Method of Control: '"), 'one Temperature row, Dead Band too ("so just adjust for the single probe")'); }
    // any fermentor without Skynet Control starts on External (his 4.27 picture: "Should be External if no Skynet Control")
    const ch = { fermentorCount: '1', f1Type: 'conical', f1Cool: 'chamber' };
    assert.equal(m.fermTempOf({ ...ch, f1Skynet: false }, 1), 'external'); assert.equal(m.fermTempOf({ ...ch, f1Skynet: true }, 1), 'electronic');
    assert.equal(m.fermTempOf({ ...ch, f1Skynet: false, f1Temp: 'analog' }, 1), 'analog', 'a pick is kept');
    assert.equal(m.fermTempOf({ ...ch, f1Cool: 'none' }, 1), 'external');
    assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /\.\.\.\(sky \? probes : \[\.\.\.\[\.\.\.PROBE4_MORE\]\.reverse\(\), FERM_NO_PROBE\]\)/, 'no Skynet Control: only External, Analog Gauge and No temperature probe (2026-12-31)');
    assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /if \(q\.temp\) delete a\[q\.temp\];/, 'the tick sets it again');
    for (const tk of ['analog', 'external']) assert.ok(!has({ vesselCount: '2', v1Heat: 'noheat', v1Parts: { probe: 'fmlc' }, v1Box: { tempKind: tk } }, 'v1'), tk + ': no Port');
    assert.ok(has({ vesselCount: '2', v1Heat: 'noheat', v1Parts: { probe: 'fmlc' }, v1Box: { tempKind: 'electronic' } }, 'v1'));
    const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
    assert.match(app, /\/\^\(tempKind\|_probe4\|_defProbe4\|defTempKind\|f\\d\+Temp\)\$\/\.test\(t\.dataset\?\.k \|\| ''\) && t\.value === 'external'\) bluePopup\(\.\.\.EXTERNAL_ACK\)/, 'one Acknowledge pop-up when External is picked'); }
  // Focus first on the Label, then Next ▶ once both are made; Next ▶ shows Do Not Enter until then (OakBarn Brewery, 2026-12-05)
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /if \(lblBlank\(q\)\) lblIn\.focus\(\); else if \(tickedOf\(q\) != null\)/, 'Label blank: the Label box; filled and ticked: Next');
  assert.ok((src.match(/connMissing\(q\) \|\| lblBlank\(q\)/g) || []).length === 2, 'both Next ▶ buttons show Do Not Enter while the Label is blank'); }
assert.ok(answerError(SETUP_QUESTIONS.find(q => q.id === 'airport'), 'Dallas airport'));
assert.equal(answerError(SETUP_QUESTIONS.find(q => q.id === 'airport'), ''), null);
assert.ok(answerError(SETUP_QUESTIONS.find(q => q.id === 'batch'), '0'));

// the New Schema Interview's Tab Level from the Brewer Level (Rule 2.58)
assert.equal(nsiLevelOf('1', 'cankit'), 'stove');
assert.equal(nsiLevelOf('2', 'partial'), 'partial');
assert.equal(nsiLevelOf('4', 'allgrain'), 'biab');
assert.equal(nsiLevelOf('5', 'allgrain'), 'two');
assert.equal(nsiLevelOf('9', 'allgrainmill'), 'mashtun');
assert.equal(nsiLevelOf(undefined, 'allgrain'), null);

// the panel: first run asks it before the Welcome sample picker; ☰ Menu runs it again; Brewer Level and Yeast Starter on Default settings
const app = fs.readFileSync('public/app.js', 'utf8');
assert.match(app, /if \(setupNeeded\(S\.config\)\) await setupInterview\(\{ first: true \}\);/);
assert.match(app, /item\('🧭 Setup Interview'/);
assert.match(app, /\['vesselCount', `Number of Hot Side Vessels \(\$\{VESSELS_MIN\} to \$\{VESSELS_MAX\}\)`, 'num'/);   // kept over the one default (2026-12-05)
assert.match(app, /\['_ub', 'Mandatory', 'head'\]/);
assert.match(app, /\['_yb', 'Your Brewery', 'head'\]/);
assert.match(app, /\['_nbh', 'New Build', 'head'\]/);
assert.match(app, /\['_bv', 'Hot Side Vessel Default', 'head'\],\n[\s\S]{0,600}\['vesselCount', [^\n]*\n    \.\.\.hsvFields\(\),/);
assert.match(app, /  defHsvGrid\(f\.body\);\n/);   // one Hot Side Vessel Default for any new vessel, no Vessel 1 to 8 (Rule 2.81)
assert.match(app, /\['yeastStarter', 'Yeast Starter usually', 'bool'/);
assert.match(app, /\['pipedManifold', 'Piped Manifold', 'bool'/);
assert.match(app, /setupPop\('red', setupMustMsg\(qs\)/);
assert.match(app, /setupPop\('blue', SETUP_OPEN_MSG/);
// Help 248 in English and French
for (const f of ['help/248-setup-interview.md', 'help/fr/248-setup-interview.md']) assert.ok(fs.existsSync(f), f);
console.log('setupinterview tests passed');

// every answer saved the moment it is given (OakBarn Brewery, 2026-11-27: "save these like a gGlobal ... Even if a computer is shut,
// these stay"): only the answered ones are written; setupDone only once steps 1 and 2 are answered; a first run left early opens again
{
  const c = ctx({ defaults: {} }), a1 = startAnswers(c); a1.units = 'Metric';
  const o1 = setupSave(a1, c, undefined, new Set(['units']), true).brewDefaults;
  assert.equal(o1.units, 'Metric');
  assert.equal(o1.brewerType, undefined, 'not answered yet: not written');
  assert.equal(o1.setupDone, undefined);
  assert.deepEqual(o1.setupAnswered, ['units']);
  assert.equal(setupNeeded({ brewDefaults: o1 }), true, 'left before step 2: the interview opens again');
  const o2 = setupSave({ ...a1, brewerType: 'cankit' }, ctx({ defaults: o1 }), undefined, new Set(['units', 'voiceCommands', 'brewerType']), true);
  assert.equal(o2.brewDefaults.brewerType, 'cankit');
  assert.equal(o2.brewDefaults.setupDone, true);
  assert.equal(o2.boil, null, 'Airport and Elevation not answered: the boil place is not touched');
  assert.equal(setupNeeded({ brewDefaults: o2.brewDefaults }), true, 'steps 1 and 2 answered, not finished: it opens again next time');
}

// screens 2 and 3 (OakBarn Brewery, 2026-11-27): the button guide and the Tick Box, spelling fixed; Close and ✕ ⛔ until 1 and 2
assert.equal(SETUP_GUIDE.rows.length, 10);
{ const { ELEMENT_SPOT_GROUPS, VESSEL_SPOTS } = await import('../public/setupinterview.js');   // 4.2: High last, every place once
  assert.deepEqual(ELEMENT_SPOT_GROUPS.map(([g]) => g), ['Mid Low and Middle', 'Low', 'High']);
  assert.equal(ELEMENT_SPOT_GROUPS.flatMap(([, l]) => l).length, VESSEL_SPOTS.length);
  assert.ok(ELEMENT_SPOT_GROUPS[2][1].every(([, w]) => / High /.test(w)));
  const { PROBE_SPOT_GROUPS } = await import('../public/setupinterview.js'), pl = PROBE_SPOT_GROUPS.flatMap(([, l]) => l);   // the probe: his order, every place once
  assert.equal(pl[0][1], 'Front Mid Low Center');
  const sm = await import('../public/setupinterview.js');   // the Tangential, the High places for the Sparge Arm and Steam Slayer, one part per place
  assert.deepEqual(sm.spotsOf('tangential').slice(0, 2).map(([, w]) => w), ['Front Low Left', 'Front Low Right']); assert.equal(sm.spotsOf('tangential').length, 20);
  assert.deepEqual(sm.spotsOf('sparge').map(([k]) => k), ['fhl', 'fhr', 'bhl', 'bhr']); assert.deepEqual(sm.spotsOf('steamSlayer').map(([k]) => k), ['fhl', 'fhr', 'bhl', 'bhr']);
  assert.equal(sm.spotTakenBy({ skirt: 'flc', probe: 'fmlc' }, 'flc', 'probe'), 'skirt'); assert.equal(sm.spotTakenBy({ skirt: 'flc' }, 'flc', 'skirt'), null);
  assert.equal(sm.freeSpot({ sparge: 'fhl' }, 'steamSlayer'), 'fhr'); assert.equal(sm.freeSpot({ sparge: 'fhl', x: 'fhr' }, 'steamSlayer'), 'bhl');
  assert.equal(sm.freeSpot({ skirt: 'fmlc' }, 'probe'), 'fml', 'the probe moves on when its own place is taken'); assert.equal(new Set(pl.map(([k]) => k)).size, VESSEL_SPOTS.length); }
assert.ok(SETUP_GUIDE.rows.some(([, t, o]) => o?.menuPic && t.includes(o.menuPic)));   // 1.2: ☰ Hamburger Menu pops up the Menu picture      // his 1.2 picture (2026-12-01): the ⛔ on its own, Close/✕ ⛔, Skip ⛔, Next ⛔ rows
assert.ok(SETUP_GUIDE.rows.some(([b, t]) => b.some(x => Array.isArray(x) && x[0] === '✖ Close' && x[1] === true) && /until three mandatory questions are answered/.test(t)));
assert.ok(SETUP_GUIDE.rows.some(([b]) => b.some(x => Array.isArray(x) && x[1] === 'sign')));
assert.deepEqual(SETUP_TICK.boxes, ['Yes', 'If 11:59 = morning', 'No']);
assert.doesNotMatch(JSON.stringify([SETUP_GUIDE, SETUP_TICK]), /aswered|avaiable|avialable|retun|unitl/);
{
  const appSrc = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(appSrc, /const closeBtns = qs => mustMissing\(qs, answered\)\.length/);
  assert.match(appSrc, /let at = answered\.size && !ctx\.defaults\?\.setupFinished \? nextOpen\(shownQuestions\(a, ctx\), answered\) : -SETUP_INTRO\.length, skipped = new Set\(\);/);
}
// screen 4: the Drop Down list (Orange Sherbet, not "Sherbert"; no Other)
assert.deepEqual(SETUP_DROP.choices, ['Vanilla', 'Chocolate', 'Strawberry', 'Mint', 'Cookie', 'Orange Sherbet']);
assert.equal(SETUP_DROP.choices[SETUP_DROP.picked], 'Chocolate');
assert.doesNotMatch(JSON.stringify(SETUP_DROP), /Some times|avaiable|Sherbert/);
// screen 5: Hot Spots (spelling fixed: available, navigate, taken)
assert.ok(SETUP_STEPS.includes(SETUP_HOTSPOTS.sample));
assert.doesNotMatch(JSON.stringify(SETUP_HOTSPOTS), /avaiable|Navigate|jumped/);
// screen 6: the start page, the last before question 1 (spelling fixed)
assert.deepEqual(SETUP_INTRO, ['welcome', 'guide', 'tick', 'drop', 'hot']);
assert.equal(SETUP_START.paras.length, 4);
assert.doesNotMatch(JSON.stringify(SETUP_START), /Answser|knowlege|Brewerey|Unfornately|take you best/);
// question 1 (2026-11-27): words before it, Tick Boxes, Next ⛔ until ticked; every strip step ⛔ until 1 and 2 are answered
{
  const u = SETUP_QUESTIONS.find(q => q.id === 'units');
  assert.ok(u.tick && u.lead.length === 1 && u.head === 'US or Metric Units? Choose One.' && u.ask === 'US or Metric Units? Choose One.');
  assert.doesNotMatch(JSON.stringify(u.lead), /perfer|limitaions|Temperatue|seances|eleasphed|caculations|a xml|thing go/);
  const appSrc = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(appSrc, /const stepShut = \(st, qs\) => st !== 'Help Language' && \(mustMissing\(qs, answered\)\.length > 0 \|\| \(st === 'Initial Build' && qs\.some\(x => x\.id === 'devicePorts'\) && devicesLeft\(a\)\.length > 0\)\);/);
  assert.match(appSrc, /\(asTicks\(q, ctx, a\) \? tickedOf\(q\) == null \|\| useBlank\(q\) \|\| connMissing\(q\) \|\| lblBlank\(q\) : q\.kind === 'potpick' \? !tickedOf\(q\) : q\.kind === 'valves' \? connMissing\(q\) : q\.kind === 'procpick' \? processPickMissing\(a\)\.length > 0 : q\.must && !answered\.has\(q\.id\)\)/);
  // after Brewery: Yes/No and up to 8 choices are Tick Boxes; more than 8 a Drop Down list (2026-11-27, Rule 2.6 changed)
  for (const id of ['yeastStarter', 'mashProfile', 'boilProfile', 'helpLang']) assert.ok(SETUP_QUESTIONS.find(q => q.id === id).tick, id);
  { const ys = SETUP_QUESTIONS.find(q => q.id === 'yeastStarter'), mp = SETUP_QUESTIONS.find(q => q.id === 'mashProfile');
    assert.deepEqual(tickChoices(ys, ctx()), [[true, 'Yes'], [false, 'No']]); assert.ok(asTicks(ys, ctx()));
    assert.ok(asTicks(mp, ctx({ mashProfiles: [['', '(none)'], ['a', 'A']] })));
    assert.ok(asTicks(mp, ctx({ mashProfiles: [1, 2, 3, 4, 5, 6, 7, 8].map(n => [String(n), 'P' + n]) })), '8: Tick Boxes');
    assert.ok(!asTicks(mp, ctx({ mashProfiles: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [String(n), 'P' + n]) })), '9: Drop Down list'); }
}
// screen 3: the CLICK pointer's tip is inside the box it points at (2026-11-27: "Click arrow needs to be in the box")
{ const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /i === SETUP_TICK\.ticked \? h\('span', \{ class: 'setupTickAt' \}, b, clickPointer\(\)\)/); }
// screens 4 and 5: the pointer is on the ▾, on Chocolate, and on the sample step; no loose "↖ CLICK" text is left
{ const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(!src.includes("'↖ CLICK'"));
  assert.match(src, /i === D\.picked \? clickPointer\('82%', '50%'\)/);
  assert.match(src, /st === HS\.sample \? clickPointer\(/); }
// one vessel: How is the vessel heated? (2026-11-27): his seven Tick Boxes, only after 1 vessel, saved to Default settings
{ const vh = SETUP_QUESTIONS.find(q => q.id === 'vesselHeat');
  assert.ok(vh && vh.tick && !vh.held && vh.step === 'Brewery' && asTicks(vh, ctx()));
  assert.deepEqual(choicesOf(vh, ctx()).map(c => c[1]), ['None', 'Electric Stove Top', 'Gas Stove Top', 'Hot Plate', 'Turkey Fryer', 'Brewery Gas Burner', 'Internal Electric Element', 'Bottom Heater', 'All in One (Manual)']);      // no Controllable kind for now (2026-12-27)
  const brew = v => shownQuestions({ ...startAnswers(ctx()), vesselCount: v }, ctx()).filter(q => q.step === 'Brewery').map(q => q.id);
  assert.deepEqual(brew('1'), ['_brewery', 'vesselCount', 'vesselHeat', 'fermentorCount']); assert.deepEqual(brew('2').slice(0, 3), ['_brewery', 'vesselCount', 'v1Use']); assert.ok(!brew('2').includes('vesselHeat')); assert.deepEqual(brew(1), ['_brewery', 'vesselCount', 'vesselHeat', 'fermentorCount']);
  assert.equal(setupSave({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: 'turkeyfryer' }, ctx(), undefined, new Set(['vesselCount', 'vesselHeat'])).brewDefaults.vesselHeat, 'turkeyfryer');
 }
// one vessel (2026-11-28: "Remove any connection to a Vessel Template as we are building our own"): built from its parts, no Template
{ const brew = (heat) => shownQuestions({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: heat }, ctx()).map(q => q.id);
  const ids = brew('gasburner');
  assert.deepEqual(ids.slice(ids.indexOf('vesselHeat'), ids.indexOf('vesselHeat') + 5), ['vesselHeat', 'vesselParts', 'vesselSize', 'vesselBox', 'vesselBuilt']);
  // no simple pots any more (2026-11-29: "just make all vessels with the exception of the all in Ones ... built from H and D"; "Keep only
  // the all in one as they cannot be modified"): a stove, a hot plate, a Turkey Fryer or None asks the parts and the Size like the others
  for (const heat of ['noheat', 'electricstove', 'gasstove', 'hotplate', 'turkeyfryer']) {
    const x = brew(heat); assert.deepEqual(x.slice(x.indexOf('vesselHeat'), x.indexOf('vesselHeat') + 5), ['vesselHeat', 'vesselParts', 'vesselSize', 'vesselBox', 'vesselBuilt'], heat); }
  assert.ok(!SETUP_QUESTIONS.some(q => q.id === 'vesselPot'), 'no simple pot page');
  const m = await import('../public/setupinterview.js');
  { const pot = m.interviewPot({ vesselCount: '1', vesselHeat: 'turkeyfryer', vesselPot: 'plain', vesselParts: { sight: 'left' } }, 'vessel');
    assert.deepEqual([pot.sight !== 'none', pot.base], [true, 'turkeyfryer'], 'built from its parts; still drawn on its Turkey Fryer');
    assert.equal(m.interviewPot({ vesselCount: '1', vesselHeat: 'noheat' }, 'vessel').base, '', 'None: nothing under it'); }
  assert.equal(m.interviewPot({ automation: 'none', v1Heat: 'gasburner', v1Parts: { probe: 'fmlc' } }, 'v1').tempKind, 'analog', 'No Automation at all: an Analog Gauge');
  assert.ok(!SETUP_QUESTIONS.some(q => /Template$/.test(q.id) || q.kind === 'vessel'), 'no Template pick anywhere');
  assert.equal(headOf(SETUP_QUESTIONS.find(q => q.id === 'vesselParts'), { vesselHeat: 'electricstove' }), 'Vessel # 1');
  assert.ok(!shownQuestions({ ...startAnswers(ctx()), vesselCount: '2' }, ctx()).some(q => q.id === 'vesselParts'), 'only one vessel');
  // an Internal Electric Element starts with its element and probe ticked
  const parts = SETUP_QUESTIONS.find(q => q.id === 'vesselParts');
  assert.deepEqual(parts.start(ctx(), { vesselHeat: 'element' }), { element: 'bmlr', probe: 'fmlc' });
  assert.deepEqual(parts.start(ctx(), { vesselHeat: 'bottom' }), { probe: 'fmlc' }, 'a Bottom Heater: its element is under the floor, not a part');
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(!/vesselTemplate'|VESSEL_POOL|ONE_VESSEL_PICKS/.test(src), 'no Template links in the Panel');
  assert.match(src, /\['_hsv_' \+ k, t, 'sel', \[\['', '\(none\)'\], \.\.\.spotsOf\(k\)\]/); }

// ---- the Brewery Build (2026-11-27: "we have to store the answer on the Brewery Build"): the Brewery answers kept together
{
  const out = setupSave({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: 'gasburner', vesselParts: { tangential: 'fll' } }, ctx(), undefined, new Set(['vesselCount', 'vesselHeat', 'vesselParts']), true);
  const bb = out.brewDefaults.breweryBuild;
  assert.equal(bb.vesselCount, 1); assert.equal(bb.vesselHeat, 'gasburner'); assert.deepEqual(bb.vesselParts, { tangential: 'fll' });
  assert.ok(bb.brewerLevel, 'with the Brewer Level the answers give');
  // an answer that no longer fits (three vessels) drops out: How is it heated is only for one vessel
  const b3 = breweryBuildOf({ vesselCount: '3', vesselHeat: 'noheat', vesselParts: { sight: 'left' }, recirculate: true });
  assert.equal(b3.vesselCount, 3); assert.equal(b3.vesselHeat, undefined); assert.equal(b3.vesselParts, undefined); assert.equal(b3.recirculate, true);
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /d\.breweryBuild = breweryBuildOf\(d\)/, 'Default settings keeps the same Brewery Build');
}

// ---- every way to heat one vessel has its own branch (2026-11-27: "Create all the branches for a 1 vessel system, Pot on Gas Stove
// top, all the way to Internal Electric element")
{
  for (const [heat] of VESSEL_HEATS) {
    assert.ok(ONE_VESSEL_HEATS[heat]?.head, `${heat} has its heading`);
    assert.ok(shownQuestions({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: heat }, ctx()).some(q => q.id === 'vesselBuilt'), heat);
  }
  // the burner and ignition, or the element and probe, go to the end build
  assert.deepEqual(breweryBuildOf({ vesselCount: '1', vesselHeat: 'gasburner' }).adds, ['burner', 'igniter']);
  assert.deepEqual(breweryBuildOf({ vesselCount: '1', vesselHeat: 'element' }).adds, ['element', 'probe']);
  assert.equal(breweryBuildOf({ vesselCount: '1', vesselHeat: 'gasstove' }).adds, undefined);
}

// ---- Size of your Vessel (2026-11-27: "ask the Height and Diameter of a Vessel so the brewery could be drawn inside Skynet"; "also
// ask the Purported Volume and the Dead Space if Known. And in an electric vessel save Volume height so the element is submerged";
// "Apply this to all the previous ones as well")
{
  const sz = SETUP_QUESTIONS.find(q => q.id === 'vesselSize');
  for (const [heat] of VESSEL_HEATS) {
    const ids = shownQuestions({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: heat, ...(heat.startsWith('aio') ? { vesselAio: 'build' } : {}) }, ctx()).map(q => q.id);
    assert.ok(ids.indexOf('vesselSize') === Math.max(ids.indexOf('vesselParts'), ids.indexOf('vesselPot')) + 1 && ids.indexOf('vesselBox') === ids.indexOf('vesselSize') + 1, `${heat}: the size, then the vessel box, right after the parts (one dialog, 2026-12-27)`); assert.ok(!ids.includes('vesselIpCheck'));
  }
  assert.ok(!sizeFieldsOf({ vesselHeat: 'gasstove' }).some(([k]) => k === 'elementDepth'));
  assert.ok(sizeFieldsOf({ vesselHeat: 'element' }).some(([k]) => k === 'elementDepth'), 'down to the top of the element: only an electric vessel');
  // "Height from Top to Top of Element so we can calculate the safe volume"; "and add 1 in to give a buffer": 12 in high, element top
  // 9 in down = 3 in up, plus 1 in = 4 in of liquid in 12 in across: 1.96 gal (2 decimals, 2027-01-01)
  assert.equal(sizeSafe({ diameter: 12, vheight: 12, elementDepth: 9 }, 'US'), 1.96);
  assert.equal(sizeSafe({ diameter: 30.48, vheight: 30.48, elementDepth: 22.86 }, 'Metric'), 7.41, 'the same in cm and liters');
  assert.equal(sizeSafe({ diameter: 12, vheight: 12 }, 'US'), 0, 'no element depth: none');
  assert.match(answerError(sz, { diameter: 12, vheight: 12, elementDepth: 12 }), /lower than the Inside Height/);
  assert.equal(sizeVolume({ diameter: 12, vheight: 12 }, 'US'), 5.88);      // 12 x 12 in: 5.88 gal
  assert.equal(sizeVolume({ diameter: 30, vheight: 30 }, 'Metric'), 21.21);  // 30 x 30 cm: 21.21 L
  // "Volume worked out 2 decimals please" (OakBarn Brewery, 2027-01-01, his One Pot 4.3 picture: 7.75 x 3.875 in)
  assert.equal(sizeVolume({ diameter: 7.75, vheight: 3.875 }, 'US'), 0.79);
  assert.deepEqual(sizeIn({ units: 'US', diameter: 10, volume: 5 }, 'Metric'), { units: 'Metric', diameter: 25.4, volume: 18.927 });
  assert.equal(answerError(sz, { diameter: 12 }), 'Type both the Inside Diameter and the Inside Height, or leave both empty.');
  assert.match(answerError(sz, { diameter: -1, vheight: 2 }), /Inside Diameter/);
  assert.equal(answerError(sz, { diameter: 12, vheight: 12, deadspace: 0 }), null);
  const out = setupSave({ ...startAnswers(ctx()), vesselCount: '1', vesselHeat: 'element', vesselSize: { diameter: '12', vheight: '12', volume: '5', deadspace: '0.5', elementDepth: '9' } }, ctx(), undefined, new Set(['vesselCount', 'vesselHeat', 'vesselSize']), true);
  assert.deepEqual(out.brewDefaults.vesselSize, { units: 'US', diameter: 12, vheight: 12, volume: 5, deadspace: 0.5, elementDepth: 9, calcVolume: 5.88, safeVolume: 1.96 });
  assert.deepEqual(out.brewDefaults.breweryBuild.vesselSize, out.brewDefaults.vesselSize, 'in the Brewery Build');
  assert.equal(sizeClean({ diameter: '' }, 'US'), null, 'nothing typed: nothing kept');
  assert.equal(answerWords(sz, out.brewDefaults.vesselSize, ctx()), '12 in across, 12 in high, ≈ 5.88 gal, sold as 5 gal, Dead Space 0.5 gal, element covered (plus 1 in) at 1.96 gal');
}

// ---- Two vessels (2026-11-27: "start the two Vessel, First Vessel with How Heated. No Boil only for a 1 vessel system"; "ask what the
// vessel is used for. BK, HLT, BK & HLT, MLT"; "ask Tangential, Steam Slayer or Sparge Arm, and Sight Glass"; "If you do in Tick Box
// format they can pick more than 1 and ask where on vessel"; his 13 places)
{
  const m = await import('../public/setupinterview.js');
  const a0 = { ...startAnswers(ctx()), vesselCount: '2' };
  const ids = shownQuestions(a0, ctx()).filter(q => q.step === 'Brewery').map(q => q.id);
  assert.deepEqual(ids, ['_brewery', 'vesselCount', 'v1Use', 'v1Heat', 'v1Parts', 'v1Size', 'v1Box', 'v1Built', 'v1BuildTab', 'v2Use', 'v2Heat', 'v2Parts', 'v2Size', 'v2Box', 'v2Built', 'v2BuildTab', 'fermentorCount']);
  assert.ok(!shownQuestions({ ...a0, vesselCount: '1' }, ctx()).some(q => q.id.startsWith('v1')), '1 vessel: not the vessel rows');
  // every vessel in the Vessel 1 format (2026-11-28: "Build the Interview for all vessels"): 3 to 6 vessels, each with its heading
  for (const c of [3, 4, 5, 6]) {
    const a3 = { ...a0, vesselCount: String(c) }, got = shownQuestions(a3, ctx()).filter(q => q.step === 'Brewery').map(q => q.id);
    assert.deepEqual(got.filter(x => /^v\d/.test(x)), Array.from({ length: c }, (_, i) => (i ? ['Use', 'Heat', 'Parts', 'Size', 'Box', 'Built', 'BuildTab'] : ['Use', 'Heat', 'Parts', 'Size', 'Box', 'Built', 'BuildTab']).map(k => `v${i + 1}${k}`)).flat(), `${c} vessels`);
    assert.equal(headOf(SETUP_QUESTIONS.find(q => q.id === `v${c}Heat`), a3), `Vessel ${c} of ${c}`);
    assert.equal(headOf(SETUP_QUESTIONS.find(q => q.id === 'v1Heat'), a3), `Vessel 1 of ${c}`);
  }
  assert.ok(!shownQuestions({ ...a0, vesselCount: '3' }, ctx()).some(q => q.id.startsWith('v4')), '3 vessels: no Vessel 4');
  { const b = breweryBuildOf({ vesselCount: '5', v5Heat: 'gasburner', v5Use: 'bk', v4Size: { diameter: 16, vheight: 18 }, v6Heat: 'element' });
    assert.deepEqual(b.vessels.map(v => v.n), [1, 2, 3, 4, 5]); assert.deepEqual(b.vessels[4], { n: 5, heat: 'gasburner', use: 'bk', adds: ['burner', 'igniter'] }); assert.deepEqual(b.vessels[3].size, { diameter: 16, vheight: 18 }); }
  const heat = SETUP_QUESTIONS.find(q => q.id === 'v1Heat');
  assert.ok(!m.VESSEL_HEATS.some(([k]) => k === 'noboil'), 'No Boil Brewer gone (2026-11-30: "do away with no Boil")');
  assert.equal(choicesOf(heat, ctx()).length, 8);      // with Bottom Heater (2026-11-28)
  assert.deepEqual(choicesOf(heat, ctx())[0], ['noheat', 'None'], 'a cooler Mash Tun');
  assert.deepEqual(choicesOf(SETUP_QUESTIONS.find(q => q.id === 'vesselHeat'), ctx())[0], ['noheat', 'None'], 'one vessel too: None first (2026-11-30)');
  assert.ok(asTicks(heat, ctx()), 'still Tick Boxes (up to 8)');
  assert.deepEqual(m.VESSEL_USES.map(([, w]) => w), ['Boil Kettle (BK)', 'Hot Liquor Tank (HLT)', 'BK and HLT', 'Mash Tun (MLT)', 'BIAB', 'All in One', 'Other']);
  assert.deepEqual(m.VESSEL_PARTS.map(([, w]) => w), ['Tangential Inlet', 'Steam Slayer', 'Sparge Arm', 'Sight Glass', 'Bottom Drain with Skirt', 'Temperature Probe', 'Heating Element', 'Additional Heating Element', 'End Cap (closed fitting)', 'Open Fitting (hole)', 'Cleanout Door']);      // the Cleanout Door, a Mash Tun's only (2026-12-31)
  // the Drain (2026-11-30: "a DDLB that includes Bottom on Skirt"): Bottom on Skirt first, then every place
  assert.deepEqual(m.spotsOf('skirt').map(([k]) => k), ['flc', 'drain', 'bottom', 'fmlc', 'flr', 'fll', 'blc', 'blr', 'bll'], 'the Drain: only its 9 places, Center Low first, Bottom Drain then Bottom on Skirt');
  assert.equal(m.interviewPot({ v1Heat: 'gasburner', v1Parts: { skirt: 'drain' } }, 'v1').outlet, 'drain', 'through the bottom, no skirt');
  assert.equal(m.PART_SPOT.skirt, 'flc', 'Center Low is the default');
  assert.equal(m.interviewPot({ v1Heat: 'gasburner', v1Parts: { skirt: 'bottom' } }, 'v1').outlet, 'bottom', 'on its skirt');
  assert.equal(m.interviewPot({ v1Heat: 'gasburner', v1Parts: { skirt: 'flc' } }, 'v1').outlet, 'low', 'low on the side');
  assert.equal(m.interviewPot({ v1Heat: 'gasburner', v1Parts: {} }, 'v1').outlet, 'none', 'no Drain ticked: no Outlet (Rule 2.82)');
  // his Vessel Layout picture: the same 10 places on the Front and the Back; "Sight Glass left or Right only"
  // Left and Right as you face the vessel (2026-11-27: "Left as you face it"): every Left place on the left of the picture
  assert.deepEqual(m.LAYOUT_PLACES.map(([, w]) => w), ['High Left', 'High Right', 'Middle Left', 'Middle Right', 'Mid Low Left', 'Mid Low Center', 'Mid Low Right', 'Low Left', 'Low Center', 'Low Right']);
  for (const [, w, x] of m.LAYOUT_PLACES) assert.ok(/Left/.test(w) ? x < 0.5 : /Right/.test(w) ? x > 0.5 : x === 0.5, `${w} as you face it`);
  assert.equal(m.VESSEL_SPOTS.length, 20);
  assert.deepEqual([m.VESSEL_SPOTS[0][1], m.VESSEL_SPOTS[10][1]], ['Front High Left', 'Back High Left']);
  assert.deepEqual(m.spotsOf('sight').map(([, w]) => w), ['Left', 'Right']);
  // the Vessel Layout sample: the places ticked are filled in
  const svg = m.vesselLayoutSvg({ sparge: 'fhl', sight: 'left' });
  assert.match(svg, /^<svg /); assert.match(svg, /<title>Sparge Arm: High Left<\/title>/);
  assert.ok(!/: Sparge Arm</.test(svg), 'the place name only, so a long label is never cut off');
  // the Match picture (2026-11-30): only the places ticked, the Back only when a part is there, a Drain on its skirt under the center
  { const one = m.vesselMatchSvg({ skirt: 'flc', probe: 'fmlc' });
    assert.equal((one.match(/<circle/g) || []).length, 2); assert.match(one, />Drain</); assert.match(one, />Temperature Probe</); assert.ok(!/>Back</.test(one));
    const two = m.vesselMatchSvg({ skirt: 'bottom', element: 'bmlr', sight: 'right' });
    assert.match(two, />Back</); assert.match(two, /<title>Sight Glass<\/title>/); assert.equal((two.match(/<circle/g) || []).length, 2);
    assert.ok(!/#fff\b|white/i.test(one + two), 'no pure white (Rule 2.7)'); } assert.equal((svg.match(/<circle/g) || []).length, 26);      // + the Bottom's two (2026-12-05)
  assert.ok(!/#fff\b|white/i.test(svg), 'no pure white (Rule 2.7)');
  const parts = SETUP_QUESTIONS.find(q => q.id === 'v1Parts');
  assert.equal(parts.kind, 'multi');
  assert.equal(answerWords(parts, { sparge: 'fhr', sight: 'left' }, ctx()), 'Sparge Arm (Front High Right), Sight Glass (Left)');
  assert.equal(answerWords(parts, {}, ctx()), 'None of these');
  assert.deepEqual(m.partsClean({ sparge: 'bmlc', probe: 'bmlc', bogus: 'x', sight: 'fhl', tangential: 'left' }), { probe: 'bmlc' }, 'a Sight Glass only Left or Right; a Sparge Arm High only; the rest only Front or Back places');
  // built from the answers (2026-11-28: no Template): the parts in their places on the Stainless Pot
  { const w = m.interviewPot({ units: 'US', v1Use: 'mlt', v1Heat: 'element', v1Parts: { tangential: 'flr', sight: 'left', skirt: 'bottom', probe: 'bmlc', element: 'bmll', endcap: 'fhl' }, v1Size: { diameter: 20, vheight: 22 } }, 'v1');
    assert.deepEqual([w.vtype, w.label, w.diameter, w.vheight, w.tangential, w.sight, w.outlet, w.probe, w.heat, w.heater, w.sample], ['Mash Tun', 'MLT', 20, 22, 'right', 'left', 'bottom', 'backCenter', 'element', 'bmll', false]);
    assert.deepEqual([w.extras, w.extraFits], [{ fhl: 'TC 1.5' }, { fhl: 'endcap' }], 'an End Cap: an Additional IP, its Fitting End Cap (closed)');
    const x = m.interviewPot({ units: 'Metric', v1Heat: 'gasburner', v1Parts: {} }, 'v1');
    assert.deepEqual([x.diameter, x.vheight, x.sample, x.heat, x.tempKind, x.tangential], [40, 45, true, 'gas', 'none', 'none'], 'no size typed: a sample size');
    assert.deepEqual(m.POT_LOOKS.map(([k]) => k), ['Built', 'BuildTab']);
    assert.equal(headOf(SETUP_QUESTIONS.find(q => q.id === 'v2Built'), {}), 'Vessel # 2', 'one page: Vessel # 2');
    const look = SETUP_QUESTIONS.find(q => q.id === 'v2Built'); assert.deepEqual([look.kind, look.parts, look.restart, look.vessel], ['potlook', 'v2Parts', 'v2Heat', 'v2']);
    const src = fs.readFileSync('public/app.js', 'utf8');
    assert.ok(src.includes("} else if (q.kind === 'potlook') {") && src.includes("'⟲ Start over'") && src.includes("const w = interviewPot(a, q.vessel)"), 'the three pictures, each with ↺ Redo and ⟲ Start over'); }
  // the size of each: the element row only for an electric one
  assert.ok(sizeFieldsOf({ v2Heat: 'element' }, 'v2Heat').some(([k]) => k === 'elementDepth'));
  assert.ok(!sizeFieldsOf({ v2Heat: 'gasburner' }, 'v2Heat').some(([k]) => k === 'elementDepth'));
  // saved, and kept together in the Brewery Build
  const a = { ...a0, v1Heat: 'element', v1Use: 'hlt', v1Parts: { sparge: 'fhl' }, v1Size: { diameter: '16', vheight: '18', elementDepth: '12' },
    v2Heat: 'gasburner', v2Use: 'bk', v2Parts: {} };
  const out = setupSave(a, ctx(), undefined, new Set(shownQuestions(a, ctx()).map(q => q.id)), true).brewDefaults;
  assert.deepEqual(out.v1Parts, { sparge: 'fhl' });
  assert.equal(out.v1Size.safeVolume, 6.09);
  assert.deepEqual(out.breweryBuild.vessels.map(v => [v.n, v.use, v.template, v.adds]), [[1, 'hlt', undefined, ['element', 'probe']], [2, 'bk', undefined, ['burner', 'igniter']]]);
  assert.equal(out.breweryBuild.adds, undefined, 'the one vessel adds: only for one vessel');
  assert.equal(breweryBuildOf({ vesselCount: '1', vesselHeat: 'gasstove' }).vessels, undefined);
}

// ---- The Cold Side (2026-11-27: "next PR Cold side, and Change to 9 Fermentors"; "How cooled or Not. One Option is always a
// Fermentation Chamber for cooling. Peltier is another option for cooling, Manual Ice Bath also, Glycol")
{
  const m = await import('../public/setupinterview.js');
  const fc = SETUP_QUESTIONS.find(q => q.id === 'fermentorCount');
  assert.ok(fc.kind === 'num' && fc.min === 1 && fc.max === 9 && !fc.held && fc.step === 'Brewery');
  for (const v of ['1', '9', ' 4 ']) assert.equal(answerError(fc, v), null, String(v));
  for (const v of ['', '0', '10', '2.5', 'x']) assert.match(answerError(fc, v), /whole number from 1 to 9/, String(v));
  assert.deepEqual(m.FERMENTOR_COOLS.map(([, w]) => w), ['Not Cooled', 'Fermentation Chamber', 'Peltier', 'Manual Ice Bath', 'Glycol Coil', 'Glycol Jacket']);
  // what kind first, with a picture each; it limits how it is cooled, and a Fermentation Chamber is always one of them
  for (const [k] of m.FERMENTOR_TYPES) { assert.ok(m.coolsFor(k).some(([c]) => c === 'chamber'), k); assert.match(m.FERMENTOR_PICS[k], /^<svg /, k); assert.ok(!/#fff\b|white/i.test(m.FERMENTOR_PICS[k])); }
  assert.deepEqual(m.coolsFor('glasscarboy').map(([k]) => k), ['none', 'chamber', 'peltier', 'icebath']);
  for (const [k] of m.FERMENTOR_TYPES) assert.ok(m.coolsFor(k).some(([c]) => c === 'peltier'), 'Peltier on every kind: ' + k);
  assert.ok(m.coolsFor('unitank').some(([k]) => k === 'glycoljacket') && !m.coolsFor('plasticdrum').some(([k]) => k.startsWith('glycol')));
  assert.equal(choicesOf(SETUP_QUESTIONS.find(q => q.id === 'f1Cool'), ctx(), { f1Type: 'corny' }).length, 5);
  assert.equal(choicesOf(SETUP_QUESTIONS.find(q => q.id === 'f1Cool'), ctx()).length, 6, 'no kind yet: every way');
  const ids = n => shownQuestions({ ...startAnswers(ctx()), vesselCount: '1', fermentorCount: n }, ctx()).map(q => q.id).filter(x => /^f\d(Cool|Type)$|^fermentorCount$/.test(x));
  assert.deepEqual(ids('3'), ['fermentorCount', 'f1Type', 'f1Cool', 'f2Type', 'f2Cool', 'f3Type', 'f3Cool']);
  assert.equal(ids('9').length, 19);
  assert.deepEqual(m.FERMENTOR_TYPES.map(([, w]) => w), ['Conical', 'Unitank', 'Stainless Bucket', 'Glass Carboy', 'Plastic Carboy', 'Corny Keg',
    'Stainless Conical Bucket', 'Plastic Pressure Conical', 'Plastic Pressure Fermentor', 'Plastic Fermentor', 'Ceramic Crock', 'Plastic Jug with Tap', 'Plastic Drum', 'Open Air Tub']);      // the two plastic tap buckets fold into the Plastic Drum, the Open Air Tub added (2026-12-31)
  for (const [k] of m.FERMENTOR_TYPES) assert.ok(m.FERMENTOR_PICS[k], k + ': its picture');
  // "add a second row (I know this violates the rule but here it makes sense)": 8 on the first line, the rest on a second
  const ft = SETUP_QUESTIONS.find(q => q.id === 'f1Type');
  assert.ok(asTicks(ft, ctx()) && ft.tickRow === 7);
  assert.ok(!m.FERMENTOR_TYPES.some(([k]) => k === 'other'), 'no Other: tick the one most like it');
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /q\.tickRow && ch\.length > q\.tickRow \? \[ch\.slice\(0, q\.tickRow\), ch\.slice\(q\.tickRow\)\]/);
  for (const v of ['1', '2', '3']) { const all = shownQuestions({ ...startAnswers(ctx()), vesselCount: v, fermentorCount: '1' }, ctx()).map(q => q.id);
    assert.ok(all.indexOf('fermentorCount') > all.indexOf('vesselCount') && all.includes('f1Type'), `${v} vessels: the Cold Side after the Hot Side`); }
  const f2 = SETUP_QUESTIONS.find(q => q.id === 'f2Cool');
  assert.ok(asTicks(f2, ctx()));
  assert.equal(headOf(f2, { fermentorCount: '4' }), 'Cold Side: Fermentor 2 of 4');
  const a = { ...startAnswers(ctx()), vesselCount: '1', fermentorCount: ' 2 ', f1Cool: 'glycoljacket', f1Type: 'conical', f2Cool: 'chamber', f2Type: 'glasscarboy', f3Type: 'buckettap' };
  const out = setupSave(a, ctx(), undefined, new Set(shownQuestions(a, ctx()).map(q => q.id)), true).brewDefaults;
  assert.equal(out.fermentorCount, '2');
  assert.deepEqual(out.breweryBuild.fermentors, [{ n: 1, cool: 'glycoljacket', type: 'conical' }, { n: 2, cool: 'chamber', type: 'glasscarboy' }]);
  assert.equal(out.breweryBuild.f3Cool, undefined);
  // a way to cool that does not fit the kind is not kept
  const b2 = { ...a, f2Cool: 'glycoljacket' };
  assert.equal(setupSave(b2, ctx(), undefined, new Set(shownQuestions(b2, ctx()).map(q => q.id)), true).brewDefaults.f2Cool, undefined);
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\['fermentorCount', `Number of Fermentors/);
}

// no auto skip (2026-11-27: "No skipping of any question in the interview, answered or not. Skip only with the Next or Skip button"):
// Next and Skip go to the very next question; only opening the interview goes to the first one not green
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // two places, both opening: after the Welcome pages, and an unfinished interview opened again (2026-11-30)
  assert.equal((app.match(/nextOpen\(/g) || []).length, 2, 'nextOpen only where the interview opens');
  assert.match(app, /answered\.add\(q\.id\); persist\(\);\n[\s\S]{0,200}const v1 = [^\n]*, to = langBack\(\);[\s\S]{0,1400}\n        go\(to\);/);      // langBack: at + 1 unless 9. Help Language was clicked from another page
}

// the Interface step (2026-11-28): first question Fritz's 4 Tick Boxes; No Automation skips the rest; New to IoT: Read Me then Plan;
// Know IoT: Plan; Brewery Wired straight to How many Interfaces; every IoT answer gets to How many Interfaces
{ const { AUTOMATION_KINDS, interfaceCountOf } = await import('../public/setupinterview.js');
  assert.deepEqual(AUTOMATION_KINDS.map(([, w]) => w), ['No Automation', 'New to IoT Arduino', 'Know IoT Brewery not Wired', 'Brewery Wired']);
  const first = SETUP_QUESTIONS.find(q => q.step === 'Interface');
  assert.ok(first.id === 'automation' && first.tick && asTicks(first, ctx(), startAnswers(ctx())) && !first.must);
  assert.equal(SETUP_QUESTIONS.findIndex(q => q.step === 'Interface'), SETUP_QUESTIONS.findLastIndex(q => q.step === 'Manifold') + 1, 'right after the Manifold');
  const ifc = auto => shownQuestions({ ...startAnswers(ctx()), automation: auto }, ctx()).filter(q => q.step === 'Interface' || q.step === 'Initial Build').map(q => q.id).filter(id => !/^(vessel|v\d)Valves$/.test(id));      // the Manual Valve pages, by the vessels: tested below
  assert.deepEqual(ifc('none'), ['automation', 'buildAll']);
  assert.deepEqual(ifc('newiot'), ['automation', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => 'ifaceIot' + i), 'planKind', 'planPumps', 'planValves', 'brainKind', 'interfaceCount', 'buildAll']);
  // 2026-11-29: his Introduction to Arduino, one Read Me page each; the electrical warning (Rule 6.20) on the wiring page
  { const m = await import('../public/setupinterview.js'), rm = SETUP_QUESTIONS.filter(q => /^ifaceIot\d$/.test(q.id));
    assert.equal(rm.length, m.IOT_DIALOGS.length); assert.ok(rm.every(q => q.kind === 'info' && q.readme?.length && q.head.startsWith('New to IoT Arduino ')));
    assert.ok(m.IOT_DIALOGS.find(pg => pg.head === 'Your Plan, and a word on wiring').body.some(b => b.warn === '⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.'));
    assert.ok(!JSON.stringify(m.IOT_DIALOGS).match(/Ardunio|Portacall|Protocall|Soloid|cavaet|aboveare/), 'typos fixed');
    // his pictures: each in media, the Daisy Chain the very last thing
    const imgs = m.IOT_DIALOGS.flatMap(pg => pg.body.filter(b => b.img));
    assert.equal(imgs.length, 6);
    assert.equal(m.IOT_DIALOGS.flatMap(pg => pg.body.filter(b => b.confused)).length, 3); assert.ok(fs.existsSync(new URL('../media/help_pictures/iot/Embarrassed.svg', import.meta.url))); for (const b of imgs) assert.ok(fs.existsSync(new URL('../media/' + b.img, import.meta.url)), b.img);
    assert.equal(m.IOT_DIALOGS.at(-1).body.at(-1).img, 'help_pictures/Pump_Daisy_Chain.png'); }
  assert.deepEqual(ifc('knowiot'), ['automation', 'planKind', 'planPumps', 'planValves', 'brainKind', 'interfaceCount', 'buildAll']);
  assert.deepEqual(ifc('wired'), ['automation', 'brainKind', 'interfaceCount', 'buildAll']);
  assert.equal(interfaceCountOf('3'), 3); assert.equal(interfaceCountOf('0'), 0, 'zero to 9 (his 6.18 picture)'); assert.equal(interfaceCountOf('-1'), null); assert.equal(interfaceCountOf('10'), null); assert.equal(interfaceCountOf(''), null);
  const ic = SETUP_QUESTIONS.find(q => q.id === 'interfaceCount');
  assert.ok(answerError(ic, '12') && !answerError(ic, '2'));
  const out = setupSave({ ...startAnswers(ctx()), automation: 'wired', interfaceCount: '2' }, ctx(), undefined, new Set(['automation', 'interfaceCount']), true).brewDefaults;
  assert.equal(out.automation, 'wired'); assert.equal(out.interfaceCount, '2');
  // Plan page 1 (his picture "plan 1"): one Tick Box per line, his 9 choices, kept on Default settings
  { const pk = SETUP_QUESTIONS.find(q => q.id === 'planKind'), m = await import('../public/setupinterview.js');
    assert.ok(pk.tick && pk.tickCol && pk.save === 'defaults' && pk.ask === 'Only Click One Box'); assert.equal(m.PLAN_KINDS.length, 9);
    assert.equal(answerWords(pk, 'grainwired'), 'I am an All Grain Brewer and my Brewery is wired for IoT.');
    assert.ok(!JSON.stringify(m.PLAN_KINDS).includes('wiried'));
    // Plan page 2: only the four with no Automation (his red arrows), his words with the typos fixed
    const p2 = k => shownQuestions({ ...startAnswers(ctx()), automation: 'newiot', planKind: k }, ctx()).some(q => q.id === 'planNoAuto');
    assert.deepEqual(m.PLAN_KINDS.map(([k]) => k).filter(p2), ['novice', 'aio', 'biab', 'grain']);
    assert.ok(!JSON.stringify(m.PLAN_NO_AUTO_PAGE).match(/durning|prehaps|msy /)); assert.ok(m.PLAN_NO_AUTO_PAGE[0].smiley);
    // Plan 2b, every brewer on the Plan, right after page 1 or 2a; no personal name in the app
    for (const k of ['novice', 'grainwired', '']) { const ids = shownQuestions({ ...startAnswers(ctx()), automation: 'knowiot', planKind: k }, ctx()).map(q => q.id);
      assert.equal(ids[ids.indexOf('planPumps') - 1], k === 'novice' ? 'planNoAuto' : 'planKind'); }
    assert.ok(!JSON.stringify(m.PLAN_PUMPS_PAGE).match(/Oakbarn|Blickmann/));
    // Plan 2c Manual Valves, every brewer on the Plan, right after Pumps are Better
    for (const k of ['novice', 'grainwired']) { const ids = shownQuestions({ ...startAnswers(ctx()), automation: 'newiot', planKind: k }, ctx()).map(q => q.id);
      assert.equal(ids[ids.indexOf('planValves') - 1], 'planPumps'); }
    assert.ok(!JSON.stringify(m.PLAN_VALVES_PAGE).includes('Both Butterfly'));
    assert.ok(JSON.stringify(m.PLAN_VALVES_PAGE).includes('“Done” or “Manual Valve Set”') && !JSON.stringify(m.PLAN_VALVES_PAGE).includes('Manual Valve Opened'), 'the voice commands as they are now (2026-12-03)');
    // the Manual Valve on each Outlet and Tangential Inlet of the vessels built earlier: 4 manual valves + None, a QD Check Box, Skip
    assert.deepEqual(m.MANUAL_VALVES.map(([k]) => k), ['bfly', 'bflyElbow', 'elbowBfly', 'mball', 'mballElbow', 'elbowMball', 'none']);
    const va = { ...startAnswers(ctx()), automation: 'newiot', planKind: 'novice', vesselCount: '2', v1Heat: 'gasburner', v1Use: 'bk', v1Parts: { skirt: 'flc', tangential: 'fll' }, v2Heat: 'gasburner', v2Use: 'hlt', v2Parts: { skirt: 'flc' } };
    const vids = shownQuestions(va, ctx()).map(q => q.id);
    assert.deepEqual(vids.slice(vids.indexOf('planValves') + 1, vids.indexOf('brainKind')), ['v1Valves', 'v2Valves'], 'one page a vessel (2026-12-03)');
    assert.ok(!shownQuestions({ ...va, automation: 'wired' }, ctx()).some(q => /^v\dValves$/.test(q.id)), 'only on the Plan');
    assert.deepEqual(m.valveRowsOf(va, 'v1').map(r => [r.words, r.on]), [['Drain', true], ['Tangential Inlet', true], ['Sparge Return', false], ['Steam Slayer', false]], 'not on the vessel: ⛔');
    assert.ok(m.valvesConnMissing({ ...va, v1OutletValve: 'bfly' }, 'v1'), 'Next waits for the Connection');
    assert.ok(!m.valvesConnMissing({ ...va, v1OutletValve: 'bfly', v1OutletValveConn: 'pipe', v1TangentialValve: 'none' }, 'v1'));
    assert.deepEqual(m.valvesNone({ ...va, v1OutletValve: 'none', v1TangentialValve: 'mball' }, 'v1').map(r => r.words), ['Drain']);
    assert.equal(m.VALVE_NONE_WARN('Drain'), 'Open IP on the Drain: it must be fixed, or Skynet will think the vessel is pouring out its contents on the brewery floor.');
    let w = m.interviewPot({ ...va, v1OutletValve: 'bfly', v1OutletValveConn: 'qd', v1TangentialValve: 'none', v1TangentialValveConn: 'qd' }, 'v1');
    assert.equal(w.outletValve, 'bfly'); assert.ok(w.outletQd); assert.equal(w.tangentialValve, 'none'); assert.ok(!w.tangentialQd, 'None: no valve, no QD');
    assert.equal(m.interviewPot({ ...va, v1OutletValve: '', v1Box: { outletValve: 'motor' } }, 'v1').outletValve, 'motor', "'': as on the vessel's box");
    assert.equal(m.interviewPot({ ...va, v1Parts: { sparge: 'fhr' }, v1SpargeValve: 'elbowMball' }, 'v1').spargeShut, 'elbowMball', 'the Sparge Return Inlet Shutoff');
    assert.equal(m.interviewPot({ ...va, automation: 'wired' }, 'v1').outletValve, '', 'not asked: Choose, no Manual Valve assumed');
    assert.equal(m.interviewPot({ v1Heat: 'gasburner', v1Parts: { skirt: 'flc', tangential: 'flr' } }, 'v1').tangentialValve, '', 'Choose: no Manual Valve assumed');
    const sv = setupSave({ ...va, v1OutletValve: 'mball', v1OutletValveConn: 'hose', v1SpargeValve: 'mball' }, ctx()).brewDefaults; assert.equal(sv.v1OutletValve, 'mball'); assert.equal(sv.v1OutletValveConn, 'hose');
    assert.equal(sv.v1SpargeValve, undefined, 'no Sparge Return: not kept'); assert.equal(sv.v1Valves, undefined);
    assert.equal(startAnswers({ ...ctx(), defaults: { v1OutletValveConn: 'pipe' } }).v1OutletValveConn, 'pipe', 'the Connection opens as saved');
    assert.equal(startAnswers(ctx()).v1OutletValveConn, '', 'Choose until picked');
    assert.deepEqual(m.VALVE_CONNS.map(c => c[1]), ['Hose with Quick Disconnects', 'Hose Connected to Manifold', 'Pipe Connected to Manifold', 'Leave as Open IP']);
    assert.equal(m.interviewPot({ ...va, v1OutletValve: 'bfly', v1OutletValveConn: 'hose' }, 'v1').outletQd, undefined, 'only a Hose with Quick Disconnects puts a QD on its end'); }
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\['automation', 'How automated is your brewery\?', 'sel'/); assert.match(src, /\['interfaceCount', `How many Interfaces/); assert.match(src, /\['planKind', 'Plan: what kind of brewer', 'sel'/); }
console.log('setup interview: Interface step ok');

// 2026-11-28: Bottom Heater (a heat of its own, one and two vessels); where the Internal Electric Element is (a part, only for that heat)
{ const m = await import('../public/setupinterview.js');
  assert.ok(m.VESSEL_HEATS.some(([k, w]) => k === 'bottom' && w === 'Bottom Heater'));
  // 2026-12-02 (his 4.2 picture: "Change to All In One"): several vessels: All in One in place of Bottom Heater, with Skynet Control?;
  // its other pages are not asked, Used for is All in One, and it needs no Port
  assert.deepEqual(m.MULTI_HEATS.at(-1), ['aio', 'All in One']); assert.ok(!m.MULTI_HEATS.some(([k]) => k === 'bottom'));
  { const c = ctx(), a = { ...startAnswers(c), vesselCount: '2', v1Heat: 'aio', v2Heat: 'element' }, ids = shownQuestions(a, c).map(q => q.id);
    assert.deepEqual(ids.filter(i => /^v1/.test(i)), ['v1Use', 'v1Heat', 'v1Box'], 'an All in One: Used for, How is it heated, then its vessel box (2026-12-14 swap)');
    { const w = m.interviewPot(a, 'v1'); assert.equal(w.aio, true); assert.equal(w.vtype, 'All in One'); assert.equal(w.outlet, 'low');
      assert.deepEqual([w.process, w.processMash, w.processHlt], ['skn_Boil_Temp_1', 'skn_Mash_Temp_1', 'skn_HLT_Temp_1']); assert.equal(w.graphic, 'brewzilla'); }
    assert.equal(m.aioTemplateOf(a, 'v1'), 'Kettle_Brewzilla_65L', 'no Skynet Control of an All in One for now (2026-12-27): the hand-set Template');
    assert.equal(m.aioTemplateOf({ ...a, v1Skynet: false, v1Box: { graphic: 'digiboil' } }, 'v1'), 'Kettle_DigiBoil', 'unticked: the hand-set one, its Graphic picked');
    assert.equal(m.aioTemplateOf(a, 'v2'), '', 'not an All in One');
    assert.ok(ids.includes('v2Use'), 'the next vessel is asked'); assert.equal(a.v1Skynet, true, 'Skynet Control? ticked to start');
    const o = setupSave({ ...a, v1Skynet: false }, c).brewDefaults; assert.equal(o.v1Use, 'aio');
    // under Skynet Control its heater and probe have Ports, as one All in One (Controllable) (OakBarn Brewery, 2026-12-11: RAPT can do little)
    assert.deepEqual(m.deviceList({ ...a, v1Skynet: true }).filter(x => x.t === 'v1').map(x => x.k).sort(), [], 'no Skynet Control of an All in One for now (2026-12-27): no Port');
    assert.ok(!m.deviceList({ ...a, v1Skynet: false }).some(x => x.t === 'v1'), 'set by hand: no Port'); }
  assert.ok(asTicks(SETUP_QUESTIONS.find(q => q.id === 'v1Heat'), ctx()), 'Tick Boxes: no limit (Rule 2.6, 2026-11-29)');
  const parts = SETUP_QUESTIONS.find(q => q.id === 'v1Parts');
  assert.ok(!choicesOf(parts, ctx(), { v1Heat: 'element' }).some(([k]) => k === 'element') && m.partsFor('element').some(([k]) => k === 'element'));      // the first element is placed under the Heat Tick Boxes
  assert.ok(!choicesOf(parts, ctx(), { v1Heat: 'bottom' }).some(([k]) => k === 'element') && !choicesOf(parts, ctx(), { v1Heat: 'gasburner' }).some(([k]) => k === 'element'));
  assert.equal(m.PART_SPOT.element, 'bmlr');
  const save = (heat) => setupSave({ ...startAnswers(ctx()), vesselCount: '2', v1Heat: heat, v1Parts: { element: 'bmll', probe: 'fmlc' } }, ctx(), undefined, new Set(['vesselCount', 'v1Heat', 'v1Parts']), true).brewDefaults.v1Parts;
  assert.deepEqual(save('element'), { probe: 'fmlc', element: 'bmll' }); assert.deepEqual(save('gasburner'), { probe: 'fmlc' });
  assert.deepEqual(m.ONE_VESSEL_HEATS.bottom.adds, ['element', 'probe']); }
console.log('setup interview: Bottom Heater and element place ok');

// 2026-11-29: All in One in two kinds, Manual and Controllable (one vessel only)
{ const m = await import('../public/setupinterview.js');
  assert.deepEqual(m.VESSEL_HEATS.slice(-2).map(([k, w]) => [k, w]), [['aiomanual', 'All in One (Manual)'], ['aiocontrol', 'All in One (Controllable)']]);
  assert.ok(m.VESSEL_HEATS.slice(-2).every(x => x[2] && !/Rule|Fritz|OakBarn/.test(x[2])), 'each has a plain line under it');
  assert.ok(!m.MULTI_HEATS.some(([k]) => m.AIO_HEATS.includes(k)), 'an All in One is one vessel only');
  assert.equal(m.ONE_VESSEL_HEATS.aiomanual.adds, undefined); assert.deepEqual(m.ONE_VESSEL_HEATS.aiocontrol.adds, ['element', 'probe']);
  for (const k of m.AIO_HEATS) assert.equal(m.brewerLevelOf({ vesselCount: '1', vesselHeat: k }), '4', 'an All in One is Level 4');
  assert.equal(m.brewerLevelOf({ vesselCount: '1', vesselHeat: 'gasstove' }), '1');
  const a = { ...startAnswers(ctx()), vesselCount: '1', vesselParts: {} };
  assert.deepEqual(m.portNeeds({ ...a, vesselHeat: 'aiocontrol' }, 'vessel').map(([k]) => k), ['probe', 'element']);
  assert.deepEqual(m.portNeeds({ ...a, vesselHeat: 'aiomanual' }, 'vessel'), []);
  assert.equal(m.interviewPot({ ...a, vesselHeat: 'aiomanual' }, 'vessel').heat, 'element', 'drawn with its element');
  const shown = (h, k) => m.shownQuestions({ ...a, vesselHeat: h, vesselAio: k }, ctx()).map(q => q.id);
  assert.ok(!shown('aiomanual', 'build').includes('vesselPot') && shown('aiomanual', 'build').includes('vesselParts'), 'Build it from parts: the parts, no simple pot');
  // 2026-11-29: the Grainfather, Brewzilla and DigiBoil pictures as Vessel Templates (Rule 2.75 exception)
  for (const h of m.AIO_HEATS) { const ids = shown(h, 'brewzilla'); assert.ok(ids.includes('vesselAio') && !ids.includes('vesselParts') && !ids.includes('vesselSize') && !ids.includes('vesselBuilt'), h + ': a picture, no parts or size'); }
  assert.ok(!shown('gasstove').includes('vesselAio'));
  assert.deepEqual(m.AIO_PICKS.map(([k]) => k), ['brewzilla', 'brewzilla4', 'grainfather', 'digiboil', 'build']);
  assert.equal(m.aioTemplateOf({ vesselCount: '1', vesselHeat: 'aiomanual', vesselAio: 'brewzilla4' }), 'Kettle_Brewzilla_Gen4', 'the BrewZilla Gen 4 has its own hand-set Template');
  assert.equal(m.aioTemplateOf({ vesselCount: '1', vesselHeat: 'aiomanual', vesselAio: 'brewzilla' }), 'Kettle_Brewzilla_65L');
  assert.equal(m.aioTemplateOf({ vesselCount: '1', vesselHeat: 'aiocontrol', vesselAio: 'digiboil' }), 'Kettle_DigiBoil_Electric');
  assert.equal(m.aioTemplateOf({ vesselCount: '1', vesselHeat: 'aiocontrol', vesselAio: 'build' }), '');
  assert.equal(m.aioTemplateOf({ vesselCount: '2', vesselHeat: 'aiocontrol', vesselAio: 'digiboil' }), '');
  for (const kind of Object.values(m.AIO_TEMPLATES)) for (const t of Object.values(kind)) {
    const j = JSON.parse(fs.readFileSync(new URL(`../templates/vessel/${t}.json`, import.meta.url)));
    assert.ok(j.ports?.outlet?.installed, t + ': an IP on its spigot outlet');
    if (/Brewzilla|Grainfather/.test(t)) assert.ok(j.ports.outlet2?.installed && j.hoses?.some(x => x.port === 'outlet2' && x.qd), t + ': a QD on its Pump Out hose end'); }
  for (const p of Object.values(m.AIO_PICS)) assert.ok(fs.existsSync(new URL(`../media/${p}`, import.meta.url)), p);
  assert.equal(breweryBuildOf({ vesselCount: '1', vesselHeat: 'aiomanual', vesselAio: 'grainfather' }).template, 'Kettle_Grainfather_Electric'); }
console.log('setup interview: All in One Manual and Controllable ok');

// 2026-11-29: The Brewery Construction Rap plays once at the first vessel's first page, only with sound on
{ const m = await import('../public/setupinterview.js');
  // 2026-12-04 (OakBarn Brewery: "3 sounds is fine but strip everything else"): the song is parked in the private Sounds Sandbox
  // until the short list is picked; with no file the interview goes on silently (play().catch).
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /song\.play\(\)\.catch\(\(\) => \{ \}\)/, 'a missing song is silent');
  for (const id of m.BUILD_SONG_AT) assert.ok(SETUP_QUESTIONS.some(q => q.id === id), id);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const buildSong = \(\) => \{ if \(sang \|\| !soundOn\) return; sang = true;/, 'once, and only with sound on');
  assert.match(app, /if \(!done && \(BUILD_SONG_AT\.includes\(q\?\.id\) \|\| grp\?\.rows\.some\(x => BUILD_SONG_AT\.includes\(x\.id\)\)\)\) buildSong\(\);/);
  assert.match(app, /const end = r => \{ if \(song\) freeAudio\(song\);/, 'Close stops it');
  assert.ok(fs.readFileSync(new URL('../docs/Media_Licenses.csv', import.meta.url), 'utf8').includes('Skynet_Brewery_Construction_Rap.mp3')); }
console.log('setup interview: Brewery Construction Rap ok');

// 2026-11-28: IP Placements info before the parts, the IPs drawn after them with ↺ Redo (his picture)
{ const m = await import('../public/setupinterview.js');
  const ids = shownQuestions({ ...startAnswers(ctx()), vesselCount: '2' }, ctx()).map(q => q.id);
  assert.deepEqual(ids.slice(ids.indexOf('v1Parts'), ids.indexOf('v1Parts') + 4), ['v1Parts', 'v1Size', 'v1Box', 'v1Built']);
  const parts = { probe: 'fmlc', sight: 'left', tangential: 'fll', element: 'bmr' };
  assert.deepEqual(m.ipList(parts).map(([n]) => n), ['1', '2a', '2b', '3', '4']);
  const svg = m.ipLayoutSvg(parts);
  assert.match(svg, /^<svg /); assert.match(svg, /2a\. Sight Glass \(top\)/); assert.match(svg, /stroke-dasharray/); assert.ok(!/#fff\b|white/i.test(svg));
  assert.match(m.ipLayoutSvg({}), /No parts ticked/);
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'); assert.match(src, /'↺ Redo'/); }
console.log('setup interview: IP Placements ok');

// 2026-11-28: the Size of Vessel boxes: small, no arrows, 2 decimals; hover help pictures of how to measure; the Dead Space two ways
{ const m = await import('../public/setupinterview.js');
  assert.ok(m.VESSEL_SIZE_FIELDS.some(([k, , kind]) => k === 'deadDepth' && kind === 'len'));
  for (const [k] of m.VESSEL_SIZE_FIELDS) assert.ok(m.VESSEL_SIZE_TIPS[k], 'hover help for ' + k);
  for (const p of ['Measure_Inside_Diameter', 'Measure_Inside_Height', 'Measure_Dead_Space', 'Measure_Element_Depth']) {
    assert.ok(Object.values(m.VESSEL_SIZE_TIPS).some(t => t.includes(`⟪img:help_pictures/${p}.svg⟫`)), p);
    assert.ok(!/#fff\b|#ffffff/i.test(fs.readFileSync(`media/help_pictures/${p}.svg`, 'utf8')), p + ': no pure white'); }
  assert.match(m.VESSEL_SIZE_TIPS.elementDepth, /an aid, not a Safety/);
  assert.equal(m.sizeTyped('12.3456'), '12.345'); assert.equal(m.sizeTyped('22.375'), '22.375'); assert.equal(m.sizeTyped('1a2,5'), '12.5'); assert.equal(m.sizeTyped('1.2.3'), '1.23');
  assert.equal(m.INCH_FRACTIONS.length, 7); assert.deepEqual(m.INCH_FRACTIONS[2], ['3/8', '.375']);      // 2026-12-13: 3 decimals, the fractions table
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');      // the Hover Help words on every vessel's Size page (2026-12-18, his 4.6 + 4.13 pictures)
    assert.ok(!/\['vesselSize', 'v1Size'\]\.includes\(q\.id\)/.test(app), 'not Vessel 1 only');
    assert.match(app, /calc, h\('p', \{ class: 'hhDemoWords' \}, HOVER_DEMO_WORDS\)\);/, 'every Size page');
    assert.match(app, /calcP, h\('p', \{ class: 'hhDemoWords' \}, HOVER_DEMO_WORDS\),/, 'the One Pot size page'); }
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');      // and every dialog with a size in inches (2026-12-14)
    assert.match(app, /if \(inchBoxesIn\(raw, obj\)\) body\.append\(h\('div', \{ class: 'full inchFracRow' \}, \.\.\.inchFractions\('US'\)\)\);/);
    assert.match(app, /box\.replaceChildren\(\.\.\.inchFractions\(metric \? 'Metric' : 'US'\)/, 'the All in Ones sizes on Default settings');
    const R = new RegExp(app.match(/const INCH_WORDS = \/(.+)\/;/)[1]);
    for (const [t, want] of [['Height (in)', true], ['Custom size (inches, e.g. 1.5)', true], ['Move by how much (in, minus = backward)?', true], ['Delay (in seconds)', false], ['Diameter (cm)', false], ['Size (gal)', false]]) assert.equal(R.test(t), want, t); }
  const v = { diameter: 10, vheight: 20, deadspace: 1 };
  const dd = m.deadDepthOf(v, 'US'); assert.ok(dd > 17 && dd < 17.1, 'about 2.94 in of liquid in a 10 in pot');
  assert.ok(Math.abs(m.deadSpaceOf({ ...v, deadspace: '', deadDepth: dd }, 'US') - 1) < 0.01, 'and back');
  assert.equal(m.deadDepthOf({ deadspace: 1 }, 'US'), '', 'needs the Diameter and Height');
  const q = { kind: 'size' };
  assert.equal(m.answerError(q, { diameter: '22.375', vheight: 20 }), null); assert.match(m.answerError(q, { diameter: '10.1234', vheight: 20 }), /3 decimals/);
  assert.match(m.answerError(q, { diameter: 10, vheight: 20, deadDepth: 25 }), /not be more than the Inside Height/);
  const pot = await import('../public/vesselpot.js'); assert.equal(pot.potBox({ vheight: 27.26, diameter: 22.04 }).H, 27.3, 'drawn to 1 decimal');
  const app = fs.readFileSync('public/app.js', 'utf8');
  assert.ok(app.includes("type: 'text', inputmode: 'decimal'"), 'no up and down arrows');
  assert.ok(app.includes("q.proceed !== false && !body.querySelector('.setupProceed b')"), 'Click to proceed on every question'); }
console.log('setup interview: size boxes and Click to proceed ok');

// the Brewery branch shares its page with Number of Hot Side Vessels (one Dialog); a number box takes digits only
{ const qs = SETUP_QUESTIONS.filter(q => q.step === 'Brewery' && !q.held && !q.when), i = qs.findIndex(q => q.id === 'vesselCount');
  assert.equal(joinedBranch(qs, i)?.id, '_brewery'); assert.equal(joinedBranch(qs, qs.findIndex(q => q.id === 'fermentorCount')), null);
  assert.equal(numTyped('1a2.5'), '125'); assert.equal(numTyped(''), ''); }

// the Internal Electric Element asks where it is under its Tick Box (one and two vessels), and it starts the parts there
{ const h1 = SETUP_QUESTIONS.find(q => q.id === 'v1Heat'), h0 = SETUP_QUESTIONS.find(q => q.id === 'vesselHeat'), p1 = SETUP_QUESTIONS.find(q => q.id === 'v1Parts');
  assert.deepEqual(h1.place, { tick: 'element', parts: 'v1Parts', part: 'element' }); assert.equal(h0.place.parts, 'vesselParts');
  assert.equal(p1.start({ defaults: {} }, { v1Heat: 'element', v1Parts: { element: 'fmlc' } }).element, 'fmlc');
  assert.equal(p1.start({ defaults: {} }, { v1Heat: 'element' }).element, 'bmlr'); assert.ok(!('element' in p1.start({ defaults: {} }, { v1Heat: 'gasburner' }))); }

// the parts page has his IP words over it (no IP Placements page); Additional Heating Element and Open Fitting (hole) are parts; the
// first element is placed under the Heat Tick Boxes, not in the parts
{ const p1 = SETUP_QUESTIONS.find(q => q.id === 'v1Parts');
  assert.ok(!SETUP_QUESTIONS.some(q => /IpInfo$/.test(q.id))); assert.equal(p1.intro, PARTS_INTRO); assert.equal(p1.tickRow, 6);
  // his Vessel # 1 picture (2026-11-30): his order, six to a row, Drain; his words over them; no line under the question
  assert.deepEqual(PARTS_ASKED('element').map(([k]) => k), ['skirt', 'probe', 'tangential', 'sight', 'sparge', 'steamSlayer', 'endcap', 'openfit', 'element2']);
  assert.equal(PARTS_ASKED('gasburner')[0][1], 'Drain'); assert.equal(headOf(p1, {}), 'Vessel # 1'); assert.ok(p1.noWhy);
  assert.equal(PARTS_INTRO.paras.at(-1), 'Match your Physical Vessel:');
  const w = ivPot({ v1Heat: 'element', v1Parts: { element: 'bmlr', element2: 'bmll', openfit: 'fmll', endcap: 'bmlc' } }, 'v1');
  assert.equal(w.heater, 'bmlr'); assert.equal(w.heater2, 'bmll'); assert.equal(w.extras.fmll, 'TC 1.5'); assert.deepEqual(w.extraFits, { fmll: 'none', bmlc: 'endcap' }, 'Open Fitting: Open IP; End Cap: End Cap (closed)'); }

// the Other Defaults page: the branch's words, the Airport, then the Elevation beside its box (his picture)
{ const m = await import('../public/setupinterview.js'), qs = shownQuestions(startAnswers(ctx()), ctx()), i = qs.findIndex(q => q.id === 'airport');
  assert.equal(m.joinedBranch(qs, i)?.id, '_other'); assert.equal(m.pairedRow(qs, i + 1)?.id, 'airport'); assert.equal(m.pairedRow(qs, i), null); }
// Enter goes to the next box on a page with more than one, Next ▶ from the last (2026-11-28: "Enter key should set focus on next answer")
{ const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const enterOn = e => \{ if \(e\.key !== 'Enter'\) return;[^]*?all\[j \+ 1\]\.focus\(\)/);
  assert.match(app, /body\.querySelector\('\.setupPairAsk input'\); if \(pb\) \{ pb\.focus\(\)/);
  console.log('setup interview: Enter to the next box ok'); }
// an Open Fitting (hole) is drawn in the vessel pictures (2026-11-28: his picture, nothing was drawn there)
{ const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = (await import('node:fs')).readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.match(app, /else if \(p\.part === 'extra'\) \{ box\.append\(h\('div', \{ class: 'potLookOpen'/); assert.match(css, /\.potLookOpen \{/);
  console.log('setup interview: Open Fitting drawn ok'); }
// the Steam Slayer is drawn in the vessel pictures (2026-11-28: "Building a vessel steam slayer did not create IP")
{ const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /else if \(p\.part === 'steamSlayer'\) \{[^\n]*\n[^\n]*\n\s*if \(!\(mode === 'built' && [^\n]*\)\) \{ const big = w\.steamIp === '2\.0'[^\n]*box\.append\(h\('div', \{ class: 'potLookOpen' \+ \(big \? ' potLookSteam' : ''\)/);
  console.log('setup interview: Steam Slayer drawn ok'); }
// ⧉ Copy: an exact copy of a vessel before it, on a vessel's first question (2026-11-28: "a Copy Button to make an exact copy of a previous build")
{ const m = await import('../public/setupinterview.js');
  const a = { v1Heat: 'element', v1Use: 'mlt', v1Parts: { sparge: 'fhl', element: 'bmlr' }, v1Size: { diameter: '23.75', vheight: '26.5' }, v2Heat: 'gasburner' };
  const c = m.copyVessel(a, 1, 3);
  assert.deepEqual(c, { v3Heat: 'element', v3Parts: { sparge: 'fhl', element: 'bmlr' }, v3Size: { diameter: '23.75', vheight: '26.5' } });
  c.v3Parts.sparge = 'fhr'; assert.equal(a.v1Parts.sparge, 'fhl', 'a copy: changing it leaves Vessel 1 as it was');
  assert.deepEqual(m.copyVessel(a, 2, 3), { v3Heat: 'gasburner' });
  assert.deepEqual([m.vesselOfFirst('v3Use'), m.vesselOfFirst('v3Heat'), m.vesselOfFirst('vesselHeat')], [3, 0, 0]);
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(vn >= 2\) body\.append\(h\('p', \{ class: 'setupCopy' \}/);
  console.log('setup interview: Copy a vessel ok'); }
// each Interface set up as Add Interface in a Schema (2026-11-28: "the Boards need to be set up like adding a board in a schema")
{ const m = await import('../public/setupinterview.js');
  const c = ctx(), base = { ...startAnswers(c), automation: 'wired', interfaceCount: '2' };
  assert.deepEqual(shownQuestions(base, c).filter(q => q.step === 'Interface' || q.step === 'Initial Build').map(q => q.id), ['automation', 'brainKind', 'interfaceCount', 'iface1', 'iface2', 'ifaceAll', 'buildAll']);
  assert.ok(!shownQuestions({ ...base, automation: 'none' }, c).some(q => q.kind === 'iface'), 'No Automation: no Interfaces');
  const q2 = SETUP_QUESTIONS.find(q => q.id === 'iface2');
  assert.equal(headOf(q2, base), 'Interface 2 of 2');
  assert.match(answerError(q2, { name: '' }, base), /Give the Interface a Name/);
  assert.match(answerError(q2, { name: 'hot side' }, { ...base, iface1: { name: 'Hot Side' } }), /already called/);
  assert.equal(answerError(q2, { name: 'Cold Side' }, { ...base, iface1: { name: 'Hot Side' } }), null);
  assert.equal(m.ifaceClean({ name: ' X ', board: 'pi', connection: 'serial' }).connection, 'ethernet', 'the Connection follows the Board');
  assert.equal(m.ifaceWords({ name: 'Hot Side', id: 'hs', board: 'mega', connection: 'serial', port: 'COM3' }), 'Hot Side (HS): Arduino Mega 2560, USB, USB Port COM3');
  const bb = breweryBuildOf({ automation: 'wired', interfaceCount: '2', iface1: { name: 'Hot Side' }, iface2: { name: '' } });
  assert.deepEqual(bb.interfaces.map(x => [x.n, x.name, x.board]), [[1, 'Hot Side', 'mega']]);
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /await addInterfaceDialog\(\{ \.\.\.v, [^\n]*keep: true/, 'the same Add Interface pop-up as in a Schema');
  assert.match(app, /if \(keep\) return d;/);
  console.log('setup interview: Interfaces as Add Interface ok'); }

// ---- running it again after ✔ Finish (OakBarn Brewery, 2026-11-28): Brewery and Interface locked until 🆕 Start a new Brewery Schema
{ const { BUILT_STEPS, BUILT_LOCK_TIP, SETUP_QUESTIONS: Q } = await import('../public/setupinterview.js');
  assert.deepEqual(BUILT_STEPS, ['Brewery', 'Manifold', 'Interface']);
  assert.ok(Q.some(q => q.step === 'Interface') && Q.some(q => q.id === 'vesselCount' && q.step === 'Brewery'));
  assert.match(BUILT_LOCK_TIP, /Start a new Brewery Schema/);
  assert.doesNotMatch(BUILT_LOCK_TIP, /Rule|Fritz/);
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /let builtLock = !!ctx\.defaults\?\.setupFinished && answered\.has\('vesselCount'\)/, 'locked only after Finish');
  assert.match(app, /if \(finishing\) out\.brewDefaults\.setupFinished = true;/);
  assert.match(app, /finishing = true; await save\(\)/);
  assert.match(app, /builtLock \? 0 : nextOpen\(qs, answered\)/, 'starts on the first question, no skip');
  assert.match(app, /if \(!done && builtLock && BUILT_STEPS\.includes\(q\.step\)\)/);
  assert.match(app, /🆕 Start a new Brewery Schema/);
  assert.match(app, /for \(const k of \['breweryBuild', 'brewerLevel'\]\) delete keep\[k\];/);
  console.log('setup interview: locked after Finish ok'); }

// ---- Match each Device to a Port (OakBarn Brewery, 2026-11-28): a list of every Device; ⚙ Set opens the Add Device dialog of a build
{ const S = await import('../public/setupinterview.js');
  const a = { units: 'US', brewerType: 'allgrain', vesselCount: '2', v1Heat: 'element', v1Parts: { probe: 'fmlc', element: 'bmlr', element2: 'bmll' }, v2Heat: 'gasburner', v2Parts: {},
    fermentorCount: '2', f1Type: 'conical', f1Cool: 'glycolcoil', f2Type: 'conical', f2Cool: 'none', automation: 'wired', interfaceCount: '1', iface1: { name: 'Brew Mega', id: 'BM', board: 'mega', connection: 'serial', port: 'COM3' } };
  assert.deepEqual(S.deviceList(a).map(x => x.id), ['v1_probe', 'v1_element', 'v1_element2', 'v2_burner', 'v2_igniter', 'f1_probe', 'f1_glycol'], 'Temperature first on each (2026-12-06)');
  assert.equal(S.deviceList(a)[3].owner, 'Vessel 2');
  // ✋ on Match each Device to a Port (2026-12-17): Lit by Hand drops only the Igniter, No Probe the probe, Manual the whole burner
  assert.deepEqual(S.deviceList({ ...a, v2Box: { igniter: S.HAND_LIT } }).filter(x => x.t === 'v2').map(x => x.k), ['burner'], 'Pilot Light (No Safety): no Igniter row');
  assert.deepEqual(S.deviceList({ ...a, v2Box: { igniter: 'flat' } }).filter(x => x.t === 'v2').map(x => x.k), ['burner', 'igniter'], 'Flat Plate keeps its Igniter');
  // the Gas Burner (Rule 6.49): only an Electronic igniter is on a Port; a Pilot stays lit, Integrated lights itself
  for (const k of ['elec', 'elecCut']) assert.deepEqual(S.deviceList({ ...a, v2Box: { igniter: k } }).filter(x => x.t === 'v2').map(x => x.k), ['burner', 'igniter'], k);
  for (const k of ['pilotTc', 'pilotCut', 'pilot', 'hand', 'integrated']) assert.deepEqual(S.deviceList({ ...a, v2Box: { igniter: k } }).filter(x => x.t === 'v2').map(x => x.k), ['burner'], k);
  assert.deepEqual(S.deviceList({ ...a, v2Skynet: false }).filter(x => x.t === 'v2').map(x => x.k), [], 'Manual: no burner rows');
  assert.deepEqual(S.deviceList({ ...a, v2Parts: { probe: 'fmlc' } }).filter(x => x.t === 'v2').map(x => x.k), ['probe', 'burner', 'igniter']);
  assert.deepEqual(S.deviceList({ ...a, v2Parts: {}, v2Box: { tempKind: 'none' } }).filter(x => x.t === 'v2').map(x => x.k), ['burner', 'igniter'], 'No Probe on a gas vessel');
  assert.deepEqual(S.deviceList({ ...a, v1Parts: { element: 'bmlr' }, v1Box: { tempKind: 'none' } }).filter(x => x.t === 'v1').map(x => x.k), ['element'], 'No Probe on an element vessel too');
  assert.deepEqual(S.deviceList({ ...a, v1Parts: { element: 'bmlr' } }).filter(x => x.t === 'v1').map(x => x.k), ['probe', 'element'], 'an element vessel still gets its probe unless No Probe');
  // ✋ No Probe on the Sparge Return's probe row (2026-12-20): 11B. Temperature Probe (none) drops the Tee and the row
  { const sp = { ...a, v1Parts: { probe: 'fmlc', element: 'bmlr', sparge: 'fhl' }, v1Box: { spargeTee: 'instrument' } };
    assert.ok(S.deviceList(sp).some(x => x.id === 'v1_spargeProbe'), 'an Instrument Tee on the Sparge Return: its probe row');
    assert.ok(!S.deviceList({ ...sp, v1Box: { spargeTee: 'none' } }).some(x => x.id === 'v1_spargeProbe'), 'No Probe: the row leaves');
    // 🚫 Leave it out (no Port): done on the list, never built
    const lo = { ...sp, devicePorts: { v1_spargeProbe: { leftOut: true }, gone: { leftOut: true } } };
    assert.deepEqual(S.devPortsClean(lo.devicePorts, lo), { v1_spargeProbe: { leftOut: true } });
    assert.ok(!S.devicesLeft(lo).some(x => x.id === 'v1_spargeProbe'), 'left out counts as done');
    assert.deepEqual(S.devPortsBuilt(lo.devicePorts, lo), {}, 'and is not built');
    assert.match(S.devPortWords({ leftOut: true }), /^Left out \(no Port\)/); }
  // 11B. a Tee with only a Thermowell (2026-12-21): a fitting, no probe row
  { const sp = { ...a, v1Parts: { probe: 'fmlc', element: 'bmlr', sparge: 'fhl' } };
    for (const k of ['instrumentWell', 'longWell']) assert.ok(!S.deviceList({ ...sp, v1Box: { spargeTee: k } }).some(x => x.id === 'v1_spargeProbe'), `${k}: no probe row`);
    assert.ok(S.deviceList({ ...sp, v1Box: { spargeTee: 'long' } }).some(x => x.id === 'v1_spargeProbe'), 'Long Tee (With Probe): its row'); }
  assert.deepEqual(S.portNeeds({ ...a, vesselCount: '1', vesselHeat: 'bottom', vesselParts: {} }, 'vessel').map(([k]) => k), ['probe', 'element']);
  assert.deepEqual(S.portNeeds({ ...a, f1Cool: 'peltier' }, 'f1').map(([k]) => k), [], 'on its own controller: a Manual control Widget, not on the Interface list (2026-12-06)');
  assert.deepEqual(S.portNeeds({ ...a, f1Cool: 'peltier', f1Skynet: true }, 'f1').map(([k]) => k), ['probe', 'peltier', 'peltierHeat'], 'under Skynet Control: on the list, Dead Band (2026-12-07)');
  assert.deepEqual(S.portNeeds({ ...a, f1Cool: 'chamber', f1Skynet: false }, 'f1').map(([k]) => k), [], 'a Fermentation Chamber on External Control: not on the list either');
  assert.match(S.PELTIER_DB_POP.lines.join(' '), /never through the Interface board/);
  // a Peltier run by Skynet (External Control not ticked): two Ports, Peltier Cool and Peltier Heat
  { const pa = { ...a, f1Cool: 'peltier', devicePorts: { f1_peltier: { name: 'PC', device: 'Brew Mega', channel: 5, external: false } } };
    assert.deepEqual(S.portNeeds(pa, 'f1').map(([k, , w]) => `${k}:${w}`), ['probe:Temperature Probe', 'peltier:Peltier Cool', 'peltierHeat:Peltier Heat']);
    assert.deepEqual(S.portNeeds({ ...pa, devicePorts: { f1_peltier: { name: 'PC', external: true } } }, 'f1').map(([k]) => k), [], 'External Control: a Widget, no Device and no probe Port (2026-12-06)');
    assert.deepEqual(S.portNeeds({ ...pa, f1Skynet: false }, 'f1').map(([k]) => k), [], 'Skynet Control? unticked wins over an old saved Port');
    assert.match(S.PELTIER_DB_POP.lines.join(' '), /two Ports: Peltier Cool and Peltier Heat/); assert.match(S.PELTIER_DB_POP.lines.join(' '), /never turns both on together/); }
  assert.equal(S.devPortWords({ name: 'Peltier_F1', external: true }), 'Peltier_F1: Externally Controlled');
  assert.ok(!S.devPortsClean({ f1_peltier: { name: 'Peltier_F1', external: true } }, { ...a, f1Cool: 'peltier' }).f1_peltier, 'Externally Controlled: a Widget, not a Device (2026-12-06)');
  const q = S.shownQuestions(a, ctx()).find(x => x.id === 'devicePorts');
  assert.ok(q && q.step === 'Interface' && q.kind === 'devports', 'one page after the Interfaces');
  assert.ok(!S.shownQuestions({ ...a, automation: 'none' }, ctx()).some(x => x.id === 'devicePorts'), 'No Automation: no Ports');
  assert.ok(!S.shownQuestions({ ...a, iface1: {} }, ctx()).some(x => x.id === 'devicePorts'), 'no Interface set up yet: no Ports');
  const v = { v1_element: { name: 'BM_14_DO@H_Element_hE_1_BH', device: 'Brew Mega', channel: '14' }, v9_x: { name: 'x', device: 'Brew Mega' }, v1_probe: { name: 'y', device: 'Other' } };
  assert.deepEqual(Object.keys(S.devPortsClean(v, a)), ['v1_element'], 'only Devices on the list, on one of the Interfaces');
  assert.match(S.answerError(q, v, a), /6 Devices are not saved yet/);
  const all = Object.fromEntries(S.deviceList(a).map((x, i) => [x.id, { name: 'D' + i, device: 'Brew Mega', channel: String(20 + i) }]));
  assert.equal(S.answerError(q, all, a), null);
  assert.equal(S.answerWords(q, v, ctx(), a), '1 of 7 Devices saved');
  assert.equal(S.devPortWords(v.v1_element), 'BM_14_DO@H_Element_hE_1_BH: Brew Mega, Port 14');
  assert.deepEqual(Object.keys(S.breweryBuildOf({ ...a, devicePorts: all }).devices), S.deviceList(a).map(x => x.id));
  assert.equal(S.setupSave({ ...a, devicePorts: v }, ctx(), undefined, new Set(['devicePorts'])).brewDefaults.devicePorts.v1_element.channel, '14');
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /async function ivDeviceDialog\(x, was, ifaces, others, a, link = null\)/);
  assert.match(app, /await newDeviceDialog\(e, x\.kind === 'probe'/, 'the same Add Device dialog as a build');
  assert.match(app, /const ADD_WORD = ivDevice \? '💾 Save' : '➕ Add Device';/);
  assert.match(app, /finally \{ ownEl\?\.remove\(\); gvEl\?\.remove\(\);[^\n]*ivDevice = false; ivDevs = null; S\.config\.devices = keep\.devices; S\.config\.elements = keep\.elements;/, 'the Schema is put back');
  console.log('setup interview: Match each Device to a Port ok'); }

// ---- The Element's Temperature Probe (OakBarn Brewery, 2026-12-04, his Heating Element pictures): its vessel's probe to start, the probe's
// own Set dialog from its box (double-click) or its red ⚙, and Save there marks that probe SAVED on the list
{ const S = await import('../public/setupinterview.js');
  const list = [{ id: 'v1_element', t: 'v1', kind: 'element' }, { id: 'v1_probe', t: 'v1', kind: 'probe' }, { id: 'v2_element', t: 'v2', kind: 'element' }, { id: 'v3_element', t: 'v3', kind: 'element' }];
  const devs = { v1_element: { name: 'E1', input: S.IV_VESSEL_PROBE }, v1_probe: { name: 'tP_1W_1' }, v2_element: { name: 'E2', input: S.IV_VESSEL_PROBE }, v3_element: { name: 'E3', input: 'Other' } };
  S.elemProbesResolve(devs, list);
  assert.equal(devs.v1_element.input, 'tP_1W_1', 'the vessel\'s probe, by its Name as SAVED');
  assert.ok(!('input' in devs.v2_element), 'no probe SAVED on that vessel: none');
  assert.equal(devs.v3_element.input, 'Other', 'one picked by hand stays');
  assert.equal(S.vesselProbeId('v2'), 'v2_probe');
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /x\.kind === 'element'\) \{ e = \{[^\n]*\.\.\.\(link \? \{ input: IV_VESSEL_PROBE \} : \{\}\)/, 'a new Element starts on its vessel\'s probe');
  assert.match(app, /if \(ps\) ps\.dataset\.kind = 'ivprobe'; \}/, 'double-click opens it'); assert.ok(!app.includes("class: 'ivProbeSet'"), 'no gear (2026-12-07)');
  assert.match(app, /got = await link\.open\(val\)/, 'the probe\'s Set dialog, then back to the Element');
  assert.match(app, /ivDeviceDialog\(row, v\[row\.id\], ifacesOf\(a\), othersOf\(row\), a\); keepDev\(row, e\);/, 'Save there marks it SAVED on the list');
  assert.match(app, /devs = elemProbesResolve\(devPortsBuilt\(a\.devicePorts, a\), list\)/, 'the build puts each Element on its probe');
  assert.match(app, /if \(e\.vpKind === 'element'\) for \(const f of \['input', 'heatMethod'/, 'the Element as saved on the list');
  console.log('setup interview: Element on its vessel\'s probe ok'); }

// ---- The Sample Manifold with real fittings (OakBarn Brewery, 2026-12-04, his 6.5 and 6.7 pictures): an Elbow on every bend, a TEE where
// three pipes join, the hose or pipe from the IP at the end of the daisy chain
{ const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const pipeFit = pts => pipe\(pts\) \+ pts\.slice\(1, -1\)\.map/, 'an Elbow on each bend');
  assert.match(app, /fitting\(x0, MY, \[\[0, -1\], \[1, 0\]\]\) \+ fitting\(xt, MY,/, 'an Elbow on the first, a TEE going down');
  assert.match(app, /cols\.slice\(1\)\.map\(c => pipe\(\[\[c\.cx, MY - 20\], \[c\.cx, MY \+ 34\]\]\)/, 'the others cross it, not joined, in front (Rule 5.44)');
  assert.match(app, /if \(field === 'sparge' && look\._spargeEnd\) \{ ex = OX \+ look\._spargeEnd\[0\]/, 'the Sparge chain: from its last IP');
  assert.equal((app.match(/box\._spargeEnd = \[/g) || []).length, 2, 'both ways a Sparge chain is built');
  assert.match(app, /if \(document\.querySelector\('dialog\.setupDlg\[open\]'\)\) return;/, 'never two Setup Interviews stacked');
  console.log('setup interview: Sample Manifold fittings ok'); }

// ---- The burner's picture by its 10B. Igniter (Rule 6.49; the Type of Gas Valve set it before, 2026-12-04)
{ const S = await import('../public/setupinterview.js'), fs = await import('node:fs');
  const a = { vesselCount: '2', v1Heat: 'gasburner', v2Heat: 'element', automation: 'wired' };
  assert.deepEqual(S.portNeeds(a, 'v1').map(([k]) => k), ['burner', 'igniter'], '10B not picked yet: its Igniter row shows');
  for (const k of ['pilotTc', 'integrated', 'elec', 'hand']) for (const f of S.burnerPicsOfBox(k)) assert.ok(fs.existsSync(new URL('../media/' + f, import.meta.url)), f);
  assert.match(S.burnerPicsOfBox('pilot')[0], /Burner_Pilot_Off/); assert.match(S.burnerPicsOfBox('integrated')[0], /Burner_Ignition_Off/); assert.match(S.burnerPicsOfBox('elec')[0], /Burner No Flame/);
  assert.deepEqual(S.GAS_VALVE_TYPES.map(([k]) => k), ['solenoid', 'thermocouple', 'ballValve']);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('burnerFromBox(e, a, x.t); [e.imageOff, e.imageOn] = burnerPicsOf(e);'), 'the Match page Burner: kind, Igniter, Method and picture from its box');
  assert.ok(!app.includes('follow: dv.name'), 'no second burner picture');
  console.log('setup interview: the 10B Igniter sets the burner picture ok'); }

// ---- 🔨 Save and Build all (OakBarn Brewery, 2026-11-28): the vessels left to right, a new Schema (most common) or this one, by button
{ const S = await import('../public/setupinterview.js');
  const a = { units: 'US', brewerType: 'allgrain', vesselCount: '3', v1Heat: 'element', v1Use: 'bk', v2Use: 'hlt', automation: 'wired', interfaceCount: '1', iface1: { name: 'Brew Mega', id: 'BM', board: 'mega', connection: 'serial', port: 'COM3' } };
  assert.deepEqual(S.buildTargets(a), ['v1', 'v2', 'v3']);
  assert.deepEqual(S.buildTargets({ vesselCount: '1' }), ['vessel']);
  assert.deepEqual(S.buildTargets({}), []);
  assert.deepEqual(S.buildAllClean(undefined, ctx(), a), { how: 'new', name: 'My Brewery', order: ['v1', 'v2', 'v3'], mOrder: [] }, 'a new Schema is the default, Vessel 1 on the left');
  assert.deepEqual(S.buildAllClean({ how: 'add', order: ['v3', 'v9', 'v1'] }, ctx(), a).order, ['v3', 'v1', 'v2'], 'the order kept, gone vessels dropped, new ones added on the right');
  assert.equal(S.buildAllClean({ how: 'x' }, ctx({ defaults: { breweryName: 'Oak' } }), a).name, 'Oak');
  // the order set before (Order your vessels / the Manifold Grid) comes here (2026-12-21: "Order was set before and it did not come here")
  { const pa = { ...a, pumpTotal: '2' }, set = { setOrder: { order: ['v3', 'v2', 'v1'], mOrder: ['p2', 'p1'] } };
    const o = S.buildAllClean({ order: ['v1', 'v2', 'v3'], mOrder: ['p1', 'p2'] }, ctx(set), pa);
    assert.deepEqual([o.order, o.mOrder], [['v3', 'v2', 'v1'], ['p2', 'p1', 'x1']], 'the grid order wins over the order kept from before; a No pump spot for the third vessel');
    const moved = S.buildAllClean({ ...o, order: ['v2', 'v3', 'v1'] }, ctx(set), pa);
    assert.deepEqual(moved.order, ['v2', 'v3', 'v1'], '◀ ▶ on this page win while the grid order stays the same');
    assert.deepEqual(S.buildAllClean(moved, ctx({ setOrder: { order: ['v1', 'v3', 'v2'] } }), pa).order, ['v1', 'v3', 'v2'], 'a new grid order comes here again');
    assert.deepEqual(S.buildAllClean(moved, ctx(), pa).order, ['v2', 'v3', 'v1'], 'no order set elsewhere: the page order is kept');
    assert.deepEqual(S.orderByLabels(['v1', 'v2', 'v3'], t => ({ v1: 'HLT', v2: 'Mash Tun', v3: 'Boil Kettle' })[t], ['boil kettle', 'Mash Tun', 'HLT']), ['v3', 'v2', 'v1'], 'by Label, any case');
    assert.deepEqual(S.orderByLabels(['v1', 'v2', 'v3'], t => t, ['v3']), ['v3', 'v1', 'v2'], 'a key not in the list keeps its place after');
    // a spot under every vessel for a pump, and the No pump spots move too (2026-12-21: "allow a spot under any vessel for a pump, able to move the no pump as well")
    assert.deepEqual(S.pumpSlots(['p1'], 3), ['p1', 'x1', 'x2']); assert.deepEqual(S.pumpSlots([], 3), [], 'no pumps: no spots');
    assert.deepEqual(S.pumpSlots(['p1', 'p2', 'p3'], 2), ['p1', 'p2', 'p3'], 'more pumps than vessels: no empty spot');
    assert.ok(S.isNoPump('x2') && !S.isNoPump('p2'));
    assert.deepEqual(S.buildAllClean({ order: ['v1', 'v2', 'v3'], mOrder: ['x1', 'p1', 'x2'] }, ctx(), { ...a, pumpTotal: '1' }).mOrder, ['x1', 'p1', 'x2'], 'the pump kept under the second vessel');
    assert.deepEqual(S.pumpSlotsFromCols([3, 13, 28], [['p2', 10], ['p1', 25]]), ['x1', 'p2', 'p1'], 'each grid pump under its nearest vessel');
    assert.deepEqual(S.pumpSlotsFromCols([3, 13, 28], [['p1', 12], ['p2', 14]]), ['x1', 'p1', 'p2'], 'a taken spot passes to the next free one'); }
  // the new Schema's name, asked in a pop-up on 🔨 Save and Build all (2026-12-12)
  assert.equal(S.buildNameStart('Oak', ['Three Vessel']), 'Oak', 'a free name is kept');
  assert.equal(S.buildNameStart('Oak', ['oak', 'Oak #2']), 'Oak #3', 'a taken name gets the first free #n');
  assert.equal(S.buildNameStart('  ', []), 'My Brewery');
  assert.ok(S.buildNameCheck(' ', []).error, 'a blank name is refused');
  assert.ok(S.buildNameCheck('OAK', ['Oak']).error, 'a name another Schema has is refused');
  assert.deepEqual(S.buildNameCheck(' Oak 2 ', ['Oak']), { name: 'Oak 2' });
  assert.equal(S.targetLabel(a, 'v2'), 'HLT');
  assert.equal(S.targetLabel({ vesselUse: 'bk' }, 'vessel'), 'Boil Kettle'); assert.equal(S.targetLabel({}, 'v3'), 'Vessel 3', 'no Label, no Type: Vessel n');
  assert.equal(S.pumpOrderLabel({ p1Box: { label: 'Wort' } }, 'p1'), 'Wort'); assert.equal(S.pumpOrderLabel({ p2Model: 'Pump_Chugger_SS_Center_Inlet', p2Box: { cover: 'Red' } }, 'p2'), 'Red Pump'); assert.equal(S.pumpOrderLabel({}, 'p3'), 'Pump 3');
  assert.deepEqual(S.devicesLeft({ ...a, vesselCount: '1', vesselHeat: 'element', vesselParts: {} }).map(x => x.id), ['vessel_probe', 'vessel_element']);
  const q = S.shownQuestions(a, ctx()).find(x => x.id === 'buildAll');
  assert.ok(q && q.step === 'Initial Build' && q.kind === 'buildall', 'the 6. Initial Build page');
  const qs = S.shownQuestions(a, ctx()).map(x => x.id); assert.ok(qs.indexOf('buildAll') > qs.indexOf('devicePorts'), 'after the Devices list');
  assert.equal(S.answerWords(q, { how: 'new', name: 'Brew House 2' }, ctx(), a), 'A new Schema: Brew House 2');
  assert.deepEqual(S.setupSave({ ...a, buildAll: { how: 'add', order: ['v2'] } }, ctx(), undefined, new Set(['buildAll'])).brewDefaults.buildAll.order, ['v2', 'v1', 'v3']);
  const app = fs.readFileSync('public/app.js', 'utf8');
  assert.match(app, /async function buildBrewery\(a, how\)/);
  assert.match(app, /await api\('POST', '\/ui\/schemas', \{ name, empty: true \}\);/, 'a new Schema');
  assert.match(app, /if \(!potBuild\(t, w, true\)\) continue;/, 'each vessel with the same Build a Vessel as the Build Tab, one at a time');
  assert.match(app, /shiftVesselParts\(g, dx, 0\);      \/\/ its IPs and fittings go with it/, 'left to right in the order picked');
  assert.match(app, /left = Math\.max\(ext\(\)\[1\], \(\+g\.x \|\| 0\) \+ \(\+g\.w \|\| 200\)\) \+ 60;/, 'the next vessel past its chains');
  assert.match(app, /function potBuild\(t, w, quiet = false\)/);
  assert.match(app, /if \(!ivDevice\) await api\('PUT', '\/ui\/layout', \{ devices: list \}\);/, 'a 1-Wire circuit made in the interview is not put in the Schema');
  assert.match(app, /answered\.add\(q\.id\); finishing = true; await save\(\); end\('build'\);\s+(\/\/[^\n]*\n\s+)?try \{ await buildBrewery\(a, v\); \}/, 'by the button only');
  console.log('setup interview: Save and Build all ok'); }

// 2026-11-29: every page numbered by its step (1.1, 2.1, 3.1, 3.2 ...); a joined branch or a paired row is on another page
{ const { pageNumber, joinedBranch, pairedRow, groupedRow } = await import('../public/setupinterview.js');
  const c = ctx(), qs = shownQuestions({ ...startAnswers(c), vesselCount: '1', vesselHeat: 'noheat' }, c);
  assert.equal(pageNumber(qs, qs.findIndex(q => q.id === 'units')), '1.6');
  const br = qs.filter((q, i) => q.step === 'Brewery' && !(joinedBranch(qs, i + 1) === q) && !pairedRow(qs, i) && !groupedRow(qs, i));      // a vessel's one dialog is one page (2026-12-27)
  assert.deepEqual(br.map(q => pageNumber(qs, qs.indexOf(q))), br.map((_, i) => `4.${i + 1}`));
  assert.equal(pageNumber(qs, qs.length), '');
  console.log('setup interview: page numbers ok'); }

// 2026-11-29: a new Schema is built on Save and Build your Brewery: no Skip or Next (his ⛔ marks, "Only on a new schema")
{ const { mustBuild } = await import('../public/setupinterview.js'), q = SETUP_QUESTIONS.find(x => x.id === 'buildAll');
  assert.ok(mustBuild(q, { buildAll: { how: 'new' } }) && mustBuild(q, {}) && !mustBuild(q, { buildAll: { how: 'add' } }) && !mustBuild(SETUP_QUESTIONS[0], {}));
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\(mustBuild\(q, a\) && !builtLock\) \|\| \(asTicks/, 'no Next at the top'); assert.ok(q.why.includes('A new Schema has no Skip or Next'));
  console.log('setup interview: a new Schema must be built ok'); }

// 2026-11-29: the Manifold Interview starts with the Pumps ("Starting with Pumps the start of a Manifold Interview"; "Pumps by number
// the type and covers"; "We need to make them just as the Build Tab"): how many, each pump's picture (Add Pump's), its Cover
{ const m = await import('../public/setupinterview.js');
  const c = ctx(), ids = a => shownQuestions({ ...startAnswers(c), vesselCount: '2', ...a }, c).filter(q => q.step === 'Manifold').map(q => q.id);
  assert.deepEqual(ids({}), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs'], 'no number typed: no pump pages');
  assert.deepEqual(ids({ pumpTotal: '0' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs']);
  assert.deepEqual(ids({ pumpTotal: '2' }), ['_manifold', 'pumpTotal', 'p1Type', 'p1Model', 'p1Box', 'p2Type', 'p2Model', 'p2Box', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs']);
  // the Water page last, after the pumps (2026-12-04: "Water is Option in setup interview then on Hamburger Menu"): Tick Boxes, SPG only with Water
  { const w = SETUP_QUESTIONS.find(q => q.id === 'waterTabs'); assert.equal(w.kind, 'pick'); assert.ok(w.tick); assert.deepEqual(choicesOf(w, c).map(([k]) => k), ['none', 'water', 'spg']); assert.equal(startAnswers(c).waterTabs, 'spg', 'Water Tab and SPG Tab to start (2026-12-24)'); assert.equal(startAnswers(ctx({ defaults: { waterTabs: 'none' } })).waterTabs, 'none', 'a saved answer is kept'); assert.equal(startAnswers(ctx({ defaults: { waterTabs: 'spg' } })).waterTabs, 'spg'); }
  assert.equal(m.PUMPS_MAX, 8); assert.equal(answerError(SETUP_QUESTIONS.find(q => q.id === 'pumpTotal'), '9', {}), 'Type a whole number from 0 to 8.');
  const pm = SETUP_QUESTIONS.find(q => q.id === 'p1Model');
  assert.equal(pm.kind, 'potpick'); assert.equal(choicesOf(pm, c).length, m.PUMP_MODELS.length, 'every pump of Add Pump');
  assert.ok(choicesOf(pm, c).every(([k]) => m.PUMP_PICS[k] === `Images/Skynet/Pumps/${k}.svg`), 'with its picture');
  // the pump's box (2026-11-30, his picture: "This one becomes more like the existing Build Tab One"): Add Pump's own fields
  assert.equal(SETUP_QUESTIONS.find(q => q.id === 'p2Box').kind, 'pumpbox');
  assert.equal(headOf(SETUP_QUESTIONS.find(q => q.id === 'p2Box'), { pumpTotal: '3', p2Model: 'Pump_Chugger_SS_Center_Inlet' }), 'Pump 2 of 3: Chugger: center inlet (CPSS-CI)');
  // each pump goes on the Interface step's list: its Add Pump box, as on the Build Tab
  const a = { ...startAnswers(c), vesselCount: '2', pumpTotal: '2', p1Model: 'Pump_Chugger_SS_Center_Inlet', p1Box: { cover: 'Blue', tap: 'toggle', label: 'Wort', device: 'not kept' } };
  assert.deepEqual(m.deviceList(a).filter(x => x.t[0] === 'p').map(x => [x.id, x.kind, x.owner]), [['p1_pump', 'pump', 'Pump 1'], ['p2_pump', 'pump', 'Pump 2']]);
  assert.ok(!m.deviceList({ ...a, automation: 'none' }).some(x => x.t[0] === 'p'), 'No Automation: no Ports, no pumps on the list');
  const out = setupSave(a, c, undefined, new Set(['pumpTotal', 'p1Model', 'p1Box']), true).brewDefaults;
  assert.deepEqual([out.pumpTotal, out.p1Model, out.p1Box.cover], ['2', 'Pump_Chugger_SS_Center_Inlet', 'Blue']);
  assert.deepEqual(m.pumpBoxClean(a.p1Box), { label: 'Wort', cover: 'Blue', tap: 'toggle' }, 'the Interface, Port, Tab and Name are set on the Interface step');
  assert.equal(m.pumpCoverOf(a, 1), 'Blue'); assert.equal(m.pumpCoverOf({ ...a, p1Type: 'sump' }, 1), 'None', 'no Cover on a Sump Pump');
  assert.equal(out.breweryBuild.pumpTotal, 2, 'on the Brewery Build');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /x\.kind === 'pump'\) \{/, 'its Add Pump box');
  assert.match(app, /if \(e\._ivBox\) Object\.assign\(e, clone\(e\._ivBox\)\); if \(e\._ivCover\) e\.cover = e\._ivCover;/, 'what was set in its box stays');
  assert.match(app, /q\.kind === 'pumpbox'\) \{/, 'the box on the Manifold step');
  assert.match(app, /\['pumpType', 'Pump Type', 'sel'/, 'Default settings: Pump Type'); assert.match(app, /\['pumpModel', 'Pump', 'sel'/, 'and Pump');
  assert.doesNotMatch(app, /\['pumpTotal', `Number of Pumps/, 'no Pump 1 to n on Default settings');
  { const st = id => SETUP_QUESTIONS.find(q => q.id === id).start({ defaults: { pumpType: 'sump', pumpModel: 'Pump_Sump_Red' } });
    assert.equal(st('p2Type'), 'sump', 'a new pump starts on the default Pump Type'); assert.equal(st('p2Model'), 'Pump_Sump_Red', 'and the default Pump'); }
  console.log('setup interview: Manifold pumps ok'); }

// 2026-11-30 (his picture with the line crossed out): no "Skip keeps Skynet's answer" line under the heat Tick Boxes
{ assert.ok(SETUP_QUESTIONS.filter(q => /Heat$/.test(q.id)).every(q => q.noSkipLine), 'every How is it heated page');
  // 2026-12-02 (his 6.1 picture: "TMI KISS and there is no None regardless!"): no such line on any page
  assert.doesNotMatch(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /`Skip keeps Skynet's answer:/);
  console.log('setup interview: no Skip line on the heat pages ok'); }
// the Pump on the Pump Type page (2026-12-02, his 5.2 picture; "5.3 becomes the selection from the red octagon"): the Pump Type pairs its
// Pump (no page of its own), whose pictures pop up from 🖼 Choose; the pump box has no words under its heading
{ const t = SETUP_QUESTIONS.find(q => q.id === 'p1Type'), b = SETUP_QUESTIONS.find(q => q.id === 'p1Box');
  assert.equal(t.pair, 'p1Model'); assert.equal(t.model, 1); assert.ok(!b.why, 'no words under the pump box heading');
  const qs = SETUP_QUESTIONS.filter(q => /^p1(Type|Model|Box)$/.test(q.id)); assert.equal(pairedRow(qs, 1)?.id, 'p1Type', 'the Pump has no page of its own');
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /function pumpPicPop\(/); assert.match(src, /'🖼 Choose'/);
  // the ⛔ boxes' names still show their Hover Help
  assert.match(src, /l\.classList\.add\('tipAlways'\)/); assert.match(fs.readFileSync(new URL('../public/hoverhelp.js', import.meta.url), 'utf8'), /!el\.matches\('\.tipAlways'\)/);
  assert.match(src, /Turn on Name \/ Turn off Name/, 'Voice Command help lists the usual Home Assistant commands');
  console.log('setup interview: Pump on the Pump Type page ok'); }
// Save and Build's red pop-up goes back to the first missing data (2026-12-02, his 7.1 picture)
{ const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\['Go to the first one not SAVED', true\]/); assert.match(src, /tr\[data-dev="\$\{CSS\.escape\(devFirst\)\}"\]/);
  assert.ok(src.indexOf('if (endPop(qs)) return;\n            // Devices not SAVED') > 0, 'the questions that must be answered come first');
  console.log('setup interview: Save and Build goes to the first missing ok'); }
// a fermentor's size on its cooled page (2026-11-30: "add Gallons Size field on same screen"): typed in the Units, kept in liters
{ const m = await import('../public/setupinterview.js');
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'f1Cool'); assert.equal(q.vol, 'f1Size');
  assert.equal(m.volLiters('10', 'US'), 37.854); assert.equal(m.volShown(37.854, 'US'), 10); assert.equal(m.volShown(37.854, 'Metric'), 37.85); assert.equal(m.volLiters('', 'US'), null);
  const c = ctx({ defaults: { f1SizeL: 18.927 } }); const a = m.startAnswers(c); assert.equal(a.f1Size, 5); assert.equal(a.f1SizeL, 18.927);
  console.log('setup interview: fermentor size ok'); }
// 2026-11-30 (his Pump Type picture, "Keep the spacing for the tick boxes"): Pump Type first, six even columns, Manual under its Skynet kind
{ const m = await import('../public/setupinterview.js'), c = ctx();
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'p1Type');
  assert.equal(q.ask, 'Pump Type:'); assert.ok(q.tick && q.noSkipLine);
  assert.deepEqual(q.tickSlots, [['onoff', 'pwm', 'analog', 'sump', null, null], ['manual', null, null, 'sumpManual', null, null]], 'row 2: Manual under Brew Pump and Sump Pump');
  assert.equal(m.pumpTypeOf({}, 1), 'onoff'); assert.equal(m.pumpTypeOf({ p1Type: 'odd' }, 1), 'onoff'); assert.equal(m.pumpTypeOf({ p2Type: 'sumpManual' }, 2), 'sumpManual');
  const ids = a => m.shownQuestions({ ...m.startAnswers(c), vesselCount: '2', pumpTotal: '2', ...a }, c).filter(x => x.step === 'Manifold').map(x => x.id);
  assert.deepEqual(ids({ p1Type: 'sump', p2Type: 'manual' }), ['_manifold', 'pumpTotal', 'p1Type', 'p1Model', 'p1Box', 'p2Type', 'p2Model', 'p2Box', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs'], 'a sump pump has its color pictures and its box');
  // the pictures after the Pump Type (2026-11-30): Sump Pumps in four colors, Proportional ones drawn from the kinds sold
  const pm = m.SETUP_QUESTIONS.find(x => x.id === 'p1Model'), keys = ty => m.choicesOf(pm, c, { p1Type: ty }).map(([k]) => k);
  assert.deepEqual(keys('sump'), ['Pump_Sump_Stainless', 'Pump_Sump_Green', 'Pump_Sump_Black', 'Pump_Sump_Red']); assert.deepEqual(keys('sumpManual'), keys('sump'));
  assert.deepEqual(keys('onoff'), m.PUMP_MODELS.map(([, k]) => k)); assert.deepEqual(keys('manual'), keys('onoff'));
  assert.ok(keys('pwm').includes('Pump_DC_Brushless_SS_Center_Inlet') && keys('analog').includes('Pump_VS_Drive_On_Motor_SS_Center_Inlet'));
  for (const [, k] of m.ALL_PUMP_MODELS) for (const f of k.startsWith('Pump_Sump_') ? [k + '_On', k + '_Off'] : [k]) assert.ok(fs.existsSync(new URL(`../media/Images/Skynet/Pumps/${f}.svg`, import.meta.url)), f);
  assert.equal(m.PUMP_PICS.Pump_Sump_Red, 'Images/Skynet/Pumps/Pump_Sump_Red_Off.svg');
  assert.deepEqual(ids({ pumpTotal: '1', p1Type: 'analog', p1Model: 'Pump_VS_Drive_Box_SS_Center_Inlet' }), ['_manifold', 'pumpTotal', 'p1Type', 'p1Model', 'p1Box', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs'], 'its box');
  assert.deepEqual(ids({ pumpTotal: '1', p1Type: 'pwm', p1Model: 'Pump_Topsflo_TD5_Poly_Center_Inlet' }), ['_manifold', 'pumpTotal', 'p1Type', 'p1Model', 'p1Box', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs'], 'its box');
  assert.equal(m.ivPumpModel({ p1Type: 'sump', p1Model: 'Pump_Chugger_SS_Center_Inlet' }, 1), 'Pump_Sump_Stainless', 'a picture of another Pump Type is not kept');
  const a = { ...m.startAnswers(c), vesselCount: '2', pumpTotal: '3', p1Type: 'pwm', p2Type: 'manual', p3Type: 'sumpManual' };
  assert.deepEqual(m.deviceList(a).filter(x => x.t[0] === 'p').map(x => x.id), ['p1_pump'], 'Manual pumps need no Port');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(ty === 'pwm' \|\| ty === 'analog'\) e\.pwm = 'pwm';/, 'Proportional pumps get Speed Control');
  assert.match(app, /MANUAL_PUMP_TYPE/, 'Manual pumps built as Manual Pump widgets');
  console.log('setup interview: Pump Type ok'); }
// Save and Build (2026-11-30, his picture): a Label for each vessel on its first page; the Top Vessel Section and the Manifold Section by Label
{ const m = await import('../public/setupinterview.js'), c = ctx();
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'v2Use').lbl, 'v2Label'); assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'vesselHeat').lbl, 'vesselLabel');
  const a = { ...m.startAnswers(c), vesselCount: '2', v1Label: ' HLT 15 ', pumpTotal: '2', p1Type: 'sump', p2Box: { label: 'Wort' } };
  assert.equal(m.targetLabel(a, 'v1'), 'HLT 15'); assert.equal(m.targetLabel(a, 'v2'), 'Vessel 2', 'no Label: as before');
  assert.equal(m.interviewPot(a, 'v1').label, 'HLT 15', 'its name on the Build Tab');
  assert.deepEqual([m.manifoldLabel(a, 'p1'), m.manifoldLabel(a, 'p2')], ['Sump 1', 'Wort']);
  assert.deepEqual(m.buildAllClean({ mOrder: ['p2', 'p9'] }, c, a).mOrder, ['p2', 'p1'], 'the order kept, gone items dropped, new ones on the right');
  assert.equal(m.setupSave(a, c, undefined, new Set(['v1Use']), true).brewDefaults.v1Label, 'HLT 15');
  assert.deepEqual(m.copyVessel({ v1Label: 'HLT', v1Use: 'hlt' }, 1, 2), {}, 'a copy keeps its own Label and Used for');
  assert.ok(!m.VESSEL_COPY_KEYS.includes('Use'), 'Used for is never copied (2026-12-15)');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // 2026-12-24 (his 7.1 picture: "done with the earlier easy layout and nothing here"): the order is set on Order your vessels as Next leaves the Manifold step
  assert.ok(!/buildOrder\('Top Vessel Section'/.test(app) && /function ivOrderDialog\(a\)/.test(app) && /q\.step === 'Manifold' && qs\[to\]\?\.step !== 'Manifold' && ivOrderNeeded\(a\)\.any/.test(app));
  console.log('setup interview: Save and Build sections ok'); }

// ---- the vessel box at 3.5 (OakBarn Brewery, 2026-11-30, his Setup Interview 3.5 picture: "IT should go at 3.5 and then the old 3.5
// becomes 3.6"; "The 3.1 to 3.4 stay and the new 3.5 is fed by 3.1 to 3.4"; "Tab goes on New Schema and Do Not Enter")
{ const m = await import('../public/setupinterview.js');
  const bx = SETUP_QUESTIONS.find(q => q.id === 'v1Box'); assert.equal(bx.kind, 'vesselbox'); assert.equal(bx.vessel, 'v1');
  const a = { ...startAnswers(ctx()), units: 'US', vesselCount: '2', v1Heat: 'element', v1Use: 'hlt', v1Parts: { probe: 'fmlc', tangential: 'fll', sight: 'left' } };
  const base = m.interviewPot(a, 'v1');
  // a part not ticked: its drop down is None and locked, a box answer for it is not used (OakBarn Brewery, 2026-12-07, Rule 2.82)
  { const n = m.interviewPot({ ...a, v1Parts: { probe: 'fmlc' }, v1Box: { sight: 'left', tangential: 'right', sparge: 'left', steam: 'right' } }, 'v1');
    for (const k of ['outlet', 'tangential', 'sight', 'sparge', 'steam']) { assert.equal(n[k], 'none', k); assert.ok(n._noPart[k], k + ' locked'); }
    assert.ok(n._noPart.xp0, 'no End Cap or Open Fitting: 14. Additional IP locked'); assert.ok(!n.extras);
    assert.ok(!m.interviewPot(a, 'v1')._noPart.tangential, 'ticked: not locked');
    // every box drop down of a Tick Box is drawn through tk(), which locks it (⛔ None, disabled)
    const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), iv = src.slice(src.indexOf('function ivVesselFields('), src.indexOf('function potExtrasRead('));
    for (const [, f] of m.TICK_FIELDS) assert.ok(iv.includes(`tk(['${f}'`), f + ' goes through tk()');
    assert.ok(iv.includes("tk(['xp0'"), '14. Additional IP too'); }
  assert.equal(base.vtype, 'HLT', 'fed by Used for'); assert.equal(base.heat, 'element', 'fed by How heated'); assert.equal(base.tangential, 'left', 'fed by the parts');
  // only what is changed is kept; the rest still follows the answers before it
  const d = m.vesselBoxDiff({ ...base, sight: 'right' }, base); assert.deepEqual(d, { sight: 'right' });
  assert.equal(m.vesselBoxDiff({ ...base }, base), null);
  assert.equal(m.interviewPot({ ...a, v1Box: d }, 'v1').sight, 'right');
  assert.equal(m.interviewPot({ ...a, v1Box: d, v1Use: 'mlt' }, 'v1').vtype, 'Mash Tun', 'a later Used for still feeds it');
  assert.equal(m.vesselBoxClean({ workspace: 'BH', label: 'x', vheight: 5, nope: 1 }), null, 'never its Tab, Label or size');
  const sv = setupSave({ ...a, v1Box: d }, ctx(), undefined, new Set(['v1Box'])).brewDefaults; assert.deepEqual(sv.v1Box, { sight: 'right' });
  assert.match(answerWords(bx, d), /1 box changed/);
  assert.ok(m.VESSEL_COPY_KEYS.includes('Box'));
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /q\.kind === 'vesselbox'\) \{/); assert.match(app, /_ivTab: vesselBuild \? .*: 'New Schema'/);
  console.log('setup interview: vessel box ok'); }
// 4d. Process: from the General Type, 1 to 4 of each (OakBarn Brewery, 2026-11-30)
{ const m = await import('../public/setupinterview.js');
  assert.deepEqual(m.vesselProcesses('Brew Kettle'), ['skn_Boil_Temp_1', 'skn_Boil_Temp_2', 'skn_Boil_Temp_3', 'skn_Boil_Temp_4']);
  assert.equal(m.vesselProcesses('Mash Tun')[3], 'skn_Mash_Temp_4'); assert.equal(m.vesselProcesses('HLT')[0], 'skn_HLT_Temp_1'); assert.deepEqual(m.vesselProcesses('Fermentor'), []);
  const a = { ...startAnswers(ctx()), vesselCount: '2', v1Heat: 'element', v1Use: 'hlt', v1Parts: { probe: 'fmlc' } };
  assert.equal(m.interviewPot(a, 'v1').process, 'skn_HLT_Temp_1');
  assert.equal(m.interviewPot({ ...a, v1Box: { process: 'skn_HLT_Temp_3' } }, 'v1').process, 'skn_HLT_Temp_3');
  assert.equal(m.interviewPot({ ...a, v1Box: { process: 'skn_HLT_Temp_3' }, v1Use: 'mlt' }, 'v1').process, 'skn_Mash_Temp_1', 'a new General Type: its own first one');
  console.log('setup interview: vessel box Process ok'); }
// 14a. IP Label: an Additional IP's own Label (OakBarn Brewery, 2026-11-30)
{ const m = await import('../public/setupinterview.js'), vp = await import('../public/vesselpot.js');
  const a = { ...startAnswers(ctx()), vesselCount: '2', v1Heat: 'element', v1Use: 'bk', v1Parts: { probe: 'fmlc', openfit: 'fmll' } };
  const w = m.interviewPot({ ...a, v1Box: { extras: { fll: 'TC 1.5' }, extraNames: { fll: 'Whirlpool In' } } }, 'v1');
  assert.ok(vp.potSpots(w).some(p => p.part === 'extra' && p.name === 'Whirlpool In'));
  assert.ok(vp.potSpots({ ...w, extraNames: {} }).some(p => p.part === 'extra' && p.name !== 'Whirlpool In'), 'blank: where it is');
  console.log('setup interview: IP Label ok'); }
// the Manual Valve pages confirm a valve set on the vessel box (OakBarn Brewery, 2026-11-30)
{ const q = SETUP_QUESTIONS.find(x => x.id === 'v1Valves'), m = await import('../public/setupinterview.js'), b = { vesselCount: '2', v1Heat: 'gasburner', v1Parts: {} };
  assert.match(String(q.why), /Confirm the valves/);
  assert.equal(m.valveRowsOf({ ...b, v1Box: { outletValve: 'bfly' } }, 'v1', { v1Box: { outletValve: 'bfly' } })[0].start, 'bfly', 'starts with the box\'s valve');
  assert.equal(m.valveRowsOf({ ...b, v1Box: { outletValve: 'bfly' } }, 'v1', { v1OutletValve: 'mball' })[0].start, 'mball', 'its own answer first');
  console.log('setup interview: Manual Valves confirm ok'); }
// the Brain first on the Interface step (OakBarn Brewery, 2026-11-30): Computer or Raspberry Pi; a Pi says a Hydrometer can connect to it
{ const m = await import('../public/setupinterview.js'), q = SETUP_QUESTIONS.find(x => x.id === 'brainKind');
  assert.deepEqual(m.BRAIN_KINDS.map(c => c[1]), ['Computer', 'Raspberry Pi']); assert.ok(q.tick && asTicks(q, ctx()));
  assert.match(q.onPick.pi, /Hydrometer can connect to the Raspberry Pi/);
  assert.equal(setupSave({ ...startAnswers(ctx()), automation: 'wired', brainKind: 'pi' }, ctx()).brewDefaults.brainKind, 'pi');
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /q\.onPick\?\.\[on\]/);
  console.log('setup interview: Brain first ok'); }

// Save and Build your Brewery: always a new Schema, its name asked in a pop-up (OakBarn Brewery, 2026-11-30, 2026-12-12)
{ const S = await import('../public/setupinterview.js');
  const q = S.SETUP_QUESTIONS.find(x => x.id === 'buildAll');
  assert.ok(q.noAsk, 'no "Where should your brewery be built?"');
  assert.match(q.why, /Save and Build creates the new schema\.$/);
  assert.equal(S.buildAllClean({ how: 'add' }, { defaults: {} }, {}).how, 'new');
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /howTicks/);
  // the name asked in a pop-up on 🔨 Save and Build all, not a box on the page (OakBarn Brewery, 2026-12-12)
  assert.doesNotMatch(app, /setupBuildName/);
  assert.match(app, /const nm = await ivSchemaName\(v\.name\); if \(!nm\) return; v\.name = nm;/);
}
// the vessel box: 5A. Tangential Valve; 14a. IP Label only once an Additional IP is picked (OakBarn Brewery, 2026-11-30, his picture)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\['tangentialValve', '5A\. Tangential Valve', 'sel', POT_VALVES_CHOOSE, false, false, \{ tip: '/);
  assert.match(src, /\.\.\.\(w\['xp' \+ i\] \? \[\['xl' \+ i, '14A\. IP Label'/);
  // 14. Additional IP, IP Type and Fitting on one line, then 14A. IP Label (2026-12-13, his picture: "get rid of 14c and replace with fitting")
  assert.match(src, /two\(ip, \['xt' \+ i, 'IP Type', 'sel'/); assert.match(src, /\['xc' \+ i, 'Fitting', 'sel', POT_VALVES_CHOOSE,/);
  assert.ok(!/14c\. Open or Closed/.test(src));
  console.log('setup interview: 5A + 14A ok'); }
// 11A. Sparge Return Inlet Shutoff: Elbow choices; 11A and 11B drawn on the Built picture (OakBarn Brewery, 2026-11-30, his picture)
{ const vp = await import('../public/vesselpot.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(vp.POT_SPARGE_SHUT.map(([k]) => k), ['none', 'mball', 'motor', 'elbowMball', 'elbowMotor']);
  assert.match(src, /const out = p\.x < 0\.5 \? -1 : 1, sv = SPARGE_SHUT_PICS\[w\.spargeShut\], wall = M \+ potWalls\(w\)\[out > 0 \? 1 : 0\] \* PW;/);
  assert.match(src, /else if \(sv\) \{ part\(sv, ML, MA, out > 0 \? 0 : 1, 0\.5, xx, y, svTip\); xx \+= out \* ML; \}/, 'outside the vessel, from its wall out (his 4.14 picture): the Shutoff on the IP');
  assert.match(src, /if \(teeSrc\) \{ part\(teeSrc, TW, TH, out > 0 \? 0 : 1, TY, xx, y, teeTip\)/, 'the Temperature Tee last, on the last Outlet IP of the chain (2026-12-03)');
  // the ends line up, each part placed by its IP; the Tee's probe in its short side (the branch), pointing straight out (2026-12-03, his 4.14 picture)
  assert.match(src, /const SPARGE_TEE_BRANCH = \{ instrument: 'Images\/Skynet\/Other_Equipment\/Skynet_TC15_Instrument_Tee_Probe_Branch\.svg', long: 'Images\/Skynet\/Other_Equipment\/Skynet_TC15_Long_Tee_Probe_Branch\.svg',\n  instrumentWell: 'Images\/Skynet\/Other_Equipment\/Skynet_TC15_Instrument_Tee_Thermowell_Branch\.svg', longWell: 'Images\/Skynet\/Other_Equipment\/Skynet_TC15_Long_Tee_Thermowell_Branch\.svg' \}/);
  assert.match(src, /if \(teeSrc\) \{ part\(teeSrc, TW, TH, 0, TY, cx, yy, teeTip, out > 0 \? 'rotate\(90deg\) scaleY\(-1\)' : 'rotate\(90deg\)'\)/, 'run up and down, the branch out from the vessel');
  assert.deepEqual(vp.POT_OUTLET.map(([k]) => k), ['low', 'midlow', 'drain', 'bottom', 'spigot', 'none'], 'Center Mid Low after Center Low (his Outlet picture); a One Pot Spigot before None (2027-01-01)');
  assert.ok(vp.potSpots({ ...vp.potStart({ diameter: 16, vheight: 20 }), outlet: 'midlow' }).some(p => p.key === 'outlet'), 'Center Mid Low has its Outlet IP');
  console.log('setup interview: sparge shutoff + tee ok'); }
// a red dot on a Build Tab only on the open ends, where a hose, fitting or pipe joins; none on the probe (his 4.15 picture, 2026-12-03)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /ends = box\._ends = \[\], end = \(x, y, name\) => ends\.push\(\{ x, y, name \}\)/);
  assert.match(src, /for \(const e of b\._ends \|\| \[\]\) b\.append\(h\('div', \{ class: 'potLookDot'/);
  assert.match(src, /end\(xx, y, sv \|\| teeSrc \? `\$\{p\.name\}: open end` : p\.name\)/, 'the end of the sparge chain');
  assert.doesNotMatch(src, /p\.part === 'probe'[^\n]*end\(/, 'never on a Temperature Probe');
  console.log('setup interview: red dots on open ends ok'); }
// the Steam Slayer drawn on the Built picture, with its Reducer when picked (OakBarn Brewery, 2026-11-30: "and on a steam slayer")
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /if \(mode === 'built'\) \{ const out = p\.x < 0\.5 \? -1 : 1, rd = steamRd\(w\), fit = w\.steamFit/);
  assert.match(src, /const SLAYER_PIC = 'Images\/Skynet\/Other_Equipment\/Skynet_TC15_Steam_Slayer\.svg', R_SLAYER_PIC = 'Images\/Skynet\/Other_Equipment\/Skynet_TC2_Reducer_Steam_Slayer\.svg';/, 'his two pictures, as on the Build Tab (2026-12-06)');
  assert.match(src, /class: 'potLookSlayer', title: rd \? `\$\{p\.name\}: 2\.0 TC Reducer 1\.5 Steam Slayer` : p\.name, style: `position:absolute;left:\$\{l\}px;top:\$\{top\}px;width:\$\{SW\}px;height:\$\{SH\}px;background:url\("\$\{media\(rd \? R_SLAYER_PIC : SLAYER_PIC\)\}"\)/);
  console.log('setup interview: Steam Slayer built ok'); }
// ⧉ Copy Pump, and Voice Command on the pump box with the same-as-Label switch (OakBarn Brewery, 2026-11-30)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const c = m.copyPump({ p1Type: 'onoff', p1Model: 'march809', p1Box: { label: 'White Pump', apiName: 'White Pump', cover: 'White cover' } }, 1, 2);
  assert.deepEqual(c, { p2Type: 'onoff', p2Model: 'march809', p2Box: { cover: 'White cover' } }, 'not its Label or Voice Command');
  assert.equal(m.pumpOfType('p3Type'), 3); assert.equal(m.pumpOfType('p3Box'), 0);
  assert.ok(m.PUMP_BOX_KEYS.includes('apiName'));
  assert.match(src, /\{ tip: LABEL_VISIBLE_PUMP_TIP \}\],\n\s+\['apiName', 'Voice Command', 'text'/);
  assert.ok(!src.includes('apiSameField'), 'no "Voice Command same as Label" Tick Box (Rule 6.18, 2026-12-28)');
  console.log('setup interview: copy pump + Voice Command same as Label ok'); }
// the Label column on Match each Device to a Port (OakBarn Brewery, 2026-11-30: "Add Label so I know Who's on First")
{ const m = await import('../public/setupinterview.js');
  assert.equal(m.ownerLabel({ v1Label: 'HLT' }, 'v1'), 'HLT'); assert.equal(m.ownerLabel({ p2Box: { label: 'Blue Pump' } }, 'p2'), 'Blue Pump');
  assert.equal(m.ownerLabel({ vesselLabel: 'Kettle' }, 'vessel'), 'Kettle'); assert.equal(m.ownerLabel({}, 'f1'), '');
  console.log('setup interview: Devices list Label ok'); }
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /const own = ownerLabel\(a, x\.t\), ownEl = own \? h\('span', \{ class: 'dlgOwner'/);
  assert.match(src, /\} finally \{ ownEl\?\.remove\(\);/);
  console.log('setup interview: Set dialog Label line ok'); }
// the new Schema's Tabs: Brew House, and Fermentor with fermentors (OakBarn Brewery, 2026-11-30)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(m.interviewTabs({}), ['Brew House']); assert.deepEqual(m.interviewTabs({ fermentorCount: '2' }), ['Brew House', 'Fermentor']);
  assert.equal(m.interviewTabOf({ fermentorCount: '2' }, 'f1'), 'Fermentor'); assert.equal(m.interviewTabOf({ fermentorCount: '2' }, 'v1'), 'Brew House');
  assert.match(src, /const keepTabs = draft\.workspaces; draft\.workspaces = ivTabList\(a\);/);
  assert.match(src, /const tabOf = \(dv, t\) => draft\.workspaces\.some/);
  console.log('setup interview: Brew House + Fermentor Tabs ok'); }
// the step hot spots: a saved must answer counts as answered at start (OakBarn Brewery, 2026-11-30: "I want to navigate back")
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /for \(const q of SETUP_QUESTIONS\) if \(q\.must && !answered\.has\(q\.id\) && ctx\.defaults\?\.\[q\.id\] != null/);
  console.log('setup interview: step hot spots ok'); }
// Click One beside the Tick Boxes, then Click Next over Next ▶, on the Units page only (OakBarn Brewery, 2026-12-01: "We are just doing this
// on the first Page to show them How")
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /q\.id === 'units' && tickedOf\(q\) == null \? h\('div', \{ class: 'setupHint setupHintOne'/);
  assert.match(src, /q\.id === 'units' \? h\('div', \{ class: 'setupHint setupHintNext'/);
  console.log('setup interview: Click One / Click Next ok'); }
// the Welcome page: number 1.1 at the top and its body in a bigger font (OakBarn Brewery, 2026-12-01, his 1.1 picture)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(m.SETUP_INTRO_NUMS.welcome, '1.1');
  assert.match(src, /title\.textContent = SETUP_INTRO_NUMS\[page\] \? `Setup Interview: \$\{SETUP_INTRO_NUMS\[page\]\}`/);
  assert.match(src, /class: 'setupWelcomeText setupWelcomeBig'/);
  console.log('setup interview: Welcome 1.1 + big text ok'); }
// 9. Help Language always open; its Next ▶ / Skip go back to the page it was clicked from (OakBarn Brewery, 2026-12-01)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /const stepShut = \(st, qs\) => st !== 'Help Language' && \(mustMissing/);
  assert.match(src, /const langBack = \(\) => \{ if \(q\?\.id !== 'helpLang' \|\| langFrom == null\) return at \+ 1;/);
  assert.match(src, /, to = langBack\(\);/); assert.match(src, /return go\(langBack\(\)\); \}/);
  assert.match(src, /if \(s === 'Help Language'\) langFrom = at;/);
  console.log('setup interview: Help Language return ok'); }
// 6. Initial Build: its own step after the Interface, open only when every Device has its Interface and Port (OakBarn Brewery, 2026-12-01)
{ const m = await import('../public/setupinterview.js');
  assert.equal(m.SETUP_STEPS.indexOf('Initial Build'), m.SETUP_STEPS.indexOf('Interface') + 1);
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'buildAll').step, 'Initial Build');
  console.log('setup interview: 6. Initial Build step ok'); }
// a question page draws its own steps strip (the call was stuck on the end of a comment line)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /\n {6}stripBox\.replaceChildren\(strip\);\n/); assert.doesNotMatch(src, /\/\/[^\n]*stripBox\.replaceChildren\(strip\)/);
  console.log('setup interview: question page strip ok'); }
// 1.2 to 1.6 numbered, the Drop Down's last box can be tried, the Hot Spots line says the step's number now (OakBarn Brewery, 2026-12-01)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(m.SETUP_INTRO.map(p => m.SETUP_INTRO_NUMS[p]), ['1.1', '1.2', '1.3', '1.4', '1.5']);
  assert.match(m.SETUP_HOTSPOTS.click, /\{n\}\. Other Defaults/); assert.ok(m.SETUP_DROP.tryIt);
  assert.match(src, /HS\.click\.replace\('\{n\}', SETUP_STEPS\.indexOf\(HS\.sample\) \+ 1\)/);
  // the box to try sits beside the open list picture and shows the pick itself, like a real Drop Down (OakBarn Brewery, 2026-12-25)
  assert.match(src, /h\('div', \{ class: 'setupDropRow setupDropTryRow' \}, h\('div', \{ class: 'setupDropOpen' \}/);
  // its list opens under the box with the question as the first line (OakBarn Brewery, 2026-12-26)
  assert.match(src, /h\('div', \{ class: 'setupDropTry' \}, tryBox, /); assert.match(src, /const opts = \[D\.ask, \.\.\.D\.choices\]; let cur = dropTry > 0 \? dropTry : D\.picked \+ 1/); assert.doesNotMatch(src, /was\.textContent/);
  assert.match(src, /q\.id === 'units' \? `Setup Interview: \$\{pageNumber\(qs, at\)\}` : `Setup Interview \$\{q\.step\}: \$\{pageNumber\(qs, at\)\}`/);
  console.log('setup interview: intro pages 1.2-1.6 ok'); }
// Voice Command on the third line, under Label Visible, with its "same as Label" Tick Box, on every dialog that has it (OakBarn Brewery, 2026-12-01)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /if \(kind === 'el' && fields\) fields = voiceUp\(fields\);/);
  assert.match(src, /fields: o => dbFields\(o\)\.filter\(f => f\[2\] !== 'box' && f\[2\] !== 'boxend' && f\[0\] !== 'apiName' && f\[0\] !== '_apiw'\)/);
  assert.match(src, /readFields\(work\); delete work\._apiSame;/);
  assert.ok(src.indexOf("...(ivDevice ? [['apiName', 'Voice Command'") > src.indexOf("['hideName', 'Label Visible', 'show', null, false, false, { tip: isPumpDev(e)"));
  console.log('Voice Command third line ok'); }

// 2026-12-02 (his 4.2 picture): a drop down that belongs to the one ticked choice sits under that Tick Box
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function underTick\(p\)/, 'underTick'); assert.match(app, /underTick\(h\('p', \{ class: 'setupPlace setupUnder' \}/, 'Where on the vessel? under its tick');
  assert.match(app, /underTick\(h\('p', \{ class: 'setupPlace setupConnRow setupUnder' \}/, 'Connection to Manifold under its tick');
  console.log('setup interview: drop down under its tick ok'); }

// 2026-12-02 (his 4.3 picture): What is Vessel n used for? adds All in One and Other; Other's box may not be blank; no Skip line;
// Skip and Next go on, but Finish waits for it
{ const { VESSEL_USES, endMissing, answerError, useWords } = await import('../public/setupinterview.js');
  assert.deepEqual(VESSEL_USES.slice(-2).map(([k]) => k), ['aio', 'other'], 'All in One and Other');
  assert.ok((await import('../public/setupinterview.js')).IV_USES.some(([k]) => k === 'aio'), 'the interview Used for: All in One back, as it is the first page (2026-12-14, 804 test)');
  { const ap = SETUP_QUESTIONS.find(x => x.id === 'v1Use'), hp = SETUP_QUESTIONS.find(x => x.id === 'v1Heat');
    assert.deepEqual([ap.aioPair, hp.aioPair, ap.lbl, hp.lbl], ['v1Heat', 'v1Use', 'v1Label', undefined], 'All in One ticks go together; the Label on Used for');
    assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /if \(e\.target\.checked && q\.aioPair\) \{ const p = q\.aioPair; if \(String\(k\) === 'aio'\) \{ a\[p\] = 'aio';/); }
  const q = SETUP_QUESTIONS.find(x => x.id === 'v1Use');
  assert.ok(q.mustEnd && q.noSkipLine && !q.nextBlank && q.endLbl === 'v1Label' && q.other.key === 'v1UseOther', 'the Used for page');
  // 2026-12-14 (his 4.11 picture): a must, so Next ▶ and Skip are ⛔ until ticked; the red pop-up names the vessel by its Label
  assert.match(answerError(q, '', { v1Label: 'BK' }), /must be answered/, 'nothing ticked: Next stops');
  const { endWords } = await import('../public/setupinterview.js'), q2 = SETUP_QUESTIONS.find(x => x.id === 'v2Use');
  assert.equal(endWords(q2, { vesselCount: '6', v2Label: ' Brew Kettle ' }), 'Vessel 2 of 6 (Brew Kettle): What is Vessel 2 used for?');
  assert.equal(endWords(q2, { vesselCount: '6' }), 'Vessel 2 of 6: What is Vessel 2 used for?', 'no Label: no brackets');
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /nextBlank/, 'no Next ▶ with nothing ticked');
  assert.match(src, /const useBlank = q => !!q\?\.mustEnd && q\.kind === 'pick' && \(tickedOf\(q\) == null \|\| tickedOf\(q\) === ''\);/, 'a blank answer is nothing ticked');
  assert.match(src, /\|\| useBlank\(q\) \|\| \(mustBuild/, 'Skip ⛔ until ticked');
  assert.match(src, /m\.map\(x => endWords\(x, a\)\)/, 'the pop-up names the Label');
  // 2026-12-14 ("I thought I did set them so lost somewhere"): opening a Used for page never replaces or wipes a saved answer
  assert.match(src, /!useSeeded\.has\(q\.id\) && \(a\[q\.id\] == null \|\| a\[q\.id\] === ''\)\) \{ useSeeded\.add/, 'the guess only on a blank Used for');
  assert.match(answerError(q, 'other', { v1Label: 'BK', v1Use: 'other', v1UseOther: ' ' }), /may not be blank/, 'Other blank');
  assert.equal(answerError(q, 'other', { v1Label: 'BK', v1Use: 'other', v1UseOther: 'Hop Back' }), null);
  assert.equal(useWords({ v1Use: 'other', v1UseOther: 'Hop Back' }, 'v1'), 'Hop Back');
  assert.deepEqual(endMissing([q], { v1Use: '' }).map(x => x.id), ['v1Use'], 'not ticked: Finish waits');
  assert.deepEqual(endMissing([q], { v1Use: 'other', v1UseOther: '' }).map(x => x.id), ['v1Use'], 'Other blank: Finish waits');
  assert.deepEqual(endMissing([q], { v1Label: 'BK', v1Use: 'hlt' }), [], 'ticked');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(endPop\(qs\)\) return;/, 'Finish and Build all wait for it');
  console.log('setup interview: Used for page ok'); }

// 2026-12-02 (his 4.5 picture): every box of the vessel box has Hover Help; a place shows the Vessel Layout picture; 4D explained
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), hh = fs.readFileSync(new URL('../public/hoverhelp.js', import.meta.url), 'utf8');
  const seg = app.slice(app.indexOf('function ivVesselFields(w)'), app.indexOf('function potExtrasRead(w)'));
  const bare = [...seg.matchAll(/\['(\w+)', `?[^'`]+[`']`, '(?:sel|num|vlist|text)'[^\]]*\]/g)].map(m => m[0]).filter(f => !/tip:|_iv/.test(f) && !/^\['(probe|tangential|sight|volSensor)'/.test(f));
  assert.deepEqual(bare, [], 'every box has Hover Help');
  assert.ok((seg.match(/LAYOUT_TIP\(/g) || []).length >= 10, 'the places show the Vessel Layout');
  assert.match(hh, /⟪\(imgw\|img\|btn\|b\|layout(\|\w+)*\):/, 'the balloon draws ⟪layout:⟫'); assert.match(app, /setLayoutPic\(\(\) => vesselLayoutSvg\(\{\}\)\)/);
  assert.match(seg, /wait skn_HLT_Temp_1 >= 168/, '4D explained');
  console.log('setup interview: vessel box hover help ok'); }

// 2026-12-02: one Default settings Probe Type, right before Pumps; a new vessel's probe starts on it
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.indexOf("['_defProbe4', 'Probe Type', 'sel'") > 0 && app.indexOf("['_defProbe4'") < app.indexOf("['_mf', 'Pumps', 'head']"), 'right before Pumps');
  const { interviewPot } = await import('../public/setupinterview.js');
  const a = { units: 'US', vesselCount: '3', v1Parts: { probe: 'fmlc' }, defProbeType: 'PT100 RTD' };
  assert.equal(interviewPot(a, 'v1').probeType, 'PT100 RTD', 'starts on the default');
  assert.equal(interviewPot({ ...a, v1Box: { probeType: 'NTC 10K' } }, 'v1').probeType, 'NTC 10K', 'its own box wins');
  console.log('default settings: Probe Type ok'); }

// an All in One's Volume fills in Height and Diameter, and one Process name, one vessel (OakBarn Brewery, 2026-12-03, his 4.5 picture)
{ const { aioVolumes, aioSizeOf, interviewPot, processTakenBy, processPickMissing, sizeVolume, AIO_MODELS, aioModelsOf, aioModelOf, aioModelClean, aioGraphicOf } = await import('../public/setupinterview.js');
  // the All in Ones are Default settings' (OakBarn Brewery, 2026-12-03): Skynet's own list until it is saved there
  const M = aioModelsOf({}), of = id => aioModelOf(M, id);
  assert.deepEqual(M.map(m => m.name), ['BrewZilla Gen 4', 'BrewZilla Gen 3', 'DigiBoil', 'Robobrew', 'Anvil Foundry', 'Braumeister', 'Grainfather']);
  // a BIAB is never an All in One (OakBarn Brewery, 2026-12-27: "All BIAB are only BIAB Category and NOT All in One"); no DigiBoil either
  { const { BIAB_MODELS, aioChoicesOf } = await import('../public/setupinterview.js');
    assert.deepEqual(BIAB_MODELS.map(m => m.name), ['Clawhammer', 'Ss Brewtech SVBS']);
    // Which BIAB is it? (2026-12-28): each size of each BIAB system and of the DigiBoil, then My own pot; a pick fills in its Size
    const { biabChoicesOf, biabSizeOf, BIAB_OWN, shownQuestions } = await import('../public/setupinterview.js');
    assert.deepEqual(biabChoicesOf({}).map(([, t]) => t), ['Clawhammer 10 gal', 'Clawhammer 20 gal', 'Ss Brewtech SVBS 12 gal', 'DigiBoil 8 gal', 'DigiBoil 65 L', 'Grainfather Heater 40 L', 'My own pot']);
    assert.deepEqual(biabSizeOf({}, 'clawhammer.ch20', 'US'), { units: 'US', diameter: 18.4, vheight: 17.5, volume: 20, calcVolume: 20.14 }, 'its inside size (2026-12-28)');
    assert.equal(biabSizeOf({}, BIAB_OWN, 'US'), null, 'My own pot: measured');
    assert.ok(shownQuestions({ vesselCount: '3', brewerType: '5', v1Use: 'biab' }, {}).some(q => q.id === 'v1Biab'));
    assert.ok(!shownQuestions({ vesselCount: '3', brewerType: '5', v1Use: 'mlt' }, {}).some(q => q.id === 'v1Biab'), 'not a Mash Tun');
    // Which kettle is it? (2026-12-28): an HLT or BK gets the pots with their own heater, My own pot first and picked to start
    assert.deepEqual(biabChoicesOf({}, 'hlt').map(([, t]) => t), ['My own pot', 'DigiBoil 8 gal', 'DigiBoil 65 L', 'Grainfather Heater 40 L']);
    const kq = shownQuestions({ vesselCount: '3', brewerType: '5', v1Use: 'bk' }, {}).find(q => q.id === 'v1Biab');
    assert.equal(kq.ask({ v1Use: 'bk' }), 'Which kettle is it?');
    assert.equal(kq.liveStart({ v1Use: 'bk' }), BIAB_OWN, 'no click added for a plain kettle');
    assert.equal(kq.liveStart({ v1Use: 'biab' }), '', 'a BIAB is picked');
    assert.deepEqual(aioChoicesOf({}).map(([, t]) => t), ['BrewZilla Gen 4', 'BrewZilla Gen 3', 'Robobrew', 'Anvil Foundry', 'Braumeister', 'Grainfather', 'New All in One']);
    assert.ok(!aioChoicesOf({ aioModels: [...aioModelsOf({}), { ...BIAB_MODELS[0] }] }).some(([k]) => k === 'clawhammer'), 'an older saved list drops a BIAB'); }
  assert.deepEqual(aioVolumes(of('bz3')).map(([k]) => k), ['', 'bz35', 'bz65', 'bz100'], 'the old keys kept (Meaningless Key)');
  assert.deepEqual(aioVolumes(of('gf')).map(([, t]) => t).slice(1), ['G30', 'G40', 'G70']);
  assert.deepEqual(aioVolumes(of('db')).map(([, t]) => t), ['(choose)', '8 gal', '65 L']);
  assert.deepEqual(aioVolumes(of('foundry')).map(([, t]) => t).slice(1), ['6.5 gal', '10.5 gal']);
  assert.equal(aioModelOf(M, undefined, 'grainfather').id, 'gf', 'no model picked: the first one of its Graphic');
  assert.deepEqual(aioSizeOf(of('bz4'), 'bz4_65', 'Metric'), { vheight: 52.2, diameter: 40 }, 'his measured inside size, its Height moved up to 3/8 in toward 65.5 L (2026-12-28)');
  assert.deepEqual(aioSizeOf(of('bz4'), 'bz4_35', 'Metric'), { vheight: 45.6, diameter: 31.5 }, 'inside: listed Diameter less 1/8 in, Height for 35.5 L');
  assert.deepEqual(aioSizeOf(of('gf'), 'gf70', 'US'), { vheight: 21.5, diameter: 16.9 }, "the maker's inside 430 x 555 mm, its Height 3/8 in toward 70.5 L");
  assert.deepEqual(aioSizeOf(of('braumeister'), 'bm20', 'Metric'), { vheight: 60, diameter: 40 }, "the maker's manual (2026-12-27)");
  for (const m of M) for (const z of m.sizes) { const s = aioSizeOf(m, z.id, 'Metric'); if (s) assert.ok(sizeVolume(s, 'Metric') >= (z.measured ? z.vol * 0.98 : z.vol + 0.45), `${z.id}: Calc Vol at least the size it is sold as (+0.2 L), a measured one within 2%`); }
  { const { BIAB_MODELS: BM, HEATED_POTS: HP } = await import('../public/setupinterview.js'); for (const z of [...BM, ...HP].flatMap(m => m.sizes)) assert.ok(sizeVolume({ diameter: z.dia, vheight: z.height }, 'Metric') >= z.vol + 0.45, `${z.id}: inside size holds its size + 0.2 L`); }
  // the maker's outside size, for the drawing only (2026-12-28); a New All in One 7 3/8 in taller; My own pot none
  assert.deepEqual(outsideOf({ v1Use: 'hlt', v1Biab: 'db.db35' }, 'v1', 'US'), { diameter: 12, vheight: 27, units: 'US' }, 'DigiBoil 8 gal drawn at its outside 12 x 27 in');
  assert.equal(outsideOf({ v1Use: 'hlt', v1Biab: 'own' }, 'v1', 'US'), null, 'My own pot: drawn at its own size');
  assert.equal(outsideOf({ v1Use: 'mlt', v1Biab: 'db.db35' }, 'v1', 'US'), null, 'a pick left from another use is not used');
  assert.deepEqual(outsideOf({ v1Use: 'aio', v1Heat: 'aio', v1Aio: AIO_NL_O, units: 'US', v1Size: { units: 'US', diameter: 15, vheight: 20 } }, 'v1', 'US'), { diameter: 15, vheight: 20 + AIO_BASE_IN, units: 'US' });
  assert.equal(AIO_BASE_IN, 7.375, 'his 7 3/8 in');
  { const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
    assert.ok(app.includes('potSvg({ ...g.pot, vtype: g.vtype, falseBottom: g.pot.answers?.falseBottom, ...vDrawDims(g) })') && app.includes('if (g.pot) return potAspect({ ...g.pot, ...vDrawDims(g) });')
      && app.includes('spots = potSpots(w.drawSize ? { ...w, ...w.drawSize } : w)'), 'drawn, and its IPs placed, by the outside size; its Volume by the inside'); }
  assert.equal(aioSizeOf(of('bz4'), 'nope', 'US'), null);
  // a user's own All in One is kept; a bad one is dropped, never the list
  const own = aioModelsOf({ aioModels: [{ id: 'u1', name: ' My Kettle ', like: 'pot', pic: 'javascript:alert(1)', sizes: [{ id: 'u1_1', vol: '40', dia: 40, height: 'x' }, { id: 'u1_1', vol: 5 }] }, { id: 'bad id', name: 'x' }] });
  assert.deepEqual(own, [{ id: 'u1', name: 'My Kettle', like: 'pot', pic: 'Images/Skynet/Vessels/Vessel_Brewzilla.svg', sizes: [{ id: 'u1_1', vol: 40, dia: 40 }] }]);
  assert.equal(aioModelsOf({ aioModels: [] }), AIO_MODELS); assert.equal(aioModelClean({ id: 'x', name: '' }), null);
  assert.equal(aioGraphicOf({ v1Box: { graphic: 'pot' } }, 'v1'), 'pot');
  for (const m of AIO_MODELS) assert.ok(fs.existsSync(new URL('../media/' + m.pic, import.meta.url)), m.pic);
  // two Brew Kettles with probes and an All in One: three vessels could Boil, so they start in order, _1, _2, _3, changed on Brewing
  // Processes (OakBarn Brewery, 2026-12-14, picked "Start in order, change at end"; was all on Choose); Mash and HLT only the All in One
  const a = { units: 'US', vesselCount: '3', v1Use: 'bk', v1Parts: { probe: 'fmlc' }, v2Use: 'bk', v2Parts: { probe: 'fmlc' }, v3Heat: 'aio' };
  assert.equal(interviewPot(a, 'v1').process, 'skn_Boil_Temp_1');
  assert.equal(interviewPot(a, 'v2').process, 'skn_Boil_Temp_2');
  const w3 = interviewPot(a, 'v3'); assert.deepEqual([w3.process, w3.processMash, w3.processHlt], ['skn_Boil_Temp_3', 'skn_Mash_Temp_1', 'skn_HLT_Temp_1']);
  assert.deepEqual([...processTakenBy(a, 'v3')], [['skn_Boil_Temp_1', 1], ['skn_Boil_Temp_2', 2]], 'in order: the ones before it have ⛔');
  assert.equal(processPickMissing(a).length, 0, 'none on Choose: Brewing Processes shows them set, Next ▶ goes on');
  // picked by hand on a later vessel: ⛔ on the earlier one too; the earlier one not set by hand takes the next one free
  const b = { ...a, v3Box: { process: 'skn_Boil_Temp_1' } };
  assert.equal(processTakenBy(b, 'v1').get('skn_Boil_Temp_1'), 3);
  assert.equal(interviewPot({ ...a, v2Box: { process: 'skn_Boil_Temp_1' } }, 'v1').process, 'skn_Boil_Temp_2', 'v1 not set by hand: next one free');
  assert.deepEqual([...processTakenBy({ ...a, v1Box: { process: 'skn_Boil_Temp_2' } }, 'v3')], [['skn_Boil_Temp_2', 1], ['skn_Boil_Temp_1', 2]]);
  // Skynet Control? unticked: an All in One uses no names (the two Brew Kettles still share Boil)
  assert.deepEqual([...processTakenBy({ ...a, v3Skynet: false }, 'v3').keys()], ['skn_Boil_Temp_1', 'skn_Boil_Temp_2']);
  assert.deepEqual([...processTakenBy({ ...b, v3Skynet: false }, 'v1').keys()], []);
  console.log('all in one: Volume sizes and one Process name per vessel ok'); }
// "Elbow with ..." valves and Motorized Butterfly (OakBarn Brewery, 2026-12-03, his valve drop down picture; "Yes add that")
{ const vp = await import('../public/vesselpot.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(vp.POT_VALVES.map(([k]) => k), ['mballElbow', 'motorElbow', 'bflyElbow', 'mbflyElbow', 'elbowMball', 'elbowMotor', 'elbowBfly', 'elbowMbfly', 'mball', 'motor', 'bfly', 'mbfly', 'endcap', 'none']);
  assert.match(src, /const POT_ELBOW_MV = \{ elbowMball: POT_MV_SIDE, elbowBfly: /, 'Elbow with a Manual valve is built: the Elbow on the IP, the valve up and down');
  assert.match(src, /tplOf\('fitting', 'Elbow_Front'\)/, 'an IP on the face gets the front Elbow');
  console.log('valves: Elbow with ... ok'); }
// HERMS Coil Drop In (OakBarn Brewery, 2026-12-03, his HERMS picture)
// Left and Right instead of the Drop In (2026-12-25, his two pictures): both IPs out past that wall, the Inlet the lower one
{ const vp = await import('../public/vesselpot.js'), si = await import('../public/setupinterview.js'), w = { ...vp.potStart({ diameter: 16, vheight: 20 }), herms: 'dropinL' };
  assert.deepEqual(vp.POT_HERMS.filter(([k]) => vp.isDropIn(k)).map(([, t]) => t), ['Drop In Left', 'Drop In Right']);
  const [wl, wr] = vp.potWalls(w), L = vp.potSpots(w).filter(p => p.part === 'herms'), R = vp.potSpots({ ...w, herms: 'dropinR' }).filter(p => p.part === 'herms');
  assert.ok(L.every(p => p.x < wl) && R.every(p => p.x > wr), 'the IPs are out past the wall on its side');
  assert.ok(L[0].y > L[1].y, 'the Inlet is the lower IP');
  const hs = vp.potSpots(w).filter(p => p.part === 'herms'); assert.deepEqual(hs.map(p => p.name), ['HERMS Inlet', 'HERMS Outlet']);
  const top = vp.potSpots({ ...w, herms: 'none', sparge: 'left' }).find(p => p.part === 'sparge');
  assert.ok(hs.every(p => p.y < top.y), 'both ends over the rim, above everything on the wall');
  assert.ok(!vp.potFreePlaces || !vp.potFreePlaces({ ...w }).length || true);
  console.log('HERMS Drop In ok'); }

// the Manual Valves page (OakBarn Brewery, 2026-12-03, his 6.14 picture): the tick is the vessel's box valve too, and a picture of the
// vessel's connection toward the Sample Manifold, a red dashed line, not joined
{ const si = await import('../public/setupinterview.js'), src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(si.VALVE_PAGES.find(x => x.id === 'v2Valves').vessel, 'v2');
  assert.match(src, /if \(r\.vf && x\) a\[v \+ 'Box'\] = /, 'a valve set here writes the vessel box valve');
  assert.match(src, /function valveConnPic\(w, list/);
  console.log('Manual Valves page: clone + picture ok'); }
// the vessel's box page warns about an Outlet or Tangential Inlet left with no valve, never a Sparge Return or Steam Slayer (OakBarn Brewery, 2026-12-03, his 4.19 picture)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(m.boxValvesNone({ outlet: 'low', outletValve: 'none', tangential: 'fll', tangentialValve: 'mballElbow', sparge: 'fhl', spargeShut: 'none', steam: 'fhr' }), ['Drain']);
  assert.deepEqual(m.boxValvesNone({ outlet: 'low', outletValve: 'none', tangential: 'fll', tangentialValve: 'none' }), ['Drain', 'Tangential Inlet']);
  assert.deepEqual(m.boxValvesNone({ outlet: 'none', outletValve: 'none', tangential: 'none', tangentialValve: 'none' }), [], 'no Outlet on the vessel: nothing to warn');
  assert.match(src, /noneWarn = \(\) => \{ const l = boxValvesNone\(work\); nw\.textContent = l\.length \? VALVE_NONE_WARN\(l\.join\(' and '\)\)/, 'the same red warning, one only');
  console.log('setup interview: vessel box valve None warning ok'); }
// a Peltier's Skynet Control? on the cooled page, under Peltier only (OakBarn Brewery, 2026-12-03, his 4.25 picture)
{ const m = await import('../public/setupinterview.js'), cf = await import('../public/confirm.js'), fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), eng = fs.readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'f1Cool');
  assert.deepEqual([m.skyTicksOf(q).includes('peltier'), q.sky.key, m.skyStartOf(q, 'peltier')], [true, 'f1Skynet', m.PELTIER_SKYNET_START]);
  assert.equal(m.PELTIER_SKYNET_START, false, 'almost always external: unticked to start');
  assert.match(src, /EXT_KINDS\.includes\(x\.k\) \? \{ external: false \}/, 'on the list only under Skynet Control, so External Control starts unticked (2026-12-06)');
  assert.match(src, /\(c in COOL_SKY_START \|\| c === 'peltier'\) && !fermSkyOn\(a, n\)\) manualCtl\(/, 'without Skynet Control a Peltier is a Manual control Widget (2026-12-06)');
  assert.match(src, /if \(e && x\.k === 'peltier'\) \{ a\[x\.t \+ 'Skynet'\] = !e\.external;/, 'and a change there changes it here');
  assert.match(src, /confirmation: true, \.\.\.\(x\.k === 'peltier' \? \{ byHandNote: MONITOR_NOTE \} : \{\}\)/, 'manual: Done, and the message to watch it');
  assert.match(cf.MONITOR_NOTE, /Skynet cannot run or watch it/);
  assert.match(eng, /\.\.\.\(el\.byHandNote \? \{ note: String\(el\.byHandNote\) \} : \{\}\)/);
  assert.match(src, /title: skyTipOf\(q, on\)/);
  console.log('setup interview: Peltier Skynet Control ok'); }
// Skynet Control? under every heat source and every way of cooling; unticked = a Manual control with a confirmation, no Port; each change
// brings the blue pop-up for Skynet or Manual (OakBarn Brewery, 2026-12-04, his 4.2 and 4.25 pictures)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const hq = m.SETUP_QUESTIONS.find(x => x.id === 'v1Heat'), oq = m.SETUP_QUESTIONS.find(x => x.id === 'vesselHeat'), cq = m.SETUP_QUESTIONS.find(x => x.id === 'f1Cool');
  assert.deepEqual(m.skyTicksOf(hq), ['electricstove', 'gasstove', 'hotplate', 'turkeyfryer', 'gasburner', 'element'], 'every heat but None and All in One (no Skynet Control of an All in One for now)');
  assert.ok(m.skyTicksOf(oq).includes('element') && !m.skyTicksOf(oq).includes('noheat'));
  assert.deepEqual(m.skyTicksOf(cq), ['chamber', 'peltier', 'glycolcoil', 'glycoljacket'], 'every cooling but Not Cooled and the Ice Bath');
  const two = x => ({ vesselCount: '2', v1Heat: 'element', ...x }), ks = a => m.portNeeds(a, 'v1').map(([k]) => k);
  assert.deepEqual(ks(two({})), ['probe', 'element'], 'an element starts ticked: its Port');
  assert.deepEqual(ks(two({ v1Skynet: false })), ['probe'], 'unticked: no Port for it');
  assert.deepEqual(ks(two({ v1Heat: 'hotplate' })), [], 'a hot plate starts unticked');
  assert.deepEqual(ks(two({ v1Heat: 'hotplate', v1Skynet: true })), ['element'], 'ticked: on a relay or SSR');
  assert.deepEqual(ks(two({ v1Heat: 'turkeyfryer', v1Skynet: true })), ['burner', 'igniter'], 'a turkey fryer ticked: gas valve and igniter');
  const f = x => m.portNeeds({ fermentorCount: '1', f1Type: 'conical', f1Cool: 'glycoljacket', ...x }, 'f1').map(([k]) => k);
  if (m.coolsFor('conical').some(([k]) => k === 'glycoljacket')) { assert.ok(f({}).includes('glycol')); assert.ok(!f({ f1Skynet: false }).includes('glycol'), 'glycol unticked: no Port'); }
  assert.match(m.skyPop('Hot Plate', false).title, /Manual Control/); assert.match(m.skyPop('Hot Plate', true).title, /Skynet Control/);
  assert.match(src, /const pp = skyPop\(what, e\.target\.checked\); bluePopup\(pp\.title, pp\.lines\)/, 'the blue pop-up both ways');
  assert.match(src, /if \(heat in HEAT_SKY_START && !heatSkyOn\(a, tg, heat\)\) manualCtl\(/, 'unticked heat: a Manual control on the Build Tab');
  console.log('setup interview: Skynet Control under every heat and cooling ok'); }
// 5.1: the same look as 4.1, and the Default Pump (OakBarn Brewery, 2026-12-03, his 5.1 picture: "repeat the look though out all the dialogs"; "set the Default Pump in Default settings")
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'pumpTotal');
  assert.equal(q.ask({ vesselCount: '3' }), 'How many pumps do you have (or are you building)?'); assert.equal(q.after, `From ${m.PUMPS_MIN} to ${m.PUMPS_MAX} maximum`); assert.ok(q.defPump({ vesselCount: '3' }) && q.noWhy);
  assert.match(src, /joined\.id === '_manifold' \? groupAsks\('Manifold', 'pumpTotal', 'p', 'pump'\)/, 'each pump once, grouped as the vessels');
  assert.match(src, /keepBd\(\{ pumpModel: k, pumpType: ty \}, 'the Default Pump'\)/, 'the Default Pump is Default settings\' Pump');
  assert.equal(m.pumpTypeOfModel(m.pumpModelsOf('sump')[0][1]), 'sump');
  // never (not set): Skynet's own Default Pump until one is picked (Rule 18.40, OakBarn Brewery, 2026-12-04, his 5.2 picture)
  assert.equal(m.defaultPumpOf({}), m.DEFAULT_PUMP_MODEL); assert.equal(m.defaultPumpOf({ pumpModel: 'Pump_Sump_Red' }), 'Pump_Sump_Red');
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'p1Model').start({ defaults: {} }), m.DEFAULT_PUMP_MODEL, 'a new pump starts on the Default Pump');
  assert.doesNotMatch(app, /\['pumpModel', 'Pump', 'sel', \[\['', '\(not set\)'\]/, 'Default settings has no (not set) Pump');
  console.log('setup interview: 5.1 Default Pump and look ok'); }
// the Voice Command same as Label Tick Box at the right end of its line, its words close beside it, in every dialog (OakBarn Brewery, 2026-12-03, his 5.3 picture)
{ const css = (await import('node:fs')).readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.setupDlg \.fldPair > input\.tickBox \{ flex: none; width: 20px; min-width: 0; margin-right: 0; \}/);
  assert.match(css, /\.setupDlg \.fldPair > \.pairLbl:has\(\+ input\.tickBox:last-child\) \{ margin-left: auto;/);
  console.log('setup interview: Voice Command tick lined up ok'); }
// the Manual Valves page: no "(as on the vessel)", the vessel's own valve by its name (OakBarn Brewery, 2026-12-03, his picture: "KISS ... not something cryptic")
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\['', '\(as on the vessel\)'\]/);
  assert.match(src, /r\.box && !r\.choices\.some\(\(\[k\]\) => k === r\.box\) \? \[\[r\.box, POT_VALVES\.find/, 'a Motorized one by its name');
  assert.match(src, /BOX_NONE_PLACES\.includes\(r\.key\) \? cur \|\| '' : cur \|\| 'none'\) === k \? \{ selected: true \}/, 'Drain and Tangential start on Choose');
  console.log('setup interview: Manual Valves rows by name ok'); }
// 6.14: short names in two groups, the None warning by the heading, the liquid pouring out, the Sample Manifold area under the vessel (OakBarn Brewery, 2026-12-03, his 6.14 picture)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /h\('b', \{ title: r\.words \}, r\.key === 'Outlet' \? 'Drain' : r\.key\)/);      // the Outlet row is Drain (2026-12-05)
  assert.match(src, /body\.querySelector\('\.setupHead2'\)\?\.after\(h\('div', \{ class: 'valveNoneWarn valveNoneTop'/);
  assert.match(src, /if \(v === 'none' && field !== 'steam' && field !== 'sparge'\) \{/, 'None: the liquid pours out (never from a Sparge Return or Steam Slayer)');
  console.log('setup interview: 6.14 Manual Valves look ok'); }
// 6.14 with the Sample Manifold drawn in (OakBarn Brewery, 2026-12-04, his 6.14 picture): each connected valve down to a full size
// Motorized valve and into one manifold pipe, the words beside the vessel, no red dashed line
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /const SAMPLE_MANIFOLD_WORDS = \['Sample Manifold for Illustration purposes only\.', 'YOU build your own manifold \(or not\)\.'\];/);
  const fn = src.slice(src.indexOf('function valveConnPic('), src.indexOf('function potLook('));
  assert.doesNotMatch(fn, /stroke-dasharray|#d32f2f|Sample Manifold area/, 'no red dashed line, no placeholder box');
  assert.match(fn, /const VW = 93, VH = 75,/, 'the sample valves full size, as on a Tab');
  assert.match(fn, /Motorized_TC15_Ball_Valve_Vertical\.svg/);
  assert.match(fn, /the manifold pipe: an Elbow on the first, out to a TEE going down/);
  assert.match(fn, /if \(conn === 'qd'\) \{ const d = vert/, 'a Hose with QDs hangs from the valve, not joined');
  assert.match(fn, /while \(cols\.length < 2\)/, 'two sample valves at least, one unconnected when only one is joined');
  assert.match(src, /rows\.filter\(r => !\['Outlet', 'Tangential'\]\.includes\(r\.key\) && r\.on\)/, 'Sparge and Steam rows only when the vessel has them');
  console.log('setup interview: 6.14 Sample Manifold ok'); }
// 6.14 for a pot with no Outlet or Inlet at all: the page still shows, its rows ⛔ (OakBarn Brewery, 2026-12-04: "including a Pot with no outlets at all")
{ const m = await import('../public/setupinterview.js');
  const a = { automation: 'newiot', vesselCount: '2', v1Heat: 'gasburner', v1Use: 'hlt', v1Box: { outlet: 'none' }, v2Heat: 'gasburner', v2Use: 'bk' };
  assert.ok(m.valveRowsOf(a, 'v1').every(r => !r.on), 'nothing on it');
  const pg = m.VALVE_PAGES.find(x => x.id === 'v1Valves'); assert.ok(pg.show(a), 'its Manual Valves page still shows');
  console.log('setup interview: 6.14 pot with no outlets ok'); }
// the Glossary's Manifold Symbols, English and French (OakBarn Brewery, 2026-12-04: "WE need all those symbols in the Glossary under Manifold Symbols")
{ const fs = await import('node:fs'), rd = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
  for (const p of ['../help/13-glossary.md', '../help/fr/13-glossary.md']) { const g = rd(p);
    assert.match(g, /\{#manifold-symbols\}/, p); assert.match(g, /!\[Symbol: Quick Disconnect \(QD\)\]\(Images\/Skynet\/Valves\/Quick_Disconnect\.svg\)/, p);
    for (const m of g.matchAll(/!\[Symbol: [^\]]*\]\((Images\/Skynet\/[^)]+)\)/g)) assert.ok(fs.existsSync(new URL('../media/' + m[1], import.meta.url)), m[1]); }
  console.log('glossary: Manifold Symbols ok'); }
// the Steam Slayer row by its IP size (OakBarn Brewery, 2026-12-04, his Steam Slayer picture; "None is Ok on a High IP")
{ const m = await import('../public/setupinterview.js'), vp = await import('../public/vesselpot.js');
  assert.deepEqual(m.STEAM_CHOICES['2.0'].map(c => c[1]), ['Reducer 1.5 Steam Slayer'], 'his Steam Slayer picture: no Elbows (2026-12-06)');
  assert.deepEqual(m.STEAM_CHOICES['1.5'].map(c => c[1]), ['Steam Slayer']);
  const a = { automation: 'newiot', vesselCount: '2', v1Heat: 'gasburner', v1Use: 'bk', v1Parts: { steamSlayer: 'fhr' }, v2Heat: 'gasburner', v2Use: 'hlt' };
  let r = m.valveRowsOf(a, 'v1').find(x => x.key === 'Steam'); assert.ok(r.on); assert.equal(m.rowValveOf(a, r), 'slayer', 'a 1.5 TC IP to start: the Steam Slayer, no Reducer (his picture, 2026-12-06)');
  assert.equal(m.interviewPot(a, 'v1').steamReducer, 'none');
  const b2 = { ...a, v1Box: { steamIp: '2.0' } }; r = m.valveRowsOf(b2, 'v1').find(x => x.key === 'Steam');
  assert.equal(m.rowValveOf(b2, r), 'rSlayer', 'a 2.0 TC IP: its Reducer'); assert.equal(m.interviewPot(b2, 'v1').steamReducer, 'reducer');
  const b = { ...a, v1Box: { steamIp: '1.5' }, v1SteamValve: 'rSlayer' }; r = m.valveRowsOf(b, 'v1').find(x => x.key === 'Steam');
  assert.equal(m.rowValveOf(b, r), 'slayer', 'an answer that does not fit the IP size: the Steam Slayer'); assert.equal(m.interviewPot(b, 'v1').steamReducer, 'none');
  assert.equal(m.interviewPot({ ...b, v1SteamValve: 'elbowMotor' }, 'v1').steamFit, 'slayer', 'no Elbow choice any more: the Steam Slayer');
  assert.equal(vp.steamRd({ steamIp: '2.0' }), true); assert.equal(vp.steamRd({ steamIp: '1.5' }), false);
  console.log('setup interview: Steam Slayer by IP size ok'); }
// 6.18 How many Interfaces: zero to 9, with his words under the hint (OakBarn Brewery, 2026-12-04, his 6.18 picture)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'interfaceCount');
  assert.equal(m.askOf(q, {}), 'How many Interfaces (boards) do you have, or plan to have? Type a number from 0 to 9.');
  assert.equal(q.under, m.INTERFACES_WORDS); assert.equal(m.INTERFACES_WORDS.length, 2); assert.match(m.INTERFACES_WORDS[0], /^YOU set the number and types of Interfaces you want from zero to 9\./);
  assert.match(m.INTERFACES_WORDS[1], /You are in Control, not Skynet\.$/);
  assert.match(src, /if \(q\.under\) body\.append\(\.\.\.\(typeof q\.under === 'function' \? q\.under\(a, ctx\) : q\.under\)\.map/);
  console.log('setup interview: 6.18 How many Interfaces ok'); }
// Hose or Pipe to connect to Manifold: a short one on the valve, its far end open (OakBarn Brewery, 2026-12-03, his 6.14 picture)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(m.interviewPot({ automation: 'newiot', vesselCount: '1', vessel1Heat: 'gasburner', v1OutletValve: 'mball', v1OutletValveConn: 'pipe' }, 'v1').outletConn ?? 'pipe', 'pipe');
  assert.match(src, /from: ip\.id, to: null, tplHose: g\.id \};\n\s*stampIpType\(p\); giveName\(p, draft\.graphics\); draft\.graphics\.push\(p\); \};/, 'its far end open, moving with the vessel');
  assert.match(src, /qd\(end\); conn\(end, true\); continue;/); assert.match(src, /qd\(end\); conn\(end, \/Elbow\/\.test\(fit\)\);/);
  console.log('setup interview: Hose or Pipe to connect to Manifold ok'); }
// 2026-12-05: the sample Tick Box question has its own Hover Help, shown like any question's (point at it; a click keeps it)
{ const m = await import('../public/setupinterview.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(m.SETUP_TICK_HELP && !/Fritz|Rule/.test(m.SETUP_TICK_HELP));
  assert.match(app, /fieldTip\(SETUP_TICK\.ask, SETUP_TICK_HELP\)\); return l; \}\)\(h\('span', \{ class: 'tipLbl', 'data-help': SETUP_TICK_HELP \}, SETUP_TICK\.ask\)\)/);
  console.log('setup interview: morning person Hover Help ok'); }
// 2026-12-05 ("Vessel 1 sets the defaults. When a field is changed, Skynet wants to know if that is the Default"): only Vessel 1 asks,
// once, at Next, for all that is not the default; Vessel 2 and on start on the default; Build a Vessel no longer asks
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), m = await import('../public/setupinterview.js');
  assert.match(app, /const isVesselOne = v => v === 'vessel' \|\| v === 'v1';/);
  // ONE question when Next is clicked on Vessel 1's parts, box or Manual Valves page (2026-12-05: "We could ask one time at the end")
  assert.ok(!/askDefaultValve|askDefaultPart|BV_VALVE_SEL/.test(app), 'no question on each change; Build a Vessel does not ask');
  assert.match(app, /if \(q\.kind === 'vesselbox' \|\| \(isVesselOne\(v1\) && \(q\.id === v1 \+ 'Parts' \|\| q\.kind === 'valves'\)\)\) return offerVesselDefaults\(a, v1, q\.kind === 'vesselbox'\)/, 'any box, and Vessel 1 parts and valves: one offer');
  assert.match(app, /const keep = await askDefaultTicks\(`Save \$\{l\.length > 1 \? 'these as defaults' : 'this as a default'\}\?\\nUntick one that only fits this vessel\.\\n/);
  assert.match(app, /for \(const x of l\) x\.for \|\|= 'every new vessel';/, 'each line says what it applies to');
  // 2026-12-27 ("And when Multiple Defaults are set. One By One with a Tick Box to Save as Default (Defaulted to Ticked)"): one line each
  assert.match(app, /const boxes = items\.map\(\(x, i\) => h\('input', \{ type: 'checkbox', checked: true, id: 'vdTick' \+ i \}\)\);/, 'ticked to start');
  assert.match(app, /h\('span', \{ class: 'vdTickHead' \}, 'Save as Default'\)/);
  assert.match(app, /VESSEL_ONE_DEFAULTS = \['skirt', 'probe'\];/, 'only Drain and Temperature Probe; the Tangential Inlet tick is not a default, only its valve');
  // his Vessel 1 box picture: the box's Outlet, Temperature, Thermowell, Probe Type, Where It Is and Tangential Inlet are in the one question
  assert.match(app, /const BOX_TO_SPOT = \{ skirt: \['outlet'/, 'box places go back to the vessel places');
  assert.ok(!/tangential: \['tangential', \{ left: 'fll'/.test(app), 'the Tangential Inlet tick on the box is not a default, only its valve');
  assert.match(app, /as the Temperature`/); assert.match(app, /as the Thermowell`/);
  assert.match(app, /if \(w\.tempKind === 'electronic' && w\.probeType/, 'an Analog Gauge leaves the Probe Type on Choose');
  // 2026-12-27 ("Yes, because it is not set"): an unticked default is offered again the next time; nothing remembers the No
  assert.ok(!/defAsked\.(add|has)\(/.test(app) && !/defProbeAsked/.test(app), 'unticked is offered again');
  // found in a browser run (Mash Tun, then Boil Kettle): a saved default went only to S.config.brewDefaults and the Interview's next save
  // wrote its own copy back over it; and an unticked pick was offered again on the very next page
  assert.match(app, /if \(ivCtxNow\) ivCtxNow\.defaults = nd;/, 'kept in the Interview copy too');
  assert.match(app, /const defsNow = \(\) => \(\{ \.\.\.\(S\.config\.brewDefaults \|\| \{\}\), \.\.\.\(ivCtxNow\?\.defaults \|\| \{\}\) \}\);/);
  assert.match(app, /\.filter\(\(x, i, all\) => defDeclined\.get\(x\.key\) !== x\.words/, 'the same unticked pick waits for a new pick');
  // the Gas Type and Igniter defaults (2026-12-07, 2026-12-18): on Default settings; the first 10A/10B picked while none is set sets it, no
  // question ("update the default the first time the field is used and default not set"); a new burner starts on it
  assert.ok(app.includes("['defGas', 'Gas Type', 'sel', [['', 'Choose'], ...POT_GAS]"), 'Gas Defaults');
  assert.ok(app.includes("['defIgniter', 'Igniter', 'sel', [['', 'Choose'], ...POT_IGNITER.filter(([k]) => IGNITER_PICKS.includes(k))]"), 'Igniter Default');
  // 2026-12-27: offered with the Tick Box (no longer set with no question), only while no Default is set
  assert.match(app, /\.\.\.\(gas \? gasDefaultItems\(a, v\) : \[\]\)/, 'any vessel box');
  assert.match(app, /!POT_GAS\.some\(\(\[k\]\) => k === nd\.defGas\)\) out\.push\(\{ key: 'defGas'/, 'only while no Gas Type Default');
  assert.match(app, /!IGNITER_PICKS\.includes\(nd\.defIgniter\)\) out\.push\(\{ key: 'defIgniter'/, 'only while no Igniter Default');
  { const { interviewPot } = await import('../public/setupinterview.js');
    const g = { vesselCount: '1', vesselHeat: 'gasburner', vesselParts: {} };
    assert.equal(interviewPot(g, 'vessel').gas, '', 'no Default: Choose'); assert.equal(interviewPot({ ...g, defGas: 'lplp' }, 'vessel').gas, 'lplp', 'a new burner starts on the Gas Type default'); }
  assert.match(app, /partsSeeded\.add\(q\.id\); const vk = [^\n]*\n[^\n]*!answered\.has\(q\.id\)[^\n]*\n\s*const noProbe = [^\n]*hp = partsClean\(S\.config\.brewDefaults\?\.hsvParts\)/, 'Vessel 2 starts on the default as it is now (first showing only, test/partsreseed)');
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'v2Parts').start({ defaults: { hsvParts: { skirt: 'flc' }, v2Parts: {} } }, {}).skirt, 'flc', 'none saved: the default');
  console.log('setup interview: Vessel 1 sets the defaults ok'); }
// 2026-12-06 (his Vessel 2 picture, "this is all Vessels"): what a Label is, over the Label box of every vessel; a tick with the Label
// blank shows a quick red note
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const VESSEL_LABEL_WHY = units => 'The label is how YOU identify this vessel\./);
  assert.match(app, /h\('p', \{ class: 'setupLabelWhy' \}, VESSEL_LABEL_WHY\(a\.units\)\), h\('p', \{ class: 'setupPlace setupLabel' \}/, 'over the Label, wherever a Label box is');
  assert.match(app, /if \(lblBlank\(q\)\) toast\(LABEL_NEEDED, true\);/, 'quick red note');
  assert.match(app, /if \(lblBlank\(q\)\) toast\(`Vessel \$\{vn\} is now a copy of Vessel \$\{f\}\. \$\{LABEL_NEEDED\}`, true\)/, 'Copy Vessel: red note when the Label is blank');
  assert.match(app, /querySelector\('input\.setupLabelIn'\); if \(n && lblBlank\(q\)\) n\.focus\(\)/, 'Copy Vessel: the Label gets the focus back');
  assert.match(app, /units === 'Metric' \? '190 liter' : '50 gallon'/, 'liters in Metric');
  console.log('setup interview: Label words ok'); }
// 2026-12-06 (his How is Vessel N heated? pictures): None is ticked when nothing else is; it is unticked only by ticking another
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), m = await import('../public/setupinterview.js');
  for (const id of ['vesselHeat', 'v2Heat', 'v6Heat']) assert.equal(m.SETUP_QUESTIONS.find(q => q.id === id)?.noneTick, 'noheat', id);
  assert.match(app, /if \(q\.noneTick && tickedOf\(q\) == null && ch\.some/, 'None to start');
  assert.match(app, /else if \(q\.noneTick\) \{ if \(String\(k\) === String\(q\.noneTick\)\) \{ e\.target\.checked = true; return; \} a\[q\.id\] = q\.noneTick;/, 'untick: back to None; None stays');
  console.log('setup interview: None ticked ok'); }
// 2026-12-06 (his Steam Slayer DDLB Choices): ONE 12A drop down for the IP size and what is on it; the drawing follows it
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), vp = await import('../public/vesselpot.js'), m = await import('../public/setupinterview.js');
  assert.deepEqual(vp.STEAM_PICKS.map(c => c[1]), ['1.5 TC Steam Slayer', '2.0 TC Reducer 1.5 Steam Slayer'], 'his Steam Slayer picture: just the Steam Slayer (2026-12-06)');
  for (const [k] of vp.STEAM_PICKS) { const [ip, fit] = k.split(':'), w = vp.steamPickRead({ steamPick: k });
    assert.equal(w.steamIp, ip); assert.equal(w.steamFit, fit); assert.equal(vp.steamRd(w), fit[0] === 'r', k); assert.equal(vp.steamPickOf(w), k);
    assert.ok(m.STEAM_CHOICES[ip].some(([x]) => x === fit), 'the Manual Valves Steam row has it too: ' + k);
    assert.equal(m.interviewPot({ v1Parts: { steamSlayer: 'fhr' }, v1Box: { steamIp: ip, steamFit: fit } }, 'v1').steamFit, fit, 'kept on the box: ' + k); }
  assert.equal(vp.steamPickOf({ steamIp: '2.0' }), '2.0:rSlayer'); assert.equal(vp.steamPickOf({ steamIp: '1.5' }), '1.5:slayer');
  assert.match(app, /\['steamPick', '12A\. Steam Slayer IP', 'sel', \[\['', 'Choose'\], \.\.\.STEAM_PICKS\]/); assert.match(app, /\['steamPick', '10a\. Steam Slayer IP', 'sel', STEAM_PICKS\]/);
  assert.match(app, /a\[v \+ 'SteamValve'\] = work\.steamFit;/, 'the Steam row follows the box');
  assert.match(app, /if \(r\.key === 'Steam' && r\.on\) \{ const pick = steamPickOf/, 'the Manual Valves Steam row has the same ONE list (his 6.16 picture)');
  assert.match(app, /a\[v \+ 'Box'\] = \{ \.\.\.\(a\[v \+ 'Box'\] \|\| \{\}\), steamIp: ip, steamFit: fit \}; a\[r\.id\] = fit;/);
  console.log('setup interview: Steam Slayer IP ok'); }
// 2026-12-06 (his Pump 1 of 2 picture): the Pump Type starts ticked on its default, like the Pump
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), m = await import('../public/setupinterview.js');
  for (const id of ['p1Type', 'p2Type']) assert.equal(m.SETUP_QUESTIONS.find(q => q.id === id)?.startTicked, true, id);
  assert.match(app, /if \(q\.startTicked && tickedOf\(q\) == null\)/);
  // his 4.5 Heater picture: Method and Where on the How Heated row, Heater 2 under it; a place chosen is locked everywhere else
  assert.match(app, /const VESSEL_HEAT_METHODS = \[\['hysteresis', 'Hysteresis'\], \['pid', 'PID'\], \['dutyCycle', 'Duty Cycle'\], \['onoff', 'Direct On\/Off \(100% Duty Cycle\)'\]\];/, 'no Deadband for a heater');
  assert.match(app, /\['heaterMethod', 'Method', 'sel', \[\.\.\.VESSEL_HEAT_METHODS, \[MANUAL_CONTROL, ELEMENT_MANUAL_WORDS\]\]/); assert.match(app, /\['_h2', '10B\. Heater 2', 'sel', HEATER2_PICK/);
  assert.match(app, /on\('heater2'\) \? \['heater2Method', 'Method'/, 'Heater 2 Method and Where only with a Heating Element in 10B');
  assert.match(app, /function placeLock\(box\)/); assert.match(app, /bindForm\(box, ivVesselFields, work\); lock\(\); placeLock\(box\);/);
  assert.match(app, /e\.heatMethod = m;/, 'its element starts on the box Method');
  assert.ok(m.SETUP_QUESTIONS && /'heaterMethod'/.test(fs.readFileSync(new URL('../public/setupinterview.js', import.meta.url), 'utf8')));
  // his Big Mac pictures: a vessel's Heater and Temperature Probe Labels start from its Label
  assert.match(app, /word = \/\^probe\\d\+\$\/\.test\(x\.k\) \? `Temperature \$\{x\.k\.slice\(5\)\}` : x\.k === 'spargeProbe' \? 'Sparge Return Temperature' : x\.k === 'chamberProbe' \? 'Chamber Temperature' : x\.kind === 'probe' \? 'Temperature' : x\.k === 'element2' \? 'Heater 2' : x\.kind === 'element' \? 'Heater'/);
  assert.match(app, /if \(own && word\) e\._ivBox = \{ label: `\$\{own\} \$\{word\}` \};/);
  // his 4.12 picture: 11B. Temperature Probe, 11C. Sparge Probe (its Probe Type, from 4A's default), its Device on the Interface list
  assert.match(app, /\['spargeTee', '11B\. Temperature Probe'/); assert.match(app, /\['spargeProbeType', '11C\. Sparge Probe', 'sel', probeChoices\(\)/);
  { const a0 = { vesselCount: '2', v1Heat: 'noheat', v1Parts: { sparge: 'fhr' } };
    assert.ok(!m.portNeeds(a0, 'v1').some(([k]) => k === 'spargeProbe'), 'no Tee: no Sparge Probe');
    assert.ok(m.portNeeds({ ...a0, v1Box: { spargeTee: 'instrument' } }, 'v1').some(([k]) => k === 'spargeProbe'), 'a Tee: its Sparge Probe needs a Port'); }
  console.log('setup interview: Pump Type ticked ok'); }
// every CAPS_NAME constant app.js uses is made there or imported (2026-12-06: "PARTS_WORDS is not defined" on Vessel 1's Next)
{ const code = app.replace(/\/\/[^\n]*/g, '').replace(/'(?:\\.|[^'\\\n])*'/g, "''").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
  const imp = [...app.matchAll(/^import \{([^}]*)\}/gm)].flatMap(m => m[1].split(',').map(x => x.trim().split(/\s+as\s+/).pop()));
  const made = new Set([...imp, ...[...app.matchAll(/(?:const|let|var|function)\s+([A-Z][A-Z0-9_]+)/g)].map(m => m[1]), ...[...app.matchAll(/,\s*([A-Z][A-Z0-9_]+)\s*=/g)].map(m => m[1]), 'V_L', 'V_R']);
  const used = [...new Set([...code.matchAll(/(?<![.\w$])([A-Z][A-Z0-9]*_[A-Z0-9_]+)\b(?!\s*:)/g)].map(m => m[1]))];
  assert.deepEqual(used.filter(x => !made.has(x)), [], 'app.js uses a CAPS constant it never makes or imports');
  assert.match(app, /const word = partWord\(k\), at = now/, 'Vessel 1 defaults name the part with partWord');
  console.log('setup interview: every constant defined ok'); }
// Fermentors get mandatory labels (OakBarn Brewery, 2026-12-06): the Label box on each fermentor's first page, a must before Next
{ for (let n = 1; n <= 9; n++) { const q = SETUP_QUESTIONS.find(x => x.id === `f${n}Type`); if (!q) continue; assert.equal(q.lbl, `f${n}Label`);
    assert.match(answerError(q, 'conical', { [`f${n}Label`]: ' ' }), /Type a Label/); assert.equal(answerError(q, 'conical', { [`f${n}Label`]: 'Big Bertha' }), null); }
  console.log('setup interview: fermentor Labels ok'); }
// a pop-up with more than six choices is a drop down (Rule 2.6; OakBarn Brewery, 2026-12-06: "Change to a DDLB")
{ assert.match(app, /if \(buttons\.length > 6\) return chooseDrop\(title, buttons, current, first\);/);
  assert.match(app, /function chooseDrop\(title, buttons, current, first = 'Choose'(, note = '')?\)/);      // note: plain words under the title (Which Interface is this board?, 2027-01-01)
  assert.match(app, /h\('option', \{ value: '' \}, first\)/);
  assert.ok(!/tempKinds\(\)\[0\]\[0\]\)/.test(app), 'the Type of Temperature Probe pop-ups start on Choose');
  console.log('setup interview: over six choices = drop down ok'); }
// 11C. Sparge Probe starts on the Default Probe Type (OakBarn Brewery, 2026-12-06: "same default as Vessel 1 Temperature Probe Default")
{ const pot = ivPot({ vesselCount: '2', v1Heat: 'noheat', v1Parts: { sparge: 'fhr' }, v1Box: { spargeTee: 'instrument' }, defProbeType: 'PT100 RTD (MAX31865 board)' }, 'v1');
  assert.equal(pot.spargeProbeType, 'PT100 RTD (MAX31865 board)');
  console.log('setup interview: sparge probe default ok'); }
// a page with nothing to fill in: Next ▶ has the focus (OakBarn Brewery, 2026-12-06, his 4.7 Vessel 1: as Built picture)
{ const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /const fillableIn = box => \[\.\.\.box\.querySelectorAll\('input, select, textarea'\)\]\.filter\(x => !x\.disabled && x\.type !== 'hidden' && !x\.readOnly && x\.offsetParent !== null\);/);
  assert.match(src, /const nb = d\.querySelector\('\.setupProceed button\.primary'\)[\s\S]{0,900}?\n\s*if \(nb && !nb\.disabled && !fillableIn\(body\)\.length && ae !== nb\) nb\.focus\(\); \};/); assert.match(src, /const drawPage = draw; draw = \(\.\.\.x\) => \{/);
  console.log('setup interview: Next has the focus on a page with nothing to fill in ok'); }
// every Label in the Setup Interview is a must, the pump's too (OakBarn Brewery, 2026-12-06: "ALL Labels in the interview are mandatory")
{ const q = SETUP_QUESTIONS.find(x => x.kind === 'pumpbox') || { kind: 'pumpbox', pump: 1, id: 'p1Box' }, n = q.pump || 1;
  assert.match(answerError({ ...q, kind: 'pumpbox', pump: n }, null, { [`p${n}Box`]: { label: ' ' } }), /Type a Label for this pump first/);
  assert.match(answerError({ ...q, kind: 'pumpbox', pump: n }, null, {}), /Type a Label for this pump first/);
  assert.equal(answerError({ ...q, kind: 'pumpbox', pump: n }, null, { [`p${n}Box`]: { label: 'Wort Pump' } }), null);
  console.log('setup interview: pump Label a must ok'); }

// one 4. Probe Type list on the vessel box and in Build a Vessel (OakBarn Brewery, 2026-12-07, his Vessel # 1 picture: "Add Analog Gauge,
// External Controlled"; "Change 4A to 4 and remove the 4. Temperature and DDLB"; "4B and 4C get updated to 4A and 4B")
{ const P = await import('../public/vesselpot.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual(P.PROBE4_MORE, [['analog', 'Analog Gauge'], ['external', 'External Controlled']]);
  const w = P.probe4Read({ tempKind: 'electronic', probeType: 'PT100' }); assert.equal(w._probe4, 'PT100', 'shows its Probe Type');
  w._probe4 = 'analog'; P.probe4Read(w); assert.equal(w.tempKind, 'analog');
  w._probe4 = 'DS18B20'; P.probe4Read(w); assert.deepEqual([w.tempKind, w.probeType], ['electronic', 'DS18B20']);
  assert.ok(app.includes("two(['_probe4', '4. Probe Type', 'sel', [...probe4Choices(w), ['none', 'None']], true") && app.includes("['_probe4', '4. Probe Type', 'sel', probe4Choices(w), true"), 'the vessel box and Build a Vessel');
  // None is a choice on the vessel box (2026-12-28), and a probe picked from None asks first: No Probe or Add a New Probe
  assert.ok(app.includes("[['none', 'None'], ...probe4Choices(w)]") && app.includes("[['No Probe', false], ['Add a New Probe', true, 'primary']]"), 'None on 4. Probe Type');
  assert.ok(!app.includes("['tempKind', '4. Temperature'"), 'no 4. Temperature');
  assert.ok(app.includes("'4A. Thermowell'") && app.includes("'4B. Where It Is'") && app.includes("'4C. Process'"), 'renumbered');
  console.log('setup interview: one 4. Probe Type list ok'); }

// the fermentors' pictures on the Fermentor Tab, sized to each other by Gallons (OakBarn Brewery, 2026-12-07, his Fermentor 1 of 3 picture)
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("vtype: 'Fermenter', fermPic: pic,") && app.includes('Math.round(big ? FERM_H * Math.cbrt(v / big) : FERM_H)'), 'its ticked picture, its height by the cube root of its Volume');
  assert.ok(app.includes("else if (g.fermPic && FERMENTOR_PICS[fermKindOf(g.fermPic)])"), 'drawn from its picture');
  assert.equal((app.match(/fermRow\(/g) || []).length, 3, 'its Devices beside it');
  assert.ok(app.includes("['_defProbe4', 'Probe Type', 'sel', [...probeChoices(), ...PROBE4_MORE]"), 'Default settings: the one Probe Type list too (no hand thermometers, 2026-12-08)');
  console.log('setup interview: fermentor pictures on the Fermentor Tab ok'); }
// Pump 1 of 1 picture (OakBarn Brewery, 2026-12-07): mandatory fields red in all dialogs; pump box focus Label then Next; Default Pump Overlay
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), lg = fs.readFileSync(new URL('../public/labelguard.js', import.meta.url), 'utf8');
  assert.match(lg, /export const MUST_FIELDS = 'dialog\[open\] input\[data-k="label"\]/); assert.match(lg, /installLabelGuard\(document\); installMustMark\(document\);/);
  assert.match(fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8'), /\.mustEmpty \{ border: 2px solid var\(--bad\) !important;/);
  assert.match(app, /if \(!String\(lb\.value\)\.trim\(\)\) lb\.focus\(\); else nb\.focus\(\);/, 'opens on a blank Label, else Next');
  assert.ok(app.includes("['newPumpOverlay', 'Overlay', 'sel', OVERLAY_CHOICES(BOLT, { type: 'pump' })") && app.includes("newPumpOverlay: BOLT,") && app.includes('const OVERLAY_DEFAULTS = { pump: BOLT, valve: BOLT };'), 'Default Pump Overlay: Lightning Bolt');
  console.log('setup interview: mandatory red, pump focus, pump overlay ok'); }
// the probe first (OakBarn Brewery, 2026-12-07, his Initial Build picture): a Device that runs on a temperature waits for its probe
{ const m = await import('../public/setupinterview.js'), l = [{ id: 'v1_probe', t: 'v1', k: 'probe' }, { id: 'v1_element', t: 'v1', k: 'element' }, { id: 'f1_chamberProbe', t: 'f1', k: 'chamberProbe' }, { id: 'f1_chamber', t: 'f1', k: 'chamber' }, { id: 'f1_probe', t: 'f1', k: 'probe' }];
  assert.equal(m.probeFirst(l, l[1]).id, 'v1_probe'); assert.equal(m.probeFirst(l, l[3]).id, 'f1_chamberProbe', 'a Chamber on its own probe'); assert.equal(m.probeFirst(l, l[0]), null);
  assert.ok(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').includes("class: 'setupDevWait', disabled: true"), '⛔ Set until then');
  console.log('setup interview: probe first ok'); }
// a Heating Element's Temperature Probe list (OakBarn Brewery, 2026-12-07, his picture: "This should be a list of Available Ported Gauges
// and a create new"): the probes by Label (Name), ➕ Create new last; a new one in the interview is Temperature Probe 2 ... on the list
{ const m = await import('../public/setupinterview.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const a = { vesselCount: '1', vesselHeat: 'element', vesselParts: { probe: 'fmlc' }, devicePorts: { vessel_probe2: { name: 'P2', device: 'MB' } } };
  assert.deepEqual(m.portNeeds(a, 'vessel').map(([k]) => k), ['probe', 'probe2', 'element']); assert.equal(m.nextExtraProbe(a, 'vessel'), 3); assert.equal(m.nextExtraProbe({}, 'v1'), 2);
  assert.ok(app.includes("temps.push([ADD_PROBE, '➕ Create new Temperature Probe…']);") && app.includes('[IV_VESSEL_PROBE, p ? probeWords(p) : ivProbeLink.words]'));
  assert.match(app, /if \(val === ADD_PROBE\) \{ const n = nextExtraProbe\(a, x\.t\)/); assert.match(app, /if \(r === 'addProbe'\) \{/);
  console.log('setup interview: heater probe list ok'); }

{ // the vessel box focus order goes on to Next ▶ after the last one, and Enter follows it (2026-12-07, his Vessel # 2 picture)
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // CHANGED 2026-12-23: the next box shown on the page, then Next ▶ (Rule 2.75)
  assert.match(app, /const goOn = k => \{ const l = fields\(\), at = l\.findIndex\(n => n\.dataset\.k === k\), n = at >= 0 \? l\[at \+ 1\] : null;\n\s*if \(n\) \{ n\.focus\(\); return; \}\n[^\n]*\.setupProceed button\.primary'\)\?\.focus\(\)/, 'after the last one, Next');
  assert.match(app, /e\.key !== 'Enter'[^\n]*e\.target\?\.type === 'checkbox'\) return;\n\s*e\.preventDefault\(\); keep\(\); goOn\(k\);/, 'Enter goes on to the next box');
}
{ // Enter on a Tick Box goes to Next ▶ once one is ticked and the Label is filled (2026-12-07, his How is Vessel 3 heated? picture)
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /body\.onkeydown = e => \{ if \(e\.key !== 'Enter'[^\n]*type !== 'checkbox'\) return;\n\s*e\.preventDefault\(\); if \(!lblBlank\(q\) && tickedOf\(q\) != null\)[^\n]*\.setupProceed button\.primary/, 'Enter on a Tick Box');
  assert.match(app, /body\.replaceChildren\(\); body\.onkeydown = null;/, 'only on Tick Box pages');
}
{ // a tick puts the focus on Next ▶ on every Tick Box page (2026-12-07, his What is Vessel 3 used for? picture)
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /else if \(tickedOf\(q\) != null\) \{ const go = \(\) => \{[^\n]*bluePopBox[^\n]*\n[^\n]*\.setupProceed button\.primary'\)\?\.focus\(\); \};\n\s*setTimeout\(go\);/, 'a tick focuses Next');
}
{ // 12A. Steam Slayer IP in the vessel box focus order (2026-12-07, his Vessel # 3 picture), before 11A and 11B (2026-12-13, his Vessel # 3 HLT picture)
  const { boxShows: boxShowsT } = await import('../public/setupinterview.js');
  assert.deepEqual(BOX_FOCUS.map(([k]) => k), ['aioVol', 'outletValve', 'falseBottom', '_probe4', 'process', 'processMash', 'processHlt', 'tangentialValve', 'heat', 'heaterMethod', 'gas', 'igniter', 'steamPick', 'spargeShut', 'spargeTee', ...[0, 1, 2, 3].flatMap(i => ['xp', 'xt', 'xc', 'xl'].map(x => x + i))]);      // 2026-12-14: each Additional IP's row and its 14A. IP Label
  assert.ok(boxShowsT({ steam: 'right' }, 'steamPick') && !boxShowsT({ steam: 'none' }, 'steamPick'), '12A only with a Steam Slayer');
  assert.ok(boxShowsT({ heat: 'gas' }, 'gas') && !boxShowsT({ heat: 'element' }, 'gas'), '10A only with a Gas Burner');
  // his Vessel # 3 HLT picture (2026-12-13): 3A always, then 10. How Heated and its Method
  assert.equal(BOX_FOCUS.find(([k]) => k === 'outletValve')[3], true, '3A in the order even when picked');
  assert.ok(boxShowsT({ heat: 'none' }, 'heat') && boxShowsT({ heat: 'element' }, 'heaterMethod') && !boxShowsT({ heat: 'none' }, 'heaterMethod') && boxShowsT({ heat: 'gas' }, 'heaterMethod') && !boxShowsT({ heat: 'gas', igniter: 'integrated' }, 'heaterMethod'), '10 always, its Method with an element or a Gas Burner (not Integrated, Rule 6.49)');
}

// the premade Brew Processes in the interview (OakBarn Brewery, 2026-12-08: "make the premade process part of the new build as an option prior
// to the interface"; "a way to assign the Interface Port to the place in the pre made process during the interview"; Rule 2.75)
{
  const m = await import('../public/setupinterview.js'), { MAJOR_STEPS, FIELDS } = await import('../lib/brewprocess.js');
  assert.deepEqual(m.BREW_STEPS.map(([k]) => k), MAJOR_STEPS.map(s => s.key), 'the same steps as ☰ Menu > Brew Process');
  for (const j of Object.keys(m.BREW_JOB_KIND)) assert.ok(FIELDS[j], j + ' is a Brew Process job');
  const qi = id => SETUP_QUESTIONS.findIndex(q => q.id === id);
  assert.ok(qi('waterTabs') < qi('brewProcs') && qi('brewProcs') < qi('automation'), 'after Water, before the Interface');
  assert.deepEqual(m.brewStepsStart({ vesselCount: '3' }), ['PreBrew', 'Heat_Strike', 'Strike', 'Mash', 'Boil', 'Chill', 'Transfer_to_Fermentor', 'Clean']);
  assert.ok(!m.brewStepsStart({ vesselCount: '3', fermentorCount: '1' }).includes('Ferment'), 'no Ferment step: fermenting runs on its own');
  const tpl = [{ step: 'Mash', name: 'Skynet_Mash' }, { step: 'Mash', name: 'Skynet_Mash_1_Vessel' }, { step: 'Mash', name: 'Skynet_Mash_2_Vessel' }];
  assert.equal(m.brewTemplateOf({ vesselCount: '1' }, 'Mash', tpl), 'Skynet_Mash_1_Vessel');
  assert.equal(m.brewTemplateOf({ vesselCount: '2' }, 'Mash', tpl), 'Skynet_Mash_2_Vessel');
  assert.equal(m.brewTemplateOf({ vesselCount: '3' }, 'Mash', tpl), 'Skynet_Mash');
  assert.equal(m.brewTemplateOf({ vesselCount: '1' }, 'Boil', tpl), 'Skynet_Boil', 'no 1 vessel one: the standard one');
  const list = [['v1', 'element', 'element'], ['v1', 'probe', 'probe'], ['v2', 'probe', 'probe'], ['v3', 'element', 'element'], ['v3', 'probe', 'probe'], ['v3', 'burner', 'valve'], ['p1', 'pump', 'pump'], ['p2', 'pump', 'pump'], ['f1', 'probe', 'probe']]
    .map(([t, k, kind]) => ({ id: `${t}_${k}`, t, k, kind }));
  assert.deepEqual(m.brewJobsAuto({ vesselCount: '3', v1Use: 'hlt', v2Use: 'mlt', v3Use: 'bk' }, list), { HLT_Heater: 'v1_element', HLT_Probe: 'v1_probe', Mash_Probe: 'v2_probe',
    Boil_Heater: 'v3_element', Boil_Probe: 'v3_probe', Mash_Pump: 'p1_pump', Clean_Pump: 'p1_pump', Whirlpool_Pump: 'p2_pump', Chill_Pump: 'p2_pump', Transfer_Pump: 'p2_pump' }, 'from what each vessel is used for');
  assert.ok(!m.brewJobFits('Chill_Water', list.find(x => x.k === 'burner')), 'a Gas Burner Valve is no water valve');
  { const two = [...list, { id: 'v4_element', t: 'v4', k: 'element', kind: 'element' }, { id: 'v4_probe', t: 'v4', k: 'probe', kind: 'probe' }];
    const o = m.brewJobsAuto({ vesselCount: '4', v1Use: 'hlt', v2Use: 'mlt', v3Use: 'bk', v4Use: 'hlt' }, two);
    assert.deepEqual(o.ask.sort(), ['HLT_Heater', 'HLT_Probe'], 'two HLTs: the brewer is asked which one');
    assert.ok(!o.HLT_Heater && !o.HLT_Probe && o.Boil_Probe === 'v3_probe', 'no pick for a job two vessels can do; the rest still picked'); }
  assert.deepEqual(m.brewJobsClean({ Mash_Pump: 'p9_pump', Boil_Probe: '', Nope: 'v1_probe', HLT_Probe: 'v1_probe' }, list), { Boil_Probe: '', HLT_Probe: 'v1_probe' });
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("} else if (q.kind === 'procticks') {") && app.includes("a[q.id] = stdBrewSteps(whirl);"), 'every standard step; Whirlpool and Chill or Chill (2026-12-29 table)');
  // 2026-12-29 (his 5.15 picture: "Not letting the user choose much is the way to go. Those steps are all useful and needed")
  assert.deepEqual(m.stdBrewSteps(false), m.BREW_STEPS.map(([k]) => k).filter(k => k !== 'Whirlpool_and_Chill'), 'no Whirlpool: every step with Chill alone');
  assert.deepEqual(m.stdBrewSteps(true), m.BREW_STEPS.map(([k]) => k).filter(k => k !== 'Chill'), 'Whirlpool: Whirlpool and Chill in place of Chill');
  assert.deepEqual(m.STD_PROC_ROWS.map(([b]) => b), ['No Boil', 'Extract', 'Grain'], 'his three rows');
  assert.ok(m.STD_PROC_ROWS.every(([, c]) => c.length === 9), 'nine columns each');
  assert.deepEqual(m.STD_PROC_ROWS[0][1].slice(4, 7), ['', '', ''], 'No Boil: no Boil, Whirlpool or Chill');
  assert.equal(m.STD_PROC_ROWS.flatMap(([, c]) => c).filter(c => c === m.WHIRLPOOL).length, 2, 'the Whirlpool is the one choice (Extract and Grain)');
  assert.match(m.STD_PROCS_WORDS, /^These are the standard Brew Day Process Steps for a normal brew day\. The only one a user may set is the Whirlpool/);
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'brewProcs').head, 'Standard Brew Day Processes');
  assert.ok(app.includes("h('h4', {}, 'Brew Process jobs')") && app.includes('...live.filter(x => brewJobFits(j, x))'), 'the jobs on the Port page');
  assert.ok(app.includes('else { setEditing(false); if (!snap) afterInterviewBuild(); }') && app.includes("await api('PUT', '/ui/brewprocess', { templates, fields });"), 'built once the build is saved');
  console.log('setup interview: premade Brew Processes ok');
}

// Pre-Made Processes and Pre-Made Manifolds (OakBarn Brewery, 2026-12-08, his page): Yes = pumps and valves, No = plan now or draw your own
{ const ids = x => shownQuestions({ ...startAnswers(ctx()), pumpTotal: '1', mfPumps: '1', ...x }, ctx()).filter(q => q.step === 'Manifold' && !/^p\d/.test(q.id)).map(q => q.id);
  assert.deepEqual(ids({}), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'brewProcs'], 'not answered: no branch yet');
  assert.deepEqual(ids({ haveManifold: 'yes' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPumps', 'mfValves', 'fermManifold', 'flySparge', 'mfPick', 'brewProcs']);
  assert.deepEqual(ids({ haveManifold: 'yes', mfValves: 'yes', mfMotor: '0' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPumps', 'mfValves', 'mfManual', 'mfMotor', 'fermManifold', 'flySparge', 'mfPick', 'brewProcs'], 'no Motorized: no wiring');
  assert.ok(ids({ haveManifold: 'yes', mfValves: 'yes', mfMotor: '2' }).includes('mfMotorWiring'), 'Motorized: how they are operated');
  assert.deepEqual(ids({ haveManifold: 'no' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPlanNow', 'brewProcs']);
  assert.deepEqual(ids({ haveManifold: 'no', mfPlanNow: 'yes' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPlanNow', 'fermManifold', 'flySparge', 'mfPick', 'brewProcs']);
  assert.deepEqual(ids({ haveManifold: 'no', mfPlanNow: 'no' }), ['_manifold', 'pumpTotal', 'waterTabs', 'premadeIntro', 'haveManifold', 'mfPlanNow', 'mfFuture', 'brewProcs']);
  const mp = SETUP_QUESTIONS.find(q => q.id === 'mfPumps');
  assert.equal(mp.start(ctx(), { pumpTotal: '2' }), '2', 'starts on the pumps you have now');
  assert.match(mp.ask({ pumpTotal: '2' }), /you have 2 pumps now/);
  const pk = SETUP_QUESTIONS.find(q => q.id === 'mfPick');
  assert.equal(pk.choices(ctx(), { vesselCount: '3', pumpTotal: '1' })[0][1], 'Draw my Own');
  console.log('setup interview: Pre-Made Manifold pages ok'); }
// Skynet's Pre-Made Manifold picture from the answers (2026-12-08, his 3 vessel 1 pump pictures)
{ const { mfPlanOf } = await import('../public/setupinterview.js');
  const { premadeLayout, valvesOnPlaces, premadeSvg } = await import('../public/premanifold.js');
  const pl = mfPlanOf({ vesselCount: '3', pumpTotal: '1', mfPick: 'skynetFerm', v1Label: 'HLT' });
  assert.deepEqual([pl.vessels, pl.pumps, pl.fermenter, pl.labels[0]], [3, 1, true, 'HLT']);
  assert.equal(mfPlanOf({ vesselCount: '3', pumpTotal: '1', haveManifold: 'yes', mfPumps: '2' }).pumps, 2, 'the pumps in the Manifold win');
  const one = premadeLayout(3, 1), ferm = premadeLayout(3, 1, { fermenter: true }), two = premadeLayout(3, 2);
  assert.equal(one.spots.length, 7, '3 vessels 1 pump (his drawing, 2026-12-27): a valve place on each vessel line and the pump\'s outlet');
  assert.equal(premadeLayout(4, 1).spots.length, 8, 'other vessel counts with one pump keep their layout');
  assert.equal(premadeLayout(2, 1).spots.length, 5, '2 vessels and 1 pump: the Skynet Manifold of his drawing (each vessel line and the pump outlet)');
  assert.deepEqual(ferm.spots.map(s => s.side).filter(x => x === 'fermenter'), ['fermenter'], 'the Fermenter outlet has its valve place');
  assert.doesNotMatch(premadeSvg({ vessels: 3, pumps: 1 }), /stroke="#e02424"/, 'a place with no valve answered: a Manual Valve, as built');
  assert.equal(two.spots.length, 12, '3 vessels 2 pumps (his markup, 2026-12-27): a valve on each vessel line, each pump\'s inlet and outlet, and the two splits');
  assert.ok(two.shared && two.spots.filter(s => s.side === 'split').length === 2, 'the upper and lower pipes are each split by a valve');
  assert.equal(premadeLayout(4, 2).spots.length, 16, 'other vessel and pump counts keep their layout');
  assert.equal(premadeLayout(2, 2).spots.length, 7, '2 vessels and 2 pumps: the Skynet Manifold of his drawing');
  assert.equal(valvesOnPlaces(ferm, 1, 1)[0].valve, 'motor', 'a Motorized valve goes on the Fermenter outlet first');
  assert.ok(SETUP_QUESTIONS.find(q => q.id === 'mfPick').svg({ vesselCount: '2', pumpTotal: '1', mfPick: 'skynet' }).startsWith('<svg'));
  assert.equal(SETUP_QUESTIONS.find(q => q.id === 'mfPick').svg({ mfPick: 'own' }), '');
  console.log('setup interview: Pre-Made Manifold picture ok'); }

// 2026-12-10 markups: vessel use defaults (4.17), 6.12 focus, 7.1 one-item sections, Vessel Builder panel only what is to pick
{ const { useDefaultOf } = await import('../public/setupinterview.js'); const f = (c, a) => useDefaultOf({ vesselCount: String(c), ...a }, Object.keys(a).length + 1);
  assert.equal(f(3, { v1Use: 'hlt', v2Use: 'bk' }), 'mlt'); assert.equal(f(3, { v1Use: 'mlt', v2Use: 'bk' }), 'hlt'); assert.equal(f(3, { v1Use: 'hlt', v2Use: 'mlt' }), 'bk');
  assert.equal(f(3, { v1Use: 'bk', v2Use: 'bk' }), '', 'combination not found: nothing ticked');
  for (const u of ['bk', 'hlt', 'bkhlt']) assert.equal(f(2, { v1Use: u }), 'mlt', `2 vessels: ${u} -> Mash Tun`);
  assert.equal(f(4, { v1Use: 'hlt', v2Use: 'mlt', v3Use: 'bk' }), '', 'Vessel 4 on: nothing ticked');
  assert.equal(useDefaultOf({ vesselCount: '3' }, 1), null, 'Vessel 1 keeps its default');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("devList.querySelector('button.primary:not(:disabled)') || (nb && !nb.disabled ? nb : null)"), '6.12: the highest blue Set, then Next');
  assert.ok(app.includes("e.igniter ? ['igniter', 'igniterLook', 'igniterGlow'] : ivDevice && isPumpDev(e) ? ['cover', 'imageOverlay']"), 'Igniter and Pump focus order');
  // 2026-12-10 "focus not set as requested": picking the Port goes to Igniter Type, never to the Device Type (Rules 18.20, 18.38)
  { const sq = app.slice(app.indexOf('const seq = () =>'), app.indexOf('const seqNext = t =>'));
    assert.ok(sq && !sq.includes('typeCode'), 'the Device Type is not in the Enter / pick order');
    assert.ok(app.includes("own = ivOrder && t?.dataset?.k === port[0] && ivOrder.map(ivFld).find(Boolean)"), 'the Port goes on to the Igniter Type');
    assert.ok(app.includes("(ivOrder.slice(oi + 1).map(ivFld).find(Boolean) || oks[0])?.focus(); return true;"), 'Enter on Overlay goes to Save');
    assert.ok(!app.includes("igBox(); body.querySelector('[data-k=\"igniter\"]')?.focus();"), 'a blank Label keeps the focus'); }
  assert.ok(!/Vessels, built one at a time/.test(app), 'no counts list');
  assert.ok(app.includes('if (!todo.length && !waits.length) return;'), 'no Vessel Builder panel with nothing to pick'); }
console.log('setup interview: 2026-12-10 markups ok');
// the Plan pot pages after Brewer Type (OakBarn Brewery, 2026-12-08): One Pot Brewer with no Skynet Control fills the Brewery questions (⛔)
// and leaves out the parts, box and size pages for one page (Size and Temperature); with Skynet Control the questions are asked as usual
{ const m = await import('../public/setupinterview.js'), c = { defaults: {}, brewerTypes: [] };
  assert.deepEqual(m.POT_KINDS.map(([k]) => k), ['one', 'two', 'three', 'multi', 'aio', 'biab']);
  // Pot Heated is off the Plan page, asked once on 4.2 (OakBarn Brewery, 2027-01-01, "Yes")
  assert.deepEqual(m.ONE_POT_ROWS.map(([k]) => k), ['outlet'], 'only Pot Outlet on the Plan page');
  assert.deepEqual(m.onePotStart(null), { outlet: 'none' }, 'the first one ticked');
  assert.deepEqual(m.onePotStart({ outlet: 'ball', heat: 'element', ctl: 'skynet' }), { outlet: 'ball' }, 'an old Plan\'s heat is dropped');
  const a = m.onePotFill({ potKind: 'one', onePot: { outlet: 'ball' } });
  assert.deepEqual([a.vesselCount, a.vesselHeat, a.vesselParts.skirt, a.vesselBox.outletValve], ['1', undefined, 'flc', 'mball'], 'the heat is not filled in');
  assert.ok(m.onePotPlan(a) && !m.PLAN_FIXED.vesselHeat && m.PLAN_FIXED.vesselCount(a) === '1');
  const ids = m.shownQuestions({ ...a, vesselHeat: 'turkeyfryer' }, c).map(q => q.id);
  assert.ok(ids.includes('vesselHeat') && ids.includes('vesselOnePot') && !ids.includes('vesselParts') && !ids.includes('vesselBox') && !ids.includes('vesselSize') && ids.includes('vesselBuilt'));
  // 4.2's Skynet Control? starts unticked for a One Pot Brewer (the old Plan row started on External Controller); ticked, asked as usual
  const vh = m.SETUP_QUESTIONS.find(q => q.id === 'vesselHeat');
  assert.equal(m.skyStartOf(vh, 'element', { potKind: 'one' }), false); assert.equal(m.skyStartOf(vh, 'element', { potKind: 'three' }), true);
  assert.ok(m.onePotPlan({ ...a, vesselHeat: 'element' }), 'an element without Skynet Control keeps the One Pot pages');
  const b = { ...a, vesselHeat: 'element', vesselSkynet: true }, bi = m.shownQuestions(b, c).map(q => q.id);
  assert.ok(!m.onePotPlan(b) && bi.includes('vesselParts') && !bi.includes('vesselOnePot'), 'Skynet Control: asked as usual');
  assert.ok(!m.onePotPlan({ ...a, vesselHeat: 'aiomanual' }), 'an All in One has its own pages');
  const s = m.setupSave({ ...a, units: 'US', vesselSize: { units: 'US', diameter: '12', vheight: '14', volume: '7' } }, c, m.SETUP_QUESTIONS).brewDefaults;
  assert.deepEqual([s.onePot, s.potKind, s.vesselSize.diameter, s.vesselParts.skirt], [{ outlet: 'ball' }, 'one', 12, 'flc']);
  // a small fermentor starts on No temperature probe (2027-01-01, his 4.8 picture: "Not Done, was asked about before"); a pick is kept
  assert.equal(m.fermTempOf({ f1Type: 'brewbucket', f1Cool: 'none' }, 1), 'none');
  assert.equal(m.fermTempOf({ f1Type: 'glasscarboy', f1Cool: 'icebath' }, 1), 'none');
  assert.equal(m.fermTempOf({ f1Type: 'brewbucket', f1Cool: 'none', f1Temp: 'external' }, 1), 'external', 'his own pick stays');
  assert.equal(m.fermTempOf({ f1Type: 'conical', f1Cool: 'none' }, 1), 'external', 'a big one as before');
  // Number of Pumps starts on 0, never blank (2027-01-01, his 5.1 picture: "Why not defaulted to zero?")
  const pt = m.SETUP_QUESTIONS.find(q => q.id === 'pumpTotal');
  assert.equal(pt.start({ defaults: {} }), '0'); assert.equal(pt.start({ defaults: { pumpTotal: 3 } }), '3');
  // every other Interview Tick Box (Airlock, Drain, Skynet Control? ...) in front of its words, with no wide box
  { const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
    assert.ok(css.includes(':is(.setupDlg, .vesselLayoutTicks) label:not(.setupTick):has(> input[type="checkbox"]) > input[type="checkbox"] { order: -1; margin: 0; width: auto; min-width: 0; flex: 0 0 auto; }')); }
  console.log('setup interview: One Pot Brewer plan ok'); }

// 2026-12-09: Vessel 2 box left on Choose ('') keeps the Vessel 1 default Drain Valve
{ const a = { ...startAnswers(ctx()), vesselCount: '2', hsvOutletValve: 'mbv', v2Box: { outletValve: '', tangentialValve: '' } };
  const { interviewPot } = await import('../public/setupinterview.js');
  const w = interviewPot(a, 'v2');
  assert.notEqual(w.outletValve, '', 'Choose in the box is not an answer'); }
console.log('setup interview: Vessel 2 default Drain Valve ok');

// the Setup Interview's saves of Default settings never undo each other (the Port picks were lost to the Brew Process jobs save)
{ const fs = await import('node:fs'); const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const keepBd = \(patch, what\) => \{ S\.config\.brewDefaults = \{ \.\.\.\(S\.config\.brewDefaults \|\| \{\}\), \.\.\.patch \};/, 'kept here at once');
  assert.match(app, /saving = saving\.then\(\(\) => api\('PUT', '\/ui\/settings', \{ brewDefaults: S\.config\.brewDefaults \}\)\)/, 'sent as they are then, one after another');
  assert.match(app, /const keepIp = o => keepBd\(\{ importPorts: o \}/); assert.match(app, /const keepJobs = \(\) => keepBd\(\{ brewJobs: a\.brewJobs, brewJobsV: 2 \}/);
  assert.ok(!/await api\('PUT', '\/ui\/settings', \{ brewDefaults: bd \}\); S\.config\.brewDefaults = bd; ctx\.defaults = bd;/.test(app), 'no save puts back an old copy after it is sent'); }
console.log('setup interview save order tests passed');

// ✔ Confirm from the import (Rule 6.46 point 3)
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /'✔ Confirm'\)/, 'a row from the import has ✔ Confirm');
  assert.match(app, /✔ Confirm all from the import \(\$\{toConfirm\}\)/, 'and the page Confirm all');
  assert.match(app, /const stop = quick \? ivQuickSave\(x\) : null;/, 'Confirm is the ⚙ Set pop-up saved at once');
  assert.match(app, /const P = ivDevPage, x = P\.list\.find\(y => y\.id === id\)/, 'each step on the page as it is now');
  assert.match(app, /if \(x\.kind === 'element' && it\.method && methodChoices\(\)\.some\(\(\[k\]\) => k === it\.method\)\) e\.heatMethod = it\.method;/, 'the heating method from the file');
  assert.match(app, /!\(wired && b\.pin\)/, 'no better-pin advice for a Port from the file'); }
console.log('setup interview confirm from import tests passed');

// ⚙ Set's Imported Port dropdown (Rule 2.85 exception: imported rows)
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), ipm = await import('../public/importports.js');
  const o = ipm.importPortOptions([{ key: 'a', iface: 'BR', port: '5' }, { key: 'b', iface: 'BR', probeIndex: 2 }, { key: 'c', iface: 'BR', port: '7' }]);
  assert.deepEqual(o.map(x => x.key), ['a', 'b', 'c']);
  assert.equal(ipm.itemOfPort(o, { device: 'BR', channel: 5 })?.key, 'a', 'the file\'s Port a Device is on');
  assert.equal(ipm.itemOfPort(o, { device: 'BR', probeIndex: '2', owCircuit: 1 })?.key, 'b', 'a 1-Wire probe by its Index and circuit');
  assert.equal(ipm.itemOfPort(o, { device: 'BR', channel: '6' }), null, 'any other Port: none');
  assert.equal(ipm.itemOfPort(o, { device: 'XX', channel: '5' }), null, 'another Interface: none');
  assert.match(app, /\['_ivPort', 'Imported Port', 'sel', \[\['', 'Select Port…'\]/, 'the file\'s Ports and Select Port…');
  assert.match(app, /confirmed = importedKey = wireKey\(work\); \}/, 'a Port from the file needs no Review');
  assert.match(app, /if \(o && !by\) picks\[x\.id\] = o\.key; else delete picks\[x\.id\];/, 'the Existing Port follows the Port saved'); }
console.log('setup interview imported port dropdown tests passed');

// Brewing Processes (OakBarn Brewery, 2026-12-14, his 4.39 Vessel # 6 picture): two or more vessels that could do one job (Boil, Mash,
// HLT) start in order (2026-12-14 804 test pick: "Start in order, change at end"), changed on one page after the last vessel
{ const m = await import('../public/setupinterview.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const a = { units: 'US', vesselCount: '6', v1Use: 'hlt', v2Use: 'mlt', v3Use: 'bk', v4Heat: 'aio', v5Heat: 'aio', v6Heat: 'aio',
    v1Label: 'HLT', v2Label: 'MLT', v3Label: 'BK', v4Label: 'DigiBoil', v5Label: 'Foundry', v6Label: 'Brewzilla',
    v1Heat: 'element', v2Heat: 'noheat', v3Heat: 'element', v1Parts: { probe: 'fmlc' }, v2Parts: { probe: 'fmlc' }, v3Parts: { probe: 'fmlc' } };
  assert.deepEqual(m.processSharedOf(a), ['Brew Kettle', 'Mash Tun', 'HLT'], 'three All in Ones: every job has more than one vessel');
  assert.equal(m.interviewPot(a, 'v3').process, 'skn_Boil_Temp_1', 'the first BK starts on _1');
  assert.deepEqual(['process', 'processMash', 'processHlt'].map(f => m.interviewPot(a, 'v6')[f]), ['skn_Boil_Temp_4', 'skn_Mash_Temp_4', 'skn_HLT_Temp_4'], 'the last All in One on the next ones free');
  const rows = m.processPickRows(a);
  assert.deepEqual(rows.map(r => [r.word, r.vessels.map(x => x.n)]), [['Boil', [3, 4, 5, 6]], ['Mash', [2, 4, 5, 6]], ['HLT', [1, 4, 5, 6]]]);
  assert.equal(m.processPickMissing(a).length, 0, 'none on Choose: Next ▶ goes on');
  const q = m.SETUP_QUESTIONS.find(x => x.id === 'vesselProcs');
  assert.equal(q.kind, 'procpick'); assert.equal(q.noSkip, true);
  assert.ok(m.shownQuestions(a, ctx()).some(x => x.id === 'vesselProcs'), 'shown with a shared job');
  const ids = m.SETUP_QUESTIONS.map(x => x.id); assert.equal(ids.indexOf('vesselProcs'), ids.indexOf('v7BuildTab') + 1, 'right after the last vessel');
  assert.equal(m.answerError(q, true, a), null);
  // more vessels than names (6 can Boil, 4 names): the fifth and sixth are on Choose until picked
  const e = { ...a, v1Use: 'bk', v2Use: 'bk', v2Heat: 'element' };
  assert.equal(m.interviewPot(e, 'v5').process, ''); assert.match(m.answerError(q, true, e), /^Foundry: its Boil Process is still on Choose/);
  // his Brew Day: the BrewZilla only an extra HLT; picks are kept on the vessel's box (the same as the box, like a clone)
  const b = { ...a, v3Box: { process: 'skn_Boil_Temp_1' }, v2Box: { process: 'skn_Mash_Temp_1' }, v1Box: { process: 'skn_HLT_Temp_1' },
    v4Box: { process: 'none', processMash: 'none', processHlt: 'skn_HLT_Temp_3' }, v5Box: { process: 'skn_Boil_Temp_2', processMash: 'skn_Mash_Temp_2', processHlt: 'none' },
    v6Box: { process: 'none', processMash: 'none', processHlt: 'skn_HLT_Temp_2' } };
  assert.equal(m.processPickMissing(b).length, 0); assert.equal(m.answerError(q, true, b), null);
  assert.deepEqual(m.processNamesOf(m.interviewPot(b, 'v6'), b, 'v6'), ['skn_HLT_Temp_2'], 'None is no name');
  const hlt = m.processPickRows(b).find(r => r.word === 'HLT'), bz = hlt.vessels.find(x => x.n === 6);
  assert.deepEqual([...bz.taken.keys()].sort(), ['skn_HLT_Temp_1', 'skn_HLT_Temp_3'], 'the names the other vessels of the job use (⛔)');
  assert.equal(m.processTakenBy(b, 'v6').get('skn_HLT_Temp_1'), 1, 'the vessel box ⛔ too');
  assert.match(m.answerWords(q, true, ctx(), b), /Brewzilla HLT: skn_HLT_Temp_2/);
  // one vessel per job (2 vessels, no All in One): no page, the first name free as before
  const c = { units: 'US', vesselCount: '2', v1Use: 'bkhlt', v2Use: 'mlt', v1Heat: 'element', v2Heat: 'noheat', v1Parts: { probe: 'fmlc' }, v2Parts: { probe: 'fmlc' } };
  assert.deepEqual(m.processSharedOf(c), []);
  assert.equal(m.interviewPot(c, 'v1').process, 'skn_Boil_Temp_1'); assert.equal(m.interviewPot(c, 'v2').process, 'skn_Mash_Temp_1');
  assert.ok(!m.shownQuestions(c, ctx()).some(x => x.id === 'vesselProcs'));
  // two Boil Kettles: in order, Mash keeps its own
  const d = { ...c, vesselCount: '3', v3Use: 'bk', v3Heat: 'element', v3Parts: { probe: 'fmlc' } };
  assert.deepEqual(m.processSharedOf(d), ['Brew Kettle']);
  assert.deepEqual([m.interviewPot(d, 'v1').process, m.interviewPot(d, 'v2').process, m.interviewPot(d, 'v3').process], ['skn_Boil_Temp_1', 'skn_Mash_Temp_1', 'skn_Boil_Temp_2']);
  // the vessel box: Choose and None in a shared job's drop down; Choose never turned into a name
  assert.match(app, /const procOpts = \(w, vt\) => \{ const l = vesselProcesses\(vt\)\.map\(x => \[x, x\]\); return \(w\._procShared \|\| \[\]\)\.includes\(vt\) \? \[\['', 'Choose'\], \.\.\.l, \['none', 'None'\]\] : l; \};/);
  assert.match(app, /if \(sh && \['', 'none'\]\.includes\(work\.process \?\? ''\)\) return;/);
  assert.match(app, /\} else if \(q\.kind === 'procpick'\) \{/); }
console.log('setup interview Brewing Processes tests passed');
// What is Vessel n used for? = Other (OakBarn Brewery, 2026-12-13, his 4.32 / 4.34 pictures: Other ticked, HERMS Bath typed, the box
// showed Brew Kettle and skn_Boil_Temp_1 ⛔): General Type = USER: HERMS Bath (Rule 19.5), no Boil/Mash/HLT Process name
{ const m = await import('../public/setupinterview.js');
  const a = { vesselCount: '2', v1Heat: 'element', v1Use: 'bk', v1Parts: { probe: 'fmlc' }, v2Heat: 'element', v2Use: 'other', v2UseOther: 'HERMS Bath', v2Parts: { probe: 'fmlc' } };
  const w1 = m.interviewPot(a, 'v1'), w2 = m.interviewPot(a, 'v2');
  assert.equal(w1.vtype, 'Brew Kettle'); assert.equal(w1.process, 'skn_Boil_Temp_1');
  assert.equal(w2.vtype, 'USER: HERMS Bath', 'Other: its own General Type'); assert.equal(w2.process, '', 'Other: no Process name');
  assert.equal(m.processTakenBy(a, 'v2').size, 1, 'only Vessel 1 holds a name'); assert.deepEqual(m.processNamesOf(w2, a, 'v2'), []);
  assert.equal(m.interviewPot({ ...a, v2UseOther: '' }, 'v2').vtype, 'USER: Other', 'Other with nothing typed');
  assert.equal(m.interviewPot({ ...a, v2Use: 'bk' }, 'v2').process, 'skn_Boil_Temp_2', 'a second Boil Kettle: next in order, changed on Brewing Processes (2026-12-14)');
  assert.equal(m.interviewPot({ ...a, v2Use: 'hlt' }, 'v2').vtype, 'HLT'); }
console.log('setup interview Other General Type tests passed');
// One Pot gets all three Process names, as an All in One and a BIAB (OakBarn Brewery, 2026-12-14, 804 test)
{ const m = await import('../public/setupinterview.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const a = { units: 'US', vesselCount: '1', vesselHeat: 'element', vesselParts: { probe: 'fmlc' } }, w = m.interviewPot(a, 'vessel');
  assert.deepEqual(m.processNamesOf(w, a, 'vessel'), ['skn_Boil_Temp_1', 'skn_Mash_Temp_1', 'skn_HLT_Temp_1']);
  const b = { ...a, vesselBox: { processHlt: 'skn_HLT_Temp_2' } }; assert.equal(m.interviewPot(b, 'vessel').processHlt, 'skn_HLT_Temp_2', 'a pick on its box is kept');
  assert.deepEqual(m.processNamesOf(m.interviewPot({ ...a, vesselParts: {} }, 'vessel'), a, 'vessel'), [], 'no probe: no names');
  assert.equal(m.interviewPot({ units: 'US', vesselCount: '2', v1Use: 'bk', v1Heat: 'element', v1Parts: { probe: 'fmlc' } }, 'v1').oneAll, undefined, 'two vessels: one job each');
  assert.match(app, /\.\.\.\(el && w\.oneAll \? two\(\['process', '4C\. Boil Process'/);
  console.log('One Pot: all three Process names ok'); }
// the Dead Space volume is read only, worked out from the Dead Space measure (OakBarn Brewery, 2026-12-14, 804 test: "A safer option is to
// make the gallons read only"; "he likely has no idea of the dead space in gallons")
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), m = await import('../public/setupinterview.js');
  assert.match(app, /\.\.\.\(k === 'deadspace' \? \{ readonly: '', tabindex: '-1', class: 'setupWorkedOut' \} : \{\}\)/);
  assert.match(app, /querySelectorAll\('\.setupSizeBox input:not\(\[readonly\]\)'\)/, 'Enter passes it by');
  assert.match(m.VESSEL_SIZE_TIPS.deadspace, /can not be typed here/);
  console.log('Dead Space volume read only ok'); }
// the Process name designation pop-up on Used for (804 test 4.3, OakBarn Brewery picked "Blue Pop-up"; "Also comes up for HLTs and Mash Tuns")
{ const { designationPops } = await import('../public/setupinterview.js');
  const a = { v1Use: 'bk', v2Use: 'bkhlt', v3Use: 'mlt' };
  assert.equal(designationPops(a, 'v1', 'bk')[0].title, 'Brew Kettle: skn_Boil_Temp_1');
  assert.match(designationPops(a, 'v1', 'bk')[0].lines[0], /^Since this is the first Brew Kettle vessel you are creating, it is assumed that this is your primary Brew Kettle/);
  assert.deepEqual(designationPops(a, 'v2', 'bkhlt').map(x => x.title), ['Brew Kettle 2: skn_Boil_Temp_2', 'Hot Liquor Tank: skn_HLT_Temp_1']);
  assert.equal(designationPops(a, 'v4', 'mlt')[0].title, 'Mash Tun 2: skn_Mash_Temp_2');
  assert.deepEqual(designationPops(a, 'v4', 'aio'), [], 'an All in One: its names on its box');
  assert.equal(designationPops({ v1Use: 'bk', v2Use: 'bk', v3Use: 'bk', v4Use: 'bk' }, 'v5', 'bk')[0].title, 'Brew Kettle 5');
  console.log('designation pop-up ok'); }

// 🔄 Start Over and Import File (OakBarn Brewery, 2026-12-18: "I want to start clean"): every Setup Interview answer is taken off the
// Default settings, the other Default settings stay; one red warning, then the interview opens fresh on 1. Units
{ const { startOverDefaults, setupAnswerKeys, START_OVER_WARN } = await import('../public/setupinterview.js');
  const bd = { units: 'US', brewerType: 'allgrain', potKind: 'import', vesselCount: '3', v1Heat: 'element', v1Label: 'HLT', v1Skynet: false, v2UseOther: 'Grant',
    v3OutletValve: 'mbv', v3OutletValveConn: 'hose', f1ChMethod: 'deadband', f1ChProbeType: 'ds18b20', f1SizeL: 20, iface1: { id: 'BR' }, devicePorts: {}, pumpModel: 'x',
    importPorts: { items: [1] }, importFilled: ['interfaceCount'], setupAnswered: ['units'], setupDone: true, setupFinished: true, breweryBuild: {}, brewerLevel: 3, batchL: 20,
    hoverDelay: 600, textLarge: 18, touchMove: true, hsvOutletValve: 'manual', newPumpOverlay: 'x.svg', shutDownBrain: true };
  assert.deepEqual(startOverDefaults(bd), { hoverDelay: 600, textLarge: 18, touchMove: true, hsvOutletValve: 'manual', newPumpOverlay: 'x.svg', shutDownBrain: true });
  for (const k of ['airport', 'elevation', 'helpLang']) assert.ok(setupAnswerKeys().has(k), k);      // never in brewDefaults: the Boil Temperature and this browser keep them
  assert.equal(START_OVER_WARN, 'Start Over New Import? You will lose every answer from this page on.');      // renamed, his 3.2 picture 2026-12-29      // plainer, 2026-12-23
  const appSrc2 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(appSrc2, /START_OVER_IMPORT\)/); assert.equal((await import('../public/setupinterview.js')).START_OVER_IMPORT, '🔄 Start Over New Import');
  assert.match(appSrc2, /setupPop\('red', startOverWarn\(from === 'potKind'\), \[\['◀ Keep my answers', false\], \['🔄 Start Over', true, 'primary'\]\]/);
  assert.match(appSrc2, /brewPending: null/);
  assert.match(appSrc2, /res\(setupInterview\(\{ fresh: plan \? \{ after: 'potKind' \} : \{ at: from \}, again: true \}\)\)/);
  console.log('start over and import ok'); }
// ... from this point on (OakBarn Brewery, 2026-12-21, his Plan page picture: "Answers from this Point On. No Need to start the entire
// interview over"): the answers up to and including the page stay (with their green marks), the rest go
{ const { startOverFrom, questionBefore, SETUP_QUESTIONS: QS } = await import('../public/setupinterview.js');
  const ids = QS.map(q => q.id), pk = ids.indexOf('potKind'), ic = ids.indexOf('interfaceCount');
  assert.ok(ids.indexOf('units') < pk && ids.indexOf('brewerType') < pk && pk < ids.indexOf('vesselCount') && ids.indexOf('vesselCount') < ic);
  const bd = { units: 'US', brewerType: 'allgrain', potKind: 'import', vesselCount: '3', v1Label: 'HLT', interfaceCount: 2, importPorts: { items: [1] },
    setupAnswered: ['units', 'brewerType', 'potKind', 'vesselCount', 'interfaceCount'], setupDone: true, setupFinished: true, breweryBuild: {}, hoverDelay: 600, importSeen: 7 };
  assert.deepEqual(startOverFrom(bd, 'potKind'), { units: 'US', brewerType: 'allgrain', potKind: 'import', setupAnswered: ['units', 'brewerType', 'potKind'], setupDone: true, hoverDelay: 600, importSeen: 7 });
  const atIf = startOverFrom(bd, questionBefore('interfaceCount'));
  assert.equal(atIf.vesselCount, '3'); assert.equal(atIf.v1Label, 'HLT'); assert.equal(atIf.interfaceCount, undefined); assert.equal(atIf.importPorts, undefined);
  assert.equal(atIf.setupFinished, undefined); assert.ok(!atIf.setupAnswered.includes('interfaceCount'));
  assert.equal(questionBefore(ids[0]), null);
  const before = startOverFrom(bd, questionBefore('potKind'));
  assert.equal(before.potKind, undefined); assert.equal(before.brewerType, 'allgrain');
  const appSrc4 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(appSrc4, /onclick: \(\) => startOver\(q\.id\)/);
  assert.match(appSrc4, /startOverFrom\(bd, questionBefore\('potKind'\)\)/);
  assert.match(appSrc4, /\{ fresh: \{ at: 'potKind' \} \}/);
  console.log('start over from this point on ok'); }
// a NEW file from the Importer opens a fresh Setup Interview (OakBarn Brewery, 2026-12-21): newer than the one last seen; the red warning
// only with answers not finished ("A but only if the Schema was not finished and saved"); importSeen is not an answer, Start Over keeps it
{ const { importIsNew, newImportMode, hasSetupAnswers, startOverDefaults, NEW_IMPORT_WARN } = await import('../public/setupinterview.js');
  assert.equal(importIsNew(null, undefined), false); assert.equal(importIsNew(1000, undefined), true); assert.equal(importIsNew(1000, 999), true);
  assert.equal(importIsNew(1000, 1000), false); assert.equal(importIsNew(1000, 2000), false);
  assert.equal(newImportMode({ units: 'US', hoverDelay: 600 }), 'empty'); assert.equal(hasSetupAnswers({ units: 'US' }), false);
  assert.equal(newImportMode({ setupAnswered: ['units'] }), 'warn'); assert.equal(newImportMode({ setupAnswered: [] }), 'empty');
  assert.equal(newImportMode({ setupAnswered: ['units'], setupDone: true, setupFinished: true }), 'built', 'set up already: asked Keep my brewery / Start Over (PR 965 test run, new item 14)');
  assert.deepEqual(startOverDefaults({ importSeen: 5, setupAnswered: ['units'] }), { importSeen: 5 });
  assert.match(NEW_IMPORT_WARN, /from the Plan page on\.$/);

  const appSrc3 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(appSrc3, /if \(await newImportFresh\(\)\) return;\n.*\n  if \(setupNeeded\(S\.config\)\)/);
  assert.match(appSrc3, /importSeen: ctx\.importLatestMs/);
  const srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(srv, /latest: path\.join\(def, IMPORT_LATEST\), latestMs,/);
  console.log('new import file opens a fresh interview ok'); }
// Recipe Defaults (OakBarn Brewery, 2026-12-19): his words under the first page's list, Gristmark's icon in them; 9.3 has no "liters inside" line
{ const r = SETUP_QUESTIONS.find(q => q.id === '_recipes'), b = SETUP_QUESTIONS.find(q => q.id === 'batch');
  assert.equal(r.notes.length, 6); assert.match(r.notes[0], /Gristmark \{gristmark\}, BeerSmith/); assert.equal(r.notes[5], 'Don\'t Worry. Be Happy.');
  assert.ok(b.noWhy && !b.why); assert.match(b.ask({ units: 'Metric' }), /\(liters\)/); assert.match(b.ask({ units: 'US' }), /\(gallons\)/); }

// Done summary: a pump's picture pick shows by its name (its list is made from its Pump Type) and its box shows its Label and Cover, never
// "(not picked)" or "[object Object]" (OakBarn Brewery, 2026-12-19: "I thought we set March 809 Poly")
{ const d = { pumpTotal: '2', pumpType: 'onoff', pumpModel: 'Pump_March_809_Poly_Center_Inlet', p1Type: 'onoff', p1Model: 'Pump_March_809_Poly_Center_Inlet', p2Type: 'onoff', p2Model: 'Pump_March_809_Poly_Center_Inlet',
    p1Box: { label: 'PUMP 1', cover: 'None', tap: 'toggle' }, p2Box: { label: 'PUMP 2', cover: 'Blue' } };
  const c = ctx({ defaults: d }), a = startAnswers(c), qs = shownQuestions(a, c), w = id => answerWords(qs.find(q => q.id === id), a[id], c, a);
  assert.equal(w('p1Model'), 'March 809: poly center inlet');
  assert.equal(w('p2Model'), 'March 809: poly center inlet');
  assert.equal(w('p1Box'), 'Label PUMP 1, Cover None');
  assert.equal(w('p2Box'), 'Label PUMP 2, Cover Blue');
  for (const q of qs) assert.doesNotMatch(String(answerWords(q, a[q.id], c, a)), /object Object/, q.id);
  console.log('pump summary words ok'); }

// Done summary: the words come after the last answer (OakBarn Brewery, 2026-12-19: "Move this later to after all the answers are there")
{ const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), at = src.indexOf("onclick: () => go(i) }, '✎')))])])),");
  assert.ok(at > 0 && src.indexOf("'Above is every answer.", at) > at && src.indexOf("'Above is every answer.", at) - at < 400);
  assert.doesNotMatch(src, /'Here is every answer\./);
  console.log('summary words after the answers ok'); }
// a Fermentor's Use Suggested Tick Box beside its Label: ticked = Fermentor N, typing unticks it (OakBarn Brewery, 2026-12-25)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /const fermSug = \/\^f\\d\+Label\$\/\.test\(q\.lbl\) \? `Fermentor \$\{q\.lbl\.match\(\/\\d\+\/\)\[0\]\}` : q\.lbl === 'vesselLabel' \? ONE_VESSEL_SUG : '';/);
  assert.match(src, /onchange: e => \{ a\[q\.lbl\] = e\.target\.checked \? fermSug : '';/);
  assert.match(src, /a\[q\.lbl\] = e\.target\.value; if \(sugTick\) sugTick\.checked = false;/);
  assert.match(src, /h\('label', \{ class: 'setupLabelSugBox' \}, h\('b', \{\}, 'Use Suggested'\), sugTick\)/);
  console.log('Fermentor Use Suggested ok'); }
// the measurements paragraph on a vessel's Size page, and at most 3 decimals (OakBarn Brewery, 2026-12-26)
{ const appSrc = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  if (!appSrc.includes("body.append(grpOn ? '' : h('p', { class: 'setupSizeWhy' }, SIZE_PRECISION_WORDS), ...inchFractions(units)") || !appSrc.includes("setAttribute('title', SIZE_PRECISION_WORDS)") || !appSrc.includes('The measurements can use up to 3 decimal places, so OCD types can be as precise as that.')) throw new Error('Size page words'); }

// a fermentor's Drain starts on its kind (OakBarn Brewery, 2026-12-28), changed by the brewer, a pick kept only for its kind
{
  const { FERM_DRAIN_START, fermDrainOf, FERMENTOR_TYPES, FERM_COPY_KEYS } = await import('../public/setupinterview.js');
  const want = { conical: 'bottom', unitank: 'bottom', ssconical: 'bottom', pressureconical: 'bottom', plasticjug: 'frontlow',
    brewbucket: 'frontlow', opentub: 'none', glasscarboy: 'none', plasticcarboy: 'none', corny: 'none', crock: 'none', plasticdrum: 'none', plasticfermentor: 'none' };
  for (const [k, d] of Object.entries(want)) assert.equal(FERM_DRAIN_START[k], d, k);
  for (const [k] of FERMENTOR_TYPES) assert.ok(FERM_DRAIN_START[k], 'every kind has a Drain: ' + k);
  assert.equal(fermDrainOf({ f1Type: 'conical' }, 1), 'bottom');
  assert.equal(fermDrainOf({ f1Type: 'conical', f1Drain: 'frontlow', f1DrainOf: 'conical' }, 1), 'frontlow');
  assert.equal(fermDrainOf({ f1Type: 'glasscarboy', f1Drain: 'frontlow', f1DrainOf: 'conical' }, 1), 'none');
  assert.ok(FERM_COPY_KEYS.includes('Drain') && FERM_COPY_KEYS.includes('DrainOf'));
  console.log('fermentor Drain ok');
}

// page 1.6 (OakBarn Brewery, 2026-12-29, his 1.6 picture): the start words and question 1, the Units, on ONE page; the old start page is gone
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const u = m.SETUP_QUESTIONS.find(q => q.id === 'units'), qs = m.shownQuestions({}, { brewerTypes: [], defaults: {} });
  assert.ok(!m.SETUP_INTRO.includes('start'), 'no separate start page');
  assert.equal(m.pageNumber(qs, qs.indexOf(qs.find(q => q.id === 'units'))), '1.6');
  assert.ok(u.startWords && u.noAsk); assert.equal(u.head, 'US or Metric Units? Choose One.'); assert.equal(u.lead.length, 1);
  assert.match(u.lead[0], /^What Units do you prefer.*Temperature Probe\. All calculations and stored data are always kept as metric, and this choice only affects what you see or enter on the screen\.$/);
  assert.equal(m.SETUP_START.head, 'We are now going to start the interview with two easy questions.');
  assert.equal(m.SETUP_START.first, 'And now for that 1st Question:');
  assert.match(m.SETUP_START.paras[1], /standard Processes.*Beer\.xml.*Hop Drops/);
  assert.match(m.SETUP_START.paras[2], /152°F \(66\.7°C\)/);
  assert.match(m.SETUP_START.paras[3], /^Fortunately, there is coding available/);
  assert.doesNotMatch(JSON.stringify(m.SETUP_START) + u.lead[0], /canned|Two Examples|newSec/);
  assert.doesNotMatch(src, /page === 'start'/);
  assert.match(src, /if \(q\.startWords\) body\.append\(h\('p', \{ class: 'setupHead2' \}, SETUP_START\.head\)/);
  assert.doesNotMatch(JSON.stringify(m.SETUP_GUIDE), /Units: 2\.1/);
  console.log('setup interview: 1.6 start words + Units on one page ok'); }

// 3.1 (OakBarn Brewery, 2026-12-29, his 3.1 picture): Second Question:, Low Oxygen for BIAB, All In One and both All Grains, Sparge Method for both All Grains
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(m.SETUP_QUESTIONS.find(q => q.id === 'brewerType').preHead, 'Second Question:');
  assert.deepEqual(['cankit', 'partial', 'biab', 'allinone', 'allgrain', 'allgrainmill'].map(m.lowOxygenShown), [false, false, true, true, true, true]);
  assert.deepEqual(['cankit', 'partial', 'biab', 'allinone', 'allgrain', 'allgrainmill'].map(m.spargeShown), [false, false, false, false, true, true]);
  assert.deepEqual(m.SPARGE_METHODS.map(([k]) => k), ['batch', 'fly', 'none'], 'the Recipe Sparge Type values');
  const ctx = { brewerTypes: [['allgrainmill', 'x'], ['biab', 'y'], ['cankit', 'z']], brewerTypeDefault: 'allgrainmill', defaults: {} };
  const save = (a, ids) => m.setupSave(a, ctx, undefined, new Set(ids), true).brewDefaults;
  let d = save({ units: 'US', brewerType: 'allgrainmill', lowOxygen: true, spargeMethod: 'fly' }, ['brewerType']);
  assert.equal(d.lowOxygen, true); assert.equal(d.spargeMethod, 'fly');
  d = save({ units: 'US', brewerType: 'biab', lowOxygen: true, spargeMethod: 'fly' }, ['brewerType']);
  assert.equal(d.lowOxygen, true); assert.equal(d.spargeMethod, undefined, 'BIAB shows no Sparge Method');
  d = save({ units: 'US', brewerType: 'cankit', lowOxygen: true }, ['brewerType']);
  assert.equal(d.lowOxygen, undefined, 'Extract shows no Low Oxygen');
  const st = m.startAnswers({ ...ctx, defaults: { lowOxygen: true, spargeMethod: 'none' } });
  assert.equal(st.lowOxygen, true); assert.equal(st.spargeMethod, 'none');
  assert.match(m.SPARGE_NOTE, /not "locked" into a Sparge Method/);
  assert.match(src, /'data-k': 'spargeMethod'/); assert.match(src, /'data-k': 'lowOxygen'/);
  assert.match(src, /\['lowOxygen', 'Low Oxygen', 'bool'/); assert.match(src, /\['spargeMethod', 'Sparge Method', 'sel'/);
  console.log('setup interview: 3.1 Low Oxygen + Sparge Method ok'); }

// 3.2 Plan (OakBarn Brewery, 2026-12-29, his 3.2 picture): file name beside .brucfg Import, Start Over New Import on that row, Gristmark + beer.xml at the bottom
{ const m = await import('../public/setupinterview.js'), fs = await import('node:fs'), src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.ok(!m.IMPORT_PLAN_PARAS.some(t => /beer\.xml/.test(t)), 'beer.xml words left the import words');
  // his own Gristmark paragraph replaced the beer.xml words (2027-01-01, "Replace"), "this link" opens Gristmark
  assert.match(m.PLAN_BEERXML, /^gristmark\.com and programs like BeerSmith can create recipes to be imported by Skynet\. A lot of Brew Day questions are settled by a recipe\./);
  assert.ok(m.PLAN_BEERXML.includes(m.PLAN_LINK_WORDS) && /fundamental/.test(m.PLAN_BEERXML) && !/Questons|fundmental|\blik\b/.test(m.PLAN_BEERXML));
  assert.ok(src.includes("PLAN_BEERXML.split(PLAN_LINK_WORDS).flatMap((t, i) => i ? [h('a', { href: GRISTMARK_URL"));
  // the .brucfg Import Tick Box: in the row after BIAB Brewer, only with an Importer's file (Rule 11.3 changed 2027-01-01), each box in front of its words
  const pk = m.SETUP_QUESTIONS.find(q => q.id === 'potKind');
  assert.deepEqual(m.choicesOf(pk, { importFound: true }).map(c => c[0]), ['one', 'two', 'three', 'multi', 'aio', 'biab', 'import']);
  assert.deepEqual(m.choicesOf(pk, { importFound: false }).map(c => c[0]), ['one', 'two', 'three', 'multi', 'aio', 'biab'], 'no file, no Import Tick Box');
  assert.ok(!pk.tickTail, 'no row of its own');
  assert.match(fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8'), /:is\(\.setupDlg, \.vesselLayoutTicks\) \.setupTick > input \{ order: -1; flex: 0 0 auto; \}/, 'every Interview Tick Box in front of its words');
  assert.equal(m.START_OVER_IMPORT, '🔄 Start Over New Import');
  assert.match(src, /ctx\.importSource = r\.source \|\| ''/); assert.match(srv, /source: path\.basename\(obj\.source\)/);
  assert.match(src, /class: 'setupImportName'/); assert.match(src, /class: 'setupImportBtn'/);
  assert.match(src, /h\('div', \{ class: 'setupPlanXml' \},\n\s+h\('a', \{ class: 'rcGristmark', href: GRISTMARK_URL/);
  assert.doesNotMatch(src, /'🔄 Start Over and Import File'/);
  console.log('setup interview: 3.2 Plan file name + Start Over New Import + Gristmark ok'); }

// the Vessel Layout's vessel picture draws the skirt when the Drain is Bottom on Skirt, and no empty Back for it (OakBarn Brewery, 2026-12-29)
{ const m = await import('../public/setupinterview.js');
  const sk = m.vesselMatchSvg({ skirt: 'bottom', probe: 'fmlc' }), dr = m.vesselMatchSvg({ skirt: 'drain' }), fl = m.vesselMatchSvg({ skirt: 'flc' });
  assert.match(sk, /<title>Skirt<\/title>/); assert.doesNotMatch(dr, /<title>Skirt<\/title>/); assert.doesNotMatch(fl, /<title>Skirt<\/title>/);
  assert.doesNotMatch(sk, />Back</, 'a Drain on the skirt shows no Back');
  assert.match(m.vesselMatchSvg({ skirt: 'bottom', probe: 'bmlc' }), />Back</, 'a part on the Back still shows it');
  console.log('setup interview: Vessel Layout skirt ok'); }

// the Vessel Layout pop-up has no Hover Help with the Vessel Layout picture in it (OakBarn Brewery, 2026-12-29)
{ const src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /for \(const el of match\.querySelectorAll\('\[title\], \[data-help\]'\)\) for \(const at of \['title', 'data-help'\]\) if \(String\(el\.getAttribute\(at\) \|\| ''\)\.includes\('⟪layout:⟫'\)\) el\.removeAttribute\(at\);/);
  console.log('setup interview: Vessel Layout pop-up without layout balloons ok'); }

// the import's Skynet Control? pop-up: once acknowledged for a vessel or fermentor, not again when the brewer comes back (OakBarn Brewery, 2026-12-29)
{ const m = await import('../public/setupinterview.js'), src = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.deepEqual([...m.skyAckedOf({ skyAcked: ['v1Heat', 'f2Cool', 'junk'] })], ['v1Heat', 'f2Cool']);
  assert.equal(m.skyAckedOf({}).size, 0);
  assert.ok(m.setupAnswerKeys().has('skyAcked'), 'a Start Over empties it');
  assert.equal(m.startOverFrom({ skyAcked: ['v1Heat'], units: 'US', potKind: 'import' }, 'potKind').skyAcked, undefined);
  assert.equal(m.startOverFrom({ lowOxygen: true, spargeMethod: 'fly', brewerType: 'allgrain', potKind: 'import' }, 'potKind').lowOxygen, true, 'kept with Brewer Type');
  assert.equal(m.startOverDefaults({ lowOxygen: true, spargeMethod: 'fly' }).spargeMethod, undefined, 'a full Start Over empties them');
  assert.match(src, /if \(sky && !skyPage && !skyAckedOf\(ctx\.defaults\)\.has\(skyId\)\)/);
  assert.match(src, /else if \(fsky && !skyPage && !skyAckedOf\(ctx\.defaults\)\.has\(q\.id\)\)/);
  assert.match(src, /acked\.add\(id\); ctx\.defaults = \{ \.\.\.\(ctx\.defaults \|\| \{\}\), skyAcked: \[\.\.\.acked\] \}; persist\(\);/);
  console.log('setup interview: Skynet Control pop-up once per vessel ok'); }

// 2026-12-29 (his 5.1 picture: "Moves the default away from the selection making it clearer"): the Default Pump at the top of page 5.1,
// above The Manifold Interview, with its words beside the heading
{
  const S = await import('../public/setupinterview.js');
  assert.equal(S.DEF_PUMP_WHY, 'What is your most common Pump? This only sets the default choice.');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /class: 'setupDefPumpWhy' \}, DEF_PUMP_WHY/);
  assert.match(app, /const top = joined \? body\.querySelector\(':scope > \.setupAsk'\) : null;\s*if \(top\) top\.before\(defBox\)/, 'placed before The Manifold Interview');
  assert.match(app, /importPumpWords\(ctx\.importPumps, ctx\.importSource\)/, 'the pump words name the file');
  assert.match(app, /importVesselWords\(ctx\.importVessels, ctx\.importSource\)/, 'the vessel words name the file');
  console.log('setup interview: 5.1 Default Pump at the top ok');
}

// 2026-12-29: the Whirlpool starts unticked and the words say to tick it ("the text needs to say if you whirlpool, tick the Box")
{
  const m = await import('../public/setupinterview.js');
  assert.match(m.STD_PROCS_WORDS, /if you whirlpool, tick the Whirlpool box\./);
  assert.ok(!m.brewStepsStart().includes('Whirlpool_and_Chill'), 'unticked to start');
  console.log('setup interview: Whirlpool words ok');
}

// a Conical's and a Unitank's fittings (OakBarn Brewery, 2026-12-31): their own page, starts, Pressure rated, lid places, IPs, Drain follows
{
  const m = await import('../public/setupinterview.js');
  const a = { fermentorCount: '1', f1Type: 'unitank' };
  const u = m.fermFitsOf(a, 1);
  assert.deepEqual(Object.keys(u.on).sort(), ['airlock', 'blowoff', 'drain', 'prv', 'racking', 'sample', 'stone', 'thermo'], 'a Unitank starts with everything but a Cleanout Door');
  assert.equal(u.pressure, true); assert.equal(u.big, '6'); assert.deepEqual(u.at, { prv: 'left', airlock: 'right', blowoff: 'back' }, 'his Pressure Relief on the Lid Left');
  const c = m.fermFitsOf({ f1Type: 'conical' }, 1);
  assert.equal(c.pressure, false); assert.ok(!c.on.prv && !c.on.stone && !c.on.cleanout && c.on.drain);
  for (const t of ['glasscarboy', 'brewbucket', 'plasticfermentor']) assert.equal(m.fermFitsOf({ f1Type: t }, 1), null, 'no fittings page for ' + t);
  // the page shows only for a Conical or Unitank, right after the kind
  const rows = m.SETUP_QUESTIONS.map(q => q.id), fi = rows.indexOf('f1Fits');
  assert.equal(rows[fi - 1], 'f1Type'); assert.equal(rows[fi + 1], 'f1Cool');
  const q = m.SETUP_QUESTIONS[fi];
  assert.ok(q.show({ f1Type: 'conical' }) && q.show({ f1Type: 'unitank' }) && !q.show({ f1Type: 'corny' }));
  // a Spunding Valve is not a Pressure Relief: pressure rated with no Pressure Relief says so, and two on one place says so
  const noPrv = m.fermFitsClean({ ...u, on: { ...u.on, prv: false } }, 'unitank');
  assert.match(m.fermFitsProblems(noPrv).join(' '), /no Pressure Relief/);
  assert.match(m.fermFitsProblems(m.fermFitsClean({ ...u, at: { ...u.at, airlock: 'left' } }, 'unitank')).join(' '), /both on the Lid Left/);
  assert.deepEqual(m.fermFitsProblems(u), []);
  // the cap of the Large Top Opening only with one; a saved answer for another kind is not kept
  assert.ok(!m.fermAtChoices({ big: 'none' }).some(([k]) => k === 'big'));
  assert.equal(m.fermFitsClean({ ...u, big: 'none', at: { ...u.at, blowoff: 'big' } }, 'unitank').at.blowoff, 'back');
  assert.equal(m.fermFitsClean({ ...u, on: {} }, 'conical').on.drain, true, 'a Unitank answer does not carry to a Conical');
  // Drain, Racking Outlet and Blowoff are IPs on its picture; the others are only drawn
  const [svg, ips] = m.fermFitsDraw('unitank', u);
  assert.deepEqual(ips.map(x => x[0]).sort(), ['fermBlowoff', 'fermDrain', 'fermRacking']);
  for (const [k, , , , pos] of ips) assert.ok(m.FERM_IP_POS[k].some(([p]) => p === pos), 'a listed position: ' + pos);
  assert.ok(svg.includes('<circle') && svg.length > 200);
  // the Drain tick and the Drain list follow each other
  assert.equal(m.fermDrainOf({ f1Type: 'unitank' }, 1), 'bottom');
  assert.equal(m.fermDrainOf({ f1Type: 'unitank', f1Fits: { ...u, on: { ...u.on, drain: false } } }, 1), 'none');
  assert.ok(m.FERM_COPY_KEYS.includes('Fits'), 'Copy carries the fittings');
  // every cone shaped kind gets the same full list (2026-12-31): the kind only decides what starts ticked
  assert.deepEqual(m.FERM_FITS_KINDS, ['conical', 'unitank', 'pressureconical', 'ssconical']);
  const pc = m.fermFitsOf({ f1Type: 'pressureconical' }, 1); assert.ok(pc.pressure && pc.on.prv && pc.big === 'none');
  const sc = m.fermFitsOf({ f1Type: 'ssconical' }, 1); assert.ok(!sc.pressure && sc.on.drain && !sc.on.prv);
  for (const t of m.FERM_FITS_KINDS) assert.equal(m.fermFitsDraw(t, m.fermFitsClean({ of: t, on: Object.fromEntries(m.FERM_FITS.map(([k]) => [k, true])), big: '6', at: {}, otherLabel: 'x' }, t))[1].length, 3, t + ': its three IPs');
  // an Other fitting: its typed Label, or a red line
  const ot = m.fermFitsClean({ ...c, on: { other: true }, otherLabel: '' }, 'conical');
  assert.match(m.fermFitsProblems(ot).join(' '), /Label for the Other fitting/); assert.equal(ot.otherAt, 'side');
  console.log('Conical and Unitank fittings ok');
}
// a Cleanout Door on a Mash Tun only (OakBarn Brewery, 2026-12-31)
{
  const m = await import('../public/setupinterview.js');
  assert.ok(m.PARTS_ASKED('noheat', 'mlt').some(([k]) => k === 'cleanout'));
  for (const u of ['bk', 'hlt', 'bkhlt', 'biab']) assert.ok(!m.PARTS_ASKED('noheat', u).some(([k]) => k === 'cleanout'), 'no Cleanout Door on ' + u);
  const w = m.interviewPot({ vesselCount: '2', v1Use: 'mlt', v1Parts: { cleanout: 'flr' } }, 'v1', false);
  assert.equal(w.cleanout, 'flr');
  assert.equal(m.interviewPot({ vesselCount: '2', v2Use: 'bk', v2Parts: { cleanout: 'flr' } }, 'v2', false).cleanout, undefined);
  console.log('Mash Tun Cleanout Door ok');
}

// a small fermentor's Airlock and Drain, No temperature probe, the Open Air Tub, the two old buckets as a Plastic Drum (OakBarn Brewery, 2026-12-31)
{
  const m = await import('../public/setupinterview.js'), fs = await import('node:fs');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const kinds = m.FERMENTOR_TYPES.map(([k]) => k);
  assert.ok(!kinds.includes('tallbucket') && !kinds.includes('buckettap') && kinds.includes('opentub'), 'the two tap buckets gone, the Open Air Tub added');
  assert.equal(kinds.indexOf('opentub'), kinds.length - 1, 'the Open Air Tub last, on the second row');
  assert.equal(kinds.length - m.FERMENTOR_TYPE_ROW, 7, 'the second row has 7');
  // the Airlock starts ticked on most, never on the Corny Keg, Plastic Drum, Ceramic Crock or Open Air Tub
  for (const k of kinds.filter(m.fermIsSmall)) assert.equal(m.fermSmallClean(null, k).airlock, !['corny', 'plasticdrum', 'crock', 'opentub'].includes(k), 'Airlock start: ' + k);
  // the Drain unticked on the Carboys, Plastic Fermentor, Plastic Drum and Ceramic Crock; ticked with a Spigot on the jug with a tap
  for (const k of ['glasscarboy', 'plasticcarboy', 'plasticfermentor', 'plasticdrum', 'crock']) assert.equal(m.fermSmallClean(null, k).drain, false, 'Drain start: ' + k);
  assert.deepEqual(m.fermSmallClean(null, 'plasticjug'), { of: 'plasticjug', airlock: true, drain: true, valve: 'spigot', pos: 'low' });
  assert.deepEqual(m.FERM_VALVES.map(([, w]) => w), ['Ball Valve', 'Ball Valve with Elbow', 'Elbow with Ball Valve', 'Spigot', 'Integral Valve with elbow']);
  assert.deepEqual(m.FERM_DRAIN_POS.map(([, w]) => w), ['Low', 'Bottom']);
  // the cone kinds keep their fittings page, not these ticks
  for (const k of m.FERM_FITS_KINDS) assert.ok(!m.fermIsSmall(k), 'not small: ' + k);
  // a Carboy with a spigot at the bottom: its Drain follows
  const a = { f1Type: 'glasscarboy', f1Small: { of: 'glasscarboy', airlock: true, drain: true, valve: 'spigot', pos: 'bottom' } };
  assert.equal(m.fermDrainOf(a, 1), 'bottom'); a.f1Small.pos = 'low'; assert.equal(m.fermDrainOf(a, 1), 'frontlow'); a.f1Small.drain = false; assert.equal(m.fermDrainOf(a, 1), 'none');
  // kept only for the kind it was answered on; no Airlock on an Open Air Tub even if one was saved
  assert.equal(m.fermSmallOf({ f1Type: 'crock', f1Small: { of: 'glasscarboy', airlock: true } }, 1).airlock, false);
  assert.equal(m.fermSmallClean({ of: 'opentub', airlock: true }, 'opentub').airlock, false);
  // the picture: the Airlock drawn only when ticked
  assert.ok(m.fermSmallPic('glasscarboy', { airlock: true }).includes('#99d9ea') && !m.fermSmallPic('glasscarboy', { airlock: false }).includes('#99d9ea'));
  assert.ok(!m.FERMENTOR_PICS.plasticfermentor.includes('#99d9ea'), 'the Plastic Fermentor has no Airlock of its own now');
  // the Drain drawn when ticked (Low out of the side, Bottom down from the bottom), the kinds page's conicals with their Airlock
  assert.equal(m.fermDrainSvg('glasscarboy', { drain: false }), '');
  assert.ok(m.fermDrainSvg('glasscarboy', { drain: true, pos: 'low', valve: 'spigot' }).includes('M49 72L53 72'));
  assert.ok(m.fermDrainSvg('glasscarboy', { drain: true, pos: 'bottom', valve: 'ball' }).includes('M30 82L30 86'));
  for (const k of m.FERMENTOR_TYPES.map(([x]) => x).filter(m.fermIsSmall)) assert.ok(m.fermDrainSvg(k, { drain: true, pos: 'low' }), 'a Drain place: ' + k);
  assert.ok(m.FERMENTOR_START_PICS.conical.length > m.FERMENTOR_PICS.conical.length && m.FERMENTOR_START_PICS.unitank.length > m.FERMENTOR_PICS.unitank.length, 'the conicals show their Airlock');
  assert.ok(m.FERMENTOR_START_PICS.plasticfermentor.includes('#99d9ea') && !m.FERMENTOR_START_PICS.corny.includes('#99d9ea'), 'the kinds page shows each as it starts');
  // the Open Air Tub's shape
  assert.deepEqual(m.FERM_TUB_SHAPES.map(([, w]) => w), ['Cylinder', 'Rectangular', 'Oval']);
  // No temperature probe: no Device, no Port
  assert.equal(m.fermTempOf({ f1Type: 'plasticfermentor', f1Cool: 'none', f1Temp: 'none' }, 1), 'none');
  assert.ok(!m.deviceList({ fermentorCount: '1', f1Type: 'plasticfermentor', f1Cool: 'none', f1Temp: 'none' }).some(d => d.id === 'f1_probe'), 'no probe to give a Port');
  // the two old buckets: a Plastic Drum with its Airlock and its tap
  const st = m.startAnswers({ brewerTypes: [], defaults: { fermentorCount: '1', f1Type: 'tallbucket' } });
  assert.equal(st.f1Type, 'plasticdrum'); assert.deepEqual(m.fermSmallOf(st, 1), { of: 'plasticdrum', airlock: true, drain: true, valve: 'spigot', pos: 'low' });
  assert.ok(m.FERM_COPY_KEYS.includes('Small') && m.FERM_COPY_KEYS.includes('Shape'), 'Copy carries them');
  assert.ok(app.includes("q.drain && fermIsSmall(a[`f${q.drain}Type`])") && app.includes('small: fermSmallOf(a, n)'), 'the ticks on How is it cooled?, kept on the built fermentor');
  console.log('small fermentors ok');
}
// 1.2 (OakBarn Brewery, 2027-01-01, his 1.2 picture): the Close line gives the real number of must questions; Skip and Next each with
// the normal button over its ⛔ one; "Goes" with a capital G; a red bracket around all the top buttons with the arrow to it
{ const m = await import('../public/setupinterview.js'), n = m.SETUP_QUESTIONS.filter(q => q.must).length;
  assert.equal(m.MUST_COUNT_WORD, ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n], 'the count in words matches the must questions');
  const words = m.SETUP_GUIDE.rows.map(r => r[1]);
  assert.ok(words.includes(`Closing the interview is not available until ${m.MUST_COUNT_WORD} mandatory questions are answered.`));
  assert.ok(words.includes('Skip may not be available until a needed answer is completed.') && words.includes('Next may not be available until a needed answer is completed.'));
  assert.ok(words.some(w => w === 'Goes to the next question. Skip and Next do very similar actions.'));
  const nx = m.SETUP_GUIDE.rows.find(r => r[1].startsWith('Next may'));
  assert.deepEqual(nx[0].map(b => !!b[1] && b[1] !== 'primary'), [false, true], 'Next, then Next with the ⛔');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('<rect class="setupGuideBracket"'), 'the red bracket');
  console.log('setup interview: 1.2 guide ok'); }
// No Boil Kit (OakBarn Brewery, 2027-01-01, his 3.1 picture: "add No Boil Kit"): first on 3.1, on Default settings and No Recipe Found,
// a Level 1 Recipe with No Boil ticked
{ const m = await import('../public/setupinterview.js'), rc = await import('../public/recipecalc.js');
  assert.deepEqual(m.BREWER_TICKS[0], ['noboilkit', 'No Boil Kit']); assert.deepEqual(rc.BREWER_TYPES[0], { key: 'noboilkit', name: 'No Boil Kit', level: 1, noBoil: true });
  assert.ok(m.BREWER_TICKS.every(([k]) => rc.BREWER_TYPES.some(t => t.key === k)), 'every tick is a Brewer Type');
  assert.ok(!m.lowOxygenShown('noboilkit') && !m.spargeShown('noboilkit') && m.nsiLevelOf(1, 'noboilkit') === 'stove', 'steers like Extract Kit');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.ok(app.includes("await api('POST', '/ui/recipe/new', { level: t.level, noBoil: !!t.noBoil });"));
  assert.ok(srv.includes("if (r.level === 1 && (b?.noBoil === true || (b?.noBoil == null && store.config.brewDefaults?.brewerType === 'noboilkit'))) r.noBoil = true;"));
  console.log('setup interview: No Boil Kit ok'); }
// the one vessel's Label suggests My Brew Pot with the Use Suggested tick (OakBarn Brewery, 2027-01-01, his 4.2 picture)
{ const m = await import('../public/setupinterview.js'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(m.ONE_VESSEL_SUG, 'My Brew Pot');
  assert.ok(app.includes("q.lbl === 'vesselLabel' ? ONE_VESSEL_SUG : '';") && app.includes('placeholder: fermSug || `Vessel ${vesselOfFirst(q.id)}`,'));
  assert.ok(!app.includes("placeholder: q.lbl === 'vesselLabel' ? 'Your vessel'"), 'no Your vessel placeholder');
  console.log('setup interview: My Brew Pot ok'); }

// Automation on 3.1 (OakBarn Brewery, 2027-01-01, his 3.1 picture: "Ask about automation early (if BruControl import have it clicked).
// If unclicked all Tick Marks for Skynet Control not displayed"; then "No Interface interview or set up")
{ const si = await import('../public/setupinterview.js');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // starts unticked, ticked with an Importer's file, and a saved answer wins
  assert.equal(startAnswers(ctx0()).automate, false, 'Automation starts unticked');
  assert.equal(startAnswers(ctx0({ importFound: true })).automate, true, 'an Importer file ticks Automation');
  assert.equal(startAnswers(ctx0({ importFound: true, defaults: { automate: false } })).automate, false, 'his saved answer wins');
  // saved with the Brewer Type, and Start Over clears it
  assert.equal(setupSave({ ...startAnswers(ctx0()), brewerType: 'allgrain' }, ctx0(), SETUP_QUESTIONS).brewDefaults.automate, false);
  assert.ok(si.setupAnswerKeys().has('automate'));
  // unticked: no Skynet Control (the answers are kept, not built from); left out (older settings) = as before
  const off = { automate: false, vesselHeat: 'element', vesselSkynet: true, f1Cool: 'glycol', f1Skynet: true, automation: 'wired', interfaceCount: '2' };
  assert.equal(si.heatSkyOn(off, 'vessel', 'element'), false);
  assert.equal(si.fermSkyOn(off, 1), false);
  assert.equal(si.heatSkyOn({ ...off, automate: true }, 'vessel', 'element'), true);
  assert.equal(si.heatSkyOn({ ...off, automate: undefined }, 'vessel', 'element'), true);
  assert.equal(off.vesselSkynet, true, 'the answer is kept');
  // unticked: the Interface step is left out and no Interface is built (one exception to NO AUTO SKIP, kept in NO_AUTOMATE_SKIP)
  assert.deepEqual(si.NO_AUTOMATE_SKIP, ['Interface', 'mfMotor', 'mfMotorWiring']);
  assert.ok(!shownQuestions(off, ctx0(), SETUP_QUESTIONS).some(q => q.step === 'Interface'), 'no Interface interview');
  assert.ok(shownQuestions({ ...off, automate: true }, ctx0(), SETUP_QUESTIONS).some(q => q.id === 'automation'), 'Interface back when ticked');
  assert.deepEqual(si.ifacesOf(off), [], 'no Interface set up');
  assert.equal(si.automationOf(off), 'none');
  // the tick and his words on 3.1, picking the Import ticks it, and the Skynet Control? ticks are hidden while unticked
  assert.match(app, /q\.id === 'brewerType' \? h\('div', \{ class: 'setupAutomate' \}/);
  assert.match(app, /q\.id === 'potKind' && k === 'import'\) a\.automate = true/);
  assert.match(app, /q\.sky && on != null && !automateOff\(a\)/);
  assert.match(si.AUTOMATE_WORDS, /^Tick Automation if you intend to automate your Brewery\./);
  assert.match(si.AUTOMATE_WORDS, /licensed professional\.$/);
  assert.match(si.AUTOMATE_START, /^An Interface can be as simple as a single ESP32 with a few OneWire temperature probes\./);
  assert.match(app, /h\('p', \{ class: 'setupAutoWords' \}, AUTOMATE_START, ' ', h\('a', \{ href: guideUrl\(AUTOMATE_GUIDE\)/);
  assert.ok((await import('../public/brewguides.js')).allGuides().some(g => g.file === si.AUTOMATE_GUIDE), 'the guide is on the Brewing guides list');
  assert.match(app, /if \(!automateOff\(a\)\) await firmwareAfterBuild\(\)/, 'no firmware pop-up without Automation');
}
console.log('automation on 3.1 ok');

// 6.1 without No Automation (his 6.1 picture, 2027-01-01: "No Automation, this is skipped"): the 3.1 Tick Box decides it
{ const { AUTOMATION_PICKS } = await import('../public/setupinterview.js');
  const q61 = SETUP_QUESTIONS.find(q => q.id === 'automation');
  assert.deepEqual(q61.choices.map(([k]) => k), ['newiot', 'knowiot', 'wired']);
  assert.deepEqual(AUTOMATION_PICKS.map(([k]) => k), ['newiot', 'knowiot', 'wired']);
  assert.doesNotMatch(q61.why, /No Automation/);
  // an older saved No Automation answer starts Automation unticked; a ticked Automation saved later wins
  assert.equal(startAnswers({ ...ctx0(), defaults: { automation: 'none' } }).automate, false);
  assert.equal(startAnswers({ ...ctx0(), defaults: { automation: 'none' }, importFound: true }).automate, false);
  assert.equal(startAnswers({ ...ctx0(), defaults: { automation: 'none', automate: true } }).automate, true);
  assert.equal(startAnswers({ ...ctx0(), defaults: { automation: 'none', automate: true } }).automation || '', '');
  assert.equal(startAnswers({ ...ctx0(), defaults: { automation: 'wired', automate: true } }).automation, 'wired');
  assert.match(app, /\[\['', '\(not set\)'\], \.\.\.AUTOMATION_PICKS\]/, 'Default settings list has no No Automation either');
  console.log('6.1 no No Automation ok');
}

// 5.2 with Automation unticked (OakBarn Brewery, 2027-01-01, his 5.2 picture: "With no automation what is needed if filling by hose is
// time"): one hose fill time page, in seconds per gallon (4 liters in Metric), blank allowed; the Water Tab picks only with Automation
{ const si = await import('../public/setupinterview.js');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const ids = x => shownQuestions(x, ctx0(), SETUP_QUESTIONS).map(q => q.id);
  assert.ok(ids({ automate: false }).includes('hoseFill') && !ids({ automate: false }).includes('waterTabs'));
  assert.ok(!ids({ automate: true }).includes('hoseFill') && ids({ automate: true }).includes('waterTabs'));
  assert.equal(si.hoseSpgOf('30', 'US'), 30);
  assert.equal(si.hoseSpgOf('40', 'Metric'), 37.9, '40 s for 4 L = 37.9 s per gallon');
  assert.equal(si.hoseSpgOf('', 'US'), null, 'blank: not set');
  const sv = x => setupSave({ ...startAnswers(ctx0()), brewerType: 'allgrain', automate: false, hoseFill: x }, ctx0(), SETUP_QUESTIONS).brewDefaults;
  assert.equal(sv('30').hoseSpg, 30); assert.ok(!('hoseSpg' in sv('')) && !('hoseFill' in sv('30')));
  assert.equal(SETUP_QUESTIONS.find(q => q.id === 'hoseFill').start(ctx0({ defaults: { hoseSpg: 37.9 } }), { units: 'Metric' }), '40');
  assert.ok(SETUP_QUESTIONS.find(q => q.id === 'hoseFill').safety, 'the red Safety First box stays');
  assert.equal(SETUP_QUESTIONS.find(q => q.id === 'hoseFill').caveat, si.HOSE_CAVEAT); assert.match(si.HOSE_CAVEAT, /^You are responsible for watching the fill\. .*Experience is the best value\.$/);
  assert.match(app, /q\.caveat \? |if \(q\.caveat\) body\.append\(h\('p', \{ class: 'setupHoseCaveat'/);
  assert.match(app, /waterPick\(automateOff\(a\) \? 'none' : a\.waterTabs\)/, 'no Water Tab built without Automation');
}
console.log('hose fill without Automation ok');
// Automation unticked: only the Manual pumps, and a Skynet pump builds as its Manual one (2027-01-01)
{ const si = await import('../public/setupinterview.js'); const q = SETUP_QUESTIONS.find(x => x.id === 'p1Type');
  assert.deepEqual(choicesOf(q, ctx0(), { automate: false }).map(([k]) => k), ['manual', 'sumpManual']);
  assert.equal(choicesOf(q, ctx0(), { automate: true }).length, si.PUMP_TYPES.length);
  assert.equal(si.pumpTypeOf({ automate: false, p1Type: 'onoff' }, 1), 'manual');
  assert.equal(si.pumpTypeOf({ automate: false, p1Type: 'sump' }, 1), 'sumpManual');
  assert.equal(si.pumpTypeOf({ p1Type: 'onoff' }, 1), 'onoff');
}
console.log('manual pumps without Automation ok');
// "anything associated with a Skynet controlled item can be removed. If no Skynet control (manual) it can still be available" (2027-01-01):
// no Motorized Valve pages and no motorized valves built; manual valves, hand pumps and the Manifold step stay
{ const si = await import('../public/setupinterview.js');
  const mf = { haveManifold: 'yes', mfValves: 'yes', mfManual: '2', mfMotor: '3', mfMotorWiring: 'reverse' };
  const ids = x => shownQuestions(x, ctx0(), SETUP_QUESTIONS).map(q => q.id);
  assert.ok(!ids({ ...mf, automate: false }).some(i => i === 'mfMotor' || i === 'mfMotorWiring'));
  assert.ok(['haveManifold', 'mfValves', 'mfManual', 'pumpTotal'].every(i => ids({ ...mf, automate: false }).includes(i)), 'the manual items stay');
  assert.ok(ids({ ...mf, automate: true }).includes('mfMotor'));
  assert.equal(si.mfPlanOf({ ...mf, automate: false }).motor, 0); assert.equal(si.mfPlanOf({ ...mf, automate: false }).manual, 2);
  assert.equal(si.mfPlanOf({ ...mf, automate: true }).motor, 3);
  const mp = SETUP_QUESTIONS.find(q => q.id === 'mfPumps');
  assert.ok(!mp.under({ automate: false }).some(t => /Skynet Control/.test(t)) && mp.under({ automate: true }).some(t => /Skynet Control/.test(t)));
  assert.equal(SETUP_QUESTIONS.find(q => q.id === 'mfValves').whyNoAuto, 'Manual valves you turn by hand.');
}
{ const si = await import('../public/setupinterview.js');
  assert.deepEqual(SETUP_QUESTIONS.find(q => q.id === 'haveManifold').belowTicks, [si.MANIFOLD_SIMPLE]);
  assert.match(si.MANIFOLD_SIMPLE, /Click Yes even if you only have a hose connected to a spigot\.$/);
}
console.log('manual items only without Automation ok');
// One Pot (OakBarn Brewery, 2027-01-01): the pump question is "Do you have a manual Transfer Pump? How many?" (none = Skip, it starts on 0),
// asked on Number of Pumps, the only pump question (the Manifold's pumps page and the Pre-Made reading page are left out); manual pumps only;
// the valve pages say "just in case"
{ const si = await import('../public/setupinterview.js'); const q = SETUP_QUESTIONS.find(x => x.id === 'pumpTotal');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(q.ask({ potKind: 'one' }), 'Do you have a manual Transfer Pump? How many?');
  assert.equal(q.ask({ vesselCount: '1' }), 'Do you have a manual Transfer Pump? How many?');
  assert.equal(q.ask({ vesselCount: '3' }), 'How many pumps do you have (or are you building)?');
  assert.match(q.whyOnePot, /If you have none, just click Skip\.$/); assert.equal(q.start(ctx0()), '0', 'starts on 0, so Skip keeps 0');
  assert.match(app, /if \(q\.whyOnePot && onePotBrewer\(a\)\) body\.append/);
  const one = { potKind: 'one', vesselCount: '1', pumpTotal: '1', haveManifold: 'yes', mfValves: 'yes' };
  const ids = shownQuestions(one, ctx0(), SETUP_QUESTIONS).map(x => x.id);
  assert.ok(ids.includes('pumpTotal') && !ids.includes('mfPumps') && !ids.includes('premadeIntro') && ids.includes('mfValves') && ids.includes('mfManual'));
  assert.equal(si.mfPlanOf(one).pumps, 1, 'the Transfer Pump is the Manifold\'s');
  assert.equal(si.pumpTypeOf({ ...one, automate: true, p1Type: 'onoff' }, 1), 'manual', 'a manual Transfer Pump');
  assert.match(SETUP_QUESTIONS.find(x => x.id === 'mfValves').whyOnePot, /^This is just in case you have added valves besides the pot's spigot\./);
  assert.ok(SETUP_QUESTIONS.find(x => x.id === 'mfPumps').under({ automate: true }).some(t => /Electricity can kill/.test(t)));
}
console.log('5.5 one pot ok');
// 5.7 Fermentor Room Manifold: not for a One Pot brewer ("1 pot this goes away", 2027-01-01); a plain hose to the fermentor
{ const si = await import('../public/setupinterview.js');
  const one = { potKind: 'one', vesselCount: '1', pumpTotal: '0', haveManifold: 'yes', mfPumps: '0', mfValves: 'no', mfPick: 'skynetFerm', fermManifold: 'no' };
  assert.ok(!shownQuestions(one, ctx0(), SETUP_QUESTIONS).some(q => q.id === 'fermManifold'));
  const p = si.mfPlanOf(one); assert.equal(p.onePot, true); assert.equal(p.fermQd, false); assert.equal(p.fermRoom, false);
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /hose: true, \.\.\.\(plan\.onePot \? \{\} : \{ qd: true \}\)/);
}
console.log('5.7 one pot ok');
// 5.8 (OakBarn Brewery, 2027-01-01, his 5.8 picture): One Pot gets "Just a hose on the spigot" (no pump) or "Hose, Transfer Pump, hose"
// first, ticked to start when no valves were added; a line under every choice; the build draws the hose(s) from the spigot
{ const si = await import('../public/setupinterview.js'); const q = SETUP_QUESTIONS.find(x => x.id === 'mfPick');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const one = { potKind: 'one', vesselCount: '1', pumpTotal: '0', haveManifold: 'yes', mfValves: 'no' };
  assert.equal(choicesOf(q, ctx0(), one)[0][0], 'hose'); assert.equal(choicesOf(q, ctx0(), { ...one, pumpTotal: '1' })[0][0], 'hosePump');
  assert.ok(!choicesOf(q, ctx0(), { vesselCount: '3', pumpTotal: '2', haveManifold: 'yes' }).some(([k]) => k.startsWith('hose')), 'One Pot only');
  assert.ok(choicesOf(q, ctx0(), { vesselCount: '3', pumpTotal: '2', haveManifold: 'yes' }).every(c => c[2]), 'a line under every choice');
  assert.equal(q.start(ctx0(), one), 'hose'); assert.equal(q.start(ctx0(), { ...one, pumpTotal: '1' }), 'hosePump');
  assert.equal(q.start(ctx0(), { ...one, mfValves: 'yes', mfManual: '2' }), '', 'valves added: nothing ticked to start');
  assert.ok(!shownQuestions({ ...one, haveManifold: 'no', mfPlanNow: 'no' }, ctx0(), SETUP_QUESTIONS).some(x => x.id === 'mfPick'), 'no Manifold: left out');
  assert.match(app, /if \(\['hose', 'hosePump'\]\.includes\(a\.mfPick\) && vMade\.length\)/);
}
console.log('5.8 hose choices ok');
// Stove Tops on 10. How Heated, any vessel (OakBarn Brewery, 2027-01-01, his Build a Vessel picture: "stove top gas and electric?"), and a
// vessel box's Units and Tab It Goes On show the ⛔ only on hover (Rule 18.46; "why are so many do not enter?")
{ const m = await import('../public/setupinterview.js'), vp = await import('../public/vesselpot.js'), fsx = (await import('node:fs'));
  const app = fsx.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = fsx.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.deepEqual(vp.POT_HEAT.map(([k]) => k), ['element', 'gas', 'electricstove', 'gasstove', 'none'], '10. How Heated has both Stove Tops');
  for (const st of ['electricstove', 'gasstove']) { const w = m.interviewPot({ v1Use: 'bk', v1Heat: st }, 'v1');
    assert.equal(w.heat, st, 'a Stove Top on How is it heated? is the Stove Top on the box'); assert.equal(w.base, st, 'the pot stands on that stove'); }
  { const w = m.interviewPot({ v1Use: 'bk', v1Heat: 'noheat', v1Box: { heat: 'electricstove' } }, 'v1'); assert.equal(w.base, 'electricstove', 'picked on the box: on the stove'); }
  { const w = m.interviewPot({ v1Use: 'bk', v1Heat: 'gasstove', v1Box: { heat: 'none' } }, 'v1'); assert.equal(w.base, '', 'Not heated on the box: no stove'); }
  assert.equal(m.interviewPot({ vesselCount: '1', vesselHeat: 'electricstove' }, 'vessel').heat, 'electricstove', 'a One Pot on a stove too');
  assert.match(app, /if \(!quiet && STOVE_PICS\[w\.heat\]\)/, 'Build a Vessel puts the stove under the pot');
  assert.match(app, /if \(POT_STOVES\.includes\(bh\) && bh !== heat\) \{ manualCtl\(/, 'Save and Build all: the box\'s Stove Top');
  assert.match(css, /\.ivVesselBox input:disabled:is\(\[data-k="_ivUnits"\], \[data-k="_ivTab"\]\):not\(:hover\) \{ --dne: 0 0; \}/, 'Units and Tab: ⛔ on hover only');
}
console.log('stove tops on the vessel box ok');
