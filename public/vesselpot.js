import { IGNITER_10B } from './gasburner.js';
// ---- The Stainless Pot Vessel Builder (2026-11-27, Rule 19.13, Help 166). Every vessel, in the Setup Interview and in Add a Vessel on
// the 🔨 Build Tab, is built from one plain stainless pot ("build from a single stainless pot with graphic proportional to the H & D";
// "make it a plain vessel and we will add every IP and Other Devices. The real first question needs to be the Height and Diameter").
// Each part is placed by its height off the inside bottom, the heights measured on real kettles ("regardless of the size of kettle").
// No screen code here: the questions, where each part goes on the picture, and the picture itself.

export const POT_TEMPLATE = 'Skynet_Stainless_Pot';
const IN = 1, CM = 2.54;
// the measured heights, in inches off the inside bottom
export const POT_IN = {
  outletLow: 2,          // "Center Low: I measured several and regardless of the size of kettle generally about 2 in off Bottom"
  skirt: 6,              // "Center Bottom Drain: in a 6 in skirt with the drain centered in the skirt"
  drain: 1,              // a Bottom Drain with no skirt: room under the pot for its fitting on the picture
  probe: 5.5,            // "about 5.5 in off the bottom directly above the Outlet regardless of vessel size"
  tangential: 1.5,       // "Average about 1.5 inches off bottom on the left side"
  sightBottom: 1,        // "Bottom IP 1 in off Bottom"
  sightTop: 1,           // "Top IP directly above, 1 in off Top"
  volSensor: 1,          // "1 in off bottom"
  heater: 4,             // a Heater's Height above Bottom starts here; the user types the real one
  sparge: 2,             // Sparge Return and Steam Slayer: High, this far down from the top
  steamSlayer: 2,         // as high as the Sparge Return (OakBarn Brewery, 2026-12-06: "Steam Slayer higher. The Sparge height looks about right")
  rim: 1, handle: 1.2,   // the picture: the rim above the pot and a handle out each side
  wallIn: 1.8,           // a port near a wall sits this far in from it on the picture
};
// the Valve on the Outlet and the Tangential (the same for both, in this order); an End Cap closes the fitting (OakBarn Brewery,
// 2026-11-28: "add endcap as a way of terminating an IP as an option because sometimes it is a vessel fitting but closed")
// "... with Elbow": the valve level on the IP, the Elbow on its outlet; "Elbow with ...": the Elbow on the IP, the valve after it, up
// and down (OakBarn Brewery, 2026-12-03, his valve drop down picture; "Yes add that": Motorized Butterfly Valve with Elbow)
export const POT_VALVES = [['mballElbow', 'Manual Ball Valve with Elbow'], ['motorElbow', 'Motorized Ball Valve with Elbow'], ['bflyElbow', 'Manual Butterfly Valve with Elbow'],
  ['mbflyElbow', 'Motorized Butterfly Valve with Elbow'],
  ['elbowMball', 'Elbow with Manual Ball Valve'], ['elbowMotor', 'Elbow with Motorized Ball Valve'], ['elbowBfly', 'Elbow with Manual Butterfly Valve'], ['elbowMbfly', 'Elbow with Motorized Butterfly Valve'],
  ['mball', 'Manual Ball Valve'], ['motor', 'Motorized Ball Valve'], ['bfly', 'Manual Butterfly Valve'], ['mbfly', 'Motorized Butterfly Valve'], ['endcap', 'End Cap (closed)'],
  // no valve, the opening left open (OakBarn Brewery, 2026-11-29, the Setup Interview's Manual Valves: "Also add None")
  // None is Open IP (OakBarn Brewery, 2026-12-05, his Tangential Valve picture: "None becomes Open IP")
  ['none', 'Open IP']];      // KISS (OakBarn Brewery, 2026-11-30): no words in ( ) on a dropdown; they are in the hover help
