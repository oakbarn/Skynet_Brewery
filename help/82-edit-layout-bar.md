# Edit layout bar

The **Edit layout** bar (press the blue Edit layout button beside **☰ Menu**) has five rows, each one line on a 1920 px wide screen. Every new Device and Widget is made on the 🔨 [Build Tab](55-build-tab) first (Rule 4.1), and **✅ Finish Build ...** then puts it on the Tab picked for it.

| Row | What is on it |
|---|---|
| **1** | Devices on the left (with **Vessel** just before ⧉ Clone Device), Widgets on the right |
| **2** | The pictures: click one to put it on the Build Tab (see below) |
| **3** | 🗑 Delete, ↩ Undo, ↔ Horizontal, ↕ Vertical, ◀ Move, Move ▶, ▬ Pipe, 〰 Hose, Draw QD hose, Elbows, Tees …, **Add equipment ➕**, 🔗 Rejoin ends, the turn buttons, 🔒 Lock, Lock All, Unlock All, Suggested Names |
| **4** | ⚙ Tab settings, New tab, 👻 Hidden Tab, Hidden Tabs, 🔨 Build Tab, 🔨 To Build Tab, Templates, 📝 Processes and the orange **?**, 👁 Preview, ✅ Finish Build ..., then at the right end Update Schema Version, Save layout, Exit |
| **5** | The hint, one line, only while it has something to say (point at it to read all of it) |

The **orange ?** beside 📝 Processes pops up how Edit layout works (drag, resize, double-click for properties, locks, Hidden Tabs, Update Schema Version). **Close** is at the top and the bottom.

**Manifold Zoom (Z):** point at a pipe, valve or fitting of a manifold and press **Z**. The Zoom box opens over the work area with the whole manifold 2.5 times bigger, so you can join ends exactly. **Z** or **Esc** closes it. See [Zoom in on a join](153-move-alone-swap-put-back) and [Shortcut keys](113-shortcut-keys).

## Devices: Device Type and Add Device

A **Device** is tied to a pin on a board (an Interface).

1. **Device Type** lists the major kinds:
   - **On/Off**: relay, SSR or contactor, and the Pumps, Valves and heating elements that are switched on and off
   - **Pumps**: on / off, speed by PWM, speed by 0-10 V (a VFD), sump pump
   - **Valves**: the Skynet valves, the User Defined Motorized Ball Valve, the Skynet KLD20T Proportional Valve, the User Defined Proportional Valve, the Manual Valve
   - **Heating Element**: on / off, power by PWM, PID, Hysteresis, Duty cycle, RIMS tube, electric kettle
   - **PWM / Analog out**: PWM, 0-10 V, 4-20 mA, Heating Element: PWM and the Proportional Valves
   - **Inputs**: switches, push, toggle and pulse buttons, latching inputs, counters, float, flow switch, interlock
   - **Probe**: DS18B20, PT100, PT1000, thermocouples, NTC, LM35, TMP36, and the Thermowells (Short, Medium, Long)
   - **Sensors**: analog inputs, pressure, level, pH, flow meter
   - **Motors**: stepper motors
   - **Weight**: vessel scale
2. **Add Device** then lists only the Devices of that kind. With no kind picked it lists every Device, grouped. Click one to add it.

## The shortcuts: Pumps, Valves, Probe, Heating Element, PWM

These are short cuts. Clicking **Pumps** shows only the pump list: the same as picking **Pumps** in Device Type and then opening Add Device. One click to open, one to pick.

**Valves/Equipment** has the Valves first, then the **Equipment Templates** (picking one puts it on the 🔨 Build Tab) and **🔨 Build new Equipment Template**, which opens the 🔨 Build Tab for a new Equipment Template, such as a Chiller Bundle ([Build Tab](55-build-tab)).

While the 🔨 Build Tab is for a Template or an Equipment Profile, the buttons for things that can't go in one are greyed out: Widget Type, Add Widget, Picture, Text, Override, Boolean, Value, Code Value, Time, DateTime, Tab settings, New tab, Hidden Tab, Processes and Update Schema Version.

## Add Device

Picking a Device opens the **Add Device** box. Fill it from the top:

1. **Label**: the text shown on the Tab, and **Label Visible** (it starts at No: switch it on to show the Label).
2. **Interface** (the board), and on the same line **Available Ports**: only the free pins on that board that fit this Device. The last line of the Interface list, **➕ Add new Interface…**, adds a board.
3. **Tab**: the Tab it goes on. It starts with the Tab you were on. The last line, **➕ Add new Tab…**, makes a new Tab: type its name, set it up in Tab settings and press Save. You come back to the Add Device box with what you typed kept and the new Tab picked.
4. **Name**: once 1-3 are done, the Name shows, filled in with the **Suggested Name** made from the Label, Interface, Port, Device Type and Tab. You may edit it (the panel warns you, see [Interfaces](76-interfaces)). **Enter** takes you through the box in order: Label, Interface, Available Ports, Tab, Orientation (a pump or a Motorized Ball Valve), then **➕ Add Device** (Enter again adds it); picking from one of those dropdowns moves on too, and the field you are on has a blue border. In any other dialog Tab and Enter both move to the next field, and anywhere in Skynet Enter in a dropdown goes to the next field instead of opening its choices. If **➕ Add Device** looks faded, press it anyway: it tells you which of 1-3 is still missing. The **Device Type** reads its General Type first, for example **DO@Pump**. A pump also shows its **Graphic** and **Orientation** (see [Pump Device Properties](115-pump-device-properties)), and so does a Motorized Ball Valve (see [Motorized Ball Valve Device Properties](128-motorized-ball-valve-device-properties)).

