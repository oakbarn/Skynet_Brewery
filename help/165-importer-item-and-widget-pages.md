# Importer: the item and Widget pages

The BruControl Importer ([Help 143](143-brucontrol-importer)) asks about each of your items in small pages, one kind at a time.
Every page works the same way, and every answer is kept a moment after you give it, so you can close the Importer and carry on later.

## The columns on every line

Words you can't change (BruControl name, Display Name, Interface, Port, Skynet Name ...) are grey; the boxes you can change are not.

| Column | What it is |
|---|---|
| Display Name | the words BruControl showed with the item; greyed when there was none (then its BruControl name is shown) |
| Label | your own words for it (HLT, Mash Tun ...). It starts as the Display Name. With none, it starts as a plain Label made from the BruControl name (MB_66_sm6004_BK_Meter_B1 starts as sm6004 BK Meter), or the kind and a number (Flow Meter 1) when nothing readable is left (a general kind such as Digital Output keeps the BruControl name, with spaces); change it here. It is the Label in Skynet, the Voice Command is made from it, and it is part of the suggested name. Never blank |
| Show | ticked: the Label is shown with it on the Tab. It starts as BruControl showed the name |
| Skynet Name | the suggested Skynet name made with your Label; it changes as you type |
| Import | ticked to start: the item is imported. Untick it to leave the item totally out, of the Schema and of the import file (its line is dimmed, and its Label may stay blank) |

The **Pumps** and **Electric Temperature Control** pages start with a note on the Label (it is usually the Voice Command as well). Several BruControl
Elements on one Port (for example a Hysteresis and a PWM) are one Heating Element, shown as **HE** with their BruControl names under it;
its Display Name is the vessel words + Heating Element (Big Mac Heating Element).

There is no "tick them all" box, on purpose. Each item must be looked at: a BruControl name is often a code only its builder
knows, like `M_6_B_1`, while its Label should say what it is in your brewery, like *HLT*.

When a page opens, its first Label box has the cursor (the first blank one, if any), so you can type at once. No Label may be blank, on
every page, the Widget pages too: untick **Import** to leave an item out instead. A box marked **(optional)** may stay blank; every other box must be filled in. A box is needed only when the
program or the board needs it to work, like the Pulses of a Hall effect flow meter. Information that has no place in Skynet is not asked. A box needed by some types only is greyed out for the others; for a type that needs it, leaving it blank brings up a
pop-up, so you fill it in or leave the page with **◀ Back**. Every list starts at **Pick one…** (Choose Probe for a Probe Type) and holds only the Skynet Panel's own choices.
**Accept ▶** marks a blank box in red and tells you how many there are.

## The Widget pages

They come right after **Your Tabs**. BruControl's **Application Elements** (things on a Workspace not wired to a board) become
the Skynet Widget that does the same job:

| BruControl | Skynet |
|---|---|
| Timer | Timer Widget |
| Alarm | Alarm Widget |
| Toggle Switch | Switch Widget |
| Button | Button Widget: a Lighted Button that a tap only turns ON; a Process turns it OFF (as in BruControl) |
| Script | Process Widget ([Help 173](173-process-widget)): shows its Process with Start / Stop; one click starts or stops it |
| Graph (Chart) | Graph Widget ([Help 159](159-graph-widget)) |
| Inspector | none: it stays a grey Placeholder |

The first page lists every kind of Skynet Widget and how many of yours become one. Then there is one page for each kind found on
the Tabs you are importing, so *Timers (1 of 1)* when Timers are the only kind.
A Widget's suggested name is `wgt_`, its kind, the Label and the Tab ID, for example `wgt_TMR_Mash~Timer_BH`.

## The item pages

One page each, in this order: **Pumps, Electric Temperature Control, Gas Burners (with its Igniters section), Temperature Probes, Valves, Flow Meters, pH Meters, Pressure Sensors
(PSI), Hydrometers, Volume Meters, Floats, Digital Inputs, Ferment Heating, Ferment Cooling, Other items.**

- A page lists only the items found in your config file: no extra lines are added here. A page with none found is skipped: Next goes
  straight past it, and the Summary lists the pages skipped (if you have any, they are easy to add in Skynet). Only the **Vessels** page can add one the Importer missed.
- **Belongs To** moves a line to the page it belongs to, for example a flow meter that landed in Other items.

