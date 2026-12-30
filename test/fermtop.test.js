// A Quick Disconnect hose into the top of a Fermentor (Rule 5.28; OakBarn Brewery, 2026-12-30: "make sure that the IPs are on a
// fermentor top. and if is small opening like a carboy have the IP a green circle when the QD gets near")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FERM_TOPS, SMALL_TOP_PX, fermTopOf, topUnder } from '../public/fermtop.js';
import { FERMENTOR_TYPES, FERMENTOR_PICS } from '../public/setupinterview.js';

// every Fermentor kind has its opening at the top: none is left without an IP to drop the hose in
for (const [k] of FERMENTOR_TYPES) { assert.ok(FERM_TOPS[k], `${k} has a top`); assert.ok(FERMENTOR_PICS[k], `${k} has a picture`); assert.ok(FERM_TOPS[k][0] <= 30, `${k}: its opening is in the top third`); }
for (const k of ['glasscarboy', 'plasticcarboy', 'corny']) assert.equal(FERM_TOPS[k][1], true, `${k} is a small opening`);
for (const k of ['conical', 'brewbucket', 'tallbucket']) assert.ok(!FERM_TOPS[k][1], `${k} keeps the big drop place`);

const carboy = { id: 'c', kind: 'vessel', vesselType: 'vessel', fermPic: 'glasscarboy', x: 100, y: 100, w: 120, h: 180 };
const bucket = { id: 'b', kind: 'vessel', vesselType: 'vessel', fermPic: 'brewbucket', x: 400, y: 100, w: 120, h: 180 };
const kettle = { id: 'k', kind: 'vessel', vesselType: 'vessel', x: 700, y: 100, w: 200, h: 200 };
const mid = v => { const ft = fermTopOf(v); return ft ? [ft.x, ft.y] : [v.x + v.w / 2, v.y + v.h * 0.08]; }, vs = [kettle, bucket, carboy];      // as vtopPoint in app.js
assert.deepEqual(fermTopOf(carboy), { x: 160, y: 112, small: true }, 'the carboy neck');
assert.equal(fermTopOf(kettle), null, 'a vessel with no Fermentor picture');

// a carboy: near its neck the end goes in, at the neck (where the green circle shows)
assert.deepEqual(topUnder(vs, [170, 130], mid), { v: carboy, c: [160, 112], small: true });
assert.deepEqual(topUnder(vs, [160, 112 - SMALL_TOP_PX + 2], mid)?.v, carboy, 'just over the neck too');
// its shoulder, still the top third but far from the neck: no, it stays loose
assert.equal(topUnder(vs, [105, 155], mid), null);
// a wide top: anywhere in its top third, the hose at its opening
assert.deepEqual(topUnder(vs, [405, 155], mid), { v: bucket, c: [460, 120] });
assert.equal(topUnder(vs, [405, 200], mid), null, 'below the top third');
assert.deepEqual(topUnder(vs, [710, 150], mid), { v: kettle, c: mid(kettle) }, 'a kettle as before');

// the Panel uses it, for the drop and for where the hose is drawn (a regression guard)
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const top = topUnder\(/, 'qdTarget finds the top with topUnder');
assert.match(app, /qdDrag\.target\.small \? SMALL_TOP_RING/, 'a small opening gets the bigger green circle');
assert.match(app, /classList\.add\('qdInto'\)/, 'the Label fades so the green circle shows');
assert.match(app, /const vtopPoint = v => \{ const ft = fermTopOf\(v\)/, 'the hose end is drawn in the Fermentor opening');
console.log('fermtop ok');
