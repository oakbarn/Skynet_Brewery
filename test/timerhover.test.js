// A Timer's ▶ ■ ↺ Set buttons show only while the mouse is on it; a tap shows them on a phone or tablet; its Label has Hover Help
// (Rule 1.32, OakBarn Brewery, 2026-12-19: "timer the bottom actions only appear on hover and then you can click", "Hover help on label")
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(css, /\.el\.timer \.btns \{ position: absolute;[^}]*visibility: hidden;[^}]*pointer-events: none; \}/, 'put away, over the bottom edge');
assert.match(css, /\.el\.timer \.btns button \{ pointer-events: auto; \}/);
assert.match(css, /\.el\.timer\.tmShow \.btns \{ visibility: visible; opacity: 1; \}/, 'a tap shows them');
assert.match(css, /@media \(hover: hover\) \{ \.el\.timer:hover \.btns \{ visibility: visible; opacity: 1; \} \}/, 'the mouse shows them');
assert.match(app, /n\.querySelector\('\.nm'\)\.dataset\.help = TIMER_LABEL_TIP/, 'Hover Help on its Label');
assert.match(app, /if \(t && pointerKind !== 'mouse' && !ev\.target\.closest\('\.btns'\)\) t\.classList\.toggle\('tmShow'\)/, 'a finger toggles them');
const fr = JSON.parse(fs.readFileSync(new URL('../public/hoverhelp-fr.json', import.meta.url), 'utf8'));
const tip = app.match(/const TIMER_LABEL_TIP = '([^']+)'/)[1];
assert.ok(fr[tip], 'its French balloon');
console.log('timer hover ok');
