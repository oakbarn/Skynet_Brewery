// Rule 2.83: a Yes / No pop-up (the shared choose box) starts on Yes, not on the ☰ in its corner
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const body = app.slice(app.indexOf('function choose(title, buttons, current, same = false) {'), app.indexOf('function chooseDrop('));
assert.match(body, /val === true && \/\^Yes\\b\/\.test\(label\) \? \{ 'data-yes': '' \}/, 'only a true button named Yes is marked');
assert.match(body, /d\.showModal\(\);\s*\/\/[^\n]*\n[^\n]*\n\s*d\.querySelector\('\.vdBtns button\.onb\[data-yes\]'\)\?\.focus\(\);/, 'Yes gets the focus after the box opens');
// the Yes / No questions that use it
for (const q of [/Do you want to save \$\{list\} as defaults for future vessel builds\?[^\n]*\[\['Yes', true\], \['No', false\]\]/, /Make \$\{label\} the Default Temperature Probe\?[^\n]*\[\['Yes', true\], \['No', false\]\]/, /\[\['Yes, copy them', true\], \['No', false\]\]/]) assert.match(app, q);
const rules = readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
assert.match(rules, /^2\.83 \*\*A Yes \/ No pop-up starts on Yes\*\*/m);
console.log('yesfocus: ok');
