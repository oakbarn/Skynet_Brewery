# Process language and steps

Processes are now written the way most programming languages work.

## The name alone is the main value

Write the name of a Device or Widget on its own. You never need `value`, `state` or `active`.

```
Pump_Red = true
alm_StrikeSpargeMash_ALARM = true
Kettle_SetPoint = 185.5
if Kettle_SetPoint == 185.5
wait tm_Mash <= 00:00:00
```

The main value of each kind:

- Digital Out, Switch, Digital In, Duty Cycle, Hysteresis: on or off (`true` / `false`)
- Alarm: sounding or not (`true` / `false`)
- Timer: its time
- gGlobal: its value
- Temperature, Analog In and Out, PWM, PID, Scale: their reading or value
- Flow meter: its flow rate

## Other attributes use a dot

```
my_Widget.visible = false
tm_Mash.countdown = true
tm_Mash.label = "Mash rest"
Kettle_Temp.background = 2
Pump_Red.image = "RedPump.png"
if Hop_Text.visible == true
```

`.image` changes the item's picture: the path goes into .backpath and background becomes 1. `.background = 1`, `2` or `3` shows .backpath, .backpath_2 or .backpath_3; 0, blank or any number over 3 shows no background. See [Pictures on items](25-picture-paths). A file name alone is enough (Skynet adds its folder), a Skynet picture can also be given by its number, and every picture or sound has `.path` (the whole path) and `.file` (the file name): see [Two-part paths](194-two-part-paths) and [Skynet Picture numbers](193-skynet-picture-numbers).

Any attribute with only two choices is `true` or `false`:

- `.visible`
- `.countdown` for timers (`true` counts down, `false` counts up)
- `.running` for timers, `.loop` for alarms

A name is not an attribute: the dot always goes between the name and its attribute (`Pump_Red.state`). If a name has characters other than letters, digits and `_`, put it in quotes before the dot: `"BK (Front)".visible = true`.

## Visible and Hidden

Every Device, Widget and Text has two true / false attributes:

- `.visible`: shown or not. It also takes the words `visible` (same as `true`) and `hidden` (same as `false`), so `Pump_Red.visible = hidden` works.
- `.hidden`: a lock that keeps the item hidden. Only `true` or `false`. **`.hidden = true` wins over `.visible = true`**: the item is on the Tab only while `.visible` is `true` and `.hidden` is `false`.

```
Pump_Red.visible = true
Pump_Red.hidden = true        // stays hidden, even though .visible is true
Pump_Red.hidden = false       // shown again
```

You can set both in the item's **Properties** too: **Visible** and **Hidden, locked** are switches. In Edit layout a hidden item shows faded so you can still find it.

## Is a Process running?

`.running` on a Process name is `true` while that Process runs and `false` when it is stopped, finished or stopped by an error. It works in an `if`, `elseif`, `wait` or anywhere a value goes:

```
if my_Process_Mash.running = true
  stop my_Process_Mash
endif
```

`if my_Process_Mash.running == true` means the same: in an `if` a single `=` asks, just like `==`. The C style works too: `if (my_Process_Mash.running) stop my_Process_Mash;` and `if (!Looper_Temps.running) start Looper_Temps;`.

`.running` on a Process is read only. A line like `my_Process_Mash.running = false` is an error ("my_Process_Mash.running is read only: use start my_Process_Mash or stop my_Process_Mash"); use `start` and `stop` to change it. A timer's `.running` is different: it can be set, and it starts or stops the timer.

Autofill shows `running` after a Process name and a dot.

## C, C# and JavaScript spellings

If you know C, C++, C# or JavaScript, you can use the spellings you are used to. They are only other ways to write the same Process commands, so the Process works the same either way. It is not JavaScript: only the spellings below are understood.

