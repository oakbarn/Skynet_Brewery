// Use Voice Commands = No (OakBarn Brewery, 2026-12-19; Rule 6.18, public/apiname.js voiceBehind): the Brain keeps every Voice Command
// behind the curtain. On Brain start, when a Schema or sample is loaded, and when Use Voice Commands is turned to No, each Device and
// Widget with no Voice Command gets its Label's words, and every one is made Unique with a number at the end (marked with the hidden
// voiceFix for the user to sort out once Use Voice Commands is Yes). A Voice Command already there is never redone from its Label
// (Rule 6.18 changed, OakBarn Brewery, 2026-12-28, "I like A": a saved Voice Command stays as it is; Skynet fills only blank ones).
import { apiNameItems, voiceUsed, voiceBehind } from '../public/apiname.js';

export function voiceCurtain(store) {
  const c = store.config;
  if (!c || voiceUsed(c)) return [];
  const items = apiNameItems(c);
  const before = JSON.stringify(items.map(x => [x.apiName ?? null, x.voiceFix ?? null]));
  voiceBehind(items);
  const changed = items.filter((x, i) => JSON.stringify([x.apiName ?? null, x.voiceFix ?? null]) !== JSON.stringify(JSON.parse(before)[i]));
  if (changed.length) store.writeConfig();
  return changed.map(x => x.name);
}

// A layout save (PUT /ui/layout): each item sent keeps the hidden voiceFix the Brain gave it (the browser may still hold the item from
// before); voiceFix: null sent = the user saved its Properties with Use Voice Commands = Yes, so it is dropped. With Use Voice Commands
// = No a blank one is filled from its Label and each is made Unique. oldOf(x) = the item as it is saved now, or null for a new one.
export function voiceOnSave(config, items, oldOf) {
  const used = voiceUsed(config);
  for (const x of items) {
    if (!x || typeof x !== 'object') continue;
    const old = oldOf(x);
    if (x.voiceFix === null) { delete x.voiceFix; continue; }
    if (x.voiceFix === undefined && old?.voiceFix && String(old.apiName ?? '') === String(x.apiName ?? '')) x.voiceFix = structuredClone(old.voiceFix);
  }
  if (used) return [];
  return voiceBehind(items);
}
