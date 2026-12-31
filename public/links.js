import { BOARD_INFO, BOARD_ORDER } from './boards.js';

// Connection ranking (Fritz, 2026-10-26): how safe each link to the Brain is, by board.
// USB is safest. Ethernet and WiFi depend on the network.
// Heating Devices on a network link are allowed with a warning (Fritz, 2026-10-26); the board turns all outputs OFF
// when it hears nothing from the Brain for the Interface's "lost link" delay (user set, 3 to 600 s, default 10).

// The boards Skynet has a program for (OakBarn Brewery, 2026-11-15, Add Interface markup: "List Boards Only"): no "other" board.
// Every standard Arduino board and every board BruControl listed (OakBarn Brewery, 2026-11-19, Rule 6.3), from public/boards.js.
export const BOARDS = BOARD_ORDER.map(b => [b, BOARD_INFO[b].name]);
// The Connection choices of each board (the same markup: "Connection would be based on Board, like Ethernet (with W5100 Shield)").
// No Simulator: the Simulator belongs to the panel, not to a board (Rule 10.10). A Raspberry Pi's program talks over the network only.
// a WINC1500 WiFi shield on a Mega or Grand Central, as BruControl's wiring map allows (OakBarn Brewery, 2026-12-24: "Make sure all the
// intefaces can be imported ... as they are allowed in BruControl"). Its own Connection: the Mega's other WiFi is the ESP32 bridge.
export const WIFI_SHIELD = 'WiFi (WINC1500 WiFi shield)';
// the Connections that go over the network
export const NET_LINKS = ['ethernet', 'esp32', 'wifishield'];
const CONNECTIONS = {
  mega: [['serial', 'USB'], ['ethernet', 'Ethernet (with W5100 or W5500 Shield)'], ['esp32', 'WiFi (through an ESP32 bridge)'], ['wifishield', WIFI_SHIELD]],
  esp32: [['serial', 'USB'], ['ethernet', 'Ethernet (an ESP32 with an Ethernet port)'], ['esp32', 'WiFi (built in)']],
  pi: [['ethernet', 'Ethernet (or the Brain itself)'], ['esp32', 'WiFi (built in)']],
};
for (const b of BOARD_ORDER) {
  const x = BOARD_INFO[b]; if (CONNECTIONS[b]) continue;
  CONNECTIONS[b] = [['serial', 'USB'], ...(x.noEthernet ? [] : [['ethernet', x.eth || 'Ethernet (with W5100 or W5500 Shield)']]),
    ...(x.wifi ? [['esp32', x.wifi]] : x.family === 'wifi' ? [['esp32', 'WiFi (built in)']] : []), ...(x.wifiShield ? [['wifishield', WIFI_SHIELD]] : [])];
}
export const connChoices = board => CONNECTIONS[board] || CONNECTIONS.mega;
// a board with WiFi built in (not the Raspberry Pi, which talks by Ethernet first, or a board where only one model has WiFi): it starts on
// WiFi when it is picked for an Interface (OakBarn Brewery, 2026-12-04: "For Boards like an ESP-32 (and others) you need the WiFi")
export const wifiBoard = board => board !== 'pi' && (CONNECTIONS[board] || []).some(([c, l]) => c === 'esp32' && l === 'WiFi (built in)');
export const LINK_NAMES = { serial: 'USB', ethernet: 'Ethernet', esp32: 'WiFi', wifishield: 'WiFi', simulator: 'Simulator' };

