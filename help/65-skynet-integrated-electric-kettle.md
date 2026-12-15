# Skynet Integrated Electric Kettle

The **Basic electric kettle** is a [Skynet_Integrated_Device](64-skynet-integrated-devices) drawn from a Skynet picture. It is the base of every Skynet Integrated Electric Kettle: later ones add fittings and a valve to it as built-in parts.

It has three holes:

- **Thermowell** (upper hole, front center): its temperature probe is built in.
- **Outlet** (lower hole, front bottom center): a plain IP, so a pipe or a fitting can join it.
- **Heating element** (hole on the right side): its heating element is built in. It glows while it is on.

The probe and the element are two Devices of their own, each with its own Port. They can never be taken out of the kettle (un-bundled). The kettle itself can still be bundled with other things.

## Making one

It is made like any other Device. In **Edit layout**, pick **Devices: Skynet > Electric kettle, basic** in the Add list and press Add. The **New Device: electric kettle** box asks, in the same order as every Device (the Blichmann Model, Skynet Rule 18.47):

1. **Label** (it starts as Kettle), with **Label Visible** under it.
2. **Interface**: the board the kettle is wired to, with the heating element's **Available Ports** beside it.
3. Under **Heating Element**: its **Control** (**PID**, **Hysteresis**, **Duty Cycle** or **PWM**), then the **Temperature Probe** in its thermowell (it starts on Choose Probe) with its **Available Ports** beside it. A 1-Wire probe (DS18B20) has its **1-Wire Index** there instead. Each Available Ports list shows the free Ports on that Interface, best first.
4. The settings of the Control picked, short boxes on one line, and **More Settings ⬢** for Active Low, Enabled at Start and Reversed (cooling).

Then press **➕ Add Device**. The kettle goes on the 🔨 Build Tab with its two Devices beside it, and its Properties open. The Devices get suggested names, for example `MB_9_PID_Kettle_Heat` and `MB1w1_1_Kettle_Temp`.

A **PID** or **Hysteresis** heating element holds the temperature its own probe reads (its Input is set for you).

## Its Properties

Double-click the kettle in Edit layout. Its Properties follow the Model (1. Label, Label Visible, 2. Tab, Layer Order, 3. Name, ..., the **Device Type** last). Besides Type, Flip, Rotate and place, **Built-in Devices** has the Interface, the heating element control and Port, and the temperature probe type and Port. Change them and Save: both Devices follow.

The two Devices can't be deleted by themselves. Deleting the kettle deletes them too.

The kettle is also in **☰ Menu > Vessel Templates** as **Integrated_Electric_Kettle_Basic**. One put on a Tab from there has no Devices yet: open its Properties and set the Interface and Ports.
