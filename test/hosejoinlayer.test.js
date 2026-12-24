// Hose and pipe ends on the Build Tab (OakBarn Brewery, 2026-12-24, testing his PR972 Build Tab): a straight pipe drawn to an open hose end
// a few px off its line joins it; a hose's add ring under a joint's box is still grabbed; a pipe or hose drawn by hand is on top at once
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const rules = readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
const body = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i > 0, name); return app.slice(i, app.indexOf('\n}\n', i)); };

test('an open hose end just off a straight pipe line slides onto it and joins', () => {
  const h = body('hoseSlide');
  assert.match(h, /> REJOIN_PX\) return false/, 'only within 25 px');
  assert.match(h, /on\.every\(q => q\.hose && !q\.locked && !isQdHose\(q\)\)/, 'only an end that hoses alone use');
  const s = body('slideHoseEnd');
  assert.match(s, /q\.points\[0\] = \[\.\.\.e\]/);
  assert.match(s, /g\.x = e\[0\] - \(\+g\.w \|\| 30\) \/ 2/, 'the coupling goes with the hose end');
  const d = body('drawStraight');
  assert.match(d, /hoseSlide\(x\.id, x\.c, angledEnd\(drawPts\[0\], x\.c\)\.c\)/, 'a slidable hose end stays a choice in the join area');
  assert.match(d, /if \(!e\.id && id && hoseSlide\(id, c, e\.c\)[^\n]*slideHoseEnd\(id, e\.c\)\) e\.id = id;/);
});

test('the add ring and bend points of a hose win through a joint box over them', () => {
  const i = app.indexOf('a hose\'s add ring or bend point under the pointer wins'), s = app.slice(i, i + 4000); assert.ok(i > 0);
  assert.match(s, /document\.elementsFromPoint\(ev\.clientX, ev\.clientY\)/);
  assert.match(s, /const thin = !!ev\.target\.closest\?\.\('\.gfx\.ip, svg\.pipes'\)/, 'only through IP-kind items and pipes, not a Device picture');
  assert.ok(s.indexOf("onTop('circle.addBend')") < s.indexOf('the coupling on a let-go pipe end is its handle too'), 'the ring is checked before the coupling');
  assert.match(s, /onTop\('circle\.handle'\)/);
});

test('a pipe or hose drawn by hand gets Layer Order 1 at once', () => {
  assert.match(body('finishPipe'), /moveLayer\(draft, wsName, g, 1\);/);
  assert.match(rules, /pipe or hose drawn by hand gets 1 at\nonce/);
  assert.match(body('buildBrewery'), /for \(const p of draft\.graphics\.filter\(x => x\.kind === 'pipe' && !was0\.has\(x\.id\)\)\) moveLayer\(draft, p\.workspace, p, 1\);/, 'Save and Build all pipes too');
  assert.match(rules, /so do the pipes and hoses \*\*Save and Build all\*\* makes/);
  assert.match(rules, /\*\*A hose end just off the line\*\*/);
});
