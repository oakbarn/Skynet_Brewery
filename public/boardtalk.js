// Board Talk (OakBarn Brewery, 2026-11-09, Rule 6.27): every line the Brain and a board (Interface) send each other, in plain words.
// BruControl showed no explanation of what to send or what a reply meant; Skynet explains each line. Shared by the Panel's Board Talk
// window, the Brain (lib/hardware.js keeps the lines) and Help 177, which lists every command. No imports, so node can load it too.
// The lines themselves are in docs/DEVICE_PROTOCOL.md.

// Every command: [word, what follows it, sent by ('to' = Brain to board, 'from' = board to Brain, 'both'), plain words]
export const BOARD_COMMANDS = [
  ['HELLO', '', 'to', 'Hello: the Brain asks the board who it is. The board answers HELLO with its name and program version, then reports all its inputs.'],
  ['HELLO', '<name> <program>', 'from', 'Hello back: the board\'s name and the version of its program.'],
  ['PING', '', 'to', 'Are you there? Sent every 2 seconds. A board that hears nothing for its Lost link delay turns every output OFF (a safety).'],
  ['SYNC', '<n>', 'to', 'Lost-line check (USB boards): how many lines did you get since the last check? Sent after the settings and every 30 seconds.'],
  ['SYNC', '<n> <lines>', 'from', 'The board\'s count of lines. If it is short, a line was lost on the way, and the Brain sends every setting and output again.'],
  ['CFG WD', '<seconds> S', 'to', 'Lost link delay: if the board hears nothing from the Brain this many seconds, it turns every output OFF.'],
  ['DO', '<pin> <0|1>', 'both', 'Digital output: pin turned OFF (0) or ON (1). The Brain sends it; the board answers with the same line to say it is done.'],
  ['PWM', '<pin> <0-255>', 'both', 'PWM output: how much power on a pin, 0 (none) to 255 (full). 128 is about half.'],
  ['AO', '<pin> <0-1000>', 'to', 'Analog output in tenths of a percent: 0 = 0 V or 4 mA, 1000 = 10 V or 20 mA.'],
  ['CFG DI', '<pin> <PULLUP|NOPULL> <ms>', 'to', 'Set up a digital input: its pull-up on or off, and how long (ms) a change must hold before it counts (debounce).'],
  ['CFG U3', '<0|1>', 'to', 'ESP32 only: 1 lets GPIO\u00a03 (the USB receive line) be a Port, for a Device your import had on it, while the board is on WiFi or Ethernet. 0 gives GPIO\u00a03 back to USB.'],
  ['CFG HOLD', '<slot> <1-Wire pin> <probe ROM id> <heat pin> <cool pin> <Setpoint> <heat On> <cool On> <delays ...> | <slot> OFF', 'to', 'ESP32 and ESP8266 only: a running Fermentor the board can keep at its last Setpoint by itself while the Brain is away (lost link, or a power cut). Temperatures in °F x 10, as the probe reads them. OFF ends it.'],
  ['HOLD', '<slot> SET | <slot> OFF', 'from', 'That fermentor hold is saved in the board (SET), or wiped from it (OFF).'],
  ['HOLDING', 'ON <count> | OFF', 'from', 'The board started holding this many fermentors by itself (the Brain went quiet), or stopped (the Brain is back).'],
  ['CFG RTD', '<pin> <2|3|4>', 'to', 'Set up a PT100 / PT1000 probe board (MAX31865) on this chip-select pin, with 2, 3 or 4 wires.'],
  ['CFG TC', '<pin> <type>', 'to', 'Set up a thermocouple board (MAX31856 / MAX31855) on this chip-select pin, with its type letter (K, J, T ...).'],
  ['CFG FLOW', '<pin> S', 'to', 'Raspberry Pi only: count flow meter pulses on this pin.'],
  ['CFG STEP', '<step> <dir> <enable> <flags> <top> <accel> <µs>', 'to', 'Set up a stepper motor on its STEP and DIR pins, with its top speed and how fast it speeds up.'],
  ['CFG STEP4', '<in1> <in2> <in3> <in4> <flags> <top> <accel>', 'to', 'Set up a 4-wire stepper motor board.'],
  ['CFG HOME', '<step> <switch pin> <flags>', 'to', 'A stepper motor\'s home switch.'],
  ['GO', '<step> <position> <steps/s>', 'to', 'Stepper motor: go to this position.'],
  ['RUN', '<step> <steps/s>', 'to', 'Stepper motor: keep turning at this speed (minus = backward, 0 = slow to a stop).'],
  ['STOP', '<step>', 'to', 'Stepper motor: slow down and stop.'],
  ['ZERO', '<step> <position>', 'to', 'Stepper motor: call where it is now this position.'],
  ['HOME', '<step> <steps/s> <max> <position>', 'to', 'Stepper motor: turn until the home switch is hit.'],
  ['EN', '<step> <0|1>', 'to', 'Stepper motor driver off (0, the motor turns freely) or on (1).'],
  ['DI', '<pin> <0|1>', 'from', 'Digital input: the pin reads OFF (0) or ON (1). Sent on every change, and every few seconds.'],
  ['A', '<n> <0-1023>', 'from', 'Analog input A<n>: its reading, 0 (0 V) to 1023 (5 V on a 5 V board, 3.3 V on a 3.3 V board such as an ESP32 or a Grand Central). Every second.'],
  ['ADS', '<channel> <raw>', 'from', 'ADS1115 analog board, channel 0-3: 0 to 32767 is 0 to 6.144 V. Every second.'],
  ['RTD', '<pin> <raw|NAN>', 'from', 'PT100 / PT1000 probe reading (0-32767). NAN = the probe is not working (a fault).'],
  ['TC', '<pin> <°C|NAN>', 'from', 'Thermocouple temperature in °C. NAN = the probe is open or shorted.'],
  ['T', '<probe id> <°F>', 'from', 'OneWire probe (DS18B20) temperature in °F, by the probe\'s own 16-letter id.'],
  ['P', '<pin> <count>', 'from', 'Flow meter: pulses counted since the board started. Every second.'],
  ['W', '<pin> <raw>', 'from', 'Load-cell (HX711) board on this DT pin: its raw reading. Every second.'],
  ['SP', '<step> <steps> <moving> <homed>', 'from', 'Stepper motor: where it is (in steps), moving (1) or not (0), homed (1) or not (0).'],
  ['SH', '<step> <1|0>', 'from', 'Stepper motor homing done: 1 = found the switch, 0 = gave up.'],
  ['SD', '<0|1>', 'from', 'Ethernet boards: 1 = an SD card is in the shield. SD cards are not supported: take it out.'],
  ['NET', '', 'to', 'What is your network address?'],
  ['NET', '<address|none> [WIFI|ETH]', 'from', "The board's network address, and whether it is on WiFi or Ethernet. none = no network joined yet."],
  ['WIFI', '<name hex> <password hex> [fixed address]', 'to', 'Join this WiFi. The name and password are sent as hex; Board Talk and the Log hide the password.'],
  ['WIFI OFF', '', 'to', 'Forget the WiFi: USB only (a board with a WiFi shield).'],
  ['WIFI', '<OK address|FAIL why>', 'from', 'The board joined the WiFi at this address, or could not, and why.'],
  ['WIFIFW?', '', 'to', 'Which firmware is in your WiFi chip? (boards with a WINC1500 WiFi chip)'],
  ['WIFIFW', '<installed> <A|B> <latest> | NONE', 'from', "The WiFi chip's firmware and the latest for it, or NONE (no WiFi chip in use)."],
  ['ETHIP', '<fixed address|DHCP|OFF>', 'to', 'Ethernet: use this fixed address, or let the router give one (DHCP), or Ethernet off.'],
  ['ETHIP', '<OK ...|FAIL why>', 'from', 'Ethernet set (the board may restart), or not, and why.'],
  ['LOG?', '', 'to', 'Send me your fermentation log: the readings kept while the Brain was away.'],
  ['LOG', '<time> <0|1> <reading> | END <count> | CLEARED', 'from', 'One fermentation log reading (1 = its time is a guess), the end of the log, or the log is wiped.'],
  ['LOG CLEAR', '', 'to', 'Wipe your fermentation log (the Brain has saved it).'],
  ['CFG BOARD', '<board>', 'to', "Which board this is (the Interface's Board). The board answers BOARD and may restart to use it."],
  ['BOARD', '<board>', 'from', "The board's Board is now this one."],
  ['CFG INV', '<pin> <0|1>', 'to', '1 = ON drives this pin LOW (Active Low); 0 = ON drives it HIGH.'],
  ['CFG OW', '<pin> <9-12>', 'to', 'OneWire probes on this pin, and how fine their readings are (9 to 12 bits).'],
  ['CFG HX', '<DT pin> <SCK pin>', 'to', 'A load-cell (HX711) board on these two pins (a Scale).'],
  ['CFG ADS', '0 S', 'to', 'An ADS1115 analog board on the I2C pins.'],
  ['CFG KEEP', '<pins as hex>', 'to', 'Every output pin that has a Device (bit n = pin n). The board forgets any other output pin it remembers, and its Invert; that pin rests as an input.'],
  ['KEEP', '<count>', 'from', 'How many remembered output pins the board forgot.'],
  ['CFG TIME', '<Unix seconds>', 'to', 'The time, for the fermentation log.'],
  ['U3', '<0|1>', 'from', 'ESP32: GPIO 3 is a Port (1) or the USB receive line (0).'],
  ['ERR', '<text>', 'from', 'The board reports a problem, in its own words.'],
];

