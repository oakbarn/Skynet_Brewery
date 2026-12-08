// Skynet's Pre-Made Manifold (OakBarn Brewery, 2026-12-08: "build the basic manifold but be able to add on according to Number of
// vessels and Number of Pumps ... build the sample without Valves but be able to add them based on pump count"). One layout made from the
// number of vessels and the number of pumps in the Manifold: each vessel's Outlet line goes down past every pump's Inlet row, each
// vessel's Return line past every pump's Outlet row. Where a vessel meets a pump there is a short branch with a valve place on it, so a
// valve (Manual or Motorized) can be put on it later; a pump more adds its two rows under the others, a vessel more adds its two lines.
// Pure: no page, no Schema; the Setup Interview draws it (premadeSvg) and the build lays it out from the same numbers.

export const PM = { vx0: 140, vgap: 300, vw: 170, vtop: 20, vh: 120, row0: 240, rowGap: 170, sucToDis: 80, stub: 60, drop: 34 };

// the layout: vessels, pipes ([x1, y1, x2, y2]), Tees and Elbows (points), pumps, the valve places and the size of the whole
export function premadeLayout(vessels, pumps) {
  const V = Math.max(1, Math.min(8, Math.round(+vessels || 0))), P = Math.max(0, Math.min(8, Math.round(+pumps || 0)));
  const vs = [], pipes = [], tees = [], elbows = [], spots = [], pm = [];
  for (let i = 0; i < V; i++) { const cx = PM.vx0 + i * PM.vgap; vs.push({ i, cx, x: cx - PM.vw / 2, y: PM.vtop, w: PM.vw, h: PM.vh, outX: cx - 45, retX: cx + 45 }); }
  const bottom = PM.vtop + PM.vh, rightX = PM.vx0 + (V - 1) * PM.vgap + PM.vw / 2 + 80;
  const suc = p => PM.row0 + p * PM.rowGap, dis = p => suc(p) + PM.sucToDis;
  for (const v of vs) {
    // each vessel's Outlet and Return lines go down to its last pump's branch (none with no pump: a stub to show the IP)
    const outEnd = P ? suc(P - 1) - PM.drop : bottom + 30, retEnd = P ? dis(P - 1) - PM.drop : bottom + 30;
    pipes.push([v.outX, bottom, v.outX, outEnd], [v.retX, bottom, v.retX, retEnd]);
    for (let p = 0; p < P; p++) {
      const last = p === P - 1;
      // Outlet -> this pump's Inlet row: a Tee on the Outlet line (an Elbow on the last), across with its valve place, down to the row
      const ys = suc(p) - PM.drop, bx = v.outX + PM.stub;
      (last ? elbows : tees).push({ x: v.outX, y: ys });
      pipes.push([v.outX, ys, bx, ys], [bx, ys, bx, suc(p)]);
      elbows.push({ x: bx, y: ys });
      spots.push({ vessel: v.i, pump: p, side: 'out', x: v.outX + PM.stub / 2, y: ys });
      // this pump's Outlet row -> the vessel's Return: up from the row, across with its valve place, a Tee on the Return line
      const yd = dis(p) - PM.drop, rx = v.retX + PM.stub;
      (last ? elbows : tees).push({ x: v.retX, y: yd });
      pipes.push([v.retX, yd, rx, yd], [rx, yd, rx, dis(p)]);
      elbows.push({ x: rx, y: yd });
      spots.push({ vessel: v.i, pump: p, side: 'in', x: v.retX + PM.stub / 2, y: yd });
    }
  }
  for (let p = 0; p < P; p++) {
    // the Inlet row from the first vessel's branch to the pump, the Outlet row from the pump back to the first vessel's branch;
    // each branch meets its row with a Tee (the first one, at the row's end, with an Elbow)
    const px = rightX + 40, ys = suc(p), yd = dis(p), x0s = vs[0].outX + PM.stub, x0d = vs[0].retX + PM.stub;
    pipes.push([x0s, ys, px - 26, ys], [px, ys + 26, px, yd], [px, yd, x0d, yd]);
    for (const v of vs) { const a = v.outX + PM.stub, b = v.retX + PM.stub;
      (v.i === 0 ? elbows : tees).push({ x: a, y: ys }); (v.i === 0 ? elbows : tees).push({ x: b, y: yd }); }
    elbows.push({ x: px, y: yd });
    pm.push({ p, x: px, y: ys, inX: px - 26, inY: ys, outX: px, outY: ys + 26 });
  }
  const W = Math.max(rightX + 160, PM.vx0 + (V - 1) * PM.vgap + PM.vw / 2 + 40), H = P ? dis(P - 1) + 50 : bottom + 70;
  return { vessels: vs, pumps: pm, pipes, tees, elbows, spots, w: W, h: H, V, P };
}

// how many valve places: one for each vessel and pump, each way (out of the vessel to the pump, back from the pump into the vessel)
export const valvePlaces = (vessels, pumps) => premadeLayout(vessels, pumps).spots.length;

// the valves answered put on the places, in order: each pump's vessel Outlets first, then its Returns, pump by pump; the Manual
// Valves first, then the Motorized; a place with no valve stays open for one later
export function valvesOnPlaces(L, manual, motor) {
  let m = Math.max(0, Math.round(+manual || 0)), z = Math.max(0, Math.round(+motor || 0));
  const order = [...L.spots].sort((a, b) => a.pump - b.pump || (a.side === b.side ? 0 : a.side === 'out' ? -1 : 1) || a.vessel - b.vessel);
  return order.map(s => ({ ...s, valve: m > 0 ? (m--, 'manual') : z > 0 ? (z--, 'motor') : '' }));
}

// the picture: the vessels by their Label, the pipes, Tees and Elbows, each pump, each valve place (a dashed ring) or its valve
export function premadeSvg({ vessels, pumps, labels = [], manual = 0, motor = 0, scale = 1 }) {
  const L = premadeLayout(vessels, pumps), sp = valvesOnPlaces(L, manual, motor);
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
  }
  for (const p of L.pumps) {
    o.push(`<circle cx="${p.x}" cy="${p.y}" r="26" fill="#c0392b" stroke="#fff" stroke-width="3"/>`);
    o.push(`<text x="${p.x + 34}" y="${p.y + 6}" font-size="16" font-weight="700" fill="#eee">Pump ${p.p + 1}</text>`);
  }
  o.push('</svg>');
  return o.join('');
}
