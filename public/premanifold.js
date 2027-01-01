// Skynet's Pre-Made Manifold (OakBarn Brewery, 2026-12-08: "build the basic manifold but be able to add on according to Number of
// vessels and Number of Pumps ... build the sample without Valves but be able to add them based on pump count"; his "3 vessel 1 Pump
// with optional Fermentor outlet" picture). One layout made from the number of vessels and the number of pumps in the Manifold:
// - each pump has a Return row (top) with each vessel's Return line on it, and an Outlet row (under it) with each vessel's Outlet line
//   on it; a vessel's Outlet line crosses the Return rows on its way down (unjoined, Rule 5.44);
// - the Outlet row drops on a Tee between the middle vessels to the pump's Inlet (a hose); the Return row goes on past the last vessel and
//   down a riser, then left to the pump's Outlet (a hose);
// - the Fermentor outlet (optional): a Tee on the last pump's riser, a pipe, a valve and an Elbow turned down;
// - with one pump the vessel lines join the rows straight (each vessel's own Drain valve is on the vessel); with two or more pumps a
//   vessel's line meets each pump's row on a short branch with a valve place on it, so the pumps can be kept apart.
// Pure: no page, no Schema; the Setup Interview draws it (premadeSvg) and the build lays it out from the same numbers.

// the Hose Bib (Tap Water Valve) picture
export const HOSE_BIB_PIC = 'Images/Skynet/Valves/Tap_Water_Valve_Hose_Bib.svg';
// its hose thread in the 64 px picture once mirrored: the SVG's thread is at x 100 of 300 (its wall side on the right), so 200 of 300
export const BIB_THREAD_X = Math.round(64 * 200 / 300);

export const PM = { vx0: 140, vgap: 300, vw: 170, vtop: 20, vh: 120, row0: 210, rowGap: 230, retToOut: 60, stub: 60, drop: 30 };

