// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Importer's Media file (OakBarn Brewery, 2026-12-14: "a file to import media files ... The graphics reside in a file on the users
// computer and are in the Fileindex and background paths ... We want to be able to put them in the users graphics and audio files for
// Skynet."). The Importer reads each picture and sound where the config file says it is (never moved, never changed) and puts a copy
// of it, with the name the imported Schema already uses (Images/User/<name>, sounds/User/<name>), in ONE .json file beside the Schema
// file. The Panel's Open a Schema file takes that file too and puts each one in its media folder, so a Brain on another computer (a Pi)
// gets them with no zip and no copying by hand. A file already there is never written over.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const MEDIA_FILE_KIND = 'Skynet Media file';
export const MEDIA_MAX_TOTAL = 300 * 1024 * 1024;      // all files together, so the .json file stays one a Brain can read
const FOLDERS = { picture: 'Images/User/', sound: 'sounds/User/' };
const EXT = { picture: /\.(png|jpe?g|gif|bmp|svg|webp|ico)$/i, sound: /\.(wav|mp3|ogg|m4a|aac|flac|wma)$/i };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

// the Media file's name beside its Schema file: OakBarn_Brewery_2026-12-14T131553.json -> OakBarn_Brewery_2026-12-14T131553_media.json,
// import.json -> import_media.json
export const mediaFileName = schemaFile => String(schemaFile).replace(/\.json$/i, '') + '_media.json';

// a path the Media file may write: only inside Images/User or sounds/User, a plain file name, a picture or sound by its ending
export function safeTarget(kind, to) {
  const t = String(to ?? '');
  if (!FOLDERS[kind] || !t.startsWith(FOLDERS[kind])) return false;
  const name = t.slice(FOLDERS[kind].length);
  return !!name && !/[\\/:*?"<>|\u0000-\u001f]/.test(name) && !/^\.+$/.test(name) && EXT[kind].test(name);
}

// files: [{ kind, from, to, found }] from the Importer (lib/bruimport.js conv.mediaFiles). read(from) gives the file's bytes or throws.
export function buildMediaFile(files, { source = '', schemaFile = '', read = f => fs.readFileSync(f), max = MEDIA_MAX_TOTAL } = {}) {
  const out = { kind: MEDIA_FILE_KIND, fileVersion: 1, madeBy: 'Skynet BruControl Importer', saved: new Date().toISOString(), source, schemaFile,
    files: [], missing: [], tooBig: [] };
  let total = 0;
  const seen = new Set();
  for (const f of files ?? []) {
    if (!f || !safeTarget(f.kind, f.to) || seen.has(f.to.toLowerCase())) continue;
    seen.add(f.to.toLowerCase());
    let b; try { b = read(f.from); } catch { out.missing.push({ kind: f.kind, from: f.from, to: f.to }); continue; }
    if (total + b.length > max) { out.tooBig.push({ kind: f.kind, from: f.from, to: f.to, bytes: b.length }); continue; }
    total += b.length;
    out.files.push({ kind: f.kind, from: f.from, to: f.to, bytes: b.length, sha256: sha(b), data: b.toString('base64') });
  }
  out.bytes = total;
  return out;
}

export const isMediaFile = obj => !!obj && typeof obj === 'object' && obj.kind === MEDIA_FILE_KIND && Array.isArray(obj.files);

// Put each file in the media folder (root = the Panel's media folder). Never writes over a file that is there: the same file is
// "already there", a different one is kept as it is and listed.
export function writeMediaFiles(obj, root, fsys = fs) {
  if (!isMediaFile(obj)) throw new Error('That is not a Skynet Media file.');
  const r = { added: [], same: [], kept: [], bad: [] };
  for (const f of obj.files) {
    if (!f || !safeTarget(f.kind, f.to) || typeof f.data !== 'string') { r.bad.push(String(f?.to ?? '?')); continue; }
    const b = Buffer.from(f.data, 'base64');
    if ((f.sha256 && sha(b) !== f.sha256) || (Number.isFinite(f.bytes) && b.length !== f.bytes)) { r.bad.push(f.to); continue; }
    const dest = path.join(root, ...f.to.split('/'));
    try {
      if (fsys.existsSync(dest)) { (sha(fsys.readFileSync(dest)) === sha(b) ? r.same : r.kept).push(f.to); continue; }
      fsys.mkdirSync(path.dirname(dest), { recursive: true });
      fsys.writeFileSync(dest, b, { flag: 'wx' });
      r.added.push(f.to);
    } catch { r.bad.push(f.to); }
  }
  return r;
}
