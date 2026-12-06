# Dead code taken out (this PR)

OakBarn Brewery, 2026-11-17: *"look for dead code and remove. Compact as much as possible."* and *"Keep the dead code in sandbox as
we may need to restore as it was not dead"*, then *"just keep on github"*.

Every piece below was found by a program check (nothing in the Skynet Panel or the BruControl Import program uses it) and then
checked by hand. Nothing that loads an older saved Schema was taken out. If one of them turns out to be needed, copy it back from
here into the file named (the line number is where it was), or ask Claude to put it back. Like every file in Delete/, this one is
never shipped (Rule 15.3).

| # | File | What it was | Why it was dead |
|---|------|-------------|-----------------|
| 1 | public/app.js (line 951) | Manifold kinds list (Manual / Motorized) for an old Manifold dialog | Nothing reads it: the Manifold dialog now takes its choices elsewhere. |
| 2 | public/app.js (line 1838) | Pipe size as words ("1/2\"") | Nothing calls it. |
| 3 | public/app.js (line 1990) | Plain names of the 8 pump IP spots (Top Left ...) | Nothing reads it: the pump dialogs write the spot names their own way. |
| 4 | public/app.js (line 8119) | Old "<Device> Properties" pop-up (Visible, Hidden Locked, Tab, X, Y ...) | No dialog opens it any more: those rows are on the Device dialogs themselves. |
| 5 | public/app.js (line 8127) | Old "Picture attributes" pop-up (On overlay, Picture when on, Back Colour) | No dialog opens it any more. |
| 6 | public/app.js (line 8128) | Old "Graphic Dialog: the other background pictures" pop-up | No dialog opens it any more. |
| 7 | public/app.js (line 8163) | Old "When tapped: more" pop-up (Tap target, Ask before changing) | No dialog opens it any more. |
| 8 | public/app.js (line 11894) | One-line summary of a Database send setting ("Every 5 min" ...) | Nothing calls it: the Database box shows its settings as rows. |
| 9 | public/app.js (line 8960) | An unused word (Heating Element / Temperature Probe) in the vessel probe spots | Worked out but never shown. |
| 10 | public/app.js (line 12113) | A checkbox switch maker inside the gGlobal dialog | Never used in that dialog. |
| 11 | public/app.js (line 13419) | An unused answer kept after making a new Schema | The answer was never read (the call itself stays). |
| 12 | public/app.js (line 16919) | An unused temperature converter in the Recipe hop dialog | Never used. |
| 13 | public/dial.js (line 9) | The Dial's start angle (-120) | Never read: the Dial works it out from END. |
| 14 | public/dial.js (line 110) | An unused x position in the Skynet Bar drawing | Never read. |
| 15 | public/importer/importer.js (line 322) | Importer: a Yes / No pick for each vessel detail | The vessel page no longer draws these picks. |
| 16 | public/media.js (line 144) | Media page: move one file (a short cut to moveMany) | Nothing calls it: every move goes through moveMany. |
| 17 | lib/bruimport.js (line 170) | Importer: a Tab-by-name list | Made but never read. |
| 18 | lib/hardware.js (line 412) | Board messages: a helper to set a value on every matching item | Never called. |
| 19 | lib/hardware.js (line 750) | Keep a number between 0 and 255 | Never called. |
| 20 | lib/schemas.js (line 589) | Today's date for a file name | Never called. |
| 21 | lib/freshstart.js (line 21) | This program's own folder | Never read. |
| 22 | server.js (line 56) | Unused name in a list of things the server takes from configfile.js | The server never uses it (the backup is made elsewhere). |
| 23 | server.js (line 81) | Unused name taken from devices.js | Never used in server.js. |
| 24 | server.js (line 1412) | File Move: a web address that lists the file kinds | No page or program asks for it. |
| 25 | lib/store.js (line 18) | Unused name taken from mediapaths.js | Never used in store.js. |
| 26 | lib/store.js (line 18) | Unused name taken from mediapaths.js | Never used in store.js. |
| 27 | public/app.js (line 18) | Unused name taken from iptype.js (isIpCode) | Never used in app.js. |
| 28 | public/app.js (line 19) | Unused name taken from pumps.js (PUMP_USES) | Never used in app.js. |
| 29 | public/app.js (line 19) | Unused name taken from pumps.js (pumpSpeed) | Never used in app.js. |
| 30 | public/app.js (line 31) | Unused name taken from mediapaths.js (MEDIA_DEFAULTS) | Never used in app.js. |
| 31 | public/app.js (line 36) | Unused name taken from stovetop.js (STOVE_SIDE) | Never used in app.js. |
| 32 | public/app.js (line 42) | Unused names taken from recipecalc.js (BEERXML_FERM_TYPES, MISC_UNITS) | Never used in app.js. |
| 33 | public/app.js (line 51) | Unused name taken from brewcalc.js (REPORT_UNITS) | Never used in app.js. |
| 34 | lib/schemas.js (line 17) | Unused name taken from filedate.js (fileDay) | Only the removed today() used it. |
| 35 | server.js (line 59) | Unused name taken from filemove.js (KINDS) | Only the removed /ui/filemove/kinds address used it. |
| 36 | lib/alarmoutputs.js (line 7) | List of an Alarm's two output slots | Nothing reads it. |
| 37 | lib/skynetpicids.js (line 45) | Skynet picture ID list for the picture lists | Nothing calls it: the picture lists get their ID numbers another way. |
| 38 | public/datadisplay.js (line 35) | A flow meter's main value (rate or total) for a Data Display | Nothing calls it. |
| 39 | public/heatmethod.js (line 160) | The words for a heater's Switched by pick (SSR, relay ...) | Nothing calls it: the dialog uses switchedByChoices. |
| 40 | public/mediapaths.js (line 55) | Lists of sound and path setting names | Nothing reads them (removing PATH_PARTS from store.js left it unused too). |
| 41 | public/pumps.js (line 8) | Pump Use choices: Hot (wort, water) / Cold (glycol, ice water) | No dialog shows this list (useOf, which reads a pump's Use, stays). |
| 42 | public/themes.js (line 30) | Plain words for each color of a Look (Back color, Text ...) | Nothing reads it. |
| 43 | public/brewcalc.js (line 58) | equipVolumes, an old second name for brewVolumes | Only a test used the old name; the test now uses brewVolumes. |
| 44 | public/style.css (line 713) | Look of an old Brew Day card (brewCard) | No screen uses the brewCard class. |
| 45 | public/style.css (line 717) | Look of an old Equipment Profile grid (eqGrid, eqNum) | No screen uses these classes. |
| 46 | public/style.css (line 727) | Phone-size look of the old eqGrid | No screen uses the eqGrid class. |
| 47 | public/style.css (line 931) | Look of an old Interface ID note | No screen uses the ifaceIdNote class. |
| 48 | public/style.css (line 1289) | Look of a 'later' line in the Vessel Device Builder | No screen uses the vbLater class. |

## The code

### 1. public/app.js, line 951

```js
const MF_KINDS = [['manual', 'Manual (turned by hand: a Process shows a pop-up and waits for Done)'], ['motorized', 'Motorized (switched by its Port)']];
```

### 2. public/app.js, line 1838

```js
const sizeText = p => p.size === 'custom' ? (+p.sizeCustom > 0 ? p.sizeCustom + (p.sizeUnits === 'mm' ? ' mm' : '"') : '1/2"')
  : (sizeChoices(p).find(c => c[0] === String(p.size || '0.5'))?.[1] || '1/2"').replace(/ +\(most common\)/, '');
```

### 3. public/app.js, line 1990

```js
const PUMP_SPOT_NAMES = { TL: 'Top Left', TM: 'Top Middle', TR: 'Top Right', RM: 'Right Middle', BR: 'Bottom Right', BM: 'Bottom Middle', BL: 'Bottom Left', LM: 'Left Middle' };
```

### 4. public/app.js, line 8119

```js
const DEV_PROPS_POP = what => ({ title: `${what} Properties`, canDelete: true, fields: [['visibility', 'Visible', 'vis', null, false, 'b'], ['hidden', 'Hidden Locked', 'bool', null, false, 'b'],
  ['locked', 'Lock position (no drag or resize)', 'lock'], ['workspace', 'Tab', 'ws'], ['x', 'X Horizontal', 'num'], ['y', 'Y Vertical', 'num'], ['w', 'Width', 'num'], ['h', 'Height', 'num']] });
```

### 5. public/app.js, line 8127

```js
const DEV_PIC_POP = { title: 'Picture attributes', fields: [['imageOverlay', 'On overlay (on top while it is on)', 'gpick', 'overlays'], ['imageOn', 'Picture when on (a second picture, optional)', 'gpick'], ['bgColor', 'Back Colour (behind the picture)', 'color']] };
```

### 6. public/app.js, line 8128

```js
const DEV_GRAPHIC_POP = { title: 'Graphic Dialog: the other background pictures', fields: [['background', 'Background # (1, 2 or 3 picks Image Path 1-3)', 'bgnum'],
  ['backpath_2', 'Image Path 2', 'imgopen', 2], ['backpath_3', 'Image Path 3', 'imgopen', 3], ['bgColor', 'Back Colour (behind the picture)', 'color']] };
```

### 7. public/app.js, line 8163

```js
const DEV_TAP_POP = { title: 'When tapped: more', fields: [['tapTarget', 'Tap target (Device, Widget, Process or Tab)', 'text', null, false, false, { tip: 'Empty: itself.' }], ['confirm', 'Ask before changing (ON / OFF buttons)', 'bool']] };
```

### 8. public/app.js, line 11894

```js
function logSummary(lg) {
  lg = lg || { frequency: 'none' };
  const f = lg.frequency || 'none';
  if (f === 'process') return lg.process ? `When "${lg.process}" starts` : 'When a Process starts (none picked)';
  if (f === 'datetime') return `At ${lg.at || '?'}`;
  if (f === 'clock') return `Every day at ${lg.at || '?'}`;
  const gs = (lg.groups || []).map(id => (S.config.dbGroups || []).find(x => x.id === id)?.name).filter(Boolean);
  const inG = s => gs.length && f !== 'none' ? `${s}, while Group ${gs.join(' or ')} is started` : s;
  if (!TIME_MODES.includes(f)) return inG(LOG_LABEL[f] || f);
  const every = f === 'hms' ? `Every ${lg.interval || '?'}` : `Every ${lg.every ?? 1} ${{ ms: 'ms', seconds: 'sec', minutes: 'min', hours: 'h', days: 'day(s)' }[f]}`;
  return inG(every);
}
```

### 9. public/app.js, line 8960

Was:

```js
, what = kind === 'element' ? 'Heating Element' : 'Temperature Probe';
```

Now:

```js
;
```

### 10. public/app.js, line 12113

Was:

```js
  const sw = (k, label) => { const c = h('input', { type: 'checkbox' }); c.checked = !!work[k]; c.onchange = () => { work[k] = c.checked; };
    return h('label', { class: 'toggle' }, h('span', { class: 'sw' }, c, h('span', { class: 'swk' })), ' ' + label); };
```

Now:

```js
(nothing)
```

### 11. public/app.js, line 13419

Was:

```js
  const r = await api('POST', '/ui/schemas', { name: w.name, empty: w.start === 'empty' });
```

Now:

```js
  await api('POST', '/ui/schemas', { name: w.name, empty: w.start === 'empty' });
```

### 12. public/app.js, line 16919

Was:

```js
    const tmp = { d: 1, to: v => cTo(v, u.tempUnit), from: v => toC(v, u.tempUnit) };
```

Now:

```js
(nothing)
```

### 13. public/dial.js, line 9

Was:

```js
const START = -120, END = 120;
```

Now:

```js
const END = 120;
```

### 14. public/dial.js, line 110

Was:

```js
[x1, y1] = at(1)
```

Now:

```js
[, y1] = at(1)
```

### 15. public/importer/importer.js, line 322

```js
  const yn = (v, k) => `<select class="vd" data-v="${esc(v.key)}" data-k="${k}" title="${v.details?.found?.[k] ? 'Found in your names or Scripts (a guess): change it if it is wrong' : 'Not found in your names or Scripts: change it if your vessel has one'}">
    <option value="no"${v.details?.[k] !== 'yes' ? ' selected' : ''}>No</option><option value="yes"${v.details?.[k] === 'yes' ? ' selected' : ''}>Yes${v.details?.found?.[k] ? ' (found)' : ''}</option></select>`;
```

### 16. public/media.js, line 144

```js
const move = (fromRoot, from, toRoot, toDir) => moveMany(fromRoot, [from], toRoot, toDir);
```

### 17. lib/bruimport.js, line 170

```js
  const tabOf = new Map(workspaces.map(w => [w.name, w]));
```

### 18. lib/hardware.js, line 412

```js
    const set = (match, prop, val) => {
      for (const el of this.store.list()) if (match(el)) this.store.setProp(el.name, prop, typeof val === 'function' ? val(el) : val, 'hw');
    };
```

### 19. lib/hardware.js, line 750

```js
const clamp255 = v => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
```

### 20. lib/schemas.js, line 589

```js
const today = () => fileDay();
```

### 21. lib/freshstart.js, line 21

```js
const HERE = path.dirname(fileURLToPath(import.meta.url));
```

### 22. server.js, line 56

Was:

```js
import { backupConfigFile, listBackups,
```

Now:

```js
import { listBackups,
```

### 23. server.js, line 81

Was:

```js
import { Devices, DEVICE_COOKIE, isBrainItself }
```

Now:

```js
import { Devices, isBrainItself }
```

### 24. server.js, line 1412

Was:

```js
    if (p === '/ui/filemove/kinds' && m === 'GET') return ok(res, { kinds: Object.fromEntries(Object.entries(MOVE_KINDS).map(([k, v]) => [k, v.label])), brain: ROOT });
```

Now:

```js
(nothing)
```

### 25. lib/store.js, line 18

Was:

```js
import { mediaDefaults, splitPath, joinPath,
```

Now:

```js
import { mediaDefaults, joinPath,
```

### 26. lib/store.js, line 18

Was:

```js
, PICTURE_PROPS, PATH_PARTS } from '../public/mediapaths.js';
```

Now:

```js
, PICTURE_PROPS } from '../public/mediapaths.js';
```

### 27. public/app.js, line 18

Was:

```js
 ipTypeChoices, isIpCode, ownerIpType,
```

Now:

```js
 ipTypeChoices, ownerIpType,
```

### 28. public/app.js, line 19

Was:

```js
, PUMP_POWERS, PUMP_USES, PUMP_SPEEDS,
```

Now:

```js
, PUMP_POWERS, PUMP_SPEEDS,
```

### 29. public/app.js, line 19

Was:

```js
, isDcPower, pumpSpeed, powerText,
```

Now:

```js
, isDcPower, powerText,
```

### 30. public/app.js, line 31

Was:

```js
 DEFAULT_WORDS, MEDIA_DEFAULTS, userFolderError
```

Now:

```js
 DEFAULT_WORDS, userFolderError
```

### 31. public/app.js, line 36

Was:

```js
import { STOVE_SIDE, STOVE_GALLONS,
```

Now:

```js
import { STOVE_GALLONS,
```

### 32. public/app.js, line 42

Was:

```js
TER_BOIL_TYPES, BEERXML_FERM_TYPES, FERM_MEASURES, MISC_UNITS, MISC_TYPES,
```

Now:

```js
TER_BOIL_TYPES, FERM_MEASURES, MISC_TYPES,
```

### 33. public/app.js, line 51

Was:

```js
, heatKindsFor, REPORT_UNITS, VALVE_SERVICE,
```

Now:

```js
, heatKindsFor, VALVE_SERVICE,
```

### 34. lib/schemas.js, line 17

Was:

```js
import { fileDay, fileMinute, fileStamp } from './filedate.js';
```

Now:

```js
import { fileMinute, fileStamp } from './filedate.js';
```

### 35. server.js, line 59

Was:

```js
import { FileMove, KINDS as MOVE_KINDS, missingMedia }
```

Now:

```js
import { FileMove, missingMedia }
```

### 36. lib/alarmoutputs.js, line 7

```js
export const ALARM_OUTPUT_KEYS = ['digitalOutput1', 'digitalOutput2'];
```

### 37. lib/skynetpicids.js, line 45

```js
// { "Images/Skynet/...": id } for the panel's picture lists
export function skynetPicIdMap() { load(); return Object.fromEntries(rows.filter(r => !r.retired).map(r => [SKYNET_IMAGES + r.file, r.id])); }
```

### 38. public/datadisplay.js, line 35

```js
// BruControl's Primary Value (a Process's "Flow" value): the value the Data Display shows, for a flow meter its rate or its total
export const primaryFlow = (el, r, display) => (display || el.display) === 'total' ? r.total : r.rate;
```

### 39. public/heatmethod.js, line 160

```js
export const switchedByWord = k => SWITCHED_BY.find(s => s[0] === k)?.[1] ?? SWITCHED_BY[0][1];
```

### 40. public/mediapaths.js, line 55

```js
export const SOUND_PROPS = ['sound', 'path'];
export const PATH_PARTS = ['path', 'file'];
```

### 41. public/pumps.js, line 8

```js
export const PUMP_USES = [['', 'Hot (wort, water)'], ['cold', 'Cold (glycol, ice water)']];
```

### 42. public/themes.js, line 30

```js
// the plain words for each color pick, in the order shown
export const THEME_PARTS = [
  ['back', 'Back color (behind everything)'], ['panel', 'Tabs and boxes'], ['box', 'Buttons and typing boxes'], ['line', 'Lines around them'],
  ['text', 'Text'], ['labels', 'Labels and hints'], ['accent', 'Picked button, Tab and headings'], ['accentText', 'Text on a picked button'],
];
```

### 43. public/brewcalc.js, line 58

```js
// the old name, used before the Boil Profile and Recipe took their numbers
export const equipVolumes = brewVolumes;
```

### 44. public/style.css, line 713

```css
.brewCard { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; }
.brewCard .bar { margin-bottom: 4px; }
```

### 45. public/style.css, line 717

```css
.eqGrid { display: grid; grid-template-columns: max-content minmax(160px, 260px); gap: 6px 12px; align-items: center; flex: 0 1 auto; }
.eqGrid textarea { width: 100%; box-sizing: border-box; }
.eqNum { display: flex; gap: 6px; align-items: center; }
.eqNum input { width: 7em; }
```

### 46. public/style.css, line 727

```css
  .eqGrid { grid-template-columns: 1fr; }
```

### 47. public/style.css, line 931

```css
.ifaceIdNote { border-left: 4px solid #1f3a93; padding: 6px 10px; background: color-mix(in srgb, #1f3a93 8%, transparent); }
```

### 48. public/style.css, line 1289

```css
.vbPanel .vbLater { opacity: .55; font-size: 13px; }
```

## PR 707: one Hot Side Vessel Default (2026-12-05)

OakBarn Brewery: "No Vessel 1 - 8, just Hot Side Vessel Default ... Applies to any new vessel" (Rule 2.81). The vessels' own answers stay saved and are set in the Setup Interview.

### 707a. public/app.js: defPre, DEF_BOX_KEYS, defVesselFields, defVesselRows, defVesselGrids (Hot Side Vessel Defaults per vessel, Vessel 1 to 8)

```js
// ---- the Hot Side Vessel Defaults of Default settings (OakBarn Brewery, 2026-12-02, his Default settings picture): each vessel under its own
// blue heading, its boxes in four columns, Vessel 4 to 8 (the ones past the Number of Hot Side Vessels) behind a button each. The same
// answers as the Setup Interview (Rule 2.42): v is the answers' prefix ('vessel' for one vessel, v1 ... v8), n its number (0: one vessel)
const defPre = n => ({ pp: n ? `_vp${n}_` : '_vp0_', sp: n ? `_v${n}s_` : '_vs_', bx: `_vb${n}_` });
// the vessel's box fields shown here (the rest stay on Build a Vessel and the interview's vessel box)
const DEF_BOX_KEYS = ['tempMount', 'probeType', 'spargeShut', 'spargeTee'];
function defVesselFields(v, n, units) {
  const { pp, sp, bx } = defPre(n), lu = units === 'Metric' ? 'cm' : 'in', vu = units === 'Metric' ? 'L' : 'gal', of = n ? `Vessel ${n}` : 'Vessel 1 (one vessel)';
  const part = (k, t) => [pp + k, `${of}: ${t}`, 'sel', [['', '(none)'], ...spotsOf(k)], false, false, { tip: `Where the ${t} is on the vessel, or none. A place another part uses shows ⛔.` }];
  const num = (k, t, tip) => [sp + k, `${of}: ${t}`, 'num', null, false, false, { tip }];
  return [
    // Skynet Control? (OakBarn Brewery, 2026-12-02, his Default settings picture): ticked to start
    [v + 'Skynet', `${of}: Skynet Control?`, 'bool', true, false, false, { tip: 'An All in One only: ticked, Skynet runs it through its own app connection (API); unticked, you run it by hand.' }],
    [v + 'Use', `${of}: Used for`, 'sel', [['', '(not set)'], ...VESSEL_USES], false, false, { tip: 'What this vessel does on Brew Day.' }],
    [v + 'UseOther', `${of}: Other`, 'text', null, false, false, { tip: 'What this vessel is used for, in your words. Only for Other.' }],
    [v + 'Heat', `${of}: Heating`, 'sel', [['', '(not set)'], ...(n ? MULTI_HEATS : VESSEL_HEATS)], false, false, { tip: 'What heats this vessel.' }],
    ...(n ? [] : [['vesselAio', 'The All in One (one vessel)', 'sel', [['', '(not set)'], ...AIO_PICKS], false, false, { tip: 'Only for an All in One: the one Skynet places, or Build it from parts.' }]]),
    [v + 'HeatMethod', `${of}: Heating Method`, 'sel', [['', '(not set)'], ...HEAT_METHODS.map(([k, w]) => [k, w])], false, false, { tip: 'How Skynet runs the heating element: the same Methods as a Heating Element on the Build Tab. Hysteresis: on below the Setpoint, off above it.' }],
    [v + 'Heat2Method', `${of}: Additional Heating Element: Heating Method`, 'sel', [['', '(not set)'], ...HEAT_METHODS.map(([k, w]) => [k, w])], false, false, { tip: 'How Skynet runs the Additional Heating Element: the same Methods as a Heating Element on the Build Tab.' }],
    ...VESSEL_PARTS.map(([k, t]) => part(k, t)),
    num('vheight', `Height (${lu})`, 'Inside, from the bottom to the top.'), num('diameter', `Diameter (${lu})`, 'Inside, wall to wall.'),
    num('volume', `Volume (${vu})`, 'What it is sold as. Calculated beside it is worked out from the Height and Diameter.'),
    num('deadspace', `Dead Space (${vu})`, 'What stays in the vessel when it is drained, if you know it.'),
    num('deadDepth', `Dead Space (${lu})`, 'From the top of the vessel down to what stays in it.'),
    num('elementDepth', `Safe Element (${lu})`, 'From the top of the vessel down to the top of the element. Safe Element beside it is the least liquid that covers the element.'),
    // Choose is an Open IP until a valve is picked; red on Choose or Open IP (OakBarn Brewery, 2026-12-05, his Tangential Valve picture)
    ...VALVE_OPENINGS.flatMap(([k, words]) => [[`${v}${k}Valve`, `${of}: ${words} Valve`, 'sel', [['', 'Choose'], ...MANUAL_VALVES], false, false, { tip: 'The manual valve on this opening. Choose or Open IP: no valve, the opening is left open.' }],
      [`${v}${k}ValveConn`, `${of}: ${words} Manifold Connection`, 'sel', [['', 'Choose'], ...VALVE_CONNS], false, false, { tip: 'How the end of this valve is connected to the Manifold.' }]]),
    [bx + 'tempMount', `${of}: Thermowell`, 'sel', POT_TEMP_MOUNT, false, false, { tip: 'The probe in a Thermowell, or Direct in the liquid.' }],
    [bx + 'probeType', `${of}: Probe Type`, 'sel', probeChoices(), false, false, { tip: PROBE_TYPE_TIP }],
    [bx + 'spargeShut', `${of}: Sparge Valve`, 'sel', POT_SPARGE_SHUT, false, false, { tip: 'The shutoff on the Sparge Return inlet.' }],
    [bx + 'spargeTee', `${of}: Sparge RTN Temperature`, 'sel', POT_SPARGE_TEE, false, false, { tip: 'A Tee with a Temperature Probe on the Sparge Return.' }]];
}
// the four columns of each row: [label, key] cells; '=calc' and '=safe' are worked out; 'sight' is two Tick Boxes
// Hot Side Vessel Defaults hold only his picture (OakBarn Brewery, 2026-12-05: "These are the default only and not a Vessel Device and
// apply Only to a New Vessel ... These will be the only defaults for a New Vessel"): the parts and their places (drawn as Tick Boxes) and
// the Drain Valve and Tangential Valve. The vessel's other saved answers (Size, Used for, Heating, Probe Type ...) stay saved as they are
// and are set in the Setup Interview; Probe Type comes from Temperature Probe, the Heating Method from Heating Element Defaults
const defVesselRows = (v, n) => { const { pp } = defPre(n);
  return [[[['Drain', pp + 'skirt']], [['Drain Valve', v + 'OutletValve']], [], []],
    [[['Tangential Inlet', pp + 'tangential']], [['Tangential Valve', v + 'TangentialValve']], [], []],
    // the Sight Gauge under the valves, Left or Right, only when Sight Glass is ticked (OakBarn Brewery, 2026-12-06, his Hot Side Vessel
    // Defaults picture: "Remember this?"); the same side as the Where under its Tick Box, kept the same both ways
    [[['Sight Glass', '=sight']], [['Sight Gauge', '=gauge']], [], []]]; };
// moves each vessel's boxes (drawn by the form) into its four columns; returns a function that shows the vessels for a Number of Hot Side
// Vessels. The boxes keep their data-k, so Save reads them as before
function defVesselGrids(body, units) {
  const rowOf = e => { while (e?.parentElement && !e.parentElement.matches('.menuForm, .dlgBox')) e = e.parentElement; return e; };
  const ctl = k => body.querySelector(`[data-k="${k}"]`);
  const take = k => { const e = ctl(k), row = rowOf(e); if (!row) return null; const lab = row.previousElementSibling; lab?.remove(); row.remove(); row.classList.add('defVCtl'); return row; };
  const at = rowOf(ctl('vesselCount')); if (!at) return () => { };
  const grids = new Map(), open = new Set(), shuts = new Map();
  // a vessel past the number, opened with its button: ✕ Close beside its heading closes it again (OakBarn Brewery, 2026-12-02, his Vessel 4 picture)
  let toggleOpen = () => { };
  const all = [['vessel', 0], ...VESSEL_NUMS.map(n => ['v' + n, n])];
  let last = at;
  for (const [v, n] of all) {
    const { pp, sp } = defPre(n), grid = h('div', { class: 'full defVGrid' }), shut = h('span', { class: 'defVShut hidden' }, h('button', { type: 'button', class: 'primary', title: `Close the boxes of Vessel ${n}`, onclick: () => toggleOpen(n) }, '✕ Close'),
      h('button', { type: 'button', class: 'boxX', title: `Close the boxes of Vessel ${n}`, 'aria-label': 'Close', onclick: () => toggleOpen(n) }, '✕')),
      wrap = h('div', { class: 'full defVessel hidden' }, h('div', { class: 'defVHeadRow' }, h('div', { class: 'defVHead' }, `Vessel ${n || 1}`), shut), grid);
    shuts.set(n, shut);
    const parts = () => Object.fromEntries(VESSEL_PARTS.map(([k]) => [k, ctl(pp + k)?.value || '']).filter(([, x]) => x));
    const size = () => Object.fromEntries(VESSEL_SIZE_FIELDS.map(([k]) => [k, ctl(sp + k)?.value ?? '']));
    const calc = h('span', { class: 'defVCalc', title: 'The Volume worked out from the Height and Diameter.' }), safe = h('span', { class: 'defVCalc', title: 'The least liquid that covers the element (plus 1 in), worked out from the Safe Element depth.' });
    const sightSel = ctl(pp + 'sight'), sightRow = sightSel ? take(pp + 'sight') : null;
    // None, Left, Right: one ticked (OakBarn Brewery, 2026-12-02: "Sight Glass needs a none")
    const sight = h('span', { class: 'defVSight' }, ...[['', 'None'], ...SIGHT_SPOTS].map(([s, w]) => h('label', {}, w, h('input', { type: 'checkbox', ...((sightSel?.value || '') === s ? { checked: true } : {}), onchange: e => {
      if (!sightSel) return; if (!e.target.checked && s) { e.target.checked = true; return; } sightSel.value = e.target.checked ? s : 'left';      // None unticked: Left and Right show, Left ticked
      sight.querySelectorAll('input').forEach((o, i) => { o.checked = (['', ...SIGHT_SPOTS.map(([x]) => x)][i]) === sightSel.value; }); sightSel.dispatchEvent(new Event('change', { bubbles: true })); } }))));
    if (sightRow) { sightRow.classList.add('hidden'); grid.append(sightRow); }
    // Skynet Control?: a plain Tick Box on the hidden switch the form drew (Save reads the switch)
    const skySw = ctl(v + 'Skynet'), skyRow = skySw ? take(v + 'Skynet') : null;
    if (skyRow) { skyRow.classList.add('hidden'); grid.append(skyRow); }
    const sky = h('input', { type: 'checkbox', class: 'defVSkyTick', ...(skySw?.checked !== false ? { checked: true } : {}), onchange: e => { if (skySw) { skySw.checked = e.target.checked; skySw.dispatchEvent(new Event('change', { bubbles: true })); } } });
    const gauge = h('select', { class: 'defVGauge', title: 'The side the Sight Gauge is on, as you face the vessel.' }, ...SIGHT_SPOTS.map(([s, w]) => h('option', { value: s }, w)));
    const cellOf = {};
    const cell = list => { const el = h('div', { class: 'defVCell' }, ...list.map(([t, k]) => { const c = k === '=calc' ? calc : k === '=safe' ? safe : k === '=sight' ? sight : k === '=gauge' ? gauge : k === '=sky' ? sky : take(k);
      return c ? h('label', { class: 'defVPair' + (k === '=sky' ? ' defVSkyPair' : k === v + 'UseOther' ? ' defVOtherPair' : '') }, h('span', { class: 'defVLab' }, t), c) : ''; })); list.forEach(([, k]) => { cellOf[k] = el; }); return el; };
    // each row its own line: clicking in it lights up the whole line (OakBarn Brewery, 2026-12-02: "Highlight the entire line for the Attributes");
    // the boxes after the first show only when the first is not None or not set ("Only display the other DDLB or check boxes if the most left
    // is not None or Choose")
    const rows = defVesselRows(v, n).map(r => { const el = h('div', { class: 'defVRow' }, ...r.map(cell)); grid.append(el); return [el, r[0][0]?.[1]]; });
    // the parts as in the Setup Interview and the Vessel Layout pop-up (OakBarn Brewery, 2026-12-05, his Hot Side Vessel Defaults picture:
    // "This replaces the Entire Hot Vessel Defaults"): a Tick Box for each part, its Where on the vessel under it, 📐 Vessel Layout under
    // them, then the Drain Valve and Tangential Valve. The part's own drop down (the one Save reads) is kept out of sight; the boxes that
    // belong to a part (its valve, Probe Type, Sparge Valve ...) still show only when it is ticked. Nothing saved is dropped
    const partKeys = new Set([...PARTS_ASKED('').map(([k]) => pp + k), '=sight']), stash = h('div', { class: 'hidden defVStash' });
    for (const r of rows) { const [el, k] = r; if (!partKeys.has(k)) continue;
      const first = el.firstElementChild; if (first) stash.append(first); r.push(true);
      if (![...el.children].some(c => c.children.length)) el.classList.add('defVGone'); }
    const mrows = (l => l.length > 6 ? [l.slice(0, 6), l.slice(6)] : [l])(PARTS_ASKED(''));
    const pv = parts(), partsBox = h('div', { class: 'defVParts vesselLayoutTicks' });
    const syncParts = () => { for (const [k] of VESSEL_PARTS) { if (k === 'element') continue; const sel = ctl(pp + k); if (!sel) continue; const x = pv[k] || '';
        if (sel.value !== x) { sel.value = x; sel.dispatchEvent(new Event('change', { bubbles: true })); } }
      drawParts(); };
    const drawParts = () => partsBox.replaceChildren(...setupPartRows(mrows, pv, syncParts),
      h('p', { class: 'setupPlace defVLayoutBtn' }, h('button', { type: 'button', title: 'Show the places on a sample vessel: Front, Back and Sight Glass', onclick: () => vesselLayoutPop(pv, mrows, syncParts) }, '📐 Vessel Layout')));
    drawParts();
    gauge.value = pv.sight || 'left';
    gauge.addEventListener('change', () => { if (!pv.sight) return; pv.sight = gauge.value; syncParts(); });
    // the Drain, Tangential and Sight Gauge rows right under the parts, then the rest
    const valveRowEls = rows.filter(([, k]) => k === pp + 'skirt' || k === pp + 'tangential' || k === '=sight').map(([el]) => el);
    grid.prepend(partsBox, ...valveRowEls); grid.append(stash);
    // every other box of this vessel the form drew: kept out of sight, so Save keeps its saved value as it is
    for (const [k] of defVesselFields(v, n, units)) { if (k === pp + 'element') continue; const row = ctl(k) && !grid.contains(ctl(k)) ? take(k) : null; if (row) stash.append(row); }
    { const er = ctl(pp + 'element') && !grid.contains(ctl(pp + 'element')) ? take(pp + 'element') : null; if (er) stash.append(er); }
    grid.addEventListener('focusin', e => { for (const [el] of rows) el.classList.toggle('on', el.contains(e.target)); });
    grid.addEventListener('focusout', e => { if (!grid.contains(e.relatedTarget)) for (const [el] of rows) el.classList.remove('on'); });
    const leftOn = k => { const x = k === '=sight' ? sightSel?.value : ctl(k)?.value; return !!x && x !== 'noheat'; };
    const redo = () => { const z = size(), u = units; const c = sizeVolume(z, u), sf = sizeSafe(z, u); calc.textContent = c ? String(c) : ''; safe.textContent = sf ? String(sf) : '';
      // one place, one IP: a place another part uses shows ⛔ (the same as the Setup Interview)
      rows.forEach(([el, k, part]) => { if (k) for (const c of [...el.children].slice(part ? 0 : 1)) c.classList.toggle('defVOff', !leftOn(k));
        if (part) el.classList.toggle('defVPartOff', !leftOn(k)); });      // a part not ticked: its line is not shown
      // a Drain or Tangential Inlet valve on Choose or Open IP: red (OakBarn Brewery, 2026-12-05: "The Red is for either Choose or Open IP")
      for (const [k] of VALVE_OPENINGS) { const sel = ctl(`${v}${k}Valve`), on = leftOn(pp + (k === 'Outlet' ? 'skirt' : 'tangential'));
        sel?.classList.toggle('valveNoneSel', on && (!sel.value || sel.value === 'none')); }
      // Other's own words only when Used for is Other (2026-12-02)
      ctl(v + 'UseOther')?.closest('.defVPair')?.classList.toggle('hidden', ctl(v + 'Use')?.value !== 'other');
      // Skynet Control? is only for an All in One (one with an API, like a Brewzilla 4.1): an All in One shows only its first line and its
      // Drain Outlet, ticked or not; every other vessel has no Skynet Control? and shows every line (OakBarn Brewery, 2026-12-02, his
      // Default Setting picture: "The Skynet Control only applies to All in One Vessels ... These 2 lines show up if control is checked or unchecked")
      const aio = ctl(v + 'Use')?.value === 'aio';
      sky.closest('.defVPair')?.classList.toggle('hidden', !aio);
      rows.forEach(([el, k], i) => el.classList.toggle('hidden', aio && i > 0 && k !== pp + 'skirt'));
      if (sightSel?.value) gauge.value = sightSel.value;
      if (sightSel) sight.querySelectorAll('label').forEach((l, i) => { if (i) l.classList.toggle('hidden', !sightSel.value); });
      const p = parts();
      for (const [k] of VESSEL_PARTS) { const sel = ctl(pp + k); if (!sel || k === 'sight') continue;
        for (const o of sel.options) { const by = o.value && spotTakenBy(p, o.value, k); o.disabled = !!by; o.textContent = (by ? '⛔ ' : '') + o.textContent.replace(/^⛔ /, ''); o.title = by ? `Used by the ${partWord(by)}` : ''; } } };
    grid.addEventListener('input', redo); grid.addEventListener('change', redo);
    last.after(wrap); last = wrap; grids.set(n, wrap); redo();
  }
  // Vessel 4 to 8 (the ones past the number): a button each opens its boxes
  const btns = h('div', { class: 'full defVBtns hidden' }), btnHead = h('div', { class: 'defVHead' }), btnList = h('div', { class: 'defVBtnList' });
  btns.append(btnHead, btnList); last.after(btns);
  let lastCount;
  const showFor = count => {
    lastCount = count; const c = vesselCountOf(count);
    for (const [n, x] of shuts) x.classList.toggle('hidden', !(n && c && n > c && open.has(n)));
    for (const [n, w] of grids) w.classList.toggle('hidden', !(c === 1 ? n === 0 : c > 1 && n >= 1 && (n <= c || open.has(n))));
    const rest = c ? VESSEL_NUMS.filter(n => n > c) : [];
    btns.classList.toggle('hidden', !rest.length);
    if (rest.length) { btnHead.textContent = rest.length > 1 ? `Vessel ${rest[0]} - ${VESSELS_MAX}: Click On Button` : `Vessel ${rest[0]}: Click On Button`;
      btnList.replaceChildren(...rest.map(n => h('button', { type: 'button', class: 'primary' + (open.has(n) ? ' cur' : ''), title: `Show or hide the boxes of Vessel ${n}`,
        onclick: () => toggleOpen(n) }, `Vessel ${n}`))); }
  };
  toggleOpen = n => { if (open.has(n)) open.delete(n); else open.add(n); showFor(lastCount); };
  return showFor;
}
```

### 707b. public/app.js: Default settings fields (Number of Hot Side Vessels, each vessel's boxes)

```js
    ['_bv', 'Hot Side Vessel Defaults', 'head'],
    ['vesselCount', `Number of Hot Side Vessels (${VESSELS_MIN} to ${VESSELS_MAX})`, 'num', null, false, false, { tip: 'Kettles, Mash Tuns and Hot Liquor Tanks (HLT), not the fermentors. With the questions under it, it works out your Brewer Level: it picks the Level a new Brewing Tab starts on in the New Schema Interview.' }],
    // each vessel's boxes (OakBarn Brewery, 2026-12-02, his Default settings picture): laid out in four columns under its own blue Vessel
    // heading after the form is drawn (defVesselGrids); one vessel keeps its own answers (vessel...), 2 to 8 vessels theirs (v1 ... v8)
    ...defVesselFields('vessel', 0, shownUnits), ...VESSEL_NUMS.flatMap(n => defVesselFields('v' + n, n, shownUnits)),
```

### 707c. public/app.js: Default settings load of each vessel's boxes

```js
  { const z = sizeIn(d.vesselSize, d.units === 'Metric' ? 'Metric' : 'US'); for (const [k] of VESSEL_SIZE_FIELDS) d['_vs_' + k] = z[k] ?? ''; }      // the vessel size, shown in the Units
  { const p = partsClean(d.vesselParts); for (const [k] of VESSEL_PARTS) d[`_vp0_${k}`] = p[k] ?? ''; }      // one vessel: its parts
  for (const n of VESSEL_NUMS) {      // 2 to 6 vessels: the parts and the sizes in their own boxes
    const p = partsClean(d[`v${n}Parts`]), z = sizeIn(d[`v${n}Size`], d.units === 'Metric' ? 'Metric' : 'US');
    for (const [k] of VESSEL_PARTS) d[`_vp${n}_${k}`] = p[k] ?? '';
    for (const [k] of VESSEL_SIZE_FIELDS) d[`_v${n}s_${k}`] = z[k] ?? '';
  }
  // the vessel box fields on Hot Side Vessel Defaults: as the vessel would be built from the answers (with what its box changed)
  for (const [v, n] of [['vessel', 0], ...VESSEL_NUMS.map(n => ['v' + n, n])]) { const w = interviewPot(d, v); for (const k of DEF_BOX_KEYS) d[`_vb${n}_${k}`] = w[k] ?? '';
    if (!d[v + 'HeatMethod'] && w.heat === 'element') d[v + 'HeatMethod'] = 'hysteresis'; }      // an element starts on Hysteresis (his picture)
```

### 707d. public/app.js: Default settings save of each vessel's boxes (1)

```js
    { const z = sizeClean(Object.fromEntries(VESSEL_SIZE_FIELDS.map(([k]) => [k, d['_vs_' + k]])), shownUnits); if (z) d.vesselSize = z; else delete d.vesselSize; for (const [k] of VESSEL_SIZE_FIELDS) delete d['_vs_' + k]; }
    d.vesselParts = partsClean(Object.fromEntries(VESSEL_PARTS.map(([k]) => [k, d[`_vp0_${k}`]]))); for (const [k] of VESSEL_PARTS) delete d[`_vp0_${k}`];      // one vessel: its parts
```

### 707e. public/app.js: Default settings save of each vessel's boxes (2)

```js
    // the vessel box fields of Hot Side Vessel Defaults back into each vessel's box: only what differs from the vessel built from the answers
    for (const [v, n] of [['vessel', 0], ...VESSEL_NUMS.map(n => ['v' + n, n])]) {
      const typed = Object.fromEntries(DEF_BOX_KEYS.map(k => [k, d[`_vb${n}_${k}`]])); for (const k of DEF_BOX_KEYS) delete d[`_vb${n}_${k}`];
      for (const k of ['HeatMethod', 'Heat2Method', 'Use']) if (d[v + k] === '') delete d[v + k];
      if (d[v + 'Use'] !== 'other' || !String(d[v + 'UseOther'] ?? '').trim()) delete d[v + 'UseOther']; else d[v + 'UseOther'] = String(d[v + 'UseOther']).trim();
      if (d[v + 'Skynet'] !== false) delete d[v + 'Skynet'];      // Skynet Control? is ticked unless it is saved false
      d['_vbt' + n] = typed; }
    for (const n of VESSEL_NUMS) {      // 2 to 6 vessels: the parts and the sizes back together
      d[`v${n}Parts`] = partsClean(Object.fromEntries(VESSEL_PARTS.map(([k]) => [k, d[`_vp${n}_${k}`]]))); for (const [k] of VESSEL_PARTS) delete d[`_vp${n}_${k}`];
      const z = sizeClean(Object.fromEntries(VESSEL_SIZE_FIELDS.map(([k]) => [k, d[`_v${n}s_${k}`]])), shownUnits); if (z) d[`v${n}Size`] = z; else delete d[`v${n}Size`];
      for (const [k] of VESSEL_SIZE_FIELDS) delete d[`_v${n}s_${k}`];
      for (const k of ['Heat', 'Use']) if (d[`v${n}${k}`] === '') delete d[`v${n}${k}`];
    }
```

### 707f. public/app.js: Default settings save of each vessel's boxes (3)

```js
    for (const [v, n] of [['vessel', 0], ...VESSEL_NUMS.map(n => ['v' + n, n])]) {      // now the parts and sizes are back: the boxes
      const typed = d['_vbt' + n]; delete d['_vbt' + n];
      const base = interviewPot(d, v, false), w = { ...interviewPot(d, v) };
      for (const [k, x] of Object.entries(typed)) if (x !== undefined && x !== '') w[k] = x;
      const box = vesselBoxDiff(w, base); if (box) d[v + 'Box'] = box; else delete d[v + 'Box']; }
```


## PR 708: Build a Vessel no longer asks for the default (2026-12-05)

OakBarn Brewery: "Vessel 1 sets the defaults" (Rule 2.81). Only Vessel 1 of the Setup Interview asks now.

### 708a. public/app.js: Build a Vessel's Drain and Tangential Valve ask

```js
// Build a Vessel's Drain Valve and Tangential Valve: moved off Choose, asks to make it the Hot Side Vessel Default, the same as the Setup
// Interview (OakBarn Brewery, 2026-12-05: "Choice triggers the ask User Default pop up"); the interview's vessel box asks on its own
const BV_VALVE_SEL = 'select[data-k="outletValve"], select[data-k="tangentialValve"]';
document.addEventListener('focusin', ev => { const t = ev.target; if (t?.matches?.(BV_VALVE_SEL)) t.dataset.was = t.value; }, true);
document.addEventListener('change', ev => { const t = ev.target; if (!t?.matches?.(BV_VALVE_SEL) || t.closest('.ivVesselBox') || t.dataset.was !== '' || !t.value) return;
  t.dataset.was = t.value; askDefaultValve(null, 'vessel', t.dataset.k === 'outletValve' ? 'Outlet' : 'Tangential', t.value, POT_VALVES).catch(e => toast(e.message, true)); }, true);
```