// the layout: vessels, pipes ([x1, y1, x2, y2]), Tees and Elbows (points), pumps, the valve places and the size of the whole
// - the Tap Water Supply (optional, OakBarn Brewery, 2026-12-24: "Skynet's Pre-Made Manifold with a Fermentor outlet and TAP Water
//   Supply"): the first pump's Return row goes on left past the first vessel's Return line to a valve place and the Tap Water inlet
// - each vessel's Return line (OakBarn Brewery, 2026-12-26: "Sparge Arm # 1", then a Tangential Inlet, else "a QD Hose to the top";
//   returns[i] from returnKindOf): into the bottom for a Tangential Inlet; up its side and in at the top for a Sparge Arm; a Quick
//   Disconnect hose from the line's end over the rim for none
// One Pot with no pump and no Tap Water (2027-01-01, Setup Interview walk): nothing pumps water back into the pot, so no Return line, no
// Return row and no QD hose. The picture (premadeSvg) and the build (premadeBuild) both follow this one test.
export const planNoRet = pl => !!pl?.onePot && !(+pl?.pumps > 0) && !pl?.tap;
export function premadeLayout(vessels, pumps, { fermenter = false, tap = false, returns = [], own = [], opts = {}, noRet = false } = {}) {
  const V = Math.max(1, Math.min(8, Math.round(+vessels || 0))), P = Math.max(0, Math.min(8, Math.round(+pumps || 0)));
  const vs = [], pipes = [], tees = [], elbows = [], spots = [], pm = [], qds = [];
  let right = 0, tapEnd = null, fermEnd = null;
  // with the Tap Water inlet, room on the left for it
  for (let i = 0; i < V; i++) { const cx = PM.vx0 + (tap ? 200 : 0) + i * PM.vgap; vs.push({ i, cx, x: cx - PM.vw / 2, y: PM.vtop, w: PM.vw, h: PM.vh, outX: cx - 45, retX: cx + 45, ret: ['sparge', 'qd'].includes(returns[i]) ? returns[i] : 'tangential' }); }
  const bottom = PM.vtop + PM.vh, lastX = vs[V - 1].cx + PM.vw / 2, retTop = v => v.ret === 'tangential' ? bottom : bottom + 16;
  for (const v of vs) {
    if (v.ret === 'sparge') { const sx = v.x + v.w + 18, sy = v.y + 24;
      pipes.push([v.retX, retTop(v), sx, retTop(v)], [sx, retTop(v), sx, sy], [sx, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: retTop(v) }, { x: sx, y: retTop(v) }, { x: sx, y: sy }); }
    if (v.ret === 'qd' && !noRet) qds.push({ i: v.i, from: [v.retX, retTop(v)], to: [v.x + v.w - 34, v.y + 10] });
  }
  const ret = p => PM.row0 + p * PM.rowGap, out = p => ret(p) + PM.retToOut;
  const branch = P > 1;
  const joinAt = (pt, end) => (end ? elbows : tees).push(pt);
  // Gravity (no pump; OakBarn Brewery, 2026-12-24: "Gravity fill as an Option"): one Outlet row the vessels drain into, down to the Gravity
  // outlet (the Fermentor outlet's valve place on it when picked), and one Return row (the Tap Water Supply on its left when picked)
  if (!P) {
    const r = PM.row0, o = r + PM.retToOut, x0 = vs[0].outX, dropX = vs[V - 1].retX + 120, tx = vs[0].outX - 130;
    for (const v of vs) { pipes.push([v.outX, bottom, v.outX, o]); if (!noRet) pipes.push([v.retX, retTop(v), v.retX, r]); tees.push({ x: v.outX, y: o });
      spots.push({ vessel: v.i, pump: 0, side: 'out', x: v.outX, y: r - 32 }); if (!noRet) spots.push({ vessel: v.i, pump: 0, side: 'in', x: v.retX, y: r - 32 }); }      // a valve place on each line (2026-12-26)
    pipes.push([x0, o, dropX, o], [dropX, o, dropX, o + 110]); elbows.push({ x: x0, y: o }, { x: dropX, y: o }); tees.shift();
    if (!noRet) { pipes.push([tap ? tx : vs[0].retX, r, vs[V - 1].retX, r]);
      vs.forEach((v, i) => (i === V - 1 || (i === 0 && !tap) ? elbows : tees).push({ x: v.retX, y: r })); }
    if (tap) spots.push({ vessel: -1, pump: -1, side: 'tap', x: tx + 60, y: r });
    if (fermenter) spots.push({ vessel: -1, pump: -1, side: 'fermenter', x: dropX, y: o + 55 });
    return { vessels: vs, pumps: pm, pipes, tees, elbows, spots, qds, w: Math.max(lastX + 100, dropX + 120), h: o + 210, V, P, gravity: true, dropX, dropY: o + 110,
      ...(tap ? { tapEnd: { x: tx, y: r } } : {}), ...(fermenter ? { fermEnd: { x: dropX, y: o + 110 } } : {}) };
  }
  if ((V === 3 || V === 2) && P === 1) return sharedLayout1(vs, { fermenter, tap, own, opts: mfOptsClean(opts), pipes, tees, elbows, spots, qds });
  if (V === 1 && P === 1) return sharedLayout11(vs, { fermenter, tap, own, opts: mfOptsClean(opts), pipes, tees, elbows, spots, qds });
  if (V === 2 && P === 2) return sharedLayout22(vs, { fermenter, tap, own, opts: mfOptsClean(opts), pipes, tees, elbows, spots, qds });
  if (V === 3 && P === 3) return sharedLayout3(vs, { fermenter, tap, own, opts: mfOptsClean(opts), pipes, tees, elbows, spots, qds });
  if (V === 3 && P === 2) return sharedLayout(vs, { fermenter, tap, returns, own, opts: mfOptsClean(opts), sparge: (v, top) => { const sx = v.x + v.w + 18, sy = v.y + 24;
    pipes.push([v.retX, top, sx, top], [sx, top, sx, sy], [sx, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: top }, { x: sx, y: top }, { x: sx, y: sy }); }, pipes, tees, elbows, spots, qds });
  for (const v of vs) {
    // each line goes down to its last pump's row (straight onto it with one pump, onto its last branch with more)
    pipes.push([v.outX, bottom, v.outX, branch ? out(P - 1) - PM.drop : out(0)], [v.retX, retTop(v), v.retX, branch ? ret(P - 1) - PM.drop : ret(0)]);
    for (let p = 0; p < P; p++) {
      const last = p === P - 1;
      for (const [side, x, row] of [['in', v.retX, ret(p)], ['out', v.outX, out(p)]]) {
        if (!branch) { if (!p) spots.push({ vessel: v.i, pump: 0, side, x, y: ret(0) - 32 }); continue; }      // one pump: a valve place on each line, above the rows (2026-12-26)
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
    right = Math.max(right, riserX + (fermenter && p === P - 1 ? 290 : 80));
    const xsO = [...vs.map(sx), dropX].sort((a, b) => a - b);
    pipes.push([xsO[0], o, xsO[xsO.length - 1], o]);
    xsO.forEach((x, i) => (i === 0 || i === xsO.length - 1 ? elbows : tees).push({ x, y: o }));
    const tapHere = tap && p === 0, tx = vs[0].outX - 130;
    pipes.push([tapHere ? tx : rx(vs[0]), r, riserX, r]);
    for (const v of vs) (v.i === 0 && !tapHere ? elbows : tees).push({ x: rx(v), y: r });
    if (tapHere) { spots.push({ vessel: -1, pump: 0, side: 'tap', x: tx + 60, y: r }); tapEnd = { x: tx, y: r }; }
    elbows.push({ x: riserX, y: r }, { x: riserX, y: py - 20 });
    pipes.push([dropX, o, dropX, o + 60], [riserX, r, riserX, py - 20], [riserX, py - 20, dropX + 70, py - 20]);
    pm.push({ p, x: px, y: py, hoses: [[dropX, o + 60, px + 26, py], [px, py - 26, dropX + 70, py - 20]] });
    // the Fermentor outlet on the last pump: a Tee on the riser, a pipe, a valve place and an Elbow turned down
    if (fermenter && p === P - 1) {
      const fy = o + 20, fx = riserX + 200;
      tees.push({ x: riserX, y: fy }); pipes.push([riserX, fy, fx, fy], [fx, fy, fx, fy + 30]); elbows.push({ x: fx, y: fy });
      spots.push({ vessel: -1, pump: p, side: 'fermenter', x: riserX + 100, y: fy }); fermEnd = { x: fx, y: fy + 30 };
    }
  }
  const W = Math.max(lastX + 100, right), H = P ? out(P - 1) + 210 : bottom + 70;
  return { vessels: vs, pumps: pm, pipes, tees, elbows, spots, qds, w: W, h: H, V, P, ...(tapEnd ? { tapEnd } : {}), ...(fermEnd ? { fermEnd } : {}) };
}

// the 3 vessel 2 pump Manifold's choices (OakBarn Brewery, 2026-12-27, his markup of it): Fly or Batch Sparge (the upper pipe's valve and
// the lower pipe's, between Pump 1's drop and the second vessel's Outlet, are "Required to Fly Sparge"); a valve on each vessel line even where the vessel has its own ("These valves optional as there are valves on
// the vessels"); a valve on the Tap Water ("Tap water can rely on Hose Bib"); the Flow Meter places ("Optional Flow meter")
// (Fly Sparge is asked on its own page, "Do you ever Fly Sparge?"; it is here so the build reads one set of choices)
export const MF_OPTS = [['fly', 'Fly Sparge', 'Fly Sparge: a valve in the upper pipe and one in the lower pipe, so Pump 1 sends hot water to the Sparge Arm while Pump 2 sends wort to the Boil Kettle. No: Batch Sparge, no valves there.'],
  ['vvalves', 'A valve on every vessel line', 'Each vessel line gets a valve on the Manifold too. Unticked: a vessel that has its own valve there uses it, and the Manifold adds none.'],
  ['tapValve', 'A valve on the Tap Water', 'A valve on the Tap Water line, so Skynet can fill a vessel. Unticked: you open and close the Hose Bib by hand.'],
  ['flow', 'Flow Meter places', 'Room for Flow Meters in the upper pipe: after the first vessel\'s Return (with the Tap Water and a Sparge Arm: right after Pump 1\'s riser, so it reads the tap fill and the fly sparge), and with 2 pumps, one on Pump 2\'s line into the last vessel\'s Return and the Fermentor outlet.']];
// pushing the wort left in a 2 vessel Manifold into the Boil Kettle (Rule 17.32; OakBarn Brewery, 2026-12-29, his OK of the picture: "Tap water
// to the 1. Spot looks good"; "Optional ticks, but all three could be selected"): Tap Water or hot water from another pot in at the far end
// of the wort pipe, before the pump, and a drain at the lowest point. The drain on a 3 vessel Manifold too ("And the optional drain on a
// Three Vessel as well, I have one"), where it is for cleaning ("On a 3 vessel with the HLT, the Drain is for cleaning")
MF_OPTS.push(['pushTap', 'Tap Water before the pump', 'Tap Water in at the far end of the wort pipe, before the pump, with a valve and a check valve, so Skynet can push the wort left in the Manifold into the Boil Kettle.'],
  ['pushPot', 'Hot water from another pot', 'A hose from another pot with its own pump (like a DigiBoil) in at the far end of the wort pipe, before the pump, with a valve, to push the wort left in the Manifold into the Boil Kettle.'],
  ['drain', 'A drain at the lowest point', 'A drain valve where the Manifold is lowest. With 2 vessels: the wort left in the pipe and the pump runs out into a pitcher you pour into the Boil Kettle. With an HLT: for cleaning.']);
export const MF_OPTS_START = { fly: true, vvalves: false, tapValve: true, flow: false, pushTap: false, pushPot: false, drain: false };
// which ticks a Manifold shows: the two push ones only with 2 vessels (no HLT to push with), the drain with 2 or 3 vessels and a pump
export const mfOptShown = (k, plan = {}) => ['pushTap', 'pushPot'].includes(k) ? +plan.vessels === 2 && +plan.pumps >= 1 : k === 'drain' ? +plan.vessels >= 2 && +plan.pumps >= 1 : true;
// the push and drain parts drawn on a picture (pushParts): a line down (or to the side) from a fitting, its valve place, and an open end
// with its words; kind = the tick (pushTap, pushPot, drain)
const PUSH_WORDS = { pushTap: 'Tap Water', pushPot: 'Hot water', drain: 'Drain' };
function pushStub(L, kind, [x1, y1], [x2, y2], under = false) {
  L.pipes.push([x1, y1, x2, y2]); L.spots.push({ vessel: -1, pump: 0, side: kind, x: (x1 + x2) / 2, y: (y1 + y2) / 2 });
  (L.ends ||= []).push({ x: x2, y: y2, kind, words: PUSH_WORDS[kind], down: x1 === x2 || under, left: x2 < x1 });
}
// a vertical line at x from y0 down: each tick ticked gets a Tee on it and a short line to its side (dx: + right, - left), STUB_STEP apart
const STUB_STEP = 34;
function lineStubs(L, kinds, x, y0, dx) { kinds.forEach((k, n) => { const y = y0 + n * STUB_STEP; L.tees.push({ x, y }); pushStub(L, k, [x, y], [x + dx, y]); }); }
export const mfOptsClean = o => Object.fromEntries(MF_OPTS.map(([k]) => [k, o && typeof o[k] === 'boolean' ? o[k] : MF_OPTS_START[k]]));

// the Skynet Manifold for 3 vessels and 2 pumps, as the Panel builds it (premadeShared; OakBarn Brewery, 2026-12-26, his simpler drawing;
// 2026-12-27 his markup): the vessels over their own columns, PM_SH (a Flow Meter's room) apart; one upper and one lower pipe; each pump
// draws from the lower pipe through its Inlet valve and pushes up its riser through its Outlet valve into the upper pipe; the Tap Water on
// Pump 1's riser, the Fermentor outlet on Pump 2's. The Sparge Arm's line runs straight down to the upper pipe. No Fermentor outlet: the
// last vessel's Tangential Inlet is a Quick Disconnect hose from the upper pipe, so it can go to a fermentor
export const PM_SH = 110;
function sharedLayout(vs0, { fermenter, tap, own = [], opts = MF_OPTS_START, pipes, tees, elbows, spots, qds }) {
  const C = PM_SH, x0 = 40 + (tap ? 240 : 0), X = k => x0 + k * C;
  const col = { r1: X(0), ao: X(1), ar: X(2), d1: X(2), sl: X(3), bo: X(4), br: X(5), d2: X(5), su: X(6), co: X(7), cr: X(8), r2: X(opts.flow ? 10 : 9) };      // a Flow Meter right of C in: Pump 2's riser one column on
  const vx = [[col.ao, col.ar], [col.bo, col.br], [col.co, col.cr]];
  // a Sparge Arm's vessel sits just left of its line, so the line goes straight up its side
  const vs = vs0.map((v, i) => { const cx = v.ret === 'sparge' ? vx[i][1] - 18 - PM.vw / 2 : (vx[i][0] + vx[i][1]) / 2; return { ...v, cx, x: cx - PM.vw / 2, outX: vx[i][0], retX: vx[i][1] }; });
  const bottom = PM.vtop + PM.vh, yR = bottom + 120, yO = yR + 90, yB = yR + 230, pumps = [], marks = [], flows = [];
  qds.length = 0; pipes.length = 0; elbows.length = 0; tees.length = 0;
  for (const v of vs) {
    const top = v.ret === 'tangential' ? bottom : bottom + 16, qdTang = v.i === 2 && v.ret === 'tangential' && !fermenter;
    if (v.ret === 'sparge') { const sy = v.y + 24; pipes.push([v.retX, yR, v.retX, sy], [v.retX, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: sy }); }
    else if (v.ret === 'qd' || qdTang) qds.push({ i: v.i, from: [v.retX, yR - 60], to: qdTang ? [v.retX, bottom + 28] : [v.x + v.w - 34, v.y + 10], up: qdTang });
    if (v.ret !== 'sparge') pipes.push([v.retX, v.ret === 'qd' || qdTang ? yR - 60 : top, v.retX, yR]);
    pipes.push([v.outX, bottom, v.outX, yO]);
    // a line whose vessel has its own valve there gets none here (the vessel's valve is used), unless every vessel line gets one
    const sy = v.ret === 'sparge' ? v.y + 70 : qdTang ? bottom + 14 : bottom + 30;
    if (own[v.i]?.out) marks.push({ x: v.outX, y: bottom + 30 }); if (own[v.i]?.in && v.ret !== 'qd') marks.push({ x: v.retX, y: sy });
    if (!own[v.i]?.out || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'out', col: v.i, x: v.outX, y: yR - 40 });
    if (!own[v.i]?.in || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'in', col: v.i, x: v.retX, y: yR - 40 });
  }
  pipes.push([col.r1, yR, col.r2, yR], [col.ao, yO, col.co, yO], [col.d1, yO, col.d1, yO + 70], [col.d2, yO, col.d2, yO + 70], [col.r1, yR, col.r1, yB], [col.r2, yR, col.r2, yB]);
  elbows.push({ x: col.r1, y: yR }, { x: col.r2, y: yR }, { x: col.ao, y: yO }, { x: col.co, y: yO }, { x: col.r1, y: yB }, { x: col.r2, y: yB });
  tees.push(...[col.ar, col.br, col.cr].map(x => ({ x, y: yR })), ...[col.d1, col.bo, col.d2].map(x => ({ x, y: yO })));
  if (opts.fly) spots.push({ vessel: -1, pump: -1, side: 'split', row: 'in', x: col.su, y: yR });
  if (opts.fly) spots.push({ vessel: -1, pump: -1, side: 'split', row: 'out', x: col.sl, y: yO });
  spots.push({ vessel: -1, pump: 0, side: 'pumpIn', x: col.d1, y: yO + 40 }, { vessel: -1, pump: 1, side: 'pumpIn', x: col.d2, y: yO + 40 },
    { vessel: -1, pump: 0, side: 'pump', x: col.r1, y: yR + 130 }, { vessel: -1, pump: 1, side: 'pump', x: col.r2, y: yR + 130 });
  // the first on the shared pipe after Pump 1's riser when the Tap Water is on it and the second vessel has the Sparge Arm: one meter reads the
  // tap fill and the fly sparge (OakBarn Brewery, 2026-12-28: "would this not be a better placement ... Tap to HLT"); else before the Sparge Arm.
  // The second on Pump 2's line into the last vessel's Return (2026-12-27: "measure best for a fly sparge")
  if (opts.flow) flows.push({ x: tap && vs[1]?.ret === 'sparge' ? X(0.5) : X(3.5), y: yR }, { x: X(8.5), y: yR });
  let tapEnd = null, fermEnd = null;
  if (tap) { const y = yR + 45; tees.push({ x: col.r1, y }); pipes.push([col.r1 - 120, y, col.r1, y]); if (opts.tapValve) spots.push({ vessel: -1, pump: 0, side: 'tap', x: col.r1 - 60, y }); tapEnd = { x: col.r1 - 120, y }; }
  // the Fermentor outlet on the upper pipe between the Fly Sparge valve and the last vessel's Return, past the second Flow Meter, with its
  // valve (OakBarn Brewery, 2026-12-28, his picture; "It has to have a valve")
  if (fermenter) { const fx = (col.co + col.cr) / 2; tees.push({ x: fx, y: yR }); pipes.push([fx, yR, fx, yR + 110]); spots.push({ vessel: -1, pump: 1, side: 'fermenter', x: fx, y: yR + 55 }); fermEnd = { x: fx, y: yR + 110 }; }
  for (const [p, d, r] of [[0, col.d1, col.r1], [1, col.d2, col.r2]]) { const px = p ? d + 80 : d - 80, py = yB + 30;
    pumps.push({ p, x: px, y: py, hoses: [[d, yO + 70, px + (p ? -26 : 26), py], [px, py - 26, r, yB]] }); }
  const ends = [];      // the drain (for cleaning) at the lower pipe's left end (its right end has the Fermentor outlet over it)
  if (opts.drain) { const k = elbows.findIndex(e => e.x === col.ao && e.y === yO); if (k >= 0) elbows.splice(k, 1); tees.push({ x: col.ao, y: yO }); pushStub({ pipes, spots, tees, ends }, 'drain', [col.ao, yO], [col.ao, yO + 70]); }
  const W = Math.max(col.r2 + 60, vs[2].x + PM.vw + 40), H = yB + 110;
  return { vessels: vs, pumps, pipes, tees, elbows, spots, qds, marks, flows, ends, w: W, h: H, V: 3, P: 2, shared: true, opts, ...(tapEnd ? { tapEnd } : {}), ...(fermEnd ? { fermEnd } : {}) };
}

