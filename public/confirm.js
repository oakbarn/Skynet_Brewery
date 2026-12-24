// Confirmation Widgets (OakBarn Brewery, 2026-11-08, Skynet Rule 1.28, Help 162): "The Special Widgets Just ask for a Confirmation
// that the Widget was turned On. These are a special Class of Widget and do not really turn anything on, just a confirmation that
// the User did so manually." Each stands for something done by hand on the brewery. Its .confirmation attribute (a switch in its
// Properties: "Add an Attribute .confirmation to widgets and if ticked, they are that special class") puts it in the class. A click
// on it on its Tab, or a Process line such as wgt_MPmp_Pump~7_BR.state = true, shows a pop-up asking the person to do it by hand and
// press Done; only then does it show On or Off, and a Process waits for that Done.
//   On to start:      Manual Valves (the Manual Valve Widget, the Tap Water Valve and a Manual valve Device) and the Manual Pump Widget
//   Can be ticked:    the Switch and the LED (any other Widget only when OakBarn Brewery says so)
//   Always like this: moving a Quick Disconnect hose (Hose_1.connect = QD_1, Rule 5.34)
// Used by the Brain (lib/store.js, lib/engine.js) and the screen (public/app.js).

// The Manual Pump Widget (OakBarn Brewery, 2026-11-08: "create Manual Pump Wizard. The same types as Pump Devices"): a pump drawn on a
// Tab like a Pump Device (the same pump drawings, IPs, Cover and Overlay), but no Interface Port turns it: it is plugged into a wall
// outlet and switched by hand. Its .state is true (ON) or false (OFF).
export const MANUAL_PUMP_TYPE = 'manualPump';
export const isManualPump = el => el?.type === MANUAL_PUMP_TYPE;
// The Manual Glycol Chiller Widget (OakBarn Brewery, 2026-12-20: "A manual Glycol Chiller is a widget"; Rule 6.48): a glycol chiller
// drawn on a Tab like the Glycol Chiller Device (the same picture, Glycol Return and Glycol Out IPs), but no Interface Port turns it: its
// own thermostat holds the glycol and it is switched by hand. Its .state is true (ON) or false (OFF), set once someone presses Done.
export const MANUAL_GLYCOL_TYPE = 'manualGlycol';
export const isManualGlycol = el => el?.type === MANUAL_GLYCOL_TYPE;
// The Manual Widgets of 2026-12-24 (OakBarn Brewery: "Anything Coming need to be made"; Rule 3.14's next work): each is drawn on a Tab
// like its Device, but no Interface or Port turns it, so it is a Confirmation Widget: a click or a Process asks you to do it by hand.
//   Manual 3 Way Valve (MV3): the 3-Way L-Port valve's three ends (In, A, B), turned by a hand lever. Off = In to A, On = In to B.
//   Manual Gas Burner (MGB): a burner you light by hand with a match or lighter; its gas safety is the user's (the Hand Lit line).
//   Manual Gas Igniter (MGI): an igniter you press by hand (a push button spark).
export const MANUAL_VALVE3_TYPE = 'manualValve3', MANUAL_BURNER_TYPE = 'manualBurner', MANUAL_IGNITER_TYPE = 'manualIgniter';
export const isManualValve3 = el => el?.type === MANUAL_VALVE3_TYPE;
export const isManualBurner = el => el?.type === MANUAL_BURNER_TYPE;
export const isManualIgniter = el => el?.type === MANUAL_IGNITER_TYPE;
// every Manual Widget that is an element of its own with an ON / OFF .state (the Manual Valve Widget is an IP fitting, so not here)
export const MANUAL_HAND_TYPES = [MANUAL_PUMP_TYPE, MANUAL_GLYCOL_TYPE, MANUAL_VALVE3_TYPE, MANUAL_BURNER_TYPE, MANUAL_IGNITER_TYPE];
export const isManualHand = el => MANUAL_HAND_TYPES.includes(el?.type);
// the line under Done on a Manual Gas Burner's pop-up (the same words as a Hand Lit burner's Manual Control line, public/gasburner.js)
export const HAND_GAS_NOTE = 'You, the end user, are solely responsible for safety. Follow all the gas safety instructions from your gas supplier.';
const manualValveDevice = el => el?.type === 'digitalOut' && el.subtype === 'valve' && el.valveType === 'manual';
// a Manual Valve Widget: on a Tab it is an IP fitting (a graphic); in the Brain it is an element of type manualValve
const manualValveWidget = el => el?.type === 'manualValve' || (el?.kind === 'ip' && el.fitting === 'manualValve');
export const isManualValveThing = el => manualValveDevice(el) || manualValveWidget(el);
// ticked to start (and when .confirmation was never set)
export const confirmOnToStart = el => isManualValveThing(el) || isManualHand(el);
export const CONFIRM_TICKABLE = ['switch', 'led'];
// something Skynet cannot read or run (a Peltier with no Skynet Control): its .byHandNote shows under the pop-up's Done (OakBarn Brewery,
// 2026-12-03, his 4.25 picture: "manual to turn on with acknowledgement and message to Monitor as Skynet cannot")
export const MONITOR_NOTE = 'Skynet cannot run or watch it. You must keep an eye on it, and on the fermentor\'s temperature, yourself.';
export const canConfirm = el => confirmOnToStart(el) || CONFIRM_TICKABLE.includes(el?.type);
export const isConfirmation = el => canConfirm(el) && (confirmOnToStart(el) ? el.confirmation !== false : el.confirmation === true);
// the words of the pop-up: OPEN / CLOSE a valve, TURN ON / TURN OFF anything else; and what it is once done
export function byHandWords(el, on) {
  if (isManualValve3(el)) return { say: on ? 'TURN to B (In to B)' : 'TURN to A (In to A)', is: on ? 'turned to B' : 'turned to A' };
  if (isManualBurner(el)) return { say: on ? 'LIGHT' : 'TURN OFF', is: on ? 'lit' : 'off' };
  const valve = isManualValveThing(el);
  return { say: valve ? (on ? 'OPEN' : 'CLOSE') : (on ? 'TURN ON' : 'TURN OFF'), is: valve ? (on ? 'open' : 'closed') : (on ? 'on' : 'off') };
}
export const CONFIRM_TIP = 'On: a Confirmation Widget. It stands for something done by hand. A click on it, or a Process line such as Name.state = true, shows a pop-up asking you to do it by hand and press Done; only then does it show On or Off, and a Process waits for Done. Off: a click changes it at once.';
