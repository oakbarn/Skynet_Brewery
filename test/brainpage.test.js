// The Setup Interview's Your Brain page (OakBarn Brewery, 2026-11-30, his 5.17 picture): his words, one or the other, no Skip line,
// a blue pop-up for the Raspberry Pi, and how to move the Brain at the end; the Interface page opens Add Interface by itself
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SETUP_QUESTIONS, shownQuestions, startAnswers, BRAIN_PAGE, BRAIN_PI_POP, BRAIN_MOVE_PAGE } from '../public/setupinterview.js';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const ctx = { defaults: {}, boil: null, patron: false, helpLang: null, brewerTypes: [['allgrain', 'All Grain']], brewerTypeDefault: 'allgrain', schemas: [], interfaces: [] };

test('the Brain page has his words, no Skip line and the Pi pop-up', () => {
  const q = SETUP_QUESTIONS.find(x => x.id === 'brainKind');
  assert.equal(q.paras, BRAIN_PAGE); assert.equal(q.noSkipLine, true); assert.equal(q.onPickPop.pi, BRAIN_PI_POP);
  assert.match(BRAIN_PAGE[1], /Remote Access and being awake/); assert.match(q.why, /Tick the one you want to have when finished setting up Skynet/);
  assert.match(BRAIN_PI_POP.title, /Good Choice/);
});

test('Move your Brain to the Pi shows last, only with the Pi ticked', () => {
  const a = { ...startAnswers(ctx), units: 'US', brewerType: 'allgrain', automation: 'newiot', vesselCount: '1', fermentorCount: '1', interfaceCount: '1' };
  assert.ok(!shownQuestions({ ...a, brainKind: 'computer' }, ctx).some(q => q.id === 'brainMove'));
  const qs = shownQuestions({ ...a, brainKind: 'pi' }, ctx);
  assert.equal(qs.at(-1).id, 'brainMove'); assert.equal(qs.at(-1).readme, BRAIN_MOVE_PAGE);
  assert.ok(BRAIN_MOVE_PAGE.some(b => b.list?.some(t => /Move Brain/.test(t))));
});

test('the app shows the words, the blue pop-up, and opens Add Interface by itself once', () => {
  assert.match(app, /if \(q\.paras\) body\.append/);
  assert.match(app, /if \(q\.onPickPop\?\.\[k\]\) bluePopup\(/);
  assert.match(app, /dataset\?\.k === 'enabled' && ev\.target\.type === 'checkbox' && !ev\.target\.checked\) bluePopup\(IFACE_OFF_POP\.title, IFACE_OFF_POP\.lines, 'bad'\)/);
  assert.match(app, /q\.kind === 'ifacesum'/); assert.match(app, /o\.connection === 'serial' && !o\.port \? h\('p', \{ class: 'setupIfaceUsb' \}, IFACE_USB_NOTE\)/);
  assert.match(app, /if \(!set && ivIfaceAuto !== q\.id\) \{ ivIfaceAuto = q\.id;/);
});