// an Additional IP's Fitting: the same list as the Drain Valve (OakBarn Brewery, 2026-12-13, his vessel box picture: "get rid of 14c and
// replace with fitting"); End Cap (closed) closes it, Open IP leaves it open
export const potFitMotor = f => /motor|mbfly/i.test(String(f || ''));      // a Motorized valve: its Device is picked or added on the Build Tab
// a Mash Tun's False Bottom (2026-11-27 8:32 PM): its Height above the Bottom. The Outlet is below it, so the Outlet keeps its usual height
// ("the Outlet is below the false bottom so the standard height is probably correct"); blank = none
export const potIsMash = w => /mash/i.test(String(w.vtype || ''));
export const potFalseBottom = w => potIsMash(w) && +w.falseBottom > 0 ? +w.falseBottom : 0;
// Bottom Drain: through the center of the bottom, no skirt; Bottom on Skirt: the same in a skirt (OakBarn Brewery, 2026-12-02: "On Outlet
// change Bottom on Skirt to Bottom Drain and just Below Bottom on Skirt")
// Center Mid Low: the outlet a quarter of the way up, as the Mid Low Center place (OakBarn Brewery, 2026-12-02, his Outlet picture: "Add Center Mid Low")
// every place in Vessel Layout words, with its side (OakBarn Brewery, 2026-12-05, Rule 2.80; the keys stay the same)
export const POT_OUTLET = [['low', 'Front Low Center'], ['midlow', 'Front Mid Low Center'], ['drain', 'Bottom Drain'], ['bottom', 'Bottom on Skirt'], ['spigot', 'Front Low Right (Spigot)'], ['none', 'None']];
// the words that were in ( ) on the dropdown, now its hover help (OakBarn Brewery, 2026-11-30: "Keep Clutter in the Hover Help! KISS")
export const POT_OUTLET_TIP = 'Front Low Center: about 2 in off the bottom. Front Mid Low Center: a quarter of the way up, at the center. Bottom Drain: through the center of the bottom. Bottom on Skirt: the same, in a 6 in skirt, the drain centered in it.';
// "Center above Outlet 1st as 99% correct", then all the other choices
export const POT_PROBE = [['centerOut', 'Front Mid Low Center'], ['left', 'Front Low Left'], ['right', 'Front Low Right'], ['backLeft', 'Back Mid Low Left'],
  ['backCenter', 'Back Mid Low Center'], ['backRight', 'Back Mid Low Right'], ['none', 'None']];
