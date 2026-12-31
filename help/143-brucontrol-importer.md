# BruControl Importer

The **Skynet BruControl Importer** turns a BruControl setup into a Skynet Schema. It is
the second door of the same Skynet program: it uses the Panel's own Devices, Widgets, Templates, pictures and Rules, so what it
makes is exactly what the Panel makes.

- **Windows only**, on the **same computer as BruControl** (BruControl runs only on Windows).
- It only **reads** BruControl's files. BruControl and its files are never changed.
- It needs no Brain, no boards and no sign-in. It opens in its own clean window, like the Panel.
- **It was made for BruControl Firmware 46 and earlier.** Later firmware has not been checked. A BruControl config file does not say
  which firmware its boards run, so the Importer shows this on its first page and on the page where you pick the file.

## Starting it

Double-click **Skynet BruControl Importer** on the Desktop or in the Start menu (Skynet Panel folder). The Skynet Setup .exe puts it
there when you answer Yes to its BruControl question (see Installing the Importer). A black command window opens and stays open while you use the Importer; **✖ Close Importer** at the top right stops it.

## Page 1: Welcome

A short welcome: what the Importer does, and that it never changes BruControl or its files. Click **Next ▶**.

**Already exported?** Once the Importer has exported a file, a big red box at the top of the Welcome page says so, with its date: if
you already set up your Skynet Brewery from it, don't do it again unless you want to start over. **Exporting again restarts the Setup
Interview in Skynet**: Skynet then asks once, **Keep my brewery** or **Start Over**, and Start Over builds a new Schema. The box blocks
nothing. **↺ Restart Fresh**, **Start over** and **Start again** take the box away too, so the Welcome page looks as it did the first
time; the exported file stays where it is, and the box comes back after the next export.

The first time the Importer opens on a computer, the red **Safety First!** pop-up shows over this page. Click **✔ Acknowledge**. It does
not show again on that computer.

**Not importing from BruControl?** You don't need the Importer to use Skynet. The box under the welcome has a **Launch Skynet**
button: it opens the Skynet Panel (to look around, or to set up a new brewery with the Setup Interview) and closes the Importer.
You can start the Importer again any time from its shortcut.

## Page 2: BruControl and Skynet

At the top, a red **Safety First!** box: you, and not Skynet, are always the Main Safety and Control. Skynet can assist in some
cases, but you remain the Sole Responsible Party for the Safety and Control of your brewery and its equipment.

This page tells you what stays the same (your boards, wiring, Devices, screens, scripts, pictures), what is different
in Skynet (it runs in a browser, some new words, Skynet pictures and Templates, everything comes in the Skynet way), and the steps
the Importer will guide you through. Under **Your Scripts** it also tells you about the **Preset Schema Templates** (what
BruControl called Configurations) that you can easily change, and why (OakBarn Brewery: "I wanted to Brew, not write Code!").
Click **Start ▶**.

| BruControl | Skynet |
|---|---|
| Configuration (.brucfg, or its backup .bak) | Schema |
| Workspace | Tab |
| Script | Process |
| Element with a port | Device |
| Element with no port | Widget |
| Display name | Label |
| Global | gGlobal |
| Device (a board) | Interface |
| Timer | Timer Widget |
| Alarm | Alarm Widget |
| Inspector | Clone, or a Value, Text, Time or DateTime Widget |
| Graph (Chart) | Graph Widget |

**📖 More** under the table opens the rest of the word list (Toggle Switch, Button, Mode of control, Property, Theme, Z Order ...)
and every Skynet Widget, with no repeats of the table. A Widget BruControl did not have says **New in Skynet. None in BruControl**. Under **Pictures and Sounds** the page also says that Skynet makes its own sharp SVG copy of most pictures
(never of photos or Help pictures; your original file is never changed), and that **☰ Menu > Settings > Pictures** can set a picture
to **Use original**. The page is wider than the others, so there is less to scroll.

**Script output and variables.** In Skynet a Process's printed lines and its variables are still a choice, as in BruControl: in the
Process editor, the **Output** list beside the code has **Current Process** (what the open Process prints) and **All Variables** (the
value now of its variables and of every gGlobal). Skynet adds **Reset every Start**: switched on, the old Output lines are cleared each
time the Process starts. See [The Process editor](30-process-editor).

## Page 3: Pick your BruControl config file

**📄 Browse for the config file…** opens Windows' own Open box in **Documents\BruControl**, where BruControl keeps its
config files, showing `.brucfg` files and BruControl's backups (`.bak`): pick yours and it is chosen. You can also pick from the list:

The Importer looks **only in Documents\BruControl** first (the real Documents folder, even when Windows keeps it on
OneDrive). The list has two parts. First come BruControl's **backups** (`.bak`) from
**Documents\BruControl\Config Backup**, newest first. Below them come the **config files** (`.brucfg`) in Documents\BruControl,
newest first. Each shows the date it was saved and its size. The file you pick is only read; nothing is done to it, so it is
unchanged after the import.
BruControl may keep a **default config** there too; it is listed last and marked *(BruControl default)*.

**Backups work too.** BruControl backups end in `.bak` (for example `default.brucfg.20260615.bak`). A backup is the same
config file inside, so it imports the same way. Backups are listed first, marked *(backup of
2026-06-15)*, and the Schema is named after it, for example `default_Backup_2026-06-15`. BruControl keeps its backups in
**Documents\BruControl\Config Backup**; everything there is listed too (backups and any `.brucfg` you put there), with *Config Backup\* in front of the name.
To look somewhere else, use **📁 Change folder…** (any folder with a `.bak` or `.brucfg` file) or **📄 Browse for the config
file…**; **⌂ Documents\BruControl** goes back to BruControl's own folder.

