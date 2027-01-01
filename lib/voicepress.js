// Voice buttons over the web (OakBarn Brewery, 2027-01-01: "create a totally free siri voice control as a simple no cost solution to
// voice commands and use the no boil as the test because it would only need a few commands"; Rule 6.64).
// A plain web call, GET or POST /api/voice/<button>?key=<Voice key>, presses one of the buttons a brewer presses on a Brew Day, with no
// MQTT and no Home Assistant: an iPhone Shortcut ("Hey Siri, Brew Done"), or any hub that can call a web address. The answer is plain
// text, a short sentence Siri can say back ("Done: Add the malt. Now: Shake the fermentor.").
// Each button does exactly what its MQTT command does (Rule 6.14), through the same engine and store calls, so they behave the same:
// Done, Override, Alarm Off, Acknowledge, Manual Valve Set. Advance presses the Brew Day's Advance button while it shows (Fritz,
// 2026-12-02: "Any Button that requires a Press needs a Voice Command"). Status only says what is waiting; it changes nothing.

import { VOICE_BUTTONS, VOICE_BUTTON_IDS, VOICE_WORDS } from '../public/voicebuttons.js';
export { VOICE_BUTTONS, VOICE_BUTTON_IDS };
// the spoken words of the one Shortcut for everything: the button they name, or '' (the longest way of saying it wins)
export function wordsToButton(words) {
  const w = String(words ?? '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!w) return '';
  let best = '', len = 0;
  for (const [id, ways] of VOICE_WORDS) for (const s of ways) if (` ${w} `.includes(` ${s} `) && s.length > len) { best = id; len = s.length; }
  return best;
}

// a label as a short spoken sentence: no line breaks, no emoji or signs Siri would read out, at most about 200 letters
export function spoken(text, max = 200) {
  let t = String(text ?? '').replace(/\{[^}]*\}/g, ' ').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
  if (t.length > max) { const cut = t.slice(0, max); const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? ')); t = end > 60 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + ' ...'; }
  return t && !/[.!?…]$/.test(t) ? t + '.' : t;
}

// the Advance buttons showing now (a Brew Day waits on one), each with its Brew Day step words
function advances(store) {
  const out = [];
  for (const e of store.config.elements ?? []) {
    if (e?.type !== 'switch' || !/^wgt_SW_Advance_/.test(String(e.name ?? ''))) continue;
    let vis, on; try { vis = store.getProp(e.name, 'visibility'); on = store.getProp(e.name, 'state'); } catch { continue; }
    if (vis === 'hidden' || on) continue;
    out.push({ name: e.name, step: stepWords(store, e.name.slice('wgt_SW_Advance_'.length)) });
  }
  return out;
}
// the words on a Brew Day step panel (Rule 16.19): its Tab's Step text
function stepWords(store, tab) {
  for (const n of [`wgt_TXT_Step~Text~Top_${tab}`, `wgt_TXT_Step~text_${tab}`]) { try { const v = store.getProp(n, 'value'); if (v) return String(v); } catch { } }
  return '';
}
function firstStep(store) {
  for (const e of store.config.elements ?? []) { const m = /^wgt_SW_Advance_(.+)$/.exec(String(e?.name ?? '')); if (m) { const w = stepWords(store, m[1]); if (w) return w; } }
  return '';
}
// the pop-ups a Process waits on that Done can press, and the ones a person must answer on a screen
function asks(engine, valvesOnly = false) {
  const all = [...(engine.valveAsks?.values() ?? [])].filter(a => !a.done).sort((x, y) => x.since - y.since);
  const doneable = engine.doneableAsks?.(valvesOnly) ?? [];
  const person = all.filter(a => !doneable.includes(a) && !a.api && !a.noHold);
  return { doneable, person };
}
function alarmsOn(store) {
  const on = [];
  for (const el of store.config.elements ?? []) {
    if (el?.type !== 'alarm' || el.kind === 'sound') continue;
    let a; try { a = store.getProp(el.name, 'active'); } catch { continue; }
    if (a) on.push(el.label || el.name);
  }
  return on;
}

// What is waiting, as one or two spoken sentences (Status, and the "Now:" after each press)
export function voiceStatus({ store, engine }) {
  const { doneable, person } = asks(engine), adv = advances(store), alarms = alarmsOn(store), say = [];
  if (alarms.length) say.push(`Alarm On: ${spoken(alarms[0], 80).replace(/\.$/, '')}${alarms.length > 1 ? ` and ${alarms.length - 1} more` : ''}.`);
  if (doneable.length) say.push(`Waiting for Done: ${spoken(doneable[0].label)}`);
  else if (person.length) say.push(`A pop-up on the screen needs you: ${spoken(person[0].label)}`);
  else if (adv.length) say.push(`Waiting for Advance: ${spoken(adv[0].step) || 'the Brew Day step.'}`);
  if (!say.length) {
    const running = [...(engine.running?.keys() ?? [])].filter(n => engine.classOf?.(n) !== 'looper');
    const step = running.length ? firstStep(store) : '';
    say.push(step ? `Nothing is waiting. ${spoken(step)}` : running.length ? 'Nothing is waiting.' : 'Nothing is waiting, and no Process is running.');
  }
  return say.join(' ');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Press one button. acknowledge(): closes the ✔ Acknowledge pop-ups (server.js, the same as MQTT's). pause: how long to let the Brew Day
// move on before saying what comes next. Returns { ok, pressed, text }: ok false = the button was not pressed (nothing was waiting).
export async function voicePress(button, { store, engine, acknowledge, name = '', pause = 1500 }) {
  const b = String(button ?? '').toLowerCase().replace(/[\s_-]/g, '');
  const next = async lead => { if (pause) await sleep(pause); return { ok: true, pressed: b, text: `${lead} Now: ${voiceStatus({ store, engine })}` }; };
  const no = text => ({ ok: false, pressed: '', text });
  if (b === 'status') return { ok: true, pressed: '', text: voiceStatus({ store, engine }) };
  // Step Complete (OakBarn Brewery, 2027-01-01): one press does one thing. The oldest Done pop-up (a Process alarm's ask too) first,
  // else Advance while the Brew Day waits on it. Never a timer or temperature wait (that stays Override), never a pop-up that needs typing
  // or a choice.
  if (b === 'step') {
    if (asks(engine).doneable.length) return voicePress('done', { store, engine, acknowledge, name: '', pause });
    if (advances(store).length) return voicePress('advance', { store, engine, acknowledge, pause });
    return no(`Nothing was pressed: no step is waiting for you. ${voiceStatus({ store, engine })}`);
  }
  if (b === 'done' || b === 'valveset') {
    const valves = b === 'valveset', waiting = asks(engine, valves).doneable[0];
    const why = engine.pressDone?.(name, valves) ?? 'not available';
    if (why) return no(`Nothing was pressed: ${why}. ${voiceStatus({ store, engine })}`);
    engine.print?.('system', `Voice (web): ${valves ? 'Manual Valve Set' : 'Done'}`);
    return next(`Done: ${spoken(waiting?.label ?? '', 120) || 'pressed.'}`);
  }
  if (b === 'advance') {
    const adv = advances(store);
    if (!adv.length) return no(`Nothing was pressed: no Advance button is showing. ${voiceStatus({ store, engine })}`);
    store.setProp(adv[0].name, 'state', true, 'voice');
    engine.print?.('system', `Voice (web): Advance (${adv[0].name})`);
    return next('Advance pressed.');
  }
  if (b === 'override') {
    const moved = engine.override?.('voice', name) ?? [];
    if (!moved.length) return no(moved.locked?.length ? 'Override was just pressed. Wait a few seconds, then say it again.' : 'Nothing was pressed: no Process was waiting.');
    return next('Override pressed.');
  }
  if (b === 'alarmoff') {
    const n = store.alarmOff?.();
    if (!n) return no('No Alarm was On.');
    const el = store.get?.(n);
    engine.print?.('system', `Voice (web): Alarm Off: ${n}`);
    return next(`Alarm Off: ${spoken(el?.label || n, 80)}`);
  }
  if (b === 'acknowledge') {
    acknowledge?.(); engine.print?.('system', 'Voice (web): Acknowledge');
    return next('Acknowledged.');
  }
  return no(`Skynet has no voice button "${button}". It has ${VOICE_BUTTON_IDS.join(', ')}.`);
}