| You can write | It means |
|---|---|
| `Kettle_SP = 185.5;` | A `;` at the end of a line is allowed. It also lets you put two commands on one line: `Pump_Red = true; Pump_Blue = false;` |
| `new value vV_Hop1F = 10` | `new value vV_Hop1F` and then `vV_Hop1F = 10` on the next line (both ways work) |
| `vCount++` and `vCount--` | `vCount += 1` and `vCount -= 1` (`++vCount` works too) |
| `if (a) { ... }` | `if a` ... `endif` |
| `} else if (b) {` | `elseif b` |
| `} else {` | `else` |
| `if (vCount > 5) print "done";` | an `if` with one command on the same line, no `endif` needed |
| `!=`  `&&`  `\|\|`  `!` | not equal, `and`, `or`, `not` (these always worked) |
| `//` and `/* ... */` | comments (these always worked) |
| `+=`  `-=`  `*=`  `/=` | add to, take from, multiply, divide (these always worked) |

A Process in this style:

```
new value vCount = 0;
[Again]
vCount++;
if (vCount < 3 && !alm_Hops) {
  print "pass " + vCount;
  goto Again;
} else if (vCount == 3) {
  print "three";
} else {
  print "done";
}
```

The `{` can also go on a line of its own, under the `if` or `else` (the way C# is often written). Every `{` needs its `}`, and the Process check tells you the line when one is missing.

You can mix both styles in one Process. **Save** never changes one style into the other.

## Codes inside text

Text in quotes can carry codes that change how it looks on the screen: `"\L\bBOIL\b\L 60 min"`, `"Mash at 152\degF"`. They work wherever a Process shows text: a string value on a Tab, a label, `print` lines in the Process output, and pop-ups such as a manual valve's message. Every code (bold, italic, colors, °F and °C, new lines and the rest) is listed in [Rich Text Embedded Code](90-rich-text-embedded-code).

## Change the look of a device or widget

A Process can change the colors, placement and value type of any device or widget while it runs:

```
BK_Temp.valueColor = "Red"
BK_Temp.valueBackColor = "Black"
BK_Temp.nameColor = "#ffffff"
BK_Temp.nameAlign = "TopCenter"
BK_Temp.valueAlign = "MiddleRight"
BK_Temp.valueType = "Gauge"
BK_Temp.digits = 4
BK_Temp.valueColor = ""
```

- Colors are a name (Red, Black, ...) or a code like `#ffffff`. `nameBackColor` is the same as `nameBg`, and `valueBackColor` the same as `valueBg`.
- Placement is one of TopLeft, TopCenter, TopRight, MiddleLeft, MiddleCenter, MiddleRight, BottomLeft, BottomCenter, BottomRight.
- `valueType` is `LED`, `Text`, `Gauge` (LCD digits) or `Dial` (the Skynet Dial: an arc with a needle and the reading under it, Help 152). Something with an ON / OFF state (a pump, valve, switch) can only be `LED` or `Text`.
- `""` puts back the look set in its properties.

Every text box also has `.foreColor`, `.backColor`, `.alignment` (Left, Center, Right), `.width`, `.height`, `.x_hPosition` and `.y_vPosition`, for example `Pump_1.foreColor = "Red"` or `Text_1.x_hPosition = 400`. A Text added with **+ Text** has a name too (`Text_1`). See [Text boxes](49-text-boxes).

The change lasts until the panel restarts. To keep a look, set it in the item's properties, or start new items from a [Tab Profile](36-tab-and-valve-profiles).

## Skynet Constants

Fixed numbers for common conversions are built in, so a Process can write `gV_Batch_L = gV_Batch_Gal * skn_const_L_p_Gal` (Label: Liters per Gallon). `toF(x)` and `toC(x)` change a temperature. None can be changed. The full list is in [Skynet Constants](94-skynet-constants), and **📐 Constants** in the Process editor shows it too.

## NULL: the empty value

`NULL` means **no value at all**. It is not 0, not `false` and not `""`: it is empty.

1. **Empty a value:** `gV_Strike = NULL`. Its box on the Tab shows **blank** until something sets it again, and it stays empty after a restart.
2. **Ask if it is empty:** `if gV_Strike == NULL` (or `!= NULL` for "has a value").
3. **Math needs a value:** `gV_Strike + 5`, `gV_Strike += 1` or `if gV_Strike > 150` on an empty value **stops the Process** and says which value is empty. Test it first:

```
if gV_Strike == NULL
  gV_Strike = 152
endif
gV_Strike = gV_Strike + 1
```

`NULL` works for every Kind: a number, text, a time, a date and time, or true / false, in a Process variable, a gGlobal or a Value Widget. A Device (a pump, a valve, a Heating Element) is always on or off, so `Pump_1 = NULL` is an error. `NULL`, `Null` and `null` are the same word.

### The technical side

`NULL` is a reserved word (below). Only `= NULL` makes a value empty: nothing turns into `NULL` on its own, and a sensor with no reading is not `NULL`. `==` and `!=` are the only questions that take `NULL`; `+ - * / ^`, `< > <= >=` and `+= -= *= /=` stop the Process with the line number. `NUL` is a different word: it is one of the names Windows keeps for itself, so it can't be a name and does nothing in a Process.

## Reserved words

These words belong to the Process language, so none of them can be the name of a Device, Widget, gGlobal or Process variable. Upper and lower case are the same (`NULL` = `null`).

- **Values:** `NULL`, `true`, `false`, `on`, `off`, `now`, `visible`, `hidden`, `countdown`, `countup`, `none`
- **Joining words:** `and`, `or`, `not`
- **Kinds of variable:** `value`, `string`, `bool`, `time`, `datetime`
- **Commands:** `if`, `elseif`, `else`, `endif`, `goto`, `goLine`, `sleep`, `delay`, `wait`, `start`, `stop`, `restart`, `reset`, `print`, `show`, `new`, `declare`, `play`, `step`, `ask`, `ask_Tab`, `send_db`, `DBSend` (after a name: `HLT_PID.setpoint DBSend`), `send_db_group`, `start_db_group`, `stop_db_group`, `lock_equipment`, `unlock_equipment`, `close_all_valves`, `open_all_valves`, `open_valve`, `close_valve`, `all_pumps_off`, `all_heaters_off`, `import_recipe`, `start_hop_alerts`, `stop_hop_alerts`, `hop_alert`, `take_reading`, `ask_recipe`, `pick_recipe`, `ask_mode`, `pick_fermentor`, `ready_fermentor`, `fermentor_status`, `set_fermentor_status`, `start_fermentor`, `ferment_schedule`, `recipe_steps`, `wait_boil`, `place_Chiller`, `remove_Chiller`, `show_Override`, `hide_Override`, `show_Alarm`, `hide_Alarm`, `transfer`, `transfer_time`, `read_volume`, `push_manifold`, `brew_comment`, `wait_until`, `set_manifold`, `check_equipment`, `move_probe`, `calibrate_probe`
- **Places:** `tab`, `workspace`
- **Skynet Constants:** every name that starts with `skn_const_` (see above)

The names Windows keeps for itself (CON, PRN, AUX, NUL, COM1 to COM9, LPT1 to LPT9) can't be names either. See [Allowed names](63-allowed-names).

## Go to a line: goLine

Processes have automatic line numbers. `goLine` goes to a line number, the same way `goto` goes to a section (a `[label]`):

```
234  some Code
235  [My New Section]

goto "My New Section"
goLine 235
```

These two lines do the same thing.

**The number follows its line** when lines are added or taken out. Skynet does this in the Background and needs no user input.

A goLine to a line the Process does not have is an error, and the Process does not start.

## Wait a number of seconds: delay

`delay` waits a number of seconds before the next line runs. It is the same as `sleep`, which counts in milliseconds (1000 ms = 1 second):

```
delay 7          waits 7 seconds (the same as sleep 7000)
delay 0.5        waits half a second
delay vV_Secs    waits the seconds in a variable
```

A `delay` works like a `sleep` in every way: an Override moves the Process on, and in Testing it runs faster.

## Fill or move a volume: transfer

`transfer` moves a volume along a row of the [Transfer Profile](250-transfer-profile) (☰ Menu > Default settings). The volume is in liters:

```
transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume
transfer "HLT to Mash tun", skn_rcp_Strike_Volume
```

Skynet asks you to confirm the From and To volumes, sets the valves of that row, times the flow (rate x volume), turns it all off, then asks the Measured Volume. The Vessel's
Current Volume (`HLT_Vessel.volume`, in liters) is set from it, and the rate is kept for the next fill.

## Run a transfer for a time: transfer_time

`transfer_time` runs a row of the Transfer Profile for a number of minutes, with no volumes asked and no rate learned:

```
transfer_time "HLT to Mash tun", 5
transfer_time "HLT to Mash tun", gV_Transfer_Minutes
```

Skynet sets the valves of that row (with its Manifold Set and its check), starts the pump, lets it run the minutes given, then turns
it all off. An Override stops it early. The Water Tab's Vessel to Vessel buttons use it when there is no SPG Tab. When the row has a
saved rate, the vessels' Estimated Volumes move by the minutes run.

## Brew Day volumes and comments: read_volume, brew_comment

`read_volume` asks one Brew Day volume as an empty box with Skynet's estimate beside it; `brew_comment` asks a comment for the Brew
Report, which may be left empty:

```
read_volume "preBoil"
brew_comment "hot"
```

The readings are `strike`, `strikeAdd`, `firstRun`, `secondRun`, `flushPre`, `flushPost`, `preBoil`, `postBoil`, `postChill`,
`intoFerm` and `packaged`. `brew_comment "hot"` goes after all the wort has left the Hot Side, `brew_comment "cold"` after kegging or
bottling. See Brew Volumes and Learned Numbers.

## Wait until a time of day: wait_until

`wait_until` waits until a time of day (24 hour), or tomorrow at that time when it has already passed today:

```
wait_until "05:30:00"
wait_until gT_Heat_Start
```

It works like a `sleep`: an Override moves the Process on at once, and in Testing it runs faster. A datetime waits until that date and time.

## Set the manifold: set_manifold

`set_manifold` sets the valves of a [Manifold Set](256-manifold-sets) (☰ Menu > Default settings), in their order:

```
set_manifold "HLT to Mash tun"
```

Motorized valves move by themselves. A Manual valve with Wait for Done waits for its own Done; the other Manual valves are on one blue pop-up at the end, with one Done.

## Check the equipment: check_equipment

`check_equipment` shows ONE blue pop-up with ONE Done, listing what Skynet can't see for itself: every Manual valve and how it starts
(Closed), the pumps (Off, primed, hoses on), the chillers (hoses on, cooling water ready), the hoses and Quick Disconnects, and the
Manifold ready to start the Brew Day. The Process waits for Done. The Brew Day (BrewDay_Flow) uses it once, right after the Recipe and
before the Manifold is first used; the Manifold Set check (set_manifold) still comes every time.

```
check_equipment
```

## Move a Movable probe: move_probe

`move_probe Mash_Probe, "Plate Chiller"` asks a person to move a Movable Temperature Probe to one of its places, and the
Process waits for Moved or Not moved. Nothing is asked when the probe is already there. While it is somewhere else, whatever heats or
cools by it stays Off. See [Movable Temperature Probes](265-movable-temperature-probes).

```
move_probe Mash_Probe, "Plate Chiller"
```

## Calibrate a probe: calibrate_probe

`calibrate_probe Mash_Probe, "both"` calibrates a Temperature Probe in an ice bath and boiling water (`"ice"`, `"boil"`, `"both"` or
`"thermometer"`). With no probe or no way, it asks. It waits for a steady reading at each point, shows the old and the new correction
and saves it only when Save is pressed. Whatever heats or cools by the probe stays Off while it runs. See
[Probe Calibration](271-probe-calibration).

```
calibrate_probe Mash_Probe, "both"
```

## Names have no spaces

Names of Devices, Widgets and Processes cannot have spaces any more. When you type a space in a name it becomes `_`. Names that already had spaces were changed once, for example `Test Timer` became `Test_Timer`. The screen still shows the old name, because it became the **Label**. Every Process that used the old name was updated too, and a copy of each one was kept as `.before-no-spaces.bak`.

## Autofill

There is more on this, including **Ctrl+Space** and writing a line by picking, in [Predictive text](79-predictive-text).

While you type in a Process, a list of names pops up. Names you already used higher up in that Process come first, then your Devices, Widgets and Processes. Use **Up** and **Down** to pick one, **Enter** or **Tab** to take it, and **Esc** to close the list.

After a dot, the list shows that item's attributes. When the letters you typed fit only one attribute, it is filled in by itself: `my_Widget.b` becomes `my_Widget.background = `. At the start of a line you also get ` = `; inside an `if` or a `wait` you get just the attribute name. You can keep typing the whole word anyway, because letters that are already filled in are skipped.

## Process classes

Each Process belongs to a class. The list on the Processes screen is grouped by class, and you can click a heading to fold that group.

| Class | What it is for | Guessed from a name starting with |
|---|---|---|
| **Flow** | The brew itself: one Flow Process starts the next. | `scr`, or a name with `flow` in it |
| **Sub** | Called by Flow Processes for jobs used in more than one place. | anything else |
| **Repeat** | Small common helpers, often a place to wait in the calling Process (like `inscpt_scrAdvancewithSwitch`). | `inscpt` |
| **Looper** | Runs in the background on its own and is never called. | `looper` |

If the guess is wrong, change it in the dropdown next to **Save**.

## Steps (scaffolding)

A `step` line marks a section of a Process:

```
step "Mash in"
```

When you save, every step in every Process is numbered again:

- Flow Processes get 1, 2, 3 and so on, in the order they start each other. Their steps are numbered **1.00000**, **1.00001** and so on, and the next Flow Process begins at **2.00000**.
- Sub, Repeat and Looper Processes each count on their own: **S1.00000**, **R1.00000**, **L1.00000**.

If you add a step in the middle, the numbers after it move up by themselves. Never type the number yourself.

**Add steps** (next to Save) puts a step at the start of the Process and after every `[label]` that doesn't have one yet. Save afterwards to number them.

While a Process runs, the Processes screen shows the step it is on. To show it on a tab, add a **gGlobal** with the kind **Step**. In its properties, **Shows the steps of** picks the class to follow (Flow unless you change it). It then shows, for example, `2.00003  Mash in`.

## Lock the equipment

`lock_Equipment` locks the equipment on every Tab of the loaded Schema that has equipment (usually the Hot Side and Fermentation Tabs), so its vessels, IPs, pipes and hoses can't be changed. `unlock_Equipment` unlocks them again. Put them on a line of their own, for example at the start and end of a brew day:

```
lock_Equipment
step "Mash in"
...
unlock_Equipment
```

The Process output says which Tabs were locked. The 🔒 Locked switch on a Tab's row of ☰ Menu > Equipment Profile does the same for one Tab. See [Schemas and Equipment Profiles](28-schemas-and-equipment-profiles). A matching `lock_BrewDayRecipe` comes with the Brew Day Recipe.

## Ask for the Override: show_Override

A Process can ask for its **Override**: an Override button on a Tab, set to this Process or to Any, whose **Shows** is **Only while its Process waits**, comes up. There is no pop-up. One press moves only this Process on, past the wait or sleep that holds it (and out of the loop it sits in). See [Override button](96-override-button).

```
show_Override "Press when the boil is rolling"
wait Kettle_Temp >= skn_Boil_Temp
hide_Override
```

- `show_Override` brings the button up; the text after it is optional and shows under its Label.
- It stays up until it is pressed, `hide_Override`, or the Process ends.
- A simple `wait` or `sleep` (not inside a loop) asks by itself after 3 seconds. A wait **inside a loop** (a `goto` further down jumps back above it, for example a nested `if` waiting on a valve or a heater) never asks by itself: add `show_Override` only where moving on is safe.
- With no Override button on a Tab set to this Process or to Any, the console says so once.

## A Process alarm that does not wait: show_Alarm

```
show_Alarm "Low flow: check the grain bed"
hide_Alarm "Low flow: check the grain bed"
```

- `show_Alarm` turns on every Alarm with **Shows the Process alarms** switched on, with its words, like `ask`, but the Process **goes on**: it does not wait for the tap. Use it inside a loop that must keep running, such as one that runs pumps.
- The same words again while it shows do nothing. It goes when it is tapped Off, on `hide_Alarm` with the same words, or when its Process is stopped. `hide_Alarm` alone takes away all of this Process's. A Process that ends by itself leaves its alarm up until it is tapped.
- With no such Alarm on a Tab, nothing shows; the Process log keeps the words.
