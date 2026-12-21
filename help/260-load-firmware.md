# Load firmware: an ESP32 board on its own

An ESP32 board needs the **Skynet ESP32 firmware** (its program) before Skynet can use it. Skynet puts it on for you, over a USB
cable, from the Interfaces page. You never open the Arduino IDE and never type anything into the program (Skynet Rule 6.34).

Boards it works on:

- **ESP32**: an ESP32 DevKit and most ESP32 boards (the plain ESP32 chip, WROOM or WROVER module).
- **Olimex ESP32-EVB**: Ethernet built in, two relays (**Relay 1** and **Relay 2**) and button **BUT1**.

The newer chips (ESP32-S2, ESP32-S3, ESP32-C3 and others) are not covered yet. Skynet tells you if the board has one.

## Put the firmware on the board

1. Plug the board into a USB port on the Brain's computer (the one Skynet runs on). Use a USB cable that carries data: some cables
   only charge.
2. Open **☰ Menu > Interfaces** and press **⚡ Load firmware…**.
3. Pick the **Board** and the **USB Port** it is on. Not in the list? Pick **🔄 Look again**.
4. For WiFi, type the **WiFi name** and **WiFi password** (2.4 GHz WiFi only). Leave the **Fixed address** as suggested so Skynet
   always finds the board. On an **Olimex ESP32-EVB** you can skip the WiFi: plug its Ethernet cable in instead.
5. Press **⚡ Load**. A bar shows the firmware being written. Each part is read back and checked. It takes about a minute.
6. When it says **✔ Done**, press **➕ Add as an Interface**. Add Interface opens with the board, its Connection and its address
   filled in. Give it a **Name** and press **Add**.

Then add its Devices on the **Build Tab**, the same as on any Interface. On an Olimex ESP32-EVB the relays are listed as
**Relay 1 (GPIO32)** and **Relay 2 (GPIO33)**.

If the Load stops with **Failed to connect**, hold the board's **BOOT** button down, press **Load** again, and let go when the bar
starts to move. An Olimex ESP32-EVB does not need this.

## WiFi without a USB cable

A board with the Skynet firmware and no WiFi set makes its own WiFi, named **Skynet-Setup-** and four letters. Join it with a
phone. A page opens (or browse to **192.168.4.1**): pick the brewery WiFi, type its password, press **Save**. The board also makes
this WiFi when its own WiFi is gone for 2 minutes, so you can set a new one after you change your router.

## Safe by itself

- Every output is **Off** when the board starts.
- If the Brain is quiet for the Interface's **Lost Comm** time, the board turns every output **Off**.
- The pins get their jobs from the Brain each time it connects. Loading the firmware again keeps the board's WiFi.

## Ports

- **ESP32**: GPIO 2, 4, 5, 12-19, 21-23, 25-27, 32 and 33. GPIO 34, 35, 36 and 39 are inputs only. GPIO 6-11 (the board's own
  memory) and GPIO 1 and 3 (USB) are never offered.
- **Olimex ESP32-EVB**: Relay 1, Relay 2, and GPIO 2, 4, 5, 12-17 on its 40-pin header; GPIO 34 (BUT1), 35, 36 and 39 are inputs
  only. The Ethernet's pins are never offered. GPIO 5 and 35 are its CAN port, and 12 and 39 its IR parts: they are offered last.
- **Analog**: A0 (GPIO36), A3 (GPIO39), A4 (GPIO32), A5 (GPIO33), A6 (GPIO34), A7 (GPIO35). These are the only analog pins that
  read while WiFi is on. They read 0 to 3.3 V.
- **Not in the ESP32 firmware yet**: stepper motors and load cells (HX711). Use a Mega for them.
