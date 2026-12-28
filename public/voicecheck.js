// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Is a Voice Command easy to say? (PR 965 test run, new item 6; OakBarn Brewery, 2026-12-22: "Can Skynet check a Label if it is readable
// and can be easily said?"). One shared check for the Importer's Voice Commands page and the Skynet Panel's (☰ Menu > Voice Commands,
// new item 13). FIXED RULES AND A WORD LIST ONLY: Skynet has no AI ("And remember that Skynet has no AI"), so a short word that is not
// in the list stays as it is, and Skynet never guesses. A suggestion is only a hint: it is never put in by itself and never blocks.
//   - shortened words from the list: "Cntl Box Temp" -> "Control Box Temperature", "MTun" -> "Mash Tun" (the list wins over splitting)
//   - words run together: "ChillerTemp" -> "Chiller Temperature", "Ferm2" -> "Fermentor 2"
//   - a Gas Burner: its vessel + Burner ("MTun GAS Cntl" -> "Mash Tun Burner", his own words)
//   - a Temperature Probe always ends in Temperature, never twice ("Ambient" -> "Ambient Temperature")
//   - a fermentor's cooling or heating: "Ferment COOL 2" -> "Fermentor 2 Cooling"
//   - a Graph: what it plots, "<first> and <second> Graph" ("Mash Tun and HERMS Graph"); one item: "Blue Tilt Graph"
//   - two suggestions the same: the Side tells them apart, "Brewery ..." (Hot Side) and "Fermentor ..." (fermentation); two Graphs of
//     the same pair: the shorter time span gets its time ("Mash Tun and HERMS 10 Minute Graph")
//   - brewing letters said as letters (HLT, BK, HERMS ...) are left alone; words in capitals get no suggestion for the capitals alone

export const SHORT_WORDS = {
  mtun: 'Mash Tun', mt: 'Mash Tun', mashtun: 'Mash Tun', cntl: 'Control', cntrl: 'Control', ctrl: 'Control', ctl: 'Control', temp: 'Temperature',
  tmp: 'Temperature', temps: 'Temperatures', ferm: 'Fermentor',
  amb: 'Ambient', htr: 'Heater', elem: 'Element', elmt: 'Element', pmp: 'Pump', vlv: 'Valve', chlr: 'Chiller', glyc: 'Glycol', hydro: 'Hydrometer',
  grav: 'Gravity', wtr: 'Water', lvl: 'Level', vol: 'Volume', sw: 'Switch', bkt: 'Bucket', kett: 'Kettle', ktl: 'Kettle', recirc: 'Recirculation',
  spg: 'Sparge', sprg: 'Sparge', flt: 'Float', pres: 'Pressure', press: 'Pressure', boilk: 'Boil Kettle',
};
// said letter by letter, so they stay as they are
export const SAID_AS_LETTERS = new Set(['HLT', 'BK', 'MT', 'MLT', 'HERMS', 'RIMS', 'CIP', 'PH', 'FV', 'UV', 'CO2', 'SSR', 'PID', 'HEX', 'BH', 'FG', 'OG', 'SG', 'IPA', 'RO', 'TC', 'PSI', 'LED', 'AC', 'DC']);
const VESSEL_WORDS = /\b(Mash Tun|HLT|BK|Boil Kettle|MLT|HERMS|RIMS|Fermentor|Kettle)\b/i;      // a Gas Burner's vessel words
const VOWEL = /[aeiouy]/i;

