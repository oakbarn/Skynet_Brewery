// The BruControl MEGA UniShield (Rule 6.47; OakBarn Brewery, 2026-12-13: "Brucontrol sold some integrated Interface with Relay boards that
// had some limitations on output from the board to a port"; "People could buy a Unishield and it will work fine with skynet"; "Hardware
// is OK" (a hardware brand name may show in the Panel, Rule 11.3)). A shield that a Mega format board (Arduino Mega 2560, Arduino Due,
// Adafruit Grand Central M4) plugs into: the board still runs its own Skynet program. Its 48 driver outputs (D terminals) switch the
// power of their bank (5 to 24 V DC) straight to a valve, contactor coil, relay or DC pump. From its Product Note: 2.5 A per output,
// 5 A per driver (4 outputs), 12 A per bank (VA to VD, 12 outputs each), and Active High only (a D pin can't be Active Low). The P pins
// beside them go straight to the board's pin (low current, the board's own limits).
// The driver and bank checks need the Interface Wiring Map (which Port is on which terminal); until it is in Skynet only the 2.5 A per
// output and the Active High checks are made.

export const SHIELD_NONE = '';
export const UNISHIELD = 'unishield';
export const SHIELDS = [[SHIELD_NONE, 'None'], [UNISHIELD, 'BruControl MEGA UniShield']];
// the Mega format boards it takes (its Product Note: "Arduino MEGA 2560 and compatible variants, the Arduino Due, and the Adafruit Grand Central M4")
export const SHIELD_BOARDS = ['mega', 'due', 'grandCentral'];
export const UNISHIELD_LIMITS = { output: 2.5, driver: 5, bank: 12 };
// the Device types that switch a Port (the ones a D terminal runs)
const OUT_TYPES = ['digitalOut', 'pwmOut', 'dutyCycle', 'hysteresis', 'pid', 'deadband'];

export const shieldFits = board => SHIELD_BOARDS.includes(board);
// the shield an Interface has: the UniShield only on a board it takes
export const shieldOf = d => d?.shield === UNISHIELD && shieldFits(d?.board) ? UNISHIELD : SHIELD_NONE;
export const shieldName = d => SHIELDS.find(([k]) => k === shieldOf(d))?.[1] || '';
// kept on the Interface only when it has one
export function shieldSave(d, w) { if (shieldOf({ board: d.board, shield: w?.shield }) === UNISHIELD) d.shield = UNISHIELD; else delete d.shield; }

// a Device's Running amps (Pin attributes): a number above 0, else null (not typed)
export const runAmpsOf = e => { const t = String(e?.runAmps ?? '').trim(), n = Number(t); return t !== '' && Number.isFinite(n) && n > 0 ? n : null; };
export const RUN_AMPS_TIP = 'The current this Device draws while it is on, in amps (from its label: watts ÷ volts = amps; a 2 W valve on 12 V draws about 0.17 A). On a BruControl MEGA UniShield, Skynet warns once if a driver output could go over its 2.5 A. Empty = not known.';

// One warning (Rule 6.20 style, once, then the brewer decides) for a Device on a UniShield driver output: Active Low, or more than 2.5 A.
// '' when there is nothing to say.
export function shieldWarning(e, devices) {
  const d = (devices || []).find(x => x.name === e?.device);
  if (shieldOf(d) !== UNISHIELD || !OUT_TYPES.includes(e?.type)) return '';
  const out = [], a = runAmpsOf(e), on = `${d.name} (BruControl MEGA UniShield)`;
  if (e.activeLow === true || e.activeLow === 'true')
    out.push(`⚠ ${on}: a driver output (D terminal) is Active High only. Invert (Active Low) works only on a P pin, wired straight to the board. On a D terminal, untick Invert.`);
  if (a !== null && a > UNISHIELD_LIMITS.output)
    out.push(`⚠ ${on}: ${a} A is more than a driver output's ${UNISHIELD_LIMITS.output} A. Run it through a relay or contactor and put the relay's coil on the output.`);
  return out.join('\n\n');
}
