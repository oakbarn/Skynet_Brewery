# Load firmware: a board on its own

A board needs the **Skynet firmware** (its program) before Skynet can use it. An ESP32 gets the Skynet ESP32 firmware; an Arduino
Mega 2560 and an Adafruit Grand Central M4 get the Skynet board firmware. Skynet puts it on for you, over a USB
cable, from the Interfaces page. You never open the Arduino IDE and never type anything into the program.

Boards it works on:

- **ESP32**: an ESP32 DevKit and most ESP32 boards (the plain ESP32 chip, WROOM or WROVER module).
- **Olimex ESP32-EVB**: Ethernet built in, two relays (**Relay 1** and **Relay 2**) and button **BUT1**.
- **ESP32-S2**, **ESP32-S3**, **ESP32-C3** and **ESP32-C6**: boards with a newer chip. The chip's name is printed on the metal
  cover of its module (for example ESP32-S3-WROOM-1 or ESP32-C3-MINI-1). These connect by WiFi or USB (no Ethernet).

- **Arduino Mega 2560**, **Adafruit Grand Central M4**, **ESP8266** (NodeMCU or D1 Mini) and **Adafruit Feather M0 (WiFi)**: see below.

Skynet reads the chip before it writes anything. If it is not the Board you picked, it stops and tells you which Board to pick.

**⚠ None of this firmware has been tested on a real board yet.** When you pick a board, the page says so: test every output with
nothing connected before you use it.

**⚠ Any firmware already on the board is overwritten.** The page says so in a red box. Load firmware makes no backup: a return to the
previous firmware must be done entirely by you, because Skynet cannot know the exact firmware that was on the board. To keep a backup,
use **🔁 Switch every board…** instead (Help: Switch every board). A USB cable that carries data is needed. Keep the power to your
heaters, pumps and valves off while the board is loaded.

## Why not the ESP32-H2

The **ESP32-H2** has no WiFi. It has only Bluetooth LE, Zigbee and Thread. Skynet talks to its boards over USB, WiFi or Ethernet,
and has no Bluetooth link to a board. Bluetooth also reaches only about 10 m (30 ft) indoors, less through walls, steel kettles or
a fridge. So Skynet does not use the ESP32-H2, and the Load stops with the reason if the board has one. Any WiFi ESP32 costs about
the same and reaches wherever your WiFi does.

## Put the firmware on the board

**Which board**: on the Interfaces page, tick **Load next** on the one board that gets the firmware (one at a time). **⚡ Load
firmware** then opens on that board: its **Board** and its **USB Port** are filled in. With only one board that can get the Skynet
firmware, it opens on that one without a tick. **Latest firmware** is ticked by Skynet itself when the board says it has this
Brain's latest Skynet firmware (or after a load here, until the board answers); **Not known yet** means the board has not answered.

**The Interface on that USB Port**: you don't need to turn it Off. Skynet turns it Off while the firmware loads and On again at the
end, also when the load stops. In simulation mode the Brain is not using the real board, so nothing is turned Off. If a Process is
running on a real board, the load stops before anything is written: stop the Process first.

1. Plug the board into a USB port on the Brain's computer (the one Skynet runs on). Use a USB cable that carries data: some cables
   only charge.
   **An ESP32 that came already plugged into a screw shield: check it first.** Before you plug in the USB, check that the pin
   names printed on the ESP32 match the names on the shield beside them. Some come plugged in backwards (turned end for end). Then
   every screw name is wrong, and a pin can seem to be On all the time while the firmware looks broken. Turn the ESP32 around so the
   names match. Also, **CMD**, next to **5V** on many shields, is easy to misread as **GND**: connect nothing to it.
