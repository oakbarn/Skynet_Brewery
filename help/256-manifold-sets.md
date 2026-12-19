# Manifold Sets: named valve settings

A **Manifold Set** is a list of valves with a name, each one **Open** or **Close**, in the order they are set. A Process sets the
whole manifold with one line, and the Brain does the rest. Motorized valves move by themselves; Manual valves are set by hand.

## Where

**☰ Menu > Default settings > Manifold Sets**, under the Transfer Profile. Each Schema keeps its own, because each Schema has its
own valves. Press **Save** at the top when you are done.

## A Set

- **Name**: what a Process calls it, for example *HLT to Mash tun*. Each name must be different.
- **➕ Add Valve** (at the top of the Set) adds a valve to the end of the chain.
- Each valve has a row:
  - **The number**: its place in the chain. Click it and type another number to move the valve there; the other valves move up or
    down one, like Layer Order.
  - **The valve**: pick it in the list. Motorized and Manual valves can be mixed in one Set.
  - **Open / Close**: on = Open, off = Close.
  - **Wait for Done** (Manual valves only): on = the chain stops at this valve until you press its Done.
  - **Isolation Valve**: the valve set last, after the check and after the flow starts (the pump on), so nothing flows back or
    drains. With tap water, opening it starts the flow. One per Set: ticking another one moves it there.
  - **✕** takes the valve out.

## In a Process

    set_manifold "HLT to Mash tun"

The valves are set in their order:

1. A **motorized** valve opens or closes by itself.
2. A **Manual** valve with **Wait for Done** shows its own pop-up, and the rest of the chain waits until you press Done.
3. The other **Manual** valves are not asked one at a time. They go on the one blue pop-up at the end, marked ✋.
4. **Every time**, before a pump starts or tap water flows, **one blue pop-up** asks **Is the manifold set correctly?** It lists the
   Set's valves and their positions in order: the ones you set by hand are marked ✋ (every Manual valve in the Set, also the ones
   that already had their own Done), and the Isolation Valve is marked. Set the ✋ valves, check the list, then press **✔ Yes**.
   Done by voice or MQTT is Yes. **✖ No**: a second pop-up asks you to set the valves by hand as listed, and to correct the Manifold
   Set or the Process later (the log notes it). Press **✔ Confirm Manually set: Manifold Ready** and the flow goes on. Or press
   **✎ Fix the Set and run it again**: a bar at the top has **✎ Open the Manifold Set**. Fix the Set, press **Save**, then
   **↻ Run it again**: the fixed Set runs and asks again, so the fix is tested on the brew day. Confirm Manually set is still there.
   **The manifold stays in sight:** this pop-up, and every Brew Day valve or manifold pop-up and bar, opens at the left of the screen,
   so you can see the valves while you check. To move it anywhere else, grab its title line (📋 Brew Day) with the mouse, or a finger, and drag it. Every Brew Day
   pop-up can be dragged the same way; the next one opens in its own place again.
5. The **Isolation Valve** is set last, after the check (in a transfer, after the pump starts).

## Skynet Sets and User Sets

- **Skynet Manifold Sets** are the ones a Skynet Process uses. Their names stay as they are (the Process calls them by name), and they
  have no Delete. Fill in their valves for your brewery, or leave one empty.
- **An empty Skynet Set**: the Process shows a **red pop-up** that the manifold needs to be set. Set the valves by hand and press
  Done; a **blue pop-up** then says the manifold is set. Press Done and the Process goes on.
- **User Manifold Sets** are your own, for your own Processes. **➕ Add Manifold Set** makes a new one; **Copy to a User Set** makes
  one from any Set, to change as you like.

## With the Transfer Profile

A Transfer Profile row can pick a **Manifold Set**: the Set sets the valves and asks its check, then the row's pump turns on, then the
Isolation Valve opens and the time starts. At the end the Isolation Valve closes first, then the pump stops. With no Isolation Valve
and a Manual valve in the path, the time starts the **Seconds to open a hand valve** later (20 to start; under First fill). See
[Transfer Profile](250-transfer-profile). The **Three vessels, one pump** sample comes with a Skynet Set for each of its seven rows. A Schema you saved before Manifold Sets
came gets them once, the first time it loads: each Transfer Profile row with valves gets a Skynet Set of its own name. In the same
way, each Skynet Set that a row picks gets its last motorized Open valve ticked as its Isolation Valve, once.
