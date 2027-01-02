// One Pot builds (OakBarn Brewery, 2027-01-01, his One Pot Save and Build all: "Totally wrong from the interview"; "I deleted all the hoses
// and this is what it should have looked like"; "need the Spigot with IP and as manual valve"; "we need the stoves by themselves"): each
// fix here fails if it comes back ("When something is fixed, do not break it!")
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const vp = await import('../public/vesselpot.js');
const si = await import('../public/setupinterview.js');

// the Spigot: a real opening with its IP, low on the pot's right side, so its hose hangs beside the stove
{ const w = { ...vp.potStart({ diameter: 3.875, vheight: 7.75 }), outlet: 'spigot' }, s = vp.potSpots(w).find(p => p.key === 'outlet');
  assert.ok(s && s.name === 'Spigot', 'the Spigot has its IP');
  const [, right] = vp.potWalls(w); assert.ok(s.x > 0.5 && s.x <= right, 'on the right side'); assert.ok(s.y > 0.6, 'low');
  assert.ok(vp.POT_OUTLET.some(([k, t]) => k === 'spigot' && /^Front Low Right/.test(t)), 'listed with its place words (Rule 2.80)');
  const a = si.onePotFill({ potKind: 'one', onePot: { outlet: 'spigot' }, vesselLabel: 'My Brew Pot', vesselHeat: 'gasstove' });
  const pot = si.interviewPot(a, 'vessel');
  assert.equal(pot.outlet, 'spigot', 'a One Pot with a Spigot gets it'); assert.equal(pot.outletValve, 'mball', 'its Manual Valve');
  assert.equal(si.interviewPot(si.onePotFill({ potKind: 'one', onePot: { outlet: 'ball' }, vesselHeat: 'gasstove' }), 'vessel').outlet, 'spigot', 'a Ball Valve the same');
  assert.equal(si.interviewPot(si.onePotFill({ potKind: 'one', onePot: { outlet: 'none' }, vesselHeat: 'gasstove' }), 'vessel').outlet, 'none', 'No Outlet: none');
  assert.notEqual(si.interviewPot({ v1Parts: { skirt: 'flc' } }, 'v1').outlet, 'spigot', 'other vessels keep their outlet'); }

// the build always gets the Plan's spigot, and names it
assert.match(app, /if \(a\?\.potKind === 'one'\) a = onePotFill\(\{ \.\.\.a \}\);/, 'the Plan answers reach the build');
assert.match(app, /v\.label = `\$\{String\(g\.label \|\| g\.name \|\| ''\)\.trim\(\)\} \$\{a\.onePot\?\.outlet === 'ball' \? 'Ball Valve' : 'Spigot'\}`/, 'My Brew Pot Spigot, not wgt_MV');