| Page | It asks |
|---|---|
| Pumps | Nothing more: only what reaches Skynet is asked. A pump's model, power and Control are set in Skynet, on the pump when it is clicked |
| Electric Temperature Control | Electric heaters and coolers. **Direction**: Heating or Cooling (guessed from the name; in Skynet it sets the Hysteresis Offset's sign, minus heats, plus cools), **Primary Control** (it starts on the method BruControl ran it by), in the Panel's words: Direct, PWM, Duty Cycle, Hysteresis, PID, Deadband, Precise |
| Gas Burners | Only **Comes in as** right of the Port. Every item named for gas, a burner or propane comes here, and comes in as one **Gas Burner** (its gas valve Port), the Skynet Bundle that has its Gas Valve, Igniter and Method in one Device. **Comes in as** picks its Method: **Gas Burner: Direct (On / Off)**, **Hysteresis**, **Duty Cycle** or **Integrated** (a burner that controls and lights itself). It starts on the way BruControl ran it (PID or Deadband come in as Hysteresis, its settings kept); its probe stays for Flame Out. Its Gas Type, Igniter and Gas Valve Type are set in Skynet, on the Gas Burner when it is clicked |
| Igniters (a section of the Gas Burners page) | Only **Gas Burner it lights** right of the Port. Every output named for an igniter or spark comes here and comes in as an Electronic igniter, **DO@Igniter**, on its own Port. Pick the Gas Burner it lights (it starts on the burner named for the same vessel): it becomes that Burner's built-in Igniter, keeping its own Port, and is sparked when the Burner turns On. Leave it at Pick one… if it lights no Gas Burner you import |
| Temperature Probes | **Probe Type** (needed), the Skynet Panel's own list, starting at Choose Probe: DS18B20, PT100, PT1000, the Thermocouples, the NTC thermistors, LM35, TMP36. A probe that keeps BruControl's kind keeps BruControl's own calibration |
| Valves | **Valve type** (a must): **Motorized Valve Controlled By Skynet** or **Manual Valve**, as in the Panel. Every row starts filled in, a valve moved here from another page too. A Manual Valve keeps its Port, so it can be put back later, as in the Panel |
| Flow Meters | **Pulses per unit** (optional, from the meter's data sheet), for a pulse flow meter |
| pH Meters | **Device type** (optional): the Panel's analog sensor list (pH probe board, Analog input 0-5 V ...) |
| Pressure Sensors (PSI) | **Device type** (optional): the Panel's analog sensor and digital input lists; **Value at highest signal** (optional) |
| Hydrometers | **Hydrometer type** (needed: the Panel's Templates, Tilt, iSpindel, RAPT Pill, PLAATO ...), a Tilt's **Color** or any other kind's **Hardware ID** (needed). All three go onto the Skynet hydrometer (its Template, Tilt Color and Hardware ID) |
| Volume Meters | **Device type** (optional): the Panel's analog sensor list (Level transmitter 4-20 mA ...); **Value at highest signal** (optional) |
| Floats | **Contact**: Normally Closed or Normally Open (needed). In Skynet a Float is a Float / level switch (FULL / LOW), and Normally Closed makes it Active Low |
| Digital Inputs | **Device type** (needed): the Panel's digital input list (Switch, Push button, Toggle button, Momentary DIN / Pulse button, Latching input ...) |
| Ferment Heating | A fermentor's heater (heat wrap, heat belt or heat pad), named for a fermentor (Ferm1Heat ...) or run with a cooler on the same probe. **Primary Control**, as on Electric Temperature Control; it heats |
| Ferment Cooling | A fermentor's cooler (freezer, fridge, glycol valve or chiller), named for a fermentor (Ferm1Cool ...) or run with a heater on the same probe. **Primary Control**, as on Electric Temperature Control; it cools, so Hysteresis is recommended. A heater and a cooler on the same probe are run as one Fermentor Control (**Dead Band**). Which fermentor each one belongs to is set in the Setup Interview |
| Other items | Nothing more: Label, Show, Belongs To and Import |

Every list is the **Skynet Panel's own list, with the same words**, and every answer is set on the Skynet Device, the same way the
Panel's Add menu sets it. A box the Panel has no place for is not asked.

## Primary Control (Electric Temperature Control)

Each line has one **Primary Control** dropdown, as in the Skynet Panel: **On/Off, Speed (PWM), Duty Cycle, Hysteresis, PID, Deadband or
Precise**. It is how the item is run. For a Heating Element it is the method it
starts with, the only one the Importer needs: every other method can be picked at any time in Skynet, on the Heating Element when it
is clicked, or by a Process. Its first choice is **Direct**, full on or off.

A method that is not recommended says why first, with a **Use it anyway** button:

- **A Heating Element:** Speed (PWM) is for a pump, a fan or a motor; a heater on a PWM pin is run by Duty Cycle, PID, Deadband or Precise.

A Heating Element starts in the method picked under Primary Control. Every other method is there at run time: click it in Skynet and pick another with one button.

**A cooling system** (a freezer, fridge or glycol chiller) must not **short cycle**, turning its compressor On and Off again within a few minutes. Run it by Hysteresis with a wide enough Offset and an On delay, never by PWM or a fast Duty Cycle.

With **Direction** Cooling, the Primary Control list marks **Hysteresis (Recommended)** and PWM, Duty Cycle, PID, Deadband and Precise
**(not recommended)**, the same as the Skynet Panel. Picking one, or changing a line to Cooling while one is picked, shows a **red warning**
about short cycling once, with a button to keep it anyway. A heater (Direction Heating) has no marks. A heater and a cooler on the same probe
are run together as one **Fermentor Control**: their Primary Control shows **Dead Band (heat and cool, 2 Ports) (Recommended)**.

⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.
