# Manual to Motorized

When a Manual Valve on your brewery is now a Motorized valve, **Devices page > 🔁 Manual to Motorized…** (or **☰ Menu > Devices >
Manual to Motorized**) switches it, and as many others as you like, in one table. Your Brew Day then turns those valves by itself
instead of asking you to turn them by hand. Only an Admin can do it, and not while Edit layout is open.

## The table

Every Manual Valve of the Schema has a row. A Hose Bib is not on the list.

| Column | What it is |
|---|---|
| **Tab** and **Label** | Where the valve is and what it is called on the Tab |
| **Manual Valve** | What the valve is now, such as Butterfly, front elbow |
| **Motorized** | Tick each valve that is now Motorized. The Tick Box in the heading ticks every valve |
| **Motorized valve** | The picture it gets. It starts on the same view and kind of valve |
| **Interface** | The board the valve is wired to. ➕ Add new Interface… adds a board |
| **Open Port** | The Port that opens the valve |
| **Close Port** | **None: one Port**, or the Port that closes it |
| **Name** | The name it will get (its Suggested Name, with the Port in it) |

## One Port or two

- **One Port (Close Port None):** the valve opens when its Port is On and closes when it is Off. A reverse polarity valve wired through
  a relay with NC and NO contacts is one of these too: the relay swaps the two wires.
- **Two Ports (a Close Port picked):** a valve with its own Open circuit and Close circuit. Skynet turns the Open Port On to open it and
  the Close Port On to close it, never both at once (Dual Throw). Its run time and the delay between the two are in its Properties.

## Same spot, same size, same pipes

The Motorized valve takes the Manual Valve's place: the same spot, the same size box, Tab, Label and Layer. A valve on a vessel stays
in proportion to the vessel, and the valves on a manifold stay the same size. Each pipe or hose end stays on the same end of the valve.

A Manual Ball Valve on a front elbow starts on the Motorized **Butterfly, front elbow** picture: it is the only Motorized front
elbow picture with the same two pipe spots. You can pick another picture in the row.

## The Brew Day picks it up

**💾 Save** asks for the Schema's name first. A Schema that came from a sample is always saved as a new Schema of your own, so the
sample stays as it is.

Then every Process, Manifold Set, Transfer row and Brew Process job that named the Manual Valve names the Motorized one. On the Brew
Day:

- a Process line that opens or closes it turns it by itself, with no pop-up to turn it by hand;
- the Manifold Set check no longer marks it "✋ by hand";
- a timed fill no longer waits the seconds for you to open a hand valve.

## Some now, some later

Untick a valve and it stays Manual. The Brew Day still asks for it by hand, just as before, and a Manifold Set can have both kinds.
Come back to the table when the next valve is changed.

## A valve nothing names

A Manual Valve that no Manifold Set, Transfer row or Process names is left the way you turned it. Once Motorized, nothing would open
it, so its row shows a warning. Add it to its Manifold Sets first: open its Properties in Edit layout and use **🧩 Manifold Sets…**.

## One valve at a time

In Edit layout, a Manual Valve's Properties have **🔁 Make it Motorized** for one valve, and a Motorized valve's have **🔁 Make it
Manual** for a valve that stops working on a Brew Day ([Valve Standard](131-valve-standard)).
