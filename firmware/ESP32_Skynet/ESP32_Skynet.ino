// ESP32_Skynet - the Skynet firmware for an ESP32 board on its own (no Mega behind it). docs/DEVICE_PROTOCOL.md, Skynet Rule 6.34
// MIT License Granted - Copyright (c) OakBarn Brewery 2026
//
// Brewers never open this file: the Panel loads the ready-made firmware onto the board over USB (☰ Menu > Interfaces > ⚡ Load
// firmware, Help 260) and sets the board's WiFi at the same time. It is here so anyone can read it or build it themselves:
//   Arduino IDE: Tools > Board > esp32 > ESP32 Dev Module, Tools > PSRAM > Disabled (WROVER boards too: PSRAM uses GPIO16/17).
//   Newer chips: Board ESP32S2 / ESP32S3 / ESP32C3 / ESP32C6 Dev Module; on the S3, C3 and C6 also USB CDC On Boot > Enabled
//   (and on the S3 USB Mode > Hardware CDC and JTAG), so it talks on the chip's own USB port too. Not the ESP32-H2: no WiFi.
//   Libraries: OneWire, DallasTemperature, Adafruit MAX31865, Adafruit MAX31856, Adafruit MAX31855 (and Adafruit BusIO), HX711 (Rob Tillaart, as the Mega), AccelStepper.
//   GitHub builds it on every change (.github/workflows/esp32-firmware.yml) into firmware/ESP32_Skynet/bin (bin/<chip>/ for the newer chips).
//
// No pin lists. A pin gets its job from the Brain (the Pi GPIO program works the same way):
//   DO / PWM / AO on a pin makes it an output, remembered in the board's flash and set OFF every time the board starts.
//   CFG DI makes it an input, CFG FLOW a flow meter counter, CFG OW a 1-Wire bus, CFG RTD / CFG TC a probe board chip-select.
//   The analog pins (A0 = GPIO36, A3 = 39, A4 = 32, A5 = 33, A6 = 34, A7 = 35; the only ones that read while WiFi is on) are
//   reported every second as "A <n> <0-1023>" unless the pin has another job.
// Safety: every output is OFF when the board starts, and OFF when the Brain is quiet for the lost link delay (CFG WD, Rule 6.3).
//
// Links: USB (115200) and WiFi (TCP port 4100) at the same time. WiFi is set either
//   - over USB by the Panel's Load firmware page:  WIFI <name as hex> <password as hex> [fixed address]  ->  WIFI OK <address> / WIFI FAIL <why>
//   - or with a phone: with no WiFi set (or its WiFi not found for 2 minutes) the board makes its own WiFi named Skynet-Setup-XXXX.
//     Join it and the page opens (or browse to 192.168.4.1): pick the brewery WiFi, type its password, Save.
// Finding boards: a UDP line "SKYNET?" to port 4101 (broadcast) gets "SKYNET <name> <address> <firmware>" back.

// The program itself is in ESP32_Skynet.cpp (the second tab in the Arduino IDE).
