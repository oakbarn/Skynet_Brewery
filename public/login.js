// Sign-in page, first-time setup of the admin account, and "Forgot password?" with the recovery code
import { addEyes } from './eye.js';
import { addKey } from './genpw.js';
const LOGIN_TITLE = 'Skynet Panel';      // the sign-in page's title
const $ = s => document.querySelector(s);
let mode = 'login';            // login | setup | forgot | code (sign in with a code sent by email or text)
let codeSent = false;
let st = {};

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.error || r.statusText);
  return d;
}

function setMode(m) {
  mode = m; codeSent = false;
  $('#lgError').textContent = '';
  const newPw = m === 'setup' || m === 'forgot';
  $('#lgPassRow').classList.toggle('hidden', m === 'code');
  $('#lgPass').required = m !== 'code';
  $('#lgOtpRow').classList.add('hidden');
  $('#lgCodeLink').classList.toggle('hidden', m !== 'login' || !st.codeSignIn);
  $('#lgCodeRow').classList.toggle('hidden', m !== 'forgot');
  $('#lgPass2Row').classList.toggle('hidden', !newPw);
  // the admin's password rules (Settings > Password rules), next to the new-password box
  const rules = st.passwordRules;
  $('#lgRules').textContent = rules?.text ?? '';
  $('#lgRules').classList.toggle('hidden', !newPw || !rules);
  for (const i of ['#lgPass', '#lgPass2']) {
    if (newPw && rules) $(i).maxLength = rules.max; else $(i).removeAttribute('maxlength');
  }
  // Skynet's own key: makes a strong password (a browser's own key needs sync, which the clean window never uses, Rule 9.8)
  keyBtn?.classList.toggle('hidden', !newPw);
  keyBtn?.parentElement.classList.toggle('keyOff', !newPw);
  $('#lgGenNote').classList.add('hidden');
  $('#lgPassLabel').textContent = m === 'forgot' ? 'New password' : 'Password';
  $('#lgPass').autocomplete = newPw ? 'new-password' : 'current-password';
  if (m === 'setup') freshSetupBoxes();
  $('#lgForgot').classList.toggle('hidden', m !== 'login');
  $('#lgBack').classList.toggle('hidden', m !== 'forgot' && m !== 'code');
  $('#lgBtn').textContent = { login: 'Sign in', setup: 'Create admin account', forgot: 'Set new password', code: 'Send me a code' }[m];
  $('#lgIntro').textContent = {
    login: 'Sign in to use the panel.',
    setup: st.setupAllowed
      ? 'Step 1 of 2: choose a user name and password for the admin account. Next you get a recovery code to save, in case you forget the password.'
      : 'This panel has no accounts yet. Create the admin account from a computer or phone on your home network first.',
    forgot: st.setupAllowed
      ? 'Enter your user name, the recovery code you wrote down, and a new password. Not the admin? Your admin can also set a new password for you in Settings > Users.'
      : 'Password recovery only works from your home WiFi or through Tailscale. Connect to one of those and try again, or ask your admin to set a new password for you.',
    code: 'Type your user name. We send a 6-digit code to the email or mobile number saved for you in Settings > My account.',
  }[m];
  const locked = (m === 'setup' || m === 'forgot') && !st.setupAllowed;
  $('#loginForm').querySelectorAll('input,button').forEach(e => e.disabled = locked);
  $('#lgName').focus();
}

// Admin setup (a new install or the installer's Start Fresh, Rule 9.8) starts with empty boxes. The panel itself keeps no
// old names there; a browser that saved a password for this address (Chrome, Edge, Safari), or that syncs saved passwords
// in from a Microsoft or Google account a while later, would fill in the old user name and password. So the boxes are
// marked as a new account, and for as long as setup is open any box the person has not clicked, typed or pasted in is kept
// empty. A browser may hide a filled-in password from the page, so an untouched box is emptied whatever it shows.
let freshTimer = null;
function freshSetupBoxes() {
  const name = $('#lgName'), pass = $('#lgPass'), pass2 = $('#lgPass2');
  name.setAttribute('autocomplete', 'off'); name.name = 'new-admin-name';
  pass.setAttribute('autocomplete', 'new-password'); pass.name = 'new-admin-password';
  pass2.setAttribute('autocomplete', 'new-password');
  const touched = new Set();
  for (const i of [name, pass, pass2]) for (const ev of ['pointerdown', 'keydown', 'paste', 'pwgen']) i.addEventListener(ev, () => touched.add(i));
  // once the person is in the password box, the "again" box is theirs too: a browser's "Suggest strong password" fills both
  const clear = () => { for (const i of [name, pass, pass2]) if (!touched.has(i) && !(i === pass2 && touched.has(pass))) i.value = ''; };
  clear();
  clearInterval(freshTimer);
  freshTimer = setInterval(() => { if (mode !== 'setup' || touched.size === 3) clearInterval(freshTimer); else clear(); }, 200);
}

