# Brew Volumes and Learned Numbers

Skynet keeps two volumes for each vessel:

- the **Estimated Volume**: what Skynet works out from the transfers and the losses;
- the **Measured Volume**: what you typed (or, later, what a scale reads), with the temperature and the time.

A hot reading is turned to what it would be at 20 °C (68 °F), so hot and cold readings compare.

## The readings on Brew Day

At a few points the Brew Day asks what is in a vessel: the strike water, the first and second runnings, the pre-boil and post-boil
volumes, after chilling and into the fermentor. Each one is an **empty box** with **Skynet estimates ...** beside it.

- Type what you measure, then press **Done**. That is a Measured Volume.
- Leave it blank and press **Done** to keep Skynet's estimate. Nothing is learned from a blank box.
- When you measured the same vessel a few minutes ago and nothing moved since, Skynet does not ask again.

Once the numbers have settled you can leave most readings blank.

## What Skynet learns

From your measured readings Skynet works out, behind the curtain:

| Number | From |
|---|---|
| Grain absorption | the strike water and the first runnings |
| Boil Off (one for each Boil Profile on each kettle) | the pre-boil and post-boil volumes |
| Cooling shrinkage | the post-boil volume and the volume after chilling |
| System loss (trub, chiller, manifold and hoses) | the volume after chilling and what reached the fermentor |
| Fermentor loss | what went into the fermentor and what was kegged or bottled |

Each keeps your last 5 brews, and the number in use is their average.

- For the first 5 brews a blue pop-up tells you the new number. It is saved by itself.
- After that it is saved quietly, unless it is far from your last 5 (more than twice their spread). Then Skynet asks: **leave this
  brew out** (a spill, a misread) or **learn it**. You decide.

**Efficiency** is worked out for each brew from the OG and kept in the Brew Report, but it is never changed for you: it can vary with
the ingredients, so the number in your Recipe stays yours.

## Learned Numbers

**☰ Menu > Learned Numbers** shows each Tab's learned numbers and how many brews each comes from. Everyone can see them. Only an
**Admin** can change one: type the number, press **Change**, and a blue **Are you sure?** pop-up explains why that is rarely needed.
**Keep Skynet's** leaves it as it was. Each brew's efficiency is listed too, locked.

## The Brew Report

**☰ Menu > Brew Report** keeps every brew: its readings (measured or estimated), what was worked out, the OG, the efficiency and your
comments. After all the wort has left the Hot Side, the Brew Day asks for a comment (blank is fine).

- **⬇ CSV** saves the brew for a spreadsheet.
- **🖨 Print** prints it.
- **🗑 Delete** (Admins) takes a brew out of the report.

## Scales

With a scale under each vessel every volume could be measured by itself. See **Scale Equipment** in the Skynet docs for the parts for
10 to 50 gallon vessels.
