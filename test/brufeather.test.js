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
// each board's network link from BruControl's TCP, as its wiring map allows (OakBarn Brewery, 2026-12-24: "Make sure all the
// intefaces can be imported ... as they are allowed in BruControl"); every one must be a choice the Panel offers for that board
{
  const { netLinkOf } = await import('../lib/bruimport.js');
  const { connChoices } = await import('../public/links.js');
  const tcp = { mega: 'ethernet', grandCentral: 'ethernet', due: 'ethernet', uno: 'ethernet', featherM0: 'esp32', esp32: 'esp32', esp8266: 'esp32' };
  for (const [b, c] of Object.entries(tcp)) {
    assert.equal(netLinkOf(b, 'TCP'), c, b);
    assert.ok(connChoices(b).some(([k]) => k === c), `${b}: ${c} is offered`);
  }
  assert.equal(netLinkOf('featherM0', 'Ethernet'), 'ethernet');
  assert.equal(netLinkOf('esp8266', 'Ethernet'), 'esp32', 'an ESP8266 has no Ethernet');
  console.log('brufeather links ok');
}
// the Interfaces page's Connection list: the brewer's pick is kept when the board offers it
{
  const { applyLinks } = await import('../lib/importer.js');
  const devs = [{ name: 'A', board: 'mega', connection: 'ethernet', host: '10.0.0.5', port: 5000 }, { name: 'B', board: 'esp8266', connection: 'esp32', host: 'x', port: 5000 }];
  applyLinks(devs, { A: 'esp32', B: 'ethernet' });
  assert.equal(devs[0].connection, 'esp32', 'a Mega may be on WiFi');
  assert.equal(devs[1].connection, 'esp32', 'an ESP8266 has no Ethernet: kept');
  applyLinks(devs, { A: 'serial' }); assert.equal(devs[0].connection, 'serial'); assert.ok(!('host' in devs[0]) && !('port' in devs[0]));
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(ui, /class="ifLink"/); assert.match(ui, /ifLinks: Object\.fromEntries/);
  console.log('brufeather picks ok');
}