- **Typing a folder:** a full folder like `D:\Brewing` works. A short one like `\downloads` or `Downloads` means that folder
  in your own Windows folder (`C:\Users\<you>\Downloads`).
- **Browse and Change folder** open Windows' own box in front of the Importer. While it is open, a note says so; if you do not
  see it, look on the taskbar.
- **"The Importer has stopped"** at the top means the Importer is no longer running (it was closed, or the computer restarted),
  so no button can work. Close the Importer window and start it again from its shortcut. The Importer runs in the Background
  with no black window; **Close Importer** stops it.

- **No config file there, or only the default one?** The Importer asks you to point to the folder that holds yours: click
  **📁 Change folder…** and pick the folder, or type the folder in the box and press Enter (or click **Look**). Next time the
  Change folder box opens at the folder you picked last.
- **⌂ Documents\BruControl** goes back to the usual folder.
- **One config file makes one Schema.** You may have more than one config file: pick one, and import any other one on
  its own afterwards. Config files are never combined.
- **Click** a file to see what is in it: its Interfaces (boards), Tabs (workspaces), how many Devices and Widgets (elements),
  Processes (scripts) and gGlobals it has.
- **Double-click** a file (or click it and **Next ▶**) to pick it and go on. Back and Next are at the top and the bottom.

**BruControl Connection Information.** Next opens a pop-up with the connection information of the file you picked: first how to load
firmware (Skynet or BruControl) over USB, then each board (Interface): its ID, BruControl board, Skynet board, connection, USB (COM)
Port or IP Address and Port, answer time, Enabled, and how many items are on its Ports. **🖨 Print** and **📄 Download** (a text file
that opens in Notepad) have a red border, and the pop-up's **Next ▶** shows ⛔ until you click one of them for that file: keep it while
you set up your Interfaces in Skynet. **◀ Back** (or Esc) goes back to this page to pick another file.

## Names

**Your Labels can be your Voice Commands.** The first time the Names page opens, a blue pop-up explains it: every item gets a Label,
and its Voice Command (the name Alexa, Google Home or Siri use, as in "Turn on Red Pump") starts from it: Skynet's easier suggestion
when it has one, else the Label's words; once saved it stays as it is, even when the Label changes later. So write each Label the way you will say it. Each Voice Command must be unique: when
you export, each item gets the Voice Command you gave it on the Voice Commands page (it starts from its Label; a °F at the end is said
as Temperature). Voice works only when Voice Commands
is turned on in Skynet (☰ Menu > Settings > MQTT and voice) and the item's .API is Read & Control.

**Will you use Voice Commands?** The same blue pop-up asks it, with **Not now** and **Set Skynet for Voice Commands** (on the right). Voice can always be set
up much later. **Not now**: the Voice Commands page is skipped, and Skynet gives every item a Voice Command behind the curtain: from its
Label, and a duplicate gets a number at the end (Boil Timer 2). Your answer goes into the exported file, so Skynet starts with Voice
Commands turned off; when you turn them on later, Skynet lists the ones it numbered so you can give them better words.

**The Voice Commands page** comes after Interface/Ports. It lists every item and Widget you are importing, with its **Voice Command** in a
box (it starts as the Label) and a **Voice** tick. Change the words if you like, or untick **Voice** so the item has none. A Voice Command
that is on two rows is shown in red, and those rows sit together at the top of the table, so you can see them side by side: the first row
keeps its tick and the others start unticked. Give one of them different words (the row is ticked for you), or untick **Voice** if it
should have none. **Accept** stays greyed until no row is red and no ticked row is blank; a red line says how many rows are left. What you see on this
page is what Skynet gets: nothing is changed after it, and no pop-up comes at the end.

Each row also shows its **BruControl Name** (two rows called COOL: Ferm2Cool and Ferm1Cool tell which is which) and a **▶**: your
computer says the Voice Command out loud, so you can hear how it sounds. Where the words may be hard to say (a shortened word like Temp or
Cntl, words run together like ChillerTemp, symbols, no vowels), the last column says **Hard to say?** or **Easier to say:** with a
suggestion: **Use "Mash Tun Burner"** puts it in the box, and its own **▶** says it first. A suggestion is never put in by itself and never
stops **Accept**. It comes from fixed rules and a word list (Skynet has no AI): a word Skynet does not know stays as it is. A Temperature
probe ends in Temperature; two the same are told apart by their Side (**Brewery** for the Hot Side, **Fermentor** for fermentation) or by
their BruControl Name; a Graph is named for what it draws, like **Mash Tun and HERMS Graph**. Skynet can't guarantee that Alexa, Google
Home or Siri will understand a Voice Command: one that does not work can be changed later in Skynet on ☰ Menu > Voice Commands.

**A BruControl glitch: the same name twice.** BruControl let some items have exactly the same name. Skynet has no idea how it happened
in BruControl, but it did. A Script names an item only by its name, so it can't tell them apart, and in Skynet every name must be
different, so only one of each can be imported. Right after your file is read, before any page, a red dialog lists each name with every
item that has it. The left side, **BruControl (Read Only)**, shows its BruControl name, Workspace, Element Type, Interface and Port, Spot
on the Tab, Layer, whether it was Hidden, and for an Alarm its sound file. The **📜 Where Used in
BruControl** button beside each name opens a pop-up on the left, with **Close**, listing every BruControl Script line that uses the name
with what it does (shows it, hides it, turns it on ...), so you can see which one was really used. The right side, **Skynet Conversion**, has an **Import** tick, its Label (you can change it
here) and, once for the pair, what it becomes in Skynet with its Skynet name. Only the ticked one is imported, so it gets a normal Skynet name made with its Label (no _2), the same name it has on the later pages and in the file. Ticking one **Import** unticks the other, so you can swap them. When they sit on top of each other
on the Tab, the top one is ticked for you. **OK** goes on when each name has one ticked. The one left out shows a red note under its
Label on its page, with **Change** to open the dialog again.

