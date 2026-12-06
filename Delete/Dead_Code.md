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


## 2026-12-05: second look

OakBarn Brewery, 2026-12-05: *"Look for dead code and rabbit hole in the code."* The same program check, then by hand. Only code that nothing in the Panel, the Importer or the Brain uses was taken out; code only a test still reads stayed (see the PR).

| # | File | What it was | Why it was dead |
|---|------|-------------|-----------------|
| 49 | lib/brainoff.js (line 17) | The Pi sudoers file path for power off | Nothing reads it: power off on a Pi is set up by the install steps, not by this constant. |
| 50 | public/app.js (line 2166) | Manual Valve: "same both ways" check (Horizontal Left / Right greyed) | Nothing calls it: Orientation now has only Horizontal / Vertical and the Flip boxes (Panel Update 14). |
| 51 | public/app.js (line 2176) | Hose Bib Inlet choices list (Top / Bottom) | Nothing reads it: the Inlet is worked out by mvInletOf. |
| 52 | public/app.js (line 9322) | Old Vessel Device builder: its question list, spot names and the Pick-a-spot pop-up | Nothing calls them: Build a Vessel (Rule 19.13) asks its own questions; the old Pick pop-up is no longer opened. |
| 53 | public/app.js (line 9580) | Default settings: a vessel's Manual Valve rows (2026-11-29 version) | Nothing calls it: Hot Side Vessel Defaults has its own rows since 2026-12-05. |
| 54 | public/app.js (line 9768) | Sparge Return Tee pictures for the Built picture | Nothing reads it: the Tee is drawn from its own Widget pictures. |
| 55 | public/app.js (line 10205) | Old Vessel Device builder: 🔨 Build (puts the template vessel on the Build Tab) | Nothing calls it: Build a Vessel builds the Stainless Pot (Rule 19.13). |
| 56 | public/app.js (line 22219) | Reload the Equipment Profiles list | Nothing calls it. |
| 57 | public/app.js (line 23553) | Hover Help text for a profile's Default switch | Nothing shows it: each profile tab has its own words. |
| 58 | public/brewcalc.js (line 81) | Default pitch temperature, 20 °C | Nothing reads it: the Recipe's own pitch temperature is used. |
| 59 | public/numformat.js (line 24) | A number format's words | Nothing calls it. |
| 60 | public/qtyshow.js (line 42) | The metric unit a Process works in | Nothing calls it. |
| 61 | public/setupinterview.js (line 50) | Setup Interview: One / Two / Three vessels choices | Nothing reads it: the number of vessels is asked another way now. |
| 62 | public/setupinterview.js (line 1177) | Setup Interview: New Schema or Add to the Schema choices | Nothing reads it. |
| 63 | public/skysearch.js (line 60) | Close the Skynet search box | Nothing calls it: the box closes itself. |
| 64 | public/transfers.js (line 18) | Transfer Profile columns (Low / Regular) | Nothing reads it: one rate per path since 2026-12-04, Low = Regular x Low factor. |
| 65 | public/unitconvert.js (line 95) | The list of every vessel size key | Nothing reads it. |

### 49. lib/brainoff.js, line 17

```js
export const SUDOERS_FILE = '/etc/sudoers.d/skynet-brewer-poweroff';
```

### 50. public/app.js, line 2166

```js
// the Skynet Manual Ball and Butterfly Valve drawings look the same mirrored (Rule 18.52): Horizontal Left / Right is greyed for them; a
// User's own picture may not be, so it keeps Left / Right
const mvSameBothWays = g => mvOrientOf(g) === 'h' && ['', 'Images/Skynet/Valves/Manual_Ball_Valve_Side_Closed.svg', 'Images/Skynet/Valves/Valve_Manual_ClosedH.svg', ...Object.values(MV_BFLY)].includes(g?.image || '');
```

### 51. public/app.js, line 2176

```js
const MV_INLETS = [['t', 'Top'], ['b', 'Bottom']];
```

### 52. public/app.js, line 9322

```js
const vbFields = w => {
  const metric = w.units === 'Metric', unit = metric ? 'cm' : 'inches';
  // a Picked spot shows as its own choice; picking Pick again opens the vessel again
  const pk = (k, list) => { const ip = vbPicked(w[k]); return ip ? [...list, [w[k], `Picked: ${vbSpotName(w, ip)}`]] : list; };
  return [['_vbq', 'Answer what your vessel has. 🔨 Build puts it on the 🔨 Build Tab; the dialogs for what you picked are then beside it.', 'note'],
    ['label', '1. Label (shown on the Tab, for example HLT; never blank)', 'text'],
    ['vtype', '2. General Type (Other lets you type your own)', 'vlist', 'vbTypes'],
    ['workspace', '3. Tab it goes on (when the Build is saved)', 'sel', vbTabs()],
    ['units', '4. Units', 'sel', [['US', 'US (gallons, inches)'], ['Metric', 'Metric (liters, cm)']], true],
    ['volume', `5. Volume (${metric ? 'Liters' : 'Gallons'})`, 'num'],
    ['vheight', `6. Height (${unit})`, 'num', null, false, false, { tip: `Empty: the plain vessel shape.` }], ['diameter', `7. Diameter (${unit})`, 'num', null, false, false, { tip: `Empty: the plain vessel shape.` }],
    ['drain', '8. Bottom Drain', 'sel', pk('drain', VB_DRAIN)], ['tangential', '9. Tangential Inlet', 'sel', pk('tangential', VB_TANGENTIAL)],
    ['sparge', '10. Sparge Arm / Steam Slayer', 'sel', pk('sparge', VB_SPARGE)],
    ['probe', '11. Thermowell / Probe (no IP of its own; on an IP it closes it like an End Cap)', 'sel', pk('probe', VB_PROBE_SPOTS)],
    ['heater', '12. Heating Element (no IP of its own; on an IP it closes it like an End Cap)', 'sel', pk('heater', VB_HEAT_SPOTS), true],
    ...(w.heater !== 'none' ? [['heater2', '12a. Second Heating Element (more than one is fine)', 'sel', pk('heater2', VB_HEAT_SPOTS)]] : []),
    ['herms', '13. HERMS Coil', 'sel', VB_HERMS],
    // the Fermentor Control (OakBarn Brewery, 2026-11-10, Rule 6.30): Heat and Cooling held by one Setpoint; they take no spot
    ['fctl', '14. Fermentor Control: Heat and Cooling held by one Setpoint (they take no spot; needs the Thermowell / Probe)', 'sel', VB_FERM]];
};
// a spot's name: a preset IP's, or the User IP's made by Pick
const vbSpotName = (w, k) => (w.userIps || []).find(u => u.key === k)?.name || EQ_VW.ports[k]?.name || k;
// Pick: a blank vessel; a double-click marks the spot (Undo takes it off), 💾 Save keeps it. Near a preset IP (one not used by another
// answer) it takes that IP; anywhere else it makes a User IP. Resolves to the IP key, or null for Cancel.
const VB_SNAP = 0.07;
function vbPickSpot(t, w, field) {
  return new Promise(res => {
    const used = new Set(Object.keys(VB_PICKABLE).filter(k => k !== field).map(k => vbPicked(w[k])).filter(Boolean));
    const presets = Object.entries(EQ_VW.ports).filter(([k, d]) => d.vw && !used.has(k)).map(([k, d]) => ({ k, name: d.name, x: d.pos[0][1], y: d.pos[0][2] }));
    const box = h('div', { class: 'vbPickBox', title: 'Double-click where it is on your vessel' }, h('img', { src: media(t.image || EQ_VW.image), alt: 'The vessel', draggable: 'false' }));
    for (const q of presets) box.append(h('span', { class: 'vbPreset', title: q.name, style: `left:${q.x * 100}%;top:${q.y * 100}%` }));
    const mark = h('span', { class: 'vbMark hidden' }), info = h('p', { class: 'vbPickInfo' }, 'Double-click the spot. Small dots are the preset IPs; a spot near one takes it.');
    box.append(mark);
    let at = null;
    box.ondblclick = ev => {
      const r = box.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      const aspect = r.height / r.width, near = presets.map(q => [q, Math.hypot(q.x - x, (q.y - y) * aspect)]).sort((a, b) => a[1] - b[1])[0];
      at = near && near[1] <= VB_SNAP ? { key: near[0].k, x: near[0].x, y: near[0].y, name: near[0].name } : { x: +x.toFixed(3), y: +y.toFixed(3) };
      mark.style.left = at.x * 100 + '%'; mark.style.top = at.y * 100 + '%'; mark.classList.remove('hidden');
      info.textContent = at.key ? `It takes the preset ${at.name} IP. 💾 Save keeps it, ↶ Undo takes it off.` : 'A new User IP goes here. 💾 Save keeps it, ↶ Undo takes it off.';
      save.disabled = false;
    };
    const close = v => { d.close(); d.remove(); res(v); };
    const undo = h('button', { type: 'button', onclick: () => { at = null; mark.classList.add('hidden'); save.disabled = true; info.textContent = 'Double-click the spot.'; } }, '↶ Undo');
    const save = h('button', { type: 'button', class: 'primary', disabled: true, onclick: () => {
      if (!at) return;
      if (at.key) return close(at.key);
      w.userIps ||= []; let n = 1; while (w.userIps.some(u => u.key === 'u' + n)) n++;
      w.userIps.push({ key: 'u' + n, name: VB_PICKABLE[field], x: at.x, y: at.y });
      close('u' + n);
    } }, '💾 Save');
    const d = h('dialog', { class: 'vbPickDlg', 'data-nomenu': '' }, h('h3', {}, `Pick: ${VB_PICKABLE[field].replace(/^Picked /, '')}`, ' ', helpIcon(['vessel-device-builder'], () => close(null))),
      info, box, h('div', { class: 'bar' }, undo, h('span', { class: 'spacer' }), h('button', { type: 'button', onclick: () => close(null) }, '✖ Cancel'), save));
    d.oncancel = ev => { ev.preventDefault(); close(null); };
    document.body.append(d); d.showModal();
  });
}
```

