// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The shared Voice Command check (public/voicecheck.js; PR 965 test run, new items 6 and 13): fixed rules and a word list, no AI
import assert from 'node:assert/strict';
import { suggestAll, suggestVoice, hardReasons, wordsOf, spanWords, VOICE_CAVEAT } from '../public/voicecheck.js';

const rows = [
  { id: 1, text: 'MTun GAS Cntl', kind: 'burner', side: 'hot' }, { id: 2, text: 'Cntl Box Temp', kind: 'probe', side: 'hot' },
  { id: 3, text: 'ChillerTemp', kind: 'probe', side: 'cold' }, { id: 4, text: 'Ambient Temp', kind: 'probe', side: 'hot' },
  { id: 5, text: 'Ambient', kind: 'probe', side: 'cold' }, { id: 6, text: 'Ferm2 Temp', kind: 'probe', side: 'cold' },
  { id: 7, text: 'Ferment COOL 2', kind: 'fermcool', side: 'cold' }, { id: 8, text: 'PUMP 1', kind: 'pump', side: 'hot' },
  { id: 9, text: 'HLT Temp', kind: 'probe', side: 'hot' }, { id: 10, text: 'HLT Burner', kind: 'burner', side: 'hot' },
  { id: 11, text: 'MT temp vs HERMS temp', kind: 'graph', lines: ['Mash Tun Temp', 'HERMS Temp'], span: 600 },
  { id: 12, text: 'Mash Tun to HERMS temperatures', kind: 'graph', lines: ['Mash Tun Temp', 'HERMS Temp'], span: 10800 },
  { id: 13, text: 'Blue Tilt', kind: 'graph', lines: ['Blue Tilt', 'Blue Tilt'], span: 604800 },
];
const m = suggestAll(rows), s = id => m.get(id);
assert.equal(s(1), 'Mash Tun Burner', 'his own words: "I would have suggested Mash Tun Burner"');
assert.equal(s(2), 'Control Box Temperature');
assert.equal(s(3), 'Chiller Temperature', 'words run together are split');
assert.equal(s(4), 'Brewery Ambient Temperature', 'two the same: the Hot Side one is the Brewery one');
assert.equal(s(5), 'Fermentor Ambient Temperature', '... and the fermentation one the Fermentor one; a probe always ends in Temperature');
assert.equal(s(6), 'Fermentor 2 Temperature');
assert.equal(s(7), 'Fermentor 2 Cooling');
assert.equal(s(8), '', 'all capitals alone: no suggestion');
assert.equal(s(9), 'HLT Temperature', 'brewing letters stay');
assert.equal(s(10), '', 'fine as it is');
assert.equal(s(11), 'Mash Tun and HERMS 10 Minute Graph', 'same pair: the shorter span gets its time');
assert.equal(s(12), 'Mash Tun and HERMS Graph');
assert.equal(s(13), 'Blue Tilt Graph', 'one item: "<item> Graph", never "Graph" twice');
assert.equal(new Set([...m.values()].filter(Boolean)).size, [...m.values()].filter(Boolean).length, 'suggestions are unique');
assert.equal(suggestVoice('Mash Tun Temperature', { kind: 'probe' }), '', 'never Temperature twice');
assert.equal(suggestVoice('Frobnicator XQ', {}), '', 'an unknown word stays: no guessing');
assert.deepEqual(wordsOf('FV2_Temp'), ['FV', '2', 'Temp']);
assert.ok(hardReasons('MTun_GAS').includes('symbols'));
assert.ok(hardReasons('Brkr Thng').includes('a word with no vowels'));
assert.deepEqual(hardReasons('Red Pump'), []);
assert.deepEqual(hardReasons('HLT Burner'), [], 'brewing letters are not hard');
assert.equal(spanWords(600), '10 Minute'); assert.equal(spanWords(10800), '3 Hour'); assert.equal(spanWords(604800), '7 Day');
assert.match(VOICE_CAVEAT, /can't guarantee/); assert.match(VOICE_CAVEAT, /☰ Menu > Voice Commands/);
console.log('voicecheck tests passed');
assert.equal(suggestVoice('COOL', { kind: 'fermcool', alt: 'Ferm2Cool' }), 'Fermentor 2 Cooling', 'two COOL rows: its BruControl name tells which');
assert.equal(suggestVoice('Proceed F2', {}), '', 'one letter and a number stay together');
assert.equal(suggestVoice('Red Tilt', { kind: 'graph', lines: ['Hydrometer 1'] }), 'Red Tilt Graph', 'an easy Graph name keeps its own words');
assert.equal(suggestVoice('FERMENTER 1 ENABLE', {}), '', 'a real word is not changed');
console.log('voicecheck extra tests passed');
const two = suggestAll([{ id: 'a', text: 'COOL', side: 'cold', alt: 'Ferm2Cool' }, { id: 'b', text: 'COOL', side: 'cold', alt: 'Ferm1Cool' }]);
assert.deepEqual([two.get('a'), two.get('b')], ['Fermentor 2 Cooling', 'Fermentor 1 Cooling'], 'same Label, same Side: the BruControl name tells them apart');
assert.deepEqual(hardReasons('Proceed F2'), []); assert.deepEqual(hardReasons('Z VALUE'), []);
console.log('voicecheck clash tests passed');
