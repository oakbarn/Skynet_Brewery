# The Recipe tab

Press **☰ Menu** and pick **Recipe**. This is the Recipe for brew day. Bring it in from BeerSmith, or start a new one and fill it in. There is no limit on how many grains, hops, yeasts or adjuncts it has.

Along the top:

- **IMPORT** brings in a recipe file (below).
- **NEW** clears the Recipe and starts one from the Defaults (☰ Menu > Default).
- **🧭 INTERVIEW** makes the Recipe by asking you about it, one page at a time: every amount, time and temperature. See [Recipe Interview](249-recipe-interview).
- The **Gristmark icon** (a cream G on green, at the top) opens [Gristmark](https://gristmark.com/), a recipe program that runs in the browser. If you installed it from the browser as an app, the link opens it there. Export a recipe from Gristmark as BeerXML, then **IMPORT** it here.
- **Library ...** opens a saved Recipe, saves this one (💾 **Save this Recipe to the library**), or deletes a saved one (🗑). Saved Recipes are on the Brain in `config/recipes`. **Save this Recipe** saves it as it has been fixed, with the date at the end of its name (`Pale Ale 2026:11:25`; saved again on the same date: `Pale Ale 2026:11:25 (2)`). The Actual AAU of every hop is saved as 0, because it needs to be zero if used again. The Recipe you have open keeps its name and its Actual AAUs. After an **IMPORT**, Skynet asks **Save this Recipe?**: Yes saves it the same dated way.
- **Cancel** and **Save**.

## Brew on: the Tab for the Brew

**Brew on** (beside Brew Length) picks the Tab this Recipe is brewed on. It lists the Tabs that have Equipment numbers, with each Tab's Brewhouse Efficiency. The Tab you pick becomes the Tab for the Brew.

A new or imported Recipe starts on the smallest Tab whose **Maximum Brew Length** holds its Brew Length (for example, a 22 gal Recipe goes to the Tab of the big brewery, a 5 gal one to the Brewzilla's Tab). If no Tab has a Maximum Brew Length, or none is big enough, it starts on the Tab with a Mash Tun or an All In One. You can always pick another. When the Brew Day starts, a Recipe bigger than its Brew on Tab's Maximum Brew Length gets one pop-up with two buttons, because every calculation uses both the brewery size and the Recipe: **Import New** opens this Recipe tab and its IMPORT, to pick a different Recipe; **Resize** opens this Recipe tab with a blue **Resize Recipe** pop-up (see below). The Brew Day goes on only once the Recipe fits; if it is still too big, the pop-up comes back.

A new or imported Recipe starts on the Tab whose equipment has a Mash Tun or an All In One, or else the first Tab with Equipment numbers. A Tab that is renamed stays picked.

## Resize the Recipe up or down

**From the Brew Day pop-up:** **Resize** opens one blue **Resize Recipe** pop-up with a **New Brew Length** box (it starts on the Tab's Maximum Brew Length). Type the new Brew Length and press **↔ Resize** (or Enter): the whole Recipe is resized, as below, and saved, and the Brew Day goes on. A number that is too big is said in the same pop-up. **📥 Re Import** opens IMPORT to pick a different Recipe file.

**By hand:** the small **Resize** tick in the **Brew Length** box resizes the whole Recipe to the equipment on this Schema. Tick it, then:

- **Type the Brew Length of the new Recipe** (gallons or liters): every amount goes up or down with it. Grains and other fermentables, hops (the boil hops and the dry hops), Adjuncts, water, yeast and its starter. Yeast in Packs rounds up to whole packs (never below 1); Adjuncts counted in tablets, packs or items go to the nearest half.
- **Pick another Brew on Tab**: the grains and adjuncts change for that Tab's Brewhouse Efficiency (a Tab with a higher Efficiency needs less grain). Extracts and sugars do not change, because they give all their sugar.

The Expected Gravity and the IBU stay the same. The PreBoil Volume keeps the same amount over the Brew Length, because the boil off and losses do not grow with the batch. The Strike and Sparge numbers are worked out again. Check the PreBoil Volume for the new equipment, then press **Save**. **Undo** puts the Recipe back as it was saved. Untick **Resize** to change the Brew Length as a plain number.

The **Expected Gravity** and the gravity points use the **Brewhouse Efficiency of that Tab**. It is the only Efficiency in Skynet: there is no overall default, and a Recipe never keeps one of its own. A new Equipment Profile starts at 72 %, it is copied onto a Tab with the profile, and you change it on the Tab: **⚙ Numbers** on ☰ Menu > Equipment Profile, or Tab Settings ([Equipment Profiles](28-schemas-and-equipment-profiles)). With no Tab picked, grains and adjuncts have no gravity points, and the Expected Gravity stays empty.

## The Level

Pick the **Level** of the Recipe at the top of the Recipe tab, beside NEW. **NEW** asks for it too.

- **1 Can Kit**: an Extract Can Kit, for a beginner brewer. A can of hopped malt extract, often with sugar or dry malt extract, then the yeast. No grain and no hops to add.
- **2 Extract**: malt extract (liquid or dry) boiled with your own hops. No grain.
- **3 Partial Grain**: extract with partial grain and hops. Some grain is mashed or steeped in a small amount of water, then extract and your own hops.
- **4 All Grain**: all the sugar comes from mashed grain.

The Recipe tab shows only the boxes and tabs that Level uses. Level 1 shows the Fermentable, Yeast, Adjuncts and Waters tabs. Level 2 adds HOPs and Drops. Levels 3 and 4 show everything. Changing the Level never deletes anything: a box that is hidden keeps its value.

On Levels 1 and 2 the Fermentable tab offers **Extracts only** (Extract and Dry Extract). Levels 3 and 4 also offer Adjuncts and Sugars, and the Grain tab.

Every Level has the Waters tab, and it starts with **Tap Water**: your own water, filled in on ☰ Menu > Default settings > **Tap Water**.

A recipe file you IMPORT comes in at its own Level (an Extract recipe at Level 2, a Partial Mash at Level 3, an All Grain at Level 4). Change it if it is a Can Kit.

The technical side: the Level is the Skynet_Field `skn_rcp_Level` (1 to 4), so a Process can do the steps for its Level. It is saved with the Recipe, and its BeerXML type says the same thing (Levels 1 and 2 are Extract, 3 is Partial Mash, 4 is All Grain).

## The boxes

Each box has a colored top that says what kind it is:

- **Black**: names (Beer Name, Style, Brew Length).
- **Grey**: times and choices (Sparge Type, Sparge Minutes, Boil Minutes, Whirlpool Minutes, Grain Ratio).
  **Boil Minutes** 0 means No Boil. Each kit has its own boil time (some are No Boil), so read the kit; a NEW Can Kit Recipe starts at 0.
- **Blue**: volumes (Strike Volume, Sparge Volume, PreBoil Volume).
- **Orange**: temperatures (Strike, Grain and Sparge Temperature, Pitch At, and the mash steps). A temperature is not a must.
- **Red**: a box you must fill (the Actual AAU of each hop).
- **Light grey**: worked out by Skynet, not typed: **Grain Wt.**, **1st Mash** and **IBU** come from the Grain, MASH and HOPs tabs.

Most boxes can be changed. **Style** is a dropdown; **Add new ...** adds a style to it.

Once a box changes, **Next ▶** becomes **Calculate** (see below). Calculate works out the Total Grain Weight, the Hop Drops, Warnings and Messages, the 1st Mash temperature, the IBU (from each hop's Actual AAU), and the Strike Volume and Temperature and the Sparge Volume and Temperature, from the Grain Temperature and Grain Ratio. The Strike Temperature adds the **Brew on** Tab's **Strike offset** ([Equipment Profiles](28-schemas-and-equipment-profiles)). It saves the Recipe and goes on to the HOPs tab. An imported recipe comes in already worked out.

The Recipe is kept in kilograms, liters and °C. It shows in the units you pick on the Default tab (see **Recipe defaults** below).

## Next and Calculate: one tab after another

The Recipe tab and each of its tabs (HOPs, Pre and Post Boil Hops, Drops, Grain, Fermentable, Yeast, Adjuncts, Waters, MASH, Recipe Steps) have one button for going on, in the place of Calculate:

- **Next ▶** when nothing on the page has changed: it goes to the next tab in that order. The tabs your Recipe Level does not use are passed over.
- **Calculate** as soon as something on the page changes: it works out the whole Recipe, saves it, then goes to the next tab. A hop with no Actual AAU keeps you on the page, and the warning says which one.
- **Drops** is read only, except each alert's **Browser Voice** and **Audio File** ticks and its **Picture**: **◀ Back** returns to the Hops tab, **Next ▶** goes on.
- On **Recipe Steps**, the last tab, the button says **✔ Done** (or **Calculate**) and goes back to the Recipe tab.
- When the Brew Day (PreBrew) opened the Recipe tab to ask for a Recipe, **✔ Done** saves the Recipe and goes back to the Tab you came from, and the Brew Day goes on with its next step. The Brew Day waits for that **✔ Done**: a **Calculate** on the way saves the Recipe but does not start the next step.

You can still open any tab with its button on the Recipe tab.

## No Sparge

With **Sparge Type** set to **No sparge**, all the water goes in at the strike and there is no sparge water. Two more boxes show beside it:

- **No Sparge Fill**: how much strike water. **The most the boil needs** is the PreBoil Volume plus what the grain soaks up, but never more than the Mash Tun on the Brew on Tab holds with the grain in. **A set Strike Volume** keeps the Strike Volume you type. **The Grain Ratio** uses the Grain Ratio box. You pick: Skynet never picks for you.
- **Expected PreBoil**: the wort the Boil Kettle gets, the Strike Volume less what the grain soaks up.

Press **Calculate**. The Sparge Volume becomes 0, and the Strike Temperature is worked out for the thinner mash. One pop-up with a **READ** button says what is off, if anything: the water stops at what the Mash Tun holds, the water and grain are more than the Mash Tun holds, the Brew on Tab has no Mash Tun size, or the Expected PreBoil is less than the PreBoil Volume (top off the Boil Kettle with the water it names) or more. Nothing is held: the Recipe is saved as always.

The technical side: the grain takes up 0.67 L for each kg (about 0.08 gal/lb) in the mash, and soaks up 1 L for each kg (0.12 gal/lb). A Process sees `skn_rcp_Sparge_Type` as `none` and `skn_rcp_Sparge_Volume` as 0.

## Skynet_Fields

Every box on the Recipe tab and its Daughter Tabs is a **Skynet_Field**: it has a fixed Skynet name that starts with `skn_rcp_`, shown when the mouse rests on the box. A Process reads them (they are read only there), for example `skn_rcp_Strike_Temp`, `skn_rcp_Boil_Minutes` or `skn_rcp_Pitch_Temp`. The names never change.

| Box | Skynet_Field |
|---|---|
| Beer Name | `skn_rcp_Name` |
| Style | `skn_rcp_Style` |
| Level | `skn_rcp_Level` |
| Brew Length | `skn_rcp_Batch_Volume` |
| Grain Wt. | `skn_rcp_Total_Grain_Weight` |
| 1st Mash | `skn_rcp_First_Mash_Temp` |
| IBU | `skn_rcp_IBU` |
| Expected Gravity | `skn_rcp_Expected_Gravity` |
| Strike Volume | `skn_rcp_Strike_Volume` |
| Strike Temperature | `skn_rcp_Strike_Temp` |
| Grain Temperature | `skn_rcp_Grain_Temp` |
| Sparge Volume | `skn_rcp_Sparge_Volume` |
| Sparge Type | `skn_rcp_Sparge_Type` |
| Sparge Minutes | `skn_rcp_Sparge_Minutes` |
| Sparge Temperature | `skn_rcp_Sparge_Temp` |
| PreBoil Volume | `skn_rcp_Boil_Volume` |
| Boil Minutes | `skn_rcp_Boil_Minutes` |
| No Boil (a Tick Box) | `skn_rcp_No_Boil` |
| Low Oxygen (a Tick Box, mash Recipes only) | `skn_rcp_Low_Oxygen` |
| No Boil Water (its pick, and its words; Skynet boils it: true for Boil and cool it now and for tap water) | `skn_rcp_No_Boil_Water`, `skn_rcp_No_Boil_Water_Text`, `skn_rcp_No_Boil_Water_Boil` |
| No Boil Sanitizer (its pick, and its words) | `skn_rcp_No_Boil_Sanitizer`, `skn_rcp_No_Boil_Sanitizer_Text` |
| Boil the water, Cool the water to | `skn_rcp_Water_Boil_Minutes`, `skn_rcp_Water_Cool_Temp` |
| No Boil: heat the mixing water to (the Recipe Interview's Heat to, else 60 °C / 140 °F), cool the mix to before the fermentor (55 °C / 130 °F) | `skn_rcp_Mix_Temp`, `skn_rcp_Pour_Temp` |
| The sugars (amount and name), a liquid extract (true or false), the water in the fermentor first | `skn_rcp_Sugars`, `skn_rcp_Extract_Liquid`, `skn_rcp_Prefill_Volume` |
| Whirlpool Minutes | `skn_rcp_Whirlpool_Minutes` |
| Pitch At | `skn_rcp_Pitch_Temp` |
| Grain Ratio | `skn_rcp_Grain_Ratio` |
| Waters: Water Profile | `skn_rcp_Water_Profile` |
| Waters: Target water | `skn_rcp_Water_Target` |
| MASH: Mash Profile | `skn_rcp_Mash_Profile` |
| Hops tab: how many hop lines | `skn_rcp_Hop_Count` |

Each line on the Hops tab has its own Skynet_Fields, N = the line number (1, 2, 3 ... with no limit):

| Box on the Hops tab | Skynet_Field |
|---|---|
| Hop N (its name) | `skn_rcp_Hop_N_Name` |
| Ounces (or Grams) | `skn_rcp_Hop_N_Amount` |
| Unit (oz or g) | `skn_rcp_Hop_N_Measurement` |
| AAU % Recipe | `skn_rcp_Hop_N_AA_Recipe` |
| AAU % Actual | `skn_rcp_Hop_N_AA_Actual` |
| Calc oz | `skn_rcp_Hop_N_Calc_Amount` |
| Boil, Mash, 1st Wort, Secondary, Dry Hop or Whirlpool | `skn_rcp_Hop_N_Use` |
| Hop N Min | `skn_rcp_Hop_N_Min` |
| Hop N Drop | `skn_rcp_Hop_N_Drop` |
| Hop N IBU | `skn_rcp_Hop_N_IBU` |
| Hop N Boil Group | `skn_rcp_Hop_N_Boil_Group` |
| Secondary or Dry Hop Days | `skn_rcp_Hop_N_Days` |
| Secondary or Dry Hop Date | `skn_rcp_Hop_N_Date` |
| Whirlpool Temperature | `skn_rcp_Hop_N_Whirlpool_Temp` |
| Hop Rocket | `skn_rcp_Hop_N_Hop_Rocket` |

For example `skn_rcp_Hop_1_Name` is the first hop. A line the Recipe does not have reads as empty (or 0).

The Grain and Fermentable tabs work the same way: `skn_rcp_Grain_Count`, `skn_rcp_Grain_N_Name`, `_Amount`, `_Potential`, `_SRM`, `_PPG_SG`, and `skn_rcp_Fermentable_Count`, `skn_rcp_Fermentable_N_Name`, `_Type`, `_Amount`, `_Potential`, `_SRM`, `_PPG_SG`, `_After_Boil`, `_Add_At`.

The Yeast tab too: `skn_rcp_Yeast_Count`, `skn_rcp_Yeast_N_Name`, `_Form`, `_Amount`, `_Measurement` (Packs, g, oz or ml), `_Attenuation`, `_Min_Temp`, `_Max_Temp`, `_Lab`, `_Product_ID`, `_Type`, `_Flocculation`, `_Starter`, `_Starter_Size`, `_Times_Cultured`, `_Mfg_Date`, `_Notes`. `skn_rcp_Yeast_Name` is still the first yeast.

## The Daughter Tabs

The buttons under the boxes open the Daughter Tabs. **◀ Back to the Recipe tab** (or **Recipe** in the title) comes back.

- **HOPs**: add, edit or delete the Boil Hops. The Actual AAU of the hops used in the brew MUST be updated; the amounts are adjusted from it to keep the IBUs.
- **Pre and Post Boil Hops**: the hops that are not Boil Hops: Mash, 1st Wort, Secondary, Dry Hop and Whirlpool. Their Actual AAU must be updated too.
- **Drops**: the hop drop groups, the pre warning times and the alert texts, worked out from the hops (see **Hop schedule and alerts**).
- **Grain**: add, edit or delete grains. Their total weight is the Grain Wt.
- **Fermentable**: add, edit or delete the other fermentables: adjuncts, extracts, sugars, fruit and juice.
- **Yeast**: add, edit or delete yeasts and yeast starters.
- **Ferment**: the Fermentation Schedule (see **The Ferment tab**).
- **Adjuncts**: add, edit or delete adjuncts such as Whirlfloc, yeast nutrient or gypsum (BeerSmith calls them Misc).
- **Waters**: the Water Profile.
- **MASH**: the Mash and Sparge Profile.
- **Recipe Steps**: this Recipe's own extra steps (see **The Recipe Steps tab**).

Every Daughter Tab button is the same size.

The Hops, Pre and Post Boil Hops, Grain, Fermentable, Yeast, Ferment, Adjuncts, MASH and Waters tabs are built (below). The other tabs' own boxes come next. Until then each shows what the Recipe holds for it, and Waters and MASH have the profile dropdowns.

## The Hops tab

One line for each Boil Hop, with no limit. **Add Hop +** puts a new line at the bottom; **Delete** on a line takes it away. **Next ▶** (or **Calculate**, once something changes) is at the top right of the Hops and Pre and Post Boil Hops tabs.

- **The line's title** is its Hop Group, in color: **Bitter Hops** (orange) above 20 minutes, **Flavor Hops** (yellow) above 5 up to 20, **Aroma Hops** (green) 5 minutes or less. It starts with the Hop Group number, like **Group 2 · Flavor Hops**, the same number as the Drops tab and the hop alerts. Hops that drop at the same time are one Hop Group: they have the same number and their lines sit together in one box. It changes as soon as Min changes.

- **Hop N**: the hop's name.
- **Ounces** (or Grams): the amount in the recipe, in the line's own **Unit**.
- **Unit**: **oz** or **g**, for this hop line only, whatever Settings > Units says. Changing it turns the amount (1 oz shows as 28.3 g). A new line starts in the Units; a BeerSmith .bsmx hop comes in as oz, a BeerXML hop as the file shows it (grams when it does not say).
- **AAU % Recipe** and **Actual** (red): the alpha acid of the hop in the recipe, and of the hops you have (on the package). **Type the Actual for every hop.** It starts at 0, for an imported hop and for a new one.
- **Calc oz** (or **Calc g**): the amount to use with the Actual AAU, so the beer gets the IBUs of the recipe, in the line's Unit.

**oz → g** (next to Add Hop +) turns every hop line in ounces into grams in one press. Grams are more accurate, and some scales start in grams. Only the unit changes; the amount of hops is the same. Press Save to keep it.
- **Hop N Min**: boil minutes. Min = the Boil Time is a Start of Boil hop.
- **Hop N Drop**: how far into the boil it goes in, as a time: 75 minutes shows **01:15:00**. **Hop N IBU**: its bitterness.

**The square box** on a line sends the hop to the **Pre and Post Boil Hops** tab.

## The Pre and Post Boil Hops tab

The hops that are not Boil Hops, each with its **Recipe** and **Actual** AAU like on the Hops tab, and a box of switches: **Mash Hops, 1st WORT Hops, Secondary Hops, DRY Hops, Whirlpool**. One click on a switch is kept at once: there is no Save or Cancel on a line. Turn its switch off and the hop is a Boil Hop again, back on the Hops tab. **Delete** is the same size as the line.

- **Secondary Hops** and **DRY Hops**: the date, the days, and the **Pull Date** (the date plus the days: the day to take the hops out).
- **Whirlpool**: the Whirlpool questions: **Hop Stand**, its **Temperature** and **Time** (they start empty; the Hover Help gives the common numbers, see [The three Hop Stands](35-mash-and-boil-profiles#the-three-hop-stands)), the hop's own **Min**, and **Hop Rocket** when the whirlpool runs through a Hop Rocket.

**Order.** On **Calculate** and on **Save** the lines go in order: Boil Hops by drop time (a Start of Boil hop first, then by Minutes), then Mash, 1st WORT, Secondary, DRY and Whirlpool hops.

A change to a Hop Stand's **Temperature** or **Time** on a Whirlpool hop is the Recipe's own Hop Stand: the Recipe tab shows it at once.

**Calculate needs every Actual AAU above 0**, on the Hops tab and the Pre and Post Boil Hops tab. The recipe is based on the Recipe AAU, but the real IBUs of a brew come from the Actual AAU, the AAU on the hop package. When any Actual AAU is 0, nothing is calculated: Skynet switches to the tab of the first one, highlights each Actual AAU that is 0 and shows a warning that names each hop (Hop 3 (Cascade)). Press **READ** to close it, fix the Actual AAUs and press Calculate again. A hop whose Recipe AAU is 0 is not asked about: an import gives it an Actual of 0.01.

**Calculate saves.** When it works out the Recipe, it saves it too.

## The Grain and Fermentable tabs

A recipe's fermentables are split over two tabs. **Grain** holds the ones of Type Grain (the Type is not shown). **Fermentable** holds every other Type, picked from the **Type** dropdown (the BeerXML list: Adjunct, Extract, Dry Extract, Sugar). Each Fermentable line also has a **Measurement** dropdown (Pounds, Ounces, Kilograms, Grams) for its own Amount. Both dropdowns are select only. **Add Grain +** or **Fermentable +** puts a new line at the bottom; **Delete** takes one away. There is no limit.

- **Name**, the weight, **Potential** (the yield, %), **SRM** (the color) and **PPG>SG**, its gravity points (worked out).
- The weight shows in the **grain weight standard** picked on ☰ Menu > Default (Pounds or Kg). An imported BeerSmith or BeerXML file is shown in it too. Its label, and the PPG>SG label, can be changed only in ☰ Menu > Default settings.
- **Gravity points** = Potential × 46.214 × pounds × efficiency ÷ gallons in the batch. Grains and adjuncts use the Brewhouse Efficiency of the **Brew on** Tab; extracts, sugars, fruit and juice give all their sugar. The points of every line add up to the **Expected Gravity** box on the Recipe tab (1 + points ÷ 1000), worked out whenever an amount changes, and by Calculate. It needs the Brew Length. An empty **PPG>SG** box says what it is waiting for: **Brew Length?**, **Potential?** or **Brew on Tab?** (a grain has no gravity points without the Brewhouse Efficiency of the Brew on Tab's Equipment Profile).
- The **Grain Wt.** box on the Recipe tab follows the Grain tab at once: the grains and the Adjunct type fermentables.
- **or Total Grain Weight** (Grain tab) and **or Total Fermentable Weight** (Fermentable tab): tick one when you know only the weight of all the grains, or of all the other fermentables. **Add Grain +** (or **Fermentable +**) goes away and a weight box shows beside it, in the grain weight standard. The grains and the fermentables together cannot be zero: one of them may be 0 when the other is not. While a box is ticked and they add up to 0, the box is red, and Next, Calculate, Done and Save stay on that tab with a red note. The Total Grain Weight counts as the grains' weight (the Grain Wt., the strike water and Resize); the Total Fermentable Weight counts as a fermentable. With no Potential for each line, the Expected Gravity is not worked out from them. With lines on the tab the tick is greyed (⛔): their weights already make the total; delete them first to use one weight. Untick it to list them again. Skynet_Fields `skn_rcp_Grain_Total_Only`, `skn_rcp_Grain_Total_Typed`, `skn_rcp_Fermentable_Total_Only` and `skn_rcp_Fermentable_Total_Typed`.
- Each line is on one line, every box the same height.
- **Rice Hulls, a suggestion:** Rice Hulls help prevent "Stuck" mashes. Wheat, rye, oats and flaked grains have little or no husk, so the mash gets thick and sticky; the grain bed packs down and the wort stops running, most of all when a pump pulls on it. When those grains are 15% or more of the mashed grain weight (Levels 3 and 4), the Grain and Fermentable tabs show one line that says so, with the share and the grains it counted, and a button **Add n lb Rice Hulls** (grams in Metric). It adds a **Rice Hulls** line on the Adjuncts tab, Use Mash, 5% of the grain weight; change the Amount there if you like. Mix them into the grain before you mash in. It is only a suggestion: nothing is added until you press it, and the line goes away once the Recipe has Rice Hulls. Rice Hulls is also on **Adjunct +**.
- **After Boil** (Fermentable tab only): a switch, shown only for the Types a brewer adds during or after the boil (Extract, Dry Extract, Sugar, Fruit, Juice). On means it goes in after the boil. Grain is never added after the boil, so the Grain tab has none.
- **Add at** (Fermentable tab only, every Type, while After Boil is off): the minutes left in the boil when it goes in, for an extract, DME, honey, dextrose or other sugar added late (for example the dry extract with 15 minutes left). Empty means at the start of the boil. A line with Add at gets an alert during the boil, like a hop, and shows on the Drops tab. A group with no hop in it is called **Group** instead of **Hop Group**. BeerXML has no time for a fermentable, so an IMPORT leaves Add at empty: type it here, or answer the Recipe Interview's "Minutes to end of boil".
- **A Grain line in an extract recipe file:** Levels 1 and 2 have no Grain tab, so a grain line would be hidden. After the IMPORT, one notice names it: **Steeping grain: make it Level 3** (Partial Grain, which shows the Grain tab), or **Malt syrup: make it Liquid Extract** when the syrup was entered as a grain in BeerSmith. Cancel leaves it.

Each tab shows its total weight. An import brings every grain field in (notes, protein, moisture and the rest too), ready for later.

## The Yeast tab

One line for each yeast, with no limit. **Yeast +** puts a new line at the bottom; **Delete** takes one away.

- **Yeast N** (the name), **Form** (Dry, Liquid, Slurry or Culture), **Amount** and its own **Unit**: **Packs**, **g**, **oz** or **ml**. Most yeasts come in Packs, some recipes give grams. The Unit is the line's own, whatever Settings > Units says.
- **Attenuation %**: how much of the sugar the yeast eats. **Min Temp** and **Max Temp**: the temperature range it ferments in, shown in the Units.
- **▸ More** opens the rest under the line: **Lab**, **Product ID** (for example US-05 from Fermentis), **Type** (Ale, Lager, Wheat, Wine, Champagne), **Flocculation** (Low, Medium, High, Very High), **Starter** (a switch, with an optional **Starter Size**), **Times Cultured**, **Mfg Date** (the manufacture date on the pack) and **Notes**.

An import fills in what the file has. A BeerSmith .bsmx yeast is a count of Packs. A BeerXML yeast is in grams (a weight) or milliliters (a volume), unless the file shows "pkg", which gives Packs.

## The Ferment tab

The Fermentation Schedule: each stage of the fermentation, top to bottom. It starts when the wort goes into a fermentor, and each fermentor keeps its own copy, so the next Brew Day can use another Recipe (see [The Brew Process](100-brew-process)). **Row +** puts a new row at the bottom, **▲** and **▼** move a row, **Delete** takes one away. No more than 20 rows.

- **Row N**: the name of the stage, for example Primary, Diacetyl Rest, Secondary or Cold Crash.
- **Status**: what the fermentor's Status shows during this stage: **Fermenting**, **Lagering** or **Conditioning**.
- **Temperature**: the fermentor is held at this temperature, shown in the Units.
- **Days**: how long the stage lasts. Leave it empty for a stage that lasts until you end it.

The Recipe Interview's Primary, Secondary and Cold crash answers fill it in. A BeerXML or BeerSmith file fills it from its fermentation stages, each one with days. Bottle aging is not in the fermentor, so it is not a row. A Recipe with none starts with one Primary row at the Ferment temperature.

## The Adjuncts tab

Whirlfloc, yeast nutrient, gypsum, spices: what BeerSmith and BeerXML call Misc. **Adjunct +** is a dropdown: click **Whirlfloc**, **Irish Moss**, **Yeast Nutrient**, **Gypsum**, **Calcium Chloride**, **Epsom Salt**, **Lactic Acid**, **Campden Tablet**, **Gelatin**, **Coriander Seed**, **Orange Peel**, **Priming Sugar** or **Rice Hulls** (Use Mash) to add its line with its Type, Use, Measurement and Time filled in; type the Amount. **Other** adds an empty line for anything else. **Delete** takes one away, no limit. Beside Adjunct + are three ticks: **Add Whirlfloc**, **Add Irish Moss** and **Add Yeast Nutrient**. A tick adds that line, the same as Adjunct + does, at 15 minutes before the end of the boil, with a normal Amount for the Recipe's Brew Length: Whirlfloc 1 tablet for 10 gallons (to the nearest half tablet), Irish Moss 1 teaspoon for 5 gallons, Yeast Nutrient 1/2 teaspoon for 5 gallons (to the nearest quarter teaspoon). Change the Amount if you like. With no Brew Length, type it. Whirlfloc or Irish Moss, not both: ticking one takes the other away. Untick to take the line away. None of them is needed.

- **Adjunct N** (the name), **Amount** and **Measurement** (mg, g, oz, lb, kg, ml, tsp, tbsp, cup, pt, qt, l, gal or items).
- **Type**: Spice, Fining, Water Agent, Herb, Flavor or Other. **Use**: Boil, Mash, Primary, Secondary or Bottling.
- **Time** and **Time Unit** (min, hr, day, week). For a Boil adjunct the box says **Boil Min**: minutes left in the boil when it goes in. A Boil adjunct gets a warning and a drop alert like a hop (the Drops tab).

The dropdowns are select only, with the BeerXML lists. Flaked grains and other adjuncts that add sugar are on the Fermentable tab, so they count in the Expected Gravity. Skynet_Fields: `skn_rcp_Adjunct_Count`, `skn_rcp_Adjunct_N_Name`, `_Amount`, `_Measurement`, `_Type`, `_Use`, `_Time`, `_Time_Unit`.

## The Recipe Steps tab

Extra steps this Recipe needs that the Brew Day does not have, case by case. The Brew Day itself never changes: Skynet only adds these steps to it. One line for each, with no limit. **Step +** puts a new line at the bottom; **Delete** takes one away.

- **Step N**: what to do, in your own words.
- **In**: the step of the Brew Day it belongs to (PreBrew, Heat Strike, Strike, Mash, Boil, Whirlpool and Chill, Chill, Transfer to Fermentor, Clean, Ferment).
- **When**: **At the start** or **At the end** of that step: the **Brew Day** Alarm shows it then (an Alarm with **Shows the Process alarms** on), and the Brew Day waits until it is tapped Off. For a Boil step, **Minutes left in the boil** too: then it is a boil alert, like a hop, and it shows on the Drops tab.

For example, on an All In One: Boil, minutes left 45, "Run the wort through the hose to sanitize it". A line with no words shows nothing. The Recipe Interview's last page fills this tab too.

## The MASH tab

Pick the **Mash Profile**: a Skynet Template, one of your own (☰ Menu > Mash Profile), or **the Recipe's own mash** (the mash from the recipe file, or one you type here).

- A picked profile (a Mash Template) shows read only: each **Step** with its **Temp** and **Time**, then the sparge (type, temperature, batch rest) and the mash out. Its notes are on the line at the bottom. **⧉ Use in this Recipe** makes it the Recipe's own mash so you can change it here.
- **Create New Template** (at the top, beside the Gristmark icon) makes a Mash Template of your own. It starts as a copy of the one picked, and opens on ☰ Menu > Mash Profile so you can change it.
- No box on the MASH tab is a must: leave a temperature or time empty if you don't use it.
- The Recipe's own mash: **Mash Step +** adds a step, **Delete** takes one away, and the sparge boxes are the same as on the Recipe tab.
- Calculate on the Recipe tab uses the first step for the 1st Mash and the strike water.

Skynet has two Templates: **Skynet Single Step, Batch Sparge** (152 °F for 60 minutes, mash out at 168 °F, batch sparge with a 10 minute rest) and **Skynet 3 Mash Steps, Fly Sparge** (122 °F for 15, 146 °F for 30, 158 °F for 20 minutes, mash out at 168 °F, fly sparge with 168 °F water).

Skynet_Fields: `skn_rcp_Mash_Profile`, `skn_rcp_Mash_Step_N_Name`, `skn_rcp_Mash_Step_N_Temp`, `skn_rcp_Mash_Step_N_Time`.

## The Waters tab

Water is never a must: a Recipe with nothing picked here brews with your Tap Water.

**Your water** is the water you brew with. It starts with **Tap Water** (your own water, ☰ Menu > Default settings > Tap Water). Its minerals show after the distilled or RO cut (Calcium, Magnesium, Sodium, Sulfate, Chloride, Bicarbonate, in ppm), with the **% Distilled / RO**, the **SO4 : Cl** ratio (above 2 crisp and hoppy, below 1 round and malty) and the **pH**. They are read only here; change the profile on ☰ Menu > Water Profile.

**Target water** is the water the beer should be brewed with. It starts on **Tap Water**, your water as it comes. Pick a Skynet Template for the style (Balanced, Pale Ale Hoppy, Malty, Pilsen, Burton on Trent, Dublin, Munich, London ...) or one of your own, or pick **This Recipe's own** and type the numbers right here. A Template shows read only; **⧉ Copy into this Recipe** makes its numbers the Recipe's own to change. A Target that is not Tap Water also shows **Build the water in**: Skynet builds it in the **HLT**, and when the strike and sparge water (worked out by Calculate) do not all fit, the rest goes in the **Brew Kettle**. With two or more HLTs you pick which one. **💾 Save as Template** keeps the Recipe's own numbers as a Water Profile with the name you give it, so any Recipe can pick it.

**Salts**: for a Target that is not Tap Water, Skynet works out the grams of **Gypsum**, **Calcium Chloride**, **Epsom Salt** and **Baking Soda** that bring your water closest to the Target: grams per gallon (or liter), grams for each vessel the water is built in, and in all. The **... after salts** boxes show your water with them. Salts only add minerals: one already above the Target needs more distilled or RO water instead. Weigh the salts and stir them into each vessel's water before it heats. Skynet_Fields `skn_rcp_Salt_Gypsum`, `skn_rcp_Salt_CaCl2`, `skn_rcp_Salt_Epsom`, `skn_rcp_Salt_Baking_Soda` (grams in all).

**On the Brew Day** (Target not Tap Water): at **Set Waters**, the end of PreBrew, the Brew Day builds the water one step at a time, each with **Done**: fill each vessel (the HLT first, then the Brew Kettle) with its RO or distilled water and its tap water, as the **Cut with distilled or RO water** % of Your water says (a Water Profile with every mineral at 0 is all RO). A vessel with a Transfer Profile row from **RO Water** or **Tap Water** fills by itself, by time; with none you fill it by hand. Then it shows the grams of each salt for that vessel: add them, stir, press **Done**. The Brew Day then skips its own tap water fill of the HLT (Skynet_Field `skn_rcp_Water_Built` is true). After the strike, the water built in the Brew Kettle moves to the HLT for the sparge (its Transfer Profile row, or by hand). An **All In One** builds all of it by hand, in itself: fill it with the RO and tap water, add the salts, stir, then move all but the strike water to the pot where you heat the sparge water (an All In One heats its sparge water elsewhere). When it is too small for all of it, the strike water is built in it and the sparge water in that pot.

Under the Target, each **... to go** box is the Target minus your water: a + number needs more of that mineral (brewing salts such as gypsum or calcium chloride add it), a - number needs less (cut with more distilled or RO water).

Below them are the waters the recipe file listed.

Skynet_Fields: `skn_rcp_Water_Profile`, `skn_rcp_Water_Ca`, `skn_rcp_Water_Mg`, `skn_rcp_Water_Na`, `skn_rcp_Water_SO4`, `skn_rcp_Water_Cl`, `skn_rcp_Water_HCO3`, `skn_rcp_Water_Distilled_Pct`, `skn_rcp_Water_SO4_Cl`, `skn_rcp_Water_PH`, `skn_rcp_Water_Target`, `skn_rcp_Target_Ca`, `skn_rcp_Target_Mg`, `skn_rcp_Target_Na`, `skn_rcp_Target_SO4`, `skn_rcp_Target_Cl`, `skn_rcp_Target_HCO3`, `skn_rcp_Target_SO4_Cl`.

## Importing a BeerSmith file

Two kinds of file come in, and both bring every grain, hop, yeast, misc item, water and mash step:

- **.bsmx**: the file BeerSmith 3 and BeerSmith 4 save recipes in. This is the better one to use. If the file holds many recipes (a whole folder), Skynet asks which one.
- **BeerXML .xml**: in BeerSmith use **File > Export > BeerXML**. Most other recipe programs can export it too.

Note: inside a .bsmx file BeerSmith keeps its own US units: weights in **ounces**, volumes in **fluid ounces**, temperatures in **°F**. A Misc item keeps the unit you gave it in BeerSmith (tsp, g, oz ...). Skynet turns them all into its own units as it reads the file. (BeerXML files use kilograms and liters.)

**The file's Efficiency.** A BeerSmith or BeerXML file says what Brewhouse Efficiency its writer brewed at. That number may mean nothing (many brewers never set it), so after the import Skynet asks:

- **Ignore it** (picked to start): the Tab's Efficiency stays as it is.
- **Put on** the Brew on Tab: the file's number goes into that Tab's own Brewhouse Efficiency. Skynet shows the change first ("72 % → 75 %"), and **↩ Undo** puts the old number back for a few seconds after. It changes every Recipe brewed on that Tab.

**Hop Stands.** BeerSmith and BeerXML have no Skynet Hop Stands, so a recipe with Whirlpool hops asks one more box after the import (and after the Efficiency question):

- Each Whirlpool hop: its **Hop Stand** (High, Middle or Low), or **No Hop Stand** (it goes in at flame out).
- Each Hop Stand: its **Temperature** and **Time**.

What the file gave is already filled in: a .bsmx file's whirlpool temperature and the hop's minutes. A BeerXML file has none, so those boxes start empty. **Close** keeps the recipe as imported. A Hop Stand you pick with no Temperature or Time gives one warning ("The chill won't stop for this hop.") and still saves.

You can also import from the **Import** page, from Node-RED (POST the file to `/api/import/recipe?file=MyBeer.bsmx`), or from a Process (below).

## Mash Profile: Skynet or your own

The Mash Profile dropdown (MASH tab) lists your own Mash Profiles and the **Skynet** ones: Single Infusion (light, medium and full body, and no mash out), Step Mash with a Protein Rest, Step Mash Beta and Alpha, Hochkurz and BIAB. Skynet ones cannot be changed; on ☰ Menu > Mash Profile pick **Add new ...** and start from a copy of one to make your own.

## Water Profile

Press **☰ Menu** and pick **Water Profile**. Type your water report (calcium, magnesium, sodium, sulfate, chloride, bicarbonate in ppm, and pH), then how much of the water is **distilled or RO** (50% = half and half). Skynet shows the water you brew with and its sulfate to chloride ratio.

**Tap Water** is always on the list. It is the water a Recipe starts with. Fill in its numbers on ☰ Menu > Default settings > **Tap Water** (Help: Default settings). It can't be deleted.

Skynet Water Profiles are there too (Distilled or RO, Balanced, Pale Ale Hoppy, Malty, Pilsen, Burton, Dublin, Munich, London). Like the Skynet Mash Profiles they cannot be changed, but can be copied.

## Hop schedule and alerts

Skynet puts the hops in brew day order: **Top of Mash, 1st Wort, Start of Boil, then the boil hops (Bitter, Flavor, Aroma), Whirlpool, Dry Hop**. Hops that go in at the same time make one **Hop Group**.

Each boil Hop Group (and each Boil Misc item) gets:

- a **warning** before it goes in (10 minutes unless changed in ☰ Menu > Default settings), and
- a **drop** alert when it goes in.

When two alerts land at the same time, for example a drop and the next group's warning, Skynet makes **one alert that has both**. The Drops tab marks those with ⚠ and lists them under the alerts.

On brew day each alert turns On the **Hop Alerts** Alarm on a Tab: the **Hop Drop Alarm** Skynet makes, or a Pre-Hop or User Alarm with **Shows the hop alerts** switched on in its Properties. On the Hop Drop Alarm each alert shows its own **Picture**, picked on the Drops tab beside the voice ticks (the Skynet hop picture to start; **↺** goes back to it). Its Text is the alert (green behind it for a warning, red for a drop), and a second alert before it is tapped Off is added under the first. With sound on, it plays the Alarm's sound and then says the alert out loud on every screen. There is no bar on top. Building the Brew Day (☰ Menu > Brew Process) puts a Hop Alerts Alarm (a Hop Drop Alarm) on the Brew Day's Tab when the Schema has none, and the 3 Vessel 1 Pump sample has one on its Brew House. With no such Alarm the Process console shows the alert.

**Add the hops waits for you; a warning does not.** A drop ("Add Hop Group 2 now") from a Process stops that Process the moment it fires, even in the middle of a long wait (a sleep's time left runs after), until you click the hop Alarm Off (or press Done, or say it). With no hop Alarm on a Tab, a pop-up with **✔ Done** takes the click. A warning (get the hops ready) never holds anything: it plays the **Westminster Chime Short** (14 s; another sound in ☰ Menu > Default settings, Pre-Hop warning sound) and goes Off by itself after 14 s. The boil timer keeps running.

**Skynet runs them by itself.** When a Process starts the boil timer and no hop alerts are running, Skynet starts them on that timer. They never turn on a Device, so they work in Manual mode too. See [Alarm Widget](107-alarm-widget).

Start the alerts from a Process (below), or with **▶ Start hop alerts** on the Drops tab. They can run on Skynet's own clock from that moment, or follow a countdown **timer** such as the Boil timer, so a paused timer or the Simulator's time skips are followed too.

### Before and after the boil

Some hops go in when the brew gets somewhere, not at a boil minute. The Process sends their alerts at that moment (`hop_alert`, below), and the Drops tab lists them under **Alerts the Process sends**:

| When | Alert |
| --- | --- |
| The Strike Water reaches Strike | **Pre Boil** warning: get the Mash and 1st Wort hops ready |
| Just after the Mash Timer starts | **Mash** drop: the Top of Mash hops |
| Just before the First Run starts | **1st Wort** drop: the 1st Wort hops go in the kettle |
| 10 minutes left in the boil | **Post Boil** warning: every Whirlpool, Hop Stand, Secondary and Dry Hop hop (a timed alert, with the others) |
| The wort reaches a Hop Stand's temperature | **Hop Stand** drop: that stand's hops. The cooling water is off for its time, on the Whirlpool / Chilling Timer |
| Every Fermentor is filled | **Fermentor** hops: the Secondary and Dry Hop hops, to set a reminder on your phone |

The Pre Boil, Mash and 1st Wort alerts are for **All Grain** recipes only. A Whirlpool hop with no Hop Stand temperature and time (a BeerXML file has none) still goes in at flame out.

### Brew Day Reminders

Skynet also gives every Recipe its own **Brew Day Reminders**, so a brewer new to brewing is reminded of the things that are easy to forget. They come like the hop alerts, on the same Hop Alerts Alarm, and each has its own row, voice and Picture on the Drops tab. They are warnings: green, and they never hold the Brew Day.

| When | Reminder | Who gets it |
| --- | --- | --- |
| 45 minutes left in the boil | **Sanitize**: mix the sanitizer and sanitize the fermentor, its lid, the airlock, the hoses and everything that touches the wort after the boil | Every Recipe |
| The start of Brew Day (PreBrew) | **Liquid yeast out of the fridge**, so it warms up before it is pitched | A Recipe with Liquid (or Slurry, Culture) yeast |
| 30 minutes left in the boil | **Rehydrate the dry yeast**, if you rehydrate it | A Recipe with Dry yeast |
| 15 minutes left in the boil | **Ice bath ready**: a sink or tub with ice and cold water for the kettle | Extract Recipes (Levels 1 and 2) |

A boil shorter than the minutes has the reminder at the start of the boil. A No Boil Recipe has no boil, so nothing is boiled clean: at the start of PreBrew one check holds the Brew Day until everything is sanitized (the fermentor, cleaned first if it is Dirty, the mixing pot, spoon, lid, airlock and hoses), in the words of the **No Boil Sanitizer** picked on the Recipe: a no-rinse sanitizer, iodophor, hot water, or your own words. With No Boil ticked, the Recipe also has **No Boil Water**: Boil and cool it now (for the **Boil the water** minutes, 10 when empty, then cooled to **Cool the water to**, the Pitch At when empty), Boiled and cooled ahead, RO or distilled, Bottled water, Tap water with a Campden tablet, then boiled (the tablet only takes out chlorine and chloramines; the boil sanitizes), or My own. The Recipe Interview asks both when the boil is 0 minutes. In ☰ Menu > Default settings > **Brew Day Reminders** each one can be switched off, and its minutes and words changed. Your own extra steps go on the Recipe Steps tab.

## Voice and audio files

Each alert on the Drops tab has two ticks, for how it sounds on brew day. You can tick one, both or none:

- **Browser Voice** (ticked to start): the browser's own voice reads the alert (every common browser has one, on computers and phones, with no web site needed).
- **Audio File**: an audio file plays. Ticking it opens the blue **Add Audio File** pop-up: the alert's row, an **Audio File** list of the sounds in your media folders (**Add new ...** takes any media path or a web link to an MP3), and the three steps to make the alert's own voice file. **Save** ticks Audio File; **Close** leaves it unticked. The last column shows the file's name. With both ticked, the file plays first, then the browser's voice. With Audio File ticked and the file not there, the browser's voice says it instead.

The ticks are kept with the Recipe: save it after changing them. The alert's own Alarm sound (Default settings) still plays before it.

To make a voice file (on the Drops tab or in Add Audio File):

1. Press **1 Copy words**. The words go on the clipboard, so you can paste them again when you try another voice.
2. Press **2 Open voice site**. A free text to voice web site opens. Click in its big text box and paste (Ctrl+V, or ⌘+V on a Mac). Pick a voice from its list (like US English / Joanna), press **Read** to hear it, then press **Download as MP3**. Not the voice you want? Pick another and paste again.
3. Press **3 Put the file here**. Your files open, most often at Downloads: pick the MP3 you just downloaded. In Add Audio File you can pick several at once (hold Ctrl, or ⌘ on a Mac) when you tried several voices: each gets **▶** to hear it, and **Use this one** copies only that one. Skynet copies it into `media/Audio/Hops`. On the Drops tab it gets the alert's own name; in Add Audio File it gets the name in **Save as** (change it if you like) and is picked in Audio File.

A browser can't open your Downloads folder or move a file there by itself, so you pick the file, and Skynet copies it. The one in Downloads stays there: delete it if you like. Skynet does not fetch the voice from the web site by itself either: free voice sites do not let programs in, so this is done by hand.

## Recipe defaults

On **☰ Menu > Default**:

- **Water Profile** and **Water to grain ratio**: what a new Recipe starts with. Each can be changed in the Recipe. The Boil time comes from the Boil Profile, the Grain temperature is 72 °F for planning, and the **Strike offset** belongs to the **Brew on** Tab's equipment ([Equipment Profiles](28-schemas-and-equipment-profiles)).
- **How amounts show**: grains (lb, kg, oz, g), hops (oz, g), volumes (gal, L, qt), temperatures (°F, °C), water to grain (qt/lb, L/kg) and misc items (as the recipe gives them, metric, or US).

In **☰ Menu > Default settings**:

- **Hop alerts**: minutes of warning before each drop, how close two alerts must be to become one, a sound before each alert, saying them out loud, and which browser voice.

## In a Process

```
import_recipe "Recipes/Zombie Dust.bsmx"
import_recipe "Recipes/All My Recipes.bsmx", "Zombie Dust"
start_hop_alerts
start_hop_alerts "Boil_Timer"
start_hop_alerts "Boil_Timer", 1
stop_hop_alerts
hop_alert "Pre Boil"
hop_alert "Hop Stand High"
hop_alert "Fermenter"
```

- `import_recipe` reads a .bsmx or .xml file on the Brain (a path in the Brain's folder or a media folder) and makes it the Recipe. A second text picks one recipe from a file with many.
- `start_hop_alerts` starts the hop alerts on Skynet's clock from now; with a timer name it follows that timer instead. A number after the timer is how many timer seconds make one minute of the boil: 60 (real time) to start; 1 when a Testing switch runs each minute as one second.
- `stop_hop_alerts` stops them.
- `hop_alert` sends one of the alerts that come before or after the boil (see **Before and after the boil**): `"Pre Boil"`, `"Mash"`, `"1st Wort"`, `"Hop Stand High"`, `"Hop Stand Middle"`, `"Hop Stand Low"` or `"Fermenter"`. With no Recipe, or no such hops, nothing is sent and the Process goes on.