// level: best, good, ok, poor (best first)
const RANKS = {
  mega: {
    serial: ['best', 'Best: safest, most reliable'],
    ethernet: ['ok', 'OK: depends on the network. If the network fails the board turns all outputs OFF after the lost link delay'],
    esp32: ['poor', 'Poor: WiFi (through an ESP32 bridge) can drop often'],
    wifishield: ['good', 'Good, as long as no heating Device is on it'],
  },
  esp32: {
    serial: ['best', 'Best: safest, most reliable'],
    ethernet: ['good', 'Good: depends on the network. If the network fails the board turns all outputs OFF after the lost link delay'],
    esp32: ['good', 'Good, as long as no heating Device is on it'],
  },
};
// Raspberry Pi GPIO (firmware/Pi_GPIO, 2026-10-27): the Pi program is reached over the network only. On the Brain itself
// (address 127.0.0.1 or localhost) nothing leaves the computer, so it is as safe as USB.
RANKS.pi = {
  serial: ['poor', 'Not used: the Raspberry Pi program connects by Ethernet. On the Brain itself use Ethernet with address 127.0.0.1'],
  ethernet: ['good', 'Good: depends on the network. If the network fails the Pi turns all outputs OFF after the lost link delay'],
  esp32: ['ok', 'OK: depends on the WiFi. If it drops the Pi turns all outputs OFF after the lost link delay'],
};
// The other boards (2026-11-19): an Arduino-type board is rated like a Mega, a board with WiFi built in like an ESP32. Built-in WiFi
// is not the Mega's ESP32 bridge, so it is Good (Poor with a heating Device on it, as on an ESP32).
for (const b of BOARD_ORDER) if (!RANKS[b]) RANKS[b] = { serial: RANKS.mega.serial, ethernet: BOARD_INFO[b].family === 'wifi' ? RANKS.esp32.ethernet : RANKS.mega.ethernet, esp32: RANKS.esp32.esp32, wifishield: RANKS.mega.wifishield };
const onThisComputer = d => /^(127\.\d+\.\d+\.\d+|localhost|::1)$/i.test(String(d?.host || '').trim());

// An Interface saved before boards were asked: guess from its name (an "ESP..." name is an ESP32, anything else a Mega). A board
// the BruControl Import could not tell is '' (not picked yet): the Interface pop-up asks for it.
export const boardOf = d => d?.board ?? (/esp/i.test(d?.name || '') ? 'esp32' : 'mega');
// An Interface's Connection (USB, Ethernet, WiFi or Simulator) is kept as .connection, and the real one of a board in the simulator
// as .realConnection (OakBarn Brewery, 2026-11-09: hidden names match what is shown).
export const connOf = d => d?.connection ?? '';
export const realConnOf = d => d?.realConnection ?? '';
// The real link: a board in the simulator keeps the link it will have on real hardware
export const linkOf = d => connOf(d) === 'simulator' ? realConnOf(d) : connOf(d);

// Devices that heat: electric elements, burner gas valves and igniters, heat pads, and the outputs of PID, Hysteresis and Duty Cycle
const HEAT_CODES = new Set(['H_Element', 'HtPad', 'Igniter', 'Ignit', 'Valve_Sgas']);      // H_Element on a PWM or 0-10 V port was H_PWM / H_AO
export const isHeating = el => !!el && (['pid', 'hysteresis', 'dutyCycle', 'deadband'].includes(el.type) || HEAT_CODES.has(el.typeCode) || el.subtype === 'element');

// { level, text } for an Interface; heating = it has a heating Device on it
export function rating(d, heating = false) {
  const r = RANKS[boardOf(d)]?.[linkOf(d)];
  if (!r) return { level: '', text: '' };
  if (boardOf(d) === 'pi' && linkOf(d) === 'ethernet' && onThisComputer(d)) return { level: 'best', text: 'Best: the Brain\'s own pins, no network in between' };
  if (heating && ['esp32', 'wifishield'].includes(linkOf(d))) return { level: 'poor', text: 'Poor: a heating Device is on a WiFi link' };
  return { level: r[0], text: r[1] };
}

// A heating Device on a network Interface (Ethernet or WiFi) is allowed, with this warning ('' when it is on USB)
export function heatingLinkWarning(el, devices) {
  if (!isHeating(el) || !el.device) return '';
  const d = (devices || []).find(x => x.name === el.device);
  if (!d || !NET_LINKS.includes(linkOf(d)) || (boardOf(d) === 'pi' && onThisComputer(d))) return '';
  return `Warning: ${el.name} heats and ${d.name} is on ${linkOf(d) === 'ethernet' ? 'Ethernet' : 'WiFi'}. If the link is lost, the board turns all outputs OFF after ${lostLinkSec(d)} s (set on the Devices page). USB is safest.`;
}

// Lost link delay: seconds of silence from the Brain before the board turns all outputs OFF (the Brain pings every 2 s)
export const LOST_LINK = { min: 3, max: 600, def: 10 };
export function lostLinkSec(d) {
  const n = Math.round(Number(d?.lostLinkSec));
  return Number.isFinite(n) && n > 0 ? Math.min(LOST_LINK.max, Math.max(LOST_LINK.min, n)) : LOST_LINK.def;
}
