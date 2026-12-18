// API_Name (Fritz, 2026-11-06, Rule 6.18): a String on the Database and .API pop-up of every Device and Widget with a value.
// It is the name a Voice Command uses (Alexa, Google Home, Siri through Home Assistant), and outside programs may use it in
// /api/items in place of the item's Name. It may be left blank. When it is filled in it must be Unique in the Schema:
// two items can't have the same API_Name, whatever the capitals or extra spaces ("Mash Temp" and "mash  temp" are the same).
// Shared by the browser (public/app.js) and the Brain (lib/itemapi.js, server.js), so both check it the same way.

export const API_NAME_MAX = 60;
const BAD = /[<>:"/\\|?*\u0000-\u001f]/;

// The API_Name as it is kept: spaces at the ends dropped, runs of spaces made one
export const cleanApiName = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
// How two API_Names are compared: capitals and spaces don't count
export const apiNameKey = v => cleanApiName(v).toLowerCase();
// The Voice Command of "Voice Command same as Label": the Label without the characters an API_Name can't have (OakBarn Brewery,
// 2026-12-10: a Burner Lit Alarm's Label "Brew Kettle Burner Lit?" made its Voice Command refuse every Save, so its colors never changed)
export const apiFromLabel = v => cleanApiName(String(v ?? '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' '));

// Reserved Voice Commands (OakBarn Brewery, 2026-12-05: "Refuse exact reserved names", Rule 6.18, Help 251): the names of the
// Skynet buttons Home Assistant gets (lib/mqtt.js). An API_Name can't be one of them; a Label that is one is called by its Name.
export const RESERVED_VOICE = ['Done', 'Acknowledge', 'Override', 'Manual Valve Set', 'Stop all processes', 'Running processes', 'Alarm Off'];
const RESERVED_KEYS = new Set(RESERVED_VOICE.map(x => x.toLowerCase()));
export const isReservedVoice = v => RESERVED_KEYS.has(apiNameKey(v));

// A message when the API_Name can't be used on its own, or '' when it is fine (blank is fine)
export function apiNameProblem(v) {
  const n = cleanApiName(v);
  if (!n) return '';
  if (n.length > API_NAME_MAX) return `API_Name: at most ${API_NAME_MAX} characters`;
  if (BAD.test(n)) return 'API_Name: these characters are not allowed: < > : " / \\ | ? *';
  if (isReservedVoice(n)) return `API_Name: "${n}" is a Skynet Voice Command, so it can't be used. Pick another name`;
  return '';
}

// Every item that can have an API_Name: the Devices and Widgets, and the Hose Bibs (Manual Valve Widgets kept with the drawing,
// Rule 18.49). A Voice Command must be Unique across all of them (OakBarn Brewery, 2026-11-18: "That could be an issue with any voice
// command so in the next PR add Voice Command must be Unique"; Rule 6.18).
export const apiNameItems = cfg => [...(cfg?.elements ?? []), ...(cfg?.graphics ?? []).filter(g => g?.kind === 'ip' && g.fitting === 'manualValve')];
// What a Voice Command says for each shared item (name -> words): its API_Name, else its Label, else its Name. A Label used by
// more than one item (or the same as another item's API_Name, or a reserved Voice Command) can't tell them apart, so each of those
// is called by its own Name, which is always Unique (Rule 6.18). items: [{ name, apiName, label }]
export function voiceNames(items) {
  const said = new Map(), count = new Map();
  const first = x => cleanApiName(x.apiName) || cleanApiName(x.label) || x.name;
  for (const x of items ?? []) { const k = apiNameKey(first(x)); count.set(k, (count.get(k) ?? 0) + 1); }
  for (const x of items ?? []) { const w = first(x); said.set(x.name, cleanApiName(x.apiName) || (count.get(apiNameKey(w)) === 1 && !isReservedVoice(w)) ? w : x.name); }
  return said;
}
// The other item that already has this API_Name, or null. self is the item being saved (it never clashes with itself).
export function apiNameOwner(list, v, self) {
  const k = apiNameKey(v);
  if (!k) return null;
  for (const x of list ?? []) {
    if (!x || x === self) continue;
    if (self && ((self._ref && x._ref === self._ref) || (self._key && x._key === self._key))) continue;
    if (apiNameKey(x.apiName) === k) return x;
  }
  return null;
}

// Every problem in a whole list of items (the Brain checks a layout save with it): the first message, or ''
export function apiNameListError(list) {
  const seen = new Map();
  for (const x of list ?? []) {
    if (!x?.apiName) continue;
    const bad = apiNameProblem(x.apiName); if (bad) return `${x.name}: ${bad}`;
    const k = apiNameKey(x.apiName);
    if (seen.has(k)) return `API_Name "${cleanApiName(x.apiName)}" is used by both ${seen.get(k)} and ${x.name}: an API_Name must be Unique`;
    seen.set(k, x.name);
  }
  return '';
}

// ---- Tab Voice Command (OakBarn Brewery, 2026-12-16: "Each Tab gets a Voice Command. It Defaults to "Tab Name" + "Tab" and Open
// "Tab Name" + "Tab" opens the tab. The User can change it."; Rule 6.18) ----
// A Tab keeps .voice only when the user typed one different from the default; with no .voice it follows the Tab's Name. A typed
// blank ('') = no Voice Command. The 🔨 Build Tab and the Templates Tab have none; a Hidden_ Tab starts with none (it is hidden).
export const TAB_VOICE_WORD = 'Open';
const HIDDEN_PREFIX = 'Hidden_';
export const tabHasVoice = w => !!w && !w.build && !w.template;
// "Brew House" -> "Brew House Tab"; a Name that already ends with Tab is not doubled ("Vessel Tab" stays "Vessel Tab")
export function tabVoiceDefault(w) {
  if (!tabHasVoice(w) || String(w.name ?? '').startsWith(HIDDEN_PREFIX)) return '';
  const n = apiFromLabel(String(w.name ?? '').replace(/_/g, ' '));
  if (!n) return '';
  return /(^| )tab$/i.test(n) ? n : `${n} Tab`;
}
export const tabVoiceOf = w => !tabHasVoice(w) ? '' : typeof w.voice === 'string' ? cleanApiName(w.voice) : tabVoiceDefault(w);
// What is wrong with a Tab's Voice Command, or '' (blank is fine). others: the other Tabs; items: every Device and Widget
export function tabVoiceProblem(v, others, items) {
  const n = cleanApiName(v); if (!n) return '';
  const bad = apiNameProblem(n); if (bad) return bad.replace(/^API_Name/, 'Voice Command');
  const k = apiNameKey(n), tab = (others ?? []).find(o => apiNameKey(tabVoiceOf(o)) === k);
  if (tab) return `Voice Command "${n}" is already the Voice Command of the ${tab.name} Tab`;
  const it = (items ?? []).find(x => apiNameKey(x?.apiName) === k);
  if (it) return `Voice Command "${n}" is already the Voice Command of ${it.label || it.name}`;
  return '';
}
// The Tabs a voice assistant can open: [{ w, voice }], each Voice Command once (a second Tab with the same one is left out)
export function tabVoices(workspaces) {
  const seen = new Set(), out = [];
  for (const w of workspaces ?? []) {
    const voice = tabVoiceOf(w), k = apiNameKey(voice);
    if (!k || seen.has(k) || apiNameProblem(voice)) continue;
    seen.add(k); out.push({ w, voice });
  }
  return out;
}

// The Voice Command (API_Name, Rule 6.18) on the Names pop-up (OakBarn Brewery, 2026-12-12: "I want the Degrees F to be displayed on the
// screen but the Voice command to be Temperature ... and degrees symbol is hard to type"): it starts from the Label, a °F or °C (or a ° alone)
// said as Temperature when it ends the Label, any other ° dropped; characters an API_Name can't have become spaces
export function voiceFromLabel(label) {
  let t = String(label ?? '').replace(/\s*°\s*[FC]?\s*$/i, ' Temperature').replace(/°\s*[FC]\b/gi, ' ').replace(/°/g, ' ');
  return apiFromLabel(t).slice(0, API_NAME_MAX).trim();
}
