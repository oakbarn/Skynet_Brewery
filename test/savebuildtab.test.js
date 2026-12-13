// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Save layout on the Build Tab after the Setup Interview built a new Schema (Fritz, 2026-12-06): the red "The Tab ID MA of Main can
// never be changed" pop-up. The Interview renamed the new Schema's saved Main Tab (ID MA) to Brew House and gave it BH, so every
// Save failed on Rule 3.2 and the Build never reached the Brain. Now Main is swapped for a new Brew House Tab with its own ID.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startTabFor, lockedIdError } from '../public/naming.js';
import { addKeys, keyReplacer, claimKeys } from '../lib/keys.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8');

// the Brain's saved new Schema: Main (MA) and Equipment (EQ), with hidden keys
const saved = { workspaces: [{ name: 'Main', id: 'MA' }, { name: 'Equipment', id: 'EQ', width: 1600, height: 900 }] };
addKeys(saved);
const browser = () => JSON.parse(JSON.stringify(saved.workspaces, keyReplacer));      // what the browser gets (stand-ins, no keys)
const save = list => { claimKeys(list, saved.workspaces); return lockedIdError(saved.workspaces, list, 'Tab'); };

// the old way (rename Main in place to Brew House BH) is the bug
{ const ws = browser(); Object.assign(ws[0], { name: 'Brew House', id: 'BH' });
  assert.match(save(ws), /The Tab ID MA of Main can never be changed/, 'the old rename reproduces the pop-up'); }
// the new way: a new Tab in Main's place, its own ID, Main's size and look kept, no stand-in
{ const ws = browser(); ws[0].width = 1920; ws[0].bg = 'slate';
  ws[0] = startTabFor(ws[0], { name: 'Brew House', id: 'BH' }, ws.slice(1).map(x => x.id));
  assert.deepEqual(ws[0], { width: 1920, bg: 'slate', name: 'Brew House', id: 'BH' });
  assert.equal(save([...ws, { name: 'Fermentor', id: 'FE' }]), '', 'Save layout goes through'); }
// a wanted ID that is taken, or not a good ID, gets a free one
assert.equal(startTabFor({ name: 'Main', id: 'MA' }, { name: 'Brew House', id: 'EQ' }, ['EQ']).id, 'BH');
assert.equal(startTabFor({ name: 'Main', id: 'MA' }, { name: 'Brew House', id: 'BH' }, ['BH']).id !== 'BH', true);
// the Interview uses it only on a new Schema, only when its first Tab is empty, and never renames a saved Tab
assert.ok(!/Object\.assign\(first, tabs\[0\]\)/.test(app), 'no rename of the saved first Tab');
assert.match(app, /if \(how\?\.how === 'new' && first && !tabItems\(draft, first\.name\)\.length && !draft\.workspaces\.some\(x => x\.name === tabs\[0\]\.name\)\)\n\s+draft\.workspaces\[draft\.workspaces\.indexOf\(first\)\] = \(nt => \+nt\.width > 0 && \+nt\.height > 0 \? nt : \{ \.\.\.nt, \.\.\.newTabSize\(\) \}\)\(startTabFor\(first, tabs\[0\]/, 'a new Tab of the new Tab size');
// Save layout keeps the Build open; Exit without saving keeps the Build on the Brain (Rule 4.1)
assert.match(app, /const keepOpen = snap && !leave;[\s\S]*?if \(keepOpen\) \{ buildJustSaved = true; setEditing\(true\);/);
assert.match(app, /if \(r === 'discard'\) \{ const snap = buildSnap\(\); if \(snap\) \{ await keepBuild\(snap\);/);
// right after Save layout the kept Build's note says Layout saved and names what is kept, not "is back" (OakBarn Brewery, 2026-12-13:
// a Manual Valve on the Build Tab, Save layout, and only "Your unfinished Build is back" showed, so it looked as if Save refused)
assert.match(app, /saved \? `Layout saved\. Your Build\$\{list \? ` \(\$\{list\}\)` : ''\} is kept on the 🔨 \$\{b\.name\}/);
assert.match(app, /if \(!keepOpen \|\| r\?\.version \|\| note\) toast\(/, 'one message: no second Layout saved toast under the note');
console.log('savebuildtab tests passed');