// Temperature (2026-11-27 8:29 PM): an Analog Gauge or an Electronic probe (its Probe Type from the drop down of every type), each in a
// Thermowell or Direct. The place is the list above.
export const POT_PROBE_TIP = 'Where the probe is. Front Mid Low Center: above the Drain, about 5.5 in off the bottom.';
// External (OakBarn Brewery, 2026-12-06: "For Temperatures need to add External Temperature and treat like a Dial Gauge"): read on its own
// controller (a Peltier's, an All in One's), never by Skynet: no Device, no Interface, like an Analog Gauge
// "Electronic should be Skynet Controlled Electronic" (OakBarn Brewery, 2026-12-08)
export const POT_TEMP = [['electronic', 'Skynet Controlled Electronic'], ['analog', 'Analog Gauge'], ['external', 'External'], ['floating', 'Floating Thermometer'], ['instant', 'Instant Read Thermometer'], ['none', 'None']];
// thermometers read by hand that are not on the vessel (OakBarn Brewery, 2026-12-08: "Add Floating to the One Pot Choice and Instant Read"):
// no IP, no Device, no Port; on every vessel's 4. Probe Type list after Analog Gauge and External Controlled
export const HAND_TEMPS = [['floating', 'Floating Thermometer'], ['instant', 'Instant Read Thermometer']];
// the 4. Probe Type list (OakBarn Brewery, 2026-12-07, his Vessel # 1 picture: "Add Analog Gauge, External Controlled"): after the probes
export const PROBE4_MORE = [['analog', 'Analog Gauge'], ['external', 'External Controlled']];
// its pick back into the vessel's answers: Analog Gauge or External Controlled is the Temperature; a probe is Electronic with that Probe Type
export function probe4Read(w) {
  // None on the Setup Interview's vessel box: no probe (OakBarn Brewery, 2026-12-28: "But None needs to be a choice")
  if (w._probe4 === 'none' && w.tempKind && w.tempKind !== 'none') { w.tempKind = 'none'; delete w.probeType; }
  if (w._probe4 !== undefined && w.tempKind && w.tempKind !== 'none') {
    if ([...PROBE4_MORE, ...HAND_TEMPS].some(([k]) => k === w._probe4)) w.tempKind = w._probe4; else { w.tempKind = 'electronic'; w.probeType = w._probe4; }
  }
  w._probe4 = w.tempKind === 'electronic' ? w.probeType || '' : w.tempKind; return w;
}
export const TEMP_READ = k => k === 'electronic';      // only an Electronic probe is read by Skynet (has a Device and a Port)
export const TEMP_KIND_TIP = 'Skynet Controlled Electronic: a probe Skynet reads. Analog Gauge: a dial you read yourself. External: shown on its own controller; Skynet cannot read it.';
export const DEF_TEMP_TIP = 'What a new vessel\'s Temperature starts as. Skynet Controlled Electronic: a probe Skynet reads. Analog Gauge: a dial you read yourself. External: shown on its own controller; Skynet cannot read it.';
export const EXTERNAL_ACK = ['External Temperature', ['Skynet cannot read an External Temperature: it is shown on its own controller.', 'You watch it and control the heat or cooling by hand.']];
export const tempKindOk = k => POT_TEMP_PICK.some(([x]) => x === k);      // a Temperature a new vessel can start on (never None or a hand thermometer)
// the 4. Temperature drop down: only Electronic and Analog Gauge (OakBarn Brewery, 2026-12-05, his Temperature Defaults picture: None
// crossed out); no temperature is the vessel's Temperature Tick Box left unticked
export const POT_TEMP_PICK = POT_TEMP.filter(([k]) => k !== 'none' && !HAND_TEMPS.some(([x]) => x === k));
export const POT_TEMP_MOUNT = [['thermowell', 'Thermowell'], ['direct', 'Direct']];
export const potHasTemp = w => w.tempKind !== 'none' && w.probe !== 'none' && !HAND_TEMPS.some(([k]) => k === w.tempKind);      // a hand thermometer is not on the vessel
// Level or Float 1 and 2 (2026-11-27 8:29 PM): its Location, its Height from the Bottom, Normally Closed or Normally Open
export const POT_FLOAT_LOC = [['none', 'None'], ['left', 'Left'], ['right', 'Right'], ['front', 'Front'], ['back', 'Back']];
export const POT_FLOAT_NC = [['nc', 'Normally Closed'], ['no', 'Normally Open']];
// "on the left side every one so make that first choice"
export const POT_TANGENTIAL = [['left', 'Front Low Left'], ['right', 'Front Low Right'], ['none', 'None']];
export const POT_TANGENTIAL_TIP = 'Front Low Left and Front Low Right: about 1.5 in off the bottom.';
export const POT_SIGHT = [['left', 'Left'], ['right', 'Right'], ['none', 'None']];
export const POT_VOLSENSOR = [['right', 'Back Low Right'], ['left', 'Back Low Left'], ['back', 'Back Low Center'], ['none', 'None']];
// what a vessel is Used for: the Setup Interview's list (Rule 2.75), also the Importer's Vessels page ticks (Rule 15.4)
export const VESSEL_USES = [['bk', 'Boil Kettle (BK)'], ['hlt', 'Hot Liquor Tank (HLT)'], ['bkhlt', 'BK and HLT'], ['mlt', 'Mash Tun (MLT)'], ['biab', 'BIAB'], ['aio', 'All in One'], ['other', 'Other']];
// the Stove Tops too (OakBarn Brewery, 2027-01-01, his Build a Vessel picture: "stove top gas and electric?"): the pot stands on the stove,
// drawn Off and On as in the One Pot's pictures
export const POT_HEAT = [['element', 'Electric Heating Element(s)'], ['gas', 'Gas Burner'], ['electricstove', 'Electric Stove Top'], ['gasstove', 'Gas Stove Top'], ['none', 'Not heated']];
export const POT_STOVES = ['electricstove', 'gasstove'];
// where a Heating Element goes in: any place of the Vessel Layout, Front or Back, the usual ones first (OakBarn Brewery, 2026-12-14, 804 test
// 4.27 picture: "DDLB choices too limited. This one is Back Center Mid Low, so do not restrict so much, it could be almost anywhere"; it
// was Back Mid Low Right or Left only). The key is the Vessel Layout place (bmlr: Back Mid Low Right); its height is 10C. Heater Height
const PLACE_X = { hl: 0.06, hr: 0.94, ml: 0.06, mr: 0.94, mll: 0.22, mlc: 0.5, mlr: 0.8, ll: 0.06, lc: 0.5, lr: 0.94 };
const PLACE_WORDS = { hl: 'High Left', hr: 'High Right', ml: 'Middle Left', mr: 'Middle Right', mll: 'Mid Low Left', mlc: 'Mid Low Center', mlr: 'Mid Low Right', ll: 'Low Left', lc: 'Low Center', lr: 'Low Right' };
const HEATER_ORDER = ['bmlr', 'bmll', 'bmlc', 'blc', 'blr', 'bll', 'bmr', 'bml', 'bhr', 'bhl', 'fmlc', 'fmlr', 'fmll', 'flc', 'flr', 'fll', 'fmr', 'fml', 'fhr', 'fhl'];
export const POT_HEATER = [...HEATER_ORDER.map(k => [k, `${k[0] === 'b' ? 'Back' : 'Front'} ${PLACE_WORDS[k.slice(1)]}, 2 in TC`]), ['none', 'None']];
export const isHeaterPlace = k => HEATER_ORDER.includes(k);
// a second Heating Element starts at the same height on the other side
export const heaterOther = k => { const m = /^([bf])(.*?)([lrc])$/.exec(k || ''); if (!m) return 'bmll'; const o = `${m[1]}${m[2]}${m[3] === 'l' ? 'r' : 'l'}`; return isHeaterPlace(o) ? o : 'bmll'; };
export const POT_GAS = [['ng', 'Natural Gas'], ['hplp', 'High Pressure Propane'], ['lplp', 'Low Pressure Propane']];
// the 10B. Igniter: the Gas Burner's ONE Igniter and flame safety list, with Integrated (Control and Ignition) in it (Rule 6.49,
// public/gasburner.js); Hand Lit (No Safety): lit by hand with a match or lighter, no Igniter on a Port (OakBarn Brewery, 2026-12-18)
export const POT_IGNITER = [['none', '(none)'], ...IGNITER_10B];
// "Big Warning on Gas to follow all safety precautions. And they are responsible for all Safety when using Gas. It can Kill or cause a
// Fire" (2026-11-27, "I think that is good"), then the gas warning of 2026-11-14 (public/flameout.js)
export const POT_GAS_WARNING = '⚠ Gas can kill or cause a fire. Follow every gas safety precaution. You are responsible for all safety when using gas. OakBarn Brewery and Skynet are not Electricians, Plumbers or HVAC experts. Consult a Licensed Electrician, Plumber or HVAC professional.';
export const POT_SPARGE = [['right', 'Front High Right'], ['left', 'Front High Left'], ['none', 'None']];
// with an Elbow too (OakBarn Brewery, 2026-11-30, his picture: "2 more choices in addition to above for 11a")
export const POT_SPARGE_SHUT = [['none', '(none)'], ['mball', 'Manual Ball Valve'], ['motor', 'Motorized Ball Valve'], ['elbowMball', 'Elbow with Manual Ball Valve'], ['elbowMotor', 'Elbow with Motorized Ball Valve']];      // the Elbow on the IP, the valve under it (2026-12-03)
// 11B. Temperature Probe (OakBarn Brewery, 2026-12-21, his list): a Tee with a probe in it, or a Tee with only a Thermowell (a fitting, no
// probe, no Port, so no row on Match each Device to a Port)
export const POT_SPARGE_TEE = [['none', '(none)'], ['instrument', 'Instrument Tee (With Probe)'], ['long', 'Long Tee (With Probe)'],
  ['instrumentWell', 'Instrument Tee (Thermowell No Probe)'], ['longWell', 'Long Tee (Thermowell No Probe)']];
