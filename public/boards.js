// The boards (Interfaces) Skynet knows, and the Ports (IO pins) of each one (OakBarn Brewery, 2026-11-19: "I want all standard
// Arduino Boards added. Brew Control had a lot"). Every board BruControl listed (Rule 6.16) and today's standard Arduino boards.
// Shared by the browser and the Brain (public/links.js, public/naming.js, lib/bruimport.js).
//
// Each board:
//   name    shown in the Board list          volts   its logic level: 5 or 3.3 (a 3.3 V board gets the 3.3 V warnings, Rule 6.35)
//   pins    its digital Ports, as numbers     pwm     the Ports that make true (hardware) PWM
//   counter the interrupt Ports (flow meters) spi     the SPI Ports RTD and thermocouple boards share ([] = SPI is on its own header)
//   onewire the DS18B20 data Port             i2c     the I2C Ports (ADS1115)
//   analog  its analog Ports, A0 first        a0      the pin number of A0 shown beside it (BruControl's numbers on a Mega), or none
//   usb     Ports the USB link uses           inputOnly Ports that can only read (no outputs)
//   avoid   Ports offered last (start-up pins) strict  a Port not in its lists is refused (ESP boards: some pins are the chip's flash)
//   avoidWhy why an avoid Port is last ('start-up pin' when not given)   pinWarn  one warning when a Device is put on that Port
//   weakOut Ports offered last for outputs (little current)              truePwm  the hardware PWM Ports of a board that makes PWM on every Port
//   aOn     an analog Port that is also a digital Port ({ A6: '4' }: A6 is pin D4)   wifiAdc2 analog Ports that can't read while WiFi is on
//   pwmAll  PWM is plentiful: no Port is kept for it
//   family  'arduino' (Mega-like links), 'wifi' (WiFi built in, ESP32-like links), 'pi'
//   eth     its Ethernet choice's words      noEthernet  no Ethernet choice      wifi  the words of its WiFi choice, when only some have WiFi
//   shield  an Ethernet connection is an Ethernet shield or module on D10 (Rule 6.10 then covers it)
//   label   how a Port is shown: D5, GPIO17, Relay 1
//   skynetFw runs Skynet firmware (firmware/ESP32_Skynet, or firmware/Skynet_Board for the Mega and Grand Central, Rule 6.54): pins set by
//            the Brain, CFG BOARD, CFG FLOW and CFG HX sent, Load firmware page
//   fwUntested its Skynet firmware has not been run on a real board yet: the Panel says so where the board is picked and before the
//            firmware is loaded (OakBarn Brewery, 2026-12-22). Take it off once the board's bench test passes (Rule 6.54)
//   sharedWith a caveat shown beside a Port shared with Ethernet, WiFi, USB or an SD card ({ 18: 'Serial1: ...' }); OakBarn Brewery,
//            2026-12-22: "Ethernet, Wifi, USB, and SD cards should always have a Caveat"
//   linkPins Ports that can't work on a connection ({ esp32: ['18', '19'] }): never offered, refused, and the Interface can't change to that
//            connection while a Device uses one (OakBarn Brewery, 2026-12-22: "PIns that cannot work, do not even offer them")
//   noPortWhy why a Port the board has is never used ({ 3: ... } on an ESP32: its USB receive line), said when one is picked or imported
//   opta    the Arduino Opta: Ports by name (Relay 1-4, I1-I8), relays On/Off (PWM with one warning), inputs digital or 0-10 V (Rule 6.36)
// Pin numbers are the Arduino ones printed on the board. Where a board's own maker lists PWM or interrupt pins, those are used.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const D = p => `D${p}`;
// Leonardo and Micro: A6-A11 are also D4, D6, D8, D9, D10, D12 (Arduino's A000057 and A000053 pinouts; OakBarn Brewery, 2026-11-19: yes)
const LEO_A = { A6: '4', A7: '6', A8: '8', A9: '9', A10: '10', A11: '12' };
const UNO_SHAPE = { pins: range(2, 13), pwm: ['3', '5', '6', '9', '10', '11'], counter: ['2', '3'], spi: ['11', '12', '13'], onewire: '8', i2c: [], usb: ['0', '1'], label: D };

