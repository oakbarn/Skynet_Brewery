// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// BruControl Inspectors become Skynet Widgets in ☰ Menu > Import my Tabs and Processes (OakBarn Brewery, 2026-12-20, spelling fixed:
// "I would say that Inspectors are Screen Display of a Variable. Most replaced by Clones or Value or Text Widgets"; "Also Time and Date
// Time"; "There is always an associated Script with a variable and in that script would be where it gets its value"; "Do that as it was
// mostly to show a variable (that had to have its type and value set in the Script that was one of the Attributes of an Inspector)";
// "Likely mostly Widget types as an Inspector could not display a Graphic except as a Background"; and it is done in this Panel step,
// not in the Importer, Rule 15.5).
//
// A BruControl Inspector is a Script element with a Variable Name: it shows that variable of its Script. Its Script says what kind of
// variable it is (new value / new string / new time / new datetime / new onoff), and so which Skynet Widget shows it:
//   value -> Value Widget, string -> Text Widget, time -> Time Widget, datetime -> DateTime Widget, onoff -> LED Widget.
// A variable the Script only ever fills from one Device ("x = "Mash Tun Temp" value") becomes a Clone of that Device instead.
// A variable its Script never makes or fills (or only with a blank) shows nothing but its Label: a Text Widget with no text, or, when
// it had background pictures (OakBarn Brewery's insp_ pictures), a Picture Widget with those pictures.
// The Process made from the Script then sets the Widget after each line that sets the variable (lib/ownimport.js translateScript).
// Fixed code rules only (OakBarn Brewery, 2026-12-17: "It all needs to be independent of AI").

const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const code = l => l.replace(/\/\/.*$/, '');
// BruControl's variable kinds -> the Widget each one becomes (WIDGET_TYPE_IDS letters in public/naming.js)
export const INSPECTOR_KINDS = {
  value: { type: 'valueWidget', code: 'VAL', word: 'Value Widget' },
  string: { type: 'text', code: 'TXT', word: 'Text Widget' },
  time: { type: 'timeWidget', code: 'TM', word: 'Time Widget' },
  datetime: { type: 'dateTimeWidget', code: 'DT', word: 'DateTime Widget' },
  onoff: { type: 'led', code: 'LED', word: 'LED Widget' },
};
// an Inspector that showed only its Label over its background pictures becomes a Picture Widget with those pictures
export const INSPECTOR_PICTURE = { type: 'picture', code: 'PIX', word: 'Picture Widget' };
const KIND_WORDS = { value: 'value', string: 'string', time: 'time', timespan: 'time', datetime: 'datetime', onoff: 'onoff', bool: 'onoff', boolean: 'onoff' };

// the lines of a Script that set the variable: v = ..., v += ..., v -= ..., v++, v-- (comments left out; == is a test, not a set)
export const setsRe = v => new RegExp(`^\\s*${reEsc(v)}\\s*(?:=(?!=)|\\+=|-=|\\*=|/=|\\+\\+|--)`, 'i');

// What one Inspector shows, from its Script's text: { kind, decl, sets: [lines], constant, source, precision }
//   kind: the Widget kind key above ('' when the Script never makes the variable); constant: the one plain text every set line gives
//   (a "label only" Inspector, such as vSBlank = " "), so no Process line is needed; source: the one quoted name every set line copies
//   ("x = "Name" value"), a Device candidate for a Clone; precision: "v precision = 1" (how many decimals BruControl showed).
export function inspectorPlan(variable, text) {
  const v = String(variable ?? '').trim();
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map(code);
  const out = { kind: '', decl: false, sets: [], constant: null, source: '', precision: null };
  if (!v) return out;
  const decl = new RegExp(`^\\s*(?:new|declare)\\s+(\\w+)\\s+${reEsc(v)}\\b`, 'i');
  for (const l of lines) { const m = decl.exec(l); if (m && KIND_WORDS[m[1].toLowerCase()]) { out.kind = KIND_WORDS[m[1].toLowerCase()]; out.decl = true; break; } }
  const set = setsRe(v);
  out.sets = lines.filter(l => set.test(l)).map(l => l.trim());
  const prec = new RegExp(`^\\s*${reEsc(v)}\\s+precision\\s*=\\s*(\\d+)`, 'i');
  for (const l of lines) { const m = prec.exec(l); if (m) out.precision = Math.min(6, +m[1]); }
  const lit = new RegExp(`^${reEsc(v)}\\s*=\\s*"([^"]*)"\\s*;?$`, 'i'), src = new RegExp(`^${reEsc(v)}\\s*=\\s*"([^"]+)"\\s*\\.?\\s*value\\s*;?$`, 'i');
  const lits = out.sets.map(l => lit.exec(l)?.[1]);
  if (out.sets.length && lits.every(x => x !== undefined) && new Set(lits).size === 1) out.constant = lits[0];
  else if (!out.sets.length) out.constant = '';
  const srcs = out.sets.map(l => src.exec(l)?.[1]);
  if (out.sets.length && srcs.every(Boolean) && new Set(srcs.map(s => s.toLowerCase())).size === 1) out.source = srcs[0];
  return out;
}

// A temperature Delta (Rule 2.90; OakBarn Brewery, 2026-12-23, the MashTempDelta Inspector on his Brew Day Workspace): a value whose
// name says Delta and whose every set line takes one temperature from another ("Mash Tun Temp" value - "StrikeTemp" value). Its
// Value Widget gets Temperature Delta On, so it shows Cold / On Temp / Hot on Blue / Green / Red; its own Process still sets it.
export const isDeltaPlan = (variable, plan) => /delta/i.test(String(variable ?? '')) && plan?.kind === 'value' && !!plan.sets?.length
  && plan.sets.every(l => /temp/i.test(l) && /\S\s+-\s+\S/.test(l));

// Each set line gets a line after it that copies the variable into its Widget: wgt_VAL_Delta_BD = MashTempDelta.
// sets: [{ variable, widget }] for this Script. Run on the Script's own text, before the other passes (they then see a plain line).
export function addWidgetSets(lines, sets) {
  if (!sets?.length) return lines;
  return lines.flatMap(l => {
    const c = code(l);
    const hits = sets.filter(s => setsRe(s.variable).test(c));
    if (!hits.length) return [l];
    const ind = /^\s*/.exec(l)[0];
    return [l, ...hits.map(s => `${ind}${s.widget} = ${s.variable}`)];
  });
}
