// Save and Build all: a Port problem is asked on one Skynet pop-up with the fix on it, never a browser confirm mid-build, and what was
// not built is a red pop-up that stays (Rule 2.75, OakBarn Brewery 2026-12-14: "the PWM Pin should be allowed to be fixed or ignored")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rowProblem, portChoices } from '../public/wiring.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const f = app.slice(app.indexOf('async function buildBrewery('), app.indexOf('// Skynet\'s Pre-Made Manifold on the Build Tab'));
assert.match(f, /const leftOut = await buildPortCheck\(a, devs, list\); portQuiet = true;/, 'asked before anything is built');
assert.ok(f.indexOf('buildPortCheck(') < f.indexOf('for (const tg of'), 'before the first vessel');
assert.match(f, /portQuiet = false;\s+\/\/ Ports asked again/);
assert.match(f, /if \(fails\.length\) bluePopup\('⚠ Built, but not all of it', \[[^\]]*\.\.\.fails\], 'bad'\);/, 'not built = a red pop-up that stays');
assert.match(app, /catch \(err\) \{ bluePopup\('⛔ Nothing more was built', \[err\.message, [^\]]*\], 'bad'\); \} finally \{ portQuiet = false; \}/);
// portError's three warnings go through portOk: quiet while it builds
const pe = app.slice(app.indexOf('function portError('), app.indexOf('const OWN_NAME_WARNING'));
assert.equal((pe.match(/!portOk\(/g) || []).length, 3); assert.ok(!/!confirm\(/.test(pe));
assert.match(app, /const portOk = msg => portQuiet \|\| confirm\(msg\);/);
// the pop-up: Available Ports + Use this Port, Use Port n anyway (a warning only), Build without it
const pop = app.slice(app.indexOf('function buildPortPop('), app.indexOf('async function buildPortCheck('));
assert.match(pop, /'aria-label': 'Available Ports'/); assert.match(pop, /'✔ Use this Port'/); assert.ok(pop.includes("const anyway = problem.warn ? h('button'") && pop.includes('`Use Port ${port} anyway`'));
assert.match(pop, /'Build without it'/);
// his case: a Hysteresis heater on Mega D5 (a PWM pin it does not need) is a warning with free plain Ports to pick
const devices = [{ name: 'Brewery (2560)', board: 'mega', connection: 'serial' }];
const heater = { name: 'BR_5_DO@H_Element_Big~Mac_BH', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', device: 'Brewery (2560)', channel: 5 };
const pr = rowProblem(heater, [], devices);
assert.ok(pr?.warn && !pr.error && /PWM pin/.test(pr.warn), 'a warning, not an error');
const ch = portChoices(heater, 'Brewery (2560)', [], devices);
assert.ok(ch.includes('14') && !ch.includes('5'), 'a plain Port offered, the PWM pin kept back');
assert.equal(rowProblem({ ...heater, channel: 14 }, [], devices), null, 'fixed');
console.log('buildportcheck ok');
