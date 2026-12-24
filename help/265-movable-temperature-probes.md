# Movable Temperature Probes

A **Movable** probe sits in a hollow thermowell tube, so you can take it out and move it to another place during a brew. For
example, one probe can read the **Mash Tun** until the mash is finished, the **Sparge Arm** during the sparge, and the **Plate
Chiller** outlet while you chill (Skynet Rule 6.58).

It is still **one probe on one Port**. Skynet only knows where it is because you tell it.

**You are responsible for making sure a probe can be moved, and that it is safe to move it.**

## The limits

- At most **2** probes can be Movable.
- A probe in an **HLT** is never Movable. The HLT is never finished with its probe.
- A Mash Tun probe is free to move once the mash is finished, and a Boil Kettle probe once the boil, whirlpool and chilling in the
  kettle are done.

## Setting it up

1. Open the probe's **Properties** and switch on **Movable**.
2. Press the ⬢ beside **Places** and write the places it can go. The **Home Place** (Place 1) is where it normally is.
3. For each place, you can pick:
   - **Heats or cools by it there**: the Heating Element, Hysteresis, PID or Fermentor that uses this probe in that place.
   - **Brew Day asks for the move**: the Brew Day step where Skynet asks you to move it there.
4. **Where it is now** shows where Skynet thinks the probe is. Change it when you move the probe by hand.

In the **Setup Interview**, tick **Movable** beside a vessel's **4. Probe Type** or **11C. Sparge Probe**. The probe is then built Movable,
with that vessel (or its Sparge Return) as its Home Place. Add its other places in its Properties afterwards.

## Safety: Off while the probe is somewhere else

Anything that heats or cools by a Movable probe works **only while the probe is in its place**. Something not picked for any place
uses the Home Place. Anywhere else, Skynet gives it no reading, so it stays **Off**, however it is turned On: a button, a Process or a voice
command. It works again as soon as the probe is back.

A high temperature cutoff of its own is still wise on any heater. Skynet can't feel where the probe really is.

## On Brew Day

When the Brew Day reaches a step you picked, a pop-up and the Process Alarms ask:

> Move the probe Mash Probe from Mash Tun to Sparge Arm.

It also names what stays Off until the probe is back. Press **Moved** when it is in place, or **Not moved** to leave it where it was.
The Brew Day waits for you.

## In a Process

`move_probe Mash_Probe, "Plate Chiller"` asks for the same move at any point of a Process, and waits. Nothing is asked when the probe
is already there.
