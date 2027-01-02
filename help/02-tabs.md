# Tabs (your brewery screens)

A **Tab** is one screen of your brewery: a background picture with pumps, valves, temperatures, timers and pipes placed on it. The tab buttons sit at the top of the **Tabs** screen. On this screen the Menu Bar is hidden; pick **☰ Menu > Show Menu Bar** to bring it back (see [The Menu Bar](40-menu-bar)). Processes can switch every screen to a tab with `show tab "Brew Day"`.

Each Tab also has a **Voice Command** (in **Tab Settings**, under the Tab ID). It starts as the Tab's Name and the word **Tab**, such as **Brew House Tab**, and follows the Name until you type your own. Saying **Open Brew House Tab** to Alexa, Google Home or Siri (through Home Assistant) sends every screen showing the Tabs to that Tab. Each Voice Command must be Unique; leave it blank for none. See [Reserved Voice Commands](251-reserved-voice-commands).

**Zoom** and **Full screen** are in the **☰ Menu > Zoom** Menu tab. See [Zoom and Full screen](41-zoom-and-full-screen).

## Using a tab on brew day

- **Tap an output** (a pump or valve) to turn it on or off.
- **Tap a value** to get a large dialog with − / + buttons and a number pad.
- Items set to **Ask before changing** show large ON / OFF buttons first, so a bump on the screen does not start a pump.
- Pipes show **moving flow** when liquid is really moving through them.
- Alarms only make a sound while the **Sound** icon on the Menu Bar is on (no red Do Not Enter sign on it), and after one click on the screen (browsers insist on that). See [The Menu Bar](40-menu-bar).

## Changing the layout (admins)

