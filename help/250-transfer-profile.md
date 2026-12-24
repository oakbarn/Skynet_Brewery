# Transfer Profile: timed fills by seconds per gallon

Skynet fills a vessel with the volume a Recipe asks for by **time**. Every path the liquid can take has a **fill rate**: how many
seconds it takes to move one gallon (US) or one liter (Metric). Skynet runs the flow for **rate x volume**, then turns it off.

The paths and their rates are the **Transfer Profile**, at the bottom of **☰ Menu > Default settings**. Each Schema keeps its own,
because each Schema has its own vessels, valves and pumps.

## The rows

One row for each path:

- **Name**: what a Process calls it, for example *Tap Water to HLT*. Each name must be different.
- **From**: **Tap Water** (through the manifold), **RO Water** (an RO or distilled water line on the manifold) or a Vessel. A Recipe whose Target water is not Tap Water fills from the **RO Water** rows at Set Waters; with no such row it asks you to fill by hand (see [Recipe tab](99-recipe-tab)).
- **To**: the Vessel it goes into.
- **Turn on, in order**: the valves, then the pump last. Use **➕ Add…** to add one, ✕ to take one out.
- **Close first**: valves that must be closed so the liquid goes only where it should.
- **Manifold Set**: pick one and the Set sets the valves and asks if the manifold is set correctly (see
  [Manifold Sets](256-manifold-sets)); then **Then turn on, in order** turns on the pump, then the Set's **Isolation Valve** opens.
  Close first is not used then. **None**: the row's own lists.
- **Low**: when less than 12 liters (about 3.2 gallons) is moved, the Regular rate times the **Low factor** (0.85 to start, one for
  the Schema, set with First fill). It is shown, not typed. Each Low fill measured is counted, to test the factor.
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
   starts when you press its Done. With a Manifold Set: the time starts when its **Isolation Valve** gets its open signal, and stops
   when it gets its close signal. A Set with **no Isolation Valve** but a **Manual valve** in the path waits the **Seconds to open a
   hand valve** (20 to start, under First fill; 0 = no wait) after the check and the pump, then the time starts.
5. Runs for rate x volume. An **Override** stops it early. **Motorized valves take time to move:** while one opens it lets only part
   of the flow through, and after its close signal it keeps passing some until it is fully closed. Its **Flow Time Factor** is how many
   seconds of full flow that travel equals (3 to start; a 6 second valve passes about half). With no pump (Tap Water), the flow lost
   while opening and the flow gained while closing even out. When a pump is on the list, the pump stops the flow first, so the fill
   runs the slowest valve's Flow Time Factor longer, and the rate is learned from the full-flow time.
6. Turns everything off: the Isolation Valve first, then the pump, then the valves.
7. Asks the **Measured Volume**. Measure what is in the vessel and type it. It becomes the vessel's **Current Volume**. A vessel it
   came from loses the same amount.

## The rate learns

After each fill, Skynet works out the real rate: seconds run / volume moved. It keeps the newest 20 for each column.

- The first one is saved as the starting rate.
- After that, it is compared with the saved rate (5 decimals). Off by **0.049** or less: a blue pop-up says the **SPG is good**
  (SPL with Metric) and the saved rate stays.
- Off by more than 0.049: it asks **Save the new rate?** You decide. **Keep the saved rate** if the fill went wrong (a hose
  slipped, the tap was half open).

Each of these asks (the volumes, the rate) also turns On the **Brew Day** Alarm, with your pictures and sound: an Alarm with
**Shows the Process alarms** on. Answer in the pop-up; that turns the Alarm Off. For the blue SPG is good, tapping the Alarm Off is
Done too. See [Alarm Widget](107-alarm-widget).

**No rate yet?** The first fill is a **1 minute calibration** (30 seconds into a vessel of 5 gallons or less, so it does not overfill).
Change both times in **First fill** on the Transfer Profile. Skynet runs it, asks the Measured Volume, saves the rate,
then fills the rest at that rate.

**Each rate is also a gGlobal**, named from its From and To, with ~ for a space and Tap for Tap Water (`gV_SPG_Tap_HLT`). The path from the Mash tun to the Boil kettle has
`gV_SPG_Mash~tun_Boil~kettle`, its Regular rate. It holds **seconds per gallon**, with 5
decimals, and 0 means no rate yet. A Process can read it, or set it, and the next transfer uses the new rate:

    gV_SPG_Mash~tun_Boil~kettle = 9.84