// the Skynet Manifold for 3 vessels and 1 pump (OakBarn Brewery, 2026-12-27, his drawing): the upper pipe takes every vessel's Return, the
// lower pipe every vessel's Outlet, no valve in either; Pump 1 draws from the lower pipe (no Inlet valve) and pushes up the left riser
// through its Outlet valve (the Tap Water on the riser); one Flow Meter place right after the riser, so it reads every transfer and the
// Tap Water fill; the Fermentor outlet at the right end of the upper pipe. One transfer at a time: no Fly Sparge with one pump
export const PM1_COLS = { r1: 0, f1: 0.5, ao: 1, ar: 2, d1: 2, bo: 4, br: 5, co: 7, cr: 8, re: 9 };
// 2 vessels and 1 pump (OakBarn Brewery, 2026-12-27, his drawing): the same, with the Fermentor outlet straight on from the right end of the
// upper pipe (its valve, then the Tab Link), no drop
export const PM1_COLS2 = { r1: 0, f1: 0.5, ao: 1, ar: 2, d1: 2, bo: 4, br: 5, fv: 6, re: 6.7 };
// the counts with a Skynet Manifold of his drawings (3 vessels with 1, 2 or 3 pumps; 2 vessels with 1 or 2 pumps; 1 vessel with 1 pump)
export const mfShared = (vessels, pumps) => (+vessels === 3 && [1, 2, 3].includes(+pumps)) || (+vessels === 2 && [1, 2].includes(+pumps)) || (+vessels === 1 && +pumps === 1);
function sharedLayout1(vs0, { fermenter, tap, own = [], opts = MF_OPTS_START, pipes, tees, elbows, spots, qds }) {
  const two = vs0.length === 2, C = PM_SH, x0 = 40 + (tap ? 240 : 0), col = Object.fromEntries(Object.entries(two ? PM1_COLS2 : PM1_COLS).map(([k, v]) => [k, x0 + v * C]));
  const vx = [[col.ao, col.ar], [col.bo, col.br], [col.co, col.cr]], last = vs0.length - 1;
  const vs = vs0.map((v, i) => { const cx = v.ret === 'sparge' ? vx[i][1] - 18 - PM.vw / 2 : (vx[i][0] + vx[i][1]) / 2; return { ...v, cx, x: cx - PM.vw / 2, outX: vx[i][0], retX: vx[i][1] }; });
  const bottom = PM.vtop + PM.vh, yR = bottom + 120, yO = yR + 90, yB = yR + 200 + (two && (opts.pushTap || opts.pushPot) ? 60 : 0), pumps = [], marks = [], flows = [];
  qds.length = 0; pipes.length = 0; elbows.length = 0; tees.length = 0;
  for (const v of vs) {
    const top = v.ret === 'tangential' ? bottom : bottom + 16, qdTang = v.i === last && v.ret === 'tangential' && !fermenter;
    if (v.ret === 'sparge') { const sy = v.y + 24; pipes.push([v.retX, yR, v.retX, sy], [v.retX, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: sy }); }
    else if (v.ret === 'qd' || qdTang) qds.push({ i: v.i, from: [v.retX, yR - 60], to: qdTang ? [v.retX, bottom + 28] : [v.x + v.w - 34, v.y + 10], up: qdTang });
    if (v.ret !== 'sparge') pipes.push([v.retX, v.ret === 'qd' || qdTang ? yR - 60 : top, v.retX, yR]);
    pipes.push([v.outX, bottom, v.outX, yO]);
    const sy = v.ret === 'sparge' ? v.y + 70 : qdTang ? bottom + 14 : bottom + 30;
    if (own[v.i]?.out) marks.push({ x: v.outX, y: bottom + 30 }); if (own[v.i]?.in && v.ret !== 'qd') marks.push({ x: v.retX, y: sy });
    if (!own[v.i]?.out || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'out', col: v.i, x: v.outX, y: yR - 40 });
    if (!own[v.i]?.in || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'in', col: v.i, x: v.retX, y: yR - 40 });
  }
  const lastR = two ? col.br : col.cr, lastO = two ? col.bo : col.co, right = fermenter && !two ? col.re : lastR;
  pipes.push([col.r1, yR, right, yR], [col.ao, yO, lastO, yO], [col.d1, yO, col.d1, yO + 50], [col.r1, yR, col.r1, yB]);
  elbows.push({ x: col.r1, y: yR }, { x: col.ao, y: yO }, { x: lastO, y: yO }, { x: col.r1, y: yB }, ...(two && fermenter ? [] : [{ x: right, y: yR }]));
  tees.push(...[col.ar, ...(two ? [] : [col.br]), ...(fermenter ? [lastR] : [])].map(x => ({ x, y: yR })), ...[col.d1, ...(two ? [] : [col.bo])].map(x => ({ x, y: yO })));
  spots.push({ vessel: -1, pump: 0, side: 'pump', x: col.r1, y: yR + 120 });
  if (opts.flow) flows.push({ x: col.f1, y: yR });
  let tapEnd = null, fermEnd = null;
  if (tap) { const y = yR + 45; tees.push({ x: col.r1, y }); pipes.push([col.r1 - 120, y, col.r1, y]); if (opts.tapValve) spots.push({ vessel: -1, pump: 0, side: 'tap', x: col.r1 - 60, y }); tapEnd = { x: col.r1 - 120, y }; }
  if (fermenter && two) { pipes.push([col.br, yR, col.re, yR]); spots.push({ vessel: -1, pump: 0, side: 'fermenter', x: col.fv, y: yR }); fermEnd = { x: col.re, y: yR }; }
  else if (fermenter) { const y = yR + 45, fx = col.re - 100; pipes.push([col.re, yR, col.re, y], [fx, y, col.re, y], [fx, y, fx, y + 30]); elbows.push({ x: col.re, y }, { x: fx, y }); spots.push({ vessel: -1, pump: 0, side: 'fermenter', x: col.re - 50, y }); fermEnd = { x: fx, y: y + 30 }; }
  { const px = col.d1 - 80, py = yB + 30; pumps.push({ p: 0, x: px, y: py, hoses: [[col.d1, yO + 50, px + 26, py], [px, py - 26, col.r1, yB]] }); }
  // the push (2 vessels): in at the far end of the wort pipe, under the first vessel's Outlet, before the pump; the drain at its other end
  const L = { pipes, spots, tees, ends: [] }, pk = two ? ['pushTap', 'pushPot'].filter(k => opts[k]) : [], toTee = (x, y) => { const k = elbows.findIndex(e => e.x === x && e.y === y); if (k >= 0) elbows.splice(k, 1); tees.push({ x, y }); };
  if (pk.length) { toTee(col.ao, yO); pushStub(L, pk[0], [col.ao, yO], [col.ao, yO + 120]); if (pk[1]) { tees.push({ x: col.ao, y: yO + 22 }); pushStub(L, pk[1], [col.ao, yO + 22], [col.ao + 62, yO + 22], true); } }
  if (opts.drain) { toTee(lastO, yO); pushStub(L, 'drain', [lastO, yO], [lastO, yO + 70]); }
  const W = Math.max((two && fermenter ? col.re : right) + 60, vs[last].x + PM.vw + 40, vs[last].retX + 100), H = yB + 110;
  return { vessels: vs, pumps, pipes, tees, elbows, spots, qds, marks, flows, ends: L.ends, w: W, h: H, V: vs.length, P: 1, shared: true, opts, ...(tapEnd ? { tapEnd } : {}), ...(fermEnd ? { fermEnd } : {}) };
}

