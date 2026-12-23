// The Skynet Graph Widget (was the Chart Widget) (Fritz, 2026-11-08, Rule 1.26): a line graph over time of readings kept in the brew database
// (lib/logger.js). Its attributes closely match a BruControl Chart's properties (Fritz: "Closely match BruControl Chart properties
// as attributes"), so a BruControl Chart imports one to one:
//   BruControl                         Skynet Graph Widget (Properties name, then the Process attribute)
//   SpanSeconds                        spanSeconds        .spanseconds      how far back the graph goes, in seconds
//   RefreshInterval                    refreshInterval    .refreshinterval  how often it is drawn again, in seconds
//   ChartAppearance/HGridLines         hGridLines         .hgridlines       grid lines across (0 = none)
//   ChartAppearance/VGridLines         vGridLines         .vgridlines       grid lines up and down (0 = none)
//   ChartAppearance/XAxisColor         xAxisColor         .xaxiscolor       the time axis and its numbers
//   Channels[1] and [2]: ChannelID     ch1Element         .ch1element       the Device or Widget drawn (Channel 1 = left axis,
//                                                                             Channel 2 = right axis)
//                        AutoScale     ch1AutoScale       .ch1autoscale     the axis fits the readings
//                        AxisYMin/Max  ch1YMin, ch1YMax   .ch1ymin .ch1ymax the axis when Auto scale is off
//                        LineColor     ch1LineColor       .ch1linecolor
//                        AxisColor     ch1AxisColor       .ch1axiscolor
//                        Index         ch1Value           .ch1value         which reading: '' its own (a hydrometer's gravity) or
//                                                                             'temperature' (a hydrometer's temperature)
// Temperatures (Rule 2.59, OakBarn Brewery, 2026-12-15: "start with the Degree F fix"): a temperature Channel's Axis lowest and highest
// are kept in °C, like every Skynet number; its readings are kept in its probe's own units. Both are drawn in ☰ Menu > Settings > Units.
// Only tempshow.js is imported (it has no imports), so node can load it too (test/graph.test.js). The picture is made of lines (SVG);
// nothing is copied from BruControl.
import { tShow } from './tempshow.js';

export const GRAPH_CHANNELS = [1, 2];
// which reading a Channel draws: '' the item's own (a hydrometer's gravity), or a hydrometer's temperature (BruControl's Index 0 on a Tilt)
export const GRAPH_VALUES = ['', 'temperature'];
// the name a Channel's readings are asked for and kept under: "Name" or "Name|temperature" (lib/logger.js graphSeries)
export const chKey = c => c.value ? `${c.element}|${c.value}` : c.element;
export const GRAPH_DEFAULTS = { spanSeconds: 3600, refreshInterval: 60, hGridLines: 4, vGridLines: 0, xAxisColor: '#8a8a8a',
  lineColors: ['#00B050', '#E8A317'], axisColor: '#8a8a8a' };
export const GRAPH_MIN_REFRESH = 1;            // seconds
export const GRAPH_POINTS = 400;               // the most points one line is drawn with (the Brain averages the readings into these)

