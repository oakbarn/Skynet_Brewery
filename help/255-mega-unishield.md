# BruControl MEGA UniShield

The **BruControl MEGA UniShield** is a shield that a Mega format board plugs into: an **Arduino Mega 2560**, an **Arduino Due** or an
**Adafruit Grand Central M4**. The board still runs its own Skynet program. The UniShield adds **48 driver outputs** that switch power
straight to a motorized valve, a relay or contactor coil, or a small DC pump, so most low-current DC loads need no relay board.

## Setting it up in Skynet

1. Add the Interface as usual (**Devices page > 🔌 Interfaces > ➕ Add Interface**) and pick its **Board**: Arduino Mega 2560, Arduino
   Due or Adafruit Grand Central M4.
2. In **Shield**, pick **BruControl MEGA UniShield**. The Shield box is only there for those three boards.
3. Pick the **Connection**. **USB** is the safest. An **Ethernet** shield stacks on top of the UniShield's Riser board and takes pins
   4, 10 and 50, 51, 52, so those Ports are not offered. **WiFi** goes through Skynet's ESP32 bridge on pins 18 and 19.

## Its limits

From the UniShield's Product Note:

| What | Most it can switch |
|---|---|
| One driver output (a D terminal) | 2.5 A |
| One driver (4 outputs) | 5 A |
| One bank (VA, VB, VC or VD: 3 terminals, 12 outputs) | 12 A |

Each bank has its own power terminal, so one bank can run 24 V valves and another 12 V relays. A D terminal puts out its bank's
voltage when it is **On**, so it is **Active High only**: Invert (Active Low) works only on a **P** pin, which goes straight to the
board's own pin and can only carry a few milliamps.

## Running amps

Each Device has **Running amps (A)** in **⬢ Pin attributes**: the current it draws while it is on. Read it off its label, or work it out:
watts ÷ volts = amps. A 2 W motorized valve draws about 0.17 A on 12 V and about 0.08 A on 24 V.

On a UniShield, Skynet warns **once** when a Device there is set to **Invert**, or its **Running amps** is more than **2.5 A**, both
when you add or change it and in the [Wiring Table](253-wiring-table). Then you decide. Anything bigger than 2.5 A (an element, a
large pump) goes on a relay or contactor, with only the coil on the UniShield.

**Not checked yet:** the 5 A per driver and 12 A per bank totals. Skynet needs the UniShield's wiring map (which Port is on which
terminal) for those. Twenty valves at 0.17 A each are only about 3.4 A in all, so valves alone are far below them.

⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.