// ESP32 GPIO16 and GPIO17 (Espressif's DevKitC page: "may be unavailable on WROVER-module variants"; OakBarn Brewery, 2026-11-19: "give warning")
// Reworded 2026-12-17 (OakBarn Brewery: "a warning about ports 16 and 17 and WROOM?"): what the two module kinds mean and how to tell them apart.
// A WROVER module has extra memory (PSRAM) wired inside it to GPIO16 and GPIO17, and does not bring them out to its pins; a WROOM has none.
export const WROVER = 'GPIO\u00a016 and GPIO\u00a017: check the name printed on the metal cover of the ESP32 module.\n\n'
  + 'WROOM: these two Ports are normal Ports and safe to use.\n\n'
  + 'WROVER: inside the module these two Ports run its extra memory (PSRAM). A Device on them will not work, and may make the board crash or act oddly. Pick another Port.\n\n'
  + 'Once you know, set ESP32 Module on the Interface: WROOM stops this warning, WROVER hides these two Ports.';
// An ESP32 Interface known to have a WROOM module: module 'WROOM' (set by the Importer when the board already ran a Device on GPIO16 or
// GPIO17 in BruControl, OakBarn Brewery 2026-12-17: "if they already are using Ports 16 and 17 in BruControl can it not be assumed they are
// WROOM boards"). Such an Interface gets no GPIO16 / GPIO17 warning.
export const ESP32_WROOM = 'WROOM', ESP32_WROVER = 'WROVER';
// The start-up pins of a classic ESP32 (OakBarn Brewery, 2026-12-24: yes to a warning, "and a Red Pop Up to make sure they want to use it
// regardless of the issues and they are resposible for the safety"): picking one opens one RED pop-up with that pin's words, then asks.
// What the chip does with them at power-up (Espressif's ESP32 datasheet, strapping pins): GPIO 12 sets the flash voltage, GPIO 0 picks
// load mode, GPIO 2 must be low to load by USB, GPIO 5 and 15 are pulled high (15 also sends the start-up text).
export const START_PIN_WARN = {
  0: 'If this Port is held low at power-up, the board waits for firmware and does not run.',
  2: 'If this Port is held high, loading firmware by USB can fail.',
  5: 'This Port can switch On for a moment at power-up. Do not use it for a heater, gas valve or pump.',
  12: 'If this Port is pulled high at power-up, the board will not start.',
  15: 'This Port can switch On for a moment at power-up. Do not use it for a heater, gas valve or pump.',
};
export const START_PIN_TAG = 'start-up pin ⚠';
// the start-up pin a Port list's choice names ("GPIO 12  (start-up pin ⚠ ...)"), or null: only a classic ESP32's lists carry the ⚠ tag
export const startPinOf = text => { const m = /^GPIO\s*(\d+)\b.*start-up pin ⚠/.exec(String(text ?? '')); return m && START_PIN_WARN[m[1]] ? m[1] : null; };
export const START_PIN_SAFETY = 'Use this Port anyway? You are responsible for the safety of your brewery and everything wired to this Port.';
export const WROVER_PINS = ['16', '17'];
const ETH_RMII = 'Ethernet: not on an Ethernet connection', ETH_MAYBE = 'Ethernet on some boards: check yours';
// An ESP32's GPIO3, its USB receive line (RX0). OakBarn Brewery, 2026-12-24 (Rule 6.34): only a Device the BruControl import put on it
// keeps it (importOnly; el.importedGpio3), on WiFi or Ethernet ("most of the time BruControl ESP-32 are Wifi connected"), never on USB
// (linkPins.serial). A new build never gets it, and once that Device is moved off it (confirmed) GPIO3 is never offered on that board again.
// The Olimex ESP32-EVB (no BruControl board) never uses it.
const USB_RX = 'GPIO\u00a03 is the ESP32\'s USB receive line (RX0), so Skynet can\'t use it while the ESP32 is connected by USB. If GPIO\u00a03 is used, the ESP32 must connect by WiFi or Ethernet. To use USB, move this Device and its wire to a different Port first.';
export const GPIO3_NEW = 'GPIO\u00a03 is the ESP32\'s USB receive line (RX0). Skynet keeps it only for a Device your import had on it. Pick another Port.';
const USB_RX_EVB = 'GPIO\u00a03 is the ESP32\'s USB receive line (RX0), so Skynet never uses it on an Olimex ESP32-EVB. Move this Device and its wire to another free Port.';
export const wroomOf = d => d?.board === 'esp32' && d?.module === ESP32_WROOM;
// The ESP32 Module pick on the Interface dialog (OakBarn Brewery, 2026-12-17: "Yes do that and for WROVER Board Ports 16 & 17 not even
// shown"; 2026-12-20 "Not sure" renamed Unknown, as on the Importer's ID page): Unknown (one warning on GPIO16 / GPIO17, as before), WROOM (no warning), WROVER (GPIO16 and GPIO17 are not offered, and refused)
export const wroverOf = d => d?.board === 'esp32' && d?.module === ESP32_WROVER;
// PR 965 test run, item 5 (OakBarn Brewery, 2026-12-22): "Unsure (Not Known)" in place of Unknown, in the Importer and the Panel
export const ESP32_MODULES = [['', 'Unsure (Not Known)'], [ESP32_WROOM, 'WROOM'], [ESP32_WROVER, 'WROVER']];
export const moduleOf = d => wroomOf(d) || wroverOf(d) ? d.module : '';
// kept on the Interface only on an ESP32 with WROOM or WROVER picked
export function moduleSave(d, w) { const m = moduleOf({ board: d.board, module: w?.module }); if (m) d.module = m; else delete d.module; }
export const MODULE_TIP = "The module on the ESP32 board: read the name printed on its metal cover. WROOM: GPIO\u00a016 and GPIO\u00a017 are normal Ports. WROVER: they run the module's extra memory, so they are not offered. Unsure (Not Known): they are offered last, with one warning.";
export const WROVER_REFUSED = p => `GPIO\u00a0${p} runs the extra memory (PSRAM) of this board's WROVER module, so it can't be used. Pick another Port. (Wrong module? Change it on the Interface.)`;
const OPTA_RELAYS = ['R1', 'R2', 'R3', 'R4'], OPTA_INPUTS = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'];
export const BOARD_INFO = {
  mega: { name: 'Arduino Mega 2560', volts: 5, family: 'arduino', shield: true, skynetFw: true, fwUntested: true, fwLoadProven: true, pins: range(2, 53), pwm: [...range(2, 13), '44', '45', '46'],
    counter: ['2', '3', '18', '19', '20', '21'], spi: ['50', '51', '52'], onewire: '40', onewire2: '41', i2c: [], analog: 16, a0: 54, usb: ['0', '1'], label: D,
    // the ESP32 WiFi bridge talks on Serial1 (D18 TX1, D19 RX1; firmware/Mega_BrewPanel LINK Serial1); D53 is the Mega's SPI select pin
    sharedWith: { 18: 'WiFi bridge (Serial1): not on WiFi', 19: 'WiFi bridge (Serial1): not on WiFi', 53: 'SPI select pin: outputs only on Ethernet or with RTD boards' },
    linkPins: { esp32: ['18', '19'], wifishield: ['5', '7', '10', '50', '51', '52'] }, ss: '53' },
  uno: { name: 'Arduino Uno R3', volts: 5, family: 'arduino', shield: true, ...UNO_SHAPE, analog: 6, a0: 14 },
  unoR4: { name: 'Arduino Uno R4 (Minima or WiFi)', volts: 5, family: 'arduino', shield: true, wifi: 'WiFi (Uno R4 WiFi only)', ...UNO_SHAPE, pins: range(0, 13), counter: ['0', '1', '2', '3', '8'], usb: [], analog: 6, a0: 14 },      // Arduino's Uno R4 Minima and WiFi pinouts: D0-D3, D8 are interrupts on both, each its own
  nano: { name: 'Arduino Nano', volts: 5, family: 'arduino', shield: true, eth: 'Ethernet (W5500 module, CS on D10)', ...UNO_SHAPE, analog: 8, a0: 14 },
  nanoEvery: { name: 'Arduino Nano Every', volts: 5, family: 'arduino', shield: true, eth: 'Ethernet (W5500 module, CS on D10)', ...UNO_SHAPE, pins: range(0, 13), pwm: ['3', '5', '6', '9', '10'], counter: range(0, 13), usb: [], analog: 8, a0: 14 },
  leonardo: { name: 'Arduino Leonardo', volts: 5, family: 'arduino', shield: true, pins: range(0, 13), pwm: ['3', '5', '6', '9', '10', '11', '13'], counter: ['0', '1', '2', '3', '7'],
    spi: [], onewire: '8', i2c: ['2', '3'], analog: 12, a0: 18, aOn: LEO_A, usb: [], label: D },
  micro: { name: 'Arduino Micro', volts: 5, family: 'arduino', shield: true, eth: 'Ethernet (W5500 module, CS on D10)', pins: range(0, 13), pwm: ['3', '5', '6', '9', '10', '11', '13'], counter: ['0', '1', '2', '3', '7'],
    spi: [], onewire: '8', i2c: ['2', '3'], analog: 12, a0: 18, aOn: LEO_A, usb: [], label: D },
  due: { name: 'Arduino Due', volts: 3.3, family: 'arduino', shield: true, pins: range(2, 53), pwm: range(2, 13), counter: range(2, 53), spi: [], onewire: '40', i2c: ['20', '21'], analog: 12, a0: 54, usb: ['0', '1'], label: D },
  giga: { name: 'Arduino GIGA R1 WiFi', volts: 3.3, family: 'wifi', shield: true, pins: range(0, 53), pwm: range(2, 13), counter: range(0, 53), spi: [], onewire: '40', i2c: ['20', '21'], analog: 12, usb: [], label: D },
  nanoEsp32: { name: 'Arduino Nano ESP32', volts: 3.3, family: 'wifi', noEthernet: true, weakOut: ['1'], wifiAdc2: ['A4', 'A5', 'A6', 'A7'], pins: range(0, 13), pwm: range(0, 13), counter: range(0, 13), spi: ['11', '12', '13'], onewire: '8', i2c: [], analog: 8, usb: [], label: D },
  grandCentral: { name: 'Adafruit Grand Central M4', volts: 3.3, family: 'arduino', shield: true, skynetFw: true, fwUntested: true, fwLoadProven: true, wifiShield: true,
    // the WINC1500 WiFi shield: select D10, interrupt D7, reset D5
    linkPins: { wifishield: ['5', '7', '10'] }, pins: range(0, 53),
    pwm: [...range(2, 9), '11', ...range(13, 45), '48', ...range(50, 53)],
    // counter: one per interrupt (INT 0-15), so every flow meter has its own. (The spi, onewire and i2c lists were cut off by this
    // comment before 2026-12-13, so any Port pick on a Grand Central failed: "Cannot read properties of undefined")
    counter: ['0', '1', '2', '3', '6', '7', '14', '15', '16', '17', '18', '19', '23', '28', '32', '33'], spi: ['50', '51', '52'], onewire: '40', i2c: ['20', '21'],
    analog: 16, a0n: i => (i < 8 ? 67 + i : 46 + i), usb: [], label: D },      // BruControl's numbers: A0-A7 = 67-74, A8-A15 = 54-61
  featherM0: { name: 'Adafruit Feather M0 (WiFi)', volts: 3.3, family: 'wifi', skynetFw: true, fwUntested: true, pins: ['0', '1', '5', '6', '9', '10', '11', '12', '13'], pwm: ['5', '6', '9', '10', '11', '12', '13'],
    counter: ['0', '1', '5', '6', '9', '10', '11', '12', '13'], spi: [], onewire: '12', i2c: [], analog: 6, usb: [], label: D, wifi: 'WiFi (Feather M0 WiFi only)',
    // an Ethernet FeatherWing (W5500), as BruControl's wiring map (FW46A) allows: its select pin D10 (OakBarn Brewery, 2026-12-24: "Yes make it
    // importable as it is in BruControl"; "can you add ethernet to a feather MO?")
    eth: 'Ethernet (Ethernet FeatherWing, CS on D10)', linkPins: { ethernet: ['10'] }, sharedWith: { 10: 'Ethernet FeatherWing select pin: not on Ethernet' } },
  // GPIO0 as BruControl's ESP32 wiring map (FW46) has it (OakBarn Brewery, 2026-11-13: a pin BruControl allows, Skynet allows for the same use):
  // a start-up pin (the BOOT button), offered last. GPIO3, the USB receive line: a Port on WiFi and Ethernet, offered last, never on USB
  // (linkPins.serial, refused with why: noPortWhy; OakBarn Brewery, 2026-12-24, Rule 6.34).
  esp32: { name: 'ESP32', volts: 3.3, family: 'wifi', strict: true, skynetFw: true, fwUntested: true, pins: ['0', '2', '3', '4', '5', ...range(12, 19), '21', '22', '23', '25', '26', '27', '32', '33', '34', '35', '36', '39'],
    pwm: ['0', '2', '3', '4', '5', ...range(12, 19), '21', '22', '23', '25', '26', '27', '32', '33'], counter: ['0', '2', '3', '4', '5', ...range(12, 19), '21', '22', '23', '25', '26', '27', '32', '33', '34', '35', '36', '39'], noPortWhy: { 3: USB_RX },
    spi: ['18', '19', '23'], onewire: '4', i2c: ['21', '22'], analog: ['A0', 'A3', 'A4', 'A5', 'A6', 'A7'], aGpio: { A0: 36, A3: 39, A4: 32, A5: 33, A6: 34, A7: 35 },
    inputOnly: ['34', '35', '36', '39'], avoid: ['0', '2', '3', '5', '12', '15', '16', '17'], usb: ['1'], importOnly: ['3'],
    // an ESP32 with an Ethernet port (WT32-ETH01, Olimex ...): its LAN8720 uses the fixed RMII pins; the clock and control pins differ by board.
    // On USB, GPIO3 carries the USB link.
    linkPins: { ethernet: ['19', '21', '22', '25', '26', '27'], serial: ['3'] },
    sharedWith: { 19: ETH_RMII, 21: ETH_RMII, 22: ETH_RMII, 25: ETH_RMII, 26: ETH_RMII, 27: ETH_RMII, 0: ETH_MAYBE, 18: ETH_MAYBE, 23: ETH_MAYBE },
    startWarn: START_PIN_WARN, avoidWhy: { 0: 'start-up pin ⚠, and the BOOT button', 2: START_PIN_TAG, 5: START_PIN_TAG, 12: START_PIN_TAG, 15: START_PIN_TAG, 3: 'USB receive line: not on a USB connection', 16: 'not on WROVER boards', 17: 'not on WROVER boards' }, pinWarn: { 16: WROVER, 17: WROVER }, label: p => `GPIO\u00a0${p}` },
  // Olimex ESP32-EVB (Rev K, ESP32-WROOM-32; OakBarn Brewery, 2026-12-21: "I found my esp 32 and would just like to connect it"). Olimex's and
  // Espressif's pin map (the esp32-evb board files): two relays on GPIO32 and GPIO33 (they switch ON with HIGH; the Skynet firmware knows),
  // button BUT1 on GPIO34, Ethernet (LAN8710) on GPIO0, 18, 19, 21, 22, 23, 25, 26, 27 (never offered), microSD on GPIO2, 14, 15 (SD cards are
  // not used, Rule 6.11, so they are free; GPIO14, 15 and 2 are also the UEXT SPI the RTD and thermocouple boards use), CAN on GPIO5 and 35,
  // IR on GPIO12 and 39, UEXT I2C on GPIO13 and 16, UEXT serial on GPIO4 and 36, GPIO17 on UEXT. A WROOM module: GPIO16 and GPIO17 are safe.
  esp32evb: { name: 'Olimex ESP32-EVB', volts: 3.3, family: 'wifi', strict: true, eth: 'Ethernet (built in)', skynetFw: true, fwUntested: true,
    pins: ['32', '33', '4', '13', '16', '17', '2', '5', '12', '14', '15', '34', '35', '36', '39'], noPortWhy: { 3: USB_RX_EVB },
    pwm: ['4', '13', '16', '17', '2', '5', '12', '14', '15'], counter: ['4', '13', '16', '17', '2', '5', '12', '14', '15', '35', '36', '39'],
    spi: ['14', '15', '2'], onewire: '4', i2c: ['13', '16'], analog: ['A0', 'A3', 'A7'], aGpio: { A0: 36, A3: 39, A7: 35 },
    inputOnly: ['34', '35', '36', '39'], avoid: ['2', '5', '12', '14', '15', '35', '39'], usb: ['1', '3'], relays: ['32', '33'],
    sharedWith: { 2: 'microSD slot (SD cards are not used)', 14: 'microSD slot (SD cards are not used)', 15: 'microSD slot (SD cards are not used)' },
    startWarn: START_PIN_WARN, avoidWhy: { 2: 'start-up pin ⚠, and the UEXT SPI', 5: 'start-up pin ⚠, and the CAN port', 12: 'start-up pin ⚠, and the IR sender', 14: 'the UEXT SPI', 15: 'start-up pin ⚠, and the UEXT SPI', 35: 'the CAN port', 39: 'the IR receiver' },
    label: p => ({ 32: 'Relay 1 (GPIO\u00a032)', 33: 'Relay 2 (GPIO\u00a033)', 34: 'Button BUT1 (GPIO\u00a034)' }[p] || `GPIO\u00a0${p}`) },
  // The newer ESP32 chips (OakBarn Brewery, 2026-12-21: "Find out what those newer boards need and update the esp-32"). One Skynet firmware,
  // built for each chip. Ports from Espressif's datasheets and the Arduino ESP32 core's pin maps (variants/esp32xx/pins_arduino.h): never the
  // flash pins, the USB pins (USB D- / D+) or UART0 (the USB link on boards with a USB-serial chip); analog only on ADC1 (ADC2 stops while WiFi
  // is on). The ESP32-H2 is left out: no WiFi (Bluetooth LE, Zigbee and Thread only), Help 260.
  esp32s2: { name: 'ESP32-S2', volts: 3.3, family: 'wifi', strict: true, noEthernet: true, skynetFw: true, fwUntested: true,
    pins: [...range(0, 18), '21', ...range(33, 42), '46'], pwm: [...range(0, 18), '21', ...range(33, 42)], counter: [...range(0, 18), '21', ...range(33, 42), '46'],
    spi: ['36', '37', '35'], onewire: '4', i2c: ['8', '9'], analog: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'], aGpio: { A0: 1, A1: 2, A2: 3, A3: 4, A4: 5, A5: 6, A6: 7, A7: 8 },
    inputOnly: ['46'], avoid: ['0', '46'], usb: ['19', '20', '43', '44'], label: p => `GPIO\u00a0${p}` },
  esp32s3: { name: 'ESP32-S3', volts: 3.3, family: 'wifi', strict: true, noEthernet: true, skynetFw: true, fwUntested: true,
    pins: [...range(0, 18), '21', ...range(38, 42), '46', '47', '48'], pwm: [...range(0, 18), '21', ...range(38, 42), '46', '47', '48'], counter: [...range(0, 18), '21', ...range(38, 42), '46', '47', '48'],
    spi: ['12', '13', '11'], onewire: '4', i2c: ['8', '9'], analog: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'], aGpio: { A0: 1, A1: 2, A2: 3, A3: 4, A4: 5, A5: 6, A6: 7, A7: 8 },
    avoid: ['0', '3', '46', '48'], avoidWhy: { 48: 'the colour LED on many boards' }, usb: ['19', '20', '43', '44'], label: p => `GPIO\u00a0${p}` },
  esp32c3: { name: 'ESP32-C3', volts: 3.3, family: 'wifi', strict: true, noEthernet: true, skynetFw: true, fwUntested: true,
    pins: range(0, 10), pwm: range(0, 10), counter: range(0, 10),
    spi: ['4', '5', '6'], onewire: '10', i2c: ['8', '9'], analog: ['A0', 'A1', 'A2', 'A3', 'A4'], aGpio: { A0: 0, A1: 1, A2: 2, A3: 3, A4: 4 },
    avoid: ['2', '8', '9'], avoidWhy: { 8: 'start-up pin, and the LED on many boards', 9: 'start-up pin, and the BOOT button' }, usb: ['18', '19', '20', '21'], label: p => `GPIO\u00a0${p}` },
  esp32c6: { name: 'ESP32-C6', volts: 3.3, family: 'wifi', strict: true, noEthernet: true, skynetFw: true, fwUntested: true,
    pins: [...range(0, 11), '14', '15', ...range(18, 23)], pwm: [...range(0, 11), '14', '15', ...range(18, 23)], counter: [...range(0, 11), '14', '15', ...range(18, 23)],
    spi: ['21', '20', '19'], onewire: '18', i2c: ['23', '22'], analog: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6'], aGpio: { A0: 0, A1: 1, A2: 2, A3: 3, A4: 4, A5: 5, A6: 6 },
    avoid: ['4', '5', '8', '9', '15', '10', '11', '14'], avoidWhy: { 9: 'start-up pin, and the BOOT button', 10: 'missing on some ESP32-C6 chips', 11: 'missing on some ESP32-C6 chips', 14: 'missing on some ESP32-C6 chips' },
    usb: ['12', '13', '16', '17'], label: p => `GPIO\u00a0${p}` },
  esp8266: { name: 'ESP8266 (NodeMCU, Wemos D1)', volts: 3.3, family: 'wifi', strict: true, noEthernet: true, skynetFw: true, fwUntested: true, pins: ['16', '5', '4', '0', '2', '14', '12', '13', '15'],
    pwm: ['5', '4', '0', '2', '14', '12', '13', '15'], counter: ['5', '4', '0', '2', '14', '12', '13', '15'], spi: ['12', '13', '14'], onewire: '2', i2c: ['4', '5'], analog: 1,
    pwmAll: true, avoid: ['0', '2', '15'], usb: ['1', '3'],      // pwmAll: its PWM is made by the program on every pin but GPIO16, so no pin is kept for it
    label: p => `GPIO\u00a0${p}` + ({ 16: ' (D0)', 5: ' (D1)', 4: ' (D2)', 0: ' (D3)', 2: ' (D4)', 14: ' (D5)', 12: ' (D6)', 13: ' (D7)', 15: ' (D8)' }[p] || '') },
  // Arduino Opta (OakBarn Brewery, 2026-11-19: "Opta can be built now as well"; Panel Updates entry 34, step 1; Arduino's AFX00001/2/3 pinout).
  // A small PLC on a DIN rail: 4 relays (Normally Open, 250 V AC, 10 A) and 8 inputs I1-I8, each digital or 0-10 V analog. Its Ports go by
  // name: Relay 1-4 are R1-R4 (the program's D0-D3), the inputs I1-I8 (A0-A7). Ethernet is built in and uses no pin (no D10).
  opta: { name: 'Arduino Opta', volts: 24, family: 'arduino', opta: true, eth: 'Ethernet (built in)', wifi: 'WiFi (Opta WiFi only)',
    pins: [...OPTA_RELAYS, ...OPTA_INPUTS], pwm: OPTA_RELAYS, counter: OPTA_INPUTS, spi: [], i2c: [], analog: OPTA_INPUTS, inputOnly: OPTA_INPUTS, usb: [],
    label: p => (/^R\d$/.test(p) ? `Relay ${p.slice(1)}` : p) },
  pi: { name: 'Raspberry Pi', volts: 3.3, family: 'pi', pins: range(2, 27), pwm: range(2, 27), truePwm: ['12', '13', '18', '19'], counter: range(2, 27), spi: ['7', '8', '9', '10', '11'], onewire: '4', i2c: ['2', '3'], analog: 0, usb: [], label: p => `GPIO\u00a0${p}` },
};
// The words for a board whose Skynet firmware has not been run on a real board yet (fwUntested; OakBarn Brewery, 2026-12-22: "write the
// firmware for it, but with the Caveat that the hardware has not been tested"): shown where the board is picked and before its firmware
// is loaded. '' for a board that has passed its bench test.
// fwLoadProven: the Panel's load worked on a real board, but its outputs are not tested yet (Grand Central, OakBarn Brewery's board, 2027-01-01)
export const fwUntestedWords = b => (BOARD_INFO[b]?.fwUntested && BOARD_INFO[b]?.fwLoadProven ? `Loading this firmware works on a real ${BOARD_INFO[b].name}, but its outputs have not been tested yet. Test every output with nothing connected before you use it.`
  : BOARD_INFO[b]?.fwUntested ? `This firmware has not been tested on a real ${BOARD_INFO[b].name}. Test every output with nothing connected before you use it.` : '');