**Flow turned on by hand?** The Override button set to show while water flows also shows while a pump on its Tab is on. With no
Process timing a flow, pressing it turns off the pumps and closes the open Tap Water valves on that Tab.

**Tip:** a water pressure regulator before the valves keeps tap water at the same pressure, so the rate stays the same.

## Reading the Current Volume

`HLT_Vessel.volume` reads or sets what is in a Vessel now, in liters. In a message it shows in your Units:

    print "The HLT holds " + HLT_Vessel.volume + " " + skn_rcp_Volume_Units
    HLT_Vessel.volume = 0

Two more are read only, also in liters: `HLT_Vessel.capacity` is its **Stated Vol** (what it is sold as), and
`HLT_Vessel.calcMax` is its **Calc Vol**, worked out from its Diameter and Height (the most it can hold, for cleaning).

## Setting up the rates and filling from the Water Tab {#setting-up-the-rates}

The **SPG_Calibrate** Process (in the 3 Vessel 1 Pump sample) sets up every rate in order: first **Tap Water into each vessel**,
then **each vessel to the others**. It asks you to empty the vessels first, fills each one to half its Stated Vol, and moves all
a vessel holds to the next one. Each path with no rate yet starts with the First fill; you type the Measured Volume after each.

The **Water Tab** has a **Fill** button for each vessel (**Fill Hot liquor tank**, **Fill Mash tun**, **Fill Boil kettle**). It asks
how much water, in your Units, then runs the same transfer from Tap Water: the volumes are confirmed, the flow is timed by its rate,
and the Measured Volume is asked after. The amount you type is kept in `gV_Fill_Volume`.

Under the Fill buttons is the **Vessel to Vessel** grid: each row is the vessel the liquid comes From, each column the vessel it goes
To, with one button for each pair that has a Transfer Profile row (**Hot liquor tank to Mash tun** ...). With the Water Tab only, a
button asks **how many minutes**, then runs that row for that long (`transfer_time`): the manifold is set and checked, the pump runs,
then it is all turned off. No volumes are asked and no rate is learned. With the SPG Tab too, it asks **how much** instead and the
rate sets the time, like a Fill button. Each button's **Override** is in one spot under the grid; only the one of the transfer that
is running shows.

With **No Water Tab** picked on the Setup Interview, every `transfer` of a Process (the Brew Day's too) asks **how many minutes** it should
run, with the minutes you typed last time for that row filled in, and runs that long, as `transfer_time` does: no volumes are asked and no
rate is learned.

One exception: when the vessel being filled was **measured just before** a timed transfer (you typed its volume in the last 15
minutes), Skynet asks its volume again after it, in an empty box. Type what you measure and Skynet learns the flow rate from the time
and the two measured volumes; leave it empty and nothing is learned. An estimate never teaches the rate.

Right of the grid, each vessel with an electric element has a **Heat** button (**Heat Hot liquor tank** ...). It asks the time of day
to start (24 hour, hh:mm:ss) and the temperature, in your Units. At that time (tomorrow if it has already passed today) it sets the
element to that temperature and turns it on, so the water is hot when you get up. Its Override under the buttons starts it now. The
element stays on until you or a Process turn it off.

## Water Tab and SPG Tab {#water-and-spg-tabs}

Both are optional. Pick them in the Setup Interview (the **Water** page of the Manifold step) or later on **☰ Menu > Water and SPG
Tabs**: **Water Tab**, or **Water Tab and SPG Tab** (the SPG Tab only comes with the Water Tab), then **Make the Tabs**. In the open
Schema this:

- adds the Transfer Profile rows that are missing: Tap Water to each vessel, and each vessel to each other one. Pick each row's
  valves and pumps after, on Default settings > Transfer Profile;
- puts on the **Water Tab** a **Fill** button for each vessel, with its **Override** beside it (it shows only while the water flows),
  under them the **Vessel to Vessel** grid, and a **Heat** button for each electric vessel;
- with SPG, puts on the **SPG Tab** each path's rate, `gV_SPG_Tap_HLT`, `gV_SPG_HLT_Mash~tun` ..., in seconds per gallon (0 = no
  rate yet). A click on one sets it by hand; the next transfer of that path uses it. The **SPG Calibrate** button runs the calibration
  above for your own vessels.

Only what is not there yet is added, so pressing it again does no harm. A Process is never written over: Processes are shared by
every Schema, so when another Schema has one of the same name with other words, the new one is named with _2.
