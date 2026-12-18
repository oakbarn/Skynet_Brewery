// Hidden under another item (Rule 2.86, OakBarn Brewery, 2026-12-18: "The Boil Timer was on top of the other so never visible"):
// in Edit layout a Device or Widget the items above it cover gets a small 👁 mark; a click opens its Properties
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { coveredShare, hiddenOnes, HIDDEN_SHARE } from '../public/hiddenmark.js';

const R = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });
assert.equal(HIDDEN_SHARE, 0.8);
assert.equal(coveredShare(R(0, 0, 100, 50), []), 0, 'nothing above it');
assert.equal(coveredShare(R(0, 0, 100, 50), [R(0, 0, 100, 50)]), 1, 'the same box on top hides it all');
assert.equal(coveredShare(R(0, 0, 100, 50), [R(200, 0, 100, 50)]), 0, 'a box beside it');
assert.equal(coveredShare(R(0, 0, 100, 100), [R(0, 0, 50, 100)]), 0.5, 'half');
assert.equal(coveredShare(R(0, 0, 100, 100), [R(0, 0, 50, 100), R(50, 0, 50, 100)]), 1, 'two boxes together hide it');
assert.equal(coveredShare(R(0, 0, 0, 10), [R(0, 0, 100, 100)]), 0, 'no size');
// the Boil Timer under the other timer: drawn first (bottom), the other on top at the same place
const it = (rect, o = {}) => ({ rect, cover: true, check: true, ...o });
assert.deepEqual(hiddenOnes([it(R(10, 10, 200, 80)), it(R(10, 10, 200, 80))]), [0], 'only the one under is hidden');
assert.deepEqual(hiddenOnes([it(R(10, 10, 200, 80)), it(R(10, 10, 200, 80)), it(R(500, 10, 50, 50))]), [0]);
assert.deepEqual(hiddenOnes([it(R(0, 0, 100, 100)), it(R(0, 0, 70, 100))]), [], '70% covered still shows');
assert.deepEqual(hiddenOnes([it(R(0, 0, 100, 100)), it(R(0, 0, 90, 100))]), [0], '90% covered');
assert.deepEqual(hiddenOnes([it(R(0, 0, 100, 100), { check: false }), it(R(0, 0, 100, 100))]), [], 'not looked at');
assert.deepEqual(hiddenOnes([it(R(0, 0, 100, 100)), it(R(0, 0, 100, 100), { cover: false })]), [], 'a box that hides nothing');
// the Panel: Edit layout only, IP markers and see-through (Visible off) items left out, the mark opens Properties
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /markHidden\(ws\);/);
assert.match(app, /if \(!editing\) return;      \/\/ Edit layout only/);
assert.match(app, /!n\.classList\.contains\('ip'\) && !n\.classList\.contains\('vhidden'\)/);
assert.match(app, /editItem\(kind, id\)/);
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.match(css, /#ws > \.hidMark \{[^}]*z-index: 56/);
console.log('hidden mark ok');
