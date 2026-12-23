# Future Use: No Hardware Yet

Some outputs are wired only part of the way: a relay is on the board and has its Port, but the heater, pump or valve it will switch is
not installed yet. Mark such an output **Future Use: No Hardware Yet** (Skynet Rule 6.55).

## What it does

- The Device **keeps its Port**, so nothing else is put on it.
- Skynet **never turns it on**: not a click on its Tab, not a Process, not a Fermentor Control, not voice or MQTT.
- On its Tab it is **greyed**, with the words **Future Use** on it. A click on it says why it does not turn on.
- A **Process** that reaches a line that would turn it on **stops** with one plain message naming it, the same as any other error
  stop (you can Resume or Skip). It never skips the line by itself, so a wait for a temperature or a transfer never runs with nothing
  moving.
- **Start Brew Day** gives **one warning** when a Process uses a Future Use Device. Brew Day still starts.
- A **Fermentor Control** with its heater marked runs **Cool only**; with its cooler marked it runs **Heat only**; with both marked
  it stays **Off**. Untick the mark and it heats and cools again.

## Where to set it

- In the Device's **Properties**: the **Future Use: No Hardware Yet** tick, under its State. Every output Device has it.
- In the **Wiring Table** (☰ Menu > Wiring Table): the **Future Use: No Hardware Yet** column lists every Future Use Port in one
  place. Untick it there once the hardware is wired, then **💾 Save**.
- In the **Importer**: the **Review** page has the same tick on each output. A ticked item still shows on its own page,
  where its **Primary Control** reads **Future Use**, and its partner on the same probe shows the side it runs on (Cool only or Heat
  only).

Only outputs can be marked: a probe or an input is read, never turned on.
