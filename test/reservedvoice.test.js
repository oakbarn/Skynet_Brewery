// Reserved Voice Commands (OakBarn Brewery, 2026-12-05: "Refuse exact reserved names", Rule 6.18, Help 251): an API_Name can't be
// the name of a Skynet Voice Command, and a Label that is one is called by its Name. The list matches the buttons Home Assistant gets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RESERVED_VOICE, isReservedVoice, apiNameProblem, apiNameListError, voiceNames } from '../public/apiname.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const n of ['Done', 'override', 'STOP  ALL  processes', ' Manual Valve Set ', 'Acknowledge', 'Running processes', 'Alarm Off'])
  assert.match(apiNameProblem(n), /is a Skynet Voice Command/, n);
for (const n of ['Done Pump', 'Override Valve', 'Stop Valve', 'Start Mash', 'Red Pump']) assert.equal(apiNameProblem(n), '', `only exact names are refused: ${n}`);
assert.ok(isReservedVoice('done') && !isReservedVoice('donee'));
assert.match(apiNameListError([{ name: 'P1', apiName: 'Override' }]), /P1: API_Name: "Override" is a Skynet Voice Command/, 'the Brain refuses it too');

// a Label that is a reserved name is called by its Name; an API_Name never can be one
const said = voiceNames([{ name: 'wgt_Ovr_A', label: 'Override' }, { name: 'P1', label: 'Done' }, { name: 'P2', label: 'Red Pump' }]);
assert.equal(said.get('wgt_Ovr_A'), 'wgt_Ovr_A');
assert.equal(said.get('P1'), 'P1');
assert.equal(said.get('P2'), 'Red Pump');

// every fixed Skynet button Home Assistant gets is reserved
const mq = fs.readFileSync(path.join(root, 'lib/mqtt.js'), 'utf8');
const fixed = [...mq.matchAll(/out\.push\(\['button', \{ \.\.\.common\('[^']+'\), name: '([^']+)'/g)].map(m => m[1]);
const sensors = [...mq.matchAll(/out\.push\(\['sensor', \{ \.\.\.common\('[^']+'\), name: '([^']+)'/g)].map(m => m[1]);
assert.ok(fixed.length >= 5, 'found the Skynet buttons in lib/mqtt.js');
for (const n of [...fixed, ...sensors]) assert.ok(isReservedVoice(n), `${n} (a Home Assistant button) must be in RESERVED_VOICE and Help 251`);

// Help 251 lists every reserved name, in English and French
for (const f of ['help/251-reserved-voice-commands.md', 'help/fr/251-reserved-voice-commands.md']) {
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  for (const n of RESERVED_VOICE) assert.ok(t.includes(`**${n}**`), `${f} lists ${n}`);
}
console.log('reserved voice command tests passed');
