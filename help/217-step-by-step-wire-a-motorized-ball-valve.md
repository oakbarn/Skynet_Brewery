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

### 5 wires

Wire its **two motor wires** as a reverse polarity valve (a relay with NC and NO contacts, or an H-bridge). Its open and closed wires are only for a lamp outside Skynet: leave them off the board, or wire them to your lamp as its diagram shows.

## Other boards

- **A valve with a common, an Open and a Close wire, or a 2-wire or 5-wire valve:** see [Other kinds of motorized valves](#other-kinds-of-motorized-valves) above.
- **An AC actuator** (120 V): wire it like a pump on an SSR or relay, by a Licensed Electrician.
- **Arduino Opta:** use one of its relays in place of the relay board.

## The technical side

- A valve draws most while it moves: size the supply for all the valves that may move at once.
- On the Mega program (`Mega_BrewPanel.ino`), the Port must be in `OUTPUT_PINS`.