// the Skynet Manifold for 3 vessels and 3 pumps (OakBarn Brewery, 2026-12-27, his drawing; "OK Move it"): no lower pipe, each vessel's
// Outlet goes down to its own pump (the first vessel to Pump 1 ...), a valve on each pump's outlet, none on the inlets. One upper pipe,
// left to right: Pump 1's riser (the Tap Water on it), the first vessel's Return, valve A, the second vessel's Return (its Sparge Arm), valve B,
// Pump 2's riser, the third vessel's Return, Pump 3's riser (the Fermentor outlet on it). A open and B shut: Pump 1 to the Sparge Arm while
// Pump 2 sends wort to the third vessel (a fly sparge); B open and A shut: the second vessel recirculates. B sits left of Pump 2's riser
// (moved there from his drawing so the two pumps' flows can't meet); C, the third vessel's isolation, right of Pump 2's riser (OakBarn
// Brewery: "I would add the extra Brew Kettle Isolation so the Mash Tun could be cleaning while whirlpooling"). PM_SH3_COL: its columns, a little closer so it fits the window
export const PM_SH3_COL = 100;
export const PM3_COLS = { r1: 0, ao: 1, ar: 2, A: 2.75, f1: 3.4, bo: 4, br: 5, B: 5.5, p2: 6, C: 6.6, f2: 7.4, co: 8, cr: 9, r3: 10 };
function sharedLayout3(vs0, { fermenter, tap, own = [], opts = MF_OPTS_START, pipes, tees, elbows, spots, qds }) {
  const C = PM_SH3_COL, x0 = 40 + (tap ? 240 : 0), col = Object.fromEntries(Object.entries(PM3_COLS).map(([k, v]) => [k, x0 + v * C]));
  const vx = [[col.ao, col.ar], [col.bo, col.br], [col.co, col.cr]];
  const vs = vs0.map((v, i) => { const cx = v.ret === 'sparge' ? vx[i][1] - 18 - PM.vw / 2 : (vx[i][0] + vx[i][1]) / 2; return { ...v, cx, x: cx - PM.vw / 2, outX: vx[i][0], retX: vx[i][1] }; });
  const bottom = PM.vtop + PM.vh, yR = bottom + 120, yO = yR + 120, yB = yR + 230, pumps = [], marks = [], flows = [];
  qds.length = 0; pipes.length = 0; elbows.length = 0; tees.length = 0;
  for (const v of vs) {
    const top = v.ret === 'tangential' ? bottom : bottom + 16, qdTang = v.i === 2 && v.ret === 'tangential' && !fermenter;
    if (v.ret === 'sparge') { const sy = v.y + 24; pipes.push([v.retX, yR, v.retX, sy], [v.retX, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: sy }); }
    else if (v.ret === 'qd' || qdTang) qds.push({ i: v.i, from: [v.retX, yR - 60], to: qdTang ? [v.retX, bottom + 28] : [v.x + v.w - 34, v.y + 10], up: qdTang });
    if (v.ret !== 'sparge') pipes.push([v.retX, v.ret === 'qd' || qdTang ? yR - 60 : top, v.retX, yR]);
    pipes.push([v.outX, bottom, v.outX, yO]); elbows.push({ x: v.outX, y: yO });
    const sy = v.ret === 'sparge' ? v.y + 70 : qdTang ? bottom + 14 : bottom + 30;
    if (own[v.i]?.out) marks.push({ x: v.outX, y: bottom + 30 }); if (own[v.i]?.in && v.ret !== 'qd') marks.push({ x: v.retX, y: sy });
    if (!own[v.i]?.out || opts.vvalves) spots.push({ vessel: v.i, pump: v.i, side: 'out', col: v.i, x: v.outX, y: yR - 40 });
    if (!own[v.i]?.in || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'in', col: v.i, x: v.retX, y: yR - 40 });
  }
  pipes.push([col.r1, yR, col.r3, yR], [col.r1, yR, col.r1, yB], [col.p2, yR, col.p2, yB], [col.r3, yR, col.r3, yB]);
  elbows.push({ x: col.r1, y: yR }, { x: col.r3, y: yR }, { x: col.r1, y: yB }, { x: col.p2, y: yB }, { x: col.r3, y: yB });
  tees.push(...[col.ar, col.br, col.cr, col.p2].map(x => ({ x, y: yR })));
  spots.push({ vessel: -1, pump: -1, side: 'split', row: 'a', x: col.A, y: yR }, { vessel: -1, pump: -1, side: 'split', row: 'b', x: col.B, y: yR }, { vessel: -1, pump: -1, side: 'split', row: 'c', x: col.C, y: yR },
    ...[col.r1, col.p2, col.r3].map((x, p) => ({ vessel: -1, pump: p, side: 'pump', x, y: yR + 130 })));
  if (opts.flow) flows.push({ x: tap && vs[1]?.ret === 'sparge' ? (col.r1 + col.ao) / 2 : col.f1, y: yR }, { x: col.f2, y: yR });      // the shared pipe (2026-12-28)
  let tapEnd = null, fermEnd = null;
  if (tap) { const y = yR + 45; tees.push({ x: col.r1, y }); pipes.push([col.r1 - 120, y, col.r1, y]); if (opts.tapValve) spots.push({ vessel: -1, pump: 0, side: 'tap', x: col.r1 - 60, y }); tapEnd = { x: col.r1 - 120, y }; }
  if (fermenter) { const y = yR + 45, fx = col.r3 - 100; tees.push({ x: col.r3, y }); pipes.push([fx, y, col.r3, y], [fx, y, fx, y + 30]); elbows.push({ x: fx, y }); spots.push({ vessel: -1, pump: 2, side: 'fermenter', x: col.r3 - 50, y }); fermEnd = { x: fx, y: y + 30 }; }
  // each pump beside its vessel's Outlet line: its Inlet hose from the line's end, its Outlet hose to its riser
  for (const [p, o, r] of [[0, col.ao, col.r1], [1, col.bo, col.p2], [2, col.co, col.r3]]) { const left = r < o, px = o + (left ? -60 : 60), py = yB + 30;      // on its riser's side of the line: its two hoses never cross
    pumps.push({ p, x: px, y: py, hoses: [[o, yO, px + (left ? 26 : -26), py], [px, py - 26, r, yB]] }); }
  const ends = [];      // the drain (for cleaning) off the second vessel's Outlet line, on the side away from its pump
  if (opts.drain) lineStubs({ pipes, spots, tees, ends }, ['drain'], col.bo, yR + 70, -70);
  const W = Math.max(col.r3 + 60, vs[2].x + PM.vw + 40), H = yB + 110;
  return { vessels: vs, pumps, pipes, tees, elbows, spots, qds, marks, flows, ends, w: W, h: H, V: 3, P: 3, shared: true, opts, ...(tapEnd ? { tapEnd } : {}), ...(fermEnd ? { fermEnd } : {}) };
}

