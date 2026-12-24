# Mash Delta and Fermentor Deltas

A **Delta** shows how far a temperature is from where it should be: the reading minus the Setpoint. It is a **Value Widget** with
**Temperature Delta** On (Skynet Rule 2.90).

| It shows | Color | When |
|---|---|---|
| **−2.0 °F Cold** | Blue | below the Floor |
| **+0.4 °F On Temp** | Green | between the Floor and the Roof |
| **+1.6 °F Hot** | Red | above the Roof |
| **---** | Grey | nothing to show: no mash running, the fermentor is Off, or the probe has no reading |

The sign and the word always say the same as the color, so you can read it without the colors.

## Floor and Roof

- The **Floor** is the Setpoint minus the **Band**, the **Roof** the Setpoint plus the Band. The Band starts at **1 °C**, which shows
  as **1.8 °F** when your Units are US. It is a difference, so there is no 32 in it.
- A **Hysteresis heater** on the same probe turns On at the Setpoint plus its Offset and Off at the Setpoint. When it turns On at the
  Floor or lower, the Floor moves to 0.5 °C below where it turns On, so a normal heating cycle stays Green.
- A **cooler**, and a **Fermentor Control's** Cool Offset, move the Roof the same way; its Heat Offset moves the Floor.
- Once it is Blue or Red, it turns Green again only 0.2 °C inside the line, so a reading that sits on the line does not flicker.
- Green means **the probe** reads on temperature. A mash can still have hot and cold spots: stir and check by hand when in doubt.

## The Mash Delta on Brew Day

- The **Brew House** Tab has a **Mash Delta** under the mash tun's probe.
- When the mash starts, the Brew Day sets its Setpoint to **Mash Step 1**. While it raises the mash to Step 2 or Step 3, the Setpoint
  is that step's temperature, so it reads **Cold** until the mash gets there.
- At **Mash Steps Done**, and when you Stop or start a New Brew Day, it goes back to grey **---**.
- In your own Process: `wgt_VAL_Mash~Delta_BH.setpoint = skn_rcp_Mash_Step_1_Temp` sets it, and
  `wgt_VAL_Mash~Delta_BH.setpoint = NULL` clears it.

## Fermentor Deltas

- Each **Fermentor Control** has a **Fermentor Delta** beside its probe. It follows the Fermentor's Setpoint while the Fermentor is
  On. Off (empty or idle), it is grey.
- A **cold crash** or any big change of Setpoint reads Red or Blue until the beer catches up. That is expected.

## Its Properties

- **Temperature Delta**: On makes any Value Widget a Delta.
- **Delta Probe**: the probe it follows. **Mash Tun** follows the mash tun's own probe. **None**: a Process sets the value.
- **Band (±)**: how far from the Setpoint is still On Temp, typed in your Units.

## Imported from your .brucfg file

An Inspector from your old setup that showed a temperature difference, such as **MashTempDelta**, comes in as a plain Value Widget, set by
its own Process, with no colors: its old sum may not match Skynet's. To color it, turn **Temperature Delta** On and pick its **Delta
Probe**, then take out the lines in its Process that set it: Skynet then works it out itself.
