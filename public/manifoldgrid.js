// The Manifold Grid (OakBarn Brewery, 2026-12-13: "Where there are circles with codes like EV for electronic valve and MV for manual valve
// and others with lines drawn between the circles, create a manifold"; the cheaper route: a simple grid in Skynet, no picture reading).
// Circles with a code are dropped on the points of a grid and joined by lines; any line or circle can be deleted ("able to draw line
// between them with able to delete line or circle"). Skynet then builds it on the 🔨 Build Tab: a Tee where three lines meet, an Elbow
// where a line turns, a Cross where four meet, the valves, pumps and equipment on their circles.
// Opened from the Setup Interview (Draw my Own) and from the Build Tab's Add equipment ➕ list (OakBarn Brewery, 2026-12-13: "Both").
// Pure: no page, no Schema. The page (public/app.js) draws it with mgSvg and builds it from mgPlan.

// the codes (OakBarn Brewery, 2026-12-13: EV, MV and the list offered, "Also RIMs"). kind: inline = a piece the line runs through (two
// lines at most, in a straight line); hosed = joined by hoses to its own ends (a pump, a chiller, a RIMS tube); end = one line only;
// vessel = a vessel's Outlet or Return; joint = a plain point where lines meet (it becomes a Tee, an Elbow or a Cross)
export const MG_CODES = [
  ['EV', 'Motorized Valve', 'inline'], ['MV', 'Manual Valve', 'inline'], ['CV', 'Check Valve', 'inline'], ['FM', 'Flow Meter', 'inline'],
  // a Temperature Probe in a pipe (2026-12-24, HERMS Temp on the easy layout): an Instrument Tee with a Thermowell in its branch
  ['TP', 'Temperature Probe Tee', 'inline'],
  ['P', 'Pump', 'hosed'], ['CH', 'Counterflow Chiller', 'hosed'], ['RIMS', 'RIMS tube', 'hosed'], ['HB', 'Hose Bib (tap water)', 'end'],
  ['HLT', 'Hot Liquor Tank', 'vessel'], ['MT', 'Mash Tun', 'vessel'], ['BK', 'Boil Kettle', 'vessel'], ['FV', 'Fermentor', 'vessel'],
  ['WG', 'Wort Grant', 'vessel'],      // a Vessel too (OakBarn Brewery, 2026-12-20: "Vessel 2 subclasses. Plain Vessel and Wort Grant"; Rule 1.12a)
  // a cold side Device to place on the Fermentors' grid (OakBarn Brewery, 2026-12-26: "the Fermentor Easy Placement after the Hotside Easy
  // Placement with the Fermentors and all cold side things"): an imported one (n.key, its Importer key) or the Tab Link from the Hot Side;
  // placing only, it is built where the import builds it, at the spot it was put
  ['D', 'Cold side Device', 'item'],
  ['J', 'Joint (a Tee, Elbow or Cross)', 'joint'], ['T', 'Tee', 'joint'], ['E', 'Elbow', 'joint']];
export const mgKind = code => MG_CODES.find(([c]) => c === code)?.[2] || 'joint';
export const mgWord = code => MG_CODES.find(([c]) => c === code)?.[1] || code;
// the most lines a circle takes
const MAX_LINES = { inline: 2, hosed: 2, end: 1, vessel: 2, joint: 4, item: 0 };
export const mgMaxLines = code => code === 'T' ? 3 : code === 'E' ? 2 : MAX_LINES[mgKind(code)];
// the grid: its points, and the room between them on the page and on the Build Tab
// wider, with more dots (OakBarn Brewery, 2026-12-17: "make the Grid wider and add more dots"): 32 x 12 fills a 1920 wide screen
export const MG = { cols: 32, rows: 12, cell: 48, pad: 30, build: 150 };

// The picture palette (OakBarn Brewery, 2026-12-14, his picture: "Like this to place devices and widgets on the Manifold Build ... And place
// the appropriate Picture on the Tab"): each pick is a circle code, Vertical or Horizontal set by the pick, with its Skynet picture
export const MG_PALETTE = [
  { code: 'EV', dir: 'V', word: 'Vertical Motorized Valve' }, { code: 'EV', dir: 'H', word: 'Horizontal Motorized Valve' },
  { code: 'MV', dir: 'V', word: 'Vertical Manual Valve' }, { code: 'MV', dir: 'H', word: 'Horizontal Manual Valve' },
  { code: 'HB', word: 'Manual Hose Bib' }, { code: 'P', word: 'Brew Pump' }, { code: 'RIMS', word: 'RIMS Tube' }, { code: 'FM', word: 'Flow Meter' }, { code: 'TP', word: 'Temperature Probe Tee' },
  // a Tee and an Elbow to place by hand (OakBarn Brewery, 2026-12-14: "add Tee and Elbows for placement still if a user makes a right
  // angle join it becomes an elbow and a tee can be joined from the top or bottom and the graphic shifts"): built as a Joint is, the
  // picture turned to its lines
  { code: 'T', word: 'Tee' }, { code: 'E', word: 'Elbow' }];
