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
  - **✕** takes the valve out.

## In a Process

    set_manifold "HLT to Mash tun"

The valves are set in their order:

1. A **motorized** valve opens or closes by itself.
2. A **Manual** valve with **Wait for Done** shows its own pop-up, and the rest of the chain waits until you press Done.
3. The other **Manual** valves are not asked one at a time. At the end, **one blue pop-up** lists the Set's valves and their
   positions; the ones you set by hand are marked ✋. Set them, then press the one **Done**. The list shows every Manual valve in the
   Set, also the ones that already had their own Done.

There is no blue pop-up when every Manual valve already had its own Done, or when the Set has only motorized valves.

## Skynet Sets and User Sets

- **Skynet Manifold Sets** are the ones a Skynet Process uses. Their names stay as they are (the Process calls them by name), and they
  have no Delete. Fill in their valves for your brewery, or leave one empty.
- **An empty Skynet Set**: the Process shows a **red pop-up** that the manifold needs to be set. Set the valves by hand and press
  Done; a **blue pop-up** then says the manifold is set. Press Done and the Process goes on.
- **User Manifold Sets** are your own, for your own Processes. **➕ Add Manifold Set** makes a new one; **Copy to a User Set** makes
  one from any Set, to change as you like.

## With the Transfer Profile

A Transfer Profile row can pick a **Manifold Set**: the Set sets the valves, then the row's pump turns on and the time starts. See
[Transfer Profile](250-transfer-profile). The **Three vessels, one pump** sample comes with a Skynet Set for each of its seven rows. A Schema you saved before Manifold Sets
came gets them once, the first time it loads: each Transfer Profile row with valves gets a Skynet Set of its own name.