2. Open **☰ Menu > Interfaces** and press **⚡ Load firmware…**.
3. Pick the **Board** and the **USB Port** it is on. Not in the list? Pick **🔄 Look again**.
   **Still no USB Port?** Windows may be missing the driver for the board's USB chip. In Windows Device Manager, a line with a
   yellow ⚠ under **Other devices**, such as **CP2102 USB to UART Bridge Controller**, means that. Install the chip maker's driver
   (for a CP2102 or CP2104: Silicon Labs' **CP210x Universal Windows Driver**; for a CH340: the WCH CH340 driver), unplug the board,
   plug it back in, and pick **🔄 Look again**. The board then shows under **Ports (COM & LPT)** with its COM number.
4. For WiFi, type the **WiFi name** and **WiFi password** (2.4 GHz WiFi only). Leave the **Fixed address** as suggested so Skynet
   always finds the board. On an **Olimex ESP32-EVB** you can skip the WiFi: plug its Ethernet cable in instead.
5. Press **⚡ Load**. A bar shows the firmware being written. Each part is read back and checked. It takes about a minute.
6. When it says **✔ Done**, pick one of two ways. Each button says what it means under it.
   - **🔌 Use it for an Interface I already have…** (first when your Schema has an Interface of this board): this board takes the
     place of one your Brew Day already uses. A pop-up, **Which Interface is this board?**, lists your Interfaces of this board with
     their ID, Name, Connection, how many Devices and their firmware. It starts on the one ticked **Load next**, else on **Choose**.
     Pick one and press **OK**: **⚙ Change** opens with the board's new USB Port or address filled in. Its Devices, Ports and
     Processes stay as they are. If another board already has the Skynet firmware for that Interface, Skynet asks first.
   - **➕ Add as a new Interface**: an extra board. Add Interface opens with the board, its Connection and its address filled in.
     Give it a **Name** and press **Add**.
   A **Mega 2560** and a **Grand Central M4** may also take each other's place: see **Swapping a Mega 2560 and a Grand Central M4**.
   **Several boards alike** (an imported brewery with three ESP32s): the pop-up names the board you just loaded (like **ESP32-77AA**)
   and its USB Port. Write the Interface ID on the board (a label or tape) once you pick it, so you always know which one it is.

Then add its Devices on the **Build Tab**, the same as on any Interface. On an Olimex ESP32-EVB the relays are listed as
**Relay 1 (GPIO 32)** and **Relay 2 (GPIO 33)**.

If the Load stops with **Failed to connect**, hold the board's **BOOT** button down, press **Load** again, and let go when the bar
starts to move. An Olimex ESP32-EVB does not need this.

Many boards with a newer chip have a USB socket wired straight to the chip (often marked **USB**, the other one **UART** or
**COM**). Either socket works on an ESP32-S3, ESP32-C3 or ESP32-C6. Its USB Port can get a new name after the board restarts:
Skynet finds it again by itself. On an **ESP32-S2** use the **UART** socket. An ESP32-S2 board with only one USB socket (a Lolin
S2 Mini, for example): hold **BOOT** while you plug it in, pick **🔄 Look again**, load it, then press its **RST** button and set
its WiFi with **Skynet-Setup** (below).

## Arduino Mega 2560 and Adafruit Grand Central M4

They get the **Skynet board firmware**, loaded the same way: pick **Arduino Mega 2560** or **Adafruit Grand Central M4** as the
**Board**.

- **Arduino Mega 2560**: written through the Mega's own bootloader, the one the Arduino IDE uses. The bootloader is never touched.
  It takes a minute or two, because every part is read back and checked. Skynet checks that the chip is a Mega 2560 before it
  writes anything.
- **Adafruit Grand Central M4**: Skynet restarts it into its bootloader by itself. Its USB Port can get a new name after it
  restarts: Skynet finds it again. If the Load says the board did not come back, press its **RESET** button twice quickly (the
  larger light near **RESET** turns solid green, and the small red light fades in and out), then press **⚡ Load** again.
  - **Already in its bootloader**: if you pressed **RESET** twice before the Load, Skynet uses the bootloader as it is and does not
    restart it again. Its USB Port may have a new number: pick **Look again** in the **USB Port** list first.
  - **Two steps**: **⚡ Load** first puts the board into its bootloader and writes nothing yet. When it is there, the pop-up says so
    and **▶ Start the load** is ready: answer any question about the new drive first, then press it. If Skynet can't put the board
    into its bootloader, double-press the small **RESET** button on the board (on a Grand Central the larger light near **RESET** turns solid
    green and the small red light fades in and out): Skynet finds it by itself,
    no **Look again** needed. **⏹ Stop** ends it before anything is written.
  - **Its USB drive as the second way**: if the bootloader's USB Port does not answer, Skynet copies the firmware onto the board's own
    USB drive (**GCM4BOOT** on a Grand Central, **FEATHERBOOT** on a Feather M0) by itself. The board writes it and restarts, and
    Skynet then checks that it answers with the new firmware. Nothing for you to do: the steps say which way was used.
  - **A USB drive pops up**: while it loads, the board shows up as a USB drive for a moment (its own loader, **GCM4BOOT**). Your
    antivirus, Windows, or a cloud program such as Google Drive may ask about the new drive, offer to scan it or to add it: answer
    **No** or **Not now**, or close it. Nothing needs to be done with that drive.
  - **Every step has a time limit**: a Load always ends, with what went wrong and what to do. Each step shows with its time in the
    pop-up, so one picture of it shows where a Load stopped; **📋 Copy the steps** copies them all, to paste into a message. While a Load runs, **⚡ Load firmware** shows its progress again
    instead of a new form.
- **Network**: an **Ethernet shield** or a **WINC1500 WiFi shield** (firmware mega-1.1, gc-1.1). For Ethernet, tick **Use the
  Ethernet shield**, then type a **Fixed Ethernet address**, or leave it blank to let the router pick one. For the WiFi shield, leave
  the tick off and type the **WiFi name** and **WiFi password** (2.4 GHz WiFi only). With neither, the board works over USB.
- The **WiFi shield** uses **D5, D7 and D10**, and **D50, D51 and D52** too on a Mega. It is only started once a WiFi name is set,
  and never together with the Ethernet shield. It makes no **Skynet-Setup** WiFi: set its WiFi over USB. Its chip has its own
  firmware: see **Update the WiFi chip** below.
- The Ethernet shield is only started when you tick it, never by itself: starting it uses pins that may hold your Devices. It needs
  **D10** on both boards, and **D50, D51 and D52** too on a Mega. A Device on one of them is named, and the shield is not started
  until it is moved.
- **Ports**: the same Ports the Panel offers for the board, and the same as your boards are wired today: Skynet requires no rewiring.
  The pins get their jobs from the Brain each time it connects: outputs, PWM, inputs, flow meters, 1-Wire probes, RTD probes
  (PT100/PT1000), thermocouples, scales (HX711), an ADS1115 and stepper motors.
- **Grand Central**: its pins take **3.3 V at most**. 5 V on any pin can damage it.
- Every output is **Off** when the board starts (an Active Low output too), and all turn **Off** if the Brain is quiet for the
  Interface's **Lost Comm** time.
- No fermentation log on these boards: an ESP32, an ESP8266 or a Feather M0 keeps one.

## ESP8266 (NodeMCU or D1 Mini)

Pick **ESP8266 (NodeMCU or D1 Mini)** as the **Board**. It gets the Skynet board firmware too. It works on a
**NodeMCU** (ESP-12E module, CP2102 USB chip) and a **D1 Mini** (ESP-12F module): the same chip, and the same **D0-D8** labels.

- Type the **WiFi name** and **WiFi password** as for an ESP32 (2.4 GHz WiFi only), or leave them blank to use USB. A board with no
  WiFi set makes the **Skynet-Setup** WiFi (below).
- If the Load stops with **Failed to connect** on a NodeMCU, hold its **FLASH** button down, press **⚡ Load** again, and let go when the
  bar starts to move. A D1 Mini has no FLASH button: try another USB cable, then close any other program that uses the USB Port.
- **Ports**: D0 (GPIO 16), D1 (GPIO 5), D2 (GPIO 4), D3 (GPIO 0), D4 (GPIO 2), D5 (GPIO 14), D6 (GPIO 12), D7 (GPIO 13) and D8 (GPIO 15).
  D3, D4 and D8 decide how the board starts, so they are offered last. D0 has no PWM and can't count a flow meter. The one analog
  Port is **A0** (0 to 3.3 V on a NodeMCU or D1 Mini).
- Its pins take **3.3 V at most**.
- **Fermentation log** and the **fermentor hold**, the same as an ESP32 (below; firmware esp8266-1.1).

## Adafruit Feather M0 (WiFi)

Pick **Adafruit Feather M0 (WiFi)** as the **Board**. It gets the Skynet board firmware too, loaded the same way as
a Grand Central: Skynet restarts it into its bootloader by itself and finds its USB Port again. If the Load says the board did not come
back, press its **RESET** button twice quickly (the red light fades in and out), then press **⚡ Load** again. It can show up as a USB drive for
a moment too (**FEATHERBOOT**): answer **No** if your antivirus asks about it.

- **WiFi**: the Feather M0 **WiFi** has it built in (its ATWINC1500 chip). Type the **WiFi name** and **WiFi password**, or leave them
  blank to use USB. A Feather M0 without the WiFi chip works over USB only.
- **Ethernet**: an **Ethernet FeatherWing** (W5500) under the board. Tick **Use the
  Ethernet FeatherWing** on the Load page and plug the cable in first. It uses **D10**, so D10 is not offered on an Interface on Ethernet.
  With the WiFi set too, Ethernet is used while its cable is plugged in.
- **Ports**: D0, D1, D5, D6 and D9-D13, and the analog Ports **A0-A5**. The WiFi chip's pins (D2, D4, D7, D8) are never offered.
- Its pins take **3.3 V at most**.
- **Fermentation log**, the same as an ESP32 (below; firmware m0-1.1), for about 41 days with 4 probes. No **fermentor hold**: if
  the Brain is lost, its outputs turn Off (the ESP32 and ESP8266 only).

## Update the WiFi chip

The WINC1500 WiFi chip (on a Feather M0 WiFi and on a WINC1500 WiFi shield) has its **own firmware**, apart from Skynet's. When it
is older than the one Skynet is built for, the Interface shows **⚠ WiFi chip firmware ... is older than ...**. WiFi often works anyway,
so this is a caution, not a block. If WiFi drops or won't join, update the chip once, on Windows:

1. Install the **Arduino IDE 1.8** (the "Legacy IDE (1.8.X)" from arduino.cc). Adafruit's guide says the updater needs this one.
2. In **Tools ▸ Manage Libraries**, install **WiFi101**. In **Tools ▸ Board**, pick your board (install **Adafruit SAMD Boards** first
   for a Feather M0 or Grand Central).
3. Open **File ▸ Examples ▸ WiFi101 ▸ FirmwareUpdater**. On a **Feather M0 WiFi**, add `WiFi.setPins(8, 7, 4, 2);` as the first line
   of `setup()`. On a **WiFi shield** on a Mega or Grand Central, add `WiFi.setPins(10, 7, 5, -1);`.
4. Close Skynet's Board Talk and any Serial Monitor, then **Upload** the sketch.
5. Open **Tools ▸ WiFi101 / WiFiNINA Firmware Updater**. Pick the board's **USB Port**, press **Test connection**, pick the newest
   **WINC1500** firmware in the list, and press **Update Firmware**. Keep the USB cable in; it takes a minute or two.
6. **The updater sketch replaced Skynet's firmware on the board.** Load the Skynet firmware again from this page (**⚡ Load**).
   The board's saved settings are kept by a Mega's EEPROM, but on a **Feather M0** and a **Grand Central** they are erased, and so
   is a Feather M0's **fermentation log**: let the Brain read the log first, then type the WiFi again on the Load page.

## WiFi without a USB cable

A board with the Skynet firmware and no WiFi set makes its own WiFi, named **Skynet-Setup-** and four letters. Join it with a
phone. A page opens (or browse to **192.168.4.1**): pick the brewery WiFi, type its password, press **Save**. The board also makes
this WiFi when its own WiFi is gone for 2 minutes, so you can set a new one after you change your router.

## Safe by itself

- Every output is **Off** when the board starts.
- If the Brain is quiet for the Interface's **Lost Comm** time, the board turns every output **Off**.
- **Fermentors keep going (ESP32 and ESP8266):** a Fermentor Control that is On, with its 1-Wire probe and its heat and cooling
  outputs all on one ESP32 or ESP8266, is held by the board at its **last Setpoint** while the Brain is away, also after a power cut
  of the board. It waits the On delays first, so a fridge compressor never starts the moment power is back. When the Brain is back
  it takes over again. The schedule's next steps wait for the Brain. A Mega, Grand Central or Feather M0 turns its fermentors Off.
  **If the board can't be reached** when you press Emergency Off or turn the Fermentor Off, the board can't hear it and may still be
  heating or cooling. Skynet says so on the screen at once: turn that fermentor's heating and cooling power Off by hand. When the
  Brain reaches the board again, the hold ends.
  The Brain remembers which boards hold a fermentor, so after a Brain restart it says the same if such a board still can't be reached.
- The pins get their jobs from the Brain each time it connects. Loading the firmware again keeps the board's WiFi.
- **Fermentation log:** an ESP32, ESP8266 or Feather M0 will log fermentation every 15 minutes for a minimum of one month if the connection to the
  Brain is lost, as long as the board is powered. It uses the board's own memory (no SD card needed). Every probe on the board is logged. When
  the Brain is back, it takes the readings into its database (Graphs and Log files show them) and the board clears its log. After a
  power cut the board goes on from the last time it saved (an ESP32 or ESP8266 keeps two copies of the date and time; a Feather M0 keeps it with the readings); the Brain sets the right time when
  it reconnects. Readings from before a second power cut are kept with an estimated time. A board with the first Skynet firmware (esp32-1.0)
  needs the firmware loaded again for this. After the **board's own** power cut with no Brain, it reads the 1-Wire probe pins the
  Brain set up last again, so the log goes on (firmware esp32-1.4, esp8266-1.1 and m0-1.1; RTD and thermocouple boards wait for the Brain).

## 1-Wire temperature probes (DS18B20)

Add a **➕ New 1-Wire circuit** on the Interface. Its usual pin is offered first. Each probe has three wires:

- **Red**: 3.3 V (never 5 V on an ESP32 board).
- **Black**: GND.
- **Yellow** (data): the circuit's pin. Add one 4.7 kΩ resistor from the data pin to 3.3 V, one for each circuit, not one per
  probe.

On an **Olimex ESP32-EVB** the easiest place is its **UEXT** connector (10 pins in two rows; pin 1 is marked on the board):

| UEXT pin | What it is | Probe wire |
|---|---|---|
| 1 | 3.3 V | Red, and one end of the 4.7 kΩ resistor |
| 2 | GND | Black |
| 3 | GPIO 4 (the usual 1-Wire pin) | Yellow, and the other end of the resistor |

The board keeps running from its LiPo battery when the power goes off, so the probe keeps reading. The heaters and coolers stop
anyway, because they need the power too.

## Ports

- **ESP32**: GPIO 0, 2, 4, 5, 12-19, 21-23, 25-27, 32 and 33. GPIO 34, 35, 36 and 39 are inputs only. GPIO 6-11 (the board's own
  memory) and GPIO 1 and 3 (USB) are not offered. GPIO 0 is the BOOT button's pin, so it is offered last.
- **GPIO 3** is the USB receive line. Only a Device your import had on it keeps it, and only while the ESP32 connects by
  WiFi or Ethernet. Moving that Device to another Port asks you to confirm the wire is moved, and it is for good: GPIO 3 is never
  offered on that board again. Changing that ESP32 to USB while GPIO 3 is in use shows a red pop-up. When an ESP32 is loaded over
  USB, turn off the power to whatever is on GPIO 3 first: it can switch by itself.
- **Olimex ESP32-EVB**: GPIO 3 is never used, on any connection.
- **Olimex ESP32-EVB**: Relay 1, Relay 2, and GPIO 2, 4, 5, 12-17 on its 40-pin header; GPIO 34 (BUT1), 35, 36 and 39 are inputs
  only. The Ethernet's pins are never offered. GPIO 5 and 35 are its CAN port, and 12 and 39 its IR parts: they are offered last.
- **Analog**: A0 (GPIO 36), A3 (GPIO 39), A4 (GPIO 32), A5 (GPIO 33), A6 (GPIO 34), A7 (GPIO 35). These are the only analog pins that
  read while WiFi is on. They read 0 to 3.3 V.
- **ESP32-S2**: GPIO 0-18, 21 and 33-42; GPIO 46 is an input only. Analog A0-A7 = GPIO 1-8.
- **ESP32-S3**: GPIO 0-18, 21, 38-42 and 46-48. GPIO 33-37 are never offered (the memory on most S3 modules). Analog A0-A7 =
  GPIO 1-8.
- **ESP32-C3**: GPIO 0-10. Analog A0-A4 = GPIO 0-4.
- **ESP32-C6**: GPIO 0-11, 14, 15 and 18-23. GPIO 10, 11 and 14 are missing on some C6 chips, so they are offered last. Analog
  A0-A6 = GPIO 0-6.
- On the newer chips the flash memory pins, the USB pins and the UART pins are never offered, and start-up pins are offered last.
- **Stepper motors and load cells (HX711)** work on every ESP32 chip (firmware esp32-1.3), the same way as on a Mega. The board
  makes the steps itself, so a move does not depend on WiFi; a lost link stops the motor like every other output. On a classic
  ESP32 the WiFi runs on the chip's other core, so steps stay even. On the one-core chips (ESP32-S2, C3, C6) WiFi can make a step
  a little late at high speed.