// the Skynet Manifold for 2 vessels and 2 pumps (OakBarn Brewery, 2026-12-27, his drawing; "Move it"): as the 3 pump one, each vessel's
// Outlet down to its own pump, a valve on each pump's outlet; one upper pipe, left to right: Pump 1's riser (the Tap Water on it), a Flow
// Meter place, the first vessel's Return, the Fermentor outlet (moved there from the right end, so the wort never runs through the stretch
// the Mash Tun's cleaning used), valve A, the second vessel's Return (its Sparge Arm), Pump 2's riser. A shut: Pump 1 whirlpools the
// kettle while Pump 2 recirculates or cleans the Mash Tun. PM22_FERM_SEG: the stretch the Fermentor outlet is on (0: Pump 1's side of A)
export const PM22_COLS = { r1: 0, f1: 0.45, ao: 1, ar: 2, fl: 2.6, A: 3.35, bo: 4.1, br: 5.1, p2: 5.9 };
export const PM22_FERM_SEG = 0;
function sharedLayout22(vs0, { fermenter, tap, own = [], opts = MF_OPTS_START, pipes, tees, elbows, spots, qds }) {
  const C = PM_SH3_COL, x0 = 40 + (tap ? 240 : 0), col = Object.fromEntries(Object.entries(PM22_COLS).map(([k, v]) => [k, x0 + v * C]));
  const vx = [[col.ao, col.ar], [col.bo, col.br]];
  const vs = vs0.map((v, i) => { const cx = v.ret === 'sparge' ? vx[i][1] - 18 - PM.vw / 2 : (vx[i][0] + vx[i][1]) / 2; return { ...v, cx, x: cx - PM.vw / 2, outX: vx[i][0], retX: vx[i][1] }; });
  const bottom = PM.vtop + PM.vh, yR = bottom + 120, yO = yR + 120, yB = yR + 230, pumps = [], marks = [], flows = [];
  qds.length = 0; pipes.length = 0; elbows.length = 0; tees.length = 0;
  for (const v of vs) {
    const top = v.ret === 'tangential' ? bottom : bottom + 16;
    if (v.ret === 'sparge') { const sy = v.y + 24; pipes.push([v.retX, yR, v.retX, sy], [v.retX, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: sy }); }
    else if (v.ret === 'qd') qds.push({ i: v.i, from: [v.retX, yR - 60], to: [v.x + v.w - 34, v.y + 10] });
    if (v.ret !== 'sparge') pipes.push([v.retX, v.ret === 'qd' ? yR - 60 : top, v.retX, yR]);
    pipes.push([v.outX, bottom, v.outX, yO]); elbows.push({ x: v.outX, y: yO });
    const sy = v.ret === 'sparge' ? v.y + 70 : bottom + 30;
    if (own[v.i]?.out) marks.push({ x: v.outX, y: bottom + 30 }); if (own[v.i]?.in && v.ret !== 'qd') marks.push({ x: v.retX, y: sy });
    if (!own[v.i]?.out || opts.vvalves) spots.push({ vessel: v.i, pump: v.i, side: 'out', col: v.i, x: v.outX, y: yR - 40 });
    if (!own[v.i]?.in || opts.vvalves) spots.push({ vessel: v.i, pump: 0, side: 'in', col: v.i, x: v.retX, y: yR - 40 });
  }
  pipes.push([col.r1, yR, col.p2, yR], [col.r1, yR, col.r1, yB], [col.p2, yR, col.p2, yB]);
  elbows.push({ x: col.r1, y: yR }, { x: col.p2, y: yR }, { x: col.r1, y: yB }, { x: col.p2, y: yB });
  tees.push(...[col.ar, col.br].map(x => ({ x, y: yR })));
  spots.push({ vessel: -1, pump: -1, side: 'split', row: 'a', x: col.A, y: yR }, ...[col.r1, col.p2].map((x, p) => ({ vessel: -1, pump: p, side: 'pump', x, y: yR + 130 })));
  if (opts.flow) flows.push({ x: col.f1, y: yR });
  let tapEnd = null, fermEnd = null;
  if (tap) { const y = yR + 45; tees.push({ x: col.r1, y }); pipes.push([col.r1 - 120, y, col.r1, y]); if (opts.tapValve) spots.push({ vessel: -1, pump: 0, side: 'tap', x: col.r1 - 60, y }); tapEnd = { x: col.r1 - 120, y }; }
  if (fermenter) { tees.push({ x: col.fl, y: yR }); pipes.push([col.fl, yR, col.fl, yR + 110]); spots.push({ vessel: -1, pump: 0, side: 'fermenter', x: col.fl, y: yR + 55 }); fermEnd = { x: col.fl, y: yR + 110 }; }
  for (const [p, o, r] of [[0, col.ao, col.r1], [1, col.bo, col.p2]]) { const left = r < o, px = o + (left ? -60 : 60), py = yB + 30;      // on its riser's side of the line: its two hoses never cross
    pumps.push({ p, x: px, y: py, hoses: [[o, yO, px + (left ? 26 : -26), py], [px, py - 26, r, yB]] }); }
  // the push and the drain off the first vessel's Outlet line, before its pump, on the side away from the pump
  const ends = []; lineStubs({ pipes, spots, tees, ends }, ['pushTap', 'pushPot', 'drain'].filter(k => opts[k]), col.ao, yR + 30, 70);
  const W = Math.max(col.p2 + 60, vs[1].x + PM.vw + 40, vs[1].retX + 100), H = yB + 110;
  return { vessels: vs, pumps, pipes, tees, elbows, spots, qds, marks, flows, ends, w: W, h: H, V: 2, P: 2, shared: true, opts, ...(tapEnd ? { tapEnd } : {}), ...(fermEnd ? { fermEnd } : {}) };
}

// the Skynet Manifold for 1 vessel and 1 pump (OakBarn Brewery, 2026-12-27, his drawing): the vessel's Outlet down to Pump 1 by hose, no
// valve on it (the vessel's own valve, when it has one); Pump 1 up the left riser through its Outlet valve (the Tap Water on it), a Flow
// Meter place, the vessel's Return, then the Fermentor outlet straight on (its valve, then the Tab Link). Fill, recirculate or whirlpool,
// and to the Fermentor; nothing vessel to vessel
// No Tangential Inlet (OakBarn Brewery, 2026-12-27, his drawing "If no Tangential"): the upper pipe ends on an Elbow and a hose goes from it
// over the rim into the top, no valve; no Fermentor leg (PM11_QD_FERM_LEG): to the Fermentor, that hose is moved (the Fermentor check asks)
export const PM11_COLS = { r1: 0, f1: 0.45, ao: 1, ar: 2, fv: 2.7, re: 3.4 };
export const PM11_QD_FERM_LEG = false;
function sharedLayout11(vs0, { fermenter, tap, own = [], opts = MF_OPTS_START, pipes, tees, elbows, spots, qds }) {
  const C = PM_SH3_COL, x0 = 40 + (tap ? 240 : 0), col = Object.fromEntries(Object.entries(PM11_COLS).map(([k, v]) => [k, x0 + v * C]));
  const vs = vs0.map(v => { const cx = v.ret === 'sparge' ? col.ar - 18 - PM.vw / 2 : (col.ao + col.ar) / 2; return { ...v, cx, x: cx - PM.vw / 2, outX: col.ao, retX: col.ar }; });
  const bottom = PM.vtop + PM.vh, yR = bottom + 120, yO = yR + 120, yB = yR + 230, pumps = [], marks = [], flows = [];
  qds.length = 0; pipes.length = 0; elbows.length = 0; tees.length = 0;
  const v = vs[0], top = v.ret === 'tangential' ? bottom : bottom + 16, qdTang = v.ret === 'tangential' && !fermenter, qd = v.ret === 'qd';
  if (qd && !PM11_QD_FERM_LEG) fermenter = false;
  if (v.ret === 'sparge') { const sy = v.y + 24; pipes.push([v.retX, yR, v.retX, sy], [v.retX, sy, v.x + v.w - 8, sy]); elbows.push({ x: v.retX, y: sy }); }
  else if (qd) qds.push({ i: 0, from: [v.retX, yR], to: [v.x + v.w - 34, v.y + 10] });
  else if (qdTang) qds.push({ i: 0, from: [v.retX, yR - 60], to: qdTang ? [v.retX, bottom + 28] : [v.x + v.w - 34, v.y + 10], up: qdTang });
  if (v.ret !== 'sparge' && !qd) pipes.push([v.retX, qdTang ? yR - 60 : top, v.retX, yR]);
  pipes.push([v.outX, bottom, v.outX, yO]); elbows.push({ x: v.outX, y: yO });
  const sy = v.ret === 'sparge' ? v.y + 70 : qdTang ? bottom + 14 : bottom + 30;
  if (own[0]?.out) marks.push({ x: v.outX, y: bottom + 30 }); if (own[0]?.in && v.ret !== 'qd') marks.push({ x: v.retX, y: sy });
  if (!qd && (!own[0]?.in || opts.vvalves)) spots.push({ vessel: 0, pump: 0, side: 'in', col: 0, x: v.retX, y: yR - 40 });
  const right = fermenter ? col.re : col.ar;
  pipes.push([col.r1, yR, right, yR], [col.r1, yR, col.r1, yB]);
  elbows.push({ x: col.r1, y: yR }, { x: col.r1, y: yB }, ...(fermenter ? [] : [{ x: col.ar, y: yR }]));
  if (fermenter) { tees.push({ x: col.ar, y: yR }); spots.push({ vessel: -1, pump: 0, side: 'fermenter', x: col.fv, y: yR }); }
  spots.push({ vessel: -1, pump: 0, side: 'pump', x: col.r1, y: yR + 130 });
  if (opts.flow) flows.push({ x: col.f1, y: yR });
  let tapEnd = null;
  if (tap) { const y = yR + 45; tees.push({ x: col.r1, y }); pipes.push([col.r1 - 120, y, col.r1, y]); if (opts.tapValve) spots.push({ vessel: -1, pump: 0, side: 'tap', x: col.r1 - 60, y }); tapEnd = { x: col.r1 - 120, y }; }
  { const px = col.ao - 60, py = yB + 30; pumps.push({ p: 0, x: px, y: py, hoses: [[col.ao, yO, px + 26, py], [px, py - 26, col.r1, yB]] }); }
  const W = Math.max(right + 60, v.x + PM.vw + 40, v.retX + 100), H = yB + 110;
  return { vessels: vs, pumps, pipes, tees, elbows, spots, qds, marks, flows, w: W, h: H, V: 1, P: 1, shared: true, opts, ...(tapEnd ? { tapEnd } : {}), ...(fermenter ? { fermEnd: { x: col.re, y: yR } } : {}) };
}

