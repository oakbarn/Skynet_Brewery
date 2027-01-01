# Brew Process

The **Standard Skynet Brew Process** walks a brewer through a whole brew day, step by step, without writing any code. Press **☰ Menu** and pick **Brew Process**.

A brew day is a list of premade **major steps**, done in this order. The list can grow or shrink in later versions of Skynet.

| # | Major step | What it does |
|---|---|---|
| 1 | **PreBrew** | Load or check the Recipe, all pumps off and every valve closed, walk the brewery, lock the Equipment Profile. The same in every Schema. |
| 2 | **Heat Strike** | Fill the Hot Liquor Tank (the kettle on a 2 Vessel, the vessel on a 1 Vessel) and heat the strike water to the Recipe's strike temperature. |
| 3 | **Strike** | Strike water into the mash tun, then the grain (dough in). |
| 4 | **Mash** | Every mash step of the Recipe (up to its temperature, then its time), the mash out and the sparge. |
| 5 | **Boil** | Up to the boil, then the Boil timer runs for the Recipe's boil time. The Recipe's hop alerts run on the Boil timer. |
| 6 | **Whirlpool and Chill** | Start the whirlpool, chill while it spins (with a hop stand when the Recipe has Whirlpool hops), then let the trub settle. **Skipped to start.** |
| 7 | **Chill** | Chill the wort to the pitching temperature (with a hop stand when the Recipe has Whirlpool hops, see below). |
| 8 | **Transfer to Fermentor** | Move the wort into the fermentor, take a gravity reading, aerate, pitch the yeast and put the airlock on. Then the fermentor's own Fermentation Schedule starts. |
| 9 | **Clean** | Rinse, clean and rinse the brewery, then open the valves and drains to dry. The last step of the Hot Side. |

There is no Ferment step. Fermenting can last weeks, so each fermentor runs its own Fermentation Schedule on its own, and you can brew again while it runs (see below).

**Every Recipe Level, one Process:** Heat Strike, Strike, Mash, Boil and the chill steps read the Recipe and take the way that fits it, so a brewer can grow from a kit to All Grain with the same Brew Process:

| Recipe | Heat Strike | Strike | Mash | Boil and Chill |
|---|---|---|---|---|
| **No Boil** ticked on the Recipe (a No Boil kit, a Mead, a Ginger Beer, a Root Beer, any Recipe) | The Sanitize step: the water picked on the Recipe (boiled for its minutes and cooled, or RO, bottled, boiled ahead, tap water with a Campden tablet and then boiled, or your own words) | Stir in the kit (or the honey) | Passed | Passed |
| **1 Can Kit** and **2 Extract** | Pre heat the water in the kettle (about 70 °C / 158 °F) | Heat off, stir in the extract | Passed | As usual |
| **3 Partial Grain** | Heat the steep water to the first mash step temperature | The grain bag in to steep | Steep for the first mash step time, grain out, then stir in the extract | As usual |
| **4 All Grain** | As usual | As usual | As usual | As usual |

PreBrew, Transfer to Fermentor and Clean are the same for every Level.

