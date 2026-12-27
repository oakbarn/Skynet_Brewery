# Vessel sizing by gallons

Vessels size their own way, **only Vessel Widgets and Vessel Devices**:
for them it takes the place of the usual resize grab points, `.width` and `.height`, and the faint marks.

## Gallons

Every Vessel Widget has a **Gallons** field (**Liters** when its Units are Metric). It is one of the first fields in Vessel Widget
Properties, so a new build from a Template asks for it right after the Label. A Vessel Template starts at **10 gallons**, Skynet and
User Templates alike, and the number can be changed.

**Size follows volume**, the way a real pot grows: twice the gallons is about 1.26 times as wide and as tall.

| Gallons | Size on the Tab (no Master yet) |
| --- | --- |
| 1 | 197 x 237 |
| 5 | 337 x 405 |
| 10 | 424 x 511 |
| 15 | 486 x 584 |
| 20 | 535 x 643 |

## Method: Proportional or Diameter

- **Proportional:** the shape is the Skynet plain vessel, the **One Gallon start** of **197 x 237** pixels. A bigger vessel keeps
  that Width to Height.
- **Diameter:** type its **Diameter** and **Height** (inches, or cm for Metric). It is drawn by its **real size**: they give its
  shape (a vessel as wide as it is tall is drawn square) and how big it is. Advertised gallons can be wrong, so the Gallons you type
  are kept as what it holds but never change the drawing. **Calculated Volume** (read only) shows what a vessel of that Diameter
  and Height really holds.

**Dead space** (what is left in the bottom) and **Safe Element Volume** (the least liquid that covers its Heating Element) are
kept with the vessel too.

## Width, Height and Keep Proportional

Every Vessel has its own **Width** and **Height** under **Label and place** in its Properties, with a **Keep Proportional** Tick Box
(ticked to start). They are the size it is drawn on the Tab, never its real Height, Diameter or volume.

- **Keep Proportional ticked:** type a Width and the Height fills in to keep its shape, or type a Height and the Width fills in.
  The vessel and everything on it (its IPs, fittings, valves, chains, Sparge Return and the Devices on it) get smaller or bigger
  together. A hose from outside bends to stay on; a pipe from outside lets go (a red end: 🔗 Rejoin ends joins it again).
- **Unticked:** Width and Height are free, like any other Device or Widget. The vessel stretches; its IPs keep their places on it
  and its valves and chains stay joined to them.
- Dragging a corner in Edit layout follows the same Tick Box.
- New Gallons or a new Method draw it again at its Tab's scale.

## Not Placed spots: hidden until Show All

A spot that is **Not Placed** (Help: Vessel Widget) is hidden everywhere, even on the 🔨 Build Tab. In Vessel Widget Properties
press **👁 Show All** to list the Not Placed spots, so you can slide one on, and to show faint marks where they would go. Press
**🙈 Hide Not Placed** to hide them again. They are hidden again when the Properties close.