**Units** are asked on the **Vessels** page, the first page that shows any units (beside the Volume). It is a must: the US and Metric Tick Boxes
both start unticked (ticking one unticks the other), and anything else on that page shows a red pop-up until one is picked. What your BruControl probes show (°F is
US, °C is Metric) is given beside it as a hint. Changing them turns any Volume already typed into the new units. The Setup
Interview's Units page then comes ticked with your pick.

**Coming back later.** Every answer you give is kept a moment after you give it. When you open the Importer again, the
**Welcome** page shows the file you were part way through, with three buttons: **▶ Go to where I left off** (all your answers, on
the page you were on), **Next ▶ (review my answers)** (all your answers, from the first page, to check them) and **Start over**
(it asks first, then deletes the answers kept for that file). The page's top button is then **▶ Go to where I left off** too, in place of
**Next ▶**. A file you already took past page 3 does not show the Connection Information pop-up again. You can also pick
the same config file: the Names page then offers the same three choices: **▶ Carry on where I left off**, **Next ▶ (review my
answers)** or **Start again** (it asks first). Clicking **Next ▶** instead never wipes your answers out: it asks with the same three
choices, and asks again before starting over.

On every page, **◀ Back**, **Next ▶**, **Restore Page to Import** and **Restart Fresh** sit in a bar frozen at the top: it stays there when you scroll.

**Restore Page to Import and Restart Fresh.** Two buttons sit at the top of every page:
- **↩ Restore Page to Import** puts every answer on this page back to what the import gave it (on Boards and Tabs: the small step you are on). The other
  pages keep their answers. It is greyed on a page with no answers, like Welcome.
- **↺ Restart Fresh** clears every answer the Importer kept for the config file you are working on (your other config files keep
  theirs), and takes you back to Welcome. Before a file is picked (on Welcome or the next two pages), that is the file the Welcome page
  offers to carry on with, and the next file you pick starts fresh too. The red "You already exported a file" box goes as well.

Each one asks first; **No** changes nothing. Your BruControl config file and the Schemas you saved are never touched.

**Jump to a topic.** The topics along the top (Welcome, BruControl and Skynet ... Export the file) can be clicked to go back to
any you have reached. Under **Boards and Tabs** a second row lists its small steps (Interfaces, IDs, Widgets, each item page, Vessels, Graphs (Charts),
Interface/Ports, Skynet): click any one you have reached to jump there.

Every box you fill in is **grey with black text**, and **no box may be left blank**: a blank one is marked red as soon as the page
opens, **Accept ▶** stays greyed until every one is filled in, and a red line under the page says how many are left. While Accept is greyed, a big tan box with red words beside it says **Fill in the Boxes Marked in Red First**. No pop-up comes
when you press Accept.

How your items are named in Skynet (this choice is greyed out for now: **it is made much later in the Import**, and every item
gets its Skynet name):

- **Skynet names (recommended).** Every name tells you its Interface, Port, Type, Label and Tab at a glance, for
  example a Brew Pump named **Pump 1** on the Main Brewery Interface at Port 26, on the Brew House Tab, becomes `MB_26_DO@Pump_Pump~1_BH`.
- **Keep my BruControl names.** Allowed, but two warnings come first, like Start Fresh: **"Do you really want to keep your
  BruControl names?"** and then **"Last chance"**. **No** (use the Skynet names) is the default both times. Spaces and
  characters a name may not have still change.

At the top of the Names page, a tan box says it plainly: BruControl data is only read, and BruControl keeps working as before until you load the Skynet firmware. You choose when to load it, and you can import, set up a brewery and run it in Simulation mode first without affecting BruControl.

**BruControl and Skynet:** the Importer changes nothing in BruControl. It only reads the `.brucfg` or `.bak` file that you point
to, so BruControl keeps working as it did before, until your boards get the Skynet firmware. To run your brewery, Skynet needs its own
firmware on **every** board: all of them or none. Once a board has the Skynet firmware, BruControl can't use it.

**Going back to BruControl is possible, but steps need to be taken to do that:**

1. In Skynet, stop every Process, turn every output Off and close Skynet.
2. Plug each board into the computer's USB, one at a time.
3. Put BruControl's firmware back on it with BruControl's own Firmware Tool.
4. Set each board up again (its network address, WiFi name and password) from the board settings you wrote down before the switch.
5. Open BruControl with your config file and check that every Interface connects.
6. Test every output before you brew.

Skynet requires no rewiring. Any physical wiring change you make affects both Skynet and BruControl, so if you moved a wire,
change its Port in BruControl to match. The only exception is GPIO 3 of an ESP32: if GPIO 3 is used, the ESP32 must connect by WiFi or Ethernet
in Skynet, or that wire moves to a different Port to switch to USB (the Importer says so in a pop-up when your file has one). That pop-up also
warns that GPIO 3 is pulled high for under a second at every power-up (in BruControl too), so an output there can switch On for that
moment: never leave a heater, gas valve or pump on GPIO 3, and move it to a free Port when you can.

Every Port is switched the same way it was in BruControl. An output with Active Low ticked comes in set to Active Low, and one
without it comes in as Active High. An input (a switch or a float) with Active Low ticked comes in with Invert ticked.

