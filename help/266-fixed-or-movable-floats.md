# Fixed or Movable Floats

A float (a Float or level switch) is either **Fixed** or **Movable**.

- **Fixed**: the float stays on one vessel. Pick that vessel in its Properties. This is where every float starts.
- **Movable**: you move the float by hand from vessel to vessel, for example a float on a wand that you put in the Mash Tun for the
  sparge. It is on no vessel.

A float built into a vessel (8. Float/Level on the vessel's box in the Setup Interview) is always **Fixed** on that vessel.

**You are responsible for making sure a Movable float is in the right place, and that it is safe.** Skynet can't feel where the float is.

## Setting it up

1. Open the float's **Properties**.
2. In **Fixed or Movable**, pick **Fixed** or **Movable**.
3. For a Fixed float, pick its **Vessel**.

When you use the Importer, its **Floats** page has a **Fixed or Movable** column. It starts on **Fixed**. The vessel
of a Fixed float is picked in the Setup Interview. A Movable float is never offered on a vessel's box: it goes on the Brew House Tab
where the pumps go.

## On Brew Day

Before the fly sparge, Brew Day asks you to put a Movable float in place: the mash tun float in the **Mash Tun**, and the Wort Grant
float in the **Wort Grant**. Brew Day waits until you press **Done**. A Fixed float is already there, so nothing is asked.

## In a Process

`Float_Name.movable` is **true** for a Movable float and **false** for a Fixed one. It is read only: Fixed or Movable is picked in
the float's Properties.

```
if SPARGE_FLOAT.movable == true
  ask "Put the float in the Mash Tun. Press Done when it is in."
endif
```

## Pump restart delay

In a fly sparge, the mash tun float stops the sparge water at once when the Mash Tun is full. When the float is clear again, the
sparge water starts again only after the float's **Pump restart delay**, so the pump does not keep switching on and off.

- Set it in the float's **Properties**: **Pump restart delay (seconds)**. Empty: **30** seconds. The least it can be is **15**.
- It works the same for a Normally Open and a Normally Closed float.
- While the pump waits, the sparge water's Low flow alarm stays quiet.

`Float_Name.restartDelay` is the delay in seconds. It is read only.

See also: Movable Temperature Probes.
