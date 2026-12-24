// BruControl board names to Skynet boards: the chip's name wins over "Feather" (coordinator, 2026-12-24, from OakBarn Brewery's
// "So other feathers would work, even the ones with 8266 chips"). Names from BruControl's Interface Wiring Maps page.
import assert from 'node:assert/strict';
import { boardFromBru } from '../public/boards.js';
const want = {
  'Arduino MEGA 2560': 'mega', 'Adafruit Feather M0': 'featherM0', 'ESP32 Development Module': 'esp32', 'ESP8266/85 Generic Module': 'esp8266',
  'Adafruit Grand Central M4': 'grandCentral', 'Arduino Due': 'due', 'Arduino UNO': 'uno', 'NodeMCU or Wemos D1': 'esp8266', 'Sonoff TH / Dual': 'esp8266',
  'Adafruit Feather HUZZAH ESP8266': 'esp8266', 'Feather HUZZAH32': 'esp32', 'Adafruit Feather M4 Express': '', 'Feather nRF52840': '', 'Feather RP2040': '',
};
for (const [name, b] of Object.entries(want)) assert.equal(boardFromBru(name), b, name);
console.log('brufeather ok');
