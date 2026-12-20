# Vessel and Fitting Templates

A **Template** is a ready-made vessel or fitting kept in a library, not on a Tab. **Add to Tab** puts a copy on a Tab. The copy is a **Tab_Vessel** or a **Tab_Fitting**, and it is yours to change or delete. Changing the copy never changes the Template.

There are two kinds of Template:

- **Vessel Templates**: kettles, HLTs, mash tuns and fermenters. Chillers, coils, trub filters and RIMS tubes are Vessel Templates too, shown on their own **Equipment Templates** pane.
- **Bundled Fitting Templates**: up to four fittings joined together (for example a valve, a tee with a thermowell and a 90 degree elbow) that go on a vessel port, or on a Tab by themselves.

## Skynet Templates and User Bundled Templates

| | Skynet Template | User Bundled Template |
|---|---|---|
| Made by | Skynet (changed only through GitHub) | You, in the panel (Admins) |
| Change it | No (see Building Skynet Templates below) | Yes |
| Delete it | Never | Yes |
| Clone it | Yes: the clone is a User Bundled Template | Yes |
| Add to Tab | Yes | Yes |
| Badge | **Skynet** (listed first) | **User** |

The panel checks this on the Brain, so a locked Skynet Template can't be changed or deleted from any screen.

Skynet Templates come with the panel, in its `templates` folder, and an update brings the newest ones. User Bundled Templates are kept on the Brain in `config/templates/user`, which an update never touches.

## The Template panes

1. Press **☰ Menu** and pick **Vessel Templates**, **Equipment Templates** (chillers, coils, trub filters, RIMS tubes) or **Fitting Templates**.
2. Each Template shows as a small icon with its name, so many of them fit on one screen.
3. **Double-click** an icon (on a phone, double-tap it) to open its pop-up with the settings.
4. **New Vessel Template ...** (or **New Bundled Fitting Template ...**) makes a blank one (Admins).
5. **Hold and drag** a Vessel or Equipment Template (Admins): hold the left mouse button on its icon a moment, then drag. A faint copy of its picture follows the mouse and turns solid past 100 pixels. Let go there and a copy is made on the **🔨 Build Tab** with its Properties open, the same as **Add equipment**. Under 100 pixels nothing is made. A right-click opens Help. (Skynet Rule 4.9)
6. **B** (or **Right Arrow** or **Insert**) on a Template (Admins): click its icon once so it has the focus, then press **B** (for Build), **→** (Right Arrow) or **Insert**. A copy goes on the **🔨 Build Tab**, the same as **Add to Tab**, and you stay on this page with the same Template still picked, so you can put down several, one after another. Double-click and Enter still open its settings. The keys work only on a Template's icon, never while you type in a box. (Skynet Rule 4.10)
7. **From the Build Tab:** in Edit layout, **📁 Templates** on the Edit layout bar opens **Vessel Templates**, **Equipment Templates**, **Fitting Templates** or **Build Template** without closing your Build. Click the **🔨 Build Tab** (or **✖ Close**) to go back to your Build, everything on it as you left it. (Skynet Rule 4.10)

Four Skynet Vessel Templates are **5 gallon kettles on a stove** (Skynet Rule 19.11): **Kettle_5_Gal_Electric_Stove** and **Kettle_5_Gal_Gas_Stove** have no drains; **Kettle_5_Gal_Electric_Stove_Low_Drain** and **Kettle_5_Gal_Gas_Stove_Low_Drain** have a Low Drain on the front with a manual ball valve (pick its valve when it is on a Tab). The stove is turned on and off by hand, so it has no Device.

