# Alarm Widget

An **Alarm Widget** sounds and shows an alarm on a Tab. It comes in **four subclasses**. You pick one of the first three when you make it, in Edit
layout with **Select Widget Type > On-screen controls** (it is made on the 🔨 Build Tab first, like every new Widget), and it
**can never be changed** to another one:

- **Basic Skynet Alarm**: the Skynet bell picture. You pick its colors and what sits on it.
- **User Alarm**: your own pictures, with a text.
- **Pre-Hop Alarm**: a text box on a Skynet watermark (a Combination Alarm and String Box Widget).
- **Hop Drop Alarm**: Skynet makes this one for the Recipe's hop alerts (see below). You don't pick it.

Alarms made before 2026-11-02 keep working as before.

## Basic Skynet Alarm: four layers

The Basic Skynet Alarm is drawn in layers, from the bottom up:

| Layer | What it is | Set by |
|---|---|---|
| 4 | **Back**: the square behind the bell | **Back color**, or `.back` in a Process |
| 3 | **Fore**: the bell and its clapper | **Fore color**, or `.fore` in a Process |
| 2 | **Set Graphic**: a Skynet picture on the bell (**None** to start) | the **Set Graphic** list; **None** (first in the list) = nothing |
| 1 | **Active overlay**: on top, blinking, while the alarm is active | the **Active overlay** list; **None** = nothing |

The bell picture itself is set by Skynet and can't be changed. It comes in three versions: **Together** (Back and Fore),
**Back only** and **Fore only**, all in `Images/Skynet/Alarms/`. The black lines of the bell are never colored.

**Bell** picks which Skynet bell: **Basic** (the bell above, with black lines) or **Hop** (`Alarm_Hop`: a line drawing of a bell
with sound waves in the Back and Fore colors only, no black lines). The Hop bell has no hop in it: put the green hop on it with
the Set Graphic **Hop Cone** (`Alarm_Set_Hop_Cone.svg`, Layer 2). One Hop bell serves Bitter, Flavor and Aroma hop alarms, each
with its own Back and Fore colors.
The colors are the standard color list (Default and None first, then the named colors, then Custom).

The Set Graphic and Active overlay lists hold only Skynet pictures: the `Alarm_Set_...` and `Alarm_Active_...` pictures in
`Images/Skynet/Alarms/`. More will be added.

## User Alarm

- **Background picture (Image Path 1)**: any picture; pick it from the list or type a new path. The red hexagon **⬢** beside
  it opens the **Graphic Dialog** with Background #, Image Path 2 and 3, and the Back Colour behind the picture.
- **Set Graphic (Layer 2)**: any picture, on top of the background.
- **Active overlay (Layer 1)**: on top while the alarm is active.
- **Text**: what it says (`.string` in a Process). Rich Text codes work in it.
- **Fore color** and **Back color**: the colors of its text (`.fore` and `.back` in a Process).
- **Play time**: how many seconds it stays On, then it turns itself Off. Empty = until it is tapped.
- **Shows the hop alerts**: On, the Recipe's hop alerts come on in this Alarm, their words as its Text (green for a warning, red for a drop). See [Recipe tab](99-recipe-tab).
- **Shows the Process alarms**: On, a Process's `ask` lines and the Recipe Steps come on in this Alarm, their words as its Text, in its own look, pictures and sound. Tap it Off when it is done: the Process goes on. An `ask` that needs a typed answer has both: this Alarm and its pop-up; answering the pop-up turns the Alarm Off. Two at once come one after the other. See [Brew Process](100-brew-process).

## Pre-Hop Alarm

A text box on one of **three Skynet watermarks**. The watermarks are Skynet pictures and can't be changed; a Process picks one
with `.background = 1`, `2` or `3` (1 to start).

- **Text**, **Fore color**, **Back color** and **Play time**: as on a User Alarm.
- **Set Graphic (Layer 2)** and **Active overlay (Layer 1)**: Skynet pictures on the watermark, as on a Basic Skynet Alarm.

## Hop Drop Alarm

Skynet makes the **Hop Drop Alarm** when the Brew Day is built (☰ Menu > Brew Process), and the 3 Vessel 1 Pump sample has one on
its Brew House. The hop alerts run it behind the curtain: you set the hops and their times in the Recipe, and Skynet does the rest.

- Its **Kind** is always **Hop**, and it always shows the Recipe's hop alerts: each alert's words are its text, green behind them for
  a warning and red for a drop. A drop holds the Process until you click the Alarm Off.
- Its **picture** starts as the Skynet hop picture. To show another picture for an alert, pick it on the Recipe's **Drops** tab, in
  the **Picture** column beside the **Browser Voice** and **Audio File** ticks. **↺** goes back to the Skynet picture.
- Its **sound**: a drop plays the **Sound before each hop alert** from the Hop alerts settings; a warning plays the Pre-Hop warning
  sound. Each alert's voice is set on the Drops tab.
- Its Properties have only where it sits, its Label and Name, Priority, Active overlay, Email and Alarm Outputs.

A Hop Alarm from before (a Basic, User or Pre-Hop Alarm whose Kind is Hop, or that shows the hop alerts) becomes a Hop Drop Alarm
once, when the Schema is loaded. It keeps its name, place, size and sound; a User Alarm keeps its own picture. One that also shows
the Process alarms stays as it is.

## Shows only while it is On

Every Alarm Widget **shows while it is On and hides while it is Off**: you never set Visible. In Edit layout a hidden Alarm
shows faint, so you can still place it. **A click on it turns it Off.** See [The Alarm attributes](195-alarm-attributes).

## Alarm Widget Properties

The dialog follows the General Dialog Rules (Skynet Rules section 18):

- **Label** is first and **can't be blank**. **Show label** switches it on or off on the Tab. The red **⬆** opens a bigger
  box (2 lines) to type it in, and the red **⬢** opens the **Label attributes**: Label, Visible, Font size, Font, Bold, Fore
  color, Back color and Alignment.
- **Name**: a new Alarm's Name follows its Label (`alm_` + the Label) until you type a name of your own. It can't be blank.
- **Alarm**: the Kind of alarm (Brew Flow 1, Hop 2, Pre-Hop 3, General 4, Sound only 5), its timer or Hop Alarm, and the sound
  and Repeat. These work as before (see Alarms and sound).
- **Graphic**: the layers above.
- **Alarm Chain**: steps that change its colors, pictures and sound, so one Alarm does the work of many stacked ones. Every
  choice starts on **No Change**. See [The Alarm Chain](172-alarm-chain).
- **Properties**: Hidden Locked, Tab, X, Y, Width, Height and Lock. Visible is automatic (above).
- **COPY** saves it and makes a copy on the 🔨 Build Tab. The orange **?** lists its Properties and Attributes.
- **✖ Cancel** in the ⬆ and ⬢ pop-ups asks first when something was changed: discard the changes, or go back (Rule 18.11).

## In a Process

```
alm_Hops = On                 // sound it
alm_Hops.back = "Red"         // Layer 4 of a Basic Skynet Alarm (behind the text of a User or Pre-Hop Alarm)
alm_Hops.fore = "Yellow"      // Layer 3: the bell
alm_Hops.back = ""            // back to what its Properties say
alm_Hops.step = 2             // step 2 of its Alarm Chain (or alm_Hops.step = "Aroma")
alm_PreHop.string = "Get the Flavor Hops ready"   // the text of a Pre-Hop or User Alarm
alm_PreHop.playtime = 30      // it turns itself Off after 30 seconds
```

Every attribute an Alarm has is in [The Alarm attributes](195-alarm-attributes).