// a WiFi name sent as hex (WIFI <name hex> <password hex>) back to text, or '' when it is not hex
const hexText = h => { if (!h || !/^([0-9a-f]{2})+$/i.test(h)) return ''; try { return decodeURIComponent(h.replace(/(..)/g, '%$1')); } catch { return ''; } };
const NUM = s => s !== undefined && /^-?\d+(\.\d+)?$/.test(s);
// Plain words for one line. dir: 'out' (Brain to board) or 'in' (board to Brain)
// opts (from the board's row in boards.js): volts = its analog full scale, 5 or 3.3 (a 3.3 V board reads 0-1023 as 0-3.3 V);
// label = how it names a Port (an ESP32 says "GPIO 13", Rule 2.91). Without them: a 5 V board, "Pin 13".
export function explainLine(line, dir = 'in', opts = {}) {
  const parts = String(line ?? '').trim().split(/\s+/), w = (parts[0] ?? '').toUpperCase(), a = parts[1], b = parts[2];
  if (!w) return '';
  const full = Number(opts.volts) > 0 ? Number(opts.volts) : 5;
  const lab = typeof opts.label === 'function' && a !== undefined ? String(opts.label(a) ?? '') : '';
  const Pin = /GPIO|Relay/.test(lab) ? lab : `Pin ${a}`;
  const pinOf = p => { const l = typeof opts.label === 'function' && p !== undefined ? String(opts.label(p) ?? '') : ''; return /GPIO|Relay/.test(l) ? l : `pin ${p}`; };
  switch (w) {
    case 'HELLO': return dir === 'out' ? 'Hello: who are you?' : `Hello back: this board is "${parts.slice(1).join(' ')}".`;
    case 'PING': return 'Are you there? (every 2 seconds; keeps the outputs on)';
    case 'SYNC': return dir === 'out' ? 'Lost-line check: how many lines did you get?' : `Lost-line check: the board got ${parts[2] ?? '?'} lines.`;
    case 'DO': return `${Pin} ${b === '1' ? 'ON' : 'OFF'}${dir === 'in' ? ' (the board says it is done)' : ''}.`;
    case 'PWM': return NUM(b) ? `${Pin} power ${Math.round(+b / 255 * 100)} % (${b} of 255).` : `PWM pin ${a}.`;
    case 'AO': return NUM(b) ? `Analog output pin ${a}: ${(+b / 10).toFixed(1)} % (${(+b / 100).toFixed(2)} V on a 0-10 V output).` : `Analog output pin ${a}.`;
    case 'DI': return `Input ${Pin.replace(/^Pin/, 'pin')} reads ${b === '1' ? 'ON (1)' : 'OFF (0)'}.`;
    case 'A': return NUM(b) ? `Analog input A${a} reads ${b} of 1023 (about ${(+b / 1023 * full).toFixed(2)} V).` : `Analog input A${a}.`;
    case 'ADS': return NUM(b) ? `ADS1115 channel ${a} reads ${b} (about ${(+b / 32767 * 6.144).toFixed(3)} V).` : `ADS1115 channel ${a}.`;
    case 'RTD': return /nan/i.test(b) ? `PT100 / PT1000 probe on pin ${a}: FAULT (not working).` : `PT100 / PT1000 probe on pin ${a} reads ${b}.`;
    case 'TC': return /nan/i.test(b) ? `Thermocouple on pin ${a}: FAULT (open or shorted).` : `Thermocouple on pin ${a}: ${b} °C.`;
    case 'T': return `OneWire probe ${a}: ${b} °F.`;
    case 'P': return `Flow meter on pin ${a}: ${b} pulses so far.`;
    case 'W': return `Load-cell board on pin ${a} reads ${b}.`;
    case 'SP': return `Stepper on pin ${a} is at step ${b}, ${parts[3] === '1' ? 'moving' : 'still'}, ${parts[4] === '1' ? 'homed' : 'not homed'}.`;
    case 'SH': return `Stepper on pin ${a}: homing ${b === '1' ? 'found the switch' : 'gave up, no switch found'}.`;
    case 'SD': return a === '1' ? 'An SD card is in the Ethernet shield. Take it out: SD cards are not supported.' : 'No SD card in the Ethernet shield (good).';
    case 'ERR': return `The board reports a problem: ${parts.slice(1).join(' ')}`;
    case 'GO': return `Stepper on pin ${a}: go to step ${b}.`;
    case 'RUN': return `Stepper on pin ${a}: ${+b === 0 ? 'slow to a stop' : `keep turning at ${b} steps a second`}.`;
    case 'STOP': return `Stepper on pin ${a}: stop.`;
    case 'ZERO': return `Stepper on pin ${a}: call this spot step ${b}.`;
    case 'HOME': return `Stepper on pin ${a}: find the home switch.`;
    case 'EN': return `Stepper on pin ${a}: driver ${b === '1' ? 'on' : 'off'}.`;
    case 'NET': return dir === 'out' ? 'What is your network address?' : /^none$/i.test(a ?? '') ? 'The board has no network address yet (no WiFi or Ethernet joined).' : `The board's network address is ${a}${/^WIFI$/i.test(b ?? '') ? ', on WiFi' : /^ETH$/i.test(b ?? '') ? ', on Ethernet' : ''}.`;
    case 'WIFI':
      if (dir === 'out') return /^OFF$/i.test(a ?? '') ? 'Forget the WiFi: USB only from now on.' : `Join the WiFi${hexText(a) ? ` "${hexText(a)}"` : ''} with its password${parts[3] ? `, at the fixed address ${parts[3]}` : ''} (the name and password go as hex; the password is hidden here).`;
      return /^OK$/i.test(a ?? '') ? (/^OFF$/i.test(b ?? '') ? 'The WiFi is forgotten: the board works over USB only.' : `The board joined the WiFi${b ? `: its address is ${b}` : ''}.`) : /^FAIL$/i.test(a ?? '') ? `The board could not join the WiFi: ${parts.slice(2).join(' ')}` : `WiFi: ${parts.slice(1).join(' ')}`;
    case 'WIFIFW?': return 'Which firmware is in your WiFi chip?';
    case 'WIFIFW': return /^NONE$/i.test(a ?? '') ? 'This board has no WiFi chip in use.' : `The WiFi chip's firmware is ${a}; the latest for it is ${parts[3] ?? '?'}.`;
    case 'ETHIP':
      if (dir === 'out') return /^(DHCP|)$/i.test(a ?? '') ? 'Ethernet: let the router give the address.' : /^OFF$/i.test(a) ? 'Ethernet off: USB only from now on.' : `Ethernet: use the fixed address ${a}.`;
      return /^OK$/i.test(a ?? '') ? `Ethernet set: ${parts.slice(2).join(' ')}` : `Ethernet not set: ${parts.slice(2).join(' ')}`;
    case 'LOG?': return 'Send me your fermentation log (the readings kept while the Brain was away).';
    case 'LOG':
      if (/^CLEAR$/i.test(a ?? '')) return 'Wipe your fermentation log (the Brain has saved it).';
      if (/^CLEARED$/i.test(a ?? '')) return 'The fermentation log is wiped.';
      if (/^END$/i.test(a ?? '')) return `End of the fermentation log: ${b} readings.`;
      return `Fermentation log: a reading kept while the Brain was away${b === '1' ? ' (its time is a guess)' : ''}.`;
    case 'HOLD': return `Fermentor hold ${a}: ${/^SET$/i.test(b ?? '') ? 'saved in the board' : 'wiped from the board'}.`;
    case 'HOLDING': return /^ON$/i.test(a ?? '') ? `The Brain went quiet: the board now holds ${b} fermentor(s) by itself.` : 'The Brain is back: the board stopped holding the fermentors.';
    case 'BOARD': return `The board's Board is now ${a}${/restart/i.test(line) ? ', and restarts to use it' : ''}.`;
    case 'KEEP': return `The board forgot ${a} output pin${a === '1' ? '' : 's'} that no Device uses any more${a === '0' ? ' (none to forget)' : ''}.`;
    case 'U3': return `GPIO\u00a03 is ${a === '1' ? 'a Port now (USB receive is off: WiFi or Ethernet only)' : 'the USB receive line again'}.`;
    case 'CFG': {
      const k = (a ?? '').toUpperCase(), c = BOARD_COMMANDS.find(x => x[0] === 'CFG ' + k);
      if (k === 'KEEP') return 'These are all the output pins with a Device: forget any other output pin you remember (it rests as an input).';
      if (k === 'BOARD') return `You are a ${b} (the Interface's Board).`;
      if (k === 'INV') return `${pinOf(b).replace(/^pin/, 'Pin')}: ON drives it ${parts[3] === '1' ? 'LOW (Active Low)' : 'HIGH'}.`;
      if (k === 'OW') return `OneWire probes on ${pinOf(b)}${parts[3] ? `, ${parts[3]}-bit readings` : ''}.`;
      if (k === 'HX') return `Load-cell (HX711) board: DT on ${pinOf(b)}, SCK on ${pinOf(parts[3])}.`;
      if (k === 'TIME') return NUM(b) ? `The time is ${new Date(+b * 1000).toISOString().replace('T', ' ').slice(0, 16)} UTC (for the fermentation log).` : 'The time, for the fermentation log.';
      if (k === 'ADS') return 'An ADS1115 analog board on the I2C pins.';
      if (k === 'WD') return `Lost link delay: all outputs OFF after ${b} seconds without the Brain.`;
      if (k === 'DI') return `Set up input pin ${b}: pull-up ${/^PULLUP$/i.test(parts[3]) ? 'on' : 'off'}, a change must hold ${parts[4] ?? 20} ms.`;
      return c ? c[3] : `A setting for the board (${parts.slice(1).join(' ')}).`;
    }
  }
  return 'The Skynet programs do not use this line. A board running another program may.';
}

// a WIFI line with its password hex hidden, for Board Talk's list and the Log: WIFI <name hex> •••• [fixed address]
export const hideWifiPass = line => String(line ?? '').replace(/^(WIFI\s+[0-9a-f]+\s+)[0-9a-f]+/i, '$1••••');

// the lines a person may type into Board Talk's box: one line, no more than 120 letters, plain text
export function cleanTalkLine(s) {
  const t = String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
  if (!t) throw new Error('Type a line to send, for example HELLO');
  if (t.length > 120) throw new Error('One line of 120 letters or fewer');
  if (/[^\x20-\x7e]/.test(t)) throw new Error('Only plain letters, numbers and signs');
  return t;
}

// Board settings (Rule 6.27): plain choices and the defaults
export const BOARD_DEFAULTS = { baud: 115200, netPort: 4100, answerSec: 10 };
export const answerSec = d => { const n = Math.round(Number(d?.answerSec)); return n >= 2 && n <= 600 ? n : BOARD_DEFAULTS.answerSec; };