**A No Boil Brew Day, step by step:** the water is heated to the mixing temperature (the Recipe Interview's Heat to, else 140 °F / 60 °C), because the malt mixes much easier in hotter water; while it heats, stand a liquid malt can or jug in hot tap water to soften it (dry malt extract just waits). Stir in the kit and any sugar the Recipe has, then your own Recipe Steps. The mix cools to 130 °F (55 °C) before it goes into the fermentor, unless water is in the fermentor first. Then top off the fermentor with the rest of the sanitized water, shake air in at the pitch temperature, wash your hands, open the yeast pack with sanitized scissors, and fill the sanitized airlock with sanitized water or vodka.

**Whirlpool and Chill** and **Chill** do the same job, so a brew day uses one of them. To whirlpool, pick **Skynet_Whirlpool_and_Chill** for Whirlpool and Chill and **(skip this step)** for Chill.

**The Hop Stands (both chill steps):** when the Recipe has Whirlpool (aroma) hops, the chill stops at each of the three **Hop Stands** that has hops, highest first: **High**, **Middle** and **Low**. At each one it turns the cooling water off, has you add that stand's hops and holds for its time, then turns the cooling water back on. Then it chills to the pitching temperature. Each Whirlpool hop picks its stand on the Recipe's Hops tab, with the stand's temperature and time (no Defaults: the Recipe, or its Boil Profile). A stand with no temperature or time is not stopped at. See [The three Hop Stands](35-mash-and-boil-profiles#the-three-hop-stands).

**Hop Infuser:** a Whirlpool hop marked **Hop Rocket** on the Recipe's Hops tab goes in the Hop Infuser instead of the kettle. The chill opens the **Hop Infuser valve** (or asks you to put the infuser in line), runs the wort through it, and takes it out of line when the chill is done.

Any step can be set to **(skip this step)** in its dropdown. A skipped step is greyed out and makes no Process.

Each major step has its own **minor steps** (the `step "..."` lines you see on the Processes screen while it runs, like **House cleaning: pumps off, valves closed**).

**Recipe Steps:** a Recipe can add its own extra steps to any major step, at its start or its end, or with minutes left in the boil (☰ Menu > Recipe > Recipe Steps, or the Recipe Interview's last page). Each Skynet Process Template has a `recipe_steps` line at its start and its end that shows them, one at a time, on the **Brew Day** Alarm (any Alarm with **Shows the Process alarms** on); tap it Off when each is done. With none, nothing shows. The standard steps never change.

## Process Templates

Each major step uses one **Process Template**:

- **Skynet Process Templates** come with Skynet (`Skynet_PreBrew`, `Skynet_Mash` ...). Nobody can change or delete them.
- **User Process Templates** are your own. Pick **➕ Add new User Process Template…** in a step's dropdown: it starts as a copy of the Template picked now, and you change the copy. **✏ Edit** changes one later, **🗑 Delete** removes it (the step goes back to the Skynet one).

**👁 View** shows any Template.

Some steps have a Skynet Template for each kind of brewery: `Skynet_Heat_Strike_1_Vessel`, `Skynet_Strike_1_Vessel` and `Skynet_Mash_1_Vessel` for one vessel with a grain basket, the `_2_Vessel` ones for a kettle and a mash tun, and the plain Skynet ones for 3 vessels. A new Schema from a Skynet Template picks the right ones (Help 157).

## Which Device does each job

Below the steps, the panel asks only for the jobs the picked Templates use: the Hot Liquor Tank heater and probe, the mash heater, probe, pump and timer, the boil heater, probe and timer, the whirlpool pump, the chiller pump, cooling water and wort probe, the Hop Infuser valve, the pump to the fermentor, the fermentor control and probe, and the cleaning pump. Each list holds only the Devices and Widgets that fit (a probe list shows only temperature probes, a pump list only pumps).

**🎯 Click it on the Tab** next to a job goes to the Tab, lights up the items that fit that job and greys the rest: click the one that does the job, and you come back here with it picked (press **💾 Save** to keep it). **Cancel** or **Esc** changes nothing. The list is the backup.

Leave a job on **(none: Skynet asks you to do it by hand)** and the Brew Day shows a pop-up for it instead, for example "Turn the Hot Liquor Tank heat on and set it to 163.2°F. Press Done when it is on."

## Build and start

1. Pick the Templates and the Devices, then press **💾 Save**.
2. Press **🔨 Build the Brew Day** (Admins). It makes one Flow Process for each step used, numbered in order over those steps: **Brew_1_PreBrew**, **Brew_2_Heat_Strike** ... **Brew_8_Clean**. Each one starts the next when it ends. Building again replaces them, and the old ones are kept as `.bak`. A Brew_ Process the new list no longer has (a step you skipped, or one whose number moved) goes to the bin. Build again after you change a pick or a Template. When the Schema has none yet, it also puts a **Hop Alerts** Alarm (the hop alerts show in it), a **Brew Day** Alarm (the `ask` lines and Recipe Steps show in it) and an **Override** button that shows only while a Process waits on the Brew Day's Tab, so nothing on Brew Day needs a pop-up. See [Override button](96-override-button) and [Recipe tab](99-recipe-tab).
3. Press **▶ Start Brew Day** (operators and Admins), or start **Brew_1_PreBrew** on the Processes screen.

A new Recipe needs no new build: the Processes read the Recipe when they run.

## Recipe values

Templates read the Recipe through names that start with **`skn_rcp_`**. They are read only in a Process (change them in the Recipe). Behind the scenes a Process works in metric, so a temperature is in °C, a volume in liters and a weight in kilograms, whatever Units says: `{{HLT_Heater}}.setpoint = skn_rcp_Strike_Temp` is right in US too. In a message (text joined with `+` in an `ask`, `print` or `show`, or a `print` of the value alone) the number shows in your Units (☰ Menu > Settings > Units), so `"Heat to " + skn_rcp_Strike_Temp + skn_rcp_Temp_Units` reads **Heat to 165.2°F** in US. A number added to one in a formula is in °C (`skn_rcp_Boil_Start_Temp + 5` is 5 °C hotter). Recipe items in their own unit (a hop's oz or g, Irish Moss or Yeast Nutrient in grams, a yeast's Packs) are never turned: they are only for you to read.

| Name | What it is |
|---|---|
| `skn_rcp_Loaded` | true when a Recipe is loaded |
| `skn_rcp_Name`, `skn_rcp_Yeast_Name` | the Recipe and its yeast |
| `skn_rcp_Batch_Volume`, `skn_rcp_Boil_Volume` | into the fermentor, and at the start of the boil |
| `skn_rcp_Total_Grain_Weight` | all the grain together |
| `skn_rcp_Strike_Temp`, `skn_rcp_Strike_Volume` | the strike water |
| `skn_rcp_Mash_Steps` | how many mash steps |
| `skn_rcp_Mash_Step_1_Name`, `_Temp`, `_Time` | each mash step (1, 2, 3 ...; Time is hh:mm:ss) |
| `skn_rcp_Mash_Out_Temp`, `skn_rcp_Sparge_Temp` | mash out (0 = none) and sparge water |
| `skn_rcp_Boil_Time`, `skn_rcp_Boil_Start_Temp` | the boil (hh:mm:ss), and the temperature it counts as boiling |
| `skn_rcp_Whirlpool_Minutes` | how long the whirlpool runs (0 = none) |
| `skn_rcp_Hop_Stand` | true when there are Whirlpool hops in a Hop Stand with its temperature and time |
| `skn_rcp_Hop_Stand_High`, `skn_rcp_Hop_Stand_High_Temp`, `skn_rcp_Hop_Stand_High_Minutes` (and `_Middle_`, `_Low_`) | true when that Hop Stand has Whirlpool hops; where the chill stops for them and how long it holds |
| `skn_rcp_Hop_Infuser` | true when a Whirlpool hop goes through the Hop Infuser (Hop Rocket) |
| `skn_rcp_Mash_Hops`, `skn_rcp_First_Wort_Hops`, `skn_rcp_Whirlpool_Hops`, `skn_rcp_Dry_Hops` | those hops as one line of text for a message, for example "1 oz Cascade, 0.5 oz Citra" (empty when none). Each hop keeps its own unit. The boil hops get Skynet's hop alerts (`start_hop_alerts`) |
| `skn_rcp_Ferment_Temp` | fermentation and pitching temperature |
| `skn_rcp_Temp_Units`, `skn_rcp_Volume_Units`, `skn_rcp_Weight_Units` | °F or °C, gal or L, lb or kg: the words of your Units, for messages |

While no Recipe is loaded, the values come from the **☰ Menu > Default** tab: its Mash Profile and Boil Profile. The strike temperature is worked out from the first mash step (water to grain ratio 1.5 qt/lb or 3.1 L/kg, grain at 68 °F or 20 °C). PreBrew always asks for a Recipe first.

## No Recipe Found

On a Brew Day, there is ALWAYS a Recipe, from the simplest to the most complex. Even a Can Extract Kit has some details that need to be set.

So PreBrew starts with `ask_recipe`. With a Recipe loaded it goes straight on. With none, the **No Recipe Found** pop-up shows on every screen. Pick one in its dropdown, then **Open ▶**:

- **Saved Recipe**: pick it from the Recipe library. It opens at once, and the Brew Day goes on.
- **No Boil Kit** (a Level 1 Recipe with No Boil ticked), **Extract Can Kit**, **Extract Partial Grain and Hops**, **BIAB (Brew in a Bag)**, **All In One Brewer**, **All Grain** or **All Grain (own Grain Mill)**: a NEW Recipe at that Level opens on the Recipe tab. Fill it in (or IMPORT a recipe file there) and press **Save**. A bar at the top says the Brew Day is waiting; once the Recipe is saved, it goes on.

The dropdown starts on your **Brewer Type** (☰ Menu > Default settings). You can make the Recipe well before Brew Day on ☰ Menu > Recipe, and save it to the Recipe library to use again.

## New Brew Day

To brew again from the start, press **New Brew Day** on the Brew House Tab (beside **Start Brew Day** and **Stop (all off)**). It works any time, even in the middle of a brew day.

The **New Brew Day** pop-up starts on **Keep:** and the name of the Recipe now open. Pick it to brew that Recipe again, or pick **Saved Recipe** or a NEW Recipe, the same choices as No Recipe Found. Then **Open ▶**.

Then the brew day running now stops, everything goes off (pumps, valves, heaters), the timers, alarms and hop alerts are cleared, and so are the numbers on the Reporting Tab (they went to the database at their step). The Brew Day starts again at step 1 with that Recipe.

**✕** (or a click on **New Brew Day** again) closes it: no new Brew Day, nothing changes, the brew day goes on.

The Recipe, the Schema and your settings are never changed by it. It is the sample Process **BrewDay_New**, so you can change it.

A Schema you already have with a **Start Brew Day** button gets **New Brew Day** by itself, once, when Skynet starts or the Schema is loaded: the button goes beside **Stop (all off)** (move it on the Build Tab if you like), and **BrewDay_New** is made from your own **BrewDay_Stop**. If you delete the button, it is not put back.

The Brew Process screen shows every value as it is now.

## Testing: Restart Step and Restart Process

While the **Testing** switch on the Tab is On and a Process is running, a bar at the bottom of the screen has two buttons:

- **↻ Restart Step**: the running Process starts again at the start of the step it is on (for example Mash Step 1), with the values it has now.
- **↻ Restart Process**: the running Process stops and starts over from its first line.

The bar names the Process, its step and the line where that step's Section starts, for example **BrewDay_Flow: Fill_HLT (line 67)**. It goes when the Testing switch is Off.

A Section is a line with a name in square brackets, such as `[Fill_HLT]`. `goto "Fill_HLT"` goes there, and **Go To** in the Process Editor finds it. The Brew Day steps have plain names (Check_Recipe, Fill_HLT, Hot_Break, Transfer_To_Fermenter ...). A Brew Day you already have gets these names once, unless you renamed a Section yourself.

## The Brew House step panel

On the 3 Vessel sample's **Brew House** Tab, the left side follows the brew day from top to bottom:

- **Step text** (wgt_TXT_Step~Text~Top_BH): what to do now, in a tall box.
- **Next** (wgt_TXT_Step~Next_BH): the question on a green bar, for example **Grain Added?**, with the round **Advance** lamp beside it. Tap the lamp when it is done.
- **Name of Brew** (wgt_TXT_Brew_BH): the name of the Recipe, set when the Brew Day starts.
- **Step text bottom** (wgt_TXT_Step~Text~BTM_BH): more instructions under it. Its Visible is Off while the Step timer runs, until a Process turns it on (`wgt_TXT_Step~Text~BTM_BH.visible = true`).
- The **Step timer** (its title says what the brew is doing, for example **Filling the HLT**), the **Start Brew Day**, **Stop (all off)**, **New Brew Day** and **Testing** row, then the **Brew day** timer.

How it shows what to do:

- Most of the time the Step text is white on black.
- While the Brew Day waits on a timer, or fills or transfers by time, the Step text turns blue and says what it is waiting on, for example **Waiting on Mashing Step 1. Click Override to advance early.** The blue **Override** button shows under the Step timer. When the wait is over, the Step text gets its colors and words back. A wait on a temperature looks the same, with **Advance without waiting**.
- The Next bar is **green** with a green lamp when you can take your time, **red** with a red lamp when it needs doing fairly quickly (for example **Hot Break?**), and **blue** with no lamp while it waits on a timer.
- The Step timer shows only while it runs.

It is all lines in the **BrewDay_Flow** Process (`.backcolor`, `.forecolor`, `.visible`), so you can change any of it. A Lamp only Lighted Button takes its color from its Fore color: `wgt_SW_Advance_BH.forecolor = "Green"`.

The alarms and the water items are on the right side of the Tab.

### The step panel on a brewery the Setup Interview built

A brewery the Setup Interview built (any Brewer Type: One Pot, Two Pot, Three Pot, Multi Pot, All in One or BIAB) gets the same panel down the left of its Brew House when **🔨 Build the Brew Day** runs and that Tab has none yet. If something is already on the left, the panel goes under it, so nothing is covered.

- **Start Brew Day** runs **Brew_Day_Start**: it starts the **Brew day** timer and the first Brew Day Process, and stays on until the last one ends.
- **Stop (all off)** runs **Brew_Day_Stop**: the Brew Day stops, and the pumps, heaters, valves, hop alerts, timers and Alarms go off.
- **New Brew Day** runs **Brew_Day_New**: it asks to keep this Recipe or pick another, turns everything off, then starts again at step 1.
- The **Next** bar shows which step of the Brew Day is running (for example **Step 5 of 8: Boil**), the **Step text** shows each step's name, and **Name of Brew** shows the Recipe name once it is checked.
- The **Step timer** is the Mash timer and the Boil timer when no timer is picked for those jobs, so the hop alerts run on it.
- The Alarms go on the right side of the Tab, and the blue **Override** goes under the Step timer.

Nothing in it waits on a probe, so a brewery with nothing Skynet controls runs the same way, with a pop-up for each thing to do by hand. Skynet makes the three Processes again each time the Brew Day is built. If you change one and take out its line "Made by Skynet for the Brew Day panel", yours is kept.

A Schema you already have gets the new names once, when Skynet starts or the Schema is loaded, and every Process follows them. If its Brew House is still laid out the way Skynet shipped it, it also gets the new layout and the two new text boxes; anything you moved stays where you put it. Brew Day Processes you never changed get the new ones; ones you changed are left alone.

## The standard Brew Day steps

The 3 Vessel sample's Brew Day follows the standard Brew Day steps:

1. **Check Recipe**: a Brew Day always has a Recipe.
2. **Set Waters** and **Fill HLT**: the strike and sparge water. With a Target water that is not Tap Water, the water is built at Set Waters and the tap water fill is skipped.
3. **Heat Strike Start**: a pop-up asks when to heat the strike water. Press **Done** to heat now, or type a time of day (24 hour, 05:30:00 is 5:30 AM) to fill the night before and heat in the morning. The Step text turns blue while it waits; **Override** starts heating now. Only an electric heater can wait like this.
4. **Start Brew Day**: tap the lamp when you are there and ready to brew. The **Brew day** timer starts here.
5. **Heat Strike Water**: it goes on at once when the water is already hot.
6. Strike water to the mash tun, **Add Grain**, **Vorlauf**, then the mash steps. The HLT stays at the strike temperature until the grain is in (more water may be needed), then heats the sparge water while the mash runs.
7. The runnings, the sparge and the boil. With 45 minutes left in the boil the Sanitize reminder comes (see Brew Day Reminders on the Recipe tab Help), and with about 15 minutes left it says to sanitize the chiller and have the sanitized fermentor ready.
8. Whirlpool and chill, the transfer to the fermentor, the OG, aerate, pitch the yeast, then **Airlock** (an airlock or a blow off tube).
9. **Clean** and **Rinse**: the last step of the Hot Side.

**Extract and Partial Grain** (Recipe Levels 1 to 3) skip the strike, the mash, the runnings and the sparge. The boil water goes straight into the kettle, you tap the lamp to start the Brew day timer, and a **Partial Grain** steeps its grain in a bag at the first mash step temperature for its time (a plain Extract skips the steep). Then the kettle heats near a boil, the heat goes off while you stir the extract in, and the boil goes on as always.

**All in One** (the Brewzilla 3, BrewZilla Gen 4, All in One and DigiBoil BIAB samples, one Brew Day for every make: its words, switches, pump, outlets and grain holder come from the vessel's own settings): there is no strike transfer and no wort transfer, and no second Vorlauf because the pump recirculates the mash. Fill it with all the water and mix it, then move everything but the strike water to the pot where you heat the sparge water: an All in One's sparge water is always heated somewhere else. Once the mash has begun, it asks you to start heating that sparge water. Then come the Airlock and Clean, as on the 3 Vessel.

### No Sparge

When the Recipe's **Sparge Type** is **No sparge**, all the water goes in at the strike, so the Brew Day skips the sparge and the second runnings. Everything else runs as before.

- On the 3 Vessel samples: the HLT is filled with the strike water only (and the Manifold push water), its heat goes off once the strike water is in the mash tun, and the first runnings go straight on to the boil.
- On the All in One samples: no sparge water is heated, and the grain is only lifted and drained.
- If the kettle comes up short of the PreBoil Volume, top it off with water. The Recipe tab says how much (see **No Sparge Fill** on the Recipe tab Help).

### Push the Manifold

After the last runnings, a little water from the HLT pushes the wort left in the Manifold into the Boil Kettle. This happens with every Sparge Type. How much water is **Manifold Push Water** on Default settings (1 L, about 0.26 gal, to start; 0 = no push), and the HLT is filled with it too.

It runs on the Transfer Profile row named **Push the Manifold**. On a 3 Vessel 2 Pump Manifold, that row sends the HLT water through the pump the wort ran on, so the pump and its pipes are cleared too. Skynet's Pre-Made 3 vessel Manifolds get this row and its Manifold Set by themselves. With no such row, the Mash Template asks you to do it by hand.

A 2 vessel Manifold has no HLT, so its Pre-Made Manifold has three optional ticks, and you can tick any of them: **Tap Water before the pump** (Tap Water comes in at the far end of the wort pipe and the pump pushes it into the Boil Kettle), **Hot water from another pot** (such as a DigiBoil pumped in) and **A drain at the lowest point** (the wort left in the pipe runs into a pitcher). With more than one ticked, Brew Day asks which one to use, or you can skip the push. A 3 vessel Pre-Made Manifold can have the drain too; with an HLT the HLT always pushes, and the drain is for cleaning. In a Process the push is the command `push_manifold`.

### Low Oxygen

**Low Oxygen** is a tick on a mash Recipe (All Grain, BIAB and All in One; never an Extract or a No Boil Recipe). A new Recipe starts ticked when you ticked Low Oxygen in the Setup Interview, and on the Sparge Method you picked there. Brew Day then adds words to its own steps: the lid on and your oxygen scavenger (such as sodium metabisulfite) at the strike, underlet (the strike water in from below) or a gentle stir under the surface at the dough-in, the hose end under the wort in the runnings, and a slow lift of the bag, basket or malt pipe. Nothing else changes.

### Your vessels by their job

A Brew Day names each vessel by its job and a number, so the same steps fit your brewery:

| Name | What it is |
|---|---|
| `skn_HLT_1` | your first vessel whose General Type is HLT (`skn_HLT_2` the second ...) |
| `skn_Mash~Tun_1` | your first Mash Tun |
| `skn_Brew~Kettle_1` | your first Brew Kettle |
| `skn_All_In_One` | true when one vessel is an All in One. An All in One is all three: `skn_HLT_1`, `skn_Mash~Tun_1` and `skn_Brew~Kettle_1` |

Each one has:

| | |
|---|---|
| `.heat` | how it is heated: Electric, Gas Integrated, Gas Electronic, Gas Pilot, Gas Hand Lit, Manual (it heats itself and you set it by hand, like a Brewzilla), or None |
| `.control` | Skynet (its heater is on an Interface Port), Manual (you heat it), or None |
| `.label` | its Label on the Tab |
| `.temp` | its temperature probe's reading, or NULL when it has none |
| `.setpoint`, `.heater` | set its heater: `skn_HLT_1.setpoint = skn_rcp_Strike_Temp`, then `skn_HLT_1.heater = on`. When nothing on a Port heats it, a pop-up asks you, by its own name: "Set the temperature on your Grainfather to 152.1 °F." A Brewzilla or DigiBoil names its own buttons. |
| `.pump` | an All in One's own pump, by hand |

The 3 Vessel Brew Day uses them: before a gas burner is turned on, a **Hand Lit** burner asks you to have the lighter ready and a **Pilot** asks you to check the pilot is lit. With no probe in a vessel, a pop-up asks you to click when it is at the temperature.

### Fly sparge

When the Recipe's **Sparge Type** is **Fly**, the **Mash** Brew Process Template fly sparges instead of a batch sparge. Pick the jobs you have on the Brew Process screen:

| Job | What it is |
|---|---|
| `Sparge_Pump` | the pump or valve that lets the sparge water from the Hot Liquor Tank into the mash tun |
| `Sparge_Float` | the float in the mash tun: made when the water over the grain is high enough |
| `Wort_Pump` | the pump that moves the wort to the boil kettle |
| `Grant_Float` | the float in the Wort Grant: made when there is wort in the Grant |
| `Wort_Flow` | a flow meter on the wort going to the boil kettle |
| `Sparge_Flow` | a flow meter on the sparge water going into the mash tun |

- **With a float:** the sparge water runs while the mash tun float is not made and stops when it is. With a Wort Grant float, the wort pump runs only while there is wort in the Grant, so it never runs dry.
- **2 pump way (no float):** both pumps run; set the flow with the hand valves so the water in goes as fast as the wort out.

Skynet checks every 2 seconds. Press **Override** when the boil kettle has the Recipe's boil volume; both pumps are then turned off.

**With flow meters** (the alarms show on every Alarm with **Shows the Process alarms** switched on; the sparge keeps running while they show):

- **Light the Boil Kettle:** once the wort meter has counted the kettle's **Safe Element Volume** (a quarter of the boil volume when it has none), an Alarm says to turn the kettle heat on, or to light the burner on a gas kettle.
- **Low flow:** after the first minute, a flow slower than half of what fills the boil volume in an hour, for 6 seconds, turns on a Low flow Alarm. It goes by itself when the flow comes back. The sparge water is checked only while its pump or valve is on, and the wort only while its pump runs, so a float stopping them is not a low flow.
- **Stop the lauter:** when the wort meter has counted the Recipe's boil volume, Skynet turns the sparge pump (or valve) and the wort pump off by itself, and an Alarm asks you to close the valves. You can still press **Override** to stop sooner.

Without a wort flow meter Skynet can't tell how much is in the kettle, so the Override is the only stop, as above.

The 3 Vessel sample's own Brew Day still batch sparges.

The hops come from the Recipe as hop alerts, apart from the steps. A Brew Day you already have, still the way Skynet shipped it, gets these steps once when Skynet starts or the Schema is loaded. One you changed is left as it is.

## Which fermentor, and its Status

Each fermentor (a vessel whose Type is Fermentor) has a **Status**. In order: **Owned**, **Dirty**, **Clean**, **Sanitized**, **Ready**, **Filled**, **OG Sample**, **Oxygenated**, **Yeasted**, **Fermenting**, **Secondary**, **FG Sample**, **Lagering** or **Conditioning**, **Serving** (a Unitank only), then back to **Dirty**. Every fermentor starts **Dirty**. A stage your brew doesn't use is skipped.

- **Owned** is a fermentor you have but aren't using now, such as a new one in your equipment. It is never offered for a brew.
- **Ready** means all hoses and valves are checked and any sanitizer is drained, so it is ready for wort. Wort only goes into a Ready fermentor.
- You don't set anything up for this. Skynet moves the Status itself wherever it knows it from the Brew Day and the schedule (Filled onward). **You set Clean, Sanitized and Ready**: Skynet never guesses those.
- **The Status button:** on the Fermentation Tab, under each fermentor's schedule, Skynet puts a button that shows the fermentor and its Status, such as **Fermentor 1: Dirty**. Click it and pick the new Status from the list, or **Keep**. If Skynet thinks there is beer in it and you pick Owned, Clean, Sanitized or Ready, it first asks **Is this fermentor empty?** Yes ends its schedule. So a Status set by mistake can always be put back.
- **At PreBrew, right after the Recipe**, Skynet asks **Which fermentor will this brew use?**, then **Another fermentor?** until you press **That is all** (one brew can fill more than one). Only free fermentors are listed (not Owned, no beer in them), each with its Status. If one you pick is **Dirty**, one warning says to clean it before the boil ends. Clean or Sanitized ones get no warning: you can sanitize while the wort boils.
- At the end of the boil, while the wort whirlpools or chills, the **Fermentor check** holds the Brew Day until **Done**. **Fermentor Ready means the fermentor is Sanitized and empty, with all valves set correctly and the wort supply in place** (it asks **Which fermentor does the wort go into?** then, from the ones you picked at PreBrew, Ready ones first, each with its Status, and not again at the transfer): the fermentor and its Status, clean and sanitized with any sanitizer drained, its valves checked and closed and its lid on, the hose on and clamped, and (only when it has a temperature control) its heating and cooling lines connected and the temperature it starts at. Wort goes only into a Ready fermentor: a Dirty one says to clean it first, then sanitize it. One you already set Ready gets a short confirm. Done sets its Status to **Ready**: you set it, Skynet never assumes it.
- Just before the wort is sent, a short **recheck** always comes: its drain and outlet valves are closed, and the hose is on, clamped and goes to that fermentor. A fermentor not Ready by then gets the whole check there. Only then is it **Filled**, so another brew is never offered it.
- **A Quick Disconnect hose into the fermentor:** when the fermentor's Tab has one, each Fermentor check has one more line for it, for example **Hose_1 (Quick Disconnect hose) is connected to FV 1's fitting QD_1.**, **Hose_1 (Quick Disconnect hose) is inside the top of FV 1.** or **Hose_1 is inside the top of FV 2: put it on FV 1's fitting QD_1.** On a fitting or inside the top are both in place. Move the real hose and press **Done**: Skynet moves its drawing too (onto the fermentor's Quick Disconnect when it has one, else inside its top) and goes on. The transfer then starts its pump with no hose question of its own.
- **Alarms for the fermentors of this brew** (the ones picked at PreBrew). When the strike water (or an Extract brew's water) starts heating, each one that is **Dirty** gets an Alarm: clean it now. With 45 minutes left in the boil, the Sanitize reminder names them, and each one not yet Sanitized or Ready gets an Alarm: sanitize it now (a Dirty one says to clean it first). These Alarms never hold the Brew Day. Your tap on one sets its Status (**Clean**, or **Sanitized**), so you set it, not Skynet.
- The fermentor you pick gets its own copy of the Recipe's Fermentation Schedule (the Recipe's **Ferment** tab), so the next Brew Day can load another Recipe without changing it.
- Its Status follows the wort: **OG Sample** when you take the OG, **Oxygenated** once you aerate, **Yeasted** when you pitch. Then the fermentor's schedule sets **Fermenting**, **Secondary**, **Lagering** or **Conditioning** for each row. **FG Sample** comes before the first Lagering or Conditioning row, or at the end. Then **Dirty** once it is bottled, kegged or (a Unitank) served out, and its temperature control goes Off. Last comes **Clean**: the schedule has ended.
- In a Process: `Fermentor_1.status` reads it, `Fermentor_1.status = "Clean"` sets it. `pick_fermentor` asks which fermentor, and `fermentor_status "OG Sample"` sets the Status of the one picked. `skn_Fermentor` is the fermentor picked. A Schema with no fermentor is not asked.

A Brew Day you already have, still the way Skynet shipped it, gets these lines once when Skynet starts or the Schema is loaded.

## Each fermentor runs its own schedule

Every fermentor has its own Process, **Ferment_Fermentor_1** and so on, made by Skynet. It runs at the same time as the other fermentors and as the next Brew Day.

- **It starts** when the airlock is on (`start_fermentor`). The Hot Side goes on to Clean; the fermentor runs by itself from then on.
- **Each row** of its schedule sets its Status, then its temperature on the fermentor's Fermentor Control, and turns it On. A fermentor with no Fermentor Control gets a reminder instead: **Set Fermentor 1 to 66.2 °F for Primary**, once per row.
- **By the clock:** a row with Days ends when its days are up, and the next row starts. A row with no Days holds until you press its **Override**. Override also ends a row early.
- **The FG** is asked before the first Lagering or Conditioning row, or after the last row.
- **When the last row ends**, the last temperature is held while you bottle or keg. A Unitank (its picture is the Unitank one) is **Serving** instead: you serve from it until it is empty. Then **Dirty** (its control goes Off), the clean, and **Clean**: the schedule has ended.
- **On the Fermentation Tab**, Skynet puts three things for you, once: a display beside each fermentor (the Recipe, the Status, the row it is on, the days left and the next row), an **Override** button under it that moves only that fermentor, and a **Fermentors** Alarm that shows the FG, the bottling, the clean and the reminders. Delete one and it is not put back. Keep the Fermentors Alarm: with no Alarm showing the Process alarms, those questions are skipped.
- **Brew again while it runs:** Brew Day Stop, New Brew Day, a new Recipe and the next Brew Day leave it alone. `all_heaters_off`, `all_pumps_off`, `close_all_valves` and `open_all_valves` leave a fermentor with beer in it alone too: its Fermentor Control, the heater and cooler it switches, and the glycol chiller. The Process log says what was kept. Emergency Off still turns everything off.
- **What goes in on its day:** the schedule asks for each Dry Hop, Secondary hop and fermentor addition of the Recipe (a Primary or Secondary Misc, such as yeast nutrient or finings, and the Recipe's own steps on Ferment), each on the **Fermentors** Alarm with **Done**. A Dry Hop goes in on its day from the Recipe Interview; with no day, so its Days end with the last fermenting row, before a Lagering or Cold Crash row. When its Days are up, you are asked to take it out. They are copied when the fermentor is filled, so the next Recipe does not change them.
- **Diacetyl Rest for lagers:** a Recipe whose yeast Type is **Lager** gets a **Diacetyl Rest** row after its Primary, 2 days at 18 °C (64.4 °F), when its Primary is below 15 °C (59 °F). A lager fermented at 15 °C or warmer is asked once when its schedule starts: **Add a Diacetyl Rest** or **No**. A Ferment tab you set up yourself is kept as it is.
- A Process you changed is never written over.

## Power cuts, backups and the clock

A fermentation runs for days or weeks, so a power cut is likely sometime. Skynet is made so it does not lose your place.

- **Two small backups.** Every 5 minutes the Brain writes one small file with each fermentor's schedule, Status and the date and time, taking turns between two files (**ferment_backup_1.json** and **ferment_backup_2.json** in the data folder). If the power goes off in the middle of writing one, the other one is still whole. Each file has a check number, so a cut-off file is never used.
- **When the power comes back**, the schedules that were running start again by themselves. This is the one exception to "nothing comes back On after a restart": the fermentor's temperature control is turned On again at the row it is in **now**. The time the Brain was off counts. If it was off for 3 days and a row ended during that time, it goes straight on to the next row.
- **A schedule set by hand** (no Fermentor Control) is not asked again for a row you already set.

**The clock.** Everything above trusts the Brain's clock. A Raspberry Pi has no battery clock: it gets the time from the internet when it starts. With no internet (the router is down too), it starts at about the time it was shut down, so the days it was off are lost.

- When the Brain starts, it compares its clock with the date and time in the last backup. A clock that reads **earlier** than the last backup, or more than a year later, is wrong. Then every schedule **holds where it is**, and the Fermentors Alarm asks you to check the date and time. Nothing moves on until you press Done. While it waits, each Fermentor is **held at the temperature of the stage it was in** (the last one saved), so the beer is not left Off. If that stage was not saved, the Fermentor stays Off and the Process log says so.
- **Use this computer's time.** When you open Skynet on a computer or phone whose time is more than 2 minutes away from the Brain's, and a fermentor has beer in it, a pop-up asks **Use this computer's time?** Pick it, and the schedules follow that time. Skynet keeps the difference for itself; it never changes the computer's own clock. Pick **Keep the Brain's time** when the Brain is right.
- **The router comes back** most often within a few minutes, and the Pi then sets its clock from the internet by itself. If you picked Use this computer's time before that, check the time once more after the router is back.
- A Windows or Mac Brain keeps its own time with its battery clock, so this is mostly for a Pi.

## New Process commands

| Command | What it does |
|---|---|
| `ask "Add the grain, then press Done"` | a **Process alarm**: it turns On every Alarm with **Shows the Process alarms** on (the **Brew Day** Alarm), its words as the Alarm's Text, in that Alarm's own look, pictures and sound. The Process waits until the Alarm is tapped Off (or Done or Alarm Off is said). With no such Alarm on a Tab, for now it is skipped: no pop-up, no wait, and the Process console keeps its words. Text codes work (`\b`, `\n` ...). |
| `ask "Set the Run Time (hh:mm:ss)" wgt_TM_Set~Timer_BH` | the same pop-up with a **box for the answer**, filled with what the gGlobal, Value Widget, Time Widget or DateTime Widget holds now; **✔ Done** puts the answer in it (a time as hh:mm:ss, a number, or words), then the Process goes on. It has **both**: the **Brew Day** Alarm comes On too ("Answer it in the pop-up."), and answering turns it Off. |
| `ask_Tab "Set the manifold, then click Done when ready"` | the same ask with **✔ Done**, as a bar on top instead of a pop-up, so the Tab can still be run while it is up (valves, pumps, Override ...). Edit layout waits until Done. Put `show "Brew House"` before it to take every screen to the Tab it is about. |
| `newSec vV_Seconds = wgt_TMR_Boil_BH` | makes the Process variable **vV_Seconds** and puts in it the **seconds** of a Timer, a Time Widget or a time in any format (`01:02:03`, `02:03` is mm:ss, `1h 30m`, `90 s`, `7:30 PM` ...). To keep it in a gGlobal that already exists: `gV_Seconds = vV_Seconds`. To show it: `wgt_TM_Elapsed_BH = vV_Seconds` (a Time Widget shows 90 as 00:01:30). |
| `close_all_valves` | closes every valve on the **Close all valves** list (tap water valves always), then asks **Have you closed all Manual Valves?** and waits for **✔ Done** |
| `open_all_valves` | opens every valve on the **Open all valves** list (never a tap water valve; how things are left after cleaning), then asks **Have you opened all Manual Valves?** and waits for **✔ Done** |
| `all_pumps_off` | turns every pump off |
| `ask_recipe` | with no Recipe loaded, the **No Recipe Found** pop-up (above); the Process waits until a Recipe is opened, IMPORTed or saved. With one loaded, it goes straight on. |
| `pick_recipe` | the **New Brew Day** pop-up (above), even with a Recipe loaded: **Keep** goes on at once; another Recipe goes on once it is opened, IMPORTed or saved. With no Recipe loaded it is **No Recipe Found**. |
| `ask_mode` | the Brew Day's first step: in Simulation mode, one blue pop-up with **🔌 Start in Real mode** (the panel goes to the Real boards and the Brew Day starts again from its top) or **🧪 Stay in Simulation**; on the Real boards it goes straight on. |
| `wait_boil -1` | waits until the Boil Probe is 1 degree (in your Units) under today's boil temperature. See [Boil temperature](238-boil-temperature). |
| `start skn_Boil_Timer` | starts the Skynet Boil Timer from the Recipe's boil time; the hop alerts follow it. See [The Skynet Brew Timers](246-skynet-brew-timers). |
| `all_heaters_off` | turns every heater off: each Heating Element (on any method, so its PID or Hysteresis can't turn it back on), any older PID, Hysteresis, Duty Cycle or Deadband control, and each gas burner (its Solenoid Gas Valve closed, its igniter off). The same heaters as Emergency Off. |
| `open_valve DigiBoil_Spigot` | opens any one valve. A Manual one (a Manual valve, a Manual Valve Widget, a DigiBoil or Brewzilla Spigot) pops up and waits until it is done by hand; a motorized one is switched at once. See [DigiBoil and Brewzilla](158-digiboil-and-brewzilla) |
| `close_valve DigiBoil_Spigot` | closes any one valve, the same way |
| `hop_alert "Hop Stand High"` | sends one hop alert that comes before or after the boil: `"Pre Boil"` (Strike reached), `"Mash"` (the Mash Timer started), `"1st Wort"` (just before the First Run starts), `"Hop Stand High"`, `"Middle"` or `"Low"` (the wort at that stand), `"Fermenter"` (every Fermentor filled). Pre Boil, Mash and 1st Wort are for All Grain only. No Recipe or no such hops: nothing is sent. See [Recipe tab](99-recipe-tab) |

## Close all and Open all valves

Every valve that a Process switches (a **Motorized Valve Controlled By Skynet**, such as a Motorized Ball Valve) has two switches in its Properties:

- **On the Close all valves list** (on to start)
- **On the Open all valves list** (on to start)

Turn one off to leave that valve out. A **tap water valve** is always on the Close all list and never on the Open all list, so tap water can't be left running: its Properties show On Close List on and On Open List off, both greyed out. The last step of **Clean** opens every valve on the Open List (never a tap water valve) so the brewery dries. A **Manual** valve is on neither list, because a Process asks for it by name.

Skynet can't turn a Manual valve, so after closing or opening its list the Process shows **one** reminder, **Have you closed all Manual Valves?** or **Have you opened all Manual Valves?**, and waits for **✔ Done**. A brewery with no Manual valve gets no reminder.

## Writing your own Template

A Template is a Process with a few build lines that are used when the Brew Day is built and never reach the Process:

| Build line | Means |
|---|---|
| `{{HLT_Heater}}` | the Device picked for that job (see the job names below) |
| `@if HLT_Heater` ... `@else` ... `@end` | lines used only when a Device is picked for that job (or, after `@else`, when none is) |
| `@each_mash_step` ... `@end` | the lines once for each possible mash step; `{{n}}` is 1, 2, 3 ... |

Job names: `HLT_Heater`, `HLT_Probe`, `Mash_Heater`, `Mash_Probe`, `Mash_Pump`, `Mash_Timer`, `Sparge_Pump`, `Sparge_Float`, `Wort_Pump`, `Grant_Float`, `Wort_Flow`, `Sparge_Flow`, `Boil_Heater`, `Boil_Probe`, `Boil_Timer`, `Whirlpool_Pump`, `Chill_Pump`, `Chill_Water`, `Hop_Infuser_Valve`, `Wort_Probe`, `Transfer_Pump`, `Clean_Pump`.

A line `//About: ...` near the top is the Template's description on the Brew Process screen.

See [Process language](22-process-language), [Tap water valves](31-tap-water-valves) and [Mash and Boil Profiles](35-mash-and-boil-profiles).

## Older Brew Processes

Before 2026-11-07 the list had **Add Grain** and **Cool**. Add Grain is now **Strike**. Cool is now **Chill** plus **Transfer to Fermentor**. A saved Brew Process changes over by itself: a User Process Template made for Add Grain or Cool moves to Strike or Chill, and when a User Cool Template was picked, Transfer to Fermentor is skipped (that Template already moved the wort). Press **🔨 Build the Brew Day** once to make the new Processes.