**OakBarn_Stout_Kettle** is a 43 gallon kettle: its body is 22 inches across and 26.1 inches tall, standing on a 6 inch bottom skirt (the line across the picture is the top of the skirt). It has a 2 inch Tri-Clamp port at the upper right, a sight gauge on the left with a Tri-Clamp port at its top and bottom (**Sight Gauge Top** and **Sight Gauge Bottom**), a Tri-Clamp port at the left wall, a Thermowell in the center and a Bottom Drain centered in the skirt; each port is an IP, ready for a pipe. Join the two sight gauge ports with a **Sight Glass** fitting. Any vessel can use the Sight Gauge Top and Bottom ports. **OakBarn_MLT** is a Mash Tun with the same body, without the left wall port or the sight gauge; its upper right port is a 1.5 inch Tri-Clamp Sparge arm inlet. **OakBarn_Big_MAC_HLT** is a 50 gallon electric HLT, 24 inches wide and 25.5 inches tall: a sight gauge on the left, a Tangential at the left wall, a 2 inch Thermowell for the temperature probe at the left back, two drains (front low and bottom center), the Heating Element at the right back, and a **Volume Sensor** in a small box on the right side. The Volume Sensor shows as a blue **V** (like the **T** and **E**); it is not an IP, so no pipe joins it. Pick its Volume Meter Device on the Tab. Any vessel can use the Volume Sensor port. **OakBarn_HLT_Radiator** is a 15 gallon electric HLT, 15 inches wide and 19.6 inches tall: a Tangential at the left wall, a 1.5 inch Tri-Clamp Outlet low on the front, the 2 inch Heating Element at the center back, and the 1.5 inch Thermowell for the temperature probe on the front above it. (Skynet Rule 19.12)

The buttons on a Template's pop-up:

- **✕** and **Cancel**: close it without saving.
- **Clone**: asks for a new name (it suggests Copy1_ and the name; change it to what you want). The copy, with every setting showing in the pop-up, is made on the **🔨 Build Tab** first. Change it there, look at it with **👁 Preview**, then press **✅ Finish Build ...** and pick **As a Template**: it is saved under the new name (see [Build Tab](55-build-tab)).
- **Add to Tab**: pick the Tab it goes on and a name (it suggests bndl1_TemplateName_TabID; change it to what you want), then press **Add**. The copy is made on the **🔨 Build Tab** first. Change it there if you want, then press **✅ Finish Build ...** and **Save to Tab**: the Tab you picked is offered first (see [Build Tab](55-build-tab)).
- **Add to Vessel** (Bundled Fittings only): puts this fitting on a port of a Vessel Template (Outlet, Tangential Inlet, Steam Slayer or CIP Inlet). The name it suggests is bndl1_FittingName_VesselName.
- **Save**: only on Templates you can change.
- **Delete**: only on User Bundled Templates. A Bundled Fitting that a Vessel Template uses can't be deleted until it is taken off that vessel.

A **Template Name** has no spaces (use _ instead) and must be unique.

## Vessel Template settings

- **Template Name**, **Kind** (Vessel, Plate chiller, Chilling coil, HERMS coil, Trub filter) and **Type** (HLT, Brew Kettle, Mash Tun, Fermenter ...).
- **Graphic**: the picture drawn on the Tab. A Skynet Template also keeps the size its picture is drawn at, so a tall kettle stays tall and a wide one stays wide.
- **Size**: Units, Size, Dead space and Extra trub loss (a Fermenter has Largest batch, Smallest batch and Trub loss).
- **Heat Source**. The Device that heats it, and its probe, are picked later on the Tab_Vessel, because they belong to a Schema.
- **Connection Standard** and its **Size**: TC, FPT, MPT, BSP Female Rp, BSP Female Rc, BSP Male Rp, BSP Male Rc, MM Female, MM Male (a number, for example 1.5) or DIN (text, for example DN25). It is the default for every port and Bundled Fitting. It goes into the Equipment Profile and sets the default size of the pictures.
- **Ports**: switch on each port it has and pick its **position**. The **Outlet**, **Second Outlet**, **Tangential Inlet**, **Steam Slayer** and **CIP Inlet** also have a **Bundled Fitting** dropdown:
  - a Skynet or User Bundled Fitting,
  - **New ...**: name it, and its pop-up opens so you can build it. Close it to come back to the vessel.
  - **Clone ...**: pick a Bundled Fitting to copy, and name the copy.

A **Second Outlet** is a second drain, for example one above the heating element so the element always stays under water (clone Kettle_Big_Fatty, switch on its Second Outlet and pick the picture Vessel_Kettle_BigFatty_TwoDrains.svg).

**All-in-one kettles**: **Kettle_DigiBoil_Electric**, **Kettle_Brewzilla_Electric**, **Kettle_Grainfather_Electric** and **Kettle_Foundry_Electric** have the heating element built in, so they only come as electric Templates (see [Skynet Vessels](62-skynet-vessels)). The Brewzilla picture shows its recirculation arm and valve up the left side, and its tap is the Outlet at the bottom middle. None of them has a thermowell, because the panel can't read their own thermometers.

