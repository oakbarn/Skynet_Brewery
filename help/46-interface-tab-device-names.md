# Interface, Tab and Device names

Every Interface and every tab has a short **ID**, and a new Device gets a name made from them. You can tell at a glance which board, port and tab a Device belongs to.

## The ID Rule

Every Interface, every Tab, and any other item you give an ID follows this one Rule:

- **Skynet always suggests one** when you make a new one. The suggestion is always unique. You may type your own instead.
- **1 to 4 characters**: letters and numbers (A to Z, 0 to 9), starting with a letter. For example `BH`, `MB2`, `F1`.
- **Unique**: no two Interfaces, and no two Tabs, may have the same ID.
- **Once saved, only an Admin can change it.** The Admin types the new ID in the Interface or Tab Settings pop-up. Before anything changes, a pop-up lists every name that will change with it. Every Device name that holds the ID gets the new ID in one Save.
- Lists show the ID first, then the name: **BH: Brew House**, **BM: Brewery Mega**.

The ID is part of every Suggested Device name, so a Device's name never goes out of date. The ID is not the item's hidden key (Design Rule #2): Skynet finds an item by its key, never by its ID. So when an ID changes, Processes, Transfers, Manifold Sets, brew history and Home Assistant all follow the new names by themselves. Two things do not follow: a Process that is running keeps the old names until it is started again, and an outside program that uses a Device's name must be changed to the new name. One that uses its Voice Command still works.

## Interface ID

An **Interface** is a board (PLC) the Devices are wired to: a Mega on USB, a Mega on Ethernet, an ESP32 and so on. Interfaces are on the **Devices** page.

- The ID is written with an underscore after it in a name: `MB_`.
- A new Interface's suggestion is the first letter of the first two words of its name. **Main Brewery Mega USB** gets `MB`.
- If that ID is taken, the suggestion is `MB2`, then `MB3`.
- You set it when you add the Interface. For example `MBUB` for the USB Mega and `MBET` for the Ethernet one.

## Tab ID

- **Sparge** gets `SP`, **Batch Hops** gets `BH`.
- A new Tab's suggestion can be changed in **Tab settings** (Edit layout, double-click an empty spot on the tab) until you Save.
- Renaming a tab keeps its ID.

## Device names

When you add a Device (anything wired to a port), the **New Device** box asks for these, in this order:

1. **Interface** (the board), listed by its full name with its ID after it, for example *Main Brewery Mega USB (ID MB_)*.
2. **Device Type** (see the list below)
3. **Available Ports**. The list shows only the pins that are free on that Interface and fit that Device Type, best first: plain pins for a relay or switch, PWM pins for a PWM output, counter pins for a flow meter, A0-A15 for an analog input. Each pin in the list says what it is kept for: **Best for True PWM: see Help**, **Counter**, **Best for True PWM + Counter: see Help**, **SPI, for RTD boards** or **OneWire probes**; a plain pin has no tag. Every PWM pin says **Best for True PWM: see Help**, for example **D5 (Best for True PWM: see Help)**. For a Device that doesn't need PWM (an On/Off Pump, a valve, a relay, a probe, or a Device on Pseudo PWM) it works, but keep it for a Device that needs PWM. You can still type another pin. In the drop-down list the PWM pins are in **blue**, and on a Mega not on Ethernet pin D10 is in **orange** with *Reserved for Ethernet: see Help* beside it (only D10 gets it) (picking it gives one warning: the Mega can then no longer be changed to Ethernet). An output port can have more than one type, see below.
4. **Label**, the text the tab shows (its **Show label** switch hides it), for example *Fly Sparge*.
5. **Suggested Name**, filled in for you from the boxes above (see below). You may type your own name instead; it must be unique.

Press **Create**. The Device is always made on the **Build Tab** first, the same way as a new Widget or Template, and its **Properties** open right away so you can set everything else. If you make several in a row, each new one sits a little down and to the right of the last, so none hide each other. Then press **✅ Finish Build ...** and pick the Tab: the Device moves there and the Tab ID is added to the end of its name.

The **Suggested Name** is filled in as you go:

**Interface ID _ Port _ General Type@Device Type ID _ Label _ Tab ID** (one underscore between the parts)

Each part of the name says one plain thing, always in the same place, so nobody has to guess which is which. Skynet keeps away from names that sound alike or mean the opposite of what they say, the confusion made famous by Abbott and Costello's [Who's on First?](https://en.wikipedia.org/wiki/Who%27s_on_First%3F) ([watch it on YouTube](https://www.youtube.com/watch?v=5FsJe4DScDs)). A sign means one thing too: a minus Offset is a minus in the dialog, the Schema and a Process alike.

The port is always in the name, and the Device Type comes third. The Device Type starts with its **General Type and an `@`**: an On/Off Pump shows its Device Type as **DO@Pump**, so in its name it is `DO@Pump` (a `:` can't be in a name, so `@` stands for it). An On/Off Pump called *Red Pump* on port 22 of the Mega `BM`, on the Brew House tab `BH`, is `BM_22_DO@Pump_Red~Pump_BH`. When the General Type and the Type ID are the same word, it is written once (`PID`, `Hys`). There is **one** underscore between each part, and a space in the Label becomes `~`, so the parts are easy to tell apart. A low temperature proportional valve called *Fly Sparge*, on port 25 of the Mega `MB`, on the Sparge tab `SP`, gets:

`MB_25_PWM@Valve_L_Fly~Sparge_SP`

Analog pins are written by their pin number, A0 = 54 up to A15 = 69, so a 10K thermistor called *Mash/Tun* on pin A0 gets `MB_54_TEMP@10KNTC_Mash~Tun_SP`. You can still type A0 or 54 when you pick the pin. A DS18B20 probe has no Port or Type part: its name starts with its **1-Wire Index**, Interface, circuit and probe number: `MB_1wire_1x1_HLT_HL` is probe 1 on 1-Wire circuit 1 of Interface MB. An Index can belong to one Device only ([1-Wire probes: circuits and Indexes](234-1-wire-probes)).

How the Label is turned into the name part (the Label itself stays exactly as you typed it):

- Control characters and emoji are left out, and spaces at the start and end are dropped.
- Each of `< > : " / \ | ? * . ,` becomes `~`. *Fly/Sparge In* becomes `Fly~Sparge~In`.
- Spaces become `~` too, so the `_` only separates the parts of the name: *Mash Tun* becomes `Mash~Tun`.

More rules:

- **No spaces in Device names.**
- If the name is already used, a number goes after the Label: `MB_25_DO@Pump_Wort_2_BH`.
- An Admin can type a name of their own instead. It is checked: it must not be used by any other Device or Widget.
- A name with `~` or `@` in it works in a Process as it is, with no quotes: `MB_25_DO@Valve_E_Fly~Sparge_SP = true`.
- Every special character and what it does in a name: [Special characters in names](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Special_Characters.md).
- While a new Device is not saved yet, its name keeps following the suggestion if you change the Label, Device Type or Tab in its properties. Once you type your own name, it stays.
- **One Interface Port, one Device**. Two Devices can't use the same port on the same Interface. A heater is one Heating Element and you pick its heating method ([One Heating Element, pick how it heats](150-heating-method)).
- **Older Schemas:** two Devices that already share a port keep working (the last one turned on wins, the others on that port are turned off) and can still be saved. No new ones can be made.

## What the Suggested Name tells you

Skynet always provides a Suggested Name which is the Skynet preferred naming convention. That convention tells you a lot about the
Device (or Widget) just by the name alone. A Red Pump on Port 15 of the Interface BM (Brewery Mega), on the Brew House Tab BH:

| Part | In the name |
|---|---|
| Interfaceid | **BM**_15_DO@Pump_Red~Pump_BH |
| Port | BM_**15**_DO@Pump_Red~Pump_BH |
| Type | BM_15_**DO@Pump**_Red~Pump_BH |
| Label | BM_15_DO@Pump_**Red~Pump**_BH |
| TABid | BM_15_DO@Pump_Red~Pump_**BH** |

From the above BM_15_DO@Pump_Red~Pump_BH OakBarn Brewmeister knows that the Device Red Pump is connected to Interface BM (Brewery
Mega {Arduino}), on Port 15, Pump Type, labeled as Red Pump, and finally on Tab BH (Brew House Tab).

**Predictive Text**: in a Process you never type this long name. Type BM and the List Box shows only the Devices on the BM
Interface; pick Red Pump from it. The Suggested Name is what makes that work.

In Skynet a name can be changed quite easily: each name has its own **💾 Update to Suggested** button, and
**🏷 Suggested Names** converts many at once (below). More in
[The Name of a pump](115-pump-device-properties#the-name).

## Convert all names to Suggested Names

In **Edit layout**, an Admin presses **🏷 Suggested Names** (on the Edit layout bar). A list shows every Device and Widget, on every
Tab, whose Name is not its Suggested Name: its Tab, the Name now and the Suggested Name. Each one starts ticked; untick any you want
to keep (**☑ Tick all** and **☐ Untick all** help). Press **💾 Convert**, then **Save layout**. Every Process that uses a name is
changed to the new name for you, and Clones follow their parent. **Exit** without saving keeps the old names.

Not in the list: Integrated Instances (their names are VesselName.DeviceName), and things with no Suggested Name, such as vessels,
pipes, fittings and Text.

## Pins kept for RTD and OneWire probes

Some probes share pins on the board. On an Arduino Mega with the Skynet sketch:

- **RTD and thermocouple probes** (PT100, PT1000, MAX31855 / MAX31856 boards) all use the **SPI pins 50, 51 and 52**. Each board also has one pin of its own, its chip-select (CS) pin, and that is the Port in its name, for example `MB_48_TEMP@RTD_HLT_HL`. For a **thermocouple** the CS pin can be any free pin except 50, 51 and 52. For an **RTD** (PT100 / PT1000, MAX31865 board) on an Arduino Mega the CS pin can **only** be **D14-D17, D22-D39, D41-D43, D47-D49 or D53**. Those pins are not PWM, counter, SPI, OneWire (40) or Ethernet shield (4, 10) pins. The pin list in the New Device box and in the RTD's Properties shows only those pins, and the panel refuses any other pin with a message. **One exception:** an RTD that comes in from the Importer's file keeps the CS pin it is already wired to, for good, so nothing is rewired. Moved to another pin, or a new RTD, follows the list again.
- **DS18B20 (OneWire) probes** share the data pin of their **1-Wire circuit** (the first one on a Mega is usually **pin 40**). An Interface can have more circuits, each on its own pin. Each probe gets its 1-Wire Index in its name instead (`MB_1wire_1x1`).

What the panel does:

- **Blocked:** once an RTD or thermocouple is on an Interface, pins 50, 51 and 52 on it can't be used by anything else. Once a 1-Wire circuit is set up, its pin can't be used by anything else.
- **Heads up:** if no such probe is there yet and you put something else on pin 50, 51, 52 or 40, the panel asks first. It tells you that while that Device is on the pin, you can't add RTD, thermocouple or DS18B20 probes to that Interface. Press **Cancel** to pick another pin.
- **Not allowed the other way round either:** if a pump already sits on pin 51, you can't add an RTD to that Interface until you move the pump.

On a Mega on **Ethernet**, pin **D10** belongs to the Ethernet shield and can't be used by any Device (see Help: Connection ratings). Pin **D4** is the shield's SD card pin: you may use it, but the panel warns you: SD Card Not Supported. Never insert an SD Card!

Tip: keep pins 40 and 50-52 free, even if you have no such probes yet. Then you can add them later without rewiring.

### PWM and counter pins

A Mega has only 15 **PWM pins** (2-13, 44-46), for pump speed, SSR power and the like, and only 6 **counter pins** (2, 3, 18, 19, 20, 21), for flow meters. If you put a Device that doesn't need them (a relay, a switch, a valve) on one of those, the panel gives you a heads-up and names a free pin that fits it better, for example *Pin 14 is free and fits it*. A PWM output on pin 2 or 3 is offered a PWM pin that isn't a counter pin, and a flow meter on 2 or 3 is offered 18-21.

Press **OK** to keep your pin anyway, or **Cancel** to go back and pick another one. Once no better pin is free, there is no heads-up any more.

## Device Type IDs

Every Device Type ID means one thing. The **General Type** in front says what kind of port it is on, so the same ID is used on every kind of port: a Pump is `DO@Pump` on an On/Off port and `PWM@Pump` on a PWM port (its speed). The Device Type box shows it the same way. A Heating Element is `H_Element`, e.g. `MB_25_DO@H_Element_HLT_BH`, whatever heating method it uses.

**Temperature:** `1W` DS18B20, `RTD` PT100 / PT1000, `TC` thermocouple, `10KNTC` 10K NTC thermistor (BCS-462 type), `5KNTC`, `50KNTC`, `100KNT` (100K, the 3D printer type), `NTC` any other thermistor, `LM35`, `TMP36`.

**Heating elements:** `PID`, `DutyCy` duty cycle, `Hys` hysteresis, `H_Element` Heating Element (its method picked by a click or a Process): `DO@H_Element` on an on / off output, `PWM@H_Element` on a PWM output, `AO@H_Element` on a 0-10 V power controller (SCR / SSVR).

**Direct on / off:** `DO`, `H_Element` Heating Element, `Pump`, `CPMP` Cool / Warm Pump (one pump a temperature switches, with a Method, [Help 164](164-cool-warm-pump)), `M_L_Vlv` low temperature manual valve, `Valve_E` electric valve (motorized ball valve, low temperature), `M_H_Vlv` high temperature manual valve, `Valve_E_H` high temperature electric valve, `Valve_Sgas` solenoid gas valve, `Mtr` motor, `LED`, `Light`, `E_Alm` electric alarm, `Fan`, `Chill` chiller / glycol / fridge compressor, `HtPad` fermentor heat wrap or pad, `Ignit` burner igniter.

**Direct inputs:** `DI` plain, `Float` (true while the float is made, false with no voltage), `DIN` momentary push button, `PB` push button (ON only while held), `Toggle`, `Latch` (ON until reset), `FlowSw` flow switch, `Intlk` door / lid / safety interlock, `EStop` emergency stop, `Leak` leak sensor, `Count` pulse counter.

A **DIN** gives one trigger per press, however long the button is held, and a second or third press within **3 seconds** does nothing. You can change the 3 seconds in its properties (*Pulse: lockout*). A new button starts with ☰ Menu > Default settings > **Push Lockout (s)**.

**PWM:** `PWM` plain, `H_Element` heating PWM, `Valve_L` low temperature proportional valve, `Valve_H` high temperature proportional valve, `Pump` pump speed, `Fan` fan speed, `Mtr` motor speed, `LED` LED / light dimmer (shown as `PWM@Pump` ...).

**Analog outputs (0-10 V, 4-20 mA):** `AO` plain, `H_Element`, `Valve_L`, `Valve_H`, `Pump`, `Fan`, `Mtr` (shown as `AO@Pump` ...).

**Analog inputs:** `AI` plain, `Pres` pressure, `Level`, `Vol` volume, `PH_Met` pH meter.

**Others:** `FlowM` flow meter, `Scale` scale (load cells), `Step` stepper motor.

**Kept for later** (Skynet can't read these yet): `DHT11`, `DHT22`, `Hydro` (a Tilt or any other hydrometer).

**Virtual ports.** Some Devices have no pin of their own, so they get a virtual port: hydrometers `200`, `201` .... A OneWire probe has its 1-Wire Index (`1w1_1`) instead. A Tilt would be named like `MB_200_Hydro_Red_Tilt_FE`.

## Thermistors

An NTC thermistor is read on an analog pin with a series resistor, using its **ohms at 25 °C** and its **Beta** value from the data sheet. The Add list has 10K (Beta 3950), 10K BCS-462 (Beta 3977), 50K and 100K ready; for any other one pick **NTC** and type its numbers. The temperature is worked out in °C, and each probe shows **°F or °C**, whichever you pick in its properties.

## Devices you already have

Devices made before this keep their names, so your Processes still work. Their old type codes (`PmP`, `VlV` ...) are changed to the new Device Type IDs by themselves. Their properties show the **Suggested Name**; you can give it that name with **✏ Change name** beside the **Name** if you like. Your Processes are changed to the new name by themselves when you save the layout (see [Renaming Devices and Widgets](53-renaming)).

Interfaces and tabs from before get an ID by themselves the first time the Schema opens. When an Admin changes an ID, the Device names change with it, so a Device's name always matches its Interface and Tab.

## Who can change things

Only an **Admin** can edit a Schema: add or change Interfaces, Devices, Widgets and tabs, or move graphics in **Edit layout**. Operators run Processes and switch things; Viewers watch.

See also [Devices and boards](03-devices) and [Login, users and passwords](10-login).

## No free PWM pin

A Device that needs true PWM (a PWM output, a PID or Deadband on a PWM pin) is offered only PWM pins; every other Device is offered only
the pins that can't do PWM, so the PWM pins stay free. When none of those is free, the PWM pins are offered, marked **Best for True PWM: see Help**. If the Interface has no free PWM pin left, a pop-up gives two choices:

1. **➕ Add an Interface**: add another board, and the Add Device box comes back with it picked.
2. **Use Pseudo PWM on a plain pin**: the Brain turns the pin fully on for the Device's % of every second and off for the rest (50 % = ½ s on,
   ½ s off). A heating element on an SSR heats the same on average, but a pump or fan surges and slows each second and an LED blinks.
   Its Properties say it is on Pseudo PWM. An Analog output can't use it.

