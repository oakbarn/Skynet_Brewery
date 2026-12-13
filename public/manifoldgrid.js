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
  ['EV', 'Motorized Valve', 'inline'], ['MV', 'Manual Valve', 'inline'], ['CV', 'Check Valve', 'inline'],
  ['P', 'Pump', 'hosed'], ['CH', 'Chiller', 'hosed'], ['RIMS', 'RIMS tube', 'hosed'], ['HB', 'Hose Bib (tap water)', 'end'],
  ['HLT', 'Hot Liquor Tank', 'vessel'], ['MT', 'Mash Tun', 'vessel'], ['BK', 'Boil Kettle', 'vessel'], ['FV', 'Fermentor', 'vessel'],
  ['J', 'Joint (a Tee, Elbow or Cross)', 'joint']];
export const mgKind = code => MG_CODES.find(([c]) => c === code)?.[2] || 'joint';
export const mgWord = code => MG_CODES.find(([c]) => c === code)?.[1] || code;
// the most lines a circle takes
const MAX_LINES = { inline: 2, hosed: 2, end: 1, vessel: 2, joint: 4 };
export const mgMaxLines = code => MAX_LINES[mgKind(code)];
// the grid: its points, and the room between them on the page and on the Build Tab
export const MG = { cols: 16, rows: 10, cell: 48, pad: 30, build: 150 };

