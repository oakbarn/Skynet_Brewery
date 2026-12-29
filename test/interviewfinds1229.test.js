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
console.log('interviewfinds1229 tests passed');
