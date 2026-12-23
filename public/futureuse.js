// Future Use: No Hardware Yet (PR 965 test run, items 6 and 8; OakBarn Brewery, 2026-12-22: "Future Use: No Hardware Yet and if on an
// item where deadband was selected, revert to cool or heat only"; "We need something in Skynet Panel about the Future Use Ports as well").
// An output Device wired only part way (up to its relay, say) keeps its Port, so nothing else takes it, but Skynet never turns it on:
// not a click, a Process, a Fermentor Control, voice or MQTT. A Process that reaches it stops with one plain message; Start Brew Day
// gives one warning when a Process uses one. A Fermentor Control with its heater marked runs Cool only, with its cooler marked Heat only,
// with both marked it stays Off. Unticked, all of it runs again. Shared by the Skynet Panel and the BruControl Importer.
export const FUTURE_USE_WORDS = 'Future Use: No Hardware Yet';
export const FUTURE_USE_SHORT = 'Future Use';
export const FUTURE_USE_TYPES = ['digitalOut', 'pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband', 'analogOut', 'stepper'];
// only an output Device on a Port can be marked (an input is read, never turned on)
export const canFutureUse = el => !!el && FUTURE_USE_TYPES.includes(el.type) && !!el.device;
export const FUTURE_USE_TIP = 'Ticked: the hardware for this output is not installed yet (it may be wired only up to its relay). '
  + 'It keeps its Port, but Skynet never turns it on: a Process that reaches it stops with a message, and a Fermentor Control runs on its other side only. '
  + 'Untick it once the hardware is wired.';
