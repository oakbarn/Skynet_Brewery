// The 1-Wire Index box of every DS18B20 probe (OakBarn Brewery, 2026-12-13, Rule 6.37: "One wire adding should be the circuit then pop up
// with the next Index available. KISS"): one line per circuit valued with its next free Index, ➕ New 1-Wire circuit… last, its interview
// runs before the box's Review and Enter sequence see the pick, past the soft limit the one warning suggests a separate circuit, and an
// Instrument Tee's Probe Type pop-up starts on Choose Probe.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = app.indexOf(a); assert.ok(i >= 0, a); return app.slice(i, app.indexOf(b, i)); };
const pick = cut('function owPickField(', '\n}\n');
assert.ok(!/optgroup/.test(pick), 'circuits only, not every free Index');
assert.match(pick, /const val = mine \|\| `\$\{c\.n\}_\$\{nextOf\(dev, c\.n, self, others\)\}`/, 'a circuit line carries its next free Index');
assert.match(pick, /'➕ New 1-Wire circuit…'/);
assert.ok(pick.indexOf("'➕ New 1-Wire circuit…'") > pick.indexOf('for (const c of circ)'), 'New circuit is the last line');
assert.match(pick, /ev\.stopImmediatePropagation\(\)/, 'the Review waits for the new circuit');
assert.match(pick, /cur = `\$\{made\.n\}_1`/, 'a new circuit gives Index 1');
assert.match(app, /const owLimitWarn = [^\n]*A separate 1-Wire circuit is suggested[^\n]*still allowed/, 'one warning, suggests a separate circuit, never blocks');
const tee = cut('async function teeProbeType(', '\n}\n');
assert.match(tee, /CHOOSE_PROBE\)/, 'Instrument Tee starts on Choose Probe');
assert.match(tee, /askDefaultProbe\(/, 'first pick asks to make it the Default');
assert.equal((app.match(/await teeProbeType\(/g) || []).length, 2, 'Instrument Tee and Thermowell');
console.log('owpick ok');
