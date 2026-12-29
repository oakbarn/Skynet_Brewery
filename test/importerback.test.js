// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Importer Back button (OakBarn Brewery, 2026-12-29: "back button does not work"). The "same name twice" pop-up opens over Boards and
// Tabs while the Import Copy is converted. It is a modal pop-up, so the page's own ◀ Back behind it can't be clicked. The pop-up now
// has its own ◀ Back (top and bottom, beside ✔ OK) that closes it and goes back to the Names page; Next there converts again.
// Re-opened from a page (Change the pick), Back closes it and leaves the page as it was.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'public', 'importer');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'importer.js'), 'utf8');

const dlg = html.match(/<dialog id="sameDlg">[\s\S]*?<\/dialog>/)?.[0] ?? '';
assert.ok(dlg, 'the same-name pop-up is in the page');
const backs = dlg.match(/<button[^>]*class="[^"]*sameBackBtn[^"]*"[^>]*>◀ Back<\/button>/g) ?? [];
assert.equal(backs.length, 2, 'the same-name pop-up has ◀ Back at the top and at the bottom');
assert.ok(dlg.indexOf('sameBackTop') < dlg.indexOf('sameOkTop'), 'Back sits left of OK at the top');
assert.ok(dlg.indexOf('id="sameBack"') < dlg.indexOf('id="sameOk"'), 'Back sits left of OK at the bottom');
for (const b of backs) assert.ok(/title="[^"]+"/.test(b), 'each Back has Hover Help');

const same = js.slice(js.indexOf('function sameNames('), js.indexOf("document.addEventListener('click'", js.indexOf('function sameNames(')));
assert.match(same, /\.sameBackBtn'\)\)\s*b\.onclick = \(\) => \{ d\.close\(\); done\('back'\); \}/, 'Back closes the pop-up and answers back');
assert.match(same, /done\('ok'\)/, 'OK answers ok');

const conv = js.slice(js.indexOf('async function convert('), js.indexOf('let saveTimer'));
assert.match(conv, /if \(await sameNames\(\) === 'back'\) \{ state\.converted = false; show\(4\); return; \}/, 'Back during the convert goes to the Names page and stops there');
assert.ok(conv.indexOf("=== 'back'") < conv.indexOf('await io3Pop()'), 'no more pop-ups after Back');
assert.match(js, /if \(await sameNames\(true\) === 'back'\) return;/, 'Back on a re-opened pop-up leaves the page as it was');

// the page's own Back while the convert runs still goes to Names, and from the Interfaces step too
assert.match(js, /\['#back5', '#back5a'\]\) \$\(id\)\.onclick = \(\) => state\.sub5 === 'if' \|\| state\.sub5 === 'busy' \? show\(4\)/);
console.log('importerback: the same-name pop-up has a working ◀ Back');