// the ways a circle's lines leave it: [dc, dr] each
export function mgArmsAt(m, n) {
  return mgLinesOf(m, n.id).map(l => { const p = mgRoute(m, l); if (p.length < 2) return null;
    const [a, b] = p[0][0] === n.c && p[0][1] === n.r ? [p[0], p[1]] : [p[p.length - 1], p[p.length - 2]];
    return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; }).filter(Boolean);
}
// how far a Tee or Elbow picture turns (clockwise) to meet its lines: the Elbow picture goes Right and Down, the Tee's Left, Right and Up
const ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const turned = (d, r) => { let i = ROT.findIndex(x => x[0] === d[0] && x[1] === d[1]); return ROT[(i + r / 90) % 4]; };
function fitRot(base, arms) {
  for (const r of [0, 90, 180, 270]) { const got = base.map(d => turned(d, r)); if (arms.every(a => got.some(g => g[0] === a[0] && g[1] === a[1]))) return r; }
  return 0;
}
// a circle's Skynet picture (the one 🔨 Build puts on the Tab): { src, rot } (rot 90: the level picture turned up and down), or null
const PIC = 'Images/Skynet/';
export function mgPicOf(n, m = null) {
  const v = n?.dir === 'V', arms = m && n?.id != null ? mgArmsAt(m, n) : [];
  switch (n?.code) {
    case 'E': return { src: PIC + 'Other_Equipment/Skynet_TC15_Elbow_90.svg', rot: fitRot([[1, 0], [0, 1]], arms) };
    // a Tee with its run left and right: its branch goes up unless a line comes in from below
    case 'T': return { src: PIC + 'Other_Equipment/Skynet_TC15_EqualTee.svg', rot: fitRot([[-1, 0], [1, 0], [0, -1]], arms) };
    case 'EV': return { src: PIC + (v ? 'Valves/Motorized_TC15_Ball_Valve_Vertical.svg' : 'Valves/Motorized_TC15_Ball_Valve_Horizontal.svg'), rot: 0 };
    case 'MV': return { src: PIC + 'Valves/Valve_Manual_ClosedH.svg', rot: v ? 90 : 0 };
    case 'CV': return { src: PIC + 'Valves/Valve_Check.svg', rot: v ? 90 : 0 };
    case 'FM': return { src: PIC + 'Other_Equipment/Fitting_Flow_Meter.svg', rot: v ? 90 : 0 };
    case 'TP': return { src: PIC + 'Other_Equipment/Skynet_TC15_Instrument_Tee_Thermowell_Branch.svg', rot: v ? 90 : 0 };
    case 'HB': return { src: PIC + 'Valves/Tap_Water_Valve_Hose_Bib.svg', rot: 0 };
    case 'P': return { src: PIC + 'Pumps/Pump_Riptide_SS_Center_Inlet.svg', rot: 0 };
    case 'RIMS': return { src: PIC + 'Other_Equipment/Equipment_RIMS.svg', rot: 0 };
    case 'CH': return { src: PIC + 'Chillers/Chiller_Counterflow.svg', rot: 0 };
    default: return null;
  }
}

export const mgNew = () => ({ nodes: [], lines: [], next: 1 });
const keyOf = (c, r) => `${c},${r}`;
export const mgNodeAt = (m, c, r) => m.nodes.find(n => n.c === c && n.r === r) || null;
export const mgLinesOf = (m, id) => m.lines.filter(l => l.a === id || l.b === id);
// the label shown in a circle: its code, and its number when there is more than one of that code (EV 1, EV 2 ...)
export function mgLabel(m, n) {
  if (mgKind(n.code) === 'joint') return '';
  if (n.code === 'D') return n.icon || 'D';      // a cold side Device: what it is, short (its Label is under it)
  const same = m.nodes.filter(x => x.code === n.code);
  return same.length > 1 ? `${n.code} ${same.indexOf(n) + 1}` : n.code;
}

// a circle on a free point; returns it, or a reason it can not go there
export function mgAddNode(m, code, c, r) {
  if (!MG_CODES.some(([k]) => k === code)) return { error: `There is no ${code} circle.` };
  if (!(c >= 0 && c < MG.cols && r >= 0 && r < MG.rows)) return { error: 'That point is off the grid.' };
  if (mgNodeAt(m, c, r)) return { error: 'There is already a circle there.' };
  if (mgCornerAt(m, c, r)) return { error: 'A line turns there. Pick another point.' };
  const n = { id: m.next++, code, c, r }; m.nodes.push(n); return n;
}
// a circle and every line on it go
export function mgDelNode(m, id) {
  m.nodes = m.nodes.filter(n => n.id !== id); m.lines = m.lines.filter(l => l.a !== id && l.b !== id);
}
// a picked circle moved to the other grid (Hot Side <-> Fermentors) (OakBarn Brewery, 2026-12-21, his markup: "able to move to different
// tab in same position, if conflict move Right or Left till open, shortest way"): the same point there, else the nearest free point on
// that row, Right first when both sides are as near. Its own lines stay behind (they go with it nowhere). A vessel stays on its grid.
// Returns the circle on the other grid, or { error }.
export function mgMoveToGrid(from, to, id) {
  const n = from.nodes.find(x => x.id === id); if (!n) return { error: 'Pick a circle first.' };
  if (mgKind(n.code) === 'vessel') return { error: 'A vessel stays on its own grid.' };
  const free = c => c >= 0 && c < MG.cols && !mgNodeAt(to, c, n.r) && !mgCornerAt(to, c, n.r);
  let c = null;
  for (let d = 0; d < MG.cols && c === null; d++) { if (free(n.c + d)) c = n.c + d; else if (free(n.c - d)) c = n.c - d; }
  if (c === null) return { error: 'That row is full on the other grid.' };
  const top = Math.max(0, ...to.nodes.map(x => x.id)); if (!(to.next > top)) to.next = top + 1;
  const { id: _old, c: _c, ...keep } = n;
  const q = { ...keep, id: to.next++, c }; to.nodes.push(q);
  mgDelNode(from, id);
  return q;
}
export function mgDelLine(m, id) { m.lines = m.lines.filter(l => l.id !== id); }
// a valve set Horizontal or Vertical (OakBarn Brewery, 2026-12-13: "And a method to set valves H or V on the grid"): its lines leave it
// that way (a line that has to turn turns after it), and a line through it the other way is a problem. '' = by its lines.
export const MG_DIR_CODES = ['EV', 'MV', 'CV', 'FM', 'TP'];
export function mgSetDir(m, id, dir) {
  const n = m.nodes.find(x => x.id === id); if (!n || !MG_DIR_CODES.includes(n.code)) return;
  if (dir === 'H' || dir === 'V') n.dir = dir; else delete n.dir;
}

