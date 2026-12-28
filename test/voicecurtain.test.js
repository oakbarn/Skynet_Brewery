// Use Voice Commands = No (OakBarn Brewery, 2026-12-19; Rule 6.18): Skynet keeps each Voice Command Unique behind the curtain, numbered
// ones marked voiceFix { was, why } for the user to sort out once Use Voice Commands is Yes
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { voiceBehind, voiceFollowLabel, voiceFollows, voiceFixList, voiceUsed, apiNameListError, RESERVED_VOICE } from '../public/apiname.js';
import { voiceCurtain, voiceOnSave } from '../lib/voicecurtain.js';
import { portsFromFile, startFromItem } from '../public/importports.js';

// numbering in order: the first keeps the plain words; a reserved word is numbered too; a typed one is kept; °F said as Temperature
const it = [{ name: 'a', label: 'Red Pump' }, { name: 'b', label: 'Red Pump' }, { name: 'c', label: 'Done' }, { name: 'd', label: 'X', apiName: 'Mine' },
  { name: 'e', label: 'Red Pump', voiceFix: { was: 'Red Pump', why: 'import' } }, { name: 'f', label: 'Brew Kettle °F' }, { name: 'g' }];
voiceBehind(it);
assert.deepEqual(it.map(x => x.apiName), ['Red Pump', 'Red Pump 2', 'Done 2', 'Mine', 'Red Pump 3', 'Brew Kettle Temperature', undefined]);
assert.deepEqual(it[1].voiceFix, { was: 'Red Pump', why: 'duplicate' });
assert.deepEqual(it[2].voiceFix, { was: 'Done', why: 'reserved' });
assert.deepEqual(it[4].voiceFix, { was: 'Red Pump', why: 'import' }, 'the Importer\'s mark is kept');
assert.equal(it[0].voiceFix, undefined); assert.equal(it[5].voiceFix, undefined);
assert.equal(apiNameListError(it), '', 'every one Unique and allowed');
assert.equal(voiceBehind(it).length, 0, 'run again: nothing changes');
assert.deepEqual(voiceFixList(it).map(x => x.name), ['b', 'c', 'e']);
assert.ok(RESERVED_VOICE.includes('Done'));
// a long Label: the number still fits in 60 characters
{ const L = 'L'.repeat(60), x = [{ name: 'p', label: L }, { name: 'q', label: L }]; voiceBehind(x); assert.equal(x[1].apiName.length, 60); assert.match(x[1].apiName, / 2$/); }

// follows its Label: blank, the Label's words, or those with a number; a typed one is kept
assert.ok(voiceFollows('', 'Red Pump')); assert.ok(voiceFollows('Red Pump 4', 'Red Pump')); assert.ok(!voiceFollows('Wort Pump', 'Red Pump'));
{ const x = { name: 'a', label: 'Wort Pump', apiName: 'Red Pump 2', voiceFix: { was: 'Red Pump', why: 'duplicate' } }; voiceFollowLabel(x, { label: 'Red Pump', apiName: 'Red Pump 2' });
  assert.equal(x.apiName, 'Wort Pump'); assert.equal(x.voiceFix, undefined, 'renamed: it follows the new Label'); }
{ const x = { name: 'a', label: 'Wort Pump', apiName: 'Big Pump' }; voiceFollowLabel(x, { label: 'Red Pump', apiName: 'Big Pump' }); assert.equal(x.apiName, 'Big Pump', 'typed by the user: kept'); }

// a layout save: voiceFix the browser does not have is kept; null drops it (saved with Use Voice Commands = Yes)
{ const olds = new Map([['k1', { label: 'Red Pump', apiName: 'Red Pump 2', voiceFix: { was: 'Red Pump', why: 'duplicate' } }]]);
  const on = { brewDefaults: { voiceCommands: true } };
  let x = [{ name: 'b', label: 'Red Pump', apiName: 'Red Pump 2', k: 'k1' }];
  voiceOnSave(on, x, y => olds.get(y.k) || null); assert.deepEqual(x[0].voiceFix, { was: 'Red Pump', why: 'duplicate' }, 'kept');
  x = [{ name: 'b', label: 'Red Pump', apiName: 'Red Pump 2', k: 'k1', voiceFix: null }];
  voiceOnSave(on, x, y => olds.get(y.k) || null); assert.ok(!('voiceFix' in x[0]), 'null: dropped');
  // Use Voice Commands = No: a duplicate Label is numbered, never refused
  const off = { brewDefaults: { voiceCommands: false } };
  x = [{ name: 'a', label: 'Mash Pump', k: 'n1' }, { name: 'b', label: 'Mash Pump', k: 'n2', apiName: 'Mash Pump' }];
  voiceOnSave(off, x, () => null);
  assert.deepEqual(x.map(y => y.apiName), ['Mash Pump', 'Mash Pump 2']); assert.equal(apiNameListError(x), ''); }

// Use Voice Commands = No: a saved Voice Command is never redone from its Label (Rule 6.18, 2026-12-28); only a blank one is filled
{ const store = { config: { brewDefaults: { voiceCommands: false }, elements: [{ name: 'a', label: 'Wort Pump', apiName: 'Red Pump' }, { name: 'b', label: 'Mash Pump' }], graphics: [] }, writeConfig() {} };
  voiceCurtain(store); assert.deepEqual(store.config.elements.map(e => e.apiName), ['Red Pump', 'Mash Pump'], 'kept; the blank one filled');
  const x = [{ name: 'a', label: 'Wort Pump', apiName: 'Red Pump', k: 'q' }]; voiceOnSave(store.config, x, () => ({ label: 'Red Pump', apiName: 'Red Pump' }));
  assert.equal(x[0].apiName, 'Red Pump', 'a Label change on save leaves it'); }
