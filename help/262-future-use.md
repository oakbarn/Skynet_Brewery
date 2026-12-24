# Tick if not wired yet

Some Devices are wired only part of the way. A relay may be on the board with its Port, but the heater, pump or valve it will switch
is not installed yet. A probe, float switch, flow meter or hydrometer may be set up in Skynet before it is fitted. Tick such a Device
**Tick if not wired yet** (Skynet Rule 6.55). Every Device on a Port has the tick, outputs and inputs alike.

## What it does

- The Device **keeps its Port**, so nothing else is put on it.
- On its Tab it is **greyed**, with the words **Not wired yet** on it.
- **An output** (a heater, pump, valve, relay): Skynet **never turns it on**: not a click on its Tab, not a Process, not a Fermentor
  Control, not voice or MQTT. A click on it says why it does not turn on.
- **An input** (a probe, float or other switch, flow meter, scale, hydrometer): Skynet **takes no reading from it**, so an unwired
  probe never shows a wrong temperature. Anything that controls by it (a heating method, a Fermentor Control) has no reading, so it
  stays Off.
- A **Process** that reaches a line that would turn a marked output on, or read a marked input, **stops** with one plain message
  naming it, the same as any other error stop (you can Resume or Skip). It never skips the line by itself, so a wait for a temperature
  or a transfer never runs with nothing moving.
- **Start Brew Day** gives **one warning** when a Process uses a marked Device. Brew Day still starts.
- A **Fermentor Control** with its heater marked runs **Cool only**; with its cooler marked it runs **Heat only**; with both marked,
  or its probe marked, it stays **Off**. Untick the mark and it heats and cools again.

## Where to set it

- In the Device's **Properties**: the **Tick if not wired yet** tick, under its State.
- In the **Wiring Table** (☰ Menu > Wiring Table): the **Tick if not wired yet** column lists every marked Port in one place. Untick
  it there once the hardware is wired, then **💾 Save**.
- In the **Importer**: the **Review** page has the same tick on every row. A ticked output still shows on its own page, where its
  **Primary Control** reads **Not wired yet**, and its partner on the same probe shows the side it runs on (Cool only or Heat only).