// how a line runs: straight when the two circles are on one row or column, else along the row of the first one and then down (or up)
// the column of the second one, an Elbow at the turn (pipes run only level, up and down, Rule 5.18)
export function mgRoute(m, l) {
  const a = m.nodes.find(n => n.id === l.a), b = m.nodes.find(n => n.id === l.b); if (!a || !b) return [];
  if (a.c === b.c || a.r === b.r) return [[a.c, a.r], [b.c, b.r]];
  const turn = l.turn === 'col' ? [a.c, b.r] : [b.c, a.r];
  return [[a.c, a.r], turn, [b.c, b.r]];
}
// a point a line turns at
export function mgCornerAt(m, c, r) {
  return m.lines.some(l => { const p = mgRoute(m, l); return p.length === 3 && p[1][0] === c && p[1][1] === r; });
}
// every grid point a line runs over (its ends too), each step one point
function stepsOf(pts) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [c0, r0] = pts[i - 1], [c1, r1] = pts[i], dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0);
    for (let c = c0, r = r0; ; c += dc, r += dr) { if (!out.length || out[out.length - 1][0] !== c || out[out.length - 1][1] !== r) out.push([c, r]); if (c === c1 && r === r1) break; }
  }
  return out;
}
// a line between two circles; returns it, or a reason it can not be drawn
export function mgAddLine(m, a, b, turn) {
  if (a === b) return { error: 'A line joins two different circles.' };
  const A = m.nodes.find(n => n.id === a), B = m.nodes.find(n => n.id === b); if (!A || !B) return { error: 'Pick two circles.' };
  if (m.lines.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))) return { error: 'Those two circles are already joined.' };
  // an Elbow or Tee Skynet put in by itself (auto) takes more lines: it turns into a Tee (or a Joint) to fit them (mgFitTurns)
  for (const n of [A, B]) if (mgLinesOf(m, n.id).length >= (n.auto ? 4 : mgMaxLines(n.code))) return { error: `${mgLabel(m, n) || 'That Joint'} takes ${mgMaxLines(n.code) === 1 ? 'one line' : `${mgMaxLines(n.code)} lines`} at most.` };
  // a line that has to turn leaves a valve set Vertical up or down, and comes into one set Horizontal from the side
  if (!turn && A.c !== B.c && A.r !== B.r && (A.dir === 'V' || B.dir === 'H')) turn = 'col';
  const l = { id: m.next++, a, b, ...(turn === 'col' ? { turn } : {}), ...(m.hoseNext ? { hose: true } : {}) };
  // the line may not run over another circle, nor along another line
  const pts = stepsOf(mgRoute({ nodes: m.nodes }, l)), inner = pts.slice(1, -1);
  if (inner.some(([c, r]) => mgNodeAt(m, c, r))) { if (!turn) return mgAddLine(m, a, b, 'col'); return { error: 'The line would run over another circle. Put a Joint where it should meet it.' }; }
  const segs = s => { const o = new Set(); for (let i = 1; i < s.length; i++) o.add([keyOf(...s[i - 1]), keyOf(...s[i])].sort().join('|')); return o; };
  const mine = segs(pts);
  for (const o of m.lines) { const theirs = segs(stepsOf(mgRoute(m, o))); for (const s of mine) if (theirs.has(s)) { if (!turn && pts.length > 2) return mgAddLine(m, a, b, 'col'); return { error: 'The line would run along another line. Put a Joint where they meet.' }; } }
  m.lines.push(l); return l;
}

const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const dirOf = (from, to) => [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])];
const opposite = (p, q) => p[0] === -q[0] && p[1] === -q[1];

