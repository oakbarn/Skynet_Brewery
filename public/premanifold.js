// Skynet's Pre-Made Manifold (OakBarn Brewery, 2026-12-08: "build the basic manifold but be able to add on according to Number of
// vessels and Number of Pumps ... build the sample without Valves but be able to add them based on pump count"; his "3 vessel 1 Pump
// with optional Fermenter outlet" picture). One layout made from the number of vessels and the number of pumps in the Manifold:
// - each pump has a Return row (top) with each vessel's Return line on it, and an Outlet row (under it) with each vessel's Outlet line
//   on it; a vessel's Outlet line crosses the Return rows on its way down (unjoined, Rule 5.44);
// - the Outlet row drops on a Tee between the middle vessels to the pump's Inlet (a hose); the Return row goes on past the last vessel and
//   down a riser, then left to the pump's Outlet (a hose);
// - the Fermenter outlet (optional): a Tee on the last pump's riser, a pipe, a valve and an Elbow turned down;
// - with one pump the vessel lines join the rows straight (each vessel's own Drain valve is on the vessel); with two or more pumps a
//   vessel's line meets each pump's row on a short branch with a valve place on it, so the pumps can be kept apart.
// Pure: no page, no Schema; the Setup Interview draws it (premadeSvg) and the build lays it out from the same numbers.

export const PM = { vx0: 140, vgap: 300, vw: 170, vtop: 20, vh: 120, row0: 210, rowGap: 230, retToOut: 60, stub: 60, drop: 30 };

// the layout: vessels, pipes ([x1, y1, x2, y2]), Tees and Elbows (points), pumps, the valve places and the size of the whole
export function premadeLayout(vessels, pumps, { fermenter = false } = {}) {
  const V = Math.max(1, Math.min(8, Math.round(+vessels || 0))), P = Math.max(0, Math.min(8, Math.round(+pumps || 0)));
  const vs = [], pipes = [], tees = [], elbows = [], spots = [], pm = [];
  let right = 0;
  for (let i = 0; i < V; i++) { const cx = PM.vx0 + i * PM.vgap; vs.push({ i, cx, x: cx - PM.vw / 2, y: PM.vtop, w: PM.vw, h: PM.vh, outX: cx - 45, retX: cx + 45 }); }
  const bottom = PM.vtop + PM.vh, lastX = vs[V - 1].cx + PM.vw / 2;
  const ret = p => PM.row0 + p * PM.rowGap, out = p => ret(p) + PM.retToOut;
  const branch = P > 1;
  const joinAt = (pt, end) => (end ? elbows : tees).push(pt);
  for (const v of vs) {
    if (!P) { pipes.push([v.outX, bottom, v.outX, bottom + 30], [v.retX, bottom, v.retX, bottom + 30]); continue; }
    // each line goes down to its last pump's row (straight onto it with one pump, onto its last branch with more)
    pipes.push([v.outX, bottom, v.outX, branch ? out(P - 1) - PM.drop : out(0)], [v.retX, bottom, v.retX, branch ? ret(P - 1) - PM.drop : ret(0)]);
    for (let p = 0; p < P; p++) {
      const last = p === P - 1;
      for (const [side, x, row] of [['in', v.retX, ret(p)], ['out', v.outX, out(p)]]) {
        if (!branch) continue;
        // a Tee on the line (an Elbow on the last), across with its valve place, down onto the row
        const y = row - PM.drop, bx = x + PM.stub;
        joinAt({ x, y }, last); pipes.push([x, y, bx, y], [bx, y, bx, row]); elbows.push({ x: bx, y });
        spots.push({ vessel: v.i, pump: p, side, x: x + PM.stub / 2, y });
      }
    }
  }
  for (let p = 0; p < P; p++) {
    // his pictures: the Outlet row has an Elbow at each end and a Tee between the middle vessels (past the one vessel's line) that drops to
    // the pump's Inlet; the Return row goes on past the last vessel to an Elbow and a riser down, then an Elbow left to the pump's Outlet
    const r = ret(p), o = out(p), sx = v => v.outX + (branch ? PM.stub : 0), rx = v => v.retX + (branch ? PM.stub : 0);
    const mid = Math.floor((V - 1) / 2), dropX = V > 1 ? Math.round((sx(vs[mid]) + sx(vs[mid + 1])) / 2) : sx(vs[0]) + 190;
    const riserX = Math.max(Math.max(...vs.map(rx)) + 90, dropX + 170), py = o + 150, px = dropX - 110;
    right = Math.max(right, riserX + (fermenter && p === P - 1 ? 260 : 80));
    const xsO = [...vs.map(sx), dropX].sort((a, b) => a - b);
    pipes.push([xsO[0], o, xsO[xsO.length - 1], o]);
    xsO.forEach((x, i) => (i === 0 || i === xsO.length - 1 ? elbows : tees).push({ x, y: o }));
    pipes.push([rx(vs[0]), r, riserX, r]);
    for (const v of vs) (v.i === 0 ? elbows : tees).push({ x: rx(v), y: r });
    elbows.push({ x: riserX, y: r }, { x: riserX, y: py - 20 });
    pipes.push([dropX, o, dropX, o + 60], [riserX, r, riserX, py - 20], [riserX, py - 20, dropX + 70, py - 20]);
    pm.push({ p, x: px, y: py, hoses: [[dropX, o + 60, px + 26, py], [px, py - 26, dropX + 70, py - 20]] });
    // the Fermenter outlet on the last pump: a Tee on the riser, a pipe, a valve place and an Elbow turned down
    if (fermenter && p === P - 1) {
      const fy = o + 20, fx = riserX + 200;
      tees.push({ x: riserX, y: fy }); pipes.push([riserX, fy, fx, fy], [fx, fy, fx, fy + 30]); elbows.push({ x: fx, y: fy });
      spots.push({ vessel: -1, pump: p, side: 'fermenter', x: riserX + 100, y: fy });
    }
  }
  const W = Math.max(lastX + 40, right), H = P ? out(P - 1) + 210 : bottom + 70;
  return { vessels: vs, pumps: pm, pipes, tees, elbows, spots, w: W, h: H, V, P };
}

