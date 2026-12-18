# Step by Step: Wire a Motorized Ball Valve

A **motorized ball valve** opens and closes by its own small motor. The common kind has **3 wires**: power +, a **control** wire, and GND. Power on the control wire opens it; power off closes it. This guide wires the **HLT out** valve of the 3 Vessel sample on Port **D24**.

> **⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.** (Rule 6.20)

> **You are responsible for your own safety.** This guide shows a simple, very general way to wire this part. It cannot know your wiring, your parts or your electrical layout. Read each part's own data sheet before you wire it, and have a Licensed Electrician do or check anything on AC (wall) power. Wire with the power off and the board unplugged.

The example board is the **Arduino Mega 2560**, the standard Skynet board. Other boards are wired the same way: only the Port names change (see [Skynet Boards](206-skynet-boards)).

## You need

- One free **Port** (the sample's HLT out uses **D24**).
- One **relay module** channel ([Step by Step: Wire a Relay Board](215-step-by-step-wire-a-relay-board)).
- One **12 V or 24 V DC power supply**: the valve's volts (one supply runs many valves).
- One **motorized ball valve**, 3 wire, one control wire (its wiring is on its label) (see [Motorized Ball Valve](13-glossary#motorized-ball-valve)).

![Wiring: Wire a Motorized Ball Valve](help_pictures/Step_Wire_MBV_01_Wiring.svg)

## Step 1. The relay

Wire the relay board to the Mega, with its **IN** on Port **D24**.

## Step 2. Always-on power

Wire the supply's **+V** to the valve's **power +** wire, and also to the relay's **COM**.

## Step 3. The control wire

Wire the relay's **NO** to the valve's **control** wire.

## Step 4. Ground

Wire the valve's **GND** wire to the supply's **-V**.

## Step 5. Add the Device in Skynet

Add it as in [Step by Step: Add a Device](207-step-by-step-add-a-device): pick **Valves** > **Motorized Ball Valve, open / closed (relay)** on Port **D24**.

## Step 6. Check it

Turn the Device On: after a few seconds the valve turns open. Off: it turns closed. If it does the opposite, your valve is a "power to close" kind: swap to its other wire as its label shows.

## Other kinds of motorized valves

Two wires alone don't tell you how a valve works. Before you wire one, check its label or wiring diagram for its **volts**, **AC or DC**, and whether it is **normally open** or **normally closed**. Turn the power off before you work on the wiring.

| Your valve | How it works | Ports in Skynet |
|---|---|---|
| **3 wires: power +, one control wire, GND** (this guide) | Power on the control wire opens it | One |
| **3 wires: a common wire, an Open wire and a Close wire** | Power between the common and the Open wire opens it; between the common and the Close wire closes it. The polarity is never reversed | Two (**Dual Throw**) |
| **2 wires, spring return** | Power moves it; a spring moves it back when the power is off | One |
| **2 wires, reverse polarity (DC)** | Swapping + and - opens or closes it; it stays where it is with the power off | One, through a relay with NC and NO contacts, or two with an H-bridge |
| **5 wires** | Two motor wires run it like a reverse polarity valve; the other wires only tell open and closed (they light a lamp). Skynet does not use them | Like reverse polarity |

### A common wire, an Open wire and a Close wire

Wire the common wire to the supply's **-V**. Wire the **Open** wire through one relay (its **NO**, with **COM** on **+V**) on Port **D24**, and the **Close** wire through a second relay on Port **D25**. In the Device's Properties, ⬢ Pin attributes, set **Dual Throw: second Port** to **D25**: Skynet then turns on D24 to open and D25 to close, never both together (see [Dual throw](167-dual-throw)).

### 2 wires, spring return

Wire it as in Steps 1 to 4, with its two wires in place of the power and control wires. If its label says **normally open** (power closes it), turn on **Invert / active low** in its ⬢ Pin attributes, so On is still open.

### 2 wires, reverse polarity: a relay with NC and NO contacts

Most brewers use a relay with **NC and NO contacts on two poles** (a DPDT relay) to swap the two wires. One Port runs it. Relay off: the valve gets - on Wire A and + on Wire B, and closes. Relay on: + on Wire A and - on Wire B, and it opens. If it does the opposite, swap Wire A and Wire B.

![Wiring: 2-Wire Valve, Reverse Polarity with a Relay](help_pictures/Step_Wire_MBV_02_Reverse_Relay.svg)

### 2 wires, reverse polarity: an H-bridge

An **H-bridge board** (one motor channel, such as an L298N or DRV8871) swaps the wires too. It takes two Ports: **IN1** on **D24** and **IN2** on **D25**. Set **Dual Throw: second Port** to **D25**, so D25 is always the opposite of D24: D24 on opens it, D25 on closes it. Join the board's GND, the H-bridge's GND and the supply's -V.

![Wiring: 2-Wire Valve, Reverse Polarity with an H-Bridge](help_pictures/Step_Wire_MBV_03_HBridge.svg)

- **Not yet tested on real hardware:** this way follows the boards' data sheets; Skynet has not yet run a valve on one.
- **Pick a board for your valve's volts.** For a 12 V or 24 V valve: an **L298N** board (up to about 35 V, 2 A) or a **DRV8871** board (up to 45 V, 3.6 A). A **DRV8833** board is only for up to about 10 V: not for a 12 V or 24 V valve.
- **An H-bridge turns on with HIGH** (most relay boards turn on with LOW): turn on **Invert / active low** in its ⬢ Pin attributes, so D24 on puts + on OUT1.
- **L298N:** leave its **ENA** jumper on (it turns the channel on). It loses about 2 V, so a 12 V valve gets about 10 V; most 9-24 V valves are fine with that. On 24 V, take off its **5V** jumper and feed its **+5V** pin from the Mega's 5 V.
- **No limit switches in your valve?** Set its **Run time** (see [Dual throw](167-dual-throw)), so both Ports go off after each move.

**Optional: an Enable relay.** For extra safety, a relay board on a third Port (here **D22**) can feed the H-bridge's **ENABLE**: the relay's **COM** to the Mega's 5V and its **NO** to ENABLE. Take off the board's **ENA** jumper, and add a **10k ohm pull-down** resistor from ENABLE to GND, so the valve can't move while that relay is Off. Add that Port as an **On/Off** Device ([Step by Step: Wire a Relay Board](215-step-by-step-wire-a-relay-board)).

![Wiring: H-Bridge with an Enable Relay](help_pictures/Step_Wire_MBV_04_HBridge_Enable.svg)

### Homemade or ready-made H-bridge?

**Buy a ready-made H-bridge board.** An H-bridge is four switches around the motor: two on the + side and two on the - side. One + switch and the - switch across from it turn the valve one way; the other pair turns it the other way.

- **Shoot-through:** if the + switch and the - switch on the **same side** are on together, even for a moment, they short the supply straight to GND: a transistor burns, a fuse blows or a wire gets hot. A ready-made board's chip can't do that, whatever its IN pins get. A homemade one needs its own **dead time** (a short pause after one switch goes off before the other comes on) and an **interlock**, so a wrong pin, a board restart or a loose wire can never turn on both.
- **Kick back:** the motor kicks back a voltage spike each time it stops. Ready-made boards have the diodes built in; a homemade one needs four.
- **Heat:** ready-made boards have a heat sink, or a chip that shuts itself off when it gets too hot or draws too much.
- **Cost:** a ready-made board costs about $3 to $10, about the same as the parts to make one.

Skynet's Dual Throw turns one Port off before it turns the other on (the **Dual Throw delay** adds a pause), but that can't help when the board restarts or a wire comes loose: the protection must be in the hardware. If you want to build your own, build the **relay with NC and NO contacts** above: one relay moves both poles together, so, wired as its picture shows, it can't short the supply.

### 5 wires

Wire its **two motor wires** as a reverse polarity valve (a relay with NC and NO contacts, or an H-bridge). Its open and closed wires are only for a lamp outside Skynet: leave them off the board, or wire them to your lamp as its diagram shows.

## Other boards

- **A valve with a common, an Open and a Close wire, or a 2-wire or 5-wire valve:** see [Other kinds of motorized valves](#other-kinds-of-motorized-valves) above.
- **An AC actuator** (120 V): wire it like a pump on an SSR or relay, by a Licensed Electrician.
- **Arduino Opta:** use one of its relays in place of the relay board.

## The technical side

- A valve draws most while it moves: size the supply for all the valves that may move at once.
- On the Mega program (`Mega_BrewPanel.ino`), the Port must be in `OUTPUT_PINS`.
- An H-bridge valve takes both its Ports from `OUTPUT_PINS` (D24 and D25 here).
