// Fans, Contactors and Alarm Lights (Rule 6.63, OakBarn Brewery 2026-12-31: "add Fan and Contactor types with their own dialogs"; "the
// Manual Alarm is a Light (and could have optional Horn or Siren)"; "they are one unit or the SSR could run both so no need for extra port";
// "that is a wiring thing because you can buy a light with a noise or buy a light and a siren of the same voltage").
// Each is ONE Device on ONE output Port, with its own Skynet picture and its own rows in Add Device and Properties. Shared by the Panel
// (public/app.js), the BruControl Import (lib/bruimport.js) and the Brain.
// A heater names its Contactor or Safety Relay (.safetyContactor, in its own Properties); one Contactor may power several heaters, and a
// Process that turns a heater On turns its Contactor On first (lib/contactor.js). An Alarm Light says what
// comes on with it (alarmSound): a description only, Skynet switches its one Port the same way.
const PIC = 'Images/Skynet/';
export const FAN_PICS = [PIC + 'Other_Equipment/Skynet_Fan_Off.svg', PIC + 'Other_Equipment/Skynet_Fan_On.svg'];
export const CONTACTOR_PICS = [PIC + 'Other_Equipment/Skynet_Contactor_Off.svg', PIC + 'Other_Equipment/Skynet_Contactor_On.svg'];
export const ALARM_LIGHT_PICS = [PIC + 'Lights_LEDs/Skynet_Alarm_Light_Off.svg', PIC + 'Lights_LEDs/Skynet_Alarm_Light_On.svg'];
// the Device Type ID of each (Rule 3.14): Fan was already a Digital Output and PWM Type ID; Cntctr and ALight are new
export const OWN_CODES = { fan: 'Fan', contactor: 'Cntctr', alarmLight: 'ALight' };
// what comes on with an Alarm Light, the same words as the Importer's Alarm Lights page
// (OakBarn Brewery, 2026-12-31: "So Options (Light Only) The default (Light and Integral Horn), (Light and Integral Siren), (Light and External
// Horn (same Voltage)), (Light and External Siren (same Voltage))"), in his order, Light Only first
export const ALARM_SOUNDS = [['none', 'Light Only'], ['intHorn', 'Light and Integral Horn'], ['intSiren', 'Light and Integral Siren'],
  ['extHorn', 'Light and External Horn (same Voltage)'], ['extSiren', 'Light and External Siren (same Voltage)']];
export const ALARM_SOUND_KEYS = ALARM_SOUNDS.map(([k]) => k);
const common = { type: 'digitalOut', w: 90, h: 90, hideValue: true, tap: 'toggle', onText: 'ON', offText: 'OFF' };
// the ready-made look of each (all can be changed after)
export const OWN_LOOKS = {
  fan: { ...common, subtype: 'fan', typeCode: OWN_CODES.fan, imageOff: FAN_PICS[0], imageOn: FAN_PICS[1] },
  contactor: { ...common, subtype: 'contactor', safetyKind: 'contactor', typeCode: OWN_CODES.contactor, imageOff: CONTACTOR_PICS[0], imageOn: CONTACTOR_PICS[1] },
  alarmLight: { ...common, subtype: 'alarmLight', typeCode: OWN_CODES.alarmLight, alarmSound: 'none', imageOff: ALARM_LIGHT_PICS[0], imageOn: ALARM_LIGHT_PICS[1] },
};
export const OWN_SUBTYPES = Object.keys(OWN_LOOKS);
export const isOwnType = el => !!el && OWN_SUBTYPES.includes(el.subtype) && (el.type === 'digitalOut' || el.type === 'pwmOut');
// the Importer page kind -> the Device subtype
export const IMPORT_KIND_SUBTYPE = { fan: 'fan', contactor: 'contactor', alight: 'alarmLight' };
// the words shown for each (Properties title line, Add Device row)
export const OWN_WORDS = { fan: 'Fan', contactor: 'Contactor', alarmLight: 'Alarm Light' };
// a Contactor or a Safety Relay (OakBarn Brewery, 2026-12-31: "And a Relay can do the same as the contactor"): one type, the brewer says which
export const SAFETY_KINDS = [['contactor', 'Contactor'], ['relay', 'Safety Relay']];
export const ownWord = el => el?.subtype === 'contactor' && el.safetyKind === 'relay' ? 'Safety Relay' : OWN_WORDS[el?.subtype] ?? '';
// the heaters a Contactor can power: a Heating Element, a Gas Burner's valve, a Ferment heater or an Integrated Device's built-in heater
export const isHeaterDevice = el => !!el && (el.subtype === 'element' || !!el.gasBurner || el.typeCode === 'HtPad' || /H_Element/.test(el.typeCode ?? '')
  || ['hysteresis', 'pid', 'dutyCycle', 'deadband'].includes(el.type));
