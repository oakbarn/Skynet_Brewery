// Rule 2.79 (2026-12-06): Enter in a dropdown goes to the next field, it does not open the choices
import assert from 'node:assert/strict';
import { ddlbEnter, nextField } from '../public/ddlbgrow.js';

const field = (tagName, extra = {}) => ({ tagName, type: tagName === 'SELECT' ? 'select-one' : 'text', disabled: false, tabIndex: 0, dataset: {}, offsetParent: {}, multiple: false, size: 0, focused: false, focus() { this.focused = true; }, ...extra });
const make = (fields, buttons = []) => {
  const box = { querySelectorAll: q => q.startsWith('input') ? fields : buttons };
  for (const f of [...fields, ...buttons]) f.closest = () => box;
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
console.log('ddlbenter ok');