const num = v => { if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// BruControl keeps a color as one signed number (Alpha, Red, Green, Blue): -16732080 is #00B050. '' when it has none.
export function argbHex(v) {
  const n = num(v); if (n === null) return '';
  const u = n >>> 0;
  return '#' + (u & 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0');
}

// the settings in use: a Process's attribute (the Brain's value v) wins over the Properties (e)
export function graphSettings(e = {}, v = {}) {
  const pick = (attr, key) => (v[attr] !== undefined && v[attr] !== '' && v[attr] !== null ? v[attr] : e[key]);
  const pos = (x, d, lo = 0) => { const n = num(x); return n === null ? d : Math.max(lo, n); };
  const ch = GRAPH_CHANNELS.map((i, k) => ({
    n: i,
    element: String(pick(`ch${i}element`, `ch${i}Element`) ?? ''),
    autoScale: pick(`ch${i}autoscale`, `ch${i}AutoScale`) !== false && pick(`ch${i}autoscale`, `ch${i}AutoScale`) !== 'false',
    yMin: num(pick(`ch${i}ymin`, `ch${i}YMin`)), yMax: num(pick(`ch${i}ymax`, `ch${i}YMax`)),
    lineColor: pick(`ch${i}linecolor`, `ch${i}LineColor`) || GRAPH_DEFAULTS.lineColors[k],
    axisColor: pick(`ch${i}axiscolor`, `ch${i}AxisColor`) || GRAPH_DEFAULTS.axisColor,
    value: GRAPH_VALUES.includes(String(pick(`ch${i}value`, `ch${i}Value`) ?? '')) ? String(pick(`ch${i}value`, `ch${i}Value`) ?? '') : '',
  }));
  return {
    spanSeconds: pos(pick('spanseconds', 'spanSeconds'), GRAPH_DEFAULTS.spanSeconds, 1),
    refreshInterval: pos(pick('refreshinterval', 'refreshInterval'), GRAPH_DEFAULTS.refreshInterval, GRAPH_MIN_REFRESH),
    hGridLines: Math.round(pos(pick('hgridlines', 'hGridLines'), GRAPH_DEFAULTS.hGridLines)),
    vGridLines: Math.round(pos(pick('vgridlines', 'vGridLines'), GRAPH_DEFAULTS.vGridLines)),
    xAxisColor: pick('xaxiscolor', 'xAxisColor') || GRAPH_DEFAULTS.xAxisColor,
    channels: ch,
  };
}

// a span in plain words: 86400 is "1 day", 5400 is "1 h 30 min"
export function spanText(sec) {
  const s = Math.max(0, Math.round(num(sec) ?? 0));
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  const parts = [d && `${d} day${d === 1 ? '' : 's'}`, h && `${h} h`, m && `${m} min`, r && !d && `${r} s`].filter(Boolean);
  return parts.length ? parts.join(' ') : '0 s';
}

// the low and high of one axis: its own numbers, or (Auto scale) the readings with a little room
export function axisRange(c, points) {
  if (!c.autoScale && c.yMin !== null && c.yMax !== null && c.yMax > c.yMin) return [c.yMin, c.yMax];
  const ys = (points ?? []).map(p => p[1]).filter(Number.isFinite);
  if (!ys.length) return c.yMin !== null && c.yMax !== null && c.yMax > c.yMin ? [c.yMin, c.yMax] : [0, 1];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi === lo) { lo -= 0.5; hi += 0.5; }
  const pad = (hi - lo) * 0.05;
  return [lo - pad, hi + pad];
}

// nice numbers for an axis
function ticks(lo, hi, n) {
  if (n <= 0) return [];
  return Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n);
}
const tickText = (v, lo, hi) => { const r = Math.abs(hi - lo); const d = r >= 50 ? 0 : r >= 2 ? 1 : r >= 0.2 ? 2 : 3; return v.toFixed(d); };
function timeText(ms, span) {
  const t = new Date(ms), two = x => String(x).padStart(2, '0');
  const clock = `${two(t.getHours())}:${two(t.getMinutes())}`;
  if (span <= 600) return `${clock}:${two(t.getSeconds())}`;
  return span > 7 * 86400 ? `${t.getMonth() + 1}/${t.getDate()}` : span > 86400 ? `${t.getMonth() + 1}/${t.getDate()} ${clock}` : clock;
}