function showCode(code, name, isNew) {
  $('#loginForm').classList.add('hidden');
  $('#codeShow').textContent = code;
  $('#codeStep').classList.toggle('hidden', !!isNew);
  if (isNew) $('#codeTitle').textContent = 'Password changed. Save your NEW recovery code';
  codeText = `${LOGIN_TITLE} recovery code\n\nUser: ${name}\nRecovery code: ${code}\nMade: ${new Date().toLocaleString()}\n\n` +
    'If you forget your password: on the sign-in page tap "Forgot password?", type your user name, this code and a new password.\n' +
    'Each code works once; you then get a new one. Works from your home WiFi or Tailscale.\n' +
    'An admin can also set a new password for any user in Settings > Users.\n\n' +
    'OakBarn Brewery never emails you about your password. An email that says it is from us and asks you to reset it is a scam (phishing).\n';
  $('#codeBox').classList.remove('hidden');
  window.scrollTo(0, 0);
}
let codeText = '';
$('#codeSaved').onchange = ev => { $('#codeDone').disabled = !ev.target.checked; };
$('#codeDone').onclick = () => location.replace('/');
$('#codeCopy').onclick = async () => {
  // select the code (works on plain http pages too), then copy
  const r = document.createRange(); r.selectNodeContents($('#codeShow'));
  const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
  let done = false;
  try { done = document.execCommand('copy'); } catch { /* old way not allowed */ }
  if (!done) try { await navigator.clipboard.writeText($('#codeShow').textContent); done = true; } catch { /* not allowed either */ }
  $('#codeCopy').textContent = done ? 'Copied' : 'Selected: copy it';
};
$('#codeSave').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([codeText], { type: 'text/plain' }));
  a.download = 'BrewPanel-recovery-code.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#codePrint').onclick = () => window.print();

async function init() {
  st = await (await fetch('/auth/status')).json();
  if (st.user) return location.replace('/');
  // always Skynet Panel, never a Schema's name (OakBarn Brewery, 2026-11-29: "Use Skynet Panel not a schema")
  $('#lgTitle').textContent = LOGIN_TITLE;
  document.title = 'Sign in - ' + LOGIN_TITLE;
  setMode(st.setup ? 'setup' : 'login');
  // Approved Devices (Rule 8.6): this device signed in with a right password and waits for an Admin
  if (st.deviceWaiting) $('#lgError').textContent = 'This device is waiting for an Admin to approve it. Ask your Admin to open Settings > Approved Devices, then sign in again.';
}

$('#lgForgot').onclick = ev => { ev.preventDefault(); setMode('forgot'); };
$('#lgCodeLink').onclick = ev => { ev.preventDefault(); setMode('code'); };
$('#lgBack').onclick = ev => { ev.preventDefault(); setMode('login'); };

$('#loginForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  $('#lgError').textContent = '';
  const name = $('#lgName').value.trim(), password = $('#lgPass').value;
  try {
    if (mode !== 'login' && password !== $('#lgPass2').value) throw new Error('The two passwords are not the same');
    if (mode === 'code' && !codeSent) {
      const r = await post('/auth/code/send', { name });
      codeSent = true;
      $('#lgIntro').textContent = r.message;
      $('#lgOtpRow').classList.remove('hidden'); $('#lgOtp').focus();
      $('#lgBtn').textContent = 'Sign in';
      return;
    }
    if (mode === 'code') { await post('/auth/code/login', { name, code: $('#lgOtp').value }); return location.replace('/'); }
    if (mode === 'setup') return showCode((await post('/auth/setup', { name, password })).recoveryCode, name);
    if (mode === 'forgot') return showCode((await post('/auth/recover', { name, code: $('#lgCode').value, password })).recoveryCode, name, true);
    await post('/auth/login', { name, password });
    location.replace('/');
  } catch (e) { $('#lgError').textContent = e.message; }
});

addEyes();
const keyBtn = addKey($('#lgPass'), {
  also: [$('#lgPass2')],
  getRules: () => st.passwordRules,
  onFill: () => $('#lgGenNote').classList.remove('hidden'),
});
init().catch(e => { $('#lgError').textContent = 'Cannot reach the panel: ' + e.message; });
