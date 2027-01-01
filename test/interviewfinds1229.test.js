// Setup Interview test finds of 2026-12-29 (OakBarn Brewery testing PR1062): each fails if the fix is undone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const app = rd('public/app.js'), css = rd('public/style.css');
const bp = await import('../public/blockedpop.js'), si = await import('../public/setupinterview.js');

// 1. "No boxes red before or after pop up": the Try it boxes on 1.3, 1.4's box to try and every Tick Box page's boxes are red until answered
assert.ok(app.includes("class: 'setupTicks' + (live && tickTry < 0 ? ' setupTicksMust' : '')"), '1.3 Try it row red until one is ticked');
assert.ok(app.includes("'setupDropLook picked setupDropBox' + (dropTry < 1 ? ' setupMustBox' : '')"), '1.4 box to try red until a different flavor');
assert.ok(app.includes("(on == null ? ' setupTicksMust' : '')"), 'Tick Box question red until one is ticked');
assert.ok(/\.setupTicksMust \.setupTick input\[type=checkbox\] \{ outline: 3px solid var\(--bad\)/.test(css) && /\.setupDropBox\.setupMustBox \{ border: 2px solid var\(--bad\)/.test(css), 'the red look');
// the pop-up keeps the button's own words even after Hover Help moved its title into data-help
const btn = (o = {}) => ({ dataset: o, title: '', getAttribute: () => null });
assert.deepEqual(bp.blockedWords(btn({ help: 'Not available until you tick one of the Try it boxes.' })), [bp.BLOCKED_WORDS, 'Not available until you tick one of the Try it boxes.']);
assert.deepEqual(bp.blockedWords(btn({ greyTitle: 'Pick one.' })), [bp.BLOCKED_WORDS, 'Pick one.']);
assert.deepEqual(bp.blockedWords(btn()), [bp.BLOCKED_WORDS, bp.BLOCKED_GENERAL]);
// nothing red on the page: no "Marked in Red" words
assert.deepEqual(bp.blockedWords(btn(), false), [bp.BLOCKED_NO_RED, bp.BLOCKED_NO_RED_GENERAL]);
assert.ok(!/red/i.test(bp.BLOCKED_NO_RED + bp.BLOCKED_NO_RED_GENERAL));
assert.ok(rd('public/blockedpop.js').includes('blockedWords(b, pageHasRed(b, doc))'), 'the watcher asks whether anything is red');

// 2. 1.4: his Mandatory words under Try it, in a column so they show (they were placed off the page)
assert.ok(si.SETUP_DROP.mustWhy.startsWith('Trying it is Mandatory. Next will have Do Not Enter until you do.') && si.SETUP_DROP.mustWhy.endsWith('the better the Brewery will match you.'));
assert.ok(app.includes("h('div', { class: 'setupDropWords' }, h('b', {}, D.tryIt), ...(dropTry < 1 ? [h('p', { class: 'setupMustWhy' }, D.mustWhy)] : []))") && /\.setupDropWords \.setupMustWhy \{ position: static/.test(css));

// 3. 4.2: Check the dimensions shows live in red under the worked out Volume, same limits as the pop-up at Next
const chk = si.volCheckOf({ diameter: 15.5, vheight: 27.625, volume: 16 }, 'US');
assert.ok(chk && chk.text === 'The calculated Volume is 6.6 gallons more than the Purported Volume.', JSON.stringify(chk));
assert.ok(app.includes("calcWarn.textContent = chk && v.volOk !== chk.key ? 'Check the dimensions: ' + chk.text : '';"), 'live red line');
assert.ok(app.includes("if (chk && sz.volOk !== chk.key) return askBig('Check the dimensions'"), 'the pop-up at Next stays');
const kept = si.sizeClean({ diameter: 15.5, vheight: 27.625, volume: 16, volOk: si.volKeyOf({ diameter: 15.5, vheight: 27, volume: 16 }) }, 'US');
assert.ok(!kept.volOk, 'an old Keep these dimensions does not cover changed numbers');

// 4. No scroll bar at 1920 x 1080 (about 940 px of page): the Interview 1300 px wide, a vessel's parts on one row, the Vessel Layout's
// "=" picture beside the Tick Boxes (checked in a real browser with every part ticked: page 4.2 and the pop-up have no scroll bar)
assert.ok(css.includes('.miniDlg.setupDlg { max-width: min(1300px, calc(100vw - 32px)); }'), 'Interview 1300 px');
assert.ok(css.includes('.setupDlg .setupTicks.setupMulti.setupMultiOne { grid-template-columns: none; grid-auto-flow: column;') && app.includes("(rowCh.length > 6 ? ' setupMultiOne' : '')") && app.includes("mch.length > q.tickRow && window.innerWidth < 1500 ?"), 'parts on one row');
assert.ok(css.includes('.vesselLayout .vesselLayoutMatch { flex-direction: row;') && css.includes('.vesselLayout .vesselLayoutPic svg { max-height: 30vh; }'), 'Vessel Layout side by side');
// 5. Vessel Layout: its vessel's Label at the top; Mid Low Left/Right names inside the vessel
assert.equal(si.layoutTitle('Vessel 2 of 3 (Mash Tun)'), 'Vessel Layout: Mash Tun (Vessel 2 of 3)');
assert.equal(si.layoutTitle('Vessel 2 of 3'), 'Vessel Layout: Vessel 2 of 3');
assert.equal(si.layoutTitle(''), 'Vessel Layout');
{ const svg = si.vesselLayoutSvg({}), W = 220, M = 120;
  for (const m of svg.matchAll(/<text x="([\d.]+)" y="[\d.]+" text-anchor="(\w+)"[^>]*>(?:Mid Low (Left|Right))<\/text>/g)) {
    const x = +m[1], panel = Math.floor(x / (W + 2 * M)), x0 = panel * (W + 2 * M) + M;
    assert.ok(m[3] === 'Left' ? m[2] === 'start' && x > x0 : m[2] === 'end' && x < x0 + W, `Mid Low ${m[3]} inside the vessel`); } }
// 6. 5.9 How many Pumps starts on the pumps counted (the imported ones) while blank
assert.ok(app.includes("if (q.id === 'mfPumps' && !answered.has(q.id) && pumpTotalOf(a.pumpTotal) != null && mfPumpsAt !== a.pumpTotal) { a[q.id] = String(pumpTotalOf(a.pumpTotal)); mfPumpsAt = a.pumpTotal; }"));
// 7. Copy Fermentor: Use Suggested goes with it, with this fermentor's own name; a typed Label never
assert.equal(si.copyFermentor({ f1Type: 'conical', f1Label: 'Fermentor 1' }, 1, 2).f2Label, 'Fermentor 2');
assert.equal(si.copyFermentor({ f1Type: 'conical', f1Label: 'Big Bertha' }, 1, 2).f2Label, undefined);
// 8. 4.7 Gas Burner: a gas valve Skynet runs, an igniter (not Hand Lit) and a probe start on Hysteresis; a picked Method stays; Hand Lit Direct only
assert.ok(app.includes("const start = w._skyHeat !== true ? MANUAL_CONTROL : sky.includes('hysteresis') ? 'hysteresis' : sky[0];") && app.includes("(!w.heaterMethodPicked && w.heaterMethod !== start)") && app.includes("if (t.dataset.k === 'heaterMethod') obj.heaterMethodPicked = true;"));
assert.ok(si.vesselBoxClean({ heaterMethod: 'onoff', heaterMethodPicked: true }).heaterMethodPicked === true, 'the pick is kept');
const gb = await import('../public/gasburner.js');
assert.deepEqual(gb.gasMethodChoices({ igniter: 'pilot', sky: true, probe: true })[1], 'hysteresis');
assert.deepEqual(gb.gasMethodChoices({ igniter: 'hand', sky: true, probe: true }), ['onoff'], 'Hand Lit: Direct only (Rule 6.49)');
assert.ok(!gb.gasMethodChoices({ igniter: 'pilot', sky: true, probe: false }).includes('hysteresis'), 'no probe: no Hysteresis');
console.log('interviewfinds1229 tests passed');
// 9. Your Interfaces: one line each, the button at the right reading Change Interface n Connection Settings, lined up
{ const app2 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css2 = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.ok(app2.includes("`✎ Change Interface ${n} Connection Settings`") && app2.includes("h('div', { class: 'setupIfaceSum setupIfaceLine' }, h('b', { class: 'setupIfaceNum' }, `Interface ${n}`)"));
  assert.ok(/\.setupIfaceLine \{ display: grid; grid-template-columns: max-content minmax\(0, 42em\) 24em;/.test(css2), 'the buttons in one column');
  console.log('Your Interfaces one line each ok'); }
// 10. Page 6.3 (Rules 2.75 and 6.46 changed, "A, change Rules"): Start Over on the Plan page only, ↩ Choose a different Manifold only on
// the Manifold step's pages, 📥 hidden once an import brought the Interfaces; the Connection Settings pop-up; an imported Board greyed out
{ const app3 = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app3.includes("if (!done && ctx.importFound && q.id === 'potKind' && a.potKind === 'import'"), 'Start Over: Plan page only');
  assert.ok(!/\|\| q\.id === 'interfaceCount'\)\s*&& startOverLoses/.test(app3), 'not on How many Interfaces');
  assert.ok(app3.includes("if (j >= 0 && j < at && q.step === 'Manifold') body.append(h('p', {}, h('button', { type: 'button', class: 'setupMfAgain',"), 'Manifold pages only');
  assert.ok(app3.includes("if (q.id === 'interfaceCount' && !ctx.defaults?.importPorts?.items?.length) (p =>"), '📥 hidden after an import');
  assert.ok(app3.includes("title: set ? `Interface ${n}: Connection Settings` : `Interface ${n}: Add Interface`, okWord: set ? 'Save' : '', lockBoard: importFilled.has(`iface${n}`) && BOARDS.some(([b]) => b === v.board)"));
  assert.ok(app3.includes("tip: lockBoard && o.board ? IFACE_BOARD_LOCK_TIP : IFACE_TIP.board, ...(lockBoard && o.board ? { disabled: true } : {})"), 'the Board greyed out with the ⛔');
  assert.ok(app3.includes("b.textContent = okWord || (old ? 'Save' : 'Add')"));
  const rules = fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
  assert.ok(rules.includes('Start Over and Import File is on the **Plan page only**') && rules.includes('On every page of the Manifold step after it'));
  console.log('page 6.3 and Connection Settings ok'); }