// words: symbols become spaces, then each word from the list, else split where a capital follows a small letter or digits touch letters
export function wordsOf(text) {
  const out = [];
  for (const raw of String(text ?? '').replace(/[_~@#.,;:!?/\\|()[\]{}+*=<>"'`^%$&-]+/g, ' ').split(/\s+/).filter(Boolean)) {
    const k = raw.toLowerCase();
    if (SHORT_WORDS[k] || SAID_AS_LETTERS.has(raw.toUpperCase())) { out.push(raw); continue; }
    for (const p of raw.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Za-z]{2,})(\d)/g, '$1 $2').replace(/(\d)([A-Za-z]{2,})/g, '$1 $2').split(' ')) out.push(p);
  }
  return out;
}
const spell = w => SHORT_WORDS[w.toLowerCase()] ?? w;
const isTemp = w => /^(temp|tmp|temperature)s?$/i.test(w);
// what is hard about it: symbols, a word with no vowels (not one said as letters), letters and numbers run together, very long
export function hardReasons(text) {
  const t = String(text ?? '').trim(), why = [];
  if (!t) return why;
  if (/[_~@#]/.test(t)) why.push('symbols');
  const words = t.split(/\s+/);
  if (words.some(w => /[a-z]{2,}/i.test(w) && !/\d/.test(w) && !VOWEL.test(w) && !SAID_AS_LETTERS.has(w.toUpperCase()) && !SHORT_WORDS[w.toLowerCase()])) why.push('a word with no vowels');
  if (words.some(w => /[a-z]{2,}\d|\d[a-z]{2,}/i.test(w) && w.length > 3 && !SAID_AS_LETTERS.has(w.toUpperCase()))) why.push('letters and numbers run together');
  if (words.some(w => SHORT_WORDS[w.toLowerCase()] && SHORT_WORDS[w.toLowerCase()].toLowerCase() !== w.toLowerCase())) why.push('a shortened word');
  if (words.length > 5) why.push('long to say');
  return why;
}
const tidy = list => list.join(' ').replace(/\s+/g, ' ').trim();
// a span of seconds in plain words: 600 -> "10 Minute", 10800 -> "3 Hour", 604800 -> "7 Day"
export const spanWords = s => { s = Number(s) || 0; return s >= 86400 && s % 86400 === 0 ? `${s / 86400} Day` : s >= 3600 && s % 3600 === 0 ? `${s / 3600} Hour` : `${Math.max(1, Math.round(s / 60))} Minute`; };
// a name spelled out, without its Temperature words (for a Graph's lines)
const plainItem = label => tidy(wordsOf(label).filter(w => !isTemp(w)).map(spell)) || String(label ?? '');
// the suggested Voice Command for one item, or '' when its own words are fine (or Skynet can't tell)
//   kind: 'burner' | 'probe' | 'fermcool' | 'fermheat' | 'graph' | other; lines: a Graph's item labels
//   alt: its BruControl name, used for a fermentor's cooling or heating whose Label has no number ("COOL" whose name is "Ferm2Cool")
export function suggestVoice(text, { kind = '', lines = [], alt = '' } = {}) {
  let now = String(text ?? '').trim();
  let words;
  if (kind === 'graph') {
    const ls = [...new Set(lines.map(plainItem).filter(Boolean))];
    // one item and a Graph name that is easy to say: its own name ("Blue Tilt Graph"); else what it plots
    if (ls.length < 2 && now && !hardReasons(now).length) words = /\bgraph$/i.test(now) ? [now] : [now, 'Graph'];
    else if (!ls.length) return '';
    else words = ls.length === 1 ? [ls[0], 'Graph'] : [ls[0], 'and', ls[1], 'Graph'];
  } else {
    if (!now) return '';
    const from = (kind === 'fermcool' || kind === 'fermheat') && !/\d/.test(now) && /\d/.test(alt) ? alt : now;
    words = wordsOf(from).map(spell);
    if (kind === 'burner') {
      const s = tidy(words), v = (s.match(VESSEL_WORDS) || [])[1];
      if (v) words = [VESSEL_WORDS.source.slice(4, -3).split('|').find(x => x.toLowerCase() === v.toLowerCase()) ?? v, 'Burner'];      // written the list's way
    }
    if (kind === 'fermcool' || kind === 'fermheat') words = words.map(w => /^ferment(er|or)?$/i.test(w) ? 'Fermentor' : w);      // a fermentor's own part
    if (kind === 'fermcool' || kind === 'fermheat' || /^fermentor$/i.test(words[0] ?? '')) {
      const n = words.findIndex(w => /^\d+$/.test(w));
      if (/^fermentor$/i.test(words[0] ?? '') && n > 1) words = [words[0], words[n], ...words.slice(1, n), ...words.slice(n + 1)];
      words = words.map(w => /^cool$/i.test(w) ? 'Cooling' : /^heat$/i.test(w) ? 'Heating' : w);
    }
    if (kind === 'probe') { words = words.filter(w => !/^temperatures?$/i.test(w)); words.push('Temperature'); }
  }
  const s = tidy(words);
  return s.toLowerCase() === now.toLowerCase() ? '' : s;
}
// every row's suggestion, unique: rows = [{ id, text, kind, side: 'hot'|'cold', lines, span }]; returns Map id -> suggestion ('' = none)
export function suggestAll(rows) {
  const out = new Map(rows.map(r => [r.id, suggestVoice(r.text, r)]));
  const key = s => s.toLowerCase();
  const groups = () => { const g = new Map(); for (const r of rows) { const s = out.get(r.id) || r.text; if (s) g.set(key(s), [...(g.get(key(s)) ?? []), r]); } return [...g.values()].filter(x => x.length > 1); };
  // two the same: the Side tells them apart (a Graph: the shorter span gets its time)
  for (const g of groups()) {
    if (g.every(r => r.kind === 'graph')) {
      const longest = Math.max(...g.map(r => Number(r.span) || 0));
      for (const r of g) if ((Number(r.span) || 0) < longest) out.set(r.id, (out.get(r.id) || r.text).replace(/ Graph$/, ` ${spanWords(r.span)} Graph`));
      continue;
    }
    if (new Set(g.map(r => r.side)).size < 2) continue;
    for (const r of g) { const s = out.get(r.id) || r.text; if (!/^(brewery|fermentor)\b/i.test(s)) out.set(r.id, `${r.side === 'cold' ? 'Fermentor' : 'Brewery'} ${s}`); }
  }
  // the same Label on the same Side (two "COOL" rows): the BruControl name tells them apart, when it is different ("Ferm2Cool" ->
  // "Fermentor 2 Cooling")
  for (const g of groups()) for (const r of g) {
    if (!r.alt || key(r.alt) === key(r.text)) continue;
    const s = suggestVoice(r.alt, { ...r, alt: '' }) || tidy(wordsOf(r.alt).map(spell));
    if (s) out.set(r.id, s);
  }
  // still the same as another row: no suggestion for those (the brewer decides)
  for (const g of groups()) for (const r of g) if (out.get(r.id)) out.set(r.id, '');
  return out;
}
// ▶: the computer says it (the browser's own voice). It tells you if a name is easy to say; it can't promise Alexa will hear it right
export function sayIt(text) {
  const t = String(text ?? '').trim(); if (!t || typeof speechSynthesis === 'undefined') return false;
  speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); return true;
}
export const SAY_TIP = 'Hear how it sounds, in your computer\'s own voice.';
export const VOICE_CAVEAT = 'Play ▶ lets you hear how a Voice Command sounds. Skynet can\'t guarantee that Alexa, Google Home or Siri will understand it. If one does not work, you can change it later in the Skynet Panel: ☰ Menu > Voice Commands.';      // OakBarn Brewery, 2026-12-26 (his Names layout)
// the Names pop-up and ☰ Voice Commands: a row with two versions has a Tick Box on each (OakBarn Brewery, 2026-12-24: "Tick mark as to which to use")
export const VOICE_PICK_TIP = 'Tick the version to use as the Voice Command. ▶ says each one out loud.';
// a Voice Command Skynet made Unique with a number at the end has a purple ring (OakBarn Brewery, 2026-12-28)
export const VOICE_NUM_TIP = 'Purple ring: Skynet added a number to make this Voice Command Unique. Tick the other one, or change the words.';
export const HARD_TIP = 'Hard to say? Click Use to put the suggestion in, or type your own words. ▶ says each one out loud.';
