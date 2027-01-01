// The voice buttons over the web (Rule 6.64, Help 275): one list for the Brain (lib/voicepress.js) and Settings > MQTT and voice (app.js)
export const VOICE_BUTTONS = [
  // Step Complete first (OakBarn Brewery, 2027-01-01: "Voice Commands for Siri can be created for such things as Step Complete"): the one
  // a beginner needs. [button in the web address, the Shortcut name Skynet suggests, what it does (Settings and Help)]
  ['step', 'Step Complete', 'Finishes the step waiting now: Done on its pop-up, or else Advance'],
  ['advance', 'Brew Advance', 'Presses Advance on the Brew Day step showing now'],
  ['done', 'Brew Done', 'Presses Done on the pop-up waiting for it (the oldest first)'],
  ['alarmoff', 'Brew Alarm Off', 'Turns Off the Alarm that went On first'],
  ['status', 'Brew Status', 'Says what is waiting. It changes nothing.'],
  ['override', 'Brew Override', 'The Override button: the Brew Day goes on without waiting'],
  ['acknowledge', 'Brew Acknowledge', 'Closes the ✔ Acknowledge pop-ups'],
  ['valveset', 'Brew Valve Set', 'Manual Valve Set: Done on the Manual valve pop-up waiting'],
  // the last step of the setup (OakBarn Brewery, 2027-01-01: "a special command at the end of the Siri Setup that says Siri Setup Complete
  // that skynet knows that phone is set")
  ['setup', 'Siri Setup Complete', 'Tells Skynet this phone is set up. It changes nothing in the brewery'],
];
// the spoken words of the one Shortcut for everything (/api/voice/say?words=...): a few ways to say each, capitals and signs ignored
export const VOICE_WORDS = [
  ['step', ['step complete', 'step completed', 'step done', 'next step', 'complete', 'next']],
  ['alarmoff', ['alarm off', 'alarms off', 'stop alarm', 'silence', 'quiet']],
  ['status', ['status', 'what is waiting', 'whats waiting', 'what now', 'where are we']],
  ['advance', ['advance', 'go on']],
  ['done', ['done', 'roger wilco', 'finished']],
  ['override', ['override', 'skip']],
  ['acknowledge', ['acknowledge', 'roger', 'ok', 'okay']],
  ['valveset', ['valve set', 'manual valve set', 'valve done']],
  ['setup', ['siri setup complete', 'setup complete', 'set up complete']],
];
export const VOICE_BUTTON_IDS = VOICE_BUTTONS.map(b => b[0]);
// The ready-made Shortcuts' iCloud links (made once on an iPhone and shared; each asks for the Siri setup address when it is added and
// holds no key). Empty until they are made: the Siri Shortcuts page then shows only the By hand Copy buttons. say = the one for everything.
export const SIRI_LINKS = {};
