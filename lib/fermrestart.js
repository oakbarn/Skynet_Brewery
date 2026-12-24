// A Fermentor that was On comes back On after a Brain restart (Rule 6.31.3, its second exception; OakBarn Brewery, 2026-12-24: "I think
// your recomend A for a Fermentor restart is best for now. I will think further on this later"). Every other device still starts Off.
// Kept easy to undo: this file, its two calls in server.js and the Rule's bullet.
//   - data/ferm_on.json holds the open Schema's name and each Fermentor Control that is On, with its Setpoint. It is written at once (synchronously) on every
//     change, so one turned Off (by hand, Emergency Off, a Process) is Off in the file before a power cut a second later.
//   - When the Brain starts, each one in the file is turned On again at that Setpoint, and the log and the alert bar say so once.
//     A running Fermentation Schedule then sets its own stage, as before (Rule 16.20).
import fs from 'node:fs';
import path from 'node:path';
import { FERM_TYPE } from '../public/fermentor.js';

export const FERM_ON_FILE = 'ferm_on.json';
export function readFermOn(dir) { try { const o = JSON.parse(fs.readFileSync(path.join(dir, FERM_ON_FILE), 'utf8')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }

// what the file should hold now: { name: Setpoint } for every Fermentor that is On
// (with the open Schema's name: after a Schema switch the list belongs to the other Schema and nothing is turned On)
const schemaOf = store => String(store.config?.schema?.name ?? '');
export function fermOnNow(store) {
  const on = {};
  for (const e of store.list()) if (e.type === FERM_TYPE && store.getProp(e.name, 'state') === true) on[e.name] = Number(store.getProp(e.name, 'target'));
  return { schema: schemaOf(store), on };
}
export function keepFermOn(dir, store, last = { s: null }) {
  const now = JSON.stringify(fermOnNow(store));
  if (now === last.s) return false;
  last.s = now;
  try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, FERM_ON_FILE), now); } catch { return false; }
  return true;
}
// at start: turn each kept Fermentor On again; returns the words to say once ('' when there were none)
export function restoreFermOn(dir, store, source = 'restart') {
  const kept = readFermOn(dir), back = [];
  if (String(kept.schema ?? '') !== schemaOf(store)) return '';
  for (const [name, sp] of Object.entries(kept.on ?? {})) {
    const el = store.get(name);
    if (el?.type !== FERM_TYPE) continue;      // removed or changed since: nothing to turn On
    if (Number.isFinite(sp)) store.setProp(name, 'target', sp, source);
    store.setProp(name, 'state', true, source);
    back.push(`${el.label || name}${Number.isFinite(sp) ? ` at ${sp}` : ''}`);
  }
  return back.length ? `After the Brain restarted, ${back.length === 1 ? 'this Fermentor was' : 'these Fermentors were'} On, so ${back.length === 1 ? 'it is' : 'they are'} On again: ${back.join(', ')}.` : '';
}
