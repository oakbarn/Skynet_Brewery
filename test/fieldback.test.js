// Rule 2.88 (OakBarn Brewery, 2026-12-21: "Fields should never be transparent. They should have a Back Color"): every field (a typing
// box, a dropdown, a text area) in the Panel and the Importer has a solid back color. Nothing behind it may show through: no
// see-through background (transparent, none, rgba/hsla with alpha under 1, #rrggbbaa) and no opacity under 1 on the field itself.
// His picture: a red (must) 10B. Igniter dropdown on Choose, grown over its own label (Rule 2.79), showed "10B. Igniter" through
// its see-through red. Greyed fields are greyed with muted words on a solid box, never with opacity.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';

const pub = path.join(import.meta.dirname, '..', 'public');
const CSS = ['style.css', 'importer/importer.css', 'vendor/pickr/classic.min.css'].map(f => path.join(pub, f));
// the only two fields that take the back color of the box they sit in (their box is solid)
const ALLOWED = new Set([
  '#code', '#cfgCode',      // the Process editor: the typing layer sits on its colored layer (the words' colors), in a solid box
  '.el .vl .svIn',          // a Set Value typed on a Tab: inside the Widget's own Value box, which has the Widget's Back color (Rule 2.7)
]);

// the classes JS puts on fields (h('input' | 'select' | 'textarea', { class: ... })), not on ticks, switches, sliders or color wells
const jsFiles = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'vendor' ? [] : jsFiles(path.join(d, e.name))) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const NOT_FIELD_TYPE = /type:\s*'(checkbox|radio|range|color|file|button|submit|image|reset|hidden)'/;
const fieldClasses = new Set();
for (const f of jsFiles(pub)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/h\('(?:input|select|textarea)',\s*\{([^{}]{0,400})\}/g)) {
  if (NOT_FIELD_TYPE.test(m[1])) continue;
  const c = m[1].match(/class:\s*'([^'$]+)'/); if (c) for (const k of c[1].split(/\s+/)) if (/^[\w-]+$/.test(k)) fieldClasses.add(k);
}
// and the fields the Importer writes as HTML (<select class="pf" ...>)
for (const f of jsFiles(pub)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/<(?:input|select|textarea)\b([^>]{0,400})>/g)) {
  if (/type="(checkbox|radio|range|color|file|button|submit|image|reset|hidden)"/.test(m[1])) continue;
  const c = m[1].match(/class="([^"$]+)"/); if (c) for (const k of c[1].split(/\s+/)) if (/^[\w-]+$/.test(k)) fieldClasses.add(k);
}
// a class JS also puts on other things (a label, a span: .greyed) is not a field's own class; a rule on it is checked by its tag
for (const f of jsFiles(pub)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/h\('(?!input'|select'|textarea')[\w-]+',\s*\{([^{}]{0,400})\}/g)) {
  const c = m[1].match(/class:\s*'([^'$]+)'/); if (c) for (const k of c[1].split(/\s+/)) fieldClasses.delete(k);
}
assert.ok(fieldClasses.size > 20, `found the field classes (${fieldClasses.size})`);

const lastPart = s => s.trim().split(/\s*[\s>+~]\s*(?![^(\[]*[)\]])/).pop();
const notFieldSel = s => /type=["']?(checkbox|radio|range|color|file|button|submit|image|reset|hidden)/.test(s) || /::?(selection|placeholder|picker|after|before|checkmark|-webkit|-moz|-ms)/.test(s) || /\boption\b/.test(s);
// a rule on anything (label.greyed + *, .row > :first-child) reaches a field too, unless it leaves fields out with :not(input, select, ...)
const anyThing = p => /^(\*$|:(not|first|last|nth|only)\b)/.test(p) && !/:not\([^)]*\binput\b[^)]*\bselect\b/.test(p);
const isField = s => { if (notFieldSel(s)) return false; const p = lastPart(s);
  return anyThing(p) || /^(input|select|textarea)\b/.test(p) || !/^[a-z]/i.test(p) && [...p.matchAll(/\.([\w-]+)/g)].some(m => fieldClasses.has(m[1])); };
const ALPHA = '(0?\\.\\d+|0|\\d{1,2}(\\.\\d+)?%)';
const seeThrough = v => /\b(transparent|none|inherit|unset|initial|revert)\b/.test(v.replace(/url\([^)]*\)/g, '')) && !/^\s*(#|rgb|hsl|color-mix|var|linear)/.test(v) && !/\b(#[0-9a-f]{3,6}|rgb\(|var\()/i.test(v)
  || new RegExp(`(rgba?|hsla?)\\([^)]*[,/]\\s*${ALPHA}\\s*\\)`).test(v) || /#[0-9a-f]{6}(?!ff)[0-9a-f]{2}\b/i.test(v) || /#[0-9a-f]{3}(?!f)[0-9a-f]\b/i.test(v)
  || /color-mix\([^)]*\btransparent\b/.test(v);
// a field hidden on purpose (opacity 0: the real switch box under a drawn switch) is not a see-through field
const fades = v => { const n = parseFloat(v); return n > 0 && n < 1; };

const bad = [];
for (const file of CSS) {
  const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sels = m[1].split(/,(?![^(]*\))/).map(s => s.trim()).filter(s => s && !s.startsWith('@') && !ALLOWED.has(s) && isField(s));
    if (!sels.length) continue;
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':'); if (i < 0) continue;
      const prop = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).replace(/!important/, '').trim();
      if ((prop === 'background' || prop === 'background-color') && seeThrough(val) || prop === 'opacity' && fades(val))
        bad.push(`${path.relative(pub, file)}:${css.slice(0, m.index + m[1].search(/\S/)).split('\n').length}  ${sels.join(', ')} { ${prop}: ${val} }`);
    }
  }
}
assert.deepEqual(bad, [], `fields with a see-through back color (Rule 2.88):\n${bad.join('\n')}`);

// a field's style set in JS: no see-through back color or fading there either
const inline = [];
for (const f of jsFiles(pub)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/h\('(?:input|select|textarea)',\s*\{([^{}]{0,400})\}/g)) {
  const st = m[1].match(/style:\s*'([^']*)'/)?.[1] ?? '';
  for (const d of st.split(';')) { const i = d.indexOf(':'); if (i < 0) continue; const prop = d.slice(0, i).trim(), val = d.slice(i + 1).trim();
    if ((prop === 'background' || prop === 'background-color') && seeThrough(val) || prop === 'opacity' && fades(val)) inline.push(`${path.relative(pub, f)}: ${d.trim()}`); }
}
assert.deepEqual(inline, [], `fields made see-through in JS (Rule 2.88):\n${inline.join('\n')}`);

// the red of a must dropdown (still on Choose, None) is solid: the same red mixed into the box color, never see-through
const style = fs.readFileSync(CSS[0], 'utf8');
assert.match(style, /select\.valveNoneSel \{[^}]*background-color: color-mix\(in srgb, #d32f2f 28%, var\(--panel2\)\)/, 'a must dropdown is solid red');
console.log(`field back colors ok (${fieldClasses.size} field classes checked)`);
