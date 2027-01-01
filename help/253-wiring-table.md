# Wiring Table

The **Wiring Table** sets the Interface and Port of every Device in one place, so a Schema matches the way your brewery is really
wired. Start from a sample (the 3 Vessel 1 Pump sample, for example), open the Wiring Table, and give each Device the board and pin
it is wired to.

## Opening it

- **☰ Menu > Devices > ↳ Wiring Table**
- **Devices page > 🔌 Interfaces > 🧵 Wiring Table…**

Only an Admin can open it, and not while you are building (Edit layout).

## The table

Each row is one Device that is wired to a board. Rest the mouse on a column name for its Hover Help.

| Column | What it shows |
|---|---|
| **Tab** | The Tab the Device is on. |
| **Label** | The Label shown on the Tab. Type a new one here; it can't be blank. |
| **Device Type** | The Device Type, for example DO@Pump. |
| **Interface** | The board this Device is wired to. **➕ Add new Interface…** (the first choice) adds a board. |
| **Port** | The pin on the board it is wired to, from the free ones. A DS18B20 probe has its 1-Wire Index (BM_1wire_1x4) instead. |
| **Voice Command** | The words that run it by voice. Type new ones, or leave it blank for none. Shown when Voice Commands are used. |
| **Name** | The Device name, and its new Name when it changes. |

**Only sample Ports change here.** A sample Schema's board is a pretend one (a Sample Interface, in Simulator): its Ports are only
there to be moved to your real wiring. A Device already on a Port of a **real** board shows its Interface and Port greyed with ⛔: a
real Port is locked once it is saved.

A scale, a stepper motor, an ADS1115 channel and a Heating Element built into a vessel from another one show their Interface and Port
greyed with ⛔: they are set in their own Properties.

## Changing a Port

1. Pick the **Interface**. Moved to another board, the Device keeps its Port when it is free there, or else takes the first free one.
2. Pick the **Port**. The list has every free Port that can do the job, the best ones first, so you can match the wiring you already
   have. Two Devices never share a Port. A Port that is one of a board's few PWM or counter pins, used by a Device that doesn't need
   that, shows a heads-up in its row; Save still works.
3. The row is shaded until you **💾 Save**.

Need another board? Press **➕ Add Interface…** above the table, or pick **➕ Add new Interface…** in a row. The same Add Interface
pop-up as everywhere else opens (see [Interfaces](76-interfaces)); the new board is then in every Interface list.

A DS18B20 probe picks its **1-Wire Index** instead of a pin. Which real probe is which is set on **Devices > 🌡 OneWire Probes**.

## The Name follows the Port and the Label

The Port and the Label are part of a Device name (BM_22_DO@Pump_Pump_BH is the Pump on pin 22 of BM). When you change a row, its Name
starts on the Suggested Skynet Name: the new Name shows in green under the old one, with the **New Name** Tick Box ticked. Untick it to
keep the old Name.

## Label and Voice Command

Type a new **Label** or **Voice Command** right in the row. A Label can't be blank. Each Voice Command must be Unique (capitals and
spaces don't count) and can't be one of Skynet's own; a problem shows in red in the row, and Save waits until it is fixed.

Nothing is renamed until you Save. Then every Process, picture, pipe, Clone and Transfer Profile that used the old Name follows the new
one by itself.

## Problems

A problem shows in red under its row, with ⛔, and Save waits until it is fixed: no Interface or Port picked, or a pin the board keeps
for something else. A warning (a pin that is better kept for PWM, a 3.3 V board) is said once under a row you changed; it does not
stop Save.

## The buttons

At the top right, always in the same order: **💾 Save** saves and stays open, **Undo** goes back to the last Save, **Close** and
**✕** close it (they ask first when something is not saved).

## Save asks for the Schema's name

When you press **💾 Save**, one pop-up asks for the **Name of the Schema** the wiring is saved in. It starts on **💾 Save**, so Enter
saves.

- **A Schema that came from a sample** (the 3 Vessel 1 Pump sample, for example) is never saved over. The name starts as the next free
  one, for example "3 Vessel 1 Pump #2" (a sample loaded twice is "#2" already, so it starts on "#3"); type the name of your brewery. A new Schema with your wiring is made and loaded, and the
  sample's Schema stays just as it was. The new one is your own Schema from then on.
