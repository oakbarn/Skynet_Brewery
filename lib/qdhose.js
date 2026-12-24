// Quick Disconnect hoses (Fritz, 2026-11-05, Skynet Rule 5.28, Help 127).
// The free end of a Quick Disconnect hose can be moved at any time, not only in Edit layout: on Brew Day an operator moves the
// hose from source to source. The browser sends where the end went; this checks it and changes only that hose in the layout.
// `to` is one of:
//   - null: a loose end (no flow);
//   - 'vtop:<vessel id>': in the top of a vessel on the same Tab (dropped anywhere on the vessel's top third);
//   - an IP on the same Tab: an IP widget or Quick Disconnect ('<id>'), a pump or valve IP ('dev:<name>:in|out'), or an
//     equipment port ('eq:<id>:<port>').
import { ipFamily } from '../public/iptype.js';
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;

// A hose end whose IP Type is Quick Disconnect moves the same way (OakBarn Brewery, 2026-11-14, Rule 5.40: "QD Ends can be
// disconnected and moved even when not in Build Mode"; "QD ends: Hoses only and only grab one end at a time"): `end` is 'to'
// (the free end, as before) or 'from'. Pipes never move outside Edit layout.
export const qdEndMoves = (p, end) => p?.kind === 'pipe' && !!p.hose && (end === 'from' ? ipFamily(p.ipTypeFrom) === 'qd' : !!p.qd || ipFamily(p.ipTypeTo) === 'qd');
export function moveHoseEnd(config, { id, to = null, points, end = 'to' } = {}) {
  const gs = config.graphics ?? [];
  const p = gs.find(g => g?.id === id && g.kind === 'pipe');
  if (!p) return { error: 'That hose is gone (reload the page)' };
  if (end !== 'to' && end !== 'from') return { error: 'Bad hose end' };
  if (!qdEndMoves(p, end)) return { error: `${p.name || 'That pipe'}: only a hose end with a Quick Disconnect moves outside Edit layout (Rules 5.28, 5.40)` };
  if (p.locked) return { error: `${p.name || 'That hose'} is locked` };
  if (!Array.isArray(points) || points.length < 2 || points.length > 50 || !points.every(q => Array.isArray(q) && q.length === 2 && q.every(num)))
    return { error: 'Bad hose points' };
  const ws = p.workspace;
  if (to !== null) {
    if (typeof to !== 'string' || to === p[end === 'to' ? 'from' : 'to']) return { error: 'The hose cannot go there' };
    let found = false;
    if (to.startsWith('vtop:')) {
      const v = gs.find(g => g?.id === to.slice(5));
      found = v?.kind === 'vessel' && v.workspace === ws && (v.vesselType || 'vessel') === 'vessel';
    } else if (to.startsWith('dev:')) {
      const name = to.slice(4, to.lastIndexOf(':')), end = to.slice(to.lastIndexOf(':') + 1);
      found = ['in', 'out'].includes(end) && (config.elements ?? []).some(e => e?.name === name && e.workspace === ws);
    } else if (to.startsWith('eq:')) {
      found = gs.some(g => g?.id === to.slice(3, to.lastIndexOf(':')) && g.workspace === ws);
    } else found = gs.some(g => g?.id === to && g.kind === 'ip' && g.workspace === ws && g.fitting !== 'cap');
    if (!found) return { error: 'The hose cannot go there: that IP or vessel is not on this Tab' };
  }
  const was = p[end];
  p[end] = to;
  p.points = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
  delete p.qdAuto;          // a person moved it: the points are the ones drawn
  // the coupling Skynet put on the hose's loose end when it was drawn goes once nothing is on it any more
  const removed = [];
  const old = was && gs.find(g => g?.id === was && g.kind === 'ip' && g.fitting === 'coupling');
  if (old && !gs.some(g => g?.kind === 'pipe' && (g.from === was || g.to === was))) { config.graphics = gs.filter(g => g !== old); removed.push(old.id); }
  return { ok: true, removed };
}

