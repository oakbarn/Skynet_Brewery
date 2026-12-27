// How is Vessel n heated? follows Used for (OakBarn Brewery, 2026-12-27: "If a vessel is chosen as an All in One then its heat is a moot
// question, and if a vessel is something else, its heating method cannot be All In One")
import assert from 'node:assert';
import fs from 'node:fs';
import { SETUP_QUESTIONS, choicesOf, heatChoicesOf, MULTI_HEATS } from '../public/setupinterview.js';
const q = SETUP_QUESTIONS.find(x => x.id === 'v2Heat'); assert.ok(q);
const keys = a => choicesOf(q, {}, a).map(([k]) => k);
assert.deepStrictEqual(keys({ v2Use: 'aio' }), ['aio'], 'an All in One: only All in One');
for (const u of ['hlt', 'mlt', 'bk', 'bkhlt', 'other', undefined]) assert.ok(!keys({ v2Use: u }).includes('aio'), `${u}: no All in One`);
assert.equal(keys({ v2Use: 'mlt' }).length, MULTI_HEATS.length - 1);
assert.equal(heatChoicesOf(undefined, 'v2'), MULTI_HEATS, 'the words of a saved answer: all of them');
assert.equal(q.start({ defaults: { v2Use: 'aio' } }), 'aio');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /else if \(q\.aioPair && \/Heat\$\/\.test\(q\.id\) && a\[q\.aioPair\] === 'aio'\) \{ e\.target\.checked = true; return; \}/, 'the All in One tick cannot be taken off on the heat page');
console.log('aioheat: heat choices follow Used for');