// the stoves by themselves: their own pictures, the pot standing on them, no Label over them
for (const n of ['Gas_Stove_Off', 'Gas_Stove_On', 'Electric_Stove_Off', 'Electric_Stove_On']) {
  const svg = fs.readFileSync(new URL(`../media/Images/Skynet/Other_Equipment/${n}.svg`, import.meta.url), 'utf8');
  assert.match(svg, /viewBox="0 0 200 84"/); assert.doesNotMatch(svg, /<text/, 'no text: its Display Name shows');
  assert.doesNotMatch(svg, /M38 42 V204|width="140" height="186"/, 'no kettle drawn on it');
  assert.ok(fs.readFileSync(new URL('../lib/skynetpicids.json', import.meta.url), 'utf8').includes(`Other_Equipment/${n}.svg`), 'numbered');
  assert.ok(fs.readFileSync(new URL('../lib/picgroups.js', import.meta.url), 'utf8').includes(`'${n}.svg'`), 'in its group');
  assert.ok(fs.readFileSync(new URL('../docs/Image_Library.md', import.meta.url), 'utf8').includes(`| \`${n}.svg\``), 'in the Image Library');
}
for (const n of [245, 246, 247, 248]) assert.ok(fs.readFileSync(new URL('../lib/skynetpicids.json', import.meta.url), 'utf8').includes(`"id": ${n},`), 'the kettle pictures stay');
assert.match(app, /const STOVE_PICS = \{ gasstove: \{ off: 'Images\/Skynet\/Other_Equipment\/Gas_Stove_Off\.svg', on: 'Images\/Skynet\/Other_Equipment\/Gas_Stove_On\.svg' \},\n  electricstove: \{ off: 'Images\/Skynet\/Other_Equipment\/Electric_Stove_Off\.svg'/);
assert.match(app, /imageOff: stove\.off, imageOn: stove\.on, w: sw, h: sh, x: u\.x \+ Math\.round\(\(\(u\.w \|\| sw\) - sw\) \/ 2\), y: u\.y - 30, hideValue: true, hideName: true, stoveTop: true/, 'under the pot, as wide as it and a little more, no Label');
assert.match(app, /MANUAL_BURNER_HEATS\.includes\(heat\), STOVE_PICS\[heat\] \|\| null\)/);
assert.match(app, /if \(w\.base && mode !== 'build' && STOVE_PICS\[w\.base\]\)/, 'the Interview pot picture stands on the same stove');

// Just a hose on the spigot: down beside the stove, never across it; the pot in the middle
assert.match(app, /if \(!pump\) mkHose\(end\?\.id \?\? null, sR != null && c\[0\] < sR \+ 10 \? \[c, \[sR \+ 12, c\[1\] \+ 14\], \[sR \+ 12, sB \+ 120\]\] : \[c, \[c\[0\], c\[1\] \+ 120\]\]\);/);
assert.match(app, /const dx = Math\.round\(\(BUILD_AREAS\.vessel\.x \+ tabVR\(ws\)\) \/ 2 - \(\(\+g\.x \|\| 0\) \+ \(\+g\.w \|\| 200\) \/ 2\)\);/, 'in the middle of the Vessel Reservation Area');
// Hose, Transfer Pump, hose: both hoses joined to the pump, named Transfer Pump
assert.match(app, /pump\.label = 'Transfer Pump';/);
assert.match(app, /const h1 = mkHose\(end\?\.id \?\? null, \[c, \[x1, c\[1\] \+ 14\], \[x1, Math\.round\(inIp\.c\[1\]\)\], inIp\.c\.map\(Math\.round\)\]\); h1\.to = inIp\.id;/);
assert.match(app, /const h2 = mkHose\(outIp\.id,/);

// the One Pot Gravity Manifolds: no Return line or valve with no pump (the Tap Water pick keeps it), no second valve on the spigot's line,
// the pot over its line with its hose beside the stove, plain valve names
assert.match(app, /if \(!plan\.noRet\) rets\.forEach\(\(l, i\) => \{/);
assert.match(app, /const spigotLine = \(x, arm, i\) => plan\.onePot && plan\.own\?\.\[i\]\?\.out \? \(run\(open\(\[x, yUp\]\), arm\), true\) : false;/);
assert.match(app, /if \(plan\.onePot\) premadeOnePotRoom\(vessels, ws, info, g0, plan\);/);
assert.match(app, /const w = \{ fermenter: 'To Fermentor', tap: 'Tap Water Valve', in: vl && `\$\{vl\} Return`, out: vl && `\$\{vl\} Outlet` \}\[q\.tag\?\.side\]/);
assert.match(app, /if \(info\.onePotBend && side === 'out'\)/, 'its hose beside the stove');
assert.match(app, /hp\.points = \[c\.map\(Math\.round\), \[Math\.round\(c\[0\]\), Math\.round\(gy \+ 4\)\], \[rx, Math\.round\(gy \+ 4\)\], \[rx, Math\.round\(gy \+ 18\)\]\];/, 'under the pot Label, not over it');
assert.match(app, /\} else if \(plan\.onePot\) \{ const hp = hose\(top\.id, c, null, \[gx \+ gw \* 0\.72, gy \+ 14\], \{ qd: true \}\)/, 'the Tap Water Return over the rim, not across the spigot hose');

// the kept Build note never covers an open dialog
assert.match(css, /body:has\(dialog\[open\]\) #buildBack \{ display: none; \}/);

// 6.1 no longer offers No Automation (3.1's Tick Box decides it)
assert.ok(!si.SETUP_QUESTIONS.find(q => q.id === 'automation').choices.some(([k]) => k === 'none'));

// the Gravity picture matches the build (2027-01-01, Interview walk): One Pot, no pump, no Tap Water = no Return line and no QD hose in
// the picture either, and its pick line says nothing goes back into the pot
{ const pm = await import('../public/premanifold.js');
  assert.equal(pm.planNoRet({ onePot: true, pumps: 0, tap: false }), true);
  assert.equal(pm.planNoRet({ onePot: true, pumps: 0, tap: true }), false, 'Tap Water keeps its Return');
  assert.equal(pm.planNoRet({ onePot: true, pumps: 1 }), false); assert.equal(pm.planNoRet({ onePot: false, pumps: 0 }), false);
  const one = pm.premadeSvg({ vessels: 1, pumps: 0, labels: ['My Brew Pot'], returns: ['qd'], onePot: true });
  assert.ok(!/QD Hose/.test(one), 'no QD hose in the One Pot Gravity picture');
  assert.match(pm.premadeSvg({ vessels: 1, pumps: 0, labels: ['Pot'], returns: ['qd'] }), /QD Hose/, 'other brewers keep it');
  assert.equal(pm.premadeLayout(1, 0, { returns: ['qd'], noRet: true }).spots.filter(x => x.side === 'in').length, 0, 'no Return valve place');
  assert.match(app, /if \(planNoRet\(plan\)\) plan\.noRet = true;/, 'the build uses the same test');
  const a = si.onePotFill({ potKind: 'one', onePot: { outlet: 'spigot' }, vesselLabel: 'My Brew Pot', vesselHeat: 'gasstove', haveManifold: 'yes', mfPumps: '0' });
  const line = si.mfPicksFor(a).find(([k]) => k === 'skynet'); assert.equal(line?.[2], si.MF_ONE_POT_GRAVITY_LINE); }

// No Outlet, then a Manifold that joins to its Spigot (2027-01-01, his picture: the pot with no Spigot and a hose joined to nothing): a blue
// pop-up asks which is correct; a Spigot sets the pot's Outlet, No Outlet takes the Manifold pick away; asked again at Save and Build all
{ const base = { potKind: 'one', vesselLabel: 'My Brew Pot', haveManifold: 'yes', mfPumps: '0' };
  for (const k of ['hose', 'hosePump', 'skynet', 'skynetFerm', 'skynetFermTap']) assert.ok(si.spigotClash({ ...base, onePot: { outlet: 'none' }, mfPick: k }), k);
  assert.ok(!si.spigotClash({ ...base, onePot: { outlet: 'none' }, mfPick: 'own' }), 'Draw my Own fits a pot with no outlet');
  assert.ok(!si.spigotClash({ ...base, onePot: { outlet: 'spigot' }, mfPick: 'hose' })); assert.ok(!si.spigotClash({ ...base, onePot: { outlet: 'ball' }, mfPick: 'hose' }));
  assert.ok(!si.spigotClash({ ...base, potKind: 'three', onePot: { outlet: 'none' }, mfPick: 'skynet' }), 'One Pot only');
  const w = si.spigotClashWords({ ...base, onePot: { outlet: 'none' }, mfPick: 'hose' }); assert.match(w.paras[0], /My Brew Pot was answered with No Outlet, but "Just a hose on the spigot"/);
  const y = si.spigotClashFix({ ...base, onePot: { outlet: 'none' }, mfPick: 'hose' }, true); assert.equal(y.onePot.outlet, 'spigot'); assert.equal(y.mfPick, 'hose'); assert.ok(!si.spigotClash(y));
  assert.equal(si.interviewPot(si.onePotFill(y), 'vessel').outlet, 'spigot', 'the build gets its Spigot');
  const n = si.spigotClashFix({ ...base, onePot: { outlet: 'none' }, mfPick: 'hose' }, false); assert.equal(n.mfPick, undefined); assert.equal(n.onePot.outlet, 'none');
  assert.match(app, /q\.id === 'mfPick' && spigotClash\(a\)\) queueMicrotask/, 'asked when the Manifold is picked');
  assert.match(app, /if \(spigotClash\(a\)\) \{ const c = await spigotClashAsk\(a\);/, 'asked again at Save and Build all');
  assert.match(app, /setupPop\('blue', w\.text, \[\[SPIGOT_CLASH_YES, true, 'primary'\], \[SPIGOT_CLASH_NO, 'no'\]\]/, 'blue, the Spigot first'); }
console.log('one pot build ok');
