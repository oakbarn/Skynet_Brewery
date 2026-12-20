# Recipe Interview

The **Recipe Interview** makes the Recipe by asking you about it, one page at a time (Skynet Rule 17.22): every amount, every time
and every temperature, like the things a BeerSmith file carries. Open it with **🧭 INTERVIEW** on **☰ Menu > Recipe** (beside IMPORT
and NEW), or with **🧭 Recipe Interview** on the **No Recipe Found** pop-up of a Brew Day.

First a blue pop-up says: **Read your whole recipe before you start.** The questions may not come in the same order as your recipe
sheet, so read all of it first and keep it beside you. **Start the Interview** opens the first page; **Close** changes nothing.

## The branches

The answers pick the questions that come next:

1. **Do you have a Recipe file (BeerXML or BeerSmith) to IMPORT?** Yes: the Recipe tab opens and asks for the file (IMPORT reads the
   whole Recipe). No: the interview goes on.
2. **Is this an Extract Kit?** Yes: the **Extract Kit** questions.
3. **Is this All Grain?** Yes: the **All Grain** questions. No: **What are you making?** (Kombucha, Ginger Beer, Cider, Mead, Hard
   Seltzer, Wine Kit, Other ...) and the **Other Brews** questions.

Every branch then asks **Ferment** (yeast, starter, aerate, pitch, primary, secondary, dry hops, cold crash), **Package** (bottles and
priming sugar, or a keg) and **Brew Day** (date and time, the Actual AAU of each hop, everything in hand, and any extra steps of your own: the Recipe Steps, Rule 17.24).

Some questions only come when they fit: steeping grains only for a kit with steeping grains, hops not for a Can Kit, "Is the grain
milled?" only when your Brewer Type is All Grain (own Grain Mill), the nutrient schedule only for Mead.

For an Extract Kit, a page before the extracts says: **follow your recipe sheet**. A recipe file (BeerSmith or BeerXML) has no time for
an extract added late, and can not split one extract into parts added at different times. Skynet can: give each part its own line,
with when it goes in. **Start of the boil** fills **Minutes to end of boil** with the Boil's minutes (you can change it). "Minutes to end of boil" goes in the Fermentable's **Add at** box, and the Boil gives it an alert (Rule 17.23).

A kit starts with three questions: **Is the Kit in Metric or US?** (no Skip), then the **Boil** and how many minutes (0 = No Boil),
then **how much water goes in the kettle** (the water to heat, or with No Boil the water to start with). Then the kit's name, style
and the rest.

**Is the Kit in Metric or US?** Type every amount just as the kit's
sheet says it: a Metric kit in liters, kilograms, grams and °C, a US kit in gallons, pounds, ounces and °F, even when your own Units are
the other ones. Beside each box (under it in a list) Skynet shows the same amount in your Units as you type, for example **= 5.02 gal**
beside 19 L, and the Done page shows both. The Recipe tab then shows the Recipe in your Units.

**What kind of kit?** has Can Kit, Extract with Hops, Extract with Steeping Grains, and Extract with Steeping Grains and Hops. Every
kit but a Can Kit is asked for its **steeping grains**, each with its amount and how long it steeps (leave it empty when there are
none). Any steeping grain makes the Recipe Level 3.

**Boil Additions** (Extract Kit and All Grain): Whirlfloc, Irish Moss and Yeast Nutrient, even when the kit does not have them. Yes
for each you want, with how many and the minutes left in the boil (empty: Skynet's usual amount and time). Each goes in as a Boil
Adjunct, so the Boil gives it an alert like a hop.

**Water** (All Grain): **Your water** (Tap Water to start) and the **Target water** for this beer (Tap Water, a Skynet Template or one of your own). A Target that is not Tap Water is built in the HLT (the Brew Kettle takes what does not fit); with two or more HLTs it also asks **Build the water in**: which HLT.

## How it works

- Each page has its question, a short explanation, and its boxes. A choice of 6 or fewer is a box: one click picks it. More than 6 is a
  dropdown (Rule 2.6).
- A list (each extract, each grain, each hop ...) is a table: **➕ Add another** adds a row, **🗑** takes one out.
- Amounts are typed in your **Units** (gallons, pounds, ounces, °F, or liters, kilograms, grams, °C), and a kit's in the kit's own units
  with your Units beside them. Skynet keeps them in metric (Rule 2.59).
- **◀ Back** goes to the page before, **Skip** leaves a page empty, **Next ▶** goes on. The first questions, the ones that pick the
  branch, and the kit's units have no Skip.
- **Done** shows every page you answered, with **✎** to go back to it. **✔ Finish** makes the Recipe at its Level (a Can Kit is Level
  1, an Extract with Hops Level 2, with Steeping Grains Level 3, All Grain Level 4, Other Brews Level 1) and opens it on the Recipe
  tab. **Close** or **✕** changes nothing.

On the Recipe tab, **Calculate** and **Save** work as always. **Library ... > 💾 Save this Recipe** keeps it in the library to use
again (Rule 17.21). A Brew Day waiting on **No Recipe Found** goes on once the interview's Recipe is made.

## Answers with no Recipe box yet

Some answers have no box on the Recipe tab yet: the
steep water and temperature, the extract add temperature, the water boil for a No Boil kit, the chill temperature and method, the
fermenter pre-fill, the rehydrate water, aerate, primary and secondary temperatures and days, cold crash, priming sugar or keg, and
conditioning. Skynet keeps them with the Recipe (in metric), so nothing you typed is lost, and they are ready for the Brew Day steps
that will use them.

## Adding questions

The questions are a list in `public/recipeinterview.js`, numbered as in the plan: R1 to R3, E1 to E17, A1 to A17, O1 to O8, F1 to
F10, B1 to B4, E4a (the extract instruction page) and K1 (Boil Additions). A new question gets the next free number of its branch, or a letter (E7a). Numbers are only names and never need
renumbering.