// the Brain: on load and when turned to No (lib/voicecurtain.js); nothing with Use Voice Commands = Yes
{ let writes = 0; const store = { config: { brewDefaults: { voiceCommands: true }, elements: [{ name: 'a', label: 'HLT' }, { name: 'b', label: 'HLT', apiName: 'HLT' }], graphics: [] }, writeConfig() { writes++; } };
  assert.deepEqual(voiceCurtain(store), []); assert.equal(store.config.elements[0].apiName, undefined);
  store.config.brewDefaults.voiceCommands = false; assert.equal(voiceUsed(store.config), false);
  assert.deepEqual(voiceCurtain(store), ['a', 'b']); assert.equal(writes, 1);
  assert.deepEqual(store.config.elements.map(e => e.apiName), ['HLT', 'HLT 2']);
  assert.deepEqual(voiceCurtain(store), [], 'again: nothing'); assert.equal(writes, 1); }

// the Importer's file: voiceFix on an item reaches the Device made from it in the Setup Interview
{ const file = { devices: [{ name: 'BR', id: 'BR', board: 'mega', connection: 'serial' }], elements: [{ name: 'P1', device: 'BR', channel: 24, type: 'digitalOut', label: 'Pump', apiName: 'Pump 2', voiceFix: { was: 'Pump', why: 'duplicate' } }], voiceCommands: false };
  const { items } = portsFromFile(file); assert.deepEqual(items[0].voiceFix, { was: 'Pump', why: 'duplicate' });
  const e = startFromItem({ name: 'x' }, { ...items[0], iface: 'BR' }); assert.deepEqual(e.voiceFix, { was: 'Pump', why: 'duplicate' }); }

// the Panel: Use Voice Commands asked at the end of step 2, after Brewer Type and the Plan (where .brucfg Import is ticked); the Brain reads
// the Importer's answer and keeps it Unique on a save
const si = fs.readFileSync(new URL('../public/setupinterview.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const { SETUP_QUESTIONS } = await import('../public/setupinterview.js');
const qids = SETUP_QUESTIONS.map(q => q.id);
assert.ok(qids.indexOf('voiceCommands') > qids.indexOf('potKind') && qids.indexOf('voiceCommands') > qids.indexOf('onePot') && qids.indexOf('voiceCommands') < qids.indexOf('vesselCount'), 'after the Plan, before the Brewery');
assert.ok(si.includes("id: 'voiceCommands', step: 'Brewer Type'"));
assert.ok(/function takeImportVoice\(obj\)/.test(srv), 'Open a Schema file reads the Importer\'s answer');
// the Setup Interview's import: the file's answer comes back as fileVoice and is put on the page only with .brucfg Import ticked, once
assert.ok(srv.includes('...(fileVoice !== null ? { fileVoice } : {})'));
{ const app0 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app0.includes("ctx.importVoice = typeof r.fileVoice === 'boolean' ? r.fileVoice : null"));
  assert.ok(app0.includes("if (a.potKind !== 'import' || typeof ctx.importVoice !== 'boolean' || answered.has('voiceCommands')) return;"));
  assert.ok(app0.includes("if (n > at && qs[n]?.id === 'voiceCommands') importVoiceTake();"), 'Next onto the page takes the answer, then goes past it'); }
assert.ok(srv.includes('voiceOnSave(store.config'), 'a layout save keeps them Unique');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(app.includes("if (!voiceOn()) list = noVoiceFields(list);"), 'no Voice Command box on any dialog with No');
assert.ok(/Use Voice Commands<\/label>/.test(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')));
// no "Voice Command same as Label" Tick Box any more (Rule 6.18 changed, 2026-12-28, "I like A"): a new item's Voice Command follows its
// Label (its Suggested one first) until typed or saved; typing in it stops that; the box is never locked
assert.ok(app.includes("if (k === 'apiName') root._apiSame = false;") && app.includes("api.readOnly = false;"), 'typing in the Voice Command stops it following');
assert.ok(!app.includes('apiSameField') && !app.includes("'Voice Command same as Label', 'tick'"), 'no Tick Box on any dialog');
assert.ok(app.includes("w._apiSame = !!isNew && voiceOn() && !w._voiceNone && (!typed || apiNameKey(typed) === apiNameKey(voiceStartOf(w.label)));"), 'only a new item follows its Label');
assert.ok(app.includes("const API_SAME_KEYS = ['label', '_apiSame', 'apiName'];"));
const imp = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
assert.ok(!imp.includes('tickPic(') && imp.includes('Once it is saved, a Voice Command stays as it is') && !imp.includes('And enter the new Voice Command.'));
const ih = fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
assert.ok(ih.includes('<div class="voiceBottom"><button id="voiceNo2">Not now ▶</button><button class="primary" id="voiceYes2">Set Skynet for Voice Commands ▶</button></div>') && imp.includes("$('#voiceYes2').onclick = () => voiceAnswer(true);"), 'the Voice page buttons under the box too');
console.log('voice curtain tests passed');
