// The Interface and Port list (OakBarn Brewery, 2027-01-01: "Make a list of Interfaces and Ports with Name, Label, Interface ID, Port,
// in a CSV format sorted by Interface then Port. And that report needs to be built into Skynet"; Rule 6.65, Help 253).
// One row per Port in use: every wired Device (one row for each of its Ports: a Dual Throw valve's Close Port has its own row), each
// 1-Wire circuit's data pin, and each 1-Wire probe under its circuit's pin. An Interface with nothing on it still gets one row, so every
// Interface is listed. Sorted by Interface ID, then Port as a number (D2 before D10), then Name; a 1-Wire circuit's probes come right after its pin.
// Pure functions here (used by public/app.js and test/portreport.test.js).
import { portKeys, pinLabel, boardOfDevice, oneWireCircuits, oneWireCircuitId, oneWireId, oneWirePort, owCircuitOf, owPinOf, pinProfile, hasDualThrow, defaultInterfaceId } from './naming.js';
import { wiringRows } from './wiring.js';
import { boardOf } from './links.js';

export const PORT_REPORT_HEAD = ['Name', 'Label', 'Interface ID', 'Port'];
const isOneWire = e => e?.type === 'temperature' && (!e.sensor || e.sensor === 'ds18b20');
// an Interface's ID as everywhere else (its own, else the one Skynet suggests from its Name)
const idOf = (d, devices) => !d ? '' : d.id || defaultInterfaceId(d.name, devices.filter(x => x !== d).map(x => x.id));
// a pin as the Port lists show it, without the tags (D22, GPIO 25, A1/55)
const plain = (p, board) => pinLabel(String(p), board).replace(/\s{2}\(.*\)$/, '');
// the number a Port sorts by: D40 -> 40, A1 -> 55 on a Mega (as the board counts it); an ADS1115 channel or an unknown Port goes last
const sortNum = p => { const s = String(p ?? ''); if (/^ADS/i.test(s)) return 100000 + (+s.replace(/\D/g, '') || 0); const m = /\d+/.exec(s); return m ? +m[0] : 200000; };

// rows: [{ name, label, ifaceId, port, iface }] in report order. cfg: a Schema config (devices, elements).
export function portReportRows(cfg) {
  const devices = cfg?.devices || [], rows = [];
  const add = (name, label, d, port, n, sub = 1e7) => rows.push({ name, label: label ?? '', iface: d?.name ?? '', ifaceId: idOf(d, devices), port, n, sub });
  for (const d of devices) for (const c of oneWireCircuits(d)) add(oneWireCircuitId(idOf(d, devices), c.n), `1-Wire circuit ${c.n}`, d, plain(c.pin, boardOf(d)), sortNum(c.pin), c.n * 1000);
  for (const e of wiringRows(cfg)) {
    const d = devices.find(x => x.name === e.device), board = boardOfDevice(e, devices);
    if (isOneWire(e)) {
      if (!e.probeIndex) { add(e.name, e.label, d, '', 300000); continue; }
      const pin = owPinOf(e, d, pinProfile(board)), idx = oneWireId('', oneWirePort(e.probeIndex, owCircuitOf(e))).replace(/^OneWire_/, '');
      add(e.name, e.label, d, `${plain(pin, board)} (1-Wire ${idx})`, sortNum(pin), owCircuitOf(e) * 1000 + +e.probeIndex);
      continue;
    }
    const keys = portKeys(e).map(k => k.split('|')[1]);
    if (!keys.length) { add(e.name, e.label, d, '', 300000); continue; }
    // a Dual Throw valve's second Port (Rule 6.22) is its Close Port
    const close = hasDualThrow(e) ? portKeys({ ...e, channel: e.dualThrowChannel, dualThrowChannel: undefined })[0]?.split('|')[1] : null;
    for (const p of keys) add(e.name, e.label, d, (/^ADS\d$/.test(p) ? p : plain(p, board)) + (close && p === close && p !== keys[0] ? ' (Close)' : ''), sortNum(p));
  }
  // an Interface with nothing on it: one row, so it is still in the list
  for (const d of devices) if (!rows.some(r => r.iface === d.name)) add(d.name, '(no Ports used)', d, '', -1);
  const ids = r => r.iface ? (r.ifaceId || r.iface) : '\uffff';      // a Device with no Interface goes last
  rows.sort((a, b) => ids(a).localeCompare(ids(b), undefined, { numeric: true, sensitivity: 'base' }) || a.n - b.n || a.sub - b.sub || a.name.localeCompare(b.name));
  return rows.map(({ name, label, ifaceId, port, iface }) => ({ name, label, ifaceId: ifaceId || (iface ? '' : '(none)'), port, iface }));
}

// one CSV field: quoted when it holds a comma, a quote or a new line (a quote doubled)
const field = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
// The CSV text: a byte order mark first, so Excel reads °C and other letters right; Windows line ends
export function portReportCsv(cfg) {
  const lines = [PORT_REPORT_HEAD, ...portReportRows(cfg).map(r => [r.name, r.label, r.ifaceId, r.port])].map(l => l.map(field).join(','));
  return '\ufeff' + lines.join('\r\n') + '\r\n';
}
// the file's name: <Schema>_Interfaces_and_Ports_<YYYY-MM-DD>.csv (ISO date in file names)
export function portReportFile(schema, date = new Date()) {
  const d = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const s = String(schema ?? '').replace(/[\\/:*?"<>|\s#]+/g, '_').replace(/^_+|_+$/g, '');
  return `${s ? s + '_' : ''}Interfaces_and_Ports_${d}.csv`;
}
