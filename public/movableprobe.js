// Movable Temperature Probes (OakBarn Brewery, 2026-12-24, Rule 6.58, Help 265): "I move the Sparge Return to the Plate Outlet".
// A probe in a hollow thermowell tube can be moved by hand from place to place. It stays ONE probe on ONE Port (Rule 6.1 is kept);
// it has a list of the places it can go (Place 1 is where it normally is) and where it is now. Anything Skynet heats or cools by
// that probe works only while the probe is in that thing's place: anywhere else the probe gives it no reading, so it stays Off.
// Limits (OakBarn Brewery, 2026-12-24: "we could allow a couple but it need to be some what limited ... an HLT is never finished"):
// at most 2 movable probes in a Schema, and never a probe whose Vessel Type is HLT.
// Shared by the Panel (public/app.js), the Brain's control (lib/control.js) and the Processes (lib/engine.js, move_probe).

import { CALIBRATING } from './probecal.js';      // a probe in ice or boiling water for its calibration (Rule 6.61) is away too

export const MOVABLE_MAX = 2;          // "a couple"
export const PLACE_ROWS = 4;           // Place 1 to Place 4
export const NEVER_MOVES = ['HLT'];    // "an HLT is never finished"

const words = v => String(v ?? '').trim();
const same = (a, b) => words(a).toLowerCase() === words(b).toLowerCase();

// a probe that may move: ticked Movable, not in an HLT, with at least one place written
export function isMovable(p) {
  return !!p && p.type === 'temperature' && p.movable === true && !NEVER_MOVES.includes(p.probeVessel) && probePlaces(p).length > 0;
}

// When Brew Day asks for the move to a place (OakBarn Brewery, 2026-12-24: "Once a Process Step is finished, a Mash Probe could be used
// elsewhere. and after Boil, the boil Kettle could be used else where"): a Brew Day step that starts or ends. rs: = a recipe_steps line
// ("Mash", "start"), sec: = a step line of the Brew Day (the sparge has no major step of its own). Empty = only by hand or move_probe.
export const MOVE_WHEN = [['', '(only by hand or a move_probe line)'], ['rs:Strike:start', 'When the Strike starts'], ['rs:Mash:start', 'When the Mash starts'],
  ['sec:Transfer_Sparge_Water', 'When the Sparge starts'], ['rs:Mash:end', 'When the Mash and Sparge end'], ['rs:Boil:start', 'When the Boil starts'],
  ['rs:Boil:end', 'When the Boil ends'], ['rs:Whirlpool and Chill:start', 'When the Whirlpool and Chill starts'],
  ['rs:Transfer to Fermentor:start', 'When the Transfer to the Fermentor starts'], ['rs:Clean:start', 'When the Cleaning starts']];
const whenKey = v => words(v).replace(/_/g, ' ').toLowerCase();

// its places, in order: [{ name, uses, when }], uses = the Device that heats or cools by it there ('' = none named), when = MOVE_WHEN key
export function probePlaces(p) {
  const out = [];
  for (let i = 1; i <= PLACE_ROWS; i++) {
    const name = words(p?.['place' + i]);
    if (name && !out.some(x => same(x.name, name))) out.push({ name, uses: words(p['placeUse' + i]), when: words(p['placeWhen' + i]) });
  }
  return out;
}

// the moves Brew Day asks for at this point of the Brew Day (a MOVE_WHEN key): [{ probe, place }], only where the probe is not there yet
export function movesDue(elements, key) {
  const k = whenKey(key), out = [];
  for (const p of elements ?? []) {
    if (!isMovable(p)) continue;
    const to = probePlaces(p).find(x => x.when && whenKey(x.when) === k);
    if (to && !same(to.name, placeNow(p))) out.push({ probe: p, place: to.name });
  }
  return out;
}

// where it is now: its saved place, or Place 1 (where it normally is) when none is saved or the saved one is no longer on the list
export function placeNow(p) {
  const pl = probePlaces(p);
  return pl.find(x => same(x.name, p?.placeNow))?.name ?? pl[0]?.name ?? '';
}

// the place on the list that a name means (any capitals), or null
export function findPlace(p, name) { return probePlaces(p).find(x => same(x.name, name)) ?? null; }

// the places a Device that reads this probe needs it in: the places that name it, or Place 1 when none does
export function placesFor(p, ctlName) {
  const pl = probePlaces(p), mine = pl.filter(x => x.uses && same(x.uses, ctlName));
  return mine.length ? mine.map(x => x.name) : pl.slice(0, 1).map(x => x.name);
}

// true when the probe is somewhere else than where this Device needs it: the Device gets no reading and stays Off
export function probeAway(p, ctlName) {
  if (p?.name && CALIBRATING.has(p.name)) return true;
  if (!isMovable(p)) return false;
  const now = placeNow(p);
  return !placesFor(p, ctlName).some(n => same(n, now));
}

// what is wrong with ticking this probe Movable in this Schema, in plain words, or ''
export function movableProblem(elements, p) {
  if (!p || p.movable !== true) return '';
  const who = p.label || p.name || 'This probe';
  if (NEVER_MOVES.includes(p.probeVessel)) return `${who} is in an HLT. An HLT probe is never Movable: the HLT is never finished with it.`;
  if (!probePlaces(p).length) return `${who} is Movable: write at least Place 1, where it normally is.`;
  const others = (elements ?? []).filter(e => e !== p && e.name !== p.name && e.type === 'temperature' && e.movable === true);
  if (others.length >= MOVABLE_MAX) return `Only ${MOVABLE_MAX} probes can be Movable. ${others.map(e => e.label || e.name).join(' and ')} already are.`;
  return '';
}

// the Setup Interview's Movable tick (OakBarn Brewery, 2026-12-24: "That might be an interview question about moving probes"; his standing
// rule: a Tick choice, never a follow-up question): on a vessel's 4. Probe Type and 11C. Sparge Probe, never on an HLT's box
export const MOVE_CAUTION = 'You are responsible for making sure a probe can be moved, and that it is safe to move it.';
export const MOVE_TICK_TIP = 'Ticked: you move this probe by hand to other places during a brew (it sits in a hollow thermowell tube). Whatever heats or cools by it stays Off while it is somewhere else. Add its other places in its Properties. At most 2 probes, never one in an HLT.';
export const canTickMovable = vtype => !NEVER_MOVES.includes(vtype);
// what the tick puts on the probe it builds: Movable, and its Home Place (the vessel, or the vessel's Sparge Return)
export function movableFromInterview(label, sparge) {
  const home = `${String(label || '').trim() || 'Vessel'}${sparge ? ' Sparge Return' : ''}`;
  return { movable: true, place1: home, placeNow: home };
}