## 📐 My Size: a vessel the shape of yours

Your kettle may be taller or wider than the Skynet picture. Double-click a Vessel Template and press **📐 My Size** (Admins). Type a **Name**, your vessel's **Height** and its **Diameter**, then **OK**. Skynet draws the vessel's picture stretched to that shape, saves it as a picture of your own (an SVG in your User Graphic folder, see [Media](07-media)), and makes a **User Vessel Template** with it, sized by its Diameter. Its pop-up then opens. The Skynet Template is not changed.

## Equipment Template settings

Chillers, coils and trub filters have the same settings as a vessel, plus how many **Liquid ports** they have to move liquid:

| Kind | Liquid ports |
|---|---|
| Plate chiller | 4: wort in and out, water in and out (the two never mix) |
| Chilling coil, HERMS coil | **2** (1 in, 1 out) or **4** (2 ins, 2 outs: two circuits that never mix) |
| Trub filter | 2: in and out |
| RIMS tube | 2: Wort In and Wort Out |

With 4, the second circuit is **In 2** and **Out 2**. Liquid in one circuit never flows into the other.

On the Skynet counterflow chillers the plain copper ends are the wort and the brass hose fittings the water. A chiller can be piped either way: to swap them, pick other corners for **Wort In**, **Wort Out**, **Water In** and **Water Out** (on the Template, or on the Tab_Vessel in Edit layout).

**Material**: an Immersion chiller (Chilling coil) is **Copper** or **Stainless (SS)**. A Counterflow chiller is **Copper**, **Stainless (SS)** or **Hose and Copper** (a copper tube inside a hose: drawn green, with brass ends). A HERMS coil has **As drawn** (the Skynet picture as it is), **Copper** or **Stainless (SS)**. The picture is drawn in that color. It is on the Template and the Properties.

**Number of Plates**: a Plate chiller has its number of plates, a whole number. It starts as the number in its Type (Brazed plate 30: 30).

**IP Fitting**: every IP of a chiller has its fitting, with its size (for example MPT1/2, TC1.5 or FGH3/4), from the same list as pipe ends. A pipe or hose end joined there fits it by itself. These say what the chiller is: it still works the same as a pipe.

**HERMS_Coil_Same_Side** and **Immersion_Chiller_Same_Side** have their In and Out IPs on the same side (Top Left and Bottom Left). Any corner, or Left or Right, can be picked for them.

A **RIMS tube** is part of the piping: wort flows in at one end and out at the other. Its **Heating element** (an Electric Element Device) goes in one end and its **Thermowell** (a Temperature Probe) in the other. Both are picked on the Tab_Vessel. Neither one is an IP, so no liquid flows there. A Mash Tun whose Heat Source is **RIMS** picks its RIMS tube from the Equipment Profile.

## Bundled Fitting Template settings