// how many valve places (the branches with two or more pumps, and the Fermenter outlet)
export const valvePlaces = (vessels, pumps, o) => premadeLayout(vessels, pumps, o).spots.length;

// the valves answered put on the places, in order: the Fermenter outlet first (a Motorized one when there is one), then each pump's
// vessel Outlets, then its Returns, pump by pump, the Manual Valves first; a place with no valve stays open for one later
export function valvesOnPlaces(L, manual, motor) {
  let m = Math.max(0, Math.round(+manual || 0)), z = Math.max(0, Math.round(+motor || 0));
  const rank = s => s.side === 'fermenter' ? 0 : s.side === 'out' ? 1 : 2;
  const order = [...L.spots].sort((a, b) => rank(a) - rank(b) || a.pump - b.pump || a.vessel - b.vessel);
  return order.map(s => {
    if (s.side === 'fermenter') return { ...s, valve: z > 0 ? (z--, 'motor') : m > 0 ? (m--, 'manual') : '' };
    return { ...s, valve: m > 0 ? (m--, 'manual') : z > 0 ? (z--, 'motor') : '' };
  });
}

// the picture: the vessels by their Label, the pipes, Tees and Elbows, each pump, each valve place (a dashed ring) or its valve
export function premadeSvg({ vessels, pumps, fermenter = false, labels = [], manual = 0, motor = 0, scale = 1 }) {
  const L = premadeLayout(vessels, pumps, { fermenter }), sp = valvesOnPlaces(L, manual, motor);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" width="${Math.round(L.w * scale)}" height="${Math.round(L.h * scale)}" font-family="Segoe UI, Arial, sans-serif">`);
  o.push(`<rect width="${L.w}" height="${L.h}" fill="#2b2b2b"/>`);
  for (const v of L.vessels) {
    o.push(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="10" fill="#9aa3ab" stroke="#d6dbe0" stroke-width="3"/>`);
    o.push(`<text x="${v.cx}" y="${v.y + v.h / 2 + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="#111">${esc(labels[v.i] || `Vessel ${v.i + 1}`)}</text>`);
    o.push(`<text x="${v.outX}" y="${v.y + v.h - 8}" text-anchor="middle" font-size="12" fill="#111">Out</text><text x="${v.retX}" y="${v.y + v.h - 8}" text-anchor="middle" font-size="12" fill="#111">Return</text>`);
  }
  for (const [x1, y1, x2, y2] of L.pipes) o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c9ced3" stroke-width="9" stroke-linecap="butt"/>`);
  for (const t of L.tees) o.push(`<rect x="${t.x - 9}" y="${t.y - 9}" width="18" height="18" fill="#7d8790" stroke="#e7eaed" stroke-width="2"/>`);
  for (const e of L.elbows) o.push(`<circle cx="${e.x}" cy="${e.y}" r="8" fill="#7d8790" stroke="#e7eaed" stroke-width="2"/>`);
  for (const s of sp) {
    if (!s.valve) o.push(`<circle cx="${s.x}" cy="${s.y}" r="13" fill="none" stroke="#f2c94c" stroke-width="2.5" stroke-dasharray="5 4"/>`);
    else if (s.valve === 'manual') o.push(`<g><rect x="${s.x - 12}" y="${s.y - 12}" width="24" height="24" rx="3" fill="#3a7bd5" stroke="#fff" stroke-width="2"/><line x1="${s.x - 8}" y1="${s.y}" x2="${s.x + 8}" y2="${s.y}" stroke="#fff" stroke-width="3"/></g>`);
    else o.push(`<g><rect x="${s.x - 12}" y="${s.y - 12}" width="24" height="24" rx="3" fill="#2e9e5b" stroke="#fff" stroke-width="2"/><rect x="${s.x - 7}" y="${s.y - 24}" width="14" height="12" fill="#2e9e5b" stroke="#fff" stroke-width="2"/></g>`);
    if (s.side === 'fermenter') o.push(`<text x="${s.x + 100}" y="${s.y + 50}" text-anchor="middle" font-size="14" fill="#eee">to Fermenter</text>`);
  }
  for (const p of L.pumps) {
    for (const [x1, y1, x2, y2] of p.hoses) o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e8ecef" stroke-width="6" stroke-linecap="round"/>`);
    o.push(`<circle cx="${p.x}" cy="${p.y}" r="26" fill="#c0392b" stroke="#fff" stroke-width="3"/>`);
    o.push(`<text x="${p.x}" y="${p.y + 46}" text-anchor="middle" font-size="16" font-weight="700" fill="#eee">Pump ${p.p + 1}</text>`);
  }
  o.push('</svg>');
  return o.join('');
}
