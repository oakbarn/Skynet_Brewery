// A Mega 2560 and a Grand Central M4 may take each other's place (OakBarn Brewery, 2027-01-01: "A list and a big Caveat that switch to a
// Grand Central for a Mega has little issues except for peripherals that are limited to 3.3 V as the Mega will put out 5 V. The change of a
// Grand Central for a Mega has more issues, the Pins and possibility of rewiring and ensure any inputs are 3.3 V", "And that if any are not,
// it will toast the board"; Rule 6.54, Help 271). Skynet checks every Device on the Interface against the new board's own Port lists
// (public/boards.js) and lists what does not fit. Nothing is rewired and no Port is changed: the brewer moves what the list names.
// No electrical advice: for what is wired, the makers' papers.
import { BOARD_INFO } from './boards.js';
import { portKeys, needsPwm, needsCounter, OUTPUT_TYPES } from './naming.js';

export const SWAP_BOARDS = { mega: ['grandCentral'], grandCentral: ['mega'] };
export const canSwap = (from, to) => from === to || !!SWAP_BOARDS[from]?.includes(to);
export const SWAP_TICK = 'Every input on this board is 3.3 V';
const ANALOG_IN = ['ntc', 'lm35', 'tmp36'];
const a = w => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;      // a Mega, an Adafruit ...
const shown = k => (+k >= 54 ? `A${+k - 54}` : `D${k}`);      // portKeys numbers A0 as 54
const isInput = e => !OUTPUT_TYPES.includes(e.type) && ['digitalIn', 'analogIn', 'flowMeter', 'temperature', 'scale'].includes(e.type);

// from: the Interface's board now; to: the board that was just loaded; device: the Interface's name; elements: the Schema's items
export function swapCheck({ from, to, device, elements = [] }) {
  const F = BOARD_INFO[from], T = BOARD_INFO[to];
  const gc = to === 'grandCentral';
  const mine = (elements ?? []).filter(e => e?.device === device && portKeys(e).length);
  const issues = [];
  const name = e => e.label || e.name;
  for (const e of mine) {
    const pins = portKeys(e).map(k => k.split('|')[1]).filter(p => /^\d+$/.test(p) && +p < 54);      // digital pins (analog A-pins keep their A-name)
    for (const p of pins) {
      if ((T.usb ?? []).includes(p)) issues.push({ name: name(e), port: `D${p}`, why: `D${p} is the ${T.name}'s USB line: move it to another Port` });
      else if (needsCounter(e) && !(T.counter ?? []).includes(p)) issues.push({ name: name(e), port: `D${p}`, why: `Can't count pulses on D${p} on ${a(T.name)} (it counts on ${T.counter.map(x => 'D' + x).join(', ')}): move it` });
      else if (needsPwm(e) && !(T.pwm ?? []).includes(p)) issues.push({ name: name(e), port: `D${p}`, why: `D${p} has no PWM on ${a(T.name)}: move it to a PWM Port${e.type === 'pwmOut' ? ', or use Pseudo PWM (a slow on and off)' : ''}` });
    }
    if (gc && isInput(e)) issues.push({ name: name(e), port: portKeys(e).map(k => shown(k.split('|')[1])).join(', '), why: 'An input: make sure it is 3.3 V' });
    if (gc && OUTPUT_TYPES.includes(e.type)) issues.push({ name: name(e), port: portKeys(e).map(k => shown(k.split('|')[1])).join(', '), why: "An output: check the maker's papers that it works with a 3.3 V signal" });
  }
  const byDev = [];
  for (const x of issues) { const had = byDev.find(y => y.name === x.name); if (had) { if (!had.port.split(', ').includes(x.port)) had.port += ', ' + x.port; had.why += '. ' + x.why; } else byDev.push({ ...x }); }
  issues.splice(0, issues.length, ...byDev);
  const analog = mine.some(e => e.type === 'analogIn' && e.adc !== 'ads1115') || mine.some(e => e.type === 'temperature' && ANALOG_IN.includes(e.sensor));
  const always = [
    'Nothing is rewired, and no Port is changed. Move what the list names yourself.',
    `The top of an analog reading is ${F.volts} V on ${a(F.name)} and ${T.volts} V on ${a(T.name)}: ${analog ? 'calibrate every analog Device on it again.' : 'calibrate any analog Device again.'}`,
    `Analog Ports keep their A-name (A0, A1 ...), but the number shown beside it changes (A0 is 54 on a Mega, 67 on a Grand Central).`,
    "For what is wired to the board, see the makers' papers.",
  ];
  return gc
    ? { head: `${a(T.name).replace(/^a/, 'A')} in place of ${a(F.name)}`, caveat: 'Make sure that every input is 3.3 V. If any are not, it will toast the board. Pins may differ, and some rewiring may be needed.', red: true, tick: SWAP_TICK, issues, always }
    : { head: `${a(T.name).replace(/^a/, 'A')} in place of ${a(F.name)}`, caveat: `The ${T.name} puts out 5 V. Anything on it that is limited to 3.3 V must not be used with ${a(T.name)}.`, red: false, tick: '', issues, always };
}