- **Template Name** and **Connection Standard** (empty = the vessel's).
- **First, Second, Third and Fourth Fitting**, from the vessel port outward. Each is a dropdown:
  - **Valve**: the valve itself (a Device or a manual valve Widget) is picked when it is on a Tab.
  - **Tee**: switch on **Thermowell** if a probe sits in it, and pick its **Position** (Short or Long). A thermowell stops flow, so that side of the tee has no IP. The probe is picked when it is on a Tab.
  - **Reducer**: type its **Other end size**. It goes from the size before it (at first the Connection Standard size) to that size, down or up. Every IP past the reducer gets the new size.
  - **90 Degree Elbow**, **45 Degree Elbow**, **U**, **CIP Ball Valve**, or **None**.
- **Graphic**: a Skynet Bundled Fitting picks one of the Skynet pictures. A User Bundled one can have any picture.

The list of fittings is set by Skynet. A new kind of fitting is added through GitHub.

Flow through a Bundled Fitting goes **both ways**. The First Fitting sits on the port, but liquid can run in or out. For example, tap water can be run backwards through a pump to prime it.

The pictures of Skynet Templates are SVG files, and an SVG file can't be deleted, renamed or replaced on the Media page. See [Media](07-media).

## Standard fittings for piping

Skynet comes with single fittings ready to put in the piping, with their IPs where the openings are on the picture:

| Fitting Template | IPs |
|---|---|
| **Elbow_90** | Bottom and Right |
| **Elbow_45** | Left and the Top Right corner |
| **Tee** | Left, Right and Top (flow goes any way through it) |
| **Reducer** | Left (the big end, TC 2) and Right (the small end, TC 1.5) |
| **Butterfly_Valve_1in** | Left and Right, TC 1.5: a reducer down to TC 1, a 1" butterfly valve, and a reducer back up to TC 1.5 |
| **U_Bend** | Both at the bottom |
| **End_Cap** | None: drag it onto an opening to close it |

Add one to a Tab (**Add to Tab** on its pop-up), drag it to its place and draw pipes to its IPs. On the Tab it is a **Skynet Fitting**: every opening has its IP built in. To point it another way, open it in Edit layout and use **Flip Horizontal**, **Flip Vertical** and **Rotate** (45 degree steps). The picture and its IPs turn together, so one Elbow_90 covers every direction. See [Skynet Fittings](60-skynet-fittings).

Where two pipes of different sizes meet on one IP, the panel draws a reducer cone by itself (see [Pipes, hoses and reducers](24-pipes-and-hoses)). Use the **Reducer** fitting where it should be in the piping, or on a vessel port that is not the size of its piping.

## Add to Tab

**Add to Tab** opens **Edit layout** on that Tab with the copy on it, **Bundled**:

- A **Tab_Vessel** gets its ports as IPs, and a **Tab_Fitting** joined to each port that has a Bundled Fitting. It all moves as one.
- A **Tab_Fitting** by itself gets a **Start** IP, its **End** IP and one IP for the open side of each tee.

Drag it to its place, then press **Save layout**.

## Tab_Vessel and Tab_Fitting

A Tab_Vessel or Tab_Fitting is not a Device and not a Widget. It is an item on a Tab that can hold both: a heating element and a probe on a Tab_Vessel, a valve on a Tab_Fitting, and IPs on both.

Open it in **Edit layout** (double-click, or hold a finger on it). Switch **Bundled** off first if it is bundled. Everything can be changed, or it can be deleted, even when it came from a Skynet Template. The note at the top says which Template it came from. Its **Label** can stay empty: the Name shows instead.

On a Tab_Fitting you pick:

- **Turn** (a fitting from a User Bundled Template): 90, 180 or 270 degrees clockwise. The picture and its IPs turn together. A fitting from a Skynet Template has **Flip Horizontal**, **Flip Vertical** and **Rotate** instead, and no IP settings: see [Skynet Fittings](60-skynet-fittings).

- each **Valve**: **Select Device, Widget or None**. While that valve is closed, nothing flows through the Tab_Fitting.
- each thermowell's **Temperature Probe**: **Select Temperature Probe or None**.

Deleting a Tab_Vessel also deletes the Tab_Fittings joined to it.

## Joining a Tab_Fitting to a vessel

A Bundled Fitting is usually on the Vessel Template already, so it comes joined. When you need another one, or the Tab_Vessel was put on the Tab first:

1. Add the Bundled Fitting to the Tab by itself (**Add to Tab** on its pop-up).
2. In Edit layout, drag the Tab_Fitting (or its **Start** IP) so the Start IP sits on the vessel's port IP, and let go.
3. It joins that port: its Start IP goes away, and flow passes between the vessel and the fitting with no pipe.

To take it off again, open the Tab_Fitting and switch off **Joined to its vessel port**. It gets its own Start IP back. A Skynet Fitting has no such switch: with the vessel un-bundled, drag the fitting off the port. Drop it back on the port and it joins again.

## Building Skynet Templates

For now Skynet is still building its Templates, so the Skynet Templates can be changed in the panel, and new ones and clones can be Skynet Templates (a switch in the name pop-up; off makes a User Bundled Template). The ones made or changed this way are kept in `config/templates/skynet` on the Brain, so an update can't overwrite them. Send that folder in and they go into the panel's `templates` folder on GitHub.

When all of them are done, Skynet locks them. From then on Skynet Templates can't be changed or deleted, and every new Template or clone is a User Bundled Template.
