# Transfer Profile: timed fills by seconds per gallon

Skynet fills a vessel with the volume a Recipe asks for by **time**. Every path the liquid can take has a **fill rate**: how many
seconds it takes to move one gallon (US) or one liter (Metric). Skynet runs the flow for **rate x volume**, then turns it off.

The paths and their rates are the **Transfer Profile**, at the bottom of **☰ Menu > Default settings**. Each Schema keeps its own,
because each Schema has its own vessels, valves and pumps.

## The rows

One row for each path:

- **Name**: what a Process calls it, for example *Tap Water to HLT*. Each name must be different.
- **From**: **Tap Water** (through the manifold) or a Vessel.
- **To**: the Vessel it goes into.
- **Turn on, in order**: the valves, then the pump last. Use **➕ Add…** to add one, ✕ to take one out.
- **Close first**: valves that must be closed so the liquid goes only where it should.
- **Low**: the rate when less than 12 liters (about 3.2 gallons) is moved. Small fills run slower, so they have their own rate.
- **Regular**: the rate when 12 liters or more is moved.

**Fill in rows** adds a row for Tap Water to each Vessel, and for each Vessel to each other Vessel. Rows already there are kept.
Then pick the valves and pumps of each one. The **Three vessels, one pump** sample comes with its rows already set up.

**Current Volume** (above the rows) is what is in each Vessel now. It is typed there, or set by each fill.

## In a Process

    transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume

The volume is in **liters** in a Process (a Recipe value already is). Skynet then:

1. Asks you to confirm what is in the **From** vessel now (not for Tap Water), then in the **To** vessel. Each box starts with its
   Current Volume (0, or what the last transfer left). Check it, change it if it is wrong, and press Done.
2. Closes the **Close first** valves.
3. Turns on the **Turn on** list in order. A Manual valve pops up and waits for Done.
4. **Starts the time** when the last one is on: a motorized valve opens or the pump starts. With a Manual valve last, the time
   starts when you press its Done.
5. Runs for rate x volume. An **Override** stops it early.
6. Turns everything off: the pump first, then the valves.
7. Asks the **Measured Volume**. Measure what is in the vessel and type it. It becomes the vessel's **Current Volume**. A vessel it
   came from loses the same amount.

## The rate learns

After each fill, Skynet works out the real rate: seconds run / volume moved. It keeps the newest 20 for each column.

- The first one is saved as the starting rate.
- After that, it is compared with the saved rate (5 decimals). Off by **0.049** or less: a blue pop-up says the **SPG is good**
  (SPL with Metric) and the saved rate stays.
- Off by more than 0.049: it asks **Save the new rate?** You decide. **Keep the saved rate** if the fill went wrong (a hose
  slipped, the tap was half open).

**No rate yet?** The first fill is a **1 minute calibration** (30 seconds into a vessel of 5 gallons or less, so it does not overfill).
Change both times in **First fill** on the Transfer Profile. Skynet runs it, asks the Measured Volume, saves the rate,
then fills the rest at that rate.

**Each rate is also a gGlobal**, named from its From and To, with ~ for a space and Tap for Tap Water (`gblV_SPG_Tap_HLT_Regular`). The path from the Mash tun to the Boil kettle has
`gblV_SPG_Mash~tun_Boil~kettle_Low` and `gblV_SPG_Mash~tun_Boil~kettle_Regular`. They hold **seconds per gallon**, with 5
decimals, and 0 means no rate yet. A Process can read one, or set it, and the next transfer uses the new rate:

    gblV_SPG_Mash~tun_Boil~kettle_Regular = 9.84

**Flow turned on by hand?** The Override button set to show while water flows also shows while a pump on its Tab is on. With no
Process timing a flow, pressing it turns off the pumps and closes the open Tap Water valves on that Tab.

**Tip:** a water pressure regulator before the valves keeps tap water at the same pressure, so the rate stays the same.

## Reading the Current Volume

`HLT_Vessel.currentVolume` reads or sets what is in a Vessel, in liters. In a message it shows in your Units:

    print "The HLT holds " + HLT_Vessel.currentVolume + " " + skn_rcp_Volume_Units
    HLT_Vessel.currentVolume = 0
