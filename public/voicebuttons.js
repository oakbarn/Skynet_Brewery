// The voice buttons over the web (Rule 6.64, Help 275): one list for the Brain (lib/voicepress.js) and Settings > MQTT and voice (app.js)
export const VOICE_BUTTONS = [
  // [button in the web address, the Shortcut name Skynet suggests, what it does (Settings and Help)]
  ['advance', 'Brew Advance', 'Presses Advance on the Brew Day step showing now'],
  ['done', 'Brew Done', 'Presses Done on the pop-up waiting for it (the oldest first)'],
  ['alarmoff', 'Brew Alarm Off', 'Turns Off the Alarm that went On first'],
  ['status', 'Brew Status', 'Says what is waiting. It changes nothing.'],
  ['override', 'Brew Override', 'The Override button: the Brew Day goes on without waiting'],
  ['acknowledge', 'Brew Acknowledge', 'Closes the ✔ Acknowledge pop-ups'],
  ['valveset', 'Brew Valve Set', 'Manual Valve Set: Done on the Manual valve pop-up waiting'],
];
export const VOICE_BUTTON_IDS = VOICE_BUTTONS.map(b => b[0]);