// how many valve places (the branches with two or more pumps, and the Fermentor outlet)
export const valvePlaces = (vessels, pumps, o) => premadeLayout(vessels, pumps, o).spots.length;
// Pre-Made Manifolds are made for 1 to 3 vessels and 0 to 3 pumps (OakBarn Brewery, 2026-12-24: "1 vessel 2 vessel, 3 vessel (no more
// standard vessel after 3) and pumps (0,1,2,3 only)"); more: Draw my Own only. A Fermentor outlet (and the Tap Water Supply with it) is on
// a pump's outlet, so not with 0 pumps
export const PREMADE_MAX_VESSELS = 3, PREMADE_MAX_PUMPS = 3;
export const premadeFits = (vessels, pumps) => vessels >= 1 && vessels <= PREMADE_MAX_VESSELS && pumps >= 0 && pumps <= PREMADE_MAX_PUMPS;

// the valves answered put on the places, in order: the Fermentor outlet first (a Motorized one when there is one), then each pump's
// vessel Outlets, then its Returns, pump by pump, the Manual Valves first; a place with no valve stays open for one later
export function valvesOnPlaces(L, manual, motor) {
  let m = Math.max(0, Math.round(+manual || 0)), z = Math.max(0, Math.round(+motor || 0));
  const rank = s => s.side === 'fermenter' ? 0 : s.side === 'tap' ? 0.5 : s.side === 'out' ? 1 : 2;
  const order = [...L.spots].sort((a, b) => rank(a) - rank(b) || a.pump - b.pump || a.vessel - b.vessel);
  return order.map(s => {
    if (s.side === 'fermenter' || s.side === 'tap') return { ...s, valve: z > 0 ? (z--, 'motor') : m > 0 ? (m--, 'manual') : '' };
    return { ...s, valve: m > 0 ? (m--, 'manual') : z > 0 ? (z--, 'motor') : '' };
  });
}

