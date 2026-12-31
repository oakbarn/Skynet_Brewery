// Setup Interview test finds of 2026-12-31 (OakBarn Brewery testing PR1094 with his imported brewery): each fails if the fix is undone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const si = await import('../public/setupinterview.js');

// 1. 4.2: "I changed the Element location but it did not change on the layout". On the joined vessel page the parts question copies the
// vessel's parts after the Heat question drew, so the element's Where on the vessel? wrote to a copy nobody kept: the Vessel Layout and the
// built vessel kept the old place. It writes to the vessel's parts as they are now, saves and redraws.
assert.ok(app.includes("onchange: e => { (a[pl.parts] = a[pl.parts] || {})[pl.part] = e.target.value; dropBoxHeater(a, pl.parts, pl.part); persist(); draw(); } }, ...ELEMENT_SPOT_GROUPS"), 'element place goes into the live parts');
assert.ok(!app.includes("onchange: e => { pv[pl.part] = e.target.value; }"), 'never into the stale copy');
// ... and on 4.3 (his second picture: "Element Location did not change here either"): a move on 4.2 or the Vessel Layout drops the box's own
// Where; a Where picked on 4.3 is the parts' place too, so 4.2 and the Vessel Layout show it coming back
assert.ok(app.includes("dropBoxHeater(a, pl.parts, pl.part); persist(); draw();") && app.includes("moved = pv => { for (const k of Object.keys(was)) if (pv[k] !== was[k]) dropBoxHeater(a, q.id, k); }"));
assert.ok(app.includes("for (const [pk, f] of Object.entries(BOX_HEATER_OF)) if (pt[pk] && isHeaterPlace(work[f]) && work[f] !== pt[pk] && !spotTakenBy(pt, work[f], pk)) { pt[pk] = work[f]; ch = true; }"));
// the built vessel: interviewPot puts the element where the parts say when the box has no Where of its own
{ const a = { units: 'US', vesselCount: '3', v1Use: 'hlt', v1Label: 'HLT', v1Heat: 'element', v1Parts: { element: 'blc', probe: 'fmlc' } };
  assert.equal(si.interviewPot(a, 'v1').heater, 'blc');
  assert.equal(si.interviewPot({ ...a, v1Box: { heater: 'bmlr' } }, 'v1').heater, 'bmlr', 'a Where kept on the box wins, so a move must drop it'); }

// 2. The Vessel Layout covers the whole Interview (both Next buttons), and holds the Heating Element's place (its tick locked)
assert.ok(app.includes('function coverInterview(p) {') && app.includes('  coverInterview(p);\n}'));
assert.ok(app.includes("r.splice(at < 0 ? r.length : at, 0, ['element', partWord('element')]);") && app.includes("...(k === 'element' ? { disabled: true, title: 'Ticked by How is it heated? (Internal Electric Element)' } : {})"));
assert.ok(si.SPOT_GROUPS.element === si.ELEMENT_SPOT_GROUPS, 'the same places as under How is it heated?');

// 3. 4.3's first row: 3 decimals show, a smaller Units box, Dead Space and Use 3 in, one answer with the Size page
assert.ok(app.includes("_ivUnits: a.units === 'Metric' ? 'Metric (L, cm)' : 'US (gal, in)'"));
assert.ok(app.includes("[['deadDepth', 'Dead Space', 'num', null, false, false, { tip: 'From the top of the vessel down to what stays in it.' }],"));
assert.ok(app.includes("deadDepth: sz.deadDepth ?? '', use3: !!sz.use3,") && app.includes("nz.deadDepth = work.deadDepth ?? ''; nz.use3 = !!work.use3;"));
assert.ok(css.includes('input[data-k="diameter"], .setupDlg .ivVesselBox .fldPair.ivSizeRow > input[data-k="deadDepth"] { flex: none; width: 5.5em; }') && css.includes('input[data-k="_ivUnits"] { flex: none; width: 8.5em; }'));
console.log('interviewfinds1231 ok');