Skynet will attempt to back up the BruControl firmware before it loads its own, but this is not guaranteed. Keep a copy of
BruControl's Firmware Tool and the Firmware File.

**Or use new boards for Skynet.** Buy new boards, put the Skynet firmware on them, and keep your BruControl boards just as they are.
Going back is then a swap of boards: easy on a Mega with a screw shield, where only the wires move from one board to the other.

- **Never have both sets of boards wired to the same equipment and powered.** Two systems could fight over one heater or valve.
- A new board needs a free network address of its own, or the old board's address while the old board is off.
- All or none still holds: every board Skynet uses has the Skynet firmware.

**Pictures and sounds:** the picture paths and sounds are imported, and the files stay where they were, so BruControl
continues to work normally. A copy of each one is always made too (it is not a question): every picture is copied into `media\Images\User` and every sound
into `media\sounds\User` of the Skynet Panel, so they are all together if you move to a Pi or another computer, and the items
use the copies. They are never deleted in their original spot, just copies made, and a copy already there is never written over.
New pictures and sounds you add in Skynet are always put in its media folders.

Your BruControl **DisplayName** becomes the **Label**, the name shown on the Tab. A blank DisplayName: the Label is the Name,
and it is not shown on the Tab.

## Boards and Tabs

**Next ▶** makes the **Import Copy**: your config file is copied into `C:\Brewing\Import\BruControl` (named
*name*_*date*T*time*.brucfg, also when you picked a `.bak` backup) and only the copy is converted, so BruControl's own file is never changed.
Then you confirm what comes in, in small steps. A bar **frozen at the top** of the page (it stays there when you scroll) has
**◀ Back**, every step to click on, **Next ▶** (or **Accept ▶**), **Restore Page to Import** and **Restart Fresh**.
A step in **blue** (underlined) is one you have already reached: click it to go back to it. A **plain** step is not reached yet; **Next ▶** gets you there.