### 53. public/app.js, line 9580

```js
// Default settings: a vessel's Manual Valves, as in the Setup Interview (Manual Valves, 2026-11-29): the valve on its Outlet and its
// Tangential Inlet, and a QD on its end
const valveDefRows = (v, of) => VALVE_OPENINGS.flatMap(([k, words]) => [[`${v}${k}Valve`, `${of}: ${words} Manual Valve`, 'sel', [['', '(not set)'], ...MANUAL_VALVES], false, false, { tip: 'The manual valve on this opening, or None. Not set: no valve.' }],
  [`${v}${k}ValveConn`, `${of}: ${words} Connection to Manifold`, 'sel', [['', 'Choose'], ...VALVE_CONNS], false, false, { tip: 'How the end of this valve is connected to the Manifold.' }]]);
```

### 54. public/app.js, line 9768

```js
const SPARGE_TEE_PICS = { instrument: 'Images/Skynet/Other_Equipment/Skynet_TC15_Instrument_Tee_Probe_Run.svg', long: 'Images/Skynet/Other_Equipment/Skynet_TC15_Long_Tee_Probe_Run.svg' };
```

### 55. public/app.js, line 10205

```js
// 🔨 Build: the vessel on the left of the 🔨 Build Tab. Nothing is left behind when something is wrong.
function vbBuild(t, w) {
  const keep = { graphics: clone(draft.graphics), elements: clone(draft.elements), workspaces: clone(draft.workspaces) }, keepWs = wsName;
  try {
    const taken = [...draft.graphics.map(x => x.name), ...draft.elements.map(e => e.name)].filter(Boolean).map(x => String(x).toLowerCase());
    const base = plainLetters(String(w.label).trim()).replace(/\s+/g, '~').replace(/[^\w~]/g, '') + '_Vessel';      // a space in the Label is ~ (HLT~2_Vessel)
    let name = base; for (let n = 2; taken.includes(name.toLowerCase()); n++) name = `${base}_${n}`;
    addTemplateToTab('vessel', t, w.workspace, name);
    const g = sel?.kind === 'gfx' && draft.graphics.find(x => x.id === sel.id);
    if (!g || !isVDev(g)) throw new Error('The Vessel Device could not be made');
    const on0 = vbPlaced(w), mine = (w.userIps || []).filter(u => on0.includes(u.key));      // only the User IPs it uses (Pick)
    if (mine.length) { g.userIps = clone(mine); for (const u of mine) g.ports[u.key] = { installed: true, position: 'VW User ' + u.key, standard: stdShort(g.std || t.std), label: u.name }; }
    const old = clone(g), method = vbSizeMethod(w);
    const pre = {}; for (const [q, part] of [['heater', 'heaterPart'], ['probe', 'probePart']]) if (w[part] && vbSpotIp(w[q])) pre[vbSpotIp(w[q])] = w[part];      // the imported Heater and Probe, picked first
    if (Object.keys(pre).length) g.vbPre = pre; else delete g.vbPre;
    Object.assign(g, { label: String(w.label).trim(), vtype: w.vtype, units: w.units, volume: +w.volume, x: 240, y: 60, vbOpen: true, vbBuilt: true, vbWant: vbWant(w), vbOpenings: vbOpenings(w), probeStyle: w.probe === 'center' ? 'front' : 'thermowell' });
    if (method === 'diameter') Object.assign(g, { sizeMethod: 'diameter', diameter: +w.diameter, vheight: +w.vheight }); else { delete g.sizeMethod; delete g.diameter; delete g.vheight; }
    [g.w, g.h] = vBox(g, vScaleFor(w.workspace));
    const on = vbPlaced(w);
    for (const [k, d] of Object.entries(EQ_VW.ports)) if (g.ports[k]) g.ports[k].installed = !!d.vw && on.includes(k);      // the old Probe and Element spots are not used
    if (w.herms !== 'none') g.herms = w.herms; else delete g.herms;
    if (w.fctl && w.fctl !== 'none') Object.assign(g, { vbFerm: w.fctl, vbFermWant: vbFermWant(w) }); else { delete g.vbFerm; delete g.vbFermWant; }      // Rule 6.30
    syncVesselPorts(g, old); shiftVesselParts(g, g.x - old.x, g.y - old.y);
    sel = { kind: 'gfx', id: g.id };
    renderTabs(); renderWs();
    toast(`${g.label} is on the 🔨 Build Tab. Finish it with the Vessel Builder beside it.`, false, 8000);
    return true;
  } catch (err) {
    Object.assign(draft, keep); wsName = keepWs; sel = null; renderTabs(); renderWs();
    toast(err.message, true, 9000);
    return false;
  }
}
```