export const mgNew = () => ({ nodes: [], lines: [], next: 1 });
const keyOf = (c, r) => `${c},${r}`;
export const mgNodeAt = (m, c, r) => m.nodes.find(n => n.c === c && n.r === r) || null;
export const mgLinesOf = (m, id) => m.lines.filter(l => l.a === id || l.b === id);
// the label shown in a circle: its code, and its number when there is more than one of that code (EV 1, EV 2 ...)
export function mgLabel(m, n) {
  if (mgKind(n.code) === 'joint') return '';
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
export function mgDelLine(m, id) { m.lines = m.lines.filter(l => l.id !== id); }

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
  for (const n of [A, B]) if (mgLinesOf(m, n.id).length >= mgMaxLines(n.code)) return { error: `${mgLabel(m, n) || 'That Joint'} takes ${mgMaxLines(n.code) === 1 ? 'one line' : `${mgMaxLines(n.code)} lines`} at most.` };
  const l = { id: m.next++, a, b, ...(turn === 'col' ? { turn } : {}) };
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
export function mgProblems(m) {
  const out = [];
  if (!m.nodes.length) out.push('Put some circles on the grid first.');
  for (const n of m.nodes) {
    const ls = mgLinesOf(m, n.id), k = mgKind(n.code), name = mgLabel(m, n) || 'A Joint';
    if (!ls.length) { out.push(`${name} has no line.`); continue; }
    if (k === 'joint' && ls.length < 2) out.push(`${name} has one line only: a line can end on any circle, so it is not needed.`);
    if ((k === 'inline' || k === 'joint') && ls.length === 2) {
      const ds = ls.map(l => { const p = mgRoute(m, l), mine = p[0][0] === n.c && p[0][1] === n.r; return dirOf(mine ? p[0] : p[p.length - 1], mine ? p[1] : p[p.length - 2]); });
      if (k === 'inline' && !opposite(ds[0], ds[1])) out.push(`${name} is on a turn: a valve sits on a straight line. Move it, or put a Joint at the turn.`);
    }
  }
  return out;
}

// What to build, in Build Tab pixels (cell = the room between two grid points). points: every point a line ends or turns at, with its
// arms (the ways its lines go) and what goes there: elbow, tee, cross, end (an open end), vessel, hosed (a pump, chiller or RIMS tube
// with its line ends open beside it), item (an inline valve on a straight line, put on the pipe after it is drawn), or none (a line just
// runs through). runs: the straight pipes between two points that are not none.
export function mgPlan(m, { cell = MG.build, x0 = 0, y0 = 0 } = {}) {
  const at = (c, r) => [x0 + c * cell, y0 + r * cell];
  const pts = new Map();
  const pt = (c, r) => { const k = keyOf(c, r); if (!pts.has(k)) pts.set(k, { key: k, c, r, at: at(c, r), arms: [], node: mgNodeAt(m, c, r) }); return pts.get(k); };
  for (const l of m.lines) {
    const route = mgRoute(m, l);
    for (let i = 1; i < route.length; i++) {
      const A = pt(...route[i - 1]), B = pt(...route[i]);
      A.arms.push({ d: dirOf(route[i - 1], route[i]), to: B.key }); B.arms.push({ d: dirOf(route[i], route[i - 1]), to: A.key });
    }
  }
  for (const p of pts.values()) {
    const k = p.node ? mgKind(p.node.code) : 'joint', n = p.arms.length;
    if (k === 'vessel') p.what = 'vessel';
    else if (k === 'hosed' || k === 'end') p.what = 'hosed';
    else if (k === 'inline') p.what = n === 2 && opposite(p.arms[0].d, p.arms[1].d) ? 'item' : 'itemEnd';
    else p.what = n === 1 ? 'end' : n === 2 ? (opposite(p.arms[0].d, p.arms[1].d) ? 'none' : 'elbow') : n === 3 ? 'tee' : 'cross';
    // a Check Valve is a fitting with two ends in a line: it is placed like an Elbow is (Check_Valve Template), not cut into the pipe
    if (p.node?.code === 'CV' && p.what === 'item') p.what = 'check';
  }
  // the runs: from each point that is not 'none' or 'item', along each arm to the next such point
  const stop = p => !['none', 'item'].includes(p.what), runs = [], seen = new Set();
  for (const p of pts.values()) {
    if (!stop(p)) continue;
    for (const arm of p.arms) {
      let prev = p, cur = pts.get(arm.to); const through = [];
      while (!stop(cur)) { if (cur.what === 'item') through.push(cur.key); const nx = cur.arms.find(a => a.to !== prev.key); prev = cur; cur = pts.get(nx.to); }
      const id = [p.key, arm.d.join(), cur.key].join('>'), back = [cur.key, cur.arms.find(a => a.to === prev.key).d.join(), p.key].join('>');
      if (seen.has(back)) continue; seen.add(id);
      runs.push({ a: p.key, aDir: arm.d, b: cur.key, bDir: cur.arms.find(a => a.to === prev.key).d, through });
    }
  }
  return { points: [...pts.values()], runs, cell };
}

// the grid as a picture (the dialog draws it, and the Setup Interview shows it under its ticks)
export function mgSvg(m, { sel = null, from = null, scale = 1 } = {}) {
  const C = MG.cell, P = MG.pad, W = P * 2 + (MG.cols - 1) * C, H = P * 2 + (MG.rows - 1) * C, X = c => P + c * C, Y = r => P + r * C;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" font-family="Segoe UI, Arial, sans-serif">`,
    `<rect width="${W}" height="${H}" fill="#2b2b2b"/>`];
  for (let c = 0; c < MG.cols; c++) for (let r = 0; r < MG.rows; r++) o.push(`<circle data-c="${c}" data-r="${r}" cx="${X(c)}" cy="${Y(r)}" r="3" fill="#6b7178"/>`);
  for (const l of m.lines) {
    const p = mgRoute(m, l).map(([c, r]) => `${X(c)},${Y(r)}`).join(' '), on = sel?.line === l.id;
    o.push(`<polyline data-line="${l.id}" points="${p}" fill="none" stroke="${on ? '#f2c94c' : '#c9ced3'}" stroke-width="${on ? 9 : 7}" stroke-linejoin="round"/>`);
    o.push(`<polyline data-line="${l.id}" points="${p}" fill="none" stroke="transparent" stroke-width="18"/>`);      // easier to click
  }
  const fill = { inline: '#2e9e5b', hosed: '#c0392b', end: '#3a7bd5', vessel: '#9aa3ab', joint: '#7d8790' };
  for (const n of m.nodes) {
    const k = mgKind(n.code), on = sel?.node === n.id || from === n.id, rr = k === 'joint' ? 8 : k === 'vessel' ? 21 : 18, t = mgLabel(m, n);
    o.push(`<g data-node="${n.id}"><circle cx="${X(n.c)}" cy="${Y(n.r)}" r="${rr}" fill="${fill[k]}" stroke="${on ? '#f2c94c' : '#e7eaed'}" stroke-width="${on ? 4 : 2}"/>`);
    if (t) o.push(`<text x="${X(n.c)}" y="${Y(n.r) + 4}" text-anchor="middle" font-size="${t.length > 4 ? 9 : 11}" font-weight="700" fill="#111">${esc(t)}</text>`);
    o.push('</g>');
  }
  o.push('</svg>');
  return o.join('');
}
