# Skynet Integrated Devices

A **Skynet_Integrated_Device** is one item with Devices built into it. The first one is the **RIMS tube**: its heating element and its temperature probe are part of it. The second is the [Basic electric kettle](65-skynet-integrated-electric-kettle). A **Skynet_Integrated_Widget** is one with IPs built in, like the [Skynet Fittings](60-skynet-fittings) (elbows, tees).

An Integrated item can be bundled with other things, but what is built into it can never be taken out of it (un-bundled).

## RIMS tube

The RIMS tube has one picture (no choice): TC openings at the top left (wort in) and at the bottom (wort out), each with its IP built in, the thermowell and its probe in the left end, the heating element in the right end with its housing, and the power cord to the AC supply.

### Making a RIMS tube

It is made like any other Device. In **Edit layout**, pick **Devices: Skynet > RIMS tube** in the Add list and press Add. The **New Device: RIMS tube** box asks, in the same order as every Device (the Blichmann Model, Skynet Rule 18.47):

1. **Label**, with **Label Visible** under it.
2. **Interface**: the board the RIMS tube is wired to, with the heating element's **Available Ports** beside it: the same Choose Port dropdown as every Device, showing the free Ports on that Interface, best first.
3. Under **Heating Element**: its **Control** (**PID**, **Hysteresis**, **Duty Cycle** or **PWM**), then the **Temperature Probe** in its thermowell (it starts on Choose Probe) with its **Available Ports** beside it. A 1-Wire probe (DS18B20) has no Port: its **1-Wire Index** takes that place.
4. The settings of the Control picked, and only those. Short boxes share a line: **Kp, Ki, Kd** on one line, **Max Output % and Max Integral %** on the next, **Calc Time and Output Window** on the next.
5. **More Settings ⬢**: Active Low, Enabled at Start and Reversed (cooling). A RIMS tube rarely needs them, so they wait behind the ⬢.

Then press **➕ Add Device**. The RIMS tube goes on the 🔨 Build Tab with its two Devices beside it, and its Properties open. The Devices get suggested names as usual, for example `MB_9_PID_RIMS_Heat` and `MB1w1_1_RIMS_Temp`.

A **PID** or **Hysteresis** heating element holds the temperature that its own probe reads (its Input is set for you).

### Its Properties

Double-click the RIMS tube in Edit layout. Its Properties follow the Model: the lock and Visible on the title line, 1. Label, Label Visible, 2. Tab, Layer Order, 3. Name, then the Type, its own settings below, Flip and Rotate, X Y Width Height on one line and the **Device Type** last. Its own settings are:

- **Interface**: the board it is wired to, with the heating element's **Available Ports** beside it.
- **Heating Element**: its **Control** (PID, Hysteresis, Duty Cycle or PWM), the **Temperature Probe** in its thermowell with its Port (or its 1-Wire Index), and the settings of that Control (for a PID: Setpoint, Kp, Ki, Kd, Max Output and so on). Change the Control and the settings below it change to match. A PID or Hysteresis element holds the temperature its own probe reads.
- **More Settings ⬢**: Active Low, Enabled at Start and Reversed (cooling).

Save, and the heating element and its probe follow. One whose name is still the suggested one gets the new suggested name.

The RIMS tube is not a bundle: like an elbow, its IPs are built in and stay on its openings, and it has no Bundled switch. Its heating element and probe can't be deleted by themselves; deleting the RIMS tube deletes them too. A new RIMS tube is named from its Label (RIMS, RIMS_2 ...).

A RIMS tube put on a Tab from **☰ Menu > Equipment Templates** (the **RIMS_Tube** Template) has no Devices yet: open its Properties and set the Interface and Ports.

## Thermowells

A **Thermowell** is a Temperature Device drawn as a TC 1.5 thermowell. There are three: **Short**, **Medium** and **Long**. Pick **Devices: Skynet > Thermowell, Short** (or Medium, Long) in the Add list. A pop-up asks **2a. Type of Temperature Probe** in it (a drop down starting on Choose, then OK); then the New Device box goes on as for every Device (Interface, Device Type, Available Ports, Label).

## Skynet TC 1.5 fittings

The Skynet Fitting Templates use the Skynet TC 1.5 drawings, with rounder bends: **Elbow_90**, **Elbow_45**, **Tee** (an equal tee), **End_Cap** and the new **Instrument_Tee**, a short tee with a short, narrow branch for a probe or a gauge. Fittings already on a Tab keep the picture they had.
