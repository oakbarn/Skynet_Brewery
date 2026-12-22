// The Patron Level (OakBarn Brewery, 2026-11-14: "Set up Patron Level and we will adjust after seeing it in action"; "WE will be
// building the Patron e mail system external to skynet. Patron level might unlock something on Skynet, but those brains would not
// have any patron e mails on them", Rule 12.4, Help 198).
// A Patron gets a Patron code from OakBarn Brewery and an Admin pastes it in Settings > Patron. The Brain checks OakBarn Brewery's
// signature on it (the public half of the key is below; the private half never leaves OakBarn Brewery, tools/patron-code.js) and
// then unlocks the Patron perks from the code's start date (if it has one) until its end date. A Patron code holds only a name to
// show, the level, the end date and maybe a start date: never an email address. A start date lets OakBarn Brewery put a year of
// monthly codes on its Patron thank-you page: a code read ahead of time does nothing until its own month. Patron emails (New Releases and the like) are sent by OakBarn Brewery from outside Skynet.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MONTHLY_CODES, HAND_CODES } from './patroncodes.js';

// OakBarn Brewery's Patron key, public half (ed25519). A new key pair: node tools/patron-code.js --new-key
export const PATRON_PUBLIC_KEY = 'MCowBQYDK2VwAyEAr6MOe+7ccXb2jTQlLQAg3VIi2jfgN8o59Cji3VDF2Fw=';
const PREFIX = 'SKYPATRON1';

// The Patron levels and what each unlocks. To be adjusted once OakBarn Brewery has seen it in action.
// perks: done = works in Skynet now; outside = done by OakBarn Brewery outside Skynet; coming = not built yet.
export const PATRON_LEVELS = [
  { key: 'patron', name: 'Patron', price: '$10 every 6 months', perks: [
    { key: 'feature', name: 'Request a Feature', text: 'Ask the OakBarn Brewery team for a new feature, straight from ☰ Menu > Request a Feature.', state: 'done' },
    { key: 'releases', name: 'Email alert for new Releases', text: 'An email when a new Skynet comes out. Sign up on oakbarnbrewery.com; it is sent by OakBarn Brewery, never by your Brain.', state: 'outside' },
    // Panel Update 10, items 4, 5g, 5h (OakBarn Brewery, 2026-11-23: "Brewery Name Becomes a Patron Perk. If Not a Patron Put in Skynet
    // Panel"; picked on a card: build it now, and a non-Patron's new Process gets a Copyright with no name)
    { key: 'breweryname', name: 'Your Brewery Name', text: 'Your Brewery Name on every Tab\'s Menu Bar and the Process Editor, and as the Copyright and "Created by" of every new Process. Not a Patron: the Menu Bar shows Skynet Panel.', state: 'done' },
    { key: 'sendpump', name: 'Send your pump to OakBarn Brewery', text: 'Send a pump you made to become a Skynet pump that every brewer gets (coming with My Pumps).', state: 'coming' },
  ] },
];
export const levelOf = key => PATRON_LEVELS.find(l => l.key === key) ?? null;

// Short Patron codes (Rule 12.4, OakBarn Brewery 2026-12-22: "can we make the code less obtuse maybe 12 char"; "Short for montly
// codes"; "Have the hand made parton codes 12 char as well"): 12 letters like K7PM-4QXR-9TWD, with no letters that look alike
// (no 0/O, 1/I/L). The Brain knows them only scrambled (lib/patroncodes.js, made by tools/patron-codes.js), so the plain codes
// are never in this public repo.
//  - Monthly codes: one per month, on the Patron thank-you page; each works from the end of the month before to the end of the
//    6th month after.
//  - Hand codes: spare codes OakBarn Brewery hands out one by one; each works for 6 months from the day it is first saved on this
//    Brain, and can be saved until its last day.
export const SHORT_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const SHORT_NAME = '';   // a short code holds no name: the Patron types a Brewery Name, else the Menu Bar shows Skynet Panel
const shortForm = code => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const shortHash = code => crypto.createHash('sha256').update('skynet-patron:' + shortForm(code)).digest('hex');
export const isShortCode = code => new RegExp(`^[${SHORT_ALPHABET}]{12}$`).test(shortForm(code));
const dayOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function plus6Months(day) {
  const [y, m, d] = day.split('-').map(Number), end = new Date(y, m - 1 + 6, d);
  if (end.getDate() !== d) end.setDate(0);   // Aug 31 -> Feb 28/29
  return dayOf(end);
}