// what is still wrong with the drawing (empty: it can be built)
// bad: an optional Set that gets the id of each circle with a problem (the dialog rings them red)
// loose: a circle with no line is fine (the Setup Interview's grid only places them, OakBarn Brewery, 2026-12-19: "We will not be
// drawing any pipes or adding anything here, only placing in the general area")
export function mgProblems(m, bad = null, { loose = false } = {}) {
  const out = [], b0 = () => out.length;
  if (!m.nodes.length) out.push('Put some circles on the grid first.');
  for (const n of m.nodes) {
    const was = b0();
    const ls = mgLinesOf(m, n.id), k = mgKind(n.code), name = mgLabel(m, n) || (n.code === 'T' ? 'A Tee' : n.code === 'E' ? 'An Elbow' : 'A Joint');
    // a vessel placeholder with no line is fine: nothing is built for it
    if (!ls.length) { if (k !== 'vessel' && !loose) { out.push(`${name} has no line.`); bad?.add(n.id); } continue; }
    if (k === 'joint' && ls.length < 2) out.push(`${name} has one line only: a line can end on any circle, so it is not needed.`);
    if ((k === 'inline' || k === 'joint') && ls.length === 2) {
      const ds = ls.map(l => { const p = mgRoute(m, l), mine = p[0][0] === n.c && p[0][1] === n.r; return dirOf(mine ? p[0] : p[p.length - 1], mine ? p[1] : p[p.length - 2]); });
      // a Hose bends, so a valve between two Hoses may sit on a turn; on a Pipe it sits on a straight run (OakBarn Brewery, 2026-12-18: "If it
      // was a Pipe then straight, but for a hose?")
      // a motorized or manual valve there gets an Elbow by itself (see mgPlan); a Check Valve or Flow Meter (a TC fitting) does not
      if (k === 'inline' && !opposite(ds[0], ds[1]) && !ls.every(l => l.hose) && !['EV', 'MV'].includes(n.code)) out.push(`${name} sits where its Pipe turns a corner. A ${n.code === 'FM' ? 'Flow Meter' : n.code === 'TP' ? 'Temperature Probe Tee' : 'Check Valve'} needs the Pipe to run straight through it. Move ${name} to a dot where the Pipe is straight, put a Joint (Select Device) at the corner, or make its lines Hoses.`);
      if (n.code === 'E' && opposite(ds[0], ds[1])) out.push(`${name} has its two lines straight through: an Elbow turns. Move a line, or use a Joint.`);
      if (n.code === 'T') out.push(`${name} has two lines: a Tee takes a third one (from the top or the bottom).`);
    }
    // checked against its Pipes only (a Hose may leave it any way); on a turn, one of its two Pipes runs its way (it goes on that one)
    const pd = ls.filter(l => !l.hose).map(l => { const p = mgRoute(m, l), mine = p[0][0] === n.c && p[0][1] === n.r; return dirOf(mine ? p[0] : p[p.length - 1], mine ? p[1] : p[p.length - 2]); });
    if (n.dir && pd.length) {
      const d = pd[0];
      if (!pd.some(q => (n.dir === 'H') === (q[1] === 0))) out.push(`${name} is set ${n.dir === 'H' ? 'Horizontal' : 'Vertical'} but its Pipe runs ${d[1] === 0 ? 'level' : 'up and down'}. Set it the other way, or draw its line again.`);
    }
    if (bad && b0() > was) bad.add(n.id);
  }
  return out;
}

// What to build, in Build Tab pixels (cell = the room between two grid points). points: every point a line ends or turns at, with its
// arms (the ways its lines go) and what goes there: elbow, tee, cross, end (an open end), vessel, hosed (a pump, chiller or RIMS tube
// with its line ends open beside it), item (an inline valve on a straight line, put on the pipe after it is drawn), or none (a line just
// runs through). runs: the straight pipes between two points that are not none.
// xOf / yOf (optional): where a column or row (a fraction too) goes, in place of one cell a step (the Build Tab's grid, mgSpread)
export function mgPlan(m, { cell = MG.build, x0 = 0, y0 = 0, xOf = null, yOf = null } = {}) {
  const X = c => xOf ? xOf(c) : x0 + c * cell, Y = r => yOf ? yOf(r) : y0 + r * cell;
  const at = (c, r) => [X(c), Y(r)];
  const pts = new Map();
  const pt = (c, r) => { const k = keyOf(c, r); if (!pts.has(k)) pts.set(k, { key: k, c, r, at: at(c, r), arms: [], node: mgNodeAt(m, c, r) }); return pts.get(k); };
  for (const l of m.lines) {
    const route = mgRoute(m, l);
    for (let i = 1; i < route.length; i++) {
      const A = pt(...route[i - 1]), B = pt(...route[i]);
      A.arms.push({ d: dirOf(route[i - 1], route[i]), to: B.key, hose: !!l.hose }); B.arms.push({ d: dirOf(route[i], route[i - 1]), to: A.key, hose: !!l.hose });
    }
  }
  for (const p of pts.values()) {
    const k = p.node ? mgKind(p.node.code) : 'joint', n = p.arms.length;
    if (k === 'vessel') p.what = 'vessel';
    else if (k === 'hosed' || k === 'end') p.what = 'hosed';
    // a motorized or manual valve where a Pipe turns: an Elbow at the turn and the valve on the straight Pipe beside it, as on the Build Tab
    // (OakBarn Brewery, 2026-12-18: "if a Pipe and not straight, put in an elbow or tee as appropriate. Have the pipes act like the build
    // tab"); between two Hoses it stays on its point (a Hose bends)
    else if (k === 'inline') p.what = n === 2 && opposite(p.arms[0].d, p.arms[1].d) ? 'item' : n === 2 && ['EV', 'MV'].includes(p.node.code) && p.arms.some(a => !a.hose) ? 'elbowItem' : 'itemEnd';
    else p.what = n === 1 ? 'end' : n === 2 ? (opposite(p.arms[0].d, p.arms[1].d) ? 'none' : 'elbow') : n === 3 ? 'tee' : 'cross';
    // a Check Valve is a fitting with two ends in a line: it is placed like an Elbow is (Check_Valve Template), not cut into the pipe
    if (['CV', 'FM', 'TP'].includes(p.node?.code) && p.what === 'item') p.what = 'check';      // a Check Valve or Flow Meter: a TC fitting
  }
  // the runs: from each point that is not 'none' or 'item', along each arm to the next such point
  const stop = p => !['none', 'item'].includes(p.what), runs = [], seen = new Set();
  for (const p of pts.values()) {
    if (!stop(p)) continue;
    for (const arm of p.arms) {
      let prev = p, cur = pts.get(arm.to), hose = !!arm.hose; const through = [];
      while (!stop(cur)) { if (cur.what === 'item') through.push(cur.key); const nx = cur.arms.find(a => a.to !== prev.key); hose ||= !!nx.hose; prev = cur; cur = pts.get(nx.to); }
      const id = [p.key, arm.d.join(), cur.key].join('>'), back = [cur.key, cur.arms.find(a => a.to === prev.key).d.join(), p.key].join('>');
      if (seen.has(back)) continue; seen.add(id);
      runs.push({ a: p.key, aDir: arm.d, b: cur.key, bDir: cur.arms.find(a => a.to === prev.key).d, through, ...(hose ? { hose: true } : {}) });
    }
  }
  // the valve beside its Elbow: on the Pipe its H or V says, else the longest straight Pipe out of the turn, half way along it
  for (const p of pts.values()) if (p.what === 'elbowItem') {
    const len = r => Math.hypot(pts.get(r.a).c - pts.get(r.b).c, pts.get(r.a).r - pts.get(r.b).r);
    const opts = p.arms.filter(a => !a.hose).map(a => ({ a, r: runs.find(r => (r.a === p.key && r.aDir === a.d) || (r.b === p.key && r.bDir === a.d)) })).filter(o => o.r);
    const want = p.node.dir ? opts.filter(o => (o.a.d[1] === 0) === (p.node.dir === 'H')) : [];
    const o = (want.length ? want : opts).sort((x, y) => len(y.r) - len(x.r))[0];
    if (!o) { p.what = 'itemEnd'; continue; }
    const k = o.r.through.length ? 0.5 : len(o.r) / 2;
    p.vAt = [X(p.c + o.a.d[0] * k), Y(p.r + o.a.d[1] * k)]; p.vLevel = o.a.d[1] === 0;
  }
  return { points: [...pts.values()], runs, cell };
}

