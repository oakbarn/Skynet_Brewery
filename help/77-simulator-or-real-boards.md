# Simulator or Real boards

One press switches the **whole panel**, every Interface at once, between the **Simulator** and the **Real boards**. It is for testing: try a whole brew day with nothing real switched, then switch back.

## Where the switch is (Admins)

- The round button beside **☰ Menu** on the Tabs bar: **🔌 Real** (green) while the real boards are used, **🧪 Simulator** (yellow stripes) in Simulator mode. Press it to switch.
- **☰ Menu > 🧪 Switch to Simulator** (only while the Real boards are used; in Simulator mode the 🧪 Simulator balloon switches back).
- The same button beside the **Interfaces (boards)** heading on the **Devices** page, so you can switch while you work on your boards.

All of them do the same. **Not while brewing:** while a Flow, Sub or Repeat Process runs (a Looper runs all the time and does not count), Switch to Simulator is grayed and says which Processes run; stop them first, or wait until the Brew Day ends. Switching back to the Real boards always works. The panel asks first. Every Process stops and every output turns off before the switch, so nothing a pretend brew turned on is ever sent to a real board. A yellow striped **SIMULATION** bar shows for everyone while it is on.

An Interface whose Connection is **Simulator** (like the pretend Mega a Skynet Schema Template makes when there is no real board) stays pretend even on Real boards. Change its Connection with **⚙ Change** on the Devices page once the board is wired (Help: [Interfaces](76-interfaces)).

## A new Schema starts in the Simulator

A **new Schema** (made from scratch, as a copy, from an Equipment Profile, or by **🔨 Save and Build all**) and an **imported** one (Open a Schema file) put the whole panel in the Simulator when it is loaded, so nothing real is switched by mistake. Its boards can wait for the Skynet firmware: a Brew Day runs in the Simulator without it.

- **The first step of every Brew Day** asks, in one blue pop-up, while the panel is in the Simulator: **🔌 Start in Real mode** or **🧪 Stay in Simulation**. Start in Real mode switches the panel to the Real boards the usual way (every Process stops, every output turns off), then the Brew Day starts again from its first step on the real boards. On the Real boards the Brew Day goes straight on with no pop-up.
- **Once a Schema has been switched to the Real boards** (by that pop-up or by 🔌 Real), it stays as you leave it, also after a restart.

## What the Simulator does

- **Timers** run as now, faster if you set a Speed, and **+1 min**, **Skip to next event** and **Auto skip** work as before (Help: [Simulation mode](20-simulation)).
- **Waits on a reading are pretended reached.** A Process line that waits on a reading, for example `wait Temp_HLT.value >= 152` or a wait for the boil to start, moves on by itself after **60 clock seconds**, as if the reading got there. The Process output says so: *Simulation: the wait on line 12 is pretended reached after 60 s*.
  - The time is set in **Simulator bar > ⚙ Settings > Pretend readings are reached ... after (clock seconds)**. At a Speed of 10×, 60 clock seconds go by in 6 real seconds.
  - **Skip to next event** and **Auto skip** count it as an event, so they jump straight to it.
  - Switch **Pretend readings are reached** off to wait for the simulator's own pretend heating instead.
  - Readings are temperatures, analog inputs (level, pressure, pH), scales and flow meters. A wait on a **button** or a **switch** is never pretended: press it as on brew day.
