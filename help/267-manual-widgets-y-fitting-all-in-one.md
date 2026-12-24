# Manual Widgets, the Y fitting and the All in One

These were marked "coming" in the Importer's word list. They are in the Panel now (Skynet Rule 5.51).

## The Manual Widgets

Each one is drawn on a Tab like the real thing, but no Interface or Port turns it. A click on it, or a Process line such as
`wgt_MGB_Burner~1_BH.state = true`, shows a pop-up asking you to do it by hand. It changes, and the Process goes on, only
when you press **Done**.

- **3 Way Valve (MV3):** a 3-Way L-Port ball valve with a hand lever. It has three IPs: **In**, **A** and **B**.
  Off = In to A, On = In to B. The end it is not turned to is shut, so the flow on the Tab goes only the way it is turned.
- **Gas Burner (MGB):** a burner you light by hand with a match or lighter. The pop-up says **LIGHT** or **TURN OFF**, and
  under Done: *You, the end user, are solely responsible for safety. Follow all the gas safety instructions from your gas supplier.*
- **Gas Igniter (MGI):** an igniter you work by hand, like a push button spark.
- **RO Valve (MRO):** the valve of a Reverse Osmosis water filter. It works like the Tap Water Valve: water comes out of it when
  it is open, and its flow is Blue.

Add them in **Edit layout** > **Add Widget** > **Manual**. The 3 Way Valve, the RO Valve and the Gas Burner are in the **Valves**
list too. Like every new Widget they are made on the 🔨 Build Tab first.

## The Y fitting

A pipe fitting shaped like a **Y**: a stem and two arms at 45°. Its name is **Y_1**, **Y_2** ... Flow goes any way through it,
like a Tee. Add it in **Edit layout** > **Elbows, Tees ...** or **Add Widget** > **Fitting**. The turn buttons turn it.

## The QD Hose

The Quick Disconnect hose was already in the Panel: **Draw QD hose** on the Edit layout bar. Its name is **Hose_1**, **Hose_2** ...
See [Quick Disconnects and QD hoses](127-quick-disconnects-and-qd-hoses.md).

## The All in One

**Add Widget** > **Manual** > **All in One** (or the **Vessel** list) opens one pop-up with three musts:

1. **Graphic:** which All in One it is: BrewZilla Gen 3, BrewZilla Gen 4, Grainfather, Anvil Foundry or any other make. A BrewZilla
   comes with its own Controls and valves, set by hand ([DigiBoil and Brewzilla](158-digiboil-and-brewzilla.md)). A DigiBoil is an
   electric Kettle, not an All in One: it has its own row in the **Vessel** list.
2. **Label:** shown on the Tab, and used in the words a Process shows you. For example, with the Label **BrewZilla**, the
   Strike Water step says *Set the temperature on your BrewZilla to 162 °F*. Change the Label and the words change with it.
3. **Size:** how much it holds, in your Units (gallons or litres).

**✔ OK** stays ⛔ until all three are filled in.

What it has (controller, pump, outlets, grain holder and heater switches): see [All in One attributes and heater switches](268-all-in-one-attributes-and-heater-switches.md).