- **The first row** is what the simple import into Skynet needs, in this order: Interfaces, IDs, Widgets, **Assign** (the items
  Skynet could not tell from their names: pick the page each one **Belongs To** and it moves there at once, or tick **Do Not Import** to leave it out), **Review** (every Device found on your Interface Ports, by Interface and Port, with the category it is on now: look them over and pick another in **Belongs To** if one is wrong; its **Side**, **Hot Side** (the brewery) or **Cold Side (Fermentor)** (fermentation), filled in for you and yours to change, the same drop-down as on the Vessels page and on Interface/Ports, kept in step; **Do Not Import** leaves one out; a Device no Script uses that is the board's own LED starts with **Do Not Import** ticked and a note why). **Belongs To** also lists the plain types **Digital Output (Relay / SSR)**, **Digital Input**, **Analog Input** and **PWM Output**: a Device put there comes in as that plain Device (only the types its Port can be are offered). Then Pumps, Electric Temperature Control, Gas Burners (with its Igniters section), Temperature Probes, Valves,
  Flow Meters, Pressure Sensors (PSI), Hydrometers, Volume Meters, Floats, Vessels, pH Meters, Digital Inputs (DIN), Ferment Heating, Ferment Cooling, Graphs (Charts), Other
  items and **Interface/Ports** (every item by its Interface and Port). On these pages every **Label** must be filled in: **Accept**
  does not go on until it is, and the blank ones are marked in red. On **Interface/Ports**, review them all, every Interface down to
  the last line: its **Accept ▶** is at the bottom of the screen, under the last table. A blue pop-up says so each time you come to
  this page (a final review: change a Label here, fix a detail on its own page with the blue page names at the top), with **✔ Acknowledge**.
- **Skynet**, the last page: why to try the Skynet Way first, that going back to BruControl takes steps (or a swap to new boards), and that
  all your other BruControl data (Workspaces, Scripts) is saved in the import file, to bring over later. **Next ▶** exports the file.
  The Tabs, Inspectors, Switches, Timers and Alarms pages and the Summary are not asked now: those items keep the Importer's first
  guesses, and the Display Name is used for their Label.

The steps are explained one by one below:

1. **The Interfaces (boards) we found.** Each Interface with its **ID** (greyed, it is explained next), how many items,
   its **Interface Type** (Arduino MEGA, ESP32 ...), its **Connection** (a list: USB, Ethernet or WiFi, as that board allows; BruControl's file only says TCP or Serial, so Skynet starts a
   TCP board on Ethernet for a Mega, Grand Central, Due or Uno and on WiFi for an ESP32, ESP8266 or Feather M0: change it if yours uses
   the other; the TCP address and Port are shown under it), whether it is
   **Enabled**, and an **Import** box: every Interface starts ticked, even one with no items (it is connected and ready for your own reasons). Untick one to leave it out, with
   its items. When any Interface is an **ESP32**, a note explains **WROOM or WROVER**: read the name on the metal cover of the ESP32
   module. On a WROOM, GPIO 16 and GPIO 17 are normal Ports; on a WROVER they run the module's extra memory (PSRAM) and can't be used. An
   ESP32 that already ran a Device on GPIO 16 or GPIO 17 in BruControl is a WROOM. A drawing shows where to look on the chip, and each ESP32
   row has its **ESP32 Module** drop-down (the same answer as on the ID page, see below). **Next ▶**.
2. **The ID column: new in Skynet.** Skynet gives every Interface an **ID** of up to four letters. It is the first part of the
   **suggested Skynet name** of every Device on that board: *Interface ID*_*Port*_*Type ID*_*Label*_*Tab ID*, one `_` between the
   parts, a space in the Label becomes `~`, for example `MP_45_DO_M~HLT~Pump_MD`; a name that would be the same as another
   gets `_2` before its Tab ID, so every name is unique. The Importer chose the IDs for you; you may change them (up to 4 letters,
   **2 are preferred**, each one different); an Admin can change an ID later. Only the Interfaces you are importing are listed. The **Skynet Interface Name** column is
   the name each Interface gets in the Skynet Panel; you may change it. It starts as the BruControl name, but one with the word
   BruControl in it starts as its ID + `_Skynet` (`BR_Skynet`), since the Skynet Panel does not use that word. Each **ESP32** also has an
   **ESP32 Module** drop-down: **Unsure (Not Known)**, **WROOM** or **WROVER**. It starts on WROOM when the board ran a Device on GPIO 16 or GPIO 17
   in BruControl (WROVER is then not offered: those Devices could not work on a WROVER), else on Unsure (Not Known); the Setup Interview and the Skynet Panel keep your pick (the same pick is on the Interface there). The
   WROOM or WROVER note is in the left box too. **Accept ▶** uses them in every name and goes on.
3. **Your Tabs (workspaces).** One row per Tab: its ID, its **Items** and a column for each kind of **Placeholder** found
   (Timers, Counter Devices ...) and an **Import Tab** box. A Tab with items starts ticked, an empty Tab starts unticked; you can tick
   or untick any of them, and an unticked Tab is not imported, with everything on it. A note beside the table explains that the first Schema
   is made from your Elements, Interfaces and Ports with Skynet's own Processes, which you can try in Simulator mode. **Accept ▶** goes on.
3a. **Your Widgets.** BruControl's Application Elements (the things not wired to a board) become Skynet Widgets: a Timer a
   **Timer Widget**, an Alarm an **Alarm Widget**, a Toggle Switch a **Switch Widget**, a Script element a **Process Widget** ([Help 173](173-process-widget)), a Graph (Chart)
   a **Graph Widget**. The first page lists every kind of Skynet Widget and how many of yours become one; then there is a page for
   each kind found, with the same Display Name, Label and Show columns as the items below. The first page also lists your
   BruControl Inspectors (name, Display Name, Tab): they are only listed there, and each one is dealt with one at a time later, when
   you import the rest of your BruControl Schema in the Skynet Panel. The first page only informs (a note beside the table lists the Widgets BruControl did not have),
   so its button is **Next ▶**. On every page, the **Import** tick (right of the
   Skynet Name) leaves an item totally out when unticked. See [Help 165](165-importer-item-and-widget-pages).
4. **The items on each Interface.** One table per Interface (board): every item wired to one of its ports, by port, with its
   BruControl name, its **Display Name** (with no Display Name, the BruControl name is shown greyed), a **Label** box,
   a **Show** box (ticked when BruControl showed the name), what it becomes in Skynet (Pump, Cool / Warm Pump, Heating Element, Analog
   Input ...), its **Skynet Name** (made with your Label, and it changes as you type; until you type a Label it is made with the
   Display Name and greyed) and its Tab.
   Look at each Label, because a BruControl name like `M_6_B_1` should become words like HLT. An item on a Tab you
   left out is marked *left out*.
   - **Labels.** BruControl's Display Name settings come over as the item's **Label** in Skynet. The Label can be shown on the Tab just
     like the Display Name was in BruControl, and it is the Label part of the suggested Skynet name. Use the words you use when you
     describe your brewery (HLT, Mash Tun, Boil Kettle).
   - Every Label box starts as the item's Display Name (the BruControl name when there is none). Change it there if you like: the Voice
     Command is made from it, and the Skynet Name changes with it. Words you can't change are grey.
   - A Label can have spaces; in the suggested Skynet name a space becomes `~` (*Mash Tun* is `Mash~Tun`).
   - A Label does not have to be different from the others: a Heater, a Temperature Probe and a Valve can all be **HLT**, and their
     suggested names are still all different (for example `MB_25_DO@H_Element_HLT_BH`, `MB_A0_TEMP@10KNTC_HLT_BH`, `MB_30_MBV_HLT_BH`). The page shows
     three examples made from your own items when it can find them, or made-up samples.
   - Skynet names are the preferred way to name things in Skynet.
   - **Accept ▶** is at the bottom of the page. No Label may be blank: the blank ones are marked in red, Accept stays greyed, and a red
     line says how many are left. When they
     are all filled in, the suggested Skynet names are made again with your Labels, and each Label is the item's Label in the new Schema.
5. **The item pages:** Pumps, Electric Temperature Control, Gas Burners, Temperature Probes, Valves, Flow Meters, pH Meters, Pressure Sensors (PSI),
   Hydrometers, Volume Meters, Floats, Digital Inputs, Ferment Heating, Ferment Cooling and Other items, one page each, in that order. Each page lists only the items found
   (no extra lines are added here; a page with none found is skipped: if you have any, they are easy to add in Skynet). Each line has the Display Name, Label and Show columns, a **Belongs To**
   dropdown that moves it to its right page, and its details. Nothing can stay at **Pick one…**: if no choice fits, pick **User
   defined** and type your own words. The Electric Temperature Control page has a **Primary Control** dropdown, as in the Skynet Panel: pick the method it starts with; the others are there at run time with one click.
   A method that is not recommended says why first, with **Use it anyway**. Valves ask their type, **Connection** (TC, NPT or BSP: how the valve is built into your manifold), **Size** and
   **Voltage**. Everything is in [Help 165](165-importer-item-and-widget-pages). An extra one you add has no Interface Port, so it will
   become a **Confirmation Widget**: Skynet asks you to do it by hand and confirm it is done.
   The **Floats** page has a hint: Fly Sparge floats are usually **Normally Closed**, but **Normally Open** can work with a Delay
   (the float's **Pump restart delay** in Skynet Panel). Both are built into Skynet Panel.
   A pulse **flow meter** comes in as a Skynet Flow meter: its pulses per unit come from its Rate Divider, its Units from its Suffix. An
   analog meter (for example a 4-20 mA magnetic flow meter) or a **Volume Sensor** comes in as an Analog input with its own calibrations,
   marked as an Analog flow meter or a Volume sensor when its Units or name say so. A **Button** comes in as a Lighted Button that a tap
   only turns ON; a Process turns it OFF, as in BruControl.
6. **Your vessels.** The vessels found in your BruControl names and Scripts, one row each: rename one, set its **Side**,
   **🗑 Discard** one (last column: it asks first, and **Ctrl+Z** brings it back with its answers) or **➕ Add a vessel**. Tick what each one is **Used for** (BK, HLT, BK and HLT, MLT, All in One or Other: the Setup
   Interview's own list) and how it is **Heated** (Not Heated, Gas or Electric), one tick each; the ticks already set are guesses from
   your names and Scripts. A Heated tick read from a Script (a heater the Script runs, or a message such as "Light Boil Kettle Now")
   says **(from Script)**, and hovering shows the Script line; a vessel the Script tells you to light, with nothing on a Port to heat
   it, says **lit by hand**. A Fermentor (Cold Side) has its own questions later; each numbered one (Ferm1, Ferm2 ...) has its own row, and the Setup Interview's Number of Fermentors starts on them. Its **Volume** is optional; when typed, it is the vessel's **Purported Volume** in the Setup Interview (a fermentor's Size). There is no Height or Diameter here:
   Skynet asks for the size, outlets, valves and fittings when it builds each vessel in the Setup Interview, and the guesses the
   Importer made about them still go in the file. **Accept ▶** goes on.
7. **Boards and Tabs:** everything else that comes in:

- your **Interfaces** (BruControl boards), each with its Interface ID and how many items it has. An Interface with **no
  items (0)** is **not** imported, unless you tick its **Import** box; then it **will** be imported;
- the **Look (theme)**: the Skynet Theme that most closely matches the theme set in BruControl (for Office 2019, **Skynet
  Office Black**). BruControl themes do not work in browsers, so Skynet has its own small set of Skynet Themes, and you can
  build your own User Theme. A new Skynet Theme for a Tab (old Workspace) can be chosen at any time;
- your **Tabs** (BruControl workspaces), each with its Tab ID. Tab backgrounds are left out for now. Tabs with items **will**
  be imported. A Tab with no items has a box: it **must** be ticked to be imported; left unticked, it is **not** imported, and
  neither are its Placeholders. A Tab with no items and no Placeholders is a good one to leave out;
- your **Globals** are **only listed** for now, on the summary (each Global with its Tab). They are not imported, they get no
  Placeholder, and nothing is asked about them: Globals will be dealt with in a later step. The file keeps, for each Global, whether it
  was Shown or Hidden, whether you could type into it, how many Scripts use it, and a suggested Skynet name (`gblV_HLT_Temp` becomes
  `gV_HLT_Temp`), ready for that step;
- your **pumps** become Skynet **Pump Devices** with the Skynet pump drawing (the Pump Standard, with the same 8 IPs as every pump:
  Inlet on the Right Middle and Outlet on the Top Right to start), so any pump can be swapped in later; your **heating controls** keep their settings (BruControl's Target becomes the Setpoint, Kp, Ki, Kd ...; a script's `target` is written `.setpoint`, and an old
  `.target` line still works) and their temperature probe, so a
  click on that probe opens its SetPoint; anything BruControl marked as not user controlled does nothing when clicked;
- your **Graphs (Charts)**: each BruControl Graph (Chart) becomes a Skynet **Graph Widget** ([Help 159](159-graph-widget)) with the same span,
  refresh, grid lines, colors and channels, and each item it draws is sent to the database so its line fills;
- the **items on a board port** (BruControl elements that have an Interface and a Port). For now only these come in;
- your **Widgets** (Timers, Alarms, Toggle Switches, Scripts), from the Widget pages; a pump BruControl ran by a temperature control
  is one **Cool / Warm Pump** (Device Type ID CPMP, [Help 164](164-cool-warm-pump));
- a **Placeholder** for every other item on a Tab (an Inspector, a Counter port ...). It is a grey box
  with ⬚ and the BruControl name, at the same place and size as in BruControl, so you can see what is still to come. A hidden
  item's Placeholder stays hidden.
- each item's **Layer Order** (BruControl's Z Order, [Help 114](114-universal-properties)): the first item in each BruControl Workspace
  is on top (Layer Order 1), the next is 2, and so on, so items that overlap are drawn the way BruControl drew them.

- your **pictures and sounds**: their paths are imported, and **the files stay where they were**, so BruControl continues to
  work normally. BruControl had a Browse box, so they may be in any folder. To see them in the Panel, add their folder (for
  example `C:\BruControl\Media`) in **Settings > Media folders**. A file that is not on this computer is listed; its path
  is kept anyway.

The list of new names and the notes for the report are at the bottom.

## Connect your brewery

**Not asked for now.** After the **Skynet** page, **Next ▶** goes straight to **Export the Schema file**: the file is exported right
after it. The first guesses of what is connected to what still ride in the file as they are. The page below comes back in a
later step.

### The Build Tab pages

Each Tab you are importing gets its own **Build Tab page**, one at a time, in the order the Tabs were in BruControl (for example
MD, then ME). A Tab you left unticked has no page. **◀ Previous Tab** and **Next Tab ▶** move between them. Each page has:

- **Before you build: the choices on a Build Tab**: what the Edit layout bar does, row by row, and
  **❓ Show every Build Tab choice and its hover help**, a pop-up with each choice and the hover help it shows in the Panel.
- **Build your manifold as it really is**: add the parts you turn or move by hand: **Manual Valve ➕**, **Elbows, Tees ...** joined with
  **▬ Pipe** or **〰 Hose**, **Draw QD hose**, and manual pumps (they become Confirmation Widgets, [Help 162](162-confirmation-widgets)).
- **🔨 Open the Build Tab for** that Tab: the **Skynet Panel's own Build Tab**, on that Tab, in its own window. It is the same Panel
  you build with every day. Only two things are different: **no board is connected**, and **Processes are greyed out** (your Scripts
  become Processes in a later Importer step).

Close the window when you are done: your work is kept in `Brewing\Import\build`, and it comes into your Schema when you save it on
the last page. If you import a different file, the Build Tabs start again from that file. Your Vessels and each Tab's items will be
placed for you once the Vessel Templates are built (the Vessel Device Builder, a later step).

BruControl only knew your valves and pumps as buttons; it never knew which vessel they sit on or what they are joined to. This
page asks **what is connected to what** (OakBarn Brewery, 2026-11-07), one piece at a time, "like the knee bone is connected to the leg
bone". The page shows a few lines of the old song (*Dem Bones*) and the brewery version, with **▶ Play the song** (Skynet's own
song, *Skynet - Outlet to Valve*, made by OakBarn Brewery; it never plays by itself, and the button turns into **■ Stop**) and
**▶ Hear it** beside the old song's lines (OakBarn Brewery's own clip of them in a comic voice).

- **Your vessels.** Guessed from your names and Scripts (HLT, Mash Tun, Boil Kettle, Fermentor). Rename, remove or add one.
  The **Hot Side** vessels are joined here; a **Fermentor** (Cold Side) has its own questions.
- **Build your vessels**, one at a time: **which template matches your vessel the best?** Every Skynet vessel format is shown
  as its picture (the Panel's own Vessel Templates); click the one that looks most like your vessel. The first pick is a guess
  from the name. **Save, next vessel ▶** goes on to the next one. Your vessel then looks like that template on the picture
  screen, and the answer is saved with it, so its Vessel Device can be built from it.
- **What is connected to what.** Each **chain** starts at a vessel opening (or a pump or valve), then says what that piece is
  **connected to**, then what *that* is connected to, until it reaches an **end**: a vessel opening, **Tap Water**, a
  **Drain**, a **Quick Disconnect (QD)** or **Not connected**. A QD also asks **Male or Female** and **Open or Shut-off**; a
  **Supply Manifold** asks which one. Each connection asks **by Pipe** or **by Hose** (Pipe is the guess, Hose for a QD).
  After a pump, the next piece leaves from its **Out**.
- **The first guesses** come from your names (a vessel's outlet to its own valve, then its own pump, for example *HLT Center
  Bottom Outlet > M_HLT PV2 > M_HLT Pump In*; a whirlpool pump back into the Boil Kettle) and, on a BruControl Tab with a
  background picture, from a valve that sits right next to a pump. Each one is marked **guess** until you click **✓**.
- **Not joined yet** lists every pump and valve no answer uses. A missing answer leaves it loose, never a wrong pipe.
- **A picture as a guide.** Pick the background picture you had on a BruControl Tab, or **📷 Use a photo or drawing** of your
  brewery (it stays on this computer); the picture's back is always black. Drag each vessel, pump and valve onto its place,
  then **click one** (it gets a yellow border) **and then another**, and a line joins them. A **blue** line is a **Pipe** (with its
  fittings), a **yellow** line is a **Hose**: **right-click** a line to change it. **Click** a line to pick it and press **Delete** to
  remove it (a line in the middle of a chain splits the chain in two). The picture is only a guide: it is not saved and nothing reads it.
  **🖼 Open the picture screen** shows it as large as the window. The vessels look like Skynet vessels, the pumps like pumps and
  the valves like valves. A Pipe runs only across, up and down, or at 45 degrees; a Hose hangs in a curve. Pieces joined by Pipe
  are stacked in a column under their vessel, a Hose moves over a column, with room to grab each line. It starts with twice as
  many columns as vessels: the left most vessel in the first column, the right most in the last, the others spaced between.
  **Set** moves the left most vessel one column right and the right most one column left, leaving a column between all the
  vessels; **↺ Start** puts every piece back where it started.
- **The list on its own screen.** **Next ▶ (the list)** on the picture screen shows **What is connected to what** as large as the
  window; its **◀ Back (the picture)** goes straight back to the picture, so you can move quickly between the two. **Next ▶**
  there returns to this page at the Fermentors (**📋 Open the list screen** opens it from the page; **Esc** closes either screen).
- **One vessel at a time.** The list has a button for each Hot Side vessel, **Other chains** (chains that reach no vessel) and
  **All**. **Save, next vessel ▶** marks the vessel done (✓) and shows the next one; every answer is kept as you go.
- **How each piece is joined:** **Vertical pipe** (the next piece is under it), **Pipe to the left**, **Pipe to the right** (the
  next piece is beside it) or **Hose**. A pipe to the left or right asks for its fitting: **with an Elbow**, or **with a Tee**, which
  puts a real Tee in the line: the pipe runs into the Tee, the Tee goes on down to the next piece, and its third opening starts
  a **branch** (its own chain, under it). **⊤ Tee** adds a Tee after any piece the same way. Back to an Elbow takes the Tee out
  again, unless its branch is joined to something. Until you drag a piece, the picture follows these answers.
- **Ask an AI about my picture (your choice).** The Importer itself never uses an AI. **🤖 Copy the question and open it**
  copies a ready-made question (it lists your own vessel, pump and valve names) and opens the free AI site you pick (Claude,
  ChatGPT or Gemini). Add your picture there and paste the question. Copy the AI's answer back into the box and click **Read
  the AI answer**: each line it can read becomes a connection marked **from the AI, check it**; a line it cannot read is listed,
  never guessed. Your picture goes to that AI company under your own account, not to Skynet.
- **Fermentors** are asked, not pictured (they are usually in another room): how it is cooled (glycol coil, jacket, chamber,
  wrap or not cooled) and warmed, which valves feed and return the glycol, which pumps cool and warm it, and its probe and
  pressure sensor. Each starts with a guess from the names and Script notes (for example *"FV 2 // feed glycol"*).

The answers are saved in the Schema file. The pipes and hoses themselves are drawn when the Vessels are built (a later Import
step).

## Export the Schema file

After the **Skynet** page, **Next ▶** opens this page. **Export the Schema file** saves what the Importer made as one Skynet Schema file (`.json`) in the **Import folder**:
`C:\Brewing\Import` when the panel is in `C:\Brewing\BrewPanel`. Type the Schema's name (spaces become `_`) and click
**💾 Export the file**. The file is named `<Name>_YYYY-MM-DDTHHMMSS.json`, so an older one is never written over. The same file is also saved as `import.json`, always the latest one: the Setup Interview's 📥 Interfaces from the Importer's file opens it by itself.
**Launch Skynet** (the Skynet icon, in the top bar on every page, so no export is needed just to look) starts the Skynet Panel in your default browser, the same as its shortcut, so you can open the file there. The Export page has a second **Launch Skynet** button beside **Next**. Either one also closes the Importer; your answers are kept for next time.

The file holds the Schema (Interfaces, Tabs, the items on a board port and the Placeholders) and the import report. It is
marked a **first draft**: the import is being built one step at a time, and Processes are not in it yet. The page says what
happens next: your Interfaces and Elements are used to set up a Brewery with the Skynet Processes for a Standard Brew Day; your own
Workspaces and Scripts are saved in the file, untouched, and later go into their own sandbox Schema; Graphs (Charts) come in as Graph Widgets on their Tab.

**Your Elements and Scripts come along as they were.** The file also holds every BruControl Element (each with the Skynet name it
now has, or Placeholder, Global or left out) and every BruControl Script, word for word, with its name, Auto Start, User
Control, the Process Widget that starts it and the names it uses. They are **not** Skynet Processes yet, so opening the file adds
none of them as a Process; turning them into Processes is a later step.

**Your vessels.** The file also lists the vessels it sees (`vessels`), for the Setup Interview: on the Ports, each heater (an element, a gas burner or a RIMS) with the heaters named like it or running on the same probe (Big Mac Hysteresis and Old Big Mac Duty Cycle are one vessel), its probes, its Igniter and its Contactor; and the vessels only your Scripts name in a numbered vessel menu ("1 = Radiator, 2 = Big Mac, 3 = Brewzilla ..."), which have nothing on a Port. An item named **Old ...** is marked **Retired**; a vessel is Retired only when all its heaters are. The Save page lists the vessels found.

**Your pictures and sounds come in their own file.** Beside the Schema file the Importer saves `<Name>_YYYY-MM-DDTHHMMSS_media.json`
(and `import_media.json`, always the latest). It holds a copy of every picture and sound your Elements use, read from where BruControl
keeps them (the Background pictures and the Sound files; your files are never moved or changed), each under the name the Schema
uses (`Images\User\<name>`, `sounds\User\<name>`). A file that was not on the computer is listed in it. BruControl's own stock
pictures (Valve, Pump, Fan ...) are not copied: each shows its Skynet backup picture, and a Skynet Device or Widget is the better pick.

Then, in the **Skynet Panel**, open **Schema.json** and click **Open a Schema file** (Help 44). A pop-up asks whether to import
the pictures and sounds that came with it (they are copied; yours stay where they are).

## Installing the Importer

The Importer is part of the Skynet Windows Setup .exe (one Setup, not a second one). Run it on the computer that has BruControl:
the Importer must be on the same computer as BruControl. The Setup asks **"Will you import a BruControl configuration on this computer?"** Under the question it says: "If you are a BruControl Brewer and want to import a BruControl .brucfg Configuration File, answer Yes. If you are not a BruControl Brewer, answer No." Yes adds the **Skynet BruControl
Importer** shortcut to your Desktop, the Start menu and the Import folder (`C:\Brewing\Import`); No leaves it out, and you can run Setup again to add it later. On an update, the answer you gave last time is the default. If you answered Yes, the last Setup page has two tick boxes, **Start the Skynet Brain and open the Skynet Panel now** and **Start the BruControl
Importer now** (ticked, so the Importer opens when you click Finish): only one can be ticked, so only one program starts. Setup never clears the Importer's answers: use **Restart Fresh**
in the Importer. The Skynet Setup
always makes the Import folder, as BeerSmith or other programs may save their files there too.

## Next steps (being built)

The import is built one step at a time with OakBarn Brewery: next come the other BruControl items (each Placeholder becomes the right
Skynet Device, Widget or Template, with a few plain questions; for each Vessel these include its **other openings**: Not there,
Open, or Plugged with a Thermowell, End Cap or Heating Element, where a plugged opening shows no IP), then Processes, with a report of every change.
How the older import code did each part is in `docs/BruControl_Old_Import_Method.md`.
