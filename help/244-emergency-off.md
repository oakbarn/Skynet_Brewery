# Emergency Off

The **Emergency Off** button is the red mushroom button on the yellow plate at the **top right of every page**. It looks like the one on a real machine.

**One click** shuts the brewery down at once. There is no pop-up.

**Rest the mouse on it for 2 seconds** and a big Emergency Off button, 400 pixels wide, pops up under it, so it is easy to hit. One click on the big one does exactly the same. It goes away when the mouse leaves it, or with Esc.

**Always there.** While a dialog is open, Emergency Off and the Sound icon stay on top of it, in the same place, and work the same. The rest of the Menu Bar waits behind the dialog.

## What it does

In this order:

1. **Every Process stops**, the same as **Stop all**.
2. **The heaters go off**: every Heating Element is turned Off, and every Duty Cycle, Hysteresis, PID and Deadband is turned off.
3. **The pumps go off**, and any motor stops.
4. **Every other output goes off**: PWM and analog outputs go to 0, and Switches go Off.
5. **The valves close.** They close last, so a pump never runs against a closed valve.

**Manual valves** are turned by hand, so they stay as they are. Timers, Alarms and sounds are left alone. The Console says how many things it switched.

A Fermentor Control is turned Off with the heaters, so it can't turn its heating or cooling back on.

## Choose what it stops

A fermentation can keep running in the background while you brew. You pick what Emergency Off stops ahead of time, so there is nothing to read in an emergency. It is still one click. Set it in **☰ Menu > Default settings > Emergency Off**. Admins set it, and each Schema keeps its own.

- **Everything** (the start, and the recommended choice): everything stops, as above.
- **Hot Side only**: the Hot Side stops. The fermentation keeps running: the fermentors, their Fermentor Controls and their heating and cooling, glycol chillers, and everything on a Fermentor Tab. Anything else is Hot Side, so it stops.
- **By the List**: every item is on a list with a tick. Only the ticked items stop. Every item starts ticked, and so does an item you add later. Picking By the List shows a red warning once, because anything you untick keeps running, even in an emergency.

A Process keeps running only when everything it switches keeps running too, and it starts no Process that stops. A Process that switches both a Hot Side item and a fermentation item stops. With By the List, a Process stops unless you untick it as well.

## Good to know

- Brewers and admins can press it. A view only account can't switch anything.
- To brew again, turn things back On and start your Process again. Nothing comes back On by itself.
- **Stop (all off)** in the samples is a Process you can change. **Emergency Off** is built into Skynet and always does what Default settings says.
