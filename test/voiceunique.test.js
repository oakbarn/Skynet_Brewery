// A Voice Command must be Unique on every Device and Widget dialog (OakBarn Brewery, 2026-12-28: "a new one must check for Duplicates";
// "And a Pop Up saying it must be unique"): a typed duplicate is never changed, it gets the large pop-up on leaving the box and on Save
// (Save waits), the cursor back in the box, Close always works; a new item filled from its Label that is taken gets its Suggested one,
// else a number, with a purple ring. Names page: the Use right after its own Voice Command, then Play, a gap, the Suggested one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = app.slice(app.indexOf('function voiceDupOf('), app.indexOf('async function newDeviceDialog('));
assert.ok(fn.includes("apiNameOwner(apiNameItems(editing && draft ? draft : S.config), n, self)"), 'every item on every Tab and the Build Tab not saved yet');
assert.ok(fn.includes('const bad = apiNameProblem(n); if (bad)'), 'Skynet\'s own Voice Commands too');
assert.ok(fn.includes("askBig('The Voice Command must be Unique', `The Voice Command must be Unique. ${d.text}"), 'the large pop-up');
assert.ok(fn.includes("x.focus(); x.select?.();"), 'the cursor back in the box');
assert.ok(fn.includes("e.target?.closest?.('[data-close=\"cancel\"]')) root._vd.leaving = true;"), 'Close always works');
assert.ok(fn.includes("ev.preventDefault(); ev.stopImmediatePropagation(); pop(b, d);"), 'Save waits');
assert.ok(fn.includes("if (isNew && ev.target !== b && root._apiSame && voiceDupOf(b.value, self))"), 'only a new item filled from its Label is changed for the brewer');
assert.ok(fn.includes("b.dataset.skyNum = v; b.classList.add('voiceNumbered');"), 'with the purple ring');
assert.ok(app.includes('voiceDupWatch(body, e, true);') && app.includes('voiceDupWatch($(\'#dlgBody\'), item, isNewEl);'), 'Add Device and every Properties dialog');
assert.ok(fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8').includes('input.voiceNumbered { outline: 3px solid #a35bd6;'), 'purple');
// the two tables: Use after its own Voice Command, then Play, a gap before the Suggested one
assert.ok(app.includes("h('td', {}, vbox), h('td', { class: 'ivRoleTick' }, h('span', { class: 'vCell' }, t1)), h('td', {}, say1), h('td', { class: 'voiceGap' }), h('td', {}, sbox), h('td', { class: 'ivRoleTick' }, t2wrap), h('td', {}, say2)"), 'Names');
assert.ok(app.includes("h('th', {}, 'Voice Command'), h('th', { title: VOICE_PICK_TIP }, 'Use'), h('th', { title: SAY_TIP }, 'Play ▶'), h('th', { class: 'voiceGap' }), h('th', {}, 'Suggested Voice Command')"), '☰ Menu > Voice Commands');
console.log('voiceunique: ok');