// The Build Tab's grid with lines (2026-12-30, the manifold how-to video: the vessels stood bunched at the left while the manifold spread
// one wide step a column, so long pipes ran back across to them): only the columns and rows something is on take room, one step each,
// and two vessel columns sit far enough apart for the two vessels (widths: column -> vessel width). Returns { xOf, yOf, colX } where
// xOf / yOf take a fraction too (a valve half way along a pipe).
// A row two or more grid rows below the last one used is two steps down (a valve and a Tee need that room between them); columns are one step.
export function mgSpread(cols, rows, { step = MG.build, x0 = 0, y0 = 0, widths = new Map(), gap = 100 } = {}) {
  const line = (used, base, wide, cap = 1) => { const u = [...new Set(used)].sort((a, b) => a - b), at = new Map(); let x = base, lastV = null;
    u.forEach((c, i) => { if (i) x += step * Math.min(cap, c - u[i - 1]);
      if (wide && wide.has(c)) { if (lastV) x = Math.max(x, lastV.x + (lastV.w + wide.get(c)) / 2 + gap); lastV = { x, w: wide.get(c) }; }
      at.set(c, x); });
    const f = v => { if (!u.length) return base + v * step; if (at.has(v)) return at.get(v);
      if (v < u[0]) return at.get(u[0]) - (u[0] - v) * step; if (v > u[u.length - 1]) return at.get(u[u.length - 1]) + (v - u[u.length - 1]) * step;
      const i = u.findIndex(q => q > v), a = u[i - 1], b = u[i]; return at.get(a) + (v - a) / (b - a) * (at.get(b) - at.get(a)); };
    return { f, at }; };
  const X = line(cols, x0, widths), Y = line(rows, y0, null, 2);
  return { xOf: X.f, yOf: Y.f, colX: X.at };
}