// The picture: series = { [element name]: [[ms, value], ...] } oldest first. now = the right edge (ms).
// Each channel with an element draws its line against its own axis: Channel 1 on the left, Channel 2 on the right.
// temp = { [channel n]: { own, to } } for a temperature Channel: its readings are kept in "own" (the probe's units), its axis numbers
// in °C, and both are drawn in "to" (the Units, US or Metric).
export function graphSvg(e = {}, v = {}, series = {}, { now = Date.now(), w = 400, h = 200, note = '', temp = {} } = {}) {
  const s = graphSettings(e, v), from = now - s.spanSeconds * 1000;
  const raw = series;
  for (const c of s.channels) {
    const t = temp[c.n]; if (!t) continue;
    if (c.yMin !== null) c.yMin = tShow(c.yMin, '°C', t.to);
    if (c.yMax !== null) c.yMax = tShow(c.yMax, '°C', t.to);
    if (raw[chKey(c)]) series = { ...series, [chKey(c)]: raw[chKey(c)].map(p => [p[0], Number.isFinite(p[1]) ? tShow(p[1], t.own, t.to) : p[1]]) };
  }
  const used = s.channels.filter(c => c.element);
  const L = 42, R = used.some(c => c.n === 2) ? 42 : 10, T = 8, B = 22;
  const pw = Math.max(10, w - L - R), ph = Math.max(10, h - T - B);
  const X = ms => L + (ms - from) / (now - from) * pw;
  const out = [`<svg class="graphSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="none" font-family="sans-serif" font-size="10">`];
  // grid lines
  for (const y of ticks(T, T + ph, s.hGridLines).slice(1, -1)) out.push(`<line x1="${L}" x2="${L + pw}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#888" stroke-opacity=".25"/>`);
  for (const x of ticks(L, L + pw, s.vGridLines).slice(1, -1)) out.push(`<line y1="${T}" y2="${T + ph}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" stroke="#888" stroke-opacity=".25"/>`);
  // the time axis
  out.push(`<line x1="${L}" x2="${L + pw}" y1="${T + ph}" y2="${T + ph}" stroke="${esc(s.xAxisColor)}"/>`);
  const nx = Math.max(2, Math.min(6, Math.floor(pw / 80)));
  ticks(from, now, nx).forEach((ms, i) => out.push(`<text x="${X(ms).toFixed(1)}" y="${h - 6}" fill="${esc(s.xAxisColor)}" text-anchor="${i === 0 ? 'start' : i === nx ? 'end' : 'middle'}">${esc(timeText(ms, s.spanSeconds))}</text>`));
  // each channel: its axis, then its line
  for (const c of used) {
    const pts = (series[chKey(c)] ?? []).filter(p => p[0] >= from && p[0] <= now && Number.isFinite(p[1]));
    const [lo, hi] = axisRange(c, pts), Y = val => T + ph - (val - lo) / (hi - lo) * ph;
    const ax = c.n === 1 ? L : L + pw, anchor = c.n === 1 ? 'end' : 'start', dx = c.n === 1 ? -4 : 4;
    out.push(`<line x1="${ax}" x2="${ax}" y1="${T}" y2="${T + ph}" stroke="${esc(c.axisColor)}"/>`);
    for (const t of ticks(lo, hi, 4)) out.push(`<text x="${ax + dx}" y="${(Y(t) + 3).toFixed(1)}" fill="${esc(c.axisColor)}" text-anchor="${anchor}">${tickText(t, lo, hi)}</text>`);
    if (pts.length) {
      const clip = val => Math.max(T, Math.min(T + ph, Y(val)));
      out.push(`<polyline fill="none" stroke="${esc(c.lineColor)}" stroke-width="1.6" stroke-linejoin="round" points="${pts.map(p => `${X(p[0]).toFixed(1)},${clip(p[1]).toFixed(1)}`).join(' ')}"/>`);
    }
  }
  if (!used.length || note) out.push(`<text x="${L + pw / 2}" y="${T + ph / 2}" fill="#999" text-anchor="middle">${esc(note || 'No Device or Widget picked: open its Properties')}</text>`);
  out.push('</svg>');
  return out.join('');
}
// Download CSV on a Graph (PR 965 test run, new item 11; OakBarn Brewery, 2026-12-22: "Do we have a Download as CSV as an option on a
// Graph?"; "Yes, convert the reading to the user's metric"): that Graph's own lines over the time it shows, in EVEN time steps with every
// value filled in on every row (a blank cell breaks a spreadsheet's line: "how does a CSV handle it if there is more than a single data
// point on the same axis"), each reading in the brewer's Units with the unit in its heading ("HLT Temp (°F)").
// cols = [{ key, label, unit, conv: v => v }]; series = { key: [[ms, value], ...] } oldest first
export function graphCsv(cols, series, { from, to, steps = 200, local = true } = {}) {
  const n = Math.max(2, Math.round(steps)), dt = (to - from) / (n - 1);
  const q = s => /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
  const two = x => String(x).padStart(2, '0');
  const when = ms => { const d = new Date(ms); return local ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` : d.toISOString(); };
  const rows = [['Time', ...cols.map(c => c.unit ? `${c.label} (${c.unit})` : c.label)].map(q).join(',')];
  const at = cols.map(() => 0);
  for (let k = 0; k < n; k++) {
    const t = Math.round(from + k * dt), line = [when(t)];
    cols.forEach((c, i) => {
      const pts = series[c.key] ?? [];
      while (at[i] + 1 < pts.length && pts[at[i] + 1][0] <= t) at[i]++;
      // the last reading at or before this time; before the first one, the first one (every cell filled)
      const p = pts[at[i]], v = p && Number.isFinite(p[1]) ? (c.conv ? c.conv(p[1]) : p[1]) : '';
      line.push(v === '' ? '' : String(Math.round(v * 1000) / 1000));
    });
    rows.push(line.join(','));
  }
  return rows.join('\r\n') + '\r\n';
}
