// Tab Voice Command (OakBarn Brewery, 2026-12-16, Rule 6.18): each Tab has one, "<Tab Name> Tab" to start; "Open <it>" opens the Tab
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Store } from '../lib/store.js'; import { MqttBridge } from '../lib/mqtt.js';
import { tabVoiceDefault, tabVoiceOf, tabVoiceProblem, tabVoices } from '../public/apiname.js';

// the default, and what the user types
assert.equal(tabVoiceDefault({ name: 'Brew House' }), 'Brew House Tab');
assert.equal(tabVoiceDefault({ name: 'Brew_Day' }), 'Brew Day Tab', 'an _ is said as a space');
assert.equal(tabVoiceDefault({ name: 'Vessel Tab' }), 'Vessel Tab', 'Tab is not doubled');
assert.equal(tabVoiceDefault({ name: 'Hidden_Spare' }), '', 'a Hidden_ Tab starts with none');
assert.equal(tabVoiceOf({ name: 'Build', build: true }), '', 'the Build Tab has none');
assert.equal(tabVoiceOf({ name: 'Brew House', voice: '  Main   Screen ' }), 'Main Screen', 'the typed one');
assert.equal(tabVoiceOf({ name: 'Brew House', voice: '' }), '', 'a typed blank = none');
assert.equal(tabVoiceOf({ name: 'Hidden_Spare', voice: 'Spare Tab' }), 'Spare Tab', 'a Hidden_ Tab can be given one');
// Unique
const tabs = [{ name: 'Brew House' }, { name: 'Cellar', voice: 'Fermenters' }];
assert.match(tabVoiceProblem('brew  house tab', tabs, []), /Brew House Tab/);
assert.match(tabVoiceProblem('Fermenters', tabs, []), /Cellar Tab/);
assert.match(tabVoiceProblem('Red Pump', [], [{ name: 'P1', label: 'Red Pump', apiName: 'Red Pump' }]), /Red Pump/);
assert.match(tabVoiceProblem('Done', [], []), /Skynet Voice Command/);
assert.equal(tabVoiceProblem('', tabs, []), '', 'blank is fine');
assert.equal(tabVoiceProblem('Mash Tab', tabs, []), '');
assert.deepEqual(tabVoices([{ name: 'A', voice: 'X' }, { name: 'B', voice: 'x' }, { name: 'C', voice: '' }]).map(t => t.w.name), ['A'], 'each once, blank left out');

// the Brain: a Home Assistant button "Open Brew House Tab"; pressing it sends every screen to that Tab (the 'show' of a Process)
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tabv'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [], workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Cellar', id: 'CE', voice: 'Fermenters' }, { name: 'Quiet', id: 'QT', voice: '' }, { name: 'Hidden_Spare', id: 'HS' }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const engine = Object.assign(new EventEmitter(), { running: new Map(), print() { }, exists: () => true, stopAll() { }, start() { } });
const b = new MqttBridge(store, engine);
const btn = b.discoveryConfigs().filter(([c, x]) => c === 'button' && x.command_topic.includes('/cmd/tab/')).map(([, x]) => [x.name, x.command_topic]);
assert.deepEqual(btn.filter(([n]) => /Brew House|Fermenters/.test(n)), [['Open Brew House Tab', 'brewpanel/cmd/tab/BH'], ['Open Fermenters', 'brewpanel/cmd/tab/CE']]);
assert.ok(!btn.some(([n]) => /Quiet|Spare/.test(n)), 'no button for a Tab with none');
const shown = []; b.on('showTab', n => shown.push(n));
await b._message('brewpanel/cmd/tab/CE', 'PRESS');
await b._message('brewpanel/cmd/tab/QT', 'PRESS');
assert.deepEqual(shown, ['Cellar'], 'Open Fermenters opens Cellar; a Tab with no Voice Command is not opened');
console.log('tab voice command tests passed');
