// USB board support check for the Setups and the start files (Rule 9.27).
// The USB parts are the optionalDependencies in package.json: serialport (USB boards) and esptool-js (loads ESP32 firmware).
// They live in node_modules, which no Setup touches, so after a Full Setup an Update Setup only needs to get them when one is
// missing (for example the Full Setup had no internet) or when the new Skynet asks for a newer one than is there.
//   node install/usbready.js [panel folder]
// Exit 0 = every USB part is there and new enough: skip "npm install". Exit 1 = run "npm install". A line says why.
// It never changes a file and needs no internet.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// "1.2.3" or "v1.2.3-beta.1" -> [1,2,3] (null if it is not a plain version)
export function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(String(v || '').trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function cmp(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

// Does an installed version meet a package.json range? Handles what package.json uses: ^x.y.z, ~x.y.z, x.y.z, >=x.y.z, *.
// A range it does not understand counts as "not met", so the Setup runs npm install (the safe way).
export function satisfies(version, range) {
  const v = parseVersion(version);
  if (!v) return false;
  const r = String(range || '').trim();
  if (r === '' || r === '*' || r === 'latest') return true;
  let m;
  if ((m = /^>=\s*(.+)$/.exec(r))) { const lo = parseVersion(m[1]); return !!lo && cmp(v, lo) >= 0; }
  if ((m = /^\^(.+)$/.exec(r))) {
    const lo = parseVersion(m[1]); if (!lo) return false;
    if (cmp(v, lo) < 0) return false;
    if (lo[0] > 0) return v[0] === lo[0];
    if (lo[1] > 0) return v[0] === 0 && v[1] === lo[1];
    return v[0] === 0 && v[1] === 0 && v[2] === lo[2];
  }
  if ((m = /^~(.+)$/.exec(r))) {
    const lo = parseVersion(m[1]); if (!lo) return false;
    return cmp(v, lo) >= 0 && v[0] === lo[0] && v[1] === lo[1];
  }
  const exact = parseVersion(r);
  return !!exact && cmp(v, exact) === 0;
}

// What is missing or too old in this panel folder ([] = all there).
export function usbMissing(dir) {
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); }
  catch { return ['package.json (could not read it)']; }
  const want = pkg.optionalDependencies || {};
  const out = [];
  for (const [name, range] of Object.entries(want)) {
    let have = null;
    try { have = JSON.parse(fs.readFileSync(path.join(dir, 'node_modules', name, 'package.json'), 'utf8')).version; }
    catch { /* not there */ }
    if (!have) out.push(`${name} (not there)`);
    else if (!satisfies(have, range)) out.push(`${name} ${have} (needs ${range})`);
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const missing = usbMissing(dir);
  if (missing.length === 0) {
    console.log('USB board support is already there and up to date: nothing to download.');
    process.exit(0);
  }
  console.log('USB board support to get: ' + missing.join(', '));
  process.exit(1);
}
