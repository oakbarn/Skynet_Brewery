// The firmware pop-up after Save and Build all and the Big Warning (Rule 6.52, Rule 11.3; OakBarn Brewery, 2026-12-24)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fwWarnLines, fwNeedRows, FW_WARN_TITLE, FW_POWER_OFF } from '../public/boards.js';

// which boards need the Skynet firmware: to switch, or no Skynet firmware yet; a Pi or a board already done needs nothing
const rows = [{ name: 'A', state: 'ready' }, { name: 'B', state: 'done' }, { name: 'C', state: 'skip' }, { name: 'D', state: 'noFw' }];
assert.deepEqual(fwNeedRows(rows).map(r => r.name), ['A', 'D']);
assert.deepEqual(fwNeedRows([{ state: 'skip' }, { state: 'done' }]), [], 'only Pis and done boards: no pop-up');
assert.deepEqual(fwNeedRows(undefined), []);

// a BruControl import: the name, the way back needs its old firmware and maybe USB, USB to load Skynet's
const bru = fwWarnLines({ bru: true }).join(' ');
assert.match(bru, /overwritten/); assert.match(bru, /return to BruControl/); assert.match(bru, /may need a USB cable/); assert.match(bru, /USB cable .*load the Skynet firmware/);
assert.match(bru, /not guaranteed/); assert.match(bru, /Firmware 46/);
assert.match(fwWarnLines({ bru: true, backup: false }).join(' '), /makes no backup/, 'Load firmware makes no backup');
// everyone else: general words, no program named, no promise of a way back
for (const backup of [true, false]) {
  const gen = fwWarnLines({ backup }).join(' ');
  assert.doesNotMatch(gen, /BruControl/i, 'Rule 11.3: only a BruControl import names it');
  assert.match(gen, /overwritten/); assert.match(gen, /done entirely by you/); assert.match(gen, /cannot know the exact firmware/); assert.match(gen, /USB cable/);
  assert.doesNotMatch(gen, /Put the old firmware back|46/, 'no way back is promised');
}
assert.doesNotMatch(FW_WARN_TITLE + FW_POWER_OFF, /BruControl/i);

// the Panel: the pop-up runs after a build that worked, and the Big Warning is on the Load firmware and Switch pages
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /gridPortsDlg\(gridAfter\.ports, gridAfter\.start\);[^\n]*\n[^\n]*\n\s*(?:if \(!automateOff\(a\)\) )?await firmwareAfterBuild\(\)[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*if \(editing && draft\) await saveLayout\(\);\n(?:\s*if \(editing && draft\) for \(const e of draft\.elements\) brewBuilt\.add\(e\);[^\n]*\n)?(?:\s*\/\/[^\n]*\n)*\s*\{ const b = editing && buildWs\(\);[^\n]*\}\n(?:\s*\/\/[^\n]*\n\s*if \(String\(a\.mfPick[^\n]*valveWalkStart\(\{ quiet: true \}\);\n)?\}/, 'last in buildBrewery (then only the Save of its Tabs): only after a build that worked');
assert.match(app, /Anything else on the board is replaced\.`\)[\s\S]{0,200}fwBigWarn\(false\)/);
assert.equal((app.match(/intro, warn\(\), table\(st\.rows\)/g) || []).length, 2, 'both Switch every board pages');
assert.match(app, /fwFromBru\(\) \? SW_BACK_WORDS :/, 'the BruControl sentence only for a BruControl import');
assert.match(app, /gb\.hidden = !fromBruControl\(S\.config\)/, 'Put the old firmware back hidden unless a BruControl import');
assert.match(app, /async function goBackDialog\(\) \{\n[^\n]*\n\s*if \(!fromBruControl\(S\.config\)\) \{/);
assert.match(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /id="goBackFwBar"/);
console.log('fwprompt ok');