export const spargeTeeProbe = k => k === 'instrument' || k === 'long';      // a probe in it: a Device
export const spargeTeeLong = k => k === 'long' || k === 'longWell';
// HERMS Coil (Immersion) (2026-11-27): its metal, then where its Inlet and Outlet are; on one side, is the Inlet High or Low
// Drop In: a coil set into the vessel from the top, like a chilling coil, both ends up over the rim, no holes in the wall (OakBarn Brewery,
// 2026-12-03, his HERMS picture: "Add Drop In where it is similar to a chilling coil drop in"). Left or Right: both ends come up out of
// the coil, over the rim and out past that wall to its two IPs (OakBarn Brewery, 2026-12-25, his two pictures: "Have Left and Right
// choices instead of the Drop In").
export const POT_HERMS = [['none', 'None'], ['lr', 'Inlet Front Middle Left, Outlet Front Middle Right'], ['rl', 'Inlet Front Middle Right, Outlet Front Middle Left'], ['rr', 'Inlet and Outlet Front Middle Right'], ['ll', 'Inlet and Outlet Front Middle Left'], ['dropinL', 'Drop In Left'], ['dropinR', 'Drop In Right'], ['external', 'External (Counterflow, on the Manifold)']];
export const POT_HERMS_MAT = [['copper', 'Copper'], ['stainless', 'Stainless']];
export const POT_HERMS_IN = [['high', 'Inlet High'], ['low', 'Inlet Low']];
// the coil's two IPs, from its Inlet and Outlet sides: [inlet key, outlet key] (the panel's HERMS_SIDES has the same)
export const isDropIn = v => v === 'dropinL' || v === 'dropinR';
// External (OakBarn Brewery, 2026-12-31: "I have an external Counter Flow that is a Modified HERMS"; the HLT water through the outer tube,
// the wort through the inner tube): the exchanger is on the Manifold, not in the vessel, so it has no IPs on the HLT and no metal or Inlet
export const isExternalHerms = v => v === 'external';
export const hermsInVessel = v => !!v && v !== 'none' && !isExternalHerms(v);
export const potHermsKeys = v => isDropIn(v) ? ['dPotHermsIn', 'dPotHermsOut'] : hermsInVessel(v) ? [v[0] + 'PotHermsIn', v[1] + 'PotHermsOut'] : [];
export const POT_STEAM = [['right', 'Front High Right'], ['left', 'Front High Left'], ['none', 'None']];
// the Steam Slayer's IP size (OakBarn Brewery, 2026-12-04, his Steam Slayer picture): on a 2.0 TC IP it goes on a Reducer
export const POT_STEAM_IP = [['2.0', '2.0 TC'], ['1.5', '1.5 TC']];
// a Steam Slayer on a 2.0 TC IP sits on a 2 in to 1.5 in Reducer; what the Setup Interview's Steam row put there (steamFit) says it first
// 12A. Steam Slayer IP: ONE drop down for its IP size and what is on it (OakBarn Brewery, 2026-12-06, his 4.19 picture with the Steam
// Slayer DDLB Choices, typos fixed; "Have graphic build to match"). [IP size:what is on it, words]; the drawing follows it
// only the Steam Slayer itself, on a 1.5 TC IP or with its Reducer on a 2.0 TC IP (OakBarn Brewery, 2026-12-06, his Steam Slayer picture: "It
// does not need an Elbow to attach to a vessel but is 1.5 TC fittings ... On DDLBs take out Elbow with Steam Slayer and just have Steam
// Slayer and Reducer 1.5 Steam Slayer")
export const STEAM_PICKS = [['1.5:slayer', '1.5 TC Steam Slayer'], ['2.0:rSlayer', '2.0 TC Reducer 1.5 Steam Slayer']];
// it starts straight on a 1.5 TC IP, no Reducer (OakBarn Brewery, 2026-12-06, his Built picture: "Steam Slayer no reducer"); a 2.0 TC IP takes the Reducer
export const steamPickOf = w => { const ip = w?.steamIp === '2.0' ? '2.0' : '1.5', k = `${ip}:${w?.steamFit || (ip === '1.5' ? 'slayer' : 'rSlayer')}`;
  return STEAM_PICKS.some(([x]) => x === k) ? k : `${ip}:${ip === '1.5' ? 'slayer' : 'rSlayer'}`; };