### 56. public/app.js, line 22219

```js
const refreshProfiles = async () => { S.profiles = await api('GET', '/ui/equipment'); };
```

### 57. public/app.js, line 23553

```js
const PROF_DEFAULT_TIP = 'On: a new one\'s Add box picks this profile first. Only one in the list is the Default; turning it on here turns it off on the others.';
```

### 58. public/brewcalc.js, line 81

```js
export const PITCH_DEFAULT_C = 20;
```

### 59. public/numformat.js, line 24

```js
export const numFormatWord = k => NUM_FORMATS.find(([x]) => x === k)?.[1] ?? '';
```

### 60. public/qtyshow.js, line 42

```js
// the metric unit a Process works in for this unit (bar, L, L/min, kg)
export const qMetricUnit = own => unitOf(own) ? QTY_FAMILIES[unitOf(own)[0]][0] : own;
```

### 61. public/setupinterview.js, line 50

```js
export const VESSEL_COUNTS = [['1', 'One vessel', 'One pot, or one All In One'], ['2', 'Two vessels', 'A Mash Tun (it may be a cooler) and a Kettle'], ['3', 'Three or more vessels', 'HLT, Mash Tun and Kettle']];
```

### 62. public/setupinterview.js, line 1177

```js
export const BUILD_HOWS = [['new', 'A new Schema (most common)'], ['add', 'Add to the Schema loaded now']];
```

### 63. public/skysearch.js, line 60

```js
export function closeSkySearch() { box?.remove(); box = null; }
```

### 64. public/transfers.js, line 18

```js
export const COLS = [['low', 'Low'], ['regular', 'Regular']];
```

### 65. public/unitconvert.js, line 95

```js
export const VESSEL_SIZE_KEYS = VOLS.concat(LENS);
```

### Rabbit holes found 2026-12-05 (nothing changed, no rewrites)

