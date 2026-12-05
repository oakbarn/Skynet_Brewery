// Get Boil Temperature when the Boil starts (OakBarn Brewery, 2026-11-28, Rule 2.78): a button at the top of the screen when the
// Boil Process starts; one click gets the airport's newest report now and shows the boil temperature; then the button is gone.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { ON_TOP } from '../public/ontop.js';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8');
const server = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8');

// which Processes are the Boil Process
const src = app.match(/const isBoilProc = n => (\/.*\/i)\.test/)[1];
const re = new RegExp(src.slice(1, -2), 'i');
for (const n of ['Brew_5_Boil', 'Brew_3_Boil', 'Boil', 'boil', 'My_Boil']) assert.ok(re.test(n), `${n} is a Boil Process`);
for (const n of ['Pre_Boil_Gravity', 'Boiler', 'Brew_6_Whirlpool_and_Chill', 'Brew_4_Mash', 'BoilKettle_Fill', '']) assert.ok(!re.test(n), `${n} is not`);

// it shows when a Process starts, the button goes away once clicked, and the answer has a ✕
assert.match(app, /addEventListener\('started', e => boilAskOnStart\(JSON\.parse\(e\.data\)\.script\)\)/);
const fn = app.slice(app.indexOf('function boilAskLines'), app.indexOf('// Manual valves (Valve type Manual)'));
assert.ok(fn.includes("'🌡 Get Boil Temperature'"), 'the button words');
assert.ok(/onclick: guard\(async \(\) => \{\s*pop\(/.test(fn) && fn.includes('box.replaceChildren('), 'the button is gone once clicked (the pop-up takes its place)');
assert.ok(fn.includes("'🌡 Boil Temperature', st.note ? ['⚠ ' + st.note, ...boilAskLines(st)] : boilAskLines(st)"), 'it worked: a blue pop-up with the data');
assert.ok(fn.includes("pop('blue', st.note ? '🌡 Boil Temperature (standard day)'"), 'no report: blue too, a standard day, with the plain message');
assert.ok(fn.includes("'✔ Acknowledge'"), 'an Acknowledge button on the pop-ups');
assert.ok(fn.includes('(skn_Boil_Temp)'), 'it says skn_Boil_Temp is set');
assert.ok(css.includes('.boilAskNotice.blue { background: #1f4e9c;'), 'the same blue as every blue note');
assert.ok(fn.includes("api('POST', '/ui/boiltemp/test')"), 'it gets the report now');
assert.ok(fn.includes("can('operator')"), 'no button for a view only account');
assert.ok(fn.includes("'✕'"), 'the pop-up closes with ✕');
// a brewer may ask for the report (it changes no setting)
assert.ok(server.includes("if (p === '/ui/boiltemp/test') return 'operator';"), 'a brewer may get the report now');
// on top of everything (Rule 18.53)
assert.ok(ON_TOP.includes('#boilAskBox'), 'on top');
assert.ok(css.includes('#boilAskBox {') && /#brewTimers, #boilAskBox, #brainNotices/.test(css), 'styled, and a plain popover');
// written down
assert.ok(fs.readFileSync(path.join(ROOT, 'docs/Skynet_Rules.md'), 'utf8').includes('2.78 **Get Boil Temperature when the Boil starts**'));
assert.ok(fs.readFileSync(path.join(ROOT, 'help/238-boil-temperature.md'), 'utf8').includes('## Get Boil Temperature when the Boil starts'));
assert.ok(fs.readFileSync(path.join(ROOT, 'help/fr/238-boil-temperature.md'), 'utf8').includes("{#get-boil-temperature-when-the-boil-starts}"));
console.log('Get Boil Temperature tests passed');