// the grid as a picture (the dialog draws it, and the Setup Interview shows it under its ticks)
// help: (circle) => its Hover Help words (the dialog), shown in place of the plain mouse-over title
export function mgSvg(m, { sel = null, from = null, scale = 1, media = null, bad = null, help = null } = {}) {
  const C = MG.cell, P = MG.pad, W = P * 2 + (MG.cols - 1) * C, H = P * 2 + (MG.rows - 1) * C, X = c => P + c * C, Y = r => P + r * C;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" font-family="Segoe UI, Arial, sans-serif">`,
    `<rect width="${W}" height="${H}" fill="#2b2b2b"/>`];
  // each grey dot answers a click anywhere in its own square of the grid, and a green ring shows under the mouse (OakBarn Brewery,
  // 2026-12-21: "make hot spot bigger"); the dot itself stays small, circles and lines stay on top
  for (let c = 0; c < MG.cols; c++) for (let r = 0; r < MG.rows; r++) o.push(`<g class="mgSpot" data-c="${c}" data-r="${r}"><rect x="${X(c) - C / 2}" y="${Y(r) - C / 2}" width="${C}" height="${C}" fill="transparent"/><circle cx="${X(c)}" cy="${Y(r)}" r="3" fill="#6b7178"/><circle class="mgRing" cx="${X(c)}" cy="${Y(r)}" r="${C / 2 - 4}" fill="none" stroke="none" stroke-width="3" pointer-events="none"/></g>`);
  for (const l of m.lines) {
    const p = mgRoute(m, l).map(([c, r]) => `${X(c)},${Y(r)}`).join(' '), on = sel?.line === l.id;
    // a Hose line: green and dashed (Pipe or Hose, OakBarn Brewery, 2026-12-14: "Lines as Pipes or Hose. Toggle between them")
    o.push(`<polyline data-line="${l.id}" points="${p}" fill="none" stroke="${on ? '#f2c94c' : l.hose ? '#4caf50' : '#c9ced3'}" stroke-width="${on ? 9 : 7}" stroke-linejoin="round"${l.hose ? ' stroke-dasharray="12 6"' : ''}/>`);
    o.push(`<polyline data-line="${l.id}" points="${p}" fill="none" stroke="transparent" stroke-width="18"/>`);      // easier to click
  }
  const fill = { inline: '#2e9e5b', hosed: '#c0392b', end: '#3a7bd5', vessel: '#9aa3ab', joint: '#7d8790', item: '#5fb3c9' };
  for (const n of m.nodes) {
    const k = mgKind(n.code), on = sel?.node === n.id || from === n.id, pic = media ? mgPicOf(n, m) : null, rr = k === 'joint' && !pic ? 8 : k === 'vessel' ? 21 : pic ? 21 : 18, t = mgLabel(m, n);
    const hh = help ? help(n) : '';
    o.push(`<g data-node="${n.id}"${hh ? ` data-help="${esc(hh)}"` : ''}>${hh ? '' : n.label || n.port ? `<title>${esc([n.label, n.port ? `${n.port.iface} Port ${n.port.port}${n.port.close ? ` + ${n.port.close}` : ''}` : ''].filter(Boolean).join(': '))}</title>` : ''}<circle cx="${X(n.c)}" cy="${Y(n.r)}" r="${rr}" fill="${fill[k]}" stroke="${on ? '#f2c94c' : '#e7eaed'}" stroke-width="${on ? 4 : 2}"/>`);
    // with pictures (the dialog): the white circle with its picture in it, red edge, its code under it (his picture)
    // a vessel picked by its Label: the Label under it
    if (k === 'item' && n.label) o.push(`<text x="${X(n.c)}" y="${Y(n.r) + rr + 11}" text-anchor="middle" font-size="10" font-weight="700" fill="#e7eaed" pointer-events="none">${esc(n.label.length > 14 ? n.label.slice(0, 13) + '…' : n.label)}</text>`);      // a cold side Device: its Label under it
    if (k === 'vessel' && n.label) o.push(`<text x="${X(n.c)}" y="${Y(n.r) + rr + 11}" text-anchor="middle" font-size="10" font-weight="700" fill="#e7eaed" pointer-events="none">${esc(n.label.length > 14 ? n.label.slice(0, 13) + '…' : n.label)}</text>`);
    if (pic) { o[o.length - 1] = o[o.length - 1].replace(`fill="${fill[k]}" stroke="${on ? '#f2c94c' : '#e7eaed'}"`, `fill="#f4f4f4" stroke="${on ? '#f2c94c' : '#e0392b'}"`);
      const z = rr * 1.5, x0 = X(n.c) - z / 2, y0 = Y(n.r) - z / 2;
      o.push(`<image href="${esc(media(pic.src))}" x="${x0}" y="${y0}" width="${z}" height="${z}" preserveAspectRatio="xMidYMid meet"${pic.rot ? ` transform="rotate(${pic.rot} ${X(n.c)} ${Y(n.r)})"` : ''} pointer-events="none"/>`);
      if (t) o.push(`<text x="${X(n.c)}" y="${Y(n.r) + rr + 11}" text-anchor="middle" font-size="10" font-weight="700" fill="#e7eaed" pointer-events="none">${esc(t)}</text>`); }
    else if (t) o.push(`<text x="${X(n.c)}" y="${Y(n.r) + 4}" text-anchor="middle" font-size="${t.length > 4 ? 9 : 11}" font-weight="700" fill="#111">${esc(t)}</text>`);
    if (bad?.has(n.id)) o.push(`<circle class="mgBad" cx="${X(n.c)}" cy="${Y(n.r)}" r="${rr + 7}" fill="none" stroke="#ff3b30" stroke-width="4" pointer-events="none"/>`);      // a problem here
    if (n.dir) o.push(`<text x="${X(n.c) + rr - 2}" y="${Y(n.r) - rr + 4}" font-size="13" font-weight="700" fill="#f2c94c">${n.dir === 'H' ? '↔' : '↕'}</text>`);
    o.push('</g>');
  }
  o.push('</svg>');
  return o.join('');
}

