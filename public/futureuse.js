// Future Use: No Hardware Yet (PR 965 test run, items 6 and 8; OakBarn Brewery, 2026-12-22: "Future Use: No Hardware Yet and if on an
// item where deadband was selected, revert to cool or heat only"; "We need something in Skynet Panel about the Future Use Ports as well").
// An output Device wired only part way (up to its relay, say) keeps its Port, so nothing else takes it, but Skynet never turns it on:
// not a click, a Process, a Fermentor Control, voice or MQTT. A Process that reaches it stops with one plain message; Start Brew Day
// gives one warning when a Process uses one. A Fermentor Control with its heater marked runs Cool only, with its cooler marked Heat only,
// with both marked it stays Off. Unticked, all of it runs again. Shared by the Skynet Panel and the BruControl Importer.
// The words (OakBarn Brewery, 2026-12-23, on the Importer's Review page: "Yes reword, and why not on all entries?"): the tick reads
// "Tick if not wired yet" wherever it is (Importer, Properties, Wiring Table); a marked item shows "Not wired yet".
export const FUTURE_USE_WORDS = 'Tick if not wired yet';
export const FUTURE_USE_SHORT = 'Not wired yet';
export const FUTURE_OUTPUT_TYPES = ['digitalOut', 'pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband', 'analogOut', 'stepper'];
// an input (a probe, a float or other switch, a flow meter, a scale, a hydrometer) can be marked too (2026-12-23): it was left out at
// first because an input is only read, never turned on. Marked, Skynet takes no reading from it, a Process that reads it stops with
// one plain message, and anything that controls by it (a heating method, a Fermentor Control) gets no reading, so it stays Off.
export const FUTURE_INPUT_TYPES = ['temperature', 'digitalIn', 'analogIn', 'flowMeter', 'scale', 'hydrometer'];
export const FUTURE_USE_TYPES = [...FUTURE_OUTPUT_TYPES, ...FUTURE_INPUT_TYPES];
// every Device on a Port can be marked
export const canFutureUse = el => !!el && FUTURE_USE_TYPES.includes(el.type) && !!el.device;
export const isFutureInput = el => !!el?.futureUse && FUTURE_INPUT_TYPES.includes(el.type);
export const FUTURE_USE_TIP = 'Tick it when the hardware for this Device is not wired yet (an output may be wired only up to its relay). '
  + 'It keeps its Port. Skynet never turns an output on: a Process that reaches it stops with a message, and a Fermentor Control runs on its other side only. '
  + 'Skynet takes no reading from an input: a Process that reads it stops with a message, and nothing controls by it. '
  + 'Untick it once the hardware is wired.';
// the words when a Process reads a marked input
export const futureReadWords = name => `${name} is marked Not wired yet, so Skynet takes no reading from it. Once it is wired, untick "${FUTURE_USE_WORDS}" in its Properties or the Wiring Table.`;