// the picture: the vessels by their Label, the pipes, Tees and Elbows, each pump, each valve place (a dashed ring) or its valve
// Built the other way round (Boil Kettle, Mash Tun, HLT from the left), the build mirrors the whole Manifold (OakBarn Brewery, 2026-12-28:
// "Or The layout get flipped for the other Order"), so the picture is mirrored the same way: the Standard one drawn on the vessels taken
// right to left, then turned over, its words kept readable (OakBarn Brewery, 2026-12-29: "Previous screen and this do not match", "Hose
// bib on opposite side")
const STD_RANK = { hlt: 0, bkhlt: 0, mlt: 1, bk: 2 };
export const premadeMirrored = (uses = []) => { const r = uses.map(u => STD_RANK[u]); return r.length > 1 && r.every(x => x != null) && r.every((x, i) => !i || x < r[i - 1]); };
export function premadeSvg({ vessels, pumps, fermenter = false, fermQd = false, tap = false, labels = [], returns = [], own = [], uses = [], opts = {}, manual = 0, motor = 0, scale = 1, onePot = false }) {
  const mir = premadeMirrored(uses);
  if (mir) [labels, returns, own] = [labels, returns, own].map(x => [...x].reverse());
  const L = premadeLayout(vessels, pumps, { fermenter, tap, returns, own, opts, noRet: planNoRet({ onePot, pumps, tap }) }), sp = valvesOnPlaces(L, manual, motor);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const o = [];
  let W = L.w; const roomFor = (x, t, fs = 12) => { W = Math.max(W, Math.ceil(x + t.length * fs * 0.6 + 10)); };      // a label past the right edge widens the picture
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" width="${Math.round(L.w * scale)}" height="${Math.round(L.h * scale)}" font-family="Segoe UI, Arial, sans-serif">`);
  o.push(`<rect width="${L.w}" height="${L.h}" fill="#2b2b2b"/>`);
  for (const v of L.vessels) {
    o.push(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="10" fill="#9aa3ab" stroke="#d6dbe0" stroke-width="3"/>`);
    o.push(`<text x="${v.cx}" y="${v.y + v.h / 2 + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="#111">${esc(labels[v.i] || `Vessel ${v.i + 1}`)}</text>`);
    o.push(`<text x="${v.outX}" y="${v.y + v.h - 8}" text-anchor="middle" font-size="12" fill="#111">Out</text><text x="${v.x + v.w - 8}" y="${v.y + v.h - 8}" text-anchor="end" font-size="12" fill="#111">${v.ret === 'tangential' ? 'Tangential' : ''}</text>`);
  }
  for (const [x1, y1, x2, y2] of L.pipes) o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c9ced3" stroke-width="9" stroke-linecap="butt"/>`);
  for (const v of L.vessels) if (v.ret === 'sparge') roomFor(v.x + v.w + 26, 'Sparge Arm');
  for (const v of L.vessels) if (v.ret === 'sparge') o.push(`<text x="${v.x + v.w + 26}" y="${v.y + 14}" font-size="12" fill="#eee">Sparge Arm</text>`);
  for (const q of L.qds) { const [x1, y1] = q.from, [x2, y2] = q.to, v = L.vessels[q.i];
    roomFor(q.up ? x1 + 20 : v.x + v.w + 22, 'QD Hose'); if (q.up) roomFor(x1 + 30, '');
    if (q.up) { o.push(`<path d="M${x1} ${y1} C${x1 + 26} ${y1 - 20} ${x2 + 26} ${y2 + 20} ${x2} ${y2}" fill="none" stroke="#e8ecef" stroke-width="6" stroke-linecap="round"/><text x="${x1 + 20}" y="${(y1 + y2) / 2 + 4}" font-size="12" fill="#eee">QD Hose</text>`); continue; }
    o.push(`<path d="M${x1} ${y1} C${v.x + v.w + 40} ${y1} ${v.x + v.w + 40} ${y2 - 30} ${x2} ${y2}" fill="none" stroke="#e8ecef" stroke-width="6" stroke-linecap="round"/>`);
    o.push(`<text x="${v.x + v.w + 22}" y="${y1 - 34}" font-size="12" fill="#eee">QD Hose</text>`); }
  // a Flow Meter place: purple, as on his markup
  for (const f of L.flows || []) o.push(`<g><rect x="${f.x - 12}" y="${f.y - 12}" width="24" height="24" rx="3" fill="#9b4fa8" stroke="#fff" stroke-width="2"/><line x1="${f.x - 8}" y1="${f.y}" x2="${f.x + 8}" y2="${f.y}" stroke="#fff" stroke-width="3"/></g>`);
  if (L.flows?.length) o.push(`<text x="12" y="${L.h - 14}" font-size="13" fill="#d9a6e3">Purple: a Flow Meter place</text>`);
  for (const t of L.tees) o.push(`<rect x="${t.x - 9}" y="${t.y - 9}" width="18" height="18" fill="#7d8790" stroke="#e7eaed" stroke-width="2"/>`);
  for (const e of L.elbows) o.push(`<circle cx="${e.x}" cy="${e.y}" r="8" fill="#7d8790" stroke="#e7eaed" stroke-width="2"/>`);
  // the vessel's own valve on a line (the Manifold uses it, no second one): a Manual Valve, outlined
  for (const m of L.marks || []) o.push(`<g><rect x="${m.x - 11}" y="${m.y - 11}" width="22" height="22" rx="3" fill="#3a7bd5" stroke="#ffd54a" stroke-width="2"/><line x1="${m.x - 7}" y1="${m.y}" x2="${m.x + 7}" y2="${m.y}" stroke="#fff" stroke-width="3"/></g>`);
  if (L.marks?.length) o.push(`<text x="${L.w - 12}" y="${L.h - 14}" text-anchor="end" font-size="13" fill="#ffd54a">Yellow outline: the vessel's own valve, used by the Manifold</text>`);
  for (const s of sp) {
    // a place with no valve answered: a red valve, a Manual Valve with a red circle, open pipe until it is set up (OakBarn Brewery,
    // 2026-12-26: "We need to add the valves and have a Red Circle around them"; "All Red Valves are like Pipes (no control and Open Flow)")
    // since 2026-12-26 ~22:25Z every place starts as a Manual Valve (no red), as the build makes it
    if (!s.valve || s.valve === 'manual') o.push(`<g><rect x="${s.x - 12}" y="${s.y - 12}" width="24" height="24" rx="3" fill="#3a7bd5" stroke="#fff" stroke-width="2"/><line x1="${s.x - 8}" y1="${s.y}" x2="${s.x + 8}" y2="${s.y}" stroke="#fff" stroke-width="3"/></g>`);
    else o.push(`<g><rect x="${s.x - 12}" y="${s.y - 12}" width="24" height="24" rx="3" fill="#2e9e5b" stroke="#fff" stroke-width="2"/><rect x="${s.x - 7}" y="${s.y - 24}" width="14" height="12" fill="#2e9e5b" stroke="#fff" stroke-width="2"/></g>`);
    if (s.side === 'tap') o.push(`<text x="${s.x - 60}" y="${s.y - 14}" font-size="14" fill="#eee">Tap Water</text>`);
  }
  // the Hose Bib the Tap Water line starts at, a hose from its spout; the Tab Link the to Fermentor line ends on (OakBarn Brewery,
  // 2026-12-26: "Add the Hose Bib to the Tap water line and the Connector to the fermentor Line"; "fermentor tab connector")
  if (L.tapEnd) { const { x, y } = L.tapEnd, bx = x - 92, by = y - 74;
    // mirrored (OakBarn Brewery, 2026-12-29: "hose bib still backwards"): the picture has its wall side on the right, so it faced the
    // Manifold; flipped, the wall side is on the left and the hose leaves its thread (bottom right) toward the Manifold
    o.push(`<image class="pmHoseBib" href="/media?path=${encodeURIComponent(HOSE_BIB_PIC)}" x="${bx}" y="${by}" width="64" height="64" transform="translate(${2 * bx + 64} 0) scale(-1 1)"/>`);
    o.push(`<path d="M${bx + BIB_THREAD_X} ${by + 62} V${y} H${x}" fill="none" stroke="#e8ecef" stroke-width="6" stroke-linejoin="round"/>`);
    o.push(`<text x="${bx + 32}" y="${by - 6}" text-anchor="middle" font-size="13" fill="#eee">Hose Bib</text>`); }
  // the Tab Link to the Fermentor Tab; with no Fermentor Room Manifold its Quick Disconnect hose is on the Fermentor Tab, from the Tab Link's
  // partner (2026-12-27 "if not, QD Hose"; changed 2026-12-29, OakBarn Brewery: "did not connect to fermentor tab and create a hose in Fermentor
  // Tab")
  if (L.fermEnd) { const { x, y } = L.fermEnd, cy = y + 16;
    o.push(`<circle cx="${x}" cy="${cy}" r="16" fill="#2b5f8f" stroke="#fafafa" stroke-width="2.5"/><path d="M${x - 9} ${cy}h15M${x + 2} ${cy - 6}l7 6-7 6" fill="none" stroke="#fafafa" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
    o.push(`<text x="${x}" y="${cy + 32}" text-anchor="middle" font-size="13" fill="#eee">Tab Link</text><text x="${x}" y="${cy + 48}" text-anchor="middle" font-size="13" fill="#eee">to Fermentor Tab</text>`);
    if (fermQd) o.push(`<text x="${x}" y="${cy + 64}" text-anchor="middle" font-size="13" fill="#eee">(QD hose there)</text>`); }
  // the push and drain open ends (Rule 17.32): a small ring and its words
  for (const e of L.ends || []) { o.push(`<circle cx="${e.x}" cy="${e.y}" r="7" fill="#9aa3ab" stroke="#fafafa" stroke-width="2"/>`);
    const tx = e.down ? e.x : e.left ? e.x - 12 : e.x + 12, ty = e.down ? e.y + 22 : e.y + 5; if (!e.left) roomFor(tx, e.words, 13);
    o.push(`<text x="${tx}" y="${ty}"${e.down ? ' text-anchor="middle"' : e.left ? ' text-anchor="end"' : ''} font-size="13" fill="#eee">${esc(e.words)}</text>`); }
  if (L.gravity && !sp.some(s => s.side === 'fermenter')) o.push(`<text x="${L.dropX}" y="${L.dropY + 24}" text-anchor="middle" font-size="14" fill="#eee">Gravity outlet</text>`);
  for (const p of L.pumps) {
    for (const [x1, y1, x2, y2] of p.hoses) o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e8ecef" stroke-width="6" stroke-linecap="round"/>`);
    o.push(`<circle cx="${p.x}" cy="${p.y}" r="26" fill="#c0392b" stroke="#fff" stroke-width="3"/>`);
    o.push(`<text x="${p.x}" y="${p.y + 46}" text-anchor="middle" font-size="16" font-weight="700" fill="#eee">Pump ${p.p + 1}</text>`);
  }
  o.push('</svg>');
  if (W > L.w) { o[0] = o[0].replace(`viewBox="0 0 ${L.w} `, `viewBox="0 0 ${W} `).replace(`width="${Math.round(L.w * scale)}"`, `width="${Math.round(W * scale)}"`); o[1] = o[1].replace(`width="${L.w}"`, `width="${W}"`); }
  if (mir) {      // the drawing turned over; each word put at its mirrored place, its anchor swapped, so it reads left to right
    const body = o.slice(2, -1).join(''), TX = /<text\b[^>]*>[^<]*<\/text>/g, words = body.match(TX) || [];
    const flip = t => t.replace(/ x="([-\d.]+)"/, (m, x) => ` x="${+(W - +x).toFixed(2)}"`).replace(/ text-anchor="(start|end)"/, (m, a) => ` text-anchor="${a === 'end' ? 'start' : 'end'}"`)
      .replace(/^<text\b(?![^>]*text-anchor)/, '<text text-anchor="end"');
    return o[0] + o[1] + `<g transform="matrix(-1 0 0 1 ${W} 0)">${body.replace(TX, '')}</g>` + words.map(flip).join('') + '</svg>';
  }
  return o.join('');
}

// the push and drain valves (Rule 17.32): every Set shuts them, but the push row opens its own; a Push the Manifold row
export const PUSH_SIDES = ['pushTap', 'pushPot', 'drain'];
export const isPushRow = r => /^push the manifold/i.test(String(r?.name ?? ''));
// the Manifold Sets of a Pre-Made Manifold, made by Skynet (OakBarn Brewery, 2026-12-26: "if they pick a Skynet Manifold it has the manual
// valves already"; the Sets filled with no ticking): Skynet drew every valve place, so it knows each one's line: valves = [{ name, vessel
// (its vessel's id; '' for Tap Water and the Fermentor outlet), pump, side: 'out' | 'in' | 'tap' | 'fermenter' }]. Each Transfer Profile
// row with no Set gets a Skynet Set of its own name: Close every other valve first, then Open the From vessel's Outlet and the To
// vessel's Return on the first pump (Tap Water: its valve and the To vessel's Return, no pump), and the row turns that pump on. A row the
// Manifold can't do (vessel to vessel with no pump) is left as it is. rows: the Transfer Profile rows; idOf(name) = a vessel's id
export function premadeSets(valves, rows, { idOf, isTap, pumpName = () => '', gravity = false } = {}) {
  const sets = [], out = (rows ?? []).map(r => ({ ...r }));
  if (!valves?.length) return { sets, rows: out };
  const find = (side, vessel, pump) => valves.find(v => v.side === side && (vessel == null || v.vessel === vessel) && (pump == null || v.pump === pump))
    || (pump != null ? valves.find(v => v.side === side && (vessel == null || v.vessel === vessel)) : null);
  const shared = valves.some(v => v.side === 'split' || v.side === 'pump');      // the 3 vessel Skynet Manifolds (a valve on a pump's outlet)
  for (const r of out) {
    if (String(r.set ?? '').trim() || !String(r.name ?? '').trim()) continue;
    if (shared) { const m = (valves.some(v => v.side === 'split' && ['a', 'b'].includes(v.row)) ? sharedSet3 : valves.some(v => v.side === 'split') ? sharedSet : sharedSet1)(valves, r, { idOf, isTap, pumpName }); if (m) { sets.push({ id: 'ms' + (sets.length + 1) + Date.now().toString(36), name: r.name, skynet: true, steps: m.steps }); r.set = r.name; r.open = m.pump ? [m.pump] : []; r.close = []; } continue; }
    const tap = isTap(r.from), B = idOf(r.to), A = tap ? null : idOf(r.from);
    if (!B || (!tap && (!A || gravity))) continue;
    const open = tap ? [find('tap'), find('in', B, 0)] : [find('out', A, 0), find('in', B, 0)];
    if (open.some(v => !v)) continue;
    const shut = valves.filter(v => !open.includes(v));
    sets.push({ id: 'ms' + (sets.length + 1) + Date.now().toString(36), name: r.name, skynet: true,
      steps: [...shut.map(v => ({ valve: v.name, open: false, wait: false })), ...open.map(v => ({ valve: v.name, open: true, wait: false }))] });
    r.set = r.name;
    const p = tap || gravity ? '' : pumpName(0);
    r.open = p ? [p] : []; r.close = [];
  }
  return { sets, rows: out };
}

// the Skynet Manifold for 3 vessels and 2 pumps (premadeShared in the Panel; OakBarn Brewery, 2026-12-26, his simpler drawing): one upper
// and one lower pipe, each split by a valve. Pump 1's side: the first vessel's Outlet on the lower pipe, the first and second vessels'
// Returns (and the Tap Water) on the upper pipe; Pump 2's side: the second and third vessels' Outlets, the third vessel's Return (and the
// Fermentor outlet). A row that stays on one pump's side runs on that pump with both splits Closed, so the other pump can run at the same
// time (a fly sparge: first vessel to second on Pump 1, second to third on Pump 2); a row that must cross opens the split it crosses.
// Close every other valve first, then Open the From vessel's Outlet, the pump's valve, the split(s) crossed and the To vessel's Return.
export function sharedSet(valves, r, { idOf, isTap, pumpName = () => '' }) {
  const by = (side, f = () => true) => valves.find(v => v.side === side && f(v)), all = (side, f) => valves.filter(v => v.side === side && f(v));
  const tap = isTap(r.from), A = tap ? null : idOf(r.from), B = idOf(r.to);
  // a line may have two valves: the vessel's own and the Manifold's (every vessel line ticked, 2026-12-27); both open
  const vin = B ? all('in', v => v.vessel === B) : [], vout = A ? all('out', v => v.vessel === A) : [], ferm = !vin.length && B ? by('fermenter') : null;
  if (!(vin.length || ferm) || (!tap && !vout.length)) return null;
  const lowSide = v => (+v.col || 0) === 0 ? 0 : 1, upSide = v => v.side === 'fermenter' ? 1 : (+v.col || 0) <= 1 ? 0 : 1;
  const to = vin.length ? vin : [ferm], open = [];
  // a split that isn't there (Batch Sparge: no upper one) leaves that pipe open: nothing to open
  const split = row => { const v = by('split', x => x.row === row); if (v) open.push(v); };
  let pump = '';
  if (tap) { const t = by('tap'); if (t) open.push(t); if (upSide(to[0]) === 1) split('in'); }      // no Tap Water valve: the Hose Bib, by hand
  else {
    // the Manifold push (Rule 17.32): HLT water through the pump the wort ran on (the via vessel's side), across the lower split
  const viaOut = r.via ? all('out', v => v.vessel === idOf(r.via)) : [];
  let p = lowSide(viaOut[0] ?? vout[0]);      // the pump on the From vessel's side of the lower pipe; the upper split only if the To vessel is past it
    if (!pumpName(p) && pumpName(1 - p)) p = 1 - p;      // that pump not there: the other one, across the lower split
    open.push(...vout, ...all('pumpIn', v => v.pump === p), by('pump', v => v.pump === p));
    if (lowSide(vout[0]) !== p) split('out');
    if (upSide(to[0]) !== p) split('in');
    pump = pumpName(p);
  }
  open.push(...to);
  if (open.some(v => !v)) return null;
  // it shuts only what touches its own path (as the 3 pump one, 2026-12-27): a Fly Sparge's two rows, one on each pump, leave each other alone
  const pu = tap ? 0 : pump === pumpName(1) && pumpName(1) ? 1 : 0, U = new Set([tap ? 0 : pu, upSide(to[0])]), Lw = new Set(tap ? [] : [lowSide(vout[0]), pu]);
  const touches = v => v.side === 'in' ? U.has(upSide(v)) : v.side === 'fermenter' ? U.has(1) : v.side === 'tap' ? U.has(0) : v.side === 'pump' ? U.has(+v.pump || 0)
    : v.side === 'out' ? Lw.has(lowSide(v)) : v.side === 'pumpIn' ? Lw.has(+v.pump || 0) : v.side === 'split' ? (v.row === 'in' ? U.size > 0 : Lw.size > 0) : true;
  const shut = valves.filter(v => !open.includes(v) && touches(v));
  return { pump, steps: [...shut.map(v => ({ valve: v.name, open: false, wait: false })), ...open.map(v => ({ valve: v.name, open: true, wait: false }))] };
}

// the Sets of the 3 vessel 3 pump Manifold (2026-12-27): a row runs on its From vessel's own pump (Tap Water on Pump 1's riser, no pump);
// the upper pipe is four stretches, split by A, B and C: the first vessel's Return, Pump 1 and the Tap Water; the second vessel's Return;
// Pump 2; the third vessel's Return, Pump 3 and the Fermentor outlet. A row opens the splits between its pump's stretch and its To
// stretch. It shuts only what touches its own path (OakBarn Brewery: "so the Mash Tun could be cleaning while whirlpooling"): the other
// valves on the stretches it uses, the splits at their ends, the other pumps on them; a valve on a stretch it doesn't use is left alone,
// so two rows on separate stretches run at the same time
export function sharedSet3(valves, r, { idOf, isTap, pumpName = () => '' }) {
  const by = (side, f = () => true) => valves.find(v => v.side === side && f(v)), all = (side, f) => valves.filter(v => v.side === side && f(v));
  const tap = isTap(r.from), A = tap ? null : idOf(r.from), B = idOf(r.to);
  const vin = B ? all('in', v => v.vessel === B) : [], vout = A ? all('out', v => v.vessel === A) : [], ferm = !vin.length && B ? by('fermenter') : null;
  if (!(vin.length || ferm) || (!tap && !vout.length)) return null;
  // 2 vessels and 2 pumps (only valve A): two stretches, the Fermentor outlet on Pump 1's (PM22_FERM_SEG)
  const two = !valves.some(v => v.side === 'split' && v.row === 'b'), SPLITS = two ? ['a'] : ['a', 'b', 'c'], fSeg = two ? PM22_FERM_SEG : 3;
  const inSeg = c => two ? Math.min(1, +c || 0) : [0, 1, 3][Math.min(2, +c || 0)], pumpSeg = two ? [0, 1] : [0, 2, 3];
  const to = vin.length ? vin : [ferm], segTo = vin.length ? inSeg(to[0].col) : fSeg;
  const push = tap && isPushRow(r) && by('pushTap');      // the 2 vessel push (Rule 17.32): in before Pump 1, on the first vessel's Outlet line
  const p = tap ? 0 : Math.min(two ? 1 : 2, +vout[0].col || 0), segFrom = pumpSeg[p], lo = Math.min(segFrom, segTo), hi = Math.max(segFrom, segTo), open = [];
  if ((!tap || push) && !pumpName(p)) return null;
  if (push) open.push(push, by('pump', v => v.pump === 0));
  else if (tap) { const t = by('tap'); if (t) open.push(t); }
  else open.push(...vout, by('pump', v => v.pump === p));
  for (let k = lo; k < hi; k++) open.push(by('split', v => v.row === SPLITS[k]));
  open.push(...to);
  if (open.some(v => !v)) return null;
  // what touches the path: each valve's stretch (null: not on the upper pipe; a split: between its two)
  const segOf = v => v.side === 'in' ? inSeg(v.col) : v.side === 'pump' ? pumpSeg[Math.min(pumpSeg.length - 1, +v.pump || 0)] : v.side === 'tap' ? 0 : v.side === 'fermenter' ? fSeg : null;
  const touches = v => { if (PUSH_SIDES.includes(v.side)) return true; if (v.side === 'split') { const k = SPLITS.indexOf(v.row); return k === lo - 1 || k === hi || (k >= lo && k < hi); }
    const g = segOf(v); return g != null && g >= lo && g <= hi; };
  const shut = valves.filter(v => !open.includes(v) && touches(v));
  return { pump: tap && !push ? '' : pumpName(p), steps: [...shut.map(v => ({ valve: v.name, open: false, wait: false })), ...open.map(v => ({ valve: v.name, open: true, wait: false }))] };
}

// the Sets of the 3 vessel 1 pump Manifold (2026-12-27): one transfer at a time, on Pump 1; Tap Water on its riser, no pump
export function sharedSet1(valves, r, { idOf, isTap, pumpName = () => '' }) {
  const by = (side, f = () => true) => valves.find(v => v.side === side && f(v)), all = (side, f) => valves.filter(v => v.side === side && f(v));
  const tap = isTap(r.from), A = tap ? null : idOf(r.from), B = idOf(r.to);
  const vin = B ? all('in', v => v.vessel === B) : [], vout = A ? all('out', v => v.vessel === A) : [], ferm = !vin.length && B ? by('fermenter') : null;
  // 1 vessel with no Tangential Inlet: its Return is a hose with no valve, into its top or moved to the Fermentor (2026-12-27, his drawing)
  const hoseOnly = B && !vin.length && !ferm && !valves.some(v => v.side === 'in' || v.side === 'fermenter');
  if (!(vin.length || ferm || hoseOnly) || (!tap && !vout.length && !(A && valves.every(v => v.side !== 'out' || v.vessel === A))) || (!tap && !pumpName(0))) return null;      // 1 vessel: its Outlet may have no valve
  // the 2 vessel push (Rule 17.32): Tap Water in before the pump, through Pump 1 into the Boil Kettle
  const push = tap && isPushRow(r) && by('pushTap');
  if (push && !pumpName(0)) return null;
  const open = push ? [push, by('pump')] : tap ? [by('tap')].filter(Boolean) : [...vout, by('pump')];
  open.push(...(vin.length ? vin : ferm ? [ferm] : []));
  if (open.some(v => !v)) return null;
  const shut = valves.filter(v => !open.includes(v));
  return { pump: tap && !push ? '' : pumpName(0), steps: [...shut.map(v => ({ valve: v.name, open: false, wait: false })), ...open.map(v => ({ valve: v.name, open: true, wait: false }))] };
}