// ---- The Manifold Grid file (OakBarn Brewery, 2026-12-13: "have some specific instructions for an external AI to create a file based on a
// drawing with connected circles that could be imported"). Plain JSON a person or an outside AI can write by hand:
//   { "skynetManifoldGrid": 1,
//     "circles": [ { "name": "HLT", "code": "HLT", "col": 2, "row": 0 }, { "name": "EV1", "code": "EV", "col": 2, "row": 3, "dir": "V" } ],
//     "lines":   [ ["HLT", "EV1"] ] }
// col 0 to 15 left to right, row 0 to 9 top to bottom; each name is used once; a line joins two names; dir (a valve only, optional): H or V.
// Optional on a circle: "label" (its Label, shown when the mouse is over it and given to what is built) and, on an EV or P only,
// "port": { "iface": "VG", "port": "39", "close": "38" } (the Interface and Port it starts on in the Ports pop-up after 🔨 Build; close =
// a Dual Throw valve's second Port). The Importer writes both (OakBarn Brewery, 2026-12-13: "The ddlb could also be filled as it is known").
export const MG_FILE_KEY = 'skynetManifoldGrid';
export function mgToFile(m) {
  const names = new Map(), used = {};
  for (const n of m.nodes) { const b = n.code; used[b] = (used[b] || 0) + 1; names.set(n.id, `${b}${used[b]}`); }
  return { [MG_FILE_KEY]: 1, cols: MG.cols, rows: MG.rows,
    circles: m.nodes.map(n => ({ name: names.get(n.id), code: n.code, col: n.c, row: n.r, ...(n.dir ? { dir: n.dir } : {}), ...(n.label ? { label: n.label } : {}), ...(n.port ? { port: { ...n.port } } : {}), ...(n.key ? { key: n.key } : {}), ...(n.icon ? { icon: n.icon } : {}) })),
    lines: m.lines.map(l => [names.get(l.a), names.get(l.b), ...(l.hose ? ['hose'] : [])]) };
}
// a circle's starting Interface and Port: { iface, port, close? } (close: a Dual Throw valve's second Port), or null
export function mgPortOf(p) {
  const iface = String(p?.iface ?? '').trim(), port = String(p?.port ?? '').trim(), close = String(p?.close ?? '').trim();
  return iface && port ? { iface, port, ...(close && close !== port ? { close } : {}) } : null;
}
// read a file: { m, problems } (each problem a plain sentence; what could be read is kept, what could not is listed)
export function mgFromFile(text) {
  let f; try { f = typeof text === 'string' ? JSON.parse(text.replace(/^﻿/, '').replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')) : text; }
  catch { return { m: null, problems: ['The file is not a Manifold Grid file (it is not JSON).'] }; }
  if (!f || typeof f !== 'object' || !Array.isArray(f.circles)) return { m: null, problems: ['The file has no "circles" list, so it is not a Manifold Grid file.'] };
  const m = mgNew(), problems = [], byName = new Map();
  for (const [i, c] of f.circles.entries()) {
    const code = String(c?.code ?? '').trim().toUpperCase(), name = String(c?.name ?? '').trim() || `${code}${i + 1}`;
    if (byName.has(name.toUpperCase())) { problems.push(`The name ${name} is used twice; the second one was left out.`); continue; }
    const r = mgAddNode(m, code === 'RIM' ? 'RIMS' : code, Math.round(+c?.col), Math.round(+c?.row));
    if (r.error) { problems.push(`${name}: ${r.error}`); continue; }
    const dir = String(c?.dir ?? '').trim().toUpperCase()[0]; if (dir === 'H' || dir === 'V') mgSetDir(m, r.id, dir);
    // optional: its Label, and the Interface and Port it starts on after 🔨 Build (a valve or pump the Importer read, Rule 5.48)
    const lb = String(c?.label ?? '').trim().slice(0, 40); if (lb && mgKind(r.code) !== 'joint') r.label = lb;
    const pt = mgPortOf(c?.port); if (pt && ['EV', 'P'].includes(r.code)) r.port = pt;
    if (r.code === 'D' && c?.key) r.key = String(c.key).slice(0, 120);
    if (r.code === 'D' && c?.icon) r.icon = String(c.icon).slice(0, 4);      // a cold side Device: which one it is
    byName.set(name.toUpperCase(), r.id);
  }
  for (const l of Array.isArray(f.lines) ? f.lines : []) {
    const [a, b] = Array.isArray(l) ? l : [l?.from, l?.to], A = byName.get(String(a ?? '').trim().toUpperCase()), B = byName.get(String(b ?? '').trim().toUpperCase());
    if (!A || !B) { problems.push(`The line ${a} to ${b} names a circle that is not there; it was left out.`); continue; }
    const r = mgAddLine(m, A, B); if (r.error) problems.push(`The line ${a} to ${b}: ${r.error}`);
    else if ((Array.isArray(l) ? String(l[2] ?? '') : l?.hose === true ? 'hose' : '').toLowerCase() === 'hose') r.hose = true;      // a Hose line
  }
  return { m, problems };
}

// ---- Elbows and Tees on the grid (OakBarn Brewery, 2026-12-19: "And if Pipes are chosen and the line is not straight check that an elbow
// or Tee is installed"): a Pipe that turns gets an Elbow circle at its turn, so it shows on the grid (🔨 Build always put one there); a
// Joint where Pipes turn or three Pipes meet shows as the Elbow or the Tee it is. Hoses bend, so they get none. The ones Skynet put in
// (auto) follow their lines: a third Pipe turns an Elbow into a Tee; a straight one goes and its two Pipes become one again.
export function mgFitTurns(m) {
  let changed = false;
  for (const l of [...m.lines]) {
    if (l.hose) continue;
    const p = mgRoute(m, l); if (p.length !== 3) continue;
    const [c, r] = p[1]; if (mgNodeAt(m, c, r)) continue;
    m.lines = m.lines.filter(x => x !== l);
    const e = { id: m.next++, code: 'E', c, r, auto: true }; m.nodes.push(e);
    m.lines.push({ id: m.next++, a: l.a, b: e.id }, { id: m.next++, a: e.id, b: l.b }); changed = true;
  }
  for (const n of [...m.nodes]) {
    if (!(n.auto || n.code === 'J')) continue;
    const ls = mgLinesOf(m, n.id); if (ls.some(l => l.hose)) continue;
    const arms = mgArmsAt(m, n), straight = arms.length === 2 && opposite(arms[0], arms[1]);
    if (n.auto && straight) {      // no turn any more: the Elbow goes, its two Pipes are one again
      const [a, b] = ls.map(l => l.a === n.id ? l.b : l.a);
      mgDelNode(m, n.id); if (a !== b && !m.lines.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))) m.lines.push({ id: m.next++, a, b });
      changed = true; continue;
    }
    const want = arms.length === 2 && !straight ? 'E' : arms.length === 3 ? 'T' : n.auto && arms.length === 4 ? 'J' : n.code;
    if (want !== n.code) { n.code = want; n.auto = true; changed = true; }
  }
  return changed;
}

