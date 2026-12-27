// How is Vessel n heated? follows Used for (OakBarn Brewery, 2026-12-27: "If a vessel is chosen as an All in One then its heat is a moot
// question, and if a vessel is something else, its heating method cannot be All In One")
import assert from 'node:assert';
import fs from 'node:fs';
import { SETUP_QUESTIONS, choicesOf, heatChoicesOf, MULTI_HEATS, shownQuestions, heatSkyOn, ONE_HEATS, AIO_POP, processFieldsOf } from '../public/setupinterview.js';
const q = SETUP_QUESTIONS.find(x => x.id === 'v2Heat'); assert.ok(q);
const keys = a => choicesOf(q, {}, a).map(([k]) => k);
assert.deepStrictEqual(keys({ v2Use: 'aio' }), ['aio'], 'an All in One: only All in One (the page is not shown)');
for (const u of ['hlt', 'mlt', 'bk', 'bkhlt', 'other']) assert.ok(!keys({ v2Use: u }).includes('aio'), `${u}: no All in One`);
assert.equal(keys({ v2Use: 'mlt' }).length, MULTI_HEATS.length - 1);
assert.equal(heatChoicesOf(undefined, 'v2'), MULTI_HEATS, 'the words of a saved answer: all of them');
assert.equal(q.start({ defaults: { v2Use: 'aio' } }), 'aio');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /else if \(q\.aioPair && \/Heat\$\/\.test\(q\.id\) && a\[q\.aioPair\] === 'aio'\) \{ e\.target\.checked = true; return; \}/, 'the All in One tick cannot be taken off on the heat page');
// no Skynet Control of an All in One for now ("For now, there can be no control of an all in one"): its heat page is skipped, never run
// from a Port, no Controllable kind for one vessel, and a blue pop-up says how it works with Brew Day ("A manual BIAB and an All in One
// would be the exact same processes")
const shown = a => shownQuestions({ vesselCount: '3', ...a }, { defaults: {} }).map(x => x.id);
assert.ok(!shown({ v2Use: 'aio', v2Heat: 'aio' }).includes('v2Heat'), 'an All in One: no heat page');
assert.ok(shown({ v2Use: 'bk' }).includes('v2Heat'));
assert.equal(heatSkyOn({ v2Skynet: true }, 'v2', 'aio'), false);
assert.ok(!ONE_HEATS.some(([k]) => k === 'aiocontrol') && ONE_HEATS.some(([k]) => k === 'aiomanual'));
assert.equal(SETUP_QUESTIONS.find(x => x.id === 'vesselHeat').onPickPop.aiomanual, AIO_POP);
assert.ok(AIO_POP.lines.some(l => /BIAB/.test(l)) && AIO_POP.lines.some(l => /by hand|yourself/.test(l)));
assert.match(app, /String\(k\) === 'aio' \? \[AIO_POP\]/, 'the pop-up on Used for too');
assert.ok(!app.includes("'Skynet Control? ', h('input', { type: 'checkbox', ...(a[v + 'Skynet']"), 'no Skynet Control? box on an All in One');
console.log('aioheat: heat choices follow Used for');
{ const vh = SETUP_QUESTIONS.find(x => x.id === 'vesselHeat');
  assert.equal(vh.start({ defaults: { vesselHeat: 'aiocontrol' } }), 'aiomanual', 'an earlier Controllable pick comes back as the hand-set All in One');
  assert.equal(vh.start({ defaults: { vesselHeat: 'gasburner' } }), 'gasburner'); }