// ---- A Process connects a Quick Disconnect hose (Fritz, 2026-11-06, Skynet Rule 5.34, Help 142) ----
//   Hose_1.connect = QD_1          onto a Quick Disconnect (or a plain IP) on the hose's Tab
//   Hose_1.connect = Mash_Tun      into the top of a Vessel Widget or Vessel Device on the hose's Tab (the top third is its QD IP)
//   Hose_1.connect = none          the end is taken off and left loose (no flow)
// The drawing moves at once to show where the hose goes; the Process then waits until a person presses Done (lib/engine.js).
export const isQdHose = g => g?.kind === 'pipe' && !!g.hose && !!g.qd;
// The Quick Disconnect hose into a vessel, for the Fermentor check (Rule 5.53, Rule 16.22; OakBarn Brewery, 2026-12-24: "The hose in the
// fermentor room is movable with a QD"; "in some it is connected to a fitting and others, just inside the top"; "If the fermentor has a
// QD IP, it should connect"): a QD hose on the vessel's Tab whose free end is inside a vessel top, on a vessel's IP, or loose. One
// already in `dest` (inside its top, or on one of its IPs) wins; else the only one; else the one hanging from a Tab Link. Skynet still
// can't tell: unsure. None on the Tab: null. `target` is where Done puts it: the vessel's own free Quick Disconnect IP when it has one,
// else inside its top. `at` / `put` are the words.
// a vessel's IPs: its openings, and a Quick Disconnect fitting that sits on one of them (qdOn, Rule 5.28)
const ipVessel = (gs, ip) => { const o = ip?.attachTo ? ip : ip?.qdOn && gs.find(g => g.id === ip.qdOn); return o?.attachTo ? gs.find(g => g.id === o.attachTo && g.kind === 'vessel') : null; };
const vesselIps = (gs, v) => gs.filter(g => g.kind === 'ip' && !g.port && ipVessel(gs, g) === v);
function hoseAt(gs, h) {      // where the free end of a hose is: { v, ip } (v = the vessel it is in or on), or {} when loose or elsewhere
  const to = String(h.to ?? '');
  if (to.startsWith('vtop:')) return { v: gs.find(g => g.id === to.slice(5)) };
  const ip = to && gs.find(g => g.id === to && g.kind === 'ip');
  return ip ? { v: ipVessel(gs, ip), ip } : {};
}
const atWords = (h, at) => {
  const vn = at.v ? (at.v.label || at.v.name) : '';
  if (at.ip && at.v) return `is connected to ${vn}'s fitting ${at.ip.label || at.ip.name}`;
  if (at.ip) return `is on ${at.ip.label || at.ip.name}`;
  if (at.v) return `is inside the top of ${vn}`;
  return 'is loose (in nothing)';
};
export function transferHose(config, dest) {
  if (!dest?.id || !dest.workspace) return null;
  const gs = config.graphics ?? [];
  const mine = new Set(vesselIps(gs, dest).map(g => g.id));
  // a hose is a candidate when its free end is loose, inside a vessel top, or on a vessel's IP (never one joined into a pipe run)
  const hoses = gs.filter(g => isQdHose(g) && g.workspace === dest.workspace && (!g.to || !!hoseAt(gs, g).v));
  const dn = dest.label || dest.name;
  const qdIp = vesselIps(gs, dest).find(g => g.fitting === 'qd' && !gs.some(p => p.kind === 'pipe' && (p.from === g.id || p.to === g.id)));
  const target = qdIp ? { to: qdIp.id, put: `put it on ${dn}'s fitting ${qdIp.label || qdIp.name}` } : { to: 'vtop:' + dest.id, put: `put it inside the top of ${dn}` };
  const there = hoses.find(h => h.to === 'vtop:' + dest.id || mine.has(h.to));
  if (there) return { hose: there, inDest: true, at: atWords(there, hoseAt(gs, there)), where: atWords(there, hoseAt(gs, there)).replace(/^is /, ''), target };
  if (!hoses.length) return null;
  // several: the one hanging from a Tab Link is the one the wort comes through (Rule 5.53); still not one: Skynet can't tell which
  const fed = hoses.length > 1 ? hoses.filter(h => gs.some(g => g.id === h.from && g.kind === 'ip' && String(g.tabLink ?? '').trim())) : hoses;
  if (fed.length !== 1) return { hose: null, inDest: false, unsure: true, where: '', target };
  const h = fed[0], at = atWords(h, hoseAt(gs, h));
  return { hose: h, inDest: false, at, where: at.replace(/^is /, ''), target };
}
// a vessel with a hose hang top: every kettle, both Stove Top Vessels (Rule 19.7) and the Ice Water Can (Rule 19.8; public/app.js hasTop)
const isKettle = g => g?.kind === 'vessel' && ((g.vesselType || 'vessel') === 'vessel' || ['stoveTop', 'stoveTopOut', 'iceCan'].includes(g.vesselType));
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
// a graphic by its Name (Hose_1, QD_1, Mash_Tun), else by its Label when only one has that Label
function byName(gs, name, ok) {
  const n = gs.filter(g => ok(g) && same(g.name, name));
  if (n.length) return n[0];
  const l = gs.filter(g => ok(g) && same(g.label, name));
  return l.length === 1 ? l[0] : null;
}
export function findQdHose(config, name) {
  return byName(config.graphics ?? [], String(name ?? ''), g => g?.kind === 'pipe');
}
// what the name after "connect =" is: { to, where } (to = an IP id, 'vtop:<vessel id>', or null for none), or { error }
export function connectTarget(config, hose, name) {
  const gs = config.graphics ?? [], ws = hose.workspace, n = String(name ?? '').trim(), hn = hose.name || hose.label || 'The hose';
  if (!n) return { error: `${hn}.connect needs the name of a Quick Disconnect or a Vessel, for example ${hn}.connect = QD_1` };
  if (['none', 'loose', 'off'].includes(n.toLowerCase())) return { to: null, where: 'taken off (loose, no flow)' };
  const canJoin = g => g?.kind === 'ip' && !['cap', 'manualValve', 'coupling'].includes(g.fitting) && !g.port;
  // the hose's own Tab first: both ends of a Tab Link (Rule 5.53) can carry the same Label, one on each Tab
  const any = byName(gs.filter(g => g?.workspace === ws), n, g => g?.kind === 'vessel' || canJoin(g)) || byName(gs, n, g => g?.kind === 'vessel' || canJoin(g));
  if (!any) {
    const other = byName(gs, n, g => !!g);
    if (other) return { error: `${hn}.connect: ${n} is not a Quick Disconnect, an IP or a Vessel (a Quick Disconnect hose connects only to those)` };
    return { error: `${hn}.connect: nothing named ${n} (use a Quick Disconnect such as QD_1, or a Vessel's name)` };
  }
  if (any.workspace !== ws) return { error: `${hn}.connect: ${n} is on the ${any.workspace || 'other'} Tab, and ${hn} is on the ${ws} Tab` };
  if (any.kind === 'vessel') {
    if (!isKettle(any)) return { error: `${hn}.connect: ${n} has no top to put a hose in (only a kettle, HLT, mash tun, Stove Top Vessel or other vessel has)` };
    return { to: 'vtop:' + any.id, where: `in the top of ${any.label || any.name}` };
  }
  if (any.id === hose.from) return { error: `${hn}.connect: ${n} is the end the hose hangs from` };
  return { to: any.id, where: `on ${any.label || any.name}` };
}
// the names a Process can put after "Hose_1.connect =" (predictive text): Quick Disconnects first, then Vessels, then IPs
export function connectChoices(config, hose) {
  const gs = (config.graphics ?? []).filter(g => g?.workspace === hose.workspace && g.name && g.id !== hose.from);
  return [...gs.filter(g => g.kind === 'ip' && g.fitting === 'qd').map(g => [g.name, 'Quick Disconnect']),
    ...gs.filter(isKettle).map(g => [g.name, g.vdevice ? 'Vessel Device' : 'Vessel']),
    ...gs.filter(g => g.kind === 'ip' && (!g.fitting || g.fitting === 'point') && !g.port).map(g => [g.name, String(g.tabLink ?? '').trim() ? 'Tab Link' : 'IP']),      // a Tab Link (Rule 5.53): the hose goes on to another Tab
    ['none', 'take the hose off (loose)']];
}
// put the hose's free end there. The points are only its two ends: each screen hangs it with a sag (public/app.js qdAuto).
export function connectHose(config, hose, to) {
  const pts = hose.points?.length >= 2 ? [hose.points[0], hose.points[hose.points.length - 1]] : [[0, 0], [0, 0]];
  const r = moveHoseEnd(config, { id: hose.id, to, points: pts });
  if (r.ok) hose.qdAuto = true;
  return r;
}
