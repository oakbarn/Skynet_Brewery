// Pre-Made Manifold drop (Rule 2.75, OakBarn Brewery, 2026-12-09, his "1 pump 2 vessels" Build Tab): 1 or 2 vessels drop past the last
// Outlet line on an Elbow; 3 or more on a Tee between the middle vessels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
test('the Outlet row drop: past the last line for 1 or 2 vessels, between the middle ones for 3+', () => {
  assert.match(app, /const dropAt = outs0\.length > 2 \? Math\.round\(\(outs0\[m0\] \+ outs0\[m0 \+ 1\]\) \/ 2\) : Math\.round\(outs0\[outs0\.length - 1\] \+ \(outs0\.length > 1 \? 160 : 190\)\)/);
});
