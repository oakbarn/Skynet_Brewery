# Board settings and Board Talk

Each Interface (a board your Devices are wired to) has **Board settings**, and **Board Talk** shows every line the Brain and the
board send each other, in plain words. Use them to find or fix a problem with a board. Only an admin can change
them.

## Board settings

Open the **Devices** page and click **⚙ Change** on the Interface.

| Setting | What it does |
|---|---|
| **On** | On: the panel talks to this board. Off: the panel never opens it, and its Devices show as not connected. When a board is Off, none of its Devices work. Turning it Off shows a red pop-up to acknowledge. |
| **🔌 Test Communication** | A step by step check that the Brain and the board are talking, with sample answers and what to check when there is no answer ([Interfaces](76-interfaces)). |
| **Answer wait (seconds)** | If the board says nothing for this long, the Devices page shows **no answer**. 2 to 600; Skynet uses 10. |
| **Lost Comm (s)** | A safety: if the board hears nothing from the Brain this long, it turns every output OFF. You are still the primary safety. |
| **Diagnostic logging** | Normally Off. Every line to and from the board is written, with plain words, to a file a day in the data folder (`logs/boards`). Use it only to find a problem, when you know what the log means. Skynet gives no help with communication problems: the log is a way for you, or someone helping you, to find the problem. Turn it off after. |
| **Network port** | A board on Ethernet or WiFi only. It must be the same as the program on the board; Skynet's own programs use 4100. |

There is no Baud (USB speed) box: it comes from the board. Every Skynet board program talks at 115200.

## Board Talk

On the **Devices** page click **💬 Board Talk** on the Interface. A window opens:

- **→** lines the Brain sends to the board, **←** lines the board sends back, each with its time and its meaning in plain words.
- **Hide PING** (on to start) hides the "are you there?" line sent every 2 seconds.
- **⏸ Pause communications** / **▶ Talk again**: the panel stops sending to the board (only the "are you there?" PING, so the board keeps its outputs as they are) and does not use what the board says. Talk again sends every setting and output, so the board matches the screen.
- Type a line in the box and press **Send** (or Enter) to send it to the board. It is sent even while paused. For example `HELLO`
  asks the board who it is, and `DO 22 1` turns pin 22 ON. **Careful:** a line you send really turns things on and off.

## Lines lost on the way (USB boards) {#lost-lines}

A Mega, an ESP8266 or an ESP32 on USB talks through a small USB-serial chip, and the board keeps what arrives in a small buffer until it has time to read it. So the Brain sends its lines one at a time, a short moment apart, never all at once.

Boards with the newer Skynet firmware (mega-1.2, gc-1.2, esp8266-1.2, m0-1.2, esp32-1.5 and later) also answer a lost-line check, `SYNC`, after the settings and every 30 seconds. If the board got fewer lines than were sent, Board Talk says so and the Brain sends every setting and output again, so the board matches the screen. After 3 tries in a row the Interface's Status says the lines keep getting lost: check the USB cable.

With older firmware, a line such as `ERR unknown command: DPING` means two lines ran together, so part of one was lost. The Brain then sends everything again too. Load the newer firmware (⚡ Load firmware) to get the check and a bigger buffer.

## Every line

