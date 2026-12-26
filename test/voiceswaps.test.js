// ☰ Menu > Voice Commands (OakBarn Brewery, 2026-12-26): a row Skynet added a number to is red but never holds Save (✔ Keep), and a
// Tick Box per short word writes it out in every Voice Command box
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const VOICE_SWAPS = \[\['TEMP', 'Temperature'\], \['MT', 'Mash Tun'\], \['HLT', 'Hot Liquor Tank'\], \['BK', 'Brew Kettle'\]\];/);
assert.match(app, /numbered = i => rows\[i\]\.kind === 'el' && !!rows\[i\]\.obj\.voiceFix && !kept\.has\(i\)/);
assert.match(app, /save\.disabled = !!bad;/, 'a numbered row never counts as bad');
assert.match(app, /if \(e\.voiceFix\) e\.voiceFix = null;/, 'changed or kept clears the mark');
assert.match(app, /Alexa and Siri would likely recognize H L T, M T or B K anyway, said letter by letter\./);
// the same whole-word swap the Tick Box makes
const swap = (v, [s, l]) => v.replace(new RegExp(`\\b${s}\\b`, 'gi'), l);
assert.equal(swap('MT Temp', ['TEMP', 'Temperature']), 'MT Temperature');
assert.equal(swap(swap('MT Temp', ['TEMP', 'Temperature']), ['MT', 'Mash Tun']), 'Mash Tun Temperature');
assert.equal(swap('Template Temporary', ['TEMP', 'Temperature']), 'Template Temporary');
const { SAID_AS_LETTERS } = await import('../public/voicecheck.js');
assert.ok(SAID_AS_LETTERS.has('MT'));
console.log('voice swaps ok');