- **Your own Schema** starts on its own name: Save writes the wiring into it. Type another name to make a new Schema with this wiring
  instead; the one you had stays just as it is.
- A name another Schema already has can't be used. A new Schema is loaded at once, so every output is switched off first.
- **Close** or **✕** saves nothing: your changes stay in the table.

A sample itself is never changed: loading a sample always makes a Schema of its own (see [Sample Schemas](83-sample-schemas)).

**Every Schema uses the same Processes.** The Wiring Table's new Names go into them. Loading a sample again later writes the sample's
own Processes back, with the sample's Device names, so Skynet asks first and names the Processes it would write over.

## The Interfaces and Ports list

**📄 Interfaces and Ports (CSV)** downloads a list of every Port in use, one row per Port, with four columns: **Name**, **Label**,
**Interface ID** and **Port**. It is sorted by Interface ID, then by Port number (D2 comes before D10). The file opens in Excel or
any spreadsheet program, and is handy for checking your wires against the board.

- The button is above the Wiring Table, and on the Devices page under it (☰ Menu > Devices > Interfaces and Ports (CSV)).
- From the Wiring Table, the list shows the table as it is now, changes not saved yet included.
- A valve with two Ports (open and close) has a row for each; the second says **(Close)**.
- Each 1-Wire circuit has a row for its data pin, with its probes right after it, for example **D40 (1-Wire 1x2)**.
- An Interface with nothing on it still has one row, marked **(no Ports used)**.
- Two rows with the same Port show a Port used twice. The Wiring Table shows that problem in red.

## Brew Process jobs from your vessels

Each vessel knows what it is: an HLT, a Mash Tun or a Brew Kettle. Once your Devices are wired, press **🍺 Brew Process jobs from
vessels…** above the table. The heater and probe jobs of the Brew Process (☰ Menu > Brew Process) are filled with the Devices built
into the vessel that does each job: the HLT's heater and probe, the Mash Tun's probe, the Brew Kettle's heater and probe.

- When two vessels can do the same job (two HLTs, for example), you are asked once for that job which one the Brew Process uses.
- Before anything changes, a box lists the jobs that change; **Save** sets them.
- When your Brew Day Processes are already built, they are built again with the new Devices. If not, build them on
  **☰ Menu > Brew Process**.
- Save your wiring first: the jobs use the saved Device names.
- A renamed Device: its Brew Process jobs follow the new name, as its Processes do.

The Setup Interview does the same on its Port page: a job two vessels can do starts unpicked, in red, until you pick which one.

Once the Setup Interview's build is saved, it also fills the jobs a vessel can't tell, unless you picked them on the Port page:

- **Pumps**, from your Transfer Profile rows: the pump that empties the Mash Tun recirculates the mash and sends the wort to the
  kettle, the pump on the HLT to Mash Tun row sends the sparge water, and the Brew Kettle's pump whirlpools, chills and transfers.
- **The fly sparge float**, by its name: one with Grant in it is the Wort Grant float; the mash tun float is the only other one, or the
  one that says Sparge, Mash or Tun.
- **The Flow Meters**, by their names: the one that says Sparge is the sparge meter, the one that says Lauter, Wort, Runoff or Kettle
  is the wort meter. A brewery with no Flow Meters gets none.
- **The HERMS probe**, by its name: the only Temperature Probe that says HERMS. With it, the mash is heated by the HLT heater
  following that probe, only while the mash pump runs, and never with the HLT water more than 15 °F (8 °C) over the mash
  temperature. When the mash is done, the HLT heats the sparge water by its own probe again.
- **The HERMS Bath pump**: with an External HERMS (13. on the HLT's box), the HLT's pump. It moves the HLT water through the
  exchanger while the Mash Pump moves the wort, and the HLT heater heats only while both run.
- A job it can't tell stays blank, to pick on **☰ Menu > Brew Process**.

With no Boil or Mash timer picked, the Brew Day uses Skynet's own Boil and Mash Timers, so the boil still shows its time left and
the hop alerts start with it.