// the drop down's answer into the IP size (steamIp) and what is on it (steamFit, steamReducer)
export const steamPickRead = w => { if (!STEAM_PICKS.some(([x]) => x === w?.steamPick)) return w; const [ip, fit] = w.steamPick.split(':');
  w.steamIp = ip; w.steamFit = fit; w.steamReducer = fit[0] === 'r' ? 'reducer' : 'none'; return w; };
export const steamRd = w => w.steamFit ? w.steamFit[0] === 'r' : w.steamIp === '2.0';
// Additional IPs: "All Positions not already Occupied from above", each with its IP Type
export const POT_IP_TYPES = [['', '(none)'], ['TC 1.5', '1.5 TC'], ['TC 2', '2.0 TC'], ['TC 3/4', '3/4 TC'], ['TC 1/2', '1/2 TC'], ['BSP 1/2', '1/2 BSP'],
  ['NPT 1/2 MPT', '1/2 MPT'], ['NPT 1/2 FPT', '1/2 FPT']];
// the places of the Vessel Layout (the Front and the Back have the same ones): [key, words, across 0 left .. 1 right as you face it,
// height: 'high' | 'mid' | 'midLow' | 'low']
export const POT_PLACES = [['hl', 'High Left', 0, 'high'], ['hr', 'High Right', 1, 'high'], ['ml', 'Middle Left', 0, 'mid'], ['mr', 'Middle Right', 1, 'mid'],
  ['mll', 'Mid Low Left', 0.2, 'midLow'], ['mlc', 'Mid Low Center', 0.5, 'midLow'], ['mlr', 'Mid Low Right', 0.8, 'midLow'],
  ['ll', 'Low Left', 0, 'low'], ['lc', 'Low Center', 0.5, 'low'], ['lr', 'Low Right', 1, 'low']];
export const POT_SIDES = [['f', 'Front'], ['b', 'Back']];

