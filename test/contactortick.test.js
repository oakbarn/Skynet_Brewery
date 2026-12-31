// The Setup Interview's Contactor or Safety Relay tick (Rule 6.63; OakBarn Brewery, 2026-12-31: "in the set up for each element (and a Rims
// Tube is an Element) if there is a Contactor or Relay Safety in addition to the On/Off of the heater"; "And a Relay can do the same as the
// contactor"). A Tick Box under Skynet Control? on the heat page, never a question of its own; ticked, its own row on the Devices list after
// the heaters; one Contactor may power the heaters of several vessels: node --no-warnings test/contactortick.test.js
import assert from 'node:assert/strict';
import { portNeeds, deviceList, elemProbesResolve, setupSave, startAnswers, SETUP_QUESTIONS, setupAnswerKeys, safetyShows, SAFETY_HEATS } from '../public/setupinterview.js';

const cx = defaults => ({ defaults, boil: null, patron: false, helpLang: null, brewerTypes: [['allgrain', 'All Grain']], brewerTypeDefault: 'allgrain', pipeSizes: [['0.5', '1/2"']], hoseSizes: [['0.5', '1/2"']], helpLangs: [['en', 'English']], batchLDefault: 18.927, mashDefault: 'skynet-single-batch', boilDefault: 'skynet-boil-60' });
const base = { vesselCount: '2', v1Use: 'hlt', v2Use: 'kettle', v1Heat: 'element', v2Heat: 'element', v1Label: 'HLT', v2Label: 'Kettle' };
const keys = a => portNeeds(a, 'v1').map(([k]) => k);
// unticked to start: no row (most breweries have none)
assert.ok(!keys(base).includes('contactor'), 'no Contactor row until ticked');
// ticked: its row right after the heater
{ const k = keys({ ...base, v1Contactor: true }); assert.ok(k.includes('contactor'), 'ticked: its row'); assert.ok(k.indexOf('contactor') > k.indexOf('element'), 'after the heater'); }
assert.deepEqual(portNeeds({ ...base, v1Contactor: true }, 'v1').find(([k]) => k === 'contactor'), ['contactor', 'relay', 'Contactor or Safety Relay']);
// only an electric heat under Skynet Control
assert.ok(!keys({ ...base, v1Contactor: true, v1Skynet: false }).includes('contactor'), 'Manual heat: no row');
assert.ok(!keys({ ...base, v1Heat: 'gasburner', v1Contactor: true }).includes('contactor'), 'a gas burner: no row');
assert.ok(SAFETY_HEATS.includes('element') && SAFETY_HEATS.includes('hotplate') && !SAFETY_HEATS.includes('gasburner'));
assert.equal(safetyShows(base, 'v1', 'element'), true); assert.equal(safetyShows({ ...base, v1Skynet: false }, 'v1', 'element'), false);
// the one vessel too
assert.ok(portNeeds({ vesselCount: '1', vesselHeat: 'element', vesselContactor: true }, 'vessel').some(([k]) => k === 'contactor'), 'one vessel: its row');
// saved and read back (only when ticked)
{ const ctx = cx({}), a = { ...startAnswers(ctx), ...base, v1Contactor: true, v2Contactor: false };
  const out = setupSave(a, ctx);
  assert.equal(out.brewDefaults.v1Contactor, true, 'saved ticked'); assert.ok(!('v2Contactor' in out.brewDefaults), 'unticked not saved');
  assert.equal(startAnswers(cx(out.brewDefaults)).v1Contactor, true, 'read back');
  const off = setupSave({ ...a, v1Heat: 'gasburner' }, ctx); assert.ok(!('v1Contactor' in off.brewDefaults), 'not an electric heat: not kept'); }
assert.ok(setupAnswerKeys(SETUP_QUESTIONS).has('v1Contactor') && setupAnswerKeys(SETUP_QUESTIONS).has('vesselContactor'), 'Start Over clears it');
// the build: each heater names its vessel's Contactor; one Contactor saved on two vessels' rows is one Device
{ const a = { ...base, v1Contactor: true, v2Contactor: true }, list = deviceList(a);
  const C = { name: 'BM_14_DO@Cntctr_Heat~Contactor_Build', device: 'BM', channel: 14, subtype: 'contactor' };
  const devs = { v1_element: { name: 'BM_8_DO@H_Element_HLT~Heater_Build', device: 'BM', channel: 8 }, v2_element: { name: 'BM_9_DO@H_Element_Kettle~Heater_Build', device: 'BM', channel: 9 },
    v1_contactor: structuredClone(C), v2_contactor: structuredClone(C) };
  elemProbesResolve(devs, list);
  assert.equal(devs.v1_element.safetyContactor, C.name); assert.equal(devs.v2_element.safetyContactor, C.name);
  assert.equal(devs.v1_contactor, devs.v2_contactor, 'one Device for both vessels');
  const d2 = { v1_element: { name: 'H1', device: 'BM', channel: 8, safetyContactor: 'old' } }; elemProbesResolve(d2, list);
  assert.ok(!('safetyContactor' in d2.v1_element), 'no Contactor saved: none named'); }
console.log('Contactor tick tests passed');