Interfaces and Tabs are listed as **ID: Name**, for example `BM: Brewery Mega` and `BH: Brew House`. The field names are short: hover a name (or tap it) to read more about it.

With the Name come **Width** and **Height** (150 x 150 to start; a Pump also has **Cover**, **X** and **Y**). When a kind has more than one Device Type (for example a low or high temperature valve), a **Device Type** line comes after the Interface.

Nothing else shows until the Label, Interface, Port and Tab are filled in (the Label must be typed). **➕ Add Device** (at the top; on a Pump it stays in view while the box scrolls) works once they are. **✖ Cancel** adds nothing. After Add Device the Device is on the 🔨 Build Tab and the rest of its Properties open; **✅ Finish Build ...** moves it to the Tab you picked. If **☰ Menu > Default** sets where new things go (X and Y), it goes there.

## Widgets

A **Widget** lives only in the app, with no board pin.

- **Widget Type** and **Add Widget** work like the Device pair: Pictures and text, On-screen controls (switch, timer, alarm, Audio Widget), Equipment, Fittings and IPs, gGlobal variables.
- **Picture ➕** and **Text ➕**: one click each.
- **Manual Valve ➕**: a valve turned by hand. Tap it on the Tab to show open or closed.
- **Override ➕** adds the [Override button](96-override-button) (one per Tab).
- **Boolean ➕**: a list of the ON / OFF types first, like the Probe list: **Switch**, **Push Button**, **Pulse Button** and **LED** (Semi_Widgets_Devices, see [Semi_Widgets_Devices](112-semi-widgets-devices)). Pick one and it is made.
- **Value ➕**, **Time ➕** and **DateTime ➕**: one click each makes a [Value, Time or DateTime Widget](134-value-time-and-datetime-widgets).
- **Vessel** (row 1, just before ⧉ Clone Device): **Vessels**: 🔨 Build a Vessel, **Skynet Vessel Templates (build on them)**, an Integrated vessel (ready-made, see [Add a Vessel](66-add-a-vessel)), a manual vessel (BrewZilla, DigiBoil) or a **Wort Grant** (a Vessel with its Wort In and Wort Out built in). **Skynet Template**: the Skynet Equipment Templates. **User Template**: ▦ Manifold from a grid ([Manifold Grid](254-manifold-grid)) and your own Equipment Templates. Each one is a Bundle or a Chimera by its parts (its Group Type, in its Properties).
- **Add equipment ➕** (row 2, after Elbows, Tees …): chillers, coils, trub filter, RIMS tube and pipe fittings.

Row 1 is tight so it all fits on the top line in a window about 1900 pixels wide (a full HD screen). In a narrower window the last buttons drop to a second line; they still work the same.

## The Build Tab's Default Interface and Default Tab

On the 🔨 Build Tab the bar shows two dropdowns: **Interface** and **Tab**. They are the **Default Interface** (the one a new
Device's Add box starts on) and the **Default Tab** (the one a new Device or Widget goes to when the Build is done). They are the same
defaults as **☰ Menu > Default settings > New Devices and Widgets (the Build)**: change one here and it changes there too.
**➕ Add new Tab…** in an Add box sets the new Tab as the Default Tab. (Skynet Rule 4.6)

## Row 2: the pictures

One click on a picture puts that item on the 🔨 Build Tab, the same as picking it in its Add list:

- **Vertical Motorized Valve**, **Horizontal Motorized Valve**, **Vertical Manual Valve**, **Horizontal Manual Valve**, **Manual Hose Bib**, **Brew Pump** (the Default Pump), **RIMS Tube**, **Flow Meter**, **Tee** and **Elbow**: the same pictures as the [Manifold Grid](254-manifold-grid).
- The Default items: **Temperature Probe** (the Default Probe Type), **Thermowell** (Medium, with its probe), **Heating Element** (the Default Heating Method), **Gas Burner** (with its Igniter), **Check Valve**, **Counterflow Chiller**, **Plate Chiller** and **Sparge Arm**. The Defaults are set in ☰ Menu > Default settings.

## Row 3: pipes, fittings, locks

- **🗑 Delete** deletes the item picked on the Tab, the same as the Delete key. **↩ Undo** brings it back.
- **↔ Horizontal** and **↕ Vertical** set the picked valve (a Motorized Valve, a Manual Valve or a Hose Bib) Horizontal or Vertical. The one it is now has a yellow ring.
- **◀ Move** and **Move ▶** move the picked vessel past the next vessel on that side: the two swap places, and their parts go with them. A locked vessel stays.


**Elbows, Tees …** sits beside **▬ Pipe** and **〰 Hose**: an IP point, a pipe, a tee, elbows, a cross, a manual valve, a coupling or a cap. The rest of the row is described in [Tabs](02-tabs) and [Build Tab Add button](75-build-tab-add-button) (turn and flip, grab points).

## ⧉ Clone Device

**⧉ Clone Device** (row 1, after the shortcuts and Vessel) lists the Devices already on another Tab, grouped by kind. Pick one and its Clone appears on this Tab. See [Cloned Devices](71-cloned-devices).
