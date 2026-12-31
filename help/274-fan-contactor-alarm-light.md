# Fan, Contactor and Alarm Light

Three Devices on an output Port, each with its own picture and its own Properties: a **Fan**, a **Contactor** (or **Safety Relay**) and
an **Alarm Light**. Each is one Device on one Port. Add one with **Add Device > Devices: outputs**. The Importer has a page for
each: **Fans**, **Contactors** and **Alarm Lights**.

## Fan

A hot break fan, a vent or a cooling fan. A click turns it On or Off, and a Process can too (`Hot_Break_Fan = on`). On a PWM Port it is a
Fan speed (PWM@Fan).

## Contactor or Safety Relay

Some breweries power a heater through a Contactor or a Safety Relay that must be On before the heater gets power, as well as the heater's
own On / Off. **Which one** says which you have; both work the same way in Skynet.

- **Each heater says which one powers it.** A Heating Element's Properties (a RIMS Tube's heater too) have **Contactor or Safety Relay**:
  **None**, or one of your Contactor Devices. One Contactor may power several heaters. The Contactor's own Properties show the heaters
  that name it under **Powers**.
- **A Process turns it On first.** When a Process turns one of those heaters On, Skynet turns its Contactor On first, then the heater.
  When a Process turns the heater Off, the Contactor goes Off too, once no other heater it powers is On.
- **A click does not.** Clicking a heater On never turns its Contactor On: you turn the Contactor On yourself, as your own safety step.
- **Turned Off by hand.** If you turn the Contactor Off while its heater is On, Skynet leaves it Off and says once that the heater has no
  power. The next time a Process turns the heater On, the Contactor goes On again.
- **Always Off together.** `all_heaters_off`, Brew Day Stop and Emergency Off turn every Contactor Off with the heaters.
- A heater with **None**, and a brewery with no Contactor, runs every step exactly as before.
- **In the Setup Interview.** On a vessel's **How is Vessel 1 heated?** page (or **How is the vessel heated?**), an electric heat (an Internal Electric Element, a Bottom Heater, an
  Electric Stove Top or a Hot Plate) under **Skynet Control?** has a **Contactor or Safety Relay?** Tick Box under it. It starts unticked.
  Ticked, the Contactor or Safety Relay gets its own row on the **Match each Device to a Port** list, after the heater, and **⚙ Set** picks
  its Interface and Port. When another vessel's Contactor is already saved, **⚙ Set** asks first: **Use** that one (one Contactor powers
  both vessels' heaters, one Device on one Port), or **A new one, on a Port of its own**. **✋ None** on its row unticks it. When the
  brewery is built, each heater names its vessel's Contactor.

## Alarm Light

A light that gets your attention, such as a rotating beacon, on one Port. **Comes on with it** says what you have:

| Choice | What it is |
|---|---|
| **Light Only** | The light alone (the start) |
| **Light and Integral Horn** | A light with a horn built in |
| **Light and Integral Siren** | A light with a siren built in |
| **Light and External Horn (same Voltage)** | A light and a separate horn on the same Port |
| **Light and External Siren (same Voltage)** | A light and a separate siren on the same Port |

It only says what you have: Skynet turns its one Port On and Off the same way. A Process turns it On (`Alarm_Light = on`) to call you, and
an Alarm can turn it On with the Alarm: pick it as the Alarm's **Digital Output 1** or **2**, and it goes On while the Alarm is active and
Off when it stops.

## After an import

The pop-up **What each On / Off Port runs** (after **Vessel parts**) has a column for each: **Fan**, **Contactor or Safety Relay**,
**Igniter**, and **Light** with **Siren** and **Horn**. Each row starts ticked from what the Importer found, so a Port you set on its
**Fans**, **Contactors**, **Alarm Lights** or **Igniters** page is not asked again. One Tick per row, except Light:

- **Light and Siren**, or **Light and Horn**: one Alarm Light on that one Port, starting on **Light and Integral Siren** or **Light and
  Integral Horn**. Change it to External in its Properties. Siren and Horn can't both be ticked.
- **Light** alone: an Alarm Light, **Light Only**, when its name says alarm (or the Importer made it one); otherwise a plain light.
- **Siren** or **Horn** alone: only that, a siren or a horn.
- **Contactor or Safety Relay**: pick the heater it powers in that heater's Properties.