// ---- Filled from the answers (OakBarn Brewery, 2026-12-19, his Manifold Grid picture: "Populate the grid based on the previous answers.
// This is Hot Side Only ... Spread the vessels, a classic 3 vessel system should be laid out like this with the manual valves or fill in
// from left to right with guessed vessels. Motorized imported be under their associated vessel as a guess"). No lines: the brewer draws
// them. Each vessel on the top row (his columns for three); under each, two valves (Vertical) side by side; the pumps on row 10.
export const MG_ROWS_AT = { valves: 3, motor: 6, pumps: 10 };
export function mgVesselCols(n) {
  if (n <= 0) return [];
  if (n === 1) return [13];
  if (n === 3) return [3, 13, 28];      // his picture
  return Array.from({ length: n }, (_, i) => Math.round(3 + i * 25 / (n - 1)));
}
// vessels: [{ code, label }] left to right; manual: how many Manual Valves; motor: [{ label?, port?, vessel? }] (vessel: the index of the
// vessel it goes under, a guess; none: filled in from the left, two under each); pumps: [{ label?, port? }]
export function mgPrefill({ vessels = [], manual = 0, motor = [], pumps = [], meters = [], probes = [], items = [] } = {}) {
  const m = mgNew(), cols = mgVesselCols(vessels.length || 3), n = cols.length;
  // the nearest free point on that row, to the right first; then the row under it
  const put = (code, c, r, more = {}) => {
    for (let rr = r; rr < MG.rows; rr++) for (let d = 0; d < MG.cols * 2; d++) {
      const cc = d % 2 ? c - (d + 1) / 2 : c + d / 2; if (cc < 0 || cc >= MG.cols) continue;
      const x = mgAddNode(m, code, cc, rr); if (!x.error) { Object.assign(x, more); return x; }
    }
    return null;
  };
  vessels.forEach((v, i) => put(v.code || 'BK', cols[i], 0, v.label ? { label: v.label } : {}));
  // more than two a vessel: on the same row, at the nearest free point (OakBarn Brewery, 2026-12-19: "And if too many just add them on
  // the same row")
  const two = (k, r) => { const v = Math.floor(k / 2) % n; return [cols[v] - 2 + 2 * (k % 2), r]; };
  for (let k = 0; k < manual; k++) { const [c, r] = two(k, MG_ROWS_AT.valves); put('MV', c, r, { dir: 'V' }); }
  // the motorized ones: under the valves (or in their place when there are none), the imported ones under their own vessel
  const mr = manual ? MG_ROWS_AT.motor : MG_ROWS_AT.valves, under = new Array(n).fill(0); let free = 0;      // (one row: put finds the free points)
  for (const v of motor) {
    let c, r = mr;
    if (Number.isInteger(v.vessel) && v.vessel >= 0 && v.vessel < n) { const j = under[v.vessel]++; c = cols[v.vessel] - 2 + 2 * j; }
    else { [c, r] = two(free++, mr); }
    put('EV', Math.max(0, Math.min(MG.cols - 1, c)), Math.min(r, MG_ROWS_AT.pumps - 1), { dir: 'V', ...(v.label ? { label: String(v.label).slice(0, 40) } : {}), ...(v.port ? { port: { ...v.port } } : {}) });
  }
  pumps.forEach((p, i) => put('P', Math.max(0, cols[i % n] - 3), MG_ROWS_AT.pumps, { ...(p.label ? { label: String(p.label).slice(0, 40) } : {}), ...(p.port ? { port: { ...p.port } } : {}) }));
  // the imported flow meters (and any other manifold part with a circle), on the row above the pumps, to move where they sit (2026-12-24:
  // "and the layout here should come from the easy layout earlier", "and any other manifold part")
  meters.forEach((f, i) => put('FM', Math.max(0, Math.min(MG.cols - 1, cols[i % n] + 1)), MG_ROWS_AT.pumps - 1, { dir: 'H', ...(f.label ? { label: String(f.label).slice(0, 40) } : {}), ...(f.port ? { port: { ...f.port } } : {}) }));
  // an imported probe that sits in a pipe and on no vessel (HERMS Temp with no HERMS Coil picked): a Temperature Probe Tee circle, beside them
  const hlt = vessels.findIndex(v => v.code === 'HLT');      // a HERMS coil is in the HLT most often: under it, a row above the flow meters (room for their readings)
  probes.forEach((f, i) => put('TP', Math.max(0, Math.min(MG.cols - 1, hlt >= 0 ? cols[hlt] : cols[(meters.length + i) % n] + 1)), MG_ROWS_AT.pumps - 2, { dir: 'H', ...(f.label ? { label: String(f.label).slice(0, 40) } : {}) }));
  // the cold side Devices: two rows under the fermentors, left to right
  items.forEach((d, i) => put('D', 1 + (i % 5) * 3, 3 + 2 * Math.floor(i / 5), { label: String(d.label || 'Device').slice(0, 40), key: d.key, ...(d.icon ? { icon: String(d.icon).slice(0, 4) } : {}) }));
  return m;
}
// a grid with nothing on it but its vessels (and no lines): filled from the answers when it opens
export const mgBare = m => !m.lines.length && m.nodes.every(n => mgKind(n.code) === 'vessel');
