// The Igniter's own Properties from its Gas Valve, the Burners picture group, and no bolt on a Gas Valve (OakBarn Brewery, 2026-12-10)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('Igniter (built in) has ✏ Open to the Igniter, and the Igniter has ✏ Open back to its Burner', () => {
  assert.match(app, /'Igniter \(built in\)', 'ro', [^\n]*open: igniterOpen\(ig\)/);
  assert.equal((app.match(/open: igniterOpen\(ig\)/g) || []).length, 1, 'one Igniter (built in) row: on the Gas Burner (Rule 6.49)');
  assert.match(app, /'Built into the Burner', 'ro', [^\n]*open: \{ go: \(\) => editItem\('el', it\.burnerOf\)/);
  assert.match(app, /if \(x\?\.open && out\[1\]\) out\[1\] = h\('div', \{ class: 'nameRow' \}/);
  assert.match(app, /function openFromDlg\(go, what\) \{[\s\S]{0,400}comeBack\(go, back\)/);      // the Gas Valve comes back (Rule 4.7)
});

test('a Gas Valve never draws its Overlay', () => {
  assert.match(app, /ovl = lit && !isGasBurner\(e\) && !e\.gasValve && /);
});

test('the Burners picture group: burner, flame and igniter pictures; a Gas Valve starts on it', () => {
  assert.match(app, /const BURNER_GROUP = 'Burners';/);
  assert.match(app, /const isBurnerPic = p => [^\n]*burner\|flame\|igniter\|pilot/);
  assert.match(app, /g === BURNER_GROUP \? isBurnerPic\(p\)/);
  assert.match(app, /const brn = gk === 'pictures' && !!obj\?\.gasValve && !obj\.burnerOf;/);
});

test('Voice Command same as Label leaves out what an API_Name cannot have', async () => {
  const { apiFromLabel, apiNameProblem } = await import('../public/apiname.js');
  assert.equal(apiFromLabel('Brew Kettle Burner Lit?'), 'Brew Kettle Burner Lit');
  assert.equal(apiNameProblem(apiFromLabel('a?b*c')), '');
  assert.ok(app.includes('if (root._apiSame && lab && k !== undefined) api.value = voiceStartOf(lab.value);'), 'a new item: its Label (or Suggested) words');
});

test('a Gas Valve is a gas burner and gets DO@Valve_Sgas; a Build Tab Gas Valve gets its Burner Lit Alarm', async () => {
  const { isGasBurner } = await import('../public/flameout.js');
  const { defaultCode } = await import('../public/naming.js');
  assert.equal(isGasBurner({ type: 'digitalOut', subtype: 'valve', gasValve: 'solenoid', typeCode: 'Valve_E' }), true);
  assert.equal(defaultCode({ type: 'digitalOut', subtype: 'valve', gasValve: 'solenoid' }), 'Valve_Sgas');
  assert.equal(defaultCode({ type: 'digitalOut', subtype: 'valve' }), 'Valve_E');
  assert.match(app, /if \(!e\.litAlarm\) e\.litAlarm = burnerLitAlarm\(e, e\.workspace,/);
});

test('a Process that lights a burner waits for its Burner Lit Alarm to be acknowledged', () => {
  const eng = fs.readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
  assert.match(eng, /if \(lightIt\) await this\._burnerLitWait\(inst, el, L\);/);
  assert.match(eng, /async _burnerLitWait\(inst, el, L\) \{[\s\S]{0,500}if \(seen && !act\) break;/);
});

test('the Interview Dead Space and Safe Element Volume go on the vessel it builds', async () => {
  const { interviewPot } = await import('../public/setupinterview.js');
  const w = interviewPot({ units: 'US', vesselCount: 1, v1Size: { units: 'US', diameter: 13.5, vheight: 16.5, deadDepth: 15, elementDepth: 12 }, v1Heat: 'element' }, 'v1');
  assert.equal(w.deadspace, 0.929);      // 3 decimals (2026-12-13)
  assert.equal(w.safeVolume, 3.41);      // 2 decimals (2027-01-01)
  assert.equal(interviewPot({ units: 'US', v1Size: { units: 'US', diameter: 13.5, vheight: 16.5, deadspace: 0.5 } }, 'v1').deadspace, 0.5);
  assert.match(app, /for \(const k of \['deadspace', 'safeVolume'\]\) if \(Number\.isFinite\(\+w\[k\]\)/);
});

const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');

test('the Burner draws its Integrated Igniter\'s Overlay at the Igniter\'s spot while the Igniter is On', () => {
  assert.match(app, /function burnerIgSpot\(n, e\) \{[\s\S]{0,300}isGasBurner\(e\) \? burnerIgniter\(e\) : null;[\s\S]{0,400}S\.values\[ig\.name\]\?\.state \? isPilot \? 'pilot' : ig\.igniterGlow \|\| 'orange'/);      // 2026-12-29: an orange glow, an auto Pilot's flame
  assert.match(app, /burnerIgSpot\(n, e\);\n  if \(!mine \|\| !on \|\| editing\)/);
});

test('an Igniter turning On or Off redraws its Burner; the Igniter itself draws no tiny copy', () => {
  assert.match(app, /const b = e\?\.burnerOf && burnerOfIg\(e\); const bn = b && \$\(/);
  assert.match(app, /const gl = e\.igniter && on && !editing && !burnerOfIg\(e\) \?/);
});

test('the Overlay on the Burner is big enough to see and never takes the click', () => {
  assert.match(css, /\.el > \.burnerIg \{ position: absolute; width: max\(14px, 7%\);[^}]*pointer-events: none;/);
});
