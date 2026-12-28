// ⏭ Back to Save and Build after ↩ Choose a different Manifold, and the brewery's picture on 7.1 (OakBarn Brewery, 2026-12-28: "and if
// Choose a different manifold does not need any new answers or changes to an answer?"; his 7.1 picture: "Graphic of Brewery here").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SETUP_QUESTIONS } from '../public/setupinterview.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /mfReturn = shownQuestions\(a, ctx\)\[at\]\?\.id \|\| '';\n\s*a\.mfPick = '';/, '↩ keeps the page it was clicked on');
assert.match(app, /if \(!done && mfReturn && a\.mfPick\)/, '⏭ shows once a Manifold is picked again');
assert.match(app, /miss = l\.findIndex\(\(x, i\) => i > at && i < t && x\.must && !answered\.has\(x\.id\)\)/, 'it stops on a page still missing a Mandatory answer');
assert.match(app, /'⏭ Back to Save and Build' : '⏭ Back to where you were'/);
assert.ok(app.includes("const MF_BACK_TIP = 'Goes straight back to the page you were on."));
assert.ok(fs.readFileSync(new URL('../public/hoverhelp-fr.json', import.meta.url), 'utf8').includes('"Goes straight back to the page you were on.'), 'its French Hover Help');
// the picture: the Manifold page's picture, above Click to proceed
const ba = SETUP_QUESTIONS.find(q => q.id === 'buildAll'), mp = SETUP_QUESTIONS.find(q => q.id === 'mfPick');
const a = { vesselCount: '3', pumpCount: '2', v1Use: 'hlt', v2Use: 'mlt', v3Use: 'bk', mfPick: 'skynet' };
assert.ok(/^<svg /.test(ba.svg(a, {})) && ba.svg(a, {}) === mp.svg(a, {}), 'the same picture as on the Manifold page');
assert.equal(ba.svg({ ...a, mfPick: '' }, {}), '', 'no Manifold picked: no picture');
assert.match(app, /setupSvgPic setupBuildPic/);
assert.match(app, /q\.svg && q\.kind !== 'buildall'/, 'not drawn twice');
console.log('mf back ok');
