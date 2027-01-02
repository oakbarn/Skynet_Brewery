// No sideways scroll bar on a dialog (Rule 2.84; OakBarn Brewery, 2027-01-01: "This violates the No Horizontal Scrolling unless absolutely
// necessary. Check every dialog for horizontal scrolling and get rid of it."). A sweep of every ☰ Menu dialog and page and every Device
// and Widget Properties at 1920 x 1080 and 1366 x 768 found these; this test fails if their fixes are taken out.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const rule = sel => { const i = css.indexOf(sel + ' {'); assert.ok(i >= 0, `${sel} is styled`); return css.slice(i, css.indexOf('}', i)); };
// the table dialogs that share the Wiring Table's look grow with their table, up to the screen (no fixed width they scroll past)
const grow = rule('.wiringDlg:not(.wiringMain):not(.ivPartsDlg):not(.ivNamesDlg)');
assert.match(grow, /(^|[\s{;])width:\s*min-content/);
assert.match(grow, /min-width:\s*min\(1180px, calc\(100vw - 16px\)\)/);
assert.match(grow, /max-width:\s*calc\(100vw - 16px\)/);
// Manual to Motorized keeps its 1500 px (a selector at least as strong as the one above, or the 1180 would win)
assert.match(rule('.wiringDlg.valveSwitchDlg:not(.wiringMain):not(.ivPartsDlg):not(.ivNamesDlg)'), /min-width:\s*min\(1500px, calc\(100vw - 16px\)\)/);
// the Interview's Names page keeps its 1860 px, and on a 1366 px laptop its text boxes get narrower so its table fits (checked with a real import)
assert.match(css, /dialog\.ivNamesDlg \{ width: min\(1860px, 98vw\)/);
{ const i = css.indexOf('@media (max-width: 1700px) {\n  .ivNamesDlg input.ivLabel, .ivNamesDlg input.ivVoice'); assert.ok(i >= 0, 'the Names page narrows its boxes on a small screen');
  assert.match(css.slice(i, css.indexOf('}\n}', i)), /width: 9em/); }
// the Process list is as wide as its longest name (up to 440 px), not cut off with a sideways scroll
assert.match(rule('.split:has(> .scriptList)'), /grid-template-columns:\s*fit-content\(440px\)/);
assert.match(rule('.split > .scriptList'), /min-width:\s*260px/);
// no later rule puts a fixed width back on those dialogs
const after = css.slice(css.indexOf('.wiringDlg:not(.wiringMain):not(.ivPartsDlg):not(.ivNamesDlg) {'));
assert.doesNotMatch(after.slice(after.indexOf('}') + 1), /\.(ivImportDlg|mgPortsDlg|valveSwitchDlg)\s*\{[^}]*(^|[\s;{])width:\s*min\(/);
console.log('nosideways ok');
