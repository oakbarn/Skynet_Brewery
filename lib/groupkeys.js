// Bundle and Chimera (Rule 1.12a, 2026-12-20): the hidden key of the "moves as one" switch was `bundled` and the names Skynet gave
// a vessel's joined parts started bndl1_, bndl2_ ... Both now follow the group words: the key is `grouped` and the names start grp1_.
// A Schema, Equipment Profile or User Template saved before is changed over once, when it is read (Brain start, Schema or sample
// load). Process text that names a part by its old name gets the new one.
export const OLD_PREFIX = /\bbndl(\d+)_/g;
export const newName = s => String(s).replace(OLD_PREFIX, 'grp$1_');

// every `bundled` key becomes `grouped` and every bndlN_ name grpN_, deep in obj. Returns how many were changed.
export function groupKeys(obj) {
  let n = 0;
  const walk = o => {
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { if (typeof o[i] === 'string' && OLD_PREFIX.test(o[i])) { OLD_PREFIX.lastIndex = 0; o[i] = newName(o[i]); n++; } else walk(o[i]); OLD_PREFIX.lastIndex = 0; } return; }
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      let v = o[k];
      if (typeof v === 'string') { OLD_PREFIX.lastIndex = 0; if (OLD_PREFIX.test(v)) { v = o[k] = newName(v); n++; } OLD_PREFIX.lastIndex = 0; }
      else walk(v);
      if (k === 'bundled') { if (!('grouped' in o)) o.grouped = v; delete o[k]; n++; }
    }
  };
  walk(obj);
  return n;
}

// the Schema on the Brain and its Processes. store: lib/store.js; engine: lib/engine.js (names, read, write). Returns what changed.
export function catchUpGroupKeys(store, engine) {
  const done = [];
  if (store?.config && groupKeys(store.config)) { store.writeConfig(); done.push('Schema'); }
  for (const p of engine?.names?.() ?? []) {
    let t; try { t = engine.read(p); } catch { continue; }
    OLD_PREFIX.lastIndex = 0;
    if (typeof t === 'string' && OLD_PREFIX.test(t)) { OLD_PREFIX.lastIndex = 0; engine.write(p, newName(t)); done.push(p); }
    OLD_PREFIX.lastIndex = 0;
  }
  return done;
}
