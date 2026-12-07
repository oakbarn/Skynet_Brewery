// Rule 2.79 (2026-12-06): Enter in a dropdown goes to the next field, it does not open the choices
import assert from 'node:assert/strict';
import { ddlbEnter, nextField } from '../public/ddlbgrow.js';

const field = (tagName, extra = {}) => ({ tagName, type: tagName === 'SELECT' ? 'select-one' : 'text', disabled: false, tabIndex: 0, dataset: {}, offsetParent: {}, multiple: false, size: 0, focused: false, focus() { this.focused = true; }, ...extra });
const make = (fields, buttons = [], interview = false) => {
  const box = { querySelectorAll: q => q.startsWith('input') ? fields : buttons };
  for (const f of [...fields, ...buttons]) f.closest = q => q === '.setupDlg' && !interview ? null : box;
  return box;
};
const press = (target, more = {}) => { const ev = { key: 'Enter', target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...more }; ddlbEnter(ev); return ev; };

// a dropdown: Enter goes on to the next field and the list does not open
const a = field('SELECT'), hid = field('INPUT', { offsetParent: null }), off = field('INPUT', { disabled: true }), b = field('INPUT'), ok = field('BUTTON');
make([a, hid, off, b], [ok]);
const ev = press(a);
assert.ok(ev.defaultPrevented, 'Enter does not open the choices'); assert.ok(b.focused, 'Enter goes to the next field (hidden and greyed out passed by)');
// the last field: Enter goes to the main button (Next, Save, OK)
const c = field('SELECT'), next = field('BUTTON'); make([c], [next]);
press(c); assert.ok(next.focused);
assert.equal(nextField(c), next);
// already handled by the dialog itself (Rule 18.20), another key, Alt+Enter, a text box or a list box: left alone
const d = field('SELECT'), e = field('INPUT'); make([d, e]);
press(d, { defaultPrevented: true }); assert.ok(!e.focused);
assert.ok(!press(d, { key: 'ArrowDown' }).defaultPrevented);
assert.ok(!press(d, { altKey: true }).defaultPrevented);
assert.ok(!press(e).defaultPrevented);
assert.ok(!press(field('SELECT', { multiple: true })).defaultPrevented);
// a part that was not ticked (still None) is passed by Enter; one with a place picked stops it (2026-12-06)
{ const s1 = field('SELECT'), skip = field('SELECT', { value: 'none', dataset: { enterSkip: '1' } }), blank = field('SELECT', { value: '', dataset: { enterSkip: '1' } }),
    picked = field('SELECT', { value: 'fhr', dataset: { enterSkip: '1' } }), nx = field('BUTTON');
  make([s1, skip, blank, picked], [nx]); press(s1); assert.ok(picked.focused && !skip.focused, 'None passed by, a picked place stops Enter');
  make([s1, skip], [nx]); press(s1); assert.ok(nx.focused, 'all None after it: Enter goes to Next'); }
{ const fs = await import('node:fs'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const k of ["'sight', '6. Sight Gauge'", "'volSensor', '7. Volume Pressure Sensor'", "'float1', '8. Float/Level 1'", "'float2', '9. Float/Level 2'", "'_h2', '10B. Heater 2'", "'steam', '12. Steam Slayer'", "'herms', '13. HERMS Coil (Immersion)'"])
    assert.match(app, new RegExp(`\\[${k.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}, 'sel', [A-Z0-9_]+, (true|false), false, \\{ enterSkip: true,`), k);
  assert.equal((app.match(/\['sparge', '11\. Sparge Return', 'sel', POT_SPARGE, true, false, \{ enterSkip: true,/g) || []).length, 2, 'Sparge Return, both heat rows');
  assert.match(app, /if \(x\?\.enterSkip && out\[1\]\)/); }
// a typed box in the Setup Interview (a pump's Label): Enter goes on to the next field (2026-12-06, his Pump 1 picture)
{ const lbl = field('INPUT'), vc = field('INPUT', { disabled: true }), sel = field('SELECT'), nx = field('BUTTON');
  make([lbl, vc, sel], [nx], true); assert.ok(press(lbl).defaultPrevented); assert.ok(sel.focused, 'the Label: Enter goes to the next field');
  const cb = field('INPUT', { type: 'checkbox' }); make([cb, sel], [nx], true); assert.ok(!press(cb).defaultPrevented, 'a Tick Box: left alone'); }
console.log('ddlbenter ok');