// read a Patron code: { ok, name, level, expires, active, error }. startedOn: the day a hand code was first saved here.
export function readCode(code, now = Date.now(), publicKey = PATRON_PUBLIC_KEY, lists = { monthly: MONTHLY_CODES, hand: HAND_CODES }, startedOn = '') {
  const bad = error => ({ ok: false, active: false, error });
  if (isShortCode(code)) {
    const h = shortHash(code), month = lists.monthly.find(r => r[0] === h), hand = lists.hand.find(r => r[0] === h);
    let from, exp;
    if (month) [, from, exp] = month;
    else if (hand) {
      from = startedOn || dayOf(now); exp = plus6Months(from);
      if (!startedOn && from > hand[1]) return bad('That Patron code is too old to start now. Please ask OakBarn Brewery for a new one.');
    } else return bad('That Patron code is not known. Check each letter, or copy it again from the Patron thank-you page.');
    const start = Date.parse(from + 'T00:00:00'), end = Date.parse(exp + 'T23:59:59');
    return { ok: true, name: SHORT_NAME, level: 'patron', levelName: levelOf('patron').name, expires: exp, starts: from, hand: !!hand, notYet: now < start, active: now >= start && now <= end, id: h.slice(0, 12) };
  }
  const parts = String(code ?? '').replace(/\s+/g, '').split('.');
  if (parts.length !== 3 || parts[0] !== PREFIX) return bad('That is not a Patron code. Copy the whole code OakBarn Brewery gave you.');
  let p;
  try {
    const key = crypto.createPublicKey({ key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki' });
    if (!crypto.verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), key, Buffer.from(parts[2], 'base64url'))) return bad('That Patron code is not from OakBarn Brewery, or a letter of it was changed.');
    p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch { return bad('That Patron code is not from OakBarn Brewery, or a letter of it was changed.'); }
  const level = levelOf(p.lvl);
  if (!level || !/^\d{4}-\d{2}-\d{2}$/.test(p.exp || '')) return bad('That Patron code is not for this Skynet. Please ask OakBarn Brewery for a new one.');
  if (p.from !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(p.from)) return bad('That Patron code is not for this Skynet. Please ask OakBarn Brewery for a new one.');
  const end = Date.parse(p.exp + 'T23:59:59'), start = p.from ? Date.parse(p.from + 'T00:00:00') : 0;
  return { ok: true, name: String(p.n || '').slice(0, 60), level: level.key, levelName: level.name, expires: p.exp, starts: p.from || '', notYet: now < start, active: now >= start && now <= end, id: String(p.id || '') };
}

// make a Patron code (OakBarn Brewery only: it needs the private key)
// starts (optional): the first day the code works, like 2027-01-01
export function makeCode({ name, level = 'patron', expires, starts, privateKeyPem }) {
  if (!levelOf(level)) throw new Error('Unknown level: ' + level);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expires || '')) throw new Error('The end date must look like 2027-05-15');
  if (starts !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(starts)) throw new Error('The start date must look like 2027-01-01');
  const data = { n: String(name || '').slice(0, 60), lvl: level, exp: expires, id: crypto.randomBytes(6).toString('hex') };
  if (starts) data.from = starts;
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.sign(null, Buffer.from(`${PREFIX}.${body}`), crypto.createPrivateKey(privateKeyPem)).toString('base64url');
  return `${PREFIX}.${body}.${sig}`;
}

// The Patron code this Brain has (data/patron.json)
export class Patron {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'patron.json');
    this.dataDir = dataDir;
    let j = {}; try { j = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { }
    this.code = j.code || '';
    this.used = j.used || {};   // short codes saved here: their hash -> the day each was first saved (each works once only)
  }
  status(now = Date.now()) {
    const r = this.code ? readCode(this.code, now, undefined, undefined, isShortCode(this.code) ? this.used[shortHash(this.code)] || '' : '') : { ok: false, active: false };
    return { ...r, hasCode: !!this.code, levels: PATRON_LEVELS };
  }
  // what the code unlocks now
  has(perk, now = Date.now()) { const s = this.status(now); return !!(s.active && levelOf(s.level)?.perks.some(p => p.key === perk)); }
  // Every short code is used once only on a Brain (OakBarn Brewery, 2026-12-22: "a code needs to be able to reset the 6 months no
  // nanny only once"; "That is any parton code use once only"): saving it again is refused, unless it is the code in use now.
  set(code, now = Date.now()) {
    if (isShortCode(code) && this.used[shortHash(code)] && shortHash(code) !== shortHash(this.code)) throw new Error('That Patron code was already used on this Brain. Each Patron code works once only.');
    const r = readCode(code, now, undefined, undefined, isShortCode(code) ? this.used[shortHash(code)] || '' : '');
    if (!r.ok) throw new Error(r.error);
    if (r.notYet) throw new Error(`That Patron code starts on ${r.starts}. Paste it on or after that day.`);
    if (!r.active) throw new Error(`That Patron code ended on ${r.expires}. Please use your new code.`);
    if (isShortCode(code)) this.used[shortHash(code)] ||= r.starts;
    this.code = isShortCode(code) ? shortForm(code).replace(/(.{4})(?=.)/g, '$1-') : String(code).replace(/\s+/g, '');
    this._write();
    return r;
  }
  clear() { this.code = ''; this._write(); }
  _write() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify({ code: this.code, used: this.used }, null, 2), { mode: 0o600 });
  }
}
