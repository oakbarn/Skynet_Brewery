// Brew House fixes of 2026-12-28 (OakBarn Brewery markups after PR 1055)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
// 👁 Preview draws from the Build itself: its Labels and its own pictures (a Playwright Preview showed "Pump_1" and the burners as grey
// boxes before, "Pump 1" and the burner pictures after)
assert.match(app, /const shownName = \(e, v\) => editing \|\| previewing \? \(e\.label \|\| e\.name\)/);
assert.match(cut('function fillEl(n, e0) {', 'setRich(nm, shownName'), /const v = editing \|\| previewing \? \{ \.\.\.v0, image: e0\.backpath/);
// ➖ Red valves to pipes with no red-circled valve joins the valves with open (red) ends (a Playwright run: 3 Manifold valves let go and
// moved 6 px: all 6 ends joined again), and names what is still open
assert.match(cut('function redAllToPipes() {', '\n}\n'), /if \(!all\.length\) return valveEndsJoin\(\);/);
const vj = cut('function valveEndsJoin() {', '\n}\n');
assert.match(vj, /snapOpenEnd\(g\)/); assert.match(vj, /rejoinEnds\(new Set\(ends\.map\(e => e\.id\)\)\)/); assert.match(vj, /splitPipeFor\(g\)/);
assert.match(vj, /Still open \(red\)/);
// the fermentor leg with no Fermentor Tab to link to ends in a QD hose, never a Tab Link with no partner (an "Open end")
const pm = cut('function premadeLay(', '\n}\n');
assert.match(pm, /const fermTab = !!fermWs && fermWs !== ws && draft\.workspaces\.some\(w => w\.name === fermWs\);/);
assert.match(pm, /const linkEnd = c => \{ if \(plan\.fermQd \|\| !fermTab\) \{/);
console.log('brewhousefixes ok');
// back from 👁 Preview no join is let go while the vessel parts are put back to size (an Abenaki import build: Preview then Back to building
// lost the Mash Tun's Sparge Return valve and Elbow joins, 119 joins -> 115; 119 after)
assert.match(cut('function setPreview(on) {', '\n}\n'), /holdJoins = true; try \{ renderTabs\(\); renderWs\(\); \} finally \{ holdJoins = false; \}/);
assert.match(app, /if \(editing && draft && !drag && !holdJoins && !previewing\) dropLooseDirect\(draft\);/);
// every redraw clears the grey gauge places too (each redraw left the old ones behind: 6 grey boxes per gauge, the oldest one moved with it)
assert.match(app, /ws\.querySelectorAll\('\.el,\.gfx,\.flowHot,svg\.pipeL,\.gaugeSlot'\)\.forEach/);
console.log('brewhousefixes preview + gauge places ok');
// a Flow Meter place with no meter built in it: one solid pipe at the end of Save and Build all, so the upper pipe still flows
{
  const src = app.slice(app.indexOf('function closeFlowPlaces'), app.indexOf('function meterFitsIntoPipes'));
  const T = new Function(`let draft = { graphics: [] }; let n = 0; const ipCenter = g => [g.x + 15, g.y + 15]; const clone = o => JSON.parse(JSON.stringify(o));
    const newId = () => 'n' + (++n); const giveName = g => { g.name = 'Pipe_new'; };
    ${src} return { closeFlowPlaces, get draft() { return draft; } };`)();
  const A = { id: 'A', kind: 'ip', fitting: 'coupling', flowPlace: 'sparge', workspace: 'B', x: 85, y: 85 }, B = { id: 'B', kind: 'ip', fitting: 'coupling', flowPlace: 'sparge', workspace: 'B', x: 145, y: 85 };
  const pa = { id: 'pa', kind: 'pipe', workspace: 'B', points: [[0, 100], [100, 100]], from: 'tee1', to: 'A', size: '1.5' }, pb = { id: 'pb', kind: 'pipe', workspace: 'B', points: [[160, 100], [300, 100]], from: 'B', to: 'tee2' };
  const lone = { id: 'C', kind: 'ip', fitting: 'coupling', flowPlace: 'wort', workspace: 'B', x: 0, y: 0 };      // its partner already taken by a meter
  T.draft.graphics.push(A, B, pa, pb, lone); T.closeFlowPlaces();
  const g = T.draft.graphics; assert.ok(!g.includes(A) && !g.includes(B) && !g.includes(pa) && !g.includes(pb), 'the open ends and their two pipes are gone');
  const one = g.find(p => p.kind === 'pipe'); assert.deepEqual([one.from, one.to, one.points, one.straight, one.size], ['tee1', 'tee2', [[0, 100], [300, 100]], true, '1.5'], 'one straight pipe from fitting to fitting');
  assert.ok(g.includes(lone), 'a place with one end left (its meter put in) is not touched');
  assert.match(app, /meterFitsIntoPipes\(draft\.graphics\.filter\(x => !was0\.has\(x\.id\) && isMeterFit\(x\)\)\);[^\n]*\n  closeFlowPlaces\(\);/, 'after the meters went in');
}
// a Flow Meter slid along its pipe up to a Tee: the pipe it left behind joins on to it, and the short pipe it sat on goes (no break, no red ends)
{
  const src = app.slice(app.indexOf('function lineMerge'), app.indexOf('function tcFitOnPipe'));
  const T = new Function(`let draft = { graphics: [] }; const joined = [];
    const tcArms = u => ({ arms: [{ id: 'mL', c: [525, 100], v: [-1, 0] }, { id: 'mR', c: [600, 100], v: [1, 0] }] });
    const pipesOn = (id, ws) => draft.graphics.filter(p => p.kind === 'pipe' && (p.from === id || p.to === id));
    const ownCoupling = (id, pipe) => null; const joinIpType = (d, p, k) => joined.push(p.id + k);
    ${src} return { lineMerge, get draft() { return draft; }, joined };`)();
  const toTee = { id: 'j', kind: 'pipe', workspace: 'B', straight: true, direct: true, points: [[600, 100], [600, 100]], from: 'mR', to: 'teeArm' };
  const stub = { id: 'stub', kind: 'pipe', workspace: 'B', straight: true, points: [[525, 100], [470, 100]], from: 'mL', to: null };
  const back = { id: 'back', kind: 'pipe', workspace: 'B', straight: true, points: [[300, 100], [395, 100]], from: 'elbow', to: null };
  const other = { id: 'other', kind: 'pipe', workspace: 'B', straight: true, points: [[200, 160], [250, 160]], from: 'x', to: null };      // not on the line
  T.draft.graphics.push(toTee, stub, back, other);
  assert.equal(T.lineMerge({ workspace: 'B' }), 1, 'one pipe joined on');
  assert.ok(!T.draft.graphics.includes(stub), 'the short pipe it sat on is gone');
  assert.deepEqual([back.from, back.to, back.points], ['elbow', 'mL', [[300, 100], [525, 100]]], 'the pipe behind runs on to the meter');
  assert.deepEqual(other.points, [[200, 160], [250, 160]], 'a pipe off the line is not touched');
  assert.match(app, /const merged = lineMerge\(u\);/, 'done each time a fitting is put on a pipe');
}
// every reading with a grey place along the top of the Tab, in one row (OakBarn Brewery, 2026-12-28, his Brew House picture: "They
// should all be at the top"; "In order"): each vessel's reading stays above its vessel, the others fill the places between and beside
// them, none on another; one sent to another Tab takes the first free place along that Tab's top and the rest stay put
{
  const src = app.slice(app.indexOf('function gaugeTidy('), app.indexOf('\n}\n', app.indexOf('function gaugeTidy(')) + 3);
  const T = new Function(`let draft = { graphics: [], elements: [], workspaces: [{ name: 'BH', width: 1920 }, { name: 'FE', width: 1920 }] };
    const BUILD_AREAS = { vessel: { x: 520, y: 0 } }, GAUGE_SLOT_H = 86, GAUGE_SLOTS = 7, VESSEL_LABEL_H = 26;
    const gaugeSlotW = VR => Math.floor((VR - BUILD_AREAS.vessel.x) / GAUGE_SLOTS), isUnit = () => false;
    const isGaugeEl = e => !!e && !e.kind && (e.type === 'temperature' || e.type === 'flowMeter') && ['lcd', 'led', 'dial', 'bar'].includes(e.look);
    ${src} return { gaugeTidy, get draft() { return draft; } };`)();
  const d = T.draft, g = (name, type, x, y, ws = 'BH') => ({ name, type, look: 'lcd', workspace: ws, x, y, w: 177, h: 74, gaugeSlot: [183, 86] });
  const vs = [1110, 1440, 1770].map((x, i) => ({ name: 'V' + i, kind: 'vessel', workspace: 'BH', x, y: 112, w: 104, h: 134 }));
  const ves = vs.map((v, i) => Object.assign(g('T' + i, 'temperature', v.x + 52 - 85, 6), { w: 170 }));
  const rest = [g('Sparge', 'flowMeter', 520, 6), g('Lauter', 'flowMeter', 709, 6), g('Cntl', 'temperature', 898, 6), g('HERMS', 'temperature', 1250, 6), g('Ambient', 'temperature', 520, 990)];
  d.graphics.push(...vs); d.elements.push(...ves, ...rest);
  const before = ves.map(e => [e.x, e.y]);
  T.gaugeTidy('BH', 1900, vs);
  assert.deepEqual(ves.map(e => [e.x, e.y]), before, 'a vessel\'s reading stays right above its vessel');
  const all = [...ves, ...rest], box = e => [e.x + e.w / 2 - e.gaugeSlot[0] / 2, e.x + e.w / 2 + e.gaugeSlot[0] / 2];
  assert.ok(all.every(e => e.y + e.h <= 86), 'all of them in the top row: ' + all.map(e => e.name + '@' + e.y).join(' '));
  for (const a of all) for (const b of all) if (a !== b) { const [l1, r1] = box(a), [l2, r2] = box(b); assert.ok(r1 <= l2 || r2 <= l1, `${a.name} and ${b.name} overlap`); }
  assert.ok(rest[0].x < rest[1].x && rest[1].x < rest[2].x, 'the flow meters first, left to right');
  // the Control Box reading sent to the Fermentor Tab: it alone moves, to that Tab's top; the Brew House readings stay where they are
  const bh = all.filter(e => e !== rest[2]).map(e => [e.name, e.x, e.y]);
  d.graphics.push({ name: 'F1', kind: 'vessel', workspace: 'FE', x: 520, y: 0, w: 300, h: 80 });
  rest[2].workspace = 'FE'; T.gaugeTidy('FE', 1900, [], rest[2]);
  assert.ok(rest[2].x >= 820 && rest[2].y + rest[2].h <= 86 * 2, 'first free place along the Fermentor Tab\'s top, clear of what is there: ' + [rest[2].x, rest[2].y]);
  assert.deepEqual(all.filter(e => e !== rest[2]).map(e => [e.name, e.x, e.y]), bh, 'the other readings stay put');
  console.log('brewhousefixes gauge row ok');
}
// Finish Build makes a build that already fits inside the Tab no smaller, and a straight pipe a pixel or two out of line after the build
// was made smaller to fit is put back in line (an Abenaki import build: 2 joins red after Finish Build; 0 after)
{
  const f = cut('function fitInto(items, to) {', '\nfunction reseatJoins');
  assert.match(f, /if \(b\[0\] >= 0 && b\[1\] >= 0 && b\[2\] <= \(\+to\.width \|\| 1600\) && b\[3\] <= \(\+to\.height \|\| 900\)\) return false;/);
  // and stays level or upright: a pipe a pixel off level was let go when the Schema was opened again (an Abenaki import build saved,
  // restarted, opened: the Elbow to Tee pipe ended on a loose coupling)
  assert.match(f, /if \(Math\.abs\(ddx\) <= 2 && Math\.abs\(ddy\) <= 2\) \{ p\.points = \[\[\.\.\.a\], Math\.abs\(ddy\) >= Math\.abs\(ddx\) \? \[a\[0\], c\[1\]\] : \[c\[0\], a\[1\]\]\]; continue; \}/);
  assert.match(f, /if \(Array\.isArray\(x\.gaugeSlot\)\) x\.gaugeSlot = x\.gaugeSlot\.map\(v => sz\(\+v \|\| 0\)\);/);
  console.log('brewhousefixes fit ok');
}
// a Device Save and Build all made is not "new" in its dialog: opening an imported 1-Wire probe before the first Save layout and pressing
// Save no longer refuses over a Port clash the build already asked about (an Abenaki import build: "DS18B20 probes need pin 4 ... but
// BR_4_DI_FLOAT~SWITCH_BH uses it" on Save of the Control Box probe; it saved after)
{
  assert.match(app, /const brewBuilt = new WeakSet\(\);/);
  assert.match(cut('async function buildBrewery(a, how) {', '\nasync function '), /if \(editing && draft\) await saveLayout\(\);\n  if \(editing && draft\) for \(const e of draft\.elements\) brewBuilt\.add\(e\);/);
  assert.match(app, /const isNew = !S\.config\.elements\.some\(x => x\.name === item\.name\) && !brewBuilt\.has\(item\) && !\(S\.config\.buildDraft\?\.elements \|\| \[\]\)\.some\(x => x\.name === item\.name\);/);
  console.log('brewhousefixes built ports ok');
}
