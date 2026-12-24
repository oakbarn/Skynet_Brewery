# All in One attributes and heater switches

An All in One (a BrewZilla, Grainfather, Anvil Foundry or any other electric make) does the whole Hot Side in one pot.
Skynet keeps what it has, so Brew Day asks only for what your unit can do (Skynet Rule 5.52).

## Adding one

**Add Widget** > **Manual** > **All in One** opens the pop-up with its three musts (Graphic, Label, Size; see
[Manual Widgets, the Y fitting and the All in One](267-manual-widgets-y-fitting-all-in-one.md)). **All in One (any other make)** is a
plain electric All in One drawing for a make Skynet has no picture of.

Under **What it has**:

- **Temperature Controller:** Built In (its own control panel) or Separate (a controller box beside it).
- **Pump:** Built In, External (a pump beside it) or None.
- **Outlets:** tick each one it has: Spigot, Bottom Drain, Pump Out, Recirculation Arm.
- **Grain Holder:** Malt Pipe, Basket, Bag or None.
- **Diameter** and **Height:** measured inside, like a Kettle, in cm or inches.
- **Heater Switches:** how many (None, 1, 2 or 3) and the watts of each, if you know them.

A known make fills these in for you from the makers' pages, and the Diameter and Height for the size nearest your Size. They are only
guesses: makers change them by size, voltage and version, and sometimes list outside dimensions. When you make an All in One, a Blue
pop-up says so. Set each one up for your own model, measure the inside Diameter and Height, then tick **Checked** in its Properties.

## The DigiBoil

A DigiBoil is an electric Kettle, not an All in One. **Add** > **Vessel** > **DigiBoil** opens the same pop-up with its **Job** as a
must: **HLT**, **Brew Kettle**, or **BIAB vessel** (mash and boil in it with the grain in a bag; it then works like an All in One).
It has no Controller, Pump or Grain Holder rows, but it has its Spigot, Diameter and Height, and its two heater switches (a 110 V
DigiBoil: Switch 1 = 1000 W, Switch 2 = 500 W, left to right). The same Blue pop-up says these are guesses.

## Heater switches on Brew Day

A BrewZilla Gen 3 has three heater switches and a DigiBoil has two, each turning on part of the heater. In its Properties, pick which
switches are On for each part of the brew:

- **Heating Strike Water**
- **Mash**
- **Heating to the Boil**
- **Boil**

Left on **Suggested**, Skynet uses all of them to heat the water and reach the boil, and all but the biggest in the Mash. To hold the
boil it uses the biggest alone when it is 1900 W or more (as the BrewZilla manuals say), otherwise all of them (a 110 V DigiBoil boils
on both, 1500 W). With no watts typed, Switch 1 is taken as the biggest and the boil uses all of them. Too much power can scorch
or caramelize the wort, so the Mash usually needs the least.

When a Process turns the heat on, the pop-up says which switches, for example *Turn ON only Switch 1 (1000 W) on your BrewZilla; the
others OFF.* When the boil is reached, it asks once more if the Boil switches are not the same.

Find the switch settings that work for your brewery and environment. Brew size and ambient temperature can change the best choice on a
Brew Day.

## One Brew Day for every All in One

Every All in One and BIAB vessel runs the same Brew Day. Its words come from the vessel: its Label, where you read and set its
temperature, and what it has. For example:

- a BrewZilla Gen 4: *Set the BrewZilla Gen 4 Target to 152 °F, in the RAPT App or on its Control Panel*;
- any other make: *Set the temperature on your Grainfather to 152 °F*, then *Click when the Grainfather Control Panel shows it*.

Skynet can't read or change the temperature of a unit set by hand, so it asks you and waits for **Done**. A pump it doesn't have, or
an outlet that isn't ticked, is skipped. The Sample Schemas **Brewzilla 3**, **BrewZilla Gen 4**, **All in One** and **DigiBoil BIAB**
all use it.

## A Manifold to and from your All in One

If your Transfer Profile (☰ Menu > Default settings > Transfer Profile) has a row from another vessel into your All in One, such as a
DigiBoil you heat the sparge water in, Skynet sends the sparge water by that row once the grain is lifted. If it has a row from your
All in One to a fermentor, the wort goes by that row, right after the Fermentor check. A pump you run by hand on the row is asked On and
Off. With no row, you sparge and use the Spigot by hand, as before.

## The pump on Brew Day

With **Pump: External**, its Properties show **Pump run by**:

- **a pump on a Port:** Skynet turns it On and Off when the Brew Day needs it, nothing asked;
- **a Manual Pump:** Skynet asks you to turn it on and off, by its Label;
- **By hand:** Skynet asks you to turn the pump beside your All in One on and off.

A **Built In** pump is asked for on the unit itself.

## The Grain Holder on Brew Day

The Brew Day words name what holds your grain: the malt pipe, the grain basket or the BIAB bag. With a **Bag** (BIAB):

- the bag goes in once the strike water is hot, so it never sits on a hot bottom while the water heats;
- each time the mash is heated with the bag in (Mash step 2 and on, and the mash out), the words say to lift the bag off the bottom or
  stir while it heats, so it does not scorch;
- at the end of the mash: *Lift and drain the BIAB bag*.

With **None**, the grain goes straight into the water and there is no lift or drain step.

A Brew Day you already have gets these words once, unless you changed those lines yourself.

## What Brew Day skips

With **Pump: None**, a pump step on it is skipped, and the Process log says so.