| Line | Sent | What it means |
|---|---|---|
| `HELLO` | Brain → board | Hello: the Brain asks the board who it is. The board answers HELLO with its name and program version, then reports all its inputs. |
| `HELLO <name> <program>` | board → Brain | Hello back: the board's name and the version of its program. |
| `PING` | Brain → board | Are you there? Sent every 2 seconds. A board that hears nothing for its Lost link delay turns every output OFF (a safety). |
| `SYNC <n>` | Brain → board | Lost-line check (USB boards): how many lines did you get since the last check? Sent after the settings and every 30 seconds. |
| `SYNC <n> <lines>` | board → Brain | The board's count of lines. If it is short, a line was lost on the way, and the Brain sends every setting and output again. |
| `CFG WD <seconds> S` | Brain → board | Lost link delay: if the board hears nothing from the Brain this many seconds, it turns every output OFF. |
| `DO <pin> <0\|1>` | both ways | Digital output: pin turned OFF (0) or ON (1). The Brain sends it; the board answers with the same line to say it is done. |
| `PWM <pin> <0-255>` | both ways | PWM output: how much power on a pin, 0 (none) to 255 (full). 128 is about half. |
| `AO <pin> <0-1000>` | Brain → board | Analog output in tenths of a percent: 0 = 0 V or 4 mA, 1000 = 10 V or 20 mA. |
| `CFG DI <pin> <PULLUP\|NOPULL> <ms>` | Brain → board | Set up a digital input: its pull-up on or off, and how long (ms) a change must hold before it counts (debounce). |
| `CFG RTD <pin> <2\|3\|4>` | Brain → board | Set up a PT100 / PT1000 probe board (MAX31865) on this chip-select pin, with 2, 3 or 4 wires. |
| `CFG TC <pin> <type>` | Brain → board | Set up a thermocouple board (MAX31856 / MAX31855) on this chip-select pin, with its type letter (K, J, T ...). |
| `CFG FLOW <pin> S` | Brain → board | Raspberry Pi only: count flow meter pulses on this pin. |
| `CFG STEP <step> <dir> <enable> <flags> <top> <accel> <µs>` | Brain → board | Set up a stepper motor on its STEP and DIR pins, with its top speed and how fast it speeds up. |
| `CFG STEP4 <in1> <in2> <in3> <in4> <flags> <top> <accel>` | Brain → board | Set up a 4-wire stepper motor board. |
| `CFG HOME <step> <switch pin> <flags>` | Brain → board | A stepper motor's home switch. |
| `GO <step> <position> <steps/s>` | Brain → board | Stepper motor: go to this position. |
| `RUN <step> <steps/s>` | Brain → board | Stepper motor: keep turning at this speed (minus = backward, 0 = slow to a stop). |
| `STOP <step>` | Brain → board | Stepper motor: slow down and stop. |
| `ZERO <step> <position>` | Brain → board | Stepper motor: call where it is now this position. |
| `HOME <step> <steps/s> <max> <position>` | Brain → board | Stepper motor: turn until the home switch is hit. |
| `EN <step> <0\|1>` | Brain → board | Stepper motor driver off (0, the motor turns freely) or on (1). |
| `DI <pin> <0\|1>` | board → Brain | Digital input: the pin reads OFF (0) or ON (1). Sent on every change, and every few seconds. |
| `A <n> <0-1023>` | board → Brain | Analog input A<n>: its reading, 0 (0 V) to 1023 (5 V on a 5 V board, 3.3 V on a 3.3 V board such as an ESP32 or a Grand Central). Every second. |
| `ADS <channel> <raw>` | board → Brain | ADS1115 analog board, channel 0-3: 0 to 32767 is 0 to 6.144 V. Every second. |
| `RTD <pin> <raw\|NAN>` | board → Brain | PT100 / PT1000 probe reading (0-32767). NAN = the probe is not working (a fault). |
| `TC <pin> <°C\|NAN>` | board → Brain | Thermocouple temperature in °C. NAN = the probe is open or shorted. |
| `T <probe id> <°F>` | board → Brain | OneWire probe (DS18B20) temperature in °F, by the probe's own 16-letter id. |
| `P <pin> <count>` | board → Brain | Flow meter: pulses counted since the board started. Every second. |
| `W <pin> <raw>` | board → Brain | Load-cell (HX711) board on this DT pin: its raw reading. Every second. |
| `SP <step> <steps> <moving> <homed>` | board → Brain | Stepper motor: where it is (in steps), moving (1) or not (0), homed (1) or not (0). |
| `SH <step> <1\|0>` | board → Brain | Stepper motor homing done: 1 = found the switch, 0 = gave up. |
| `SD <0\|1>` | board → Brain | Ethernet boards: 1 = an SD card is in the shield. SD cards are not supported: take it out. |
| `NET` | Brain → board | What is your network address? |
| `NET <address\|none> [WIFI\|ETH]` | board → Brain | The board's network address, and whether it is on WiFi or Ethernet. none = no network joined yet. |
| `WIFI <name hex> <password hex> [fixed address]` | Brain → board | Join this WiFi. The name and password are sent as hex; Board Talk and the Log hide the password. |
| `WIFI OFF` | Brain → board | Forget the WiFi: USB only (a board with a WiFi shield). |
| `WIFI <OK address\|FAIL why>` | board → Brain | The board joined the WiFi at this address, or could not, and why. |
| `WIFIFW?` | Brain → board | Which firmware is in your WiFi chip? (boards with a WINC1500 WiFi chip) |
| `WIFIFW <installed> <A\|B> <latest> \| NONE` | board → Brain | The WiFi chip's firmware and the latest for it, or NONE (no WiFi chip in use). |
| `ETHIP <fixed address\|DHCP\|OFF>` | Brain → board | Ethernet: use this fixed address, or let the router give one (DHCP), or Ethernet off. |
| `ETHIP <OK ...\|FAIL why>` | board → Brain | Ethernet set (the board may restart), or not, and why. |
| `LOG?` | Brain → board | Send me your fermentation log: the readings kept while the Brain was away. |
| `LOG <time> <0\|1> <reading> \| END <count> \| CLEARED` | board → Brain | One fermentation log reading (1 = its time is a guess), the end of the log, or the log is wiped. |
| `LOG CLEAR` | Brain → board | Wipe your fermentation log (the Brain has saved it). |
| `CFG BOARD <board>` | Brain → board | Which board this is (the Interface's Board). The board answers BOARD and may restart to use it. |
| `BOARD <board>` | board → Brain | The board's Board is now this one. |
| `CFG INV <pin> <0\|1>` | Brain → board | 1 = ON drives this pin LOW (Active Low); 0 = ON drives it HIGH. |
| `CFG OW <pin> <9-12>` | Brain → board | OneWire probes on this pin, and how fine their readings are (9 to 12 bits). |
| `CFG HX <DT pin> <SCK pin>` | Brain → board | A load-cell (HX711) board on these two pins (a Scale). |
| `CFG ADS 0 S` | Brain → board | An ADS1115 analog board on the I2C pins. |
| `CFG KEEP <pins as hex>` | Brain → board | Every output pin that has a Device (bit n = pin n). The board forgets any other output pin it remembers, and its Invert; that pin rests as an input. |
| `KEEP <count>` | board → Brain | How many remembered output pins the board forgot. |
| `CFG TIME <Unix seconds>` | Brain → board | The time, for the fermentation log. |
| `U3 <0\|1>` | board → Brain | ESP32: GPIO 3 is a Port (1) or the USB receive line (0). |
| `ERR <text>` | board → Brain | The board reports a problem, in its own words. |

A line the Skynet programs do not use is shown as "The Skynet programs do not use this line". A board running another program
talks differently, so its lines will not make sense here. The full details are in
docs/DEVICE_PROTOCOL.md.

See also [Interfaces](76-interfaces) and [Connection ratings](69-connection-ratings).
