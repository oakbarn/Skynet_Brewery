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

1. **Code kept alive only by a test (23 pieces).** Nothing in the Panel, the Importer or the Brain uses them, but a test still checks each one, so they stay until you say. They are: fileDay (lib/filedate.js), isHeater (lib/heatersoff.js), startFolder (lib/importer.js), skynetGroupOf + SKYNET_PICTURES + SORT (lib/picgroups.js), _forgetKeys (lib/seal.js), boilAt (lib/sensors.js), orderChain (lib/store.js), nearestStand (brewcalc.js), displayWord (datadisplay.js), ALL_TOPICS + DB_TRIGGER + RIGHT_CLICK_PAGE + MENU_ALL (helpmap.js), hoverDelayNow (hoverhelp.js), chainsFromLinks (importer/connect.js), LABEL_WARN (labelguard.js), AUDIO_PATRON (mediapaths.js), hydroPort + HYDRO_PORT_BASE (naming.js), PIECE_OWN (pipefit.js), yeastAmountText (recipecalc.js), isSemi + SEMI_TYPES (semi.js), addsNote + BUILD_ADDS + PUMP_TYPE_WORDS (setupinterview.js), constantLabel (skconst.js), VERSION_RE (vername.js), vbSummary (vesselbuilder.js).
2. **Two vessel builders.** Build a Vessel (the Stainless Pot, Rule 19.13) is the one you use. The old template Vessel Device Builder's answers (public/vesselbuilder.js, 149 lines, and about 140 vb… names in app.js) live on only as a go-between: the BruControl Import's Vessels step still sends old-style answers (#vb=), which potFromVb turns into Stainless Pot answers, and the Vessel Builder panel beside a vessel on the Build Tab still uses vbWant, vbChains and the rest. When the Importer work starts again, having it send Stainless Pot answers straight away would let most of this go.
3. **Paths for things saved before a change.** About 8 places still read an older save their old way: a Hose Bib saved before it had an Inlet, an Alarm made before alarm subclasses, an old "both" way Tap Water valve, a Tab saved before Hose Size, a Schema saved before IDs were kept, old IP elbows and tees turned into Pipe Fittings Widgets. Your rule says no old ways before the first Public Production, but taking these out changes how your own saved Schemas open, so they were left in.
4. **Very long functions, where bugs hide.** server.js route (one function of about 1,200 lines that answers every request), public/app.js setupInterview (783 lines), fieldOne (484), newDeviceDialog (404), lib/engine.js compileText (395), editItem (346), renderDefaultTab (315). public/app.js is 24,520 lines in one file. Splitting them would be a rewrite, so nothing was changed.
