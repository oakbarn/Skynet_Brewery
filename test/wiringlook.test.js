// The Wiring Table's look (OakBarn Brewery, 2027-01-01 picture): the Tab column wrapped to three lines ("BH: Brew House"), the Name
// column was cut off with a sideways scroll, and rows showed above the headings while scrolling. Fails if any of these comes back.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const rule = sel => { const i = css.indexOf(sel + ' {'); assert.ok(i >= 0, `${sel} is styled`); return css.slice(i, css.indexOf('}', i)); };
// as wide as the screen (OakBarn Brewery: "Make this dialog as wide to fit the screen"; no fixed 1180 px)
assert.match(rule('.wiringDlg.wiringMain'), /(^|[\s{;])width:\s*calc\(100vw - 16px\)/);
assert.match(rule('.wiringDlg.wiringMain'), /max-width:\s*calc\(100vw - 16px\)/);
// data on one line ("When Possible, No word wrap of Data in a field"); only the warning lines under a row may wrap
assert.match(rule('.wiringMain .wiringTable td'), /white-space:\s*nowrap/);
// the table scrolls in its own box, headings stuck at its top
assert.match(rule('.wiringMain .wiringScroll'), /overflow:\s*auto/);
assert.match(rule('.wiringMain .wiringScroll .wiringTable thead th'), /top:\s*-1px/);
const fn = app.slice(app.indexOf('async function wiringDialog()'), app.indexOf('// ---------------------------------------------------------------- import'));
assert.match(fn, /class: 'wiringDlg wiringMain'/, 'the Wiring Table dialog has its own look');
assert.match(fn, /h\('div', \{ class: 'wiringScroll' \}, h\('table'/, 'its table sits in the scroll box');
// a laptop (1366 x 768) too: the Port list and typing boxes are narrower there, so the Name still shows with no sideways scroll
const lap = css.slice(css.indexOf('@media (max-width: 1700px)'));
assert.ok(css.includes('@media (max-width: 1700px)') && /\.wiringMain \.wiringTable select\.pinSel \{ max-width:/.test(lap), 'narrower Port lists on a laptop');
console.log('wiringlook ok');