1. **Code kept alive only by a test.** DONE 2026-12-06 (PR 706, item 1): taken out, see entries below. Kept as test tools only: skynetGroupOf, SKYNET_PICTURES, SORT, _forgetKeys, ALL_TOPICS, DB_TRIGGER, RIGHT_CLICK_PAGE and MENU_ALL (each checks a real list the Panel uses).
2. **Two vessel builders.** DONE 2026-12-06 (PR 706, item 2): the old Vessel Device Builder go-between is out (the Importer's 🔨 Build column, vbFromHash, potFromVb and most of public/vesselbuilder.js). Build a Vessel is the one builder.
3. **Paths for things saved before a change.** PARTLY DONE 2026-12-06 (PR 706, item 3): out are the Brew Process step renames (Add Grain, Cool), the Database dialog's old In a Group and Every 1 day at 12 AM, and mvJoinEnds (pipes joined to the middle of a Manual Valve). KEPT for now, because the samples Skynet ships (Three Vessel One Pump, BrewZilla) are still saved the old way and load through them: an Interface with no saved ID (ifaceIdOf), Vessels with no Gallons, Alarms with no alarmClass, the US-to-metric once-over (lib/store.js, lib/equipment.js, lib/profiles.js) and the Schema-wide Equipment Profile move (lib/schemas.js toTabs). They go once the samples are re-made under the new rules. The Heaters Off list of older controls (lib/heatersoff.js OLD_CONTROLS) stays: those Device types are still made, and it is a safety stop.
4. **Very long functions, where bugs hide.** server.js route (one function of about 1,200 lines that answers every request), public/app.js setupInterview (783 lines), fieldOne (484), newDeviceDialog (404), lib/engine.js compileText (395), editItem (346), renderDefaultTab (315). public/app.js is 24,520 lines in one file. Splitting them would be a rewrite, so nothing was changed.

## PR 706: items 1 to 3 (2026-12-06)

OakBarn Brewery: "do away with 1 2 and 3. We are going to create some new schema with all the new rules"; "BruControl had no vessels".

### Item 1, code only a test used

### 66. lib/filedate.js (lines taken out)

```js
export const fileDay = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
```

### 67. lib/heatersoff.js (lines taken out)

```js
export const isHeater = el => isHeaterElement(el) || OLD_CONTROLS.includes(el?.type) || isSgasValve(el);
```

### 68. lib/importer.js (lines taken out)

```js
// The first of the default folders that is there; if none is, the first one (shown as "not found, pick your folder")
export function startFolder(candidates, exists = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } }) {
  return candidates.find(p => exists(p)) ?? candidates[0] ?? '';
}
```

### 69. lib/sensors.js (lines taken out)

```js
// Where water boils at an altitude (feet above sea level), for the high point: about 1 °F lower for every 500 ft
export const boilAt = (feet, units) => { const f = 212 - (Number(feet) || 0) / 500; return isCelsius(units) ? (f - 32) * 5 / 9 : f; };
```

### 70. lib/store.js (lines taken out)

```js
// The Alarm Chain of a timer is kept in the order its steps go On (OakBarn Brewery 2026-11-09): on a count-down timer the most time
// left first, on a count-up timer the least first. Steps with no time keep their order after them. A new step is put in its place.
export function orderChain(chain, countdown = true) {
  if (!Array.isArray(chain)) return chain;
  const timed = chain.filter(s => s?.at), rest = chain.filter(s => !s?.at);
  timed.sort((a, b) => countdown ? chainAt(b) - chainAt(a) : chainAt(a) - chainAt(b));
  return [...timed, ...rest];
}
```

### 71. public/app.js (lines taken out)

```js
import { PELTIER_DB_POP, PUMP_MODELS, pumpPic, pumpTotalOf, PUMP_COVER_COLORS, PUMP_NUMS, PUMP_ROWS, PUMP_COVER_PICKS, PUMPS_MIN, PUMPS_MAX, IOT_DIALOGS, PLAN_KINDS, pageNumber, mustBuild, MANUAL_VALVES, VALVE_OPENINGS, boxValvesNone, PELTIER_SKYNET_START, pumpTypeOfModel, BUILD_SONG, BUILD_SONG_AT, AIO_PICKS, aioTemplateOf, aioGraphicOf, AIO_GRAPHICS, AIO_PICS, aioVolumes, aioSizeOf, AIO_MODELS, AIO_LIKES, aioModelsOf, aioModelOf, aioModelClean, VALVE_PLACES, BOX_NONE_PLACES, valveRowsOf, rowValveOf, valvesConnMissing, valvesNone, VALVE_NONE_WARN, processTakenBy, isAioVessel, SIMPLE_POTS, BUILT_STEPS, BUILT_LOCK_TIP, VESSEL_NUMS, copyVessel, vesselOfHeat, IFACE_NUMS, ifaceWords, ifacesOf, ifaceClean, deviceList, devPortsClean, devPortWords, BUILD_SPOT_DEV, buildTargets, buildAllClean, devicesLeft, targetLabel, FERMENTOR_ROWS, FERMENTOR_COOLS, FERMENTOR_TYPES, FERMENTORS_MIN, FERMENTORS_MAX, fermentorCountOf, PART_SPOT, ELEMENT_SPOT_GROUPS, SPOT_GROUPS, spotTakenBy, freeSpot, partWord, vesselCountOf, SIGHT_SPOTS, VESSELS_MIN, VESSELS_MAX, partsWords, partsClean, spotsOf, LAYOUT_SIDES, vesselLayoutSvg, VESSEL_PARTS, VESSEL_SPOTS, VESSEL_USES, MULTI_HEATS, breweryBuildOf, headOf, interviewPot, sizeFieldsOf, sizeUnit, sizeVolume, sizeSafe, sizeIn, sizeClean, VESSEL_SIZE_FIELDS, VESSEL_SIZE_TIPS, sizeTyped, deadDepthOf, deadSpaceOf, SETUP_QUESTIONS, SETUP_STEPS, SETUP_WELCOME, SETUP_GUIDE, SETUP_TICK, SETUP_DROP, SETUP_HOTSPOTS, SETUP_START, SETUP_INTRO, SETUP_INTRO_NUMS, SETUP_CLOSE_PARAS, SETUP_CLOSE_MENU, BREWER_LEVELS, BREWER_LEVEL_DEFAULT, nsiLevelOf, setupNeeded, shownQuestions, joinedBranch, pairedRow, numTyped, startAnswers as setupStart, answerWords, answerError, setupSave, choicesOf, askOf, asDropdown, asTicks, tickChoices, whenOk, PUMP_COUNTS, VESSEL_KEYS, brewerLevelOf, vesselStart, VESSEL_HEATS, PARTS_ASKED, ipLayoutSvg, AUTOMATION_KINDS, INTERFACES_MIN, INTERFACES_MAX, interfaceCountOf, answeredAtStart, isGreen, nextOpen, stepGreen, mustMissing, setupMustMsg, SETUP_OPEN_MSG, volShown, volLiters, pumpTypeOf, isManualType, isSumpType, ivPumpModel, pumpModelsOf, endMissing, hasCover, sumpPics, ALL_PUMP_MODELS, pumpBoxOf, pumpCoverOf, pumpBoxClean, PUMP_TYPES, vesselMatchSvg, manifoldItems, manifoldLabel, vesselBoxDiff, vesselProcesses, VALVE_CONNS, BRAIN_KINDS, GAS_VALVE_TYPES, GAS_VALVE_POWER, targetWords, copyPump, pumpOfType, ownerLabel, interviewTabs, interviewTabOf, PUMP_PICS, pumpOrderLabel, DEFAULT_PUMP_MODEL, defaultPumpOf, skyTicksOf, skyStartOf, skyTipOf, skyPop, heatSkyOn, coolSkyOn, HEAT_SKY_START, COOL_SKY_START, SKY_DEFAULTS, setSkyDefaults, GAS_BURNER_PICS, IV_VESSEL_PROBE, vesselProbeId, elemProbesResolve } from './setupinterview.js';
import { POT_TEMPLATE, POT_TEMP_PICK, POT_VALVES, POT_IP_END, POT_OUTLET, POT_OUTLET_TIP, POT_PROBE, POT_PROBE_TIP, POT_TANGENTIAL, POT_TANGENTIAL_TIP, POT_SIGHT, POT_VOLSENSOR, POT_HEAT, POT_HEATER, POT_GAS, POT_IGNITER, POT_GAS_WARNING, POT_SPARGE, POT_SPARGE_SHUT, POT_HERMS, POT_HERMS_MAT, POT_HERMS_IN, potHermsKeys, POT_SPARGE_TEE, POT_STEAM, POT_REDUCER, POT_STEAM_IP, steamRd, POT_IP_TYPES, POT_TEMP, POT_TEMP_MOUNT, POT_FLOAT_LOC, POT_FLOAT_NC, potIsMash, potStart, potSpots, potFreePlaces, potProblems, potSvg, potAspect, potSummary, potWalls } from './vesselpot.js';
```

### 72. public/brewcalc.js (lines taken out)

```js
// the stand a temperature is nearest to (stands with no temperature are left out)
export const nearestStand = (tempC, stands) => { const st = stands.filter(s => s.tempC !== null); return st.length ? st.reduce((a, s) => Math.abs(s.tempC - tempC) < Math.abs(a.tempC - tempC) ? s : a, st[0]).key : standByTemp(tempC); };
```

### 73. public/datadisplay.js (lines taken out)

```js
// the words for a pick (for the Properties and the notes)
export const displayWord = (el, k) => (displayChoices(el) ?? DISPLAY_CHOICES[kindOf(el)] ?? []).find(([key]) => key === k)?.[1] ?? '';
```

### 74. public/hoverhelp.js (lines taken out)

```js
export const hoverDelayNow = () => hoverDelay;
```

### 75. public/importer/connect.js (lines taken out)

```js
export function chainsFromLinks(links) {
  const chains = [];
  for (const l of links) addLink(chains, l);
  return chains;
}
```

### 76. public/labelguard.js (lines taken out)

```js
export const LABEL_WARN = 'The Label cannot be blank.';
```

### 77. public/mediapaths.js (lines taken out)

```js
export const AUDIO_PATRON = 'Patron';
```

### 78. public/naming.js (lines taken out)

```js
// Virtual ports, as BruControl numbers them (Fritz, 2026-10-23): a hydrometer (Hydro: a Tilt or any other) has no pin,
// so the 1st one is port 200, the 2nd 201 ... (index from 1). It is the Hydrometer's Port, and in its name (Rule 6.25).
export const HYDRO_PORT_BASE = 200;
export const hydroPort = index => String(HYDRO_PORT_BASE + Math.max(1, Math.trunc(Number(index) || 1)) - 1);
```

### 79. public/pipefit.js (lines taken out)

```js
export const PIECE_OWN = ['id', '_key', 'name', 'label', 'labelVisible', 'points', 'from', 'to'];
```

### 80. public/recipecalc.js (lines taken out)

```js
// "1 Pack", "2 Packs", "11.5 g"
export function yeastAmountText(y) {
  const a = y?.amount ?? 1, un = yeastUnitOf(y);
  return `${round(n(a), 2)} ${un === 'Packs' && n(a) === 1 ? 'Pack' : un}`;
}
```

### 81. public/semi.js (lines taken out)

```js
export const SEMI_TYPES = [...SEMI_CONTROL_TYPES, 'manualValve'];
export const isSemi = el => SEMI_TYPES.includes(el?.type);
```

### 82. public/setupinterview.js (lines taken out)

```js
// what the end build adds for the way it is heated (2026-11-27: "on something like a Brewery Gas Burner it would add the burner and
// ignition to the end build"); kept in the Brewery Build as `adds`
export const BUILD_ADDS = { burner: 'Gas Burner', igniter: 'Burner Igniter', element: 'Heating Element', probe: 'Temperature Probe' };
// the words for what the build adds ('' when it adds nothing)
export const addsNote = (a, heatKey = 'vesselHeat') => { const ad = ONE_VESSEL_HEATS[a?.[heatKey]]?.adds; return ad?.length ? `Your build also gets: ${ad.map(k => BUILD_ADDS[k]).join(' and ')}.` : ''; };
export const AIO_GRAPHICS = AIO_PICKS.filter(([k]) => AIO_PICS[k]);
export const PUMP_COVER_PICKS = [['None', 'None (no cover)'], ...Object.keys(PUMP_COVER_COLORS).map(c => [c, c + ' cover']), ['User', 'User Add']];      // the same as Add Pump on the Build Tab (2026-11-30); User Add's color is set in its Add Pump box
export const PUMP_TYPE_WORDS = k => (PUMP_TYPES.find(([x]) => x === k)?.[1] || '').replace(/\n/g, ' ');
```

### 83. public/skconst.js (lines taken out)

```js
// its Label: "Liters per Gallon"
export const constantLabel = name => BY_NAME.get(String(name ?? '').toLowerCase())?.[4] ?? '';
```

### 84. public/vername.js (lines taken out)

```js
export const VERSION_RE = /^\d{6}_\d{2}_\d{2}_\d+$/;
```

### 85. public/vesselpot.js (lines taken out)

```js
export const POT_REDUCER = [['none', '(None)'], ['reducer', '2 in to 1.5 in Reducer']];
// one line for each thing chosen
export function potSummary(w) {
  const word = (list, k) => list.find(([x]) => x === k)?.[1] || k, u = metricOf(w) ? 'cm' : 'in', L = [];
  L.push(`${w.label || '(no Label)'}: ${w.vtype}, ${w.diameter || '?'} ${u} across and ${w.vheight || '?'} ${u} high`);
  if (w.outlet !== 'none') L.push(`Outlet: ${word(POT_OUTLET, w.outlet)}, ${word(POT_VALVES, w.outletValve)}`);
  if (potFalseBottom(w)) L.push(`False Bottom: ${potFalseBottom(w)} ${u} above the bottom`);
  if (potHasTemp(w)) L.push(`Temperature: ${word(POT_TEMP, w.tempKind)}${w.tempKind === 'electronic' && w.probeType ? ' ' + w.probeType : ''}, ${word(POT_TEMP_MOUNT, w.tempMount)}, ${word(POT_PROBE, w.probe)}`);
  for (const n of [1, 2]) if (w['float' + n] && w['float' + n] !== 'none') L.push(`Level or Float ${n}: ${word(POT_FLOAT_LOC, w['float' + n])}, ${w[`float${n}Ht`]} ${u} from the bottom, ${word(POT_FLOAT_NC, w[`float${n}Nc`])}`);
  if (w.tangential !== 'none') L.push(`Tangential Inlet: ${word(POT_TANGENTIAL, w.tangential)}, ${word(POT_VALVES, w.tangentialValve)}`);
  if (w.sight !== 'none') L.push(`Sight Gauge: ${word(POT_SIGHT, w.sight)}`);
  if (w.volSensor !== 'none') L.push(`Volume Pressure Sensor: ${word(POT_VOLSENSOR, w.volSensor)}`);
  if (w.heat === 'element') for (const [k, ht, n] of [['heater', 'heaterHt', 1], ['heater2', 'heater2Ht', 2]]) if (w[k] !== 'none') L.push(`Heater ${n}: ${word(POT_HEATER, w[k])}, ${w[ht]} ${u} above the bottom`);
  if (w.heat === 'gas') L.push(`Gas Burner: ${word(POT_GAS, w.gas)}, Igniter ${word(POT_IGNITER, w.igniter)}`);
  if (w.sparge !== 'none') L.push(`Sparge Return: ${word(POT_SPARGE, w.sparge)}; shutoff ${word(POT_SPARGE_SHUT, w.spargeShut)}; tee ${word(POT_SPARGE_TEE, w.spargeTee)}`);
  if (w.steam !== 'none') L.push(`Steam Slayer: ${word(POT_STEAM, w.steam)}, IP ${w.steamIp === '1.5' ? '1.5' : '2.0'} TC${steamRd(w) ? ', 2 in to 1.5 in Reducer' : ''}`);
  if (w.herms && w.herms !== 'none') L.push(`HERMS Coil: ${word(POT_HERMS_MAT, w.hermsMat)}, ${word(POT_HERMS, w.herms)}${w.herms[0] === w.herms[1] ? ', ' + word(POT_HERMS_IN, w.hermsIn) : ''}`);
  const x = Object.entries(w.extras || {}).filter(([, v]) => v); if (x.length) L.push(`Additional IPs: ${x.map(([k, v]) => `${potFreePlaces({}).find(([p]) => p === k)?.[1] || k} ${word(POT_IP_TYPES, v)}${w.extraCaps?.[k] ? ' with an End Cap' : ''}`).join(', ')}`);
  return L;
}
```

### Item 2, the old Vessel Device Builder go-between (Importer 🔨 Build column, vbFromHash, potFromVb, most of vesselbuilder.js)

### 86. importer.js (lines taken out)

```js
    if (['/style.css', '/favicon.svg', '/favicon.ico', '/hoverhelp.js', '/naming.js', '/semi.js', '/vesselbuilder.js', '/links.js', '/heatmethod.js', '/hydrometer.js', '/themes.js', '/themeboot.js', '/extlinks.js'].includes(p)) return sendFile(res, path.join(PUBLIC, p.slice(1)));
```

### 87. public/app.js (lines taken out)

```js
import { VB_TEMPLATE, VB_GENERAL, vbUserType, VB_DRAIN, VB_TANGENTIAL, VB_SPARGE, VB_PROBE_SPOTS, VB_HEAT_SPOTS, VB_HERMS, VB_PICKABLE, vbPicked, vbStart, vbSpotIp, vbRealGallons, vbSizeMethod, vbWant, vbPlaced, vbProblems, VB_PIECE_TPL, VB_OPENING_WORD, vbPieceList, vbOpenings, vbChainClean, vbChainProblems } from './vesselbuilder.js';
    pick(); addEventListener('hashchange', () => { if (pick()) { setView('workspace'); renderTabs(); renderWs(); } else vbFromHash(); });
  if (S.importBuild) vbFromHash();      // the BruControl Import's Vessels step: build this vessel
// the BruControl Import's Vessels step opens the Build page with #vb=<answers> (one vessel): the builder starts from them
function vbFromHash() {
  const m = location.hash.match(/^#vb=(.+)$/); if (!m) return;
  let pre = null; try { pre = JSON.parse(decodeURIComponent(m[1])); } catch { return; }
  history.replaceState(null, '', location.pathname);
  if (pre && typeof pre === 'object') vesselBuilder(pre);
}
// pre: answers to start from (the BruControl Import's Vessels step: vbFromImport), with heaterPart / probePart, the imported ones
  const tabs = vbTabs(), part = pre && draft.elements.find(e => e.name === pre.heaterPart || e.name === pre.probePart);
  const from = part?.workspace && tabs.some(([n]) => n === part.workspace) ? part.workspace : buildWs()?.name === wsName ? buildWs().from || wsName : wsName;      // an imported vessel goes on its Heater's or Probe's Tab
  const w = potStart({ probeType: bd.defProbeType || '', tempKind: bd.defTempKind === 'analog' ? 'analog' : 'electronic', tempMount: bd.defTempMount === 'direct' ? 'direct' : 'thermowell', ...potFromVb(pre || {}), workspace: tabs.some(([n]) => n === from) ? from : tabs[0]?.[0] || '' });
// the old builder's answers (the BruControl Import's Vessels step) as the Stainless Pot's
function potFromVb(v) {
  const o = { ...v }; delete o.drain; delete o.probe; delete o.heater; delete o.heater2; delete o.tangential; delete o.sparge;
  if (v.drain) o.outlet = v.drain === 'cBottomOutlet' ? 'bottom' : v.drain === 'none' ? 'none' : 'low';
  if (v.tangential) o.tangential = v.tangential === 'right' ? 'right' : v.tangential === 'none' ? 'none' : 'left';
  if (v.sparge) o.sparge = v.sparge === 'left' ? 'left' : v.sparge === 'right' ? 'right' : 'none';
  if (v.heaterPart || (v.heater && v.heater !== 'none')) Object.assign(o, { heat: 'element', heater: 'backRight' });
  if (v.probe === 'none') o.probe = 'none';
  return o;
}
    const pre = {}; if (w.heaterPart && want.element1) pre.element1 = w.heaterPart; if (w.probePart && want.probe) pre.probe = w.probePart;
    if (Object.keys(pre).length) g.vbPre = pre; else delete g.vbPre;
  if (g.vbPre) { delete g.vbPre[k]; if (!Object.keys(g.vbPre).length) delete g.vbPre; }
  const o = { pick: have.find(e => e.name === g.vbPre?.[k])?.name ?? have[0]?.name ?? NEW };      // the imported one first (BruControl Import)
```

### 88. public/importer/importer.js (lines taken out)

```js
import { vbFromImport } from '../vesselbuilder.js';
// 🔨 Build (OakBarn Brewery, 2026-11-09: "go ahead and create it in the Importer"): each vessel is built with the Panel's own Vessel
// Device Builder on the Build page, starting from these answers; its pickers list the imported Heating Elements and Probes.
    <p><b>🔨 Build</b> on a vessel opens the Skynet Panel's own <b>Vessel Device Builder</b> on the Build page, starting from that row's
      answers. Its Heating Element and Probe pickers list the ones imported from your BruControl file (the row's own are picked first).
      Build each vessel there, press <b>Save layout</b>, then come back and <b>Accept</b>. <span id="vbNote" class="small muted"></span></p>
    <div class="vesWrap"><table class="vesTable"><tr><th>Vessel</th><th>Side</th><th></th><th>Vessel Device Builder</th><th>Volume (${state.units === 'Metric' ? 'L' : 'gal'})</th><th>Height (${state.units === 'Metric' ? 'cm' : 'in'})</th><th>Diameter (${state.units === 'Metric' ? 'cm' : 'in'})</th><th>Heater Element</th><th>Thermowell with Probe</th><th>Outlet</th><th>Tangential Inlet</th><th>Sparge Arm / Steam Slayer</th><th>HERMS Coil</th><th>Motorized Ball Valve</th><th>Manual Valves</th></tr>
      `<button type="button" class="vBuild primary" data-v="${esc(v.key)}" title="Build ${esc(v.name)} in the Vessel Device Builder on the Build page, starting from this row's answers">🔨 Build</button>`,
// open the Build page with the Vessel Device Builder for one vessel (its answers ride in the address, #vb=)
async function buildVessel(v, b) {
  if (!v) return;
  const note = $('#vbNote'); b.disabled = true; if (note) note.textContent = 'Starting the Build page…';
  try {
    const r = await api('POST', '/api/build/open', { keepTabs: [...(state.keepTabs ?? [])], tabsPicked: !!state.keepTabs });
    const w = window.open(`${r.url}&vb=${encodeURIComponent(JSON.stringify(vbFromImport(v, state.units)))}`, 'skynetBuild');
    if (note) note.textContent = w ? `${v.name}: the Vessel Device Builder is open in its own window.` : 'Your browser blocked the window: allow pop-ups for the Importer, then click again.';
  } catch (e) { if (note) note.textContent = e.message; } finally { b.disabled = false; }
}
      const vb = e.target.closest('.vBuild');
      if (vb) { buildVessel(vs.find(v => v.key === vb.dataset.v), vb); return; }
```

### 89. public/vesselbuilder.js (lines taken out)

```js
// ---- The Vessel Device Builder (OakBarn Brewery, 2026-11-08, Rule 19.5, Help 166). It is the same interview in the Skynet Panel and
// in the BruControl Importer ("the end result will be the same look and feel Skynet Panel or Importer"), so the questions live here,
// with no screen code. First the Question Dialog; then the Build Tab shows the vessel with its Heating Element, Thermowell and HERMS
// coil, and the dialogs for what was chosen (the Heater and Probe pickers now; the Outlet, Tangential and Sparge pieces next).

export const VB_TEMPLATE = 'Skynet_Vessel_Widget';
// Pick (OakBarn Brewery, 2026-11-09, Rule 5.31 changed, only during the initial build): double-click the spot on a blank vessel. Near a
// preset IP it takes that IP; anywhere else it makes a User IP on this vessel. A picked spot is kept as 'ip:<its IP key>'.
export const VB_PICK = ['pick', 'Pick (double-click the spot on the vessel)'];
export const VB_DRAIN = [['none', 'None'], ['cOutlet', 'Front Low Center'], ['cBottomOutlet', 'Bottom Drain'], VB_PICK];
export const VB_TANGENTIAL = [['none', 'None'], ['left', 'Front Low Left'], ['right', 'Front Low Right'], VB_PICK];
export const VB_SPARGE = [['none', 'None'], ['right', 'Front High Right'], ['left', 'Front High Left'], VB_PICK];
// where the Thermowell / Probe and the Heating Element go. They make no IP of their own; on an IP they close it like an End Cap.
export const VB_PROBE_SPOTS = [['none', 'None'], ['center', 'Front Mid Low Center'], ['left', 'Front Low Left'], ['right', 'Front Low Right'], ['backLeft', 'Back Mid Low Left'], ['backCenter', 'Back Mid Low Center'], ['backRight', 'Back Mid Low Right'], VB_PICK];
export const VB_HEAT_SPOTS = VB_PROBE_SPOTS.filter(([k]) => k !== 'center');
// HERMS Coil (no Pick); a crossed coil goes in on one side and out the other (OakBarn Brewery, 2026-11-09, Rule 5.31 changed)
export const VB_HERMS = [['none', 'None'], ['left', 'Left'], ['right', 'Right'], ['crossRL', 'Outlet Right & Inlet Left'], ['crossLR', 'Outlet Left & Inlet Right']];
const HERMS_IPS = { left: ['lHermsIn', 'lHermsOut'], right: ['rHermsIn', 'rHermsOut'], crossRL: ['lHermsIn', 'rHermsOut'], crossLR: ['rHermsIn', 'lHermsOut'] };
// the questions that can be Picked, with the name a new User IP gets
export const VB_PICKABLE = { drain: 'Picked Drain', tangential: 'Picked Tangential Inlet', sparge: 'Picked Sparge', probe: 'Picked Probe spot', heater: 'Picked Element spot', heater2: 'Picked Element spot 2' };
export const vbPicked = v => typeof v === 'string' && v.startsWith('ip:') ? v.slice(3) : '';
const SPOT_IP = { center: 'cProbe', left: 'lElement', right: 'rElement', backLeft: 'lBackElement', backCenter: 'cBackElement', backRight: 'rBackElement' };
const SIDE = { left: 'l', right: 'r' };
const spotWord = k => vbPicked(k) ? 'picked spot' : VB_PROBE_SPOTS.find(([x]) => x === k)?.[1] || k;

// a new interview's answers: a 10 gallon vessel (Rule 19.1) with nothing chosen yet but a Center Bottom Drain
export function vbStart(over = {}) {
  return { label: '', vtype: 'HLT', units: 'US', volume: 10, vheight: '', diameter: '', drain: 'cBottomOutlet', tangential: 'none', sparge: 'none',
    probe: 'none', heater: 'none', heater2: 'none', herms: 'none', fctl: 'none', ...over };
}
// the IP a spot is on
export const vbSpotIp = k => SPOT_IP[k] || vbPicked(k);
// Proportional unless both a Height and a Diameter are typed (Rule 19.2)
export const vbSizeMethod = w => +w.vheight > 0 && +w.diameter > 0 ? 'diameter' : 'proportional';
// what the Build Tab still needs picked for this vessel: { IP: 'element' | 'thermowell' | 'probe' }
export function vbWant(w) {
  const out = {};
  if (w.probe !== 'none' && vbSpotIp(w.probe)) out[vbSpotIp(w.probe)] = w.probe === 'center' || vbSpotIp(w.probe) === 'cProbe' ? 'probe' : 'thermowell';
  for (const k of [w.heater, w.heater2]) if (k && k !== 'none' && vbSpotIp(k) && !out[vbSpotIp(k)]) out[vbSpotIp(k)] = 'element';
  return out;
}
// the IPs that are Placed; every other spot is Not Placed (Rule 19.4)
export function vbPlaced(w) {
  const on = new Set(Object.keys(vbWant(w)));
  if (w.drain && w.drain !== 'none' && w.drain !== 'pick') on.add(vbPicked(w.drain) || w.drain);
  for (const [q, word] of [['tangential', 'Tangential'], ['sparge', 'Sparge']]) { const v = w[q]; if (SIDE[v]) on.add(SIDE[v] + word); else if (vbPicked(v)) on.add(vbPicked(v)); }
  for (const k of HERMS_IPS[w.herms] || []) on.add(k);
  return [...on];
}
// what is wrong (plain words), or [] when it can be built
export function vbProblems(w, { metric = w.units === 'Metric' } = {}) {
  const out = [], blank = v => v === undefined || v === null || String(v).trim() === '';
  if (blank(w.label)) out.push('Type its Label (for example HLT). The Label can not be blank.');
  if (blank(w.vtype) || w.vtype === '__add__') out.push('Pick its General Type.');
  if (!(+w.volume > 0)) out.push(`Type the Volume in ${metric ? 'Liters' : 'Gallons'} (more than 0).`);
  if ((+w.vheight > 0) !== (+w.diameter > 0)) out.push('Type both the Height and the Diameter, or leave both empty for the plain vessel shape.');
  if (w.probe !== 'none' && (w.probe === w.heater || w.probe === w.heater2)) out.push(`The Thermowell / Probe and a Heating Element are both on the ${spotWord(w.probe)}. Pick another spot for one of them.`);
  if (w.heater !== 'none' && w.heater === w.heater2) out.push(`Both Heating Elements are on the ${spotWord(w.heater)}. Pick another spot for the second one.`);
  if (w.heater === 'none' && w.heater2 !== 'none') out.push('Pick the first Heating Element before a second one.');
  if (w.fctl && w.fctl !== 'none' && (!w.probe || w.probe === 'none')) out.push('A Fermentor Control needs the Thermowell / Probe that reads the beer: pick its spot.');
  for (const k of Object.keys(VB_PICKABLE)) if (w[k] === 'pick') out.push('Double-click the spot for each Pick (choose Pick again to open the vessel).');
  const ipOf = k => { const v = w[k]; if (!v || v === 'none' || v === 'pick') return ''; if (vbPicked(v)) return vbPicked(v);
    return k === 'drain' ? v : k === 'tangential' || k === 'sparge' ? (SIDE[v] || '') + (k === 'sparge' ? 'Sparge' : 'Tangential') : vbSpotIp(v); };
  const used = Object.keys(VB_PICKABLE).map(ipOf).filter(Boolean);
  if (new Set(used).size < used.length && !out.some(t => /both on/i.test(t))) out.push('Two things are on the same spot. Pick another spot for one of them.');
  return out;
}
// one line for each thing chosen
export function vbSummary(w, { metric = w.units === 'Metric' } = {}) {
  const word = (list, k) => list.find(([x]) => x === k)?.[1] || k, L = [];
  L.push(`${w.label || '(no Label)'}: ${w.vtype}, ${+w.volume || 0} ${metric ? 'Liters' : 'Gallons'}` +
    (vbSizeMethod(w) === 'diameter' ? `, ${w.diameter} ${metric ? 'cm' : 'in'} across and ${w.vheight} ${metric ? 'cm' : 'in'} high` : ', the plain vessel shape'));
  const say = (list, k) => vbPicked(k) ? 'a picked spot' : word(list, k);
  if (w.drain !== 'none') L.push(`Drain: ${say(VB_DRAIN, w.drain)}`);
  if (w.tangential !== 'none') L.push(`Tangential Inlet: ${say(VB_TANGENTIAL, w.tangential)}`);
  if (w.sparge !== 'none') L.push(`Sparge Arm / Steam Slayer: ${say(VB_SPARGE, w.sparge)}`);
  if (w.probe !== 'none') L.push(`${w.probe === 'center' ? 'Probe' : 'Thermowell'}: ${spotWord(w.probe)}`);
  for (const k of [w.heater, w.heater2]) if (k !== 'none') L.push(`Heating Element: ${spotWord(k)}`);
  if (w.herms !== 'none') L.push(`HERMS Coil: ${word(VB_HERMS, w.herms)}`);
  if (w.fctl && w.fctl !== 'none') L.push(`Fermentor Control: ${word(VB_FERM, w.fctl)}`);
  return L;
}
// the openings that get pieces: { IP: 'drain' | 'tangential' | 'sparge' }
export function vbOpenings(w) {
  const out = {}, ipOf = (q, word) => { const v = w[q]; return vbPicked(v) || (q === 'drain' ? v : SIDE[v] ? SIDE[v] + word : ''); };
  for (const [q, word] of [['drain', ''], ['tangential', 'Tangential'], ['sparge', 'Sparge']]) { const k = w[q] && w[q] !== 'none' && w[q] !== 'pick' ? ipOf(q, word) : ''; if (k) out[k] = q; }
  return out;
}
// ---- The BruControl Import (OakBarn Brewery, 2026-11-09: "go ahead and create it in the Importer"; "When updating the Vessel Device
// builder do both unless I say only for Importer or Only for Skynet"). The Importer's Vessels step opens this same builder on its Build
// page, starting from what the import found for that vessel. Its Heating Element and Probe are the imported ones (heaterPart, probePart:
// their Skynet names), picked first in the pickers. BruControl does not know which side a Tangential Inlet is on, or where the Heating
// Element and Probe sit, so those start on a usual spot and are changed in the questions.
const IMPORT_TYPE = { HLT: 'HLT', MLT: 'Mash Tun', BK: 'Brew Kettle', FV: 'Fermentor' };
const IMPORT_DRAIN = { none: 'none', low: 'cOutlet', bottom: 'cBottomOutlet' };
const IMPORT_HERMS = { left: 'left', right: 'right', outLeftInRight: 'crossLR', outRightInLeft: 'crossRL' };
export function vbFromImport(v, units) {
  const d = v?.details || {}, name = String(v?.name ?? '').trim();
  const w = vbStart({ label: name, vtype: IMPORT_TYPE[v?.key] || (VB_GENERAL.includes(name) ? name : 'HLT'), units: units === 'Metric' ? 'Metric' : 'US' });
  for (const k of ['volume', 'vheight', 'diameter']) if (+d[k] > 0) w[k] = +d[k];
  if (IMPORT_DRAIN[d.outlet]) w.drain = IMPORT_DRAIN[d.outlet];
  if (d.tangential === 'yes') w.tangential = 'right';
  if (d.sparge === 'left' || d.sparge === 'right') w.sparge = d.sparge;
  w.herms = IMPORT_HERMS[d.herms] || 'none';
  if (d.heater?.id) Object.assign(w, { heater: 'backCenter', heaterPart: String(d.heater.id) });
  if (d.probe?.id) Object.assign(w, { probe: 'left', probePart: String(d.probe.id) });
  return w;
}
```

### 90. server.js (lines taken out)

```js
    const q = new URL(req.url, 'http://x').searchParams, tab = q.get('tab') ?? '', vb = q.get('vb') ?? '';      // the Importer's Build Tab page for one Tab, or the Vessel Device Builder for one vessel
    res.writeHead(302, { 'Set-Cookie': `${IMPORT_COOKIE}=${k}; Path=/; HttpOnly; SameSite=Strict`, Location: vb ? `/#vb=${encodeURIComponent(vb.slice(0, 4000))}` : tab ? `/#tab=${encodeURIComponent(tab)}` : '/' }); return res.end();
```

### Item 3, paths for things saved before a change

### 91. lib/brewprocess.js: OLD_STEPS (Brew Process steps renamed 2026-11-07)

```js
const OLD_STEPS = { Add_Grain: 'Strike', Cool: 'Chill' };
```

### 92. lib/brewprocess.js: ProcessTemplates._moveOldSteps (User Templates of renamed steps)

```js
  constructor(skynetDir, userDir) { this.skynetDir = skynetDir; this.userDir = userDir; this._moveOldSteps(); }
  // User Process Templates of a renamed step move with it (Add_Grain -> Strike, Cool -> Chill); none is ever lost
  _moveOldSteps() {
    for (const [from, to] of Object.entries(OLD_STEPS)) {
      const d = path.join(this.userDir, from);
      if (!fs.existsSync(d)) continue;
      fs.mkdirSync(path.join(this.userDir, to), { recursive: true });
      for (const f of fs.readdirSync(d)) { const t = path.join(this.userDir, to, f); if (!fs.existsSync(t)) fs.renameSync(path.join(d, f), t); }
      if (!fs.readdirSync(d).length) fs.rmdirSync(d);
    }
  }
```

### 93. lib/brewprocess.js: brewSetup: Brew Process saved before 2026-11-07

```js
  // a Brew Process saved before 2026-11-07: Add Grain is now Strike, Cool is now Chill. A User Cool Template also moved the
  // wort to the fermenter, so Transfer to Fermentor is skipped for it.
  for (const [from, to] of Object.entries(OLD_STEPS)) if (from in old) {
    const n = old[from]; delete old[from];
    if (!(to in old)) old[to] = n === DEFAULT_TEMPLATE(from) ? DEFAULT_TEMPLATE(to) : n;
    if (from === 'Cool' && n !== DEFAULT_TEMPLATE(from) && !('Transfer_to_Fermentor' in old)) old.Transfer_to_Fermentor = SKIP;
  }
```

### 94. public/app.js: Database dialog: old In a Group and Every 1 day at 12 AM

```js
  if (d.group && !d.groups) work.db_groups = [d.group];
  if (work.db_frequency === 'group') work.db_frequency = 'ondemand';     // the old In a Group (2026-11-06)
  // an older "Every 1 day at 12 AM" opens as At clock time 12 AM (the Every choices have no clock time now)
  if (d.at && work.db_frequency === 'days' && (d.every === undefined || +d.every === 1)) { work.db_frequency = 'clock'; delete work.db_every; }
```

### 95. public/app.js: mvJoinEnds (pipes joined to the middle of a Manual Valve in older Schemas)

```js
// Older Schemas (Rule 15.2): a pipe joined to the middle of a Manual Valve Widget (its one IP before Rule 5.24) is joined to the
// nearer of its two ends instead (two pipes take one end each). Done as a Tab is drawn and once when Edit layout opens, so Save
// layout keeps it. Returns how many pipe ends moved.
function mvJoinEnds(lay, ws) {
  let n = 0;
  const far = (p, k) => { const pts = p.points || []; return k === 'from' ? pts[1] || pts[0] : pts[pts.length - 2] || pts[pts.length - 1]; };
  for (const g of (lay?.graphics || []).filter(g => isMv(g) && (!ws || g.workspace === ws))) {
    const ends = eqPorts(g), pipes = lay.graphics.filter(p => p.kind === 'pipe' && p.workspace === g.workspace);
    if (!pipes.some(p => p.from === g.id || p.to === g.id)) continue;
    const taken = new Set(pipes.flatMap(p => [p.from, p.to]).filter(id => ends.some(q => q.id === id)));
    for (const p of pipes) for (const k of ['from', 'to']) {
      if (p[k] !== g.id) continue;
      const c = far(p, k), d = q => c ? Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) : 0;
      const q = [...ends].sort((a, b) => (taken.has(a.id) - taken.has(b.id)) || d(a) - d(b))[0];
      p[k] = q.id; taken.add(q.id); n++;
      const pts = p.points || [], i = k === 'from' ? 0 : pts.length - 1;
      if (pts[i]) pts[i] = [...q.c];
    }
  }
  return n;
}
```

### 96. public/app.js: mvJoinEnds call (Tab drawn)

```js
  if (!editing) { fitValveBoxes(L()); mvJoinEnds(L(), w.name); centerOnPipes(L(), w.name); }
```

### 97. public/app.js: mvJoinEnds call (Edit layout)

```js
if (on) { fitValveBoxes(draft); mvJoinEnds(draft); centerOnPipes(draft);
```

