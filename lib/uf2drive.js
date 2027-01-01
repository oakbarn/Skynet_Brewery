// The second way to load a Grand Central or Feather M0 (Rule 6.54): the bootloader's own USB drive (GCM4BOOT, FEATHERBOOT). When the
// bootloader's USB serial does not answer, Skynet itself turns the firmware into a UF2 file and copies it onto that drive; the
// bootloader writes it and starts the board. The user still only presses ⚡ Load (OakBarn Brewery, 2027-01-01: "No lets get it fixed the
// way a user has to do it"). The drive is found by its INFO_UF2.TXT, which names the chip, so the wrong board's drive is never used.
//   UF2 (Microsoft's format, github.com/microsoft/uf2): 512-byte blocks, each with 256 bytes of the program and its flash address.
import fs from 'node:fs';
import path from 'node:path';

export const UF2_FAMILY = { grandCentral: 0x55114460, featherM0: 0x68ed2b88 };      // SAMD51, SAMD21
export const UF2_CHIP = { grandCentral: /SAMD51/i, featherM0: /SAMD21/i };          // in INFO_UF2.TXT's Board-ID
export const UF2_BASE = { grandCentral: 0x4000, featherM0: 0x2000 };                // where the program starts, above the bootloader

// the firmware (.bin made for its base address) as a UF2 file
export function makeUf2(bin, base, family) {
  const n = Math.ceil(bin.length / 256), out = Buffer.alloc(n * 512);
  for (let i = 0; i < n; i++) {
    const b = out.subarray(i * 512, i * 512 + 512);
    b.writeUInt32LE(0x0a324655, 0); b.writeUInt32LE(0x9e5d5157, 4);
    b.writeUInt32LE(0x00002000, 8);                  // the family ID is given
    b.writeUInt32LE(base + i * 256, 12); b.writeUInt32LE(256, 16);
    b.writeUInt32LE(i, 20); b.writeUInt32LE(n, 24); b.writeUInt32LE(family >>> 0, 28);
    bin.copy(b, 32, i * 256, Math.min(bin.length, i * 256 + 256));
    b.writeUInt32LE(0x0ab16f30, 508);
  }
  return out;
}

// the places a USB drive shows up: Windows drive letters, Linux /media and /run/media, the Mac's /Volumes
export function driveRoots(platform = process.platform, { exists = fs.existsSync, list = d => { try { return fs.readdirSync(d); } catch { return []; } } } = {}) {
  if (platform === 'win32') return 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => `${l}:\\`).filter(r => exists(r));
  if (platform === 'darwin') return list('/Volumes').map(v => path.join('/Volumes', v));
  const roots = [];
  for (const top of ['/media', '/run/media']) for (const u of list(top)) for (const v of list(path.join(top, u))) roots.push(path.join(top, u, v));
  for (const v of list('/media')) roots.push(path.join('/media', v));
  return roots;
}

// the bootloader drive of this board: { root, info } or null
export function findUf2Drive(board, { roots = driveRoots(), read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } } } = {}) {
  for (const root of roots) {
    const info = read(path.join(root, 'INFO_UF2.TXT'));
    if (info && /UF2 Bootloader/i.test(info) && UF2_CHIP[board]?.test(info)) return { root, info: info.split(/\r?\n/).filter(Boolean).slice(0, 3).join(' | ') };
  }
  return null;
}

// Look for the drive for up to ms (the bootloader's drive can take a few seconds to appear), copy the UF2 onto it. Resolves what it did.
export async function loadByDrive({ board, bin, progress = () => {}, ms = 20000, find = findUf2Drive, write = (f, d) => fs.promises.writeFile(f, d), sleep = t => new Promise(r => setTimeout(r, t)) }) {
  if (!UF2_FAMILY[board]) throw new Error(`No drive copy for the board ${board}`);
  const end = Date.now() + ms;
  let drive = null;
  for (;;) { drive = find(board); if (drive || Date.now() > end) break; await sleep(1000); }
  if (!drive) throw new Error('The board\'s own USB drive was not found either. Unplug the board, plug it in again, double-press its RESET button, then press Load again.');
  const uf2 = makeUf2(Buffer.from(bin), UF2_BASE[board], UF2_FAMILY[board]);
  progress(`Found the board's drive ${drive.root} (${drive.info}). Copying the firmware onto it (${Math.round(uf2.length / 1024)} KB)`, null);
  try { await write(path.join(drive.root, 'SKYNET.UF2'), uf2); }      // the bootloader writes it and restarts the board by itself
  catch (e) { progress(`The copy ended with "${String(e?.message || e)}": that can happen when the board restarts at once. The board's answer tells.`, null); }
  progress('Copied. The board writes it and restarts by itself', null);
  return { drive: drive.root, bytes: uf2.length };
}