// The Big Warning before the Skynet firmware goes onto a board (OakBarn Brewery, 2026-12-24: "A Big Warning that any Firmware on an
// Interface will be overwritten and a Return to BruControl will require they reflash their cards with the Firmware they were using, and
// that may require a USB connection. A USB connection is also required to flash the interfaces for the Skynet Firmware", then "That will
// only Pop Up for BruControl Importers, other get a more generic Warning that any firmware will be overwritten and a return to the
// previous firmware must be totally done by the User, as Skynet cannot know the exact firmware that was on the interface"; Rules 6.52 and
// 11.3). Shown on the pop-up after Save and Build all, on ⚡ Load firmware and on 🔁 Switch every board.
// bru: this brewery came from a BruControl import (the only case that names it, Rule 11.3); backup: the page tries a backup first (the
// switch), Load firmware makes none. The general words promise no way back: the user does it all.
export const FW_WARN_TITLE = '⚠ Any firmware already on a board is overwritten';
export const fwWarnLines = ({ bru = false, backup = true } = {}) => bru ? [
  'Any firmware on an Interface is overwritten by the Skynet firmware, the BruControl firmware too.',
  'A return to BruControl requires every board to be loaded again with the BruControl firmware it was using, and that may need a USB cable to each board.',
  backup ? 'Skynet will attempt to back up each board first. ↩ Put the old firmware back… can return BruControl Firmware 46 from those backups, but a backup is not guaranteed.'
    : 'Load firmware makes no backup. To keep one, use 🔁 Switch every board… on the Interfaces page instead.',
  'A USB cable that carries data is also needed to load the Skynet firmware onto each board.',
] : [
  'Any firmware on a board is overwritten by the Skynet firmware.',
  'A return to the previous firmware must be done entirely by you: Skynet cannot know the exact firmware that was on the board.',
  'A USB cable that carries data is needed to load the Skynet firmware onto each board.',
];
// equipment off while a board is loaded: its pins can switch on and off while the firmware is written
export const FW_POWER_OFF = 'Keep the power to your heaters, pumps and valves off while a board is loaded.';
// An ESP32's GPIO3 carries the USB link while the firmware is loaded, so whatever is wired to it can switch by itself (OakBarn Brewery,
// 2026-12-24, Rule 6.34): the Devices on GPIO3 of an ESP32 in this Schema, named, so their power is turned off first
export const FW_GPIO3 = 'An ESP32 is loaded over USB, and GPIO\u00a03 carries that USB link, so whatever is wired to GPIO\u00a03 can switch on and off by itself. Turn off the power to it first.';
export const gpio3Devices = (devices = [], elements = []) => {
  const esp = new Set((devices ?? []).filter(d => d?.board === 'esp32').map(d => d.name));
  return (elements ?? []).filter(e => esp.has(e.device) && ['channel', 'dualThrowChannel', 'pin2', 'pin3', 'pin4', 'sckPin', 'dirPin', 'enablePin', 'homePin'].some(f => String(e[f] ?? '') === '3'));
};
export const fwGpio3Words = (devices, elements) => { const l = gpio3Devices(devices, elements); return l.length ? `⚠ ${FW_GPIO3} On GPIO\u00a03 now: ${l.map(e => `${e.label || e.name} (${e.device})`).join(', ')}.` : ''; };
// The boards that still need the Skynet firmware, from the rows of the switch's check (lib/fwswitch.js switchRows): the ones to switch,
// and the ones with no Skynet firmware yet. A Raspberry Pi (no firmware) and a board already on the Skynet firmware need nothing.
export const fwNeedRows = (rows = []) => rows.filter(r => r?.state === 'ready' || r?.state === 'noFw');
// The Board list, in this order: the Mega first (the board most brewers have), the other Arduino boards, then the ESP and Pi boards
export const BOARD_ORDER = ['mega', 'uno', 'unoR4', 'nano', 'nanoEvery', 'leonardo', 'micro', 'due', 'giga', 'nanoEsp32', 'grandCentral', 'featherM0', 'opta', 'esp32', 'esp32evb', 'esp32s2', 'esp32s3', 'esp32c3', 'esp32c6', 'esp8266', 'pi'];
// the analog Ports of a board, A0 first ('A0', 'A1' ...)
export const analogPins = b => Array.isArray(b?.analog) ? b.analog : Array.from({ length: b?.analog || 0 }, (_, i) => 'A' + i);
// how an analog Port is shown, on one line (OakBarn Brewery, 2026-11-30: "Try to keep to 1 Line A0/54"): "A3/57" on a Mega (BruControl's
// number), "A3/GPIO39" on an ESP32, "A6/24 on D4" on a Leonardo, "A3" on a board with no number
export function analogLabel(p, b) {
  const n = +String(p).slice(1);
  if (b?.aGpio?.[p] !== undefined) return `${p}/GPIO\u00a0${b.aGpio[p]}`;
  if (b?.a0n) return `${p}/${b.a0n(n)}`;
  if (b?.aOn?.[p]) return `${p}/${b.a0 + n} on D${b.aOn[p]}`;
  return b?.a0 !== undefined ? `${p}/${b.a0 + n}` : p;
}
// BruControl's board type names (its Interface "Type") to a Skynet board, for the BruControl Import ('' = not known: the Interface
// pop-up asks for it). Most exact first. The chip's name wins over "Feather" (a Feather HUZZAH ESP8266 is an ESP8266); a Feather with a chip
// Skynet has no firmware for (M4, nRF52, RP2040) is not known. BruControl's own list names only "Adafruit Feather M0".
export const BRU_BOARD_NAMES = [[/nano.*esp32/i, 'nanoEsp32'], [/esp32.?evb/i, 'esp32evb'], [/grand\s*central/i, 'grandCentral'], [/esp\s*8266|esp8285|nodemcu|wemos|sonoff/i, 'esp8266'],
  [/esp|m5stack|huzzah\s*32/i, 'esp32'], [/feather(?!.*(m4|nrf|rp\s*2040|huzzah))/i, 'featherM0'], [/mega/i, 'mega'], [/\bdue\b/i, 'due'], [/giga/i, 'giga'], [/uno.*r4|r4.*(minima|wifi)/i, 'unoR4'], [/\buno\b/i, 'uno'],
  [/nano.*every/i, 'nanoEvery'], [/nano/i, 'nano'], [/leonardo/i, 'leonardo'], [/\bmicro\b/i, 'micro']];
export const boardFromBru = type => BRU_BOARD_NAMES.find(([re]) => re.test(String(type ?? '')))?.[1] ?? '';