Press the **blue circle with the yellow tools** (a hammer and a pick crossed over a carpenter's square), right next to **☰ Menu** on the Tabs bar (or press **☰ Menu** and pick **Edit layout**). A dashed bar appears with these buttons, and the button gets a yellow ring while Edit layout is on. Press it again to leave Edit layout; if something changed it asks **Save** or **Exit without Saving**. Only admins see this button.

| Button | What it does |
|---|---|
| **Device Type**, **Add Device** | Pick a kind of Device (On/Off, Pumps, Valves, Probe ...), then pick one in **Add Device**. It is made on the **Build Tab** first. See [Edit layout bar](82-edit-layout-bar). |
| **Pumps**, **Valves**, **Probe**, **Heating Element**, **PWM** | Shortcuts: one click shows only that kind's list. |
| **⧉ Clone Device** | Shows a Device from another Tab on this Tab too. See [Cloned Devices](71-cloned-devices). |
| **Widget Type**, **Add Widget** | The same for Widgets: pictures and text, on-screen controls, vessels, equipment, fittings, variables. |
| **Picture ➕**, **Text ➕**, **Manual Valve ➕** | One click each. It is made on the **Build Tab** first. |
| **Vessel** | A Vessel Widget, an Integrated vessel or a manual vessel. |
| **Add equipment ➕** | By name: Counterflow chiller, Plate chiller, Immersion chiller, Trub filter, Hop Rocket, Y Strainer, Bazooka Screen (inside the vessel, its IP on the outlet IP), Water filter and **Wort Grant**, each with its IPs (an Immersion chiller in Copper is the old Copper Coil). Then the HERMS coil, RIMS tube, Stove Top Vessels, Ice Water Can, **Spigot**, **Sparge Arm**, **Steam Slayer** (plain, or with its 2.0 TC Reducer) and **Open IP**. The Sparge Arm goes inside a vessel: put its IP on the vessel's Sparge IP. The Spigot is a Manual Valve on a front elbow: put its middle IP on the pot's outlet IP and join a hose to its spout (it is also in Add Widget > Manual). |
| **The pictures** (row 2) | One click puts that item on the **Build Tab**: valves, Hose Bib, Brew Pump, RIMS Tube, Flow Meter, Tee, Elbow, then the Default items (Temperature Probe, Thermowell, Heating Element, Gas Burner, Check Valve, Counterflow and Plate Chiller, Sparge Arm). See [Edit layout bar](82-edit-layout-bar). |
| **🗑 Delete**, **↔ Horizontal**, **↕ Vertical**, **◀ Move**, **Move ▶** | Delete the picked item; set the picked valve Horizontal or Vertical; swap the picked vessel with the next vessel on that side. |
| **Elbows, Tees …** | A flow point or pipe fitting (see below), beside ▬ Pipe and 〰 Hose. |
| **▬ Pipe** | Click points on the tab; double-click or Enter to finish, Esc to cancel. On a phone use **Finish pipe**. |
| **〰 Hose** | Like a pipe, but it bends in smooth curves. Loose ends get a coupling. See [Pipes, hoses and reducers](24-pipes-and-hoses). |
| **🔒 Lock** | Locks the selected item so it can't be dragged or resized. The button then says **🔓 Unlock**: press it to unlock. Every item's properties also have a small **Lock position** icon: 🔓 means unlocked, 🔒 means locked. Click it to switch, then Save. |
| **🔒 Lock All** | Locks every item on this tab in place in one press. It is an action, not a switch: afterwards you can unlock single items with **🔓 Unlock**. See [Locking items in place](56-locking). |
| **🔓 Unlock All** | Unlocks every item on this tab in one press. Also an action, not a switch. |
| **⚙ Tab settings** | Name, background color, background picture, size and **Pipe size** of this tab. Double-clicking an empty spot on the tab opens it too. |
| **New tab** | Adds a tab. |
| **🔨 Build Tab** / **👁 Preview** / **✅ Finish Build ...** | A clean Tab where everything new is made first, away from a busy screen. **👁 Preview** shows it the way it looks on Brew Day. **Finish Build ...** puts it on a Tab or saves it as a Template. See [Build Tab](55-build-tab). |
| **Save layout** / **Exit** | Save keeps your changes. Exit leaves Edit layout; if something changed it asks **Save** or **Exit without Saving** (**Keep editing** goes back). Picking **☰ Menu > Exit Edit layout** asks the same. Nothing is changed until you save. |

Drag unlocked items to move them (🔒 locked items stay where they are, also in Edit layout), drag a grab point (a corner or the middle of a side) to resize (see [Build Tab Add button](75-build-tab-add-button)), and **double-click** it, or **Ctrl + Click** it (⌘ + Click on a Mac), or hold a finger on it, to open its properties. In any list in the panel a double-click opens the Properties too: see [Double-click in lists](68-double-click-in-lists).

**On a phone or tablet** nothing can be dragged or resized, so a finger can't move something by accident. Tap to pick an item, hold a finger on it for its properties (X, Y, Width and Height are there). See [Phones and tablets](45-phones-and-tablets).

## Background color and picture

Each tab has one background picture and a background color. Pick **🛠 Build (Edit layout)**, then open **⚙ Tab settings** (the button, or double-click an empty spot; on a phone hold a finger on an empty spot). Step by step: [Tab background picture and color](26-tab-background).

## Timers

A timer shows hh:mm:ss with four buttons: **▶** start, **■** stop, **↺** reset to 00:00:00, and **Set**. **Set** opens a box for hours : minutes : seconds (for example 01:30:00). You can also type the whole time, like `1:30:00`, into the first box. A running timer keeps running from the new time; a countdown timer counts down from it.

> Every Device and Widget can have a picture: **.backpath**, **.backpath_2** and **.backpath_3**, and **.background** (1, 2 or 3; 0, blank or over 3 = none) picks which one shows. A Process changes it with `my_widget.image = "Images/RedPump.png"`. See [Pictures on items](25-picture-paths). On/off items have a separate picture for on and for off.

## Pipes and flow

1. Put an **IP** (Initial Point) where a flow starts or ends: a pump outlet, a vessel port, a drain.
2. Press **▬ Pipe**, click the start IP, click the bends, then click the end IP.
3. Pumps come with **IN** and **OUT** IPs; a valve has one IP at each end.

IPs only show while **Edit layout** is on.

The panel works out the flow itself: it starts at a running pump and follows pipes, fittings and open valves. A closed valve stops it. A pipe only shows flow when it is joined IP to IP; in Edit layout a **red ring** marks a pipe end that is not on an IP yet.

**Fittings** are IP types: straight pipe, tee, 90° and 45° elbow, cross, **manual valve** (tap it to open or close), **coupling** and **pipe cap**. Set **Turn (degrees)** to point them the right way.

Each pipe and hose has its own **Size** (1/2", 3/4", 1" ... or mm). **Pipe size** (in **⚙ Tab settings**) sets how thick a 1/2" pipe is drawn on that tab; other sizes and fittings scale from it, and a **reducer** appears where two sizes meet. See [Pipes, hoses and reducers](24-pipes-and-hoses).

## Vessels

**Add equipment** gives a drawn vessel, or your own picture with **Background picture path**. Give it a **Heater** (the element or burner output) and its heating strip or flames light up while that output is on. Drop an IP on a vessel and it becomes one of its ports: it moves with the vessel.
