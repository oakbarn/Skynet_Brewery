# Ferment Chiller and Manual Glycol Chiller

A glycol chiller cools a tank of glycol with a compressor; pumps or valves send the cold glycol to the fermentor coils or
jackets and back. Skynet has two kinds of glycol chiller (Skynet Rule 6.48). Both show the same Skynet glycol chiller picture, with a
**Glycol Return** IP on the left and a **Glycol Out** IP on the right, so hoses and pipes join them. Glycol passes through its tank
the same as through a pipe: the pump on its line moves it.

A glycol chiller is not a wort chiller. A plate, counterflow or immersion chiller is still the same as a pipe, with no On or Off.

## Ferment Chiller (a Device)

A **Ferment Chiller** is one Device on one Port of an Interface (a relay, SSR or contactor). Add it with **Add Device** >
**Ferment Chiller**. Its Device Type ID is **FChill**, for example `MB_D7_DO@FChill_Glycol_FR`.

Double-click it. Under **Ferment Chiller: its Method** pick how it runs:

- **Direct**: just On or Off (100 % or 0 %), by a click or a Process. Use it for a chiller with its own thermostat on a switched plug.
- **Hysteresis**: it cools by its **Temperature Probe** (the glycol). It turns On above the **Setpoint** by the **Offset**, and Off at
  the Setpoint. The Offset of a chiller is always plus. **On delay** waits before it turns On again: it starts at 300 seconds
  (5 minutes) so the compressor never short cycles.
- **Duty Cycle**: it runs for a % of each cycle. It is marked *(not recommended)*: switching a compressor in short windows wears it
  out. A red warning shows once before you use it.

Tick **Hysteresis allowed too** or **Duty Cycle allowed too** to switch between them with one click on the Tab, or from a Process.

## Manual Glycol Chiller (a Widget)

A **Manual Glycol Chiller** has its own thermostat and is plugged into a wall outlet: no Interface or Port turns it. Add it with
**Add Widget** > **Manual (you do it by hand)** > **Manual Glycol Chiller**. Its Widget Type ID is **MGly**, for example
`wgt_MGly_Glycol~1_FR`.

A click on it, or a Process line, shows a pop-up asking you to turn it On or Off by hand and press **Done**; only then does it show
On or Off, and a Process waits for that Done.

## From an imported file

In the Setup Interview, the pop-up **What each On / Off Port runs** has a **Glycol Chiller** column. Tick it for the Port your glycol
chiller is plugged into: it then becomes a Ferment Chiller, named like `LR_18_DO@FChill_Chiller`. Skynet ticks it for you (shaded) when
the name says glycol or chiller and is not a pump, a valve or a wort chiller; check it.

## In a Process

The words are the same as a Heating Element's:

```
MB_D7_DO@FChill_Glycol_FR.method = "Hysteresis"
MB_D7_DO@FChill_Glycol_FR.setpoint = 28
MB_D7_DO@FChill_Glycol_FR.onoffset = +2
MB_D7_DO@FChill_Glycol_FR = On
wgt_MGly_Glycol~1_FR.state = true
```

⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.

## With the Fermentation Schedules

One glycol chiller serves the fermentors. A **Ferment Chiller** (a Device) turns On by itself when the first fermentor starts its
Fermentation Schedule, and stays On while any fermentor is using it. A **Manual Glycol Chiller** (a Widget): the Process asks you to turn
it ON by hand, then press Done. Skynet **never turns the chiller off by itself**: when a fermentor is emptied (Dirty) and no other fermentor
has beer in it, you are asked: **Keep it On** (a unitank or a brite tank may still need it) or **Turn it OFF** (for a Manual one: **I
turned it OFF by hand**). With no answer it stays On. Emergency Off is not changed.

A Fermentor Control brought in by the Importer (named after its probe, like Ferm1 Temp Fermentor) is found by its probe, so the
Fermentation Schedule sets its temperature like one Skynet made.