// a new builder's answers: the first choice of each ("make that first choice")
export function potStart(over = {}) {
  return { label: '', vtype: 'Brew Kettle', units: 'US', vheight: '', diameter: '', outlet: 'low', outletValve: 'mballElbow', tempKind: 'electronic', probeType: '', tempMount: 'thermowell', probe: 'centerOut',
    tangential: 'left', tangentialValve: 'mballElbow', sight: 'none', volSensor: 'none', heat: 'none', heater: 'bmlr', heaterHt: POT_IN.heater,
    heater2: 'none', heater2Ht: POT_IN.heater, gas: 'ng', igniter: 'none', sparge: 'none', spargeShut: 'none', spargeTee: 'none', steam: 'none',
    steamReducer: 'none', steamIp: '1.5', falseBottom: '', float1: 'none', float1Ht: '', float1Nc: 'nc', float2: 'none', float2Ht: '', float2Nc: 'nc', herms: 'none', hermsMat: 'copper', hermsIn: 'high', fctl: 'none', extras: {}, ...over };
}
const metricOf = w => w.units === 'Metric';
// a measured height in the vessel's own units
const len = (w, inches) => metricOf(w) ? inches * CM : inches * IN;
const skirtOf = w => w.outlet === 'bottom' ? len(w, POT_IN.skirt) : w.outlet === 'drain' ? len(w, POT_IN.drain) : 0;
// the picture's box: the rim above, the pot, its skirt; a handle out each side. Width and height in the vessel's units.
// the sizes are typed with up to 2 decimals; the drawing rounds them to 1 (OakBarn Brewery, 2026-11-28: "Round to 1 to Draw")
export const potDraw1 = x => Math.round(+x * 10) / 10;
export function potBox(w) {
  const H = potDraw1(w.vheight), D = potDraw1(w.diameter); if (!(H > 0 && D > 0)) return null;
  const rim = len(w, POT_IN.rim), hand = len(w, POT_IN.handle);
  return { H, D, rim, hand, skirt: skirtOf(w), W: D + 2 * hand, T: rim + H + skirtOf(w) };
}
// its left and right walls on the picture (0..1 of its box width)
export const potWalls = w => { const b = potBox(w); return b ? [b.hand / b.W, (b.hand + b.D) / b.W] : [0, 1]; };
// the shape of its box, Height / Width
export const potAspect = w => { const b = potBox(w); return b ? b.T / b.W : 1.2; };
// where a spot is on the picture (0..1 of its box): across (0 the left wall, 1 the right wall, as you face it) and inches off the bottom
function at(w, across, up) {
  const b = potBox(w), x = (b.hand + across * b.D) / b.W, y = (b.rim + b.H - up) / b.T;
  return { x: +x.toFixed(4), y: +y.toFixed(4) };
}
// a port near a wall sits a little in from it
const nearWall = (w, side) => { const b = potBox(w), d = Math.min(0.45, len(w, POT_IN.wallIn) / b.D); return side === 'left' ? d : 1 - d; };
const SIDE_OF = { left: 'left', right: 'right', backLeft: 'left', backRight: 'right' };
// the back spots sit a quarter in from each wall (behind the front ones)
const backAcross = k => ({ backLeft: 0.25, backCenter: 0.5, backRight: 0.75, back: 0.5 }[k]);
const heightOf = (w, h) => { const b = potBox(w); return { high: b.H - len(w, POT_IN.sparge), mid: b.H / 2, midLow: b.H / 4, low: len(w, POT_IN.outletLow) }[h]; };
// every spot the answers use: { key, name, part, x, y, std, back }. key is the IP key on the vessel.
export function potSpots(w) {
  const b = potBox(w); if (!b) return [];
  const out = [], add = (key, name, part, p, extra = {}) => out.push({ key, name, part, ...p, ...extra });
  if (w.outlet === 'low') add('outlet', 'Outlet', 'outlet', at(w, 0.5, len(w, POT_IN.outletLow)));
  if (w.outlet === 'midlow') add('outlet', 'Outlet', 'outlet', at(w, 0.5, heightOf(w, 'midLow')));
  // a One Pot's Spigot (OakBarn Brewery, 2027-01-01: "need the Spigot with IP and as manual valve"): low on its right side, so its hose
  // hangs beside the stove and not across it
  if (w.outlet === 'spigot') add('outlet', 'Spigot', 'outlet', at(w, nearWall(w, 'right'), len(w, POT_IN.outletLow)));
  if (w.outlet === 'bottom') add('outlet', 'Bottom Drain', 'outlet', { x: 0.5, y: +((b.rim + b.H + b.skirt / 2) / b.T).toFixed(4) });
  if (w.outlet === 'drain') add('outlet', 'Bottom Drain', 'outlet', { x: 0.5, y: +((b.rim + b.H) / b.T).toFixed(4) });
  if (potHasTemp(w)) {
    const across = w.probe === 'centerOut' ? 0.5 : SIDE_OF[w.probe] && !w.probe.startsWith('back') ? nearWall(w, w.probe) : backAcross(w.probe);
    const name = w.tempKind === 'analog' ? 'Temperature Gauge' : w.tempKind === 'external' ? 'External Temperature' : 'Temperature Probe', part = TEMP_READ(w.tempKind) ? 'probe' : 'gauge';
    add('probe', name, part, at(w, across, len(w, POT_IN.probe)), { back: w.probe.startsWith('back'), mount: w.tempMount === 'direct' ? 'direct' : 'thermowell' });
  }
  if (w.tangential !== 'none') add('tangential', 'Tangential Inlet', 'tangential', at(w, nearWall(w, w.tangential), len(w, POT_IN.tangential)));
  if (w.sight !== 'none') {
    const x = nearWall(w, w.sight) + (w.sight === 'left' ? 1 : -1) * Math.min(0.1, len(w, 2) / b.D);
    add('sightBottom', 'Sight Gauge Bottom', 'sight', at(w, x, len(w, POT_IN.sightBottom)));
    add('sightTop', 'Sight Gauge Top', 'sight', at(w, x, b.H - len(w, POT_IN.sightTop)));
  }
  if (w.volSensor !== 'none') add('volSensor', 'Volume Sensor', 'volSensor', at(w, w.volSensor === 'back' ? 0.5 : nearWall(w, w.volSensor), len(w, POT_IN.volSensor)), { back: w.volSensor === 'back', std: 'TC 1.5' });
  for (const n of [1, 2]) {
    const loc = w['float' + n]; if (!loc || loc === 'none' || !(+w[`float${n}Ht`] > 0)) continue;
    const across = loc === 'left' || loc === 'right' ? nearWall(w, loc) : 0.5;
    add('float' + n, `Level or Float ${n}`, 'float', at(w, across, +w[`float${n}Ht`]), { back: loc === 'back', nc: w[`float${n}Nc`] !== 'no' });
  }
  if (w.heat === 'element') for (const [k, ht, n] of [['heater', 'heaterHt', 1], ['heater2', 'heater2Ht', 2]]) {
    if (w[k] === 'none' || !w[k]) continue;
    if (!isHeaterPlace(w[k])) continue;
    add('element' + n, `Heater ${n}`, 'element', at(w, PLACE_X[w[k].slice(1)], +w[ht] > 0 ? +w[ht] : len(w, POT_IN.heater)), { back: w[k][0] === 'b', std: 'TC 2' });
  }
  if (isDropIn(w.herms)) {      // Drop In: both ends over the rim and out past its wall; the Inlet (the coil's top end) is the lower IP
    const [ki, ko] = potHermsKeys(w.herms), out = b.hand * 0.75 / b.D, across = w.herms === 'dropinR' ? 1 + out : -out, up = b.H + b.rim + len(w, 0.9);
    add(ki, 'HERMS Inlet', 'herms', at(w, across, up)); add(ko, 'HERMS Outlet', 'herms', at(w, across, up + len(w, 1.6)));
  } else if (hermsInVessel(w.herms)) {      // the coil sits in the middle; across the vessel the Inlet is High
    const [ki, ko] = potHermsKeys(w.herms), hi = b.H * 0.55, lo = b.H * 0.3, same = w.herms[0] === w.herms[1], inHigh = !same || w.hermsIn !== 'low';
    add(ki, 'HERMS Inlet', 'herms', at(w, nearWall(w, w.herms[0] === 'l' ? 'left' : 'right'), inHigh ? hi : lo));
    add(ko, 'HERMS Outlet', 'herms', at(w, nearWall(w, w.herms[1] === 'l' ? 'left' : 'right'), inHigh ? lo : hi));
  }
  if (w.sparge !== 'none') add('sparge', 'Sparge Return', 'sparge', at(w, nearWall(w, w.sparge), b.H - len(w, POT_IN.sparge)));
  if (w.steam !== 'none') add('steamSlayer', 'Steam Slayer', 'steamSlayer', at(w, nearWall(w, w.steam), b.H - len(w, POT_IN.steamSlayer)), { std: w.steamIp === '2.0' ? 'TC 2' : 'TC 1.5' });      // its IP size (2026-12-04)
  // Additional IPs on the places not already taken
  for (const [key, std] of Object.entries(w.extras || {})) {
    if (!std) continue;
    const [side, place] = [key[0], key.slice(1)], p = POT_PLACES.find(([k]) => k === place); if (!p || !POT_SIDES.some(([s]) => s === side)) continue;
    const across = side === 'b' ? 0.25 + p[2] * 0.5 : p[2] === 0 || p[2] === 1 ? nearWall(w, p[2] ? 'right' : 'left') : p[2];
    // its IP Label (the Setup Interview's vessel box), or where it is
    add('x' + key, w.extraNames?.[key] || `${POT_SIDES.find(([s]) => s === side)[1]} ${p[1]}`, 'extra', at(w, across, heightOf(w, p[3])), { back: side === 'b', std });
  }
  return out;
}
// the places of the Vessel Layout a part already takes (so Additional IPs are only offered on the others)
export function potTaken(w) {
  const t = new Set();
  if (w.outlet === 'low') t.add('flc'); if (w.outlet === 'midlow') t.add('fmlc');
  if (!potHasTemp(w)) { /* no temperature spot */ } else if (w.probe === 'centerOut') t.add('fmlc'); else if (w.probe === 'left') t.add('fll'); else if (w.probe === 'right') t.add('flr');
  else if (w.probe === 'backLeft') t.add('bmll'); else if (w.probe === 'backCenter') t.add('bmlc'); else if (w.probe === 'backRight') t.add('bmlr');
  if (w.tangential === 'left') t.add('fll'); if (w.tangential === 'right') t.add('flr');
  if (w.volSensor === 'back') t.add('blc'); else if (w.volSensor === 'left') t.add('bll'); else if (w.volSensor === 'right') t.add('blr');
  if (w.heat === 'element') for (const k of [w.heater, w.heater2]) if (isHeaterPlace(k)) t.add(k);
  if (w.sparge === 'left') t.add('fhl'); if (w.sparge === 'right') t.add('fhr');
  if (hermsInVessel(w.herms) && !isDropIn(w.herms)) for (const c of w.herms.slice(0, 2)) t.add(c === 'l' ? 'fml' : 'fmr');      // a Drop In uses no place on the wall
  if (w.steam === 'left') t.add('fhl'); if (w.steam === 'right') t.add('fhr');
  return t;
}
export const potFreePlaces = w => { const t = potTaken(w); return POT_SIDES.flatMap(([s, sw]) => POT_PLACES.map(([k, pw]) => [s + k, `${sw} ${pw}`])).filter(([k]) => !t.has(k)); };
// what is wrong (plain words), or [] when it can be built
export function potProblems(w) {
  const out = [], u = metricOf(w) ? 'cm' : 'inches', blank = v => v === undefined || v === null || String(v).trim() === '';
  if (!(+w.vheight > 0) || !(+w.diameter > 0)) out.push(`Type the Height and the Diameter (${u}, more than 0): they come first, and the vessel is drawn and sized from them.`);
  if (blank(w.label)) out.push('Type its Label (for example HLT). The Label can not be blank.');
  if (w.sparge !== 'none' && w.sparge === w.steam) out.push('The Sparge Return and the Steam Slayer are both High on the same side. Put one on the other side.');
  if (w.heat === 'element') {
    if (w.heater === 'none' && w.heater2 !== 'none') out.push('Pick Heater 1 before Heater 2.');
    if (w.heater !== 'none' && w.heater === w.heater2) out.push('Heater 1 and Heater 2 are in the same place. Put Heater 2 in another place.');
    for (const [k, ht, n] of [['heater', 'heaterHt', 1], ['heater2', 'heater2Ht', 2]]) if (w[k] !== 'none' && !(+w[ht] > 0 && +w[ht] < +w.vheight)) out.push(`Type Heater ${n}'s Height above the Bottom (${u}, more than 0 and below the Height).`);
  }
  if (w.fctl && w.fctl !== 'none' && (!potHasTemp(w) || !TEMP_READ(w.tempKind))) out.push('A Fermentor Control needs a Skynet Controlled Electronic Temperature probe: pick it and where it is.');
  if (potIsMash(w) && String(w.falseBottom ?? '').trim() !== '' && !(+w.falseBottom >= 0 && +w.falseBottom < +w.vheight)) out.push(`The False Bottom's Height above the Bottom is ${u}, 0 or more and below the Height (blank: none).`);
  for (const n of [1, 2]) if (w['float' + n] && w['float' + n] !== 'none' && !(+w[`float${n}Ht`] > 0 && +w[`float${n}Ht`] < +w.vheight)) out.push(`Type Level or Float ${n}'s Height from the Bottom (${u}, more than 0 and below the Height).`);
  return out;
}
// the vessel's picture, drawn to its Height and Diameter (the Skynet way: flat grey #808080, black outline, Rule 7.4). The ports and
// the parts on them are drawn by the panel.
export function potSvg(w) {
  const b = potBox(w) || potBox({ ...w, vheight: 27, diameter: 22, units: 'US' }), s = 240 / b.W, W = 240, T = +(b.T * s).toFixed(1), f = n => +n.toFixed(1);
  const x0 = f(b.hand * s), x1 = f((b.hand + b.D) * s), y0 = f(b.rim * s), y1 = f(Math.min((b.rim + b.H) * s, T - (b.skirt && w.outlet === 'bottom' ? 6 : 1.5))), r = f(Math.min(8, b.D * s * 0.04));
  const hy = f(y0 + Math.min(b.H * s * 0.12, 4 * (metricOf(w) ? CM : IN) * s)), hw = f(b.hand * s), hh = f(Math.max(6, hw * 0.55));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${T}" preserveAspectRatio="none">` +
    (b.skirt && w.outlet === 'bottom' ? `<rect x="${f(x0 + 3)}" y="${f(y1 - 4)}" width="${f(x1 - x0 - 6)}" height="${f(T - y1 + 2.5)}" rx="3" fill="#808080" stroke="#111" stroke-width="3"/>` : '') +
    `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="${r}" fill="#808080" stroke="#111" stroke-width="3"/>` +
    (potFalseBottom(w) ? `<path d="M${f(x0 + 4)} ${f((b.rim + b.H - potFalseBottom(w)) * s)} H${f(x1 - 4)}" stroke="#111" stroke-width="2.5" stroke-dasharray="7 4"/>` : '') +
    `<path d="M${f(x0 + 9)} ${f(y0 + 12)} V${f(y0 + (y1 - y0) * 0.68)}" stroke="#9a9a9a" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="${f(x0 - 7)}" y="2" width="${f(x1 - x0 + 14)}" height="${f(Math.max(8, y0))}" rx="4" fill="#808080" stroke="#111" stroke-width="3"/>` +
    `<rect x="1.5" y="${hy}" width="${hw}" height="${hh}" rx="3" fill="#808080" stroke="#111" stroke-width="2.5"/>` +
    `<rect x="${x1}" y="${hy}" width="${f(hw - 1.5)}" height="${hh}" rx="3" fill="#808080" stroke="#111" stroke-width="2.5"/>` +
    '</svg>';
}
