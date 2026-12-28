// MQTT link: shares gGlobals whose .API is on (and any Globals left) and Devices with an MQTT broker (for example Mosquitto on the Pi),
// and announces them to Home Assistant so Google Home, Alexa and Apple Home (Siri) can use them.
// Built-in MQTT 3.1.1 client: nothing extra to install.
import { heatMethodKey } from '../public/heatmethod.js';
import { isElectronic, isIntegratedBurner } from '../public/gasburner.js';
import { voiceNames, tabVoices, TAB_VOICE_WORD } from '../public/apiname.js';
import net from 'node:net';
import tls from 'node:tls';
import { EventEmitter } from 'node:events';
import { plain, toBool, toStr } from './values.js';
import { mainProp } from './store.js';
import { apiPut } from './itemapi.js';
import { unseal } from './seal.js';
import { KEY, haIdOf } from './keys.js';

// ---------------------------------------------------------------- tiny MQTT 3.1.1 client
const enc = s => { const b = Buffer.from(String(s), 'utf8'); const l = Buffer.alloc(2); l.writeUInt16BE(b.length); return Buffer.concat([l, b]); };
function varLen(n) { const out = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; out.push(d); } while (n > 0); return Buffer.from(out); }
const packet = (type, flags, body) => Buffer.concat([Buffer.from([(type << 4) | flags]), varLen(body.length), body]);

export class MqttClient extends EventEmitter {
  // opts: host, port, tls, username, password, clientId, keepalive (s), will {topic, payload, retain}
  constructor(opts) {
    super();
    this.o = { port: opts.tls ? 8883 : 1883, keepalive: 30, ...opts };
    this.sock = null; this.connected = false; this.closed = false;
    this.buf = Buffer.alloc(0); this.nextId = 1; this.subs = new Set(); this.timer = null; this.retryMs = 2000;
  }
  start() { this.closed = false; this._open(); return this; }
  _open() {
    if (this.closed) return;
    this.buf = Buffer.alloc(0);          // a new connection starts clean (no half message left from the last one)
    const { host, port } = this.o;
    const s = this.o.tls ? tls.connect({ host, port, servername: host, rejectUnauthorized: this.o.tlsVerify !== false }) : net.createConnection({ host, port });
    this.sock = s;
    s.setTimeout(10000, () => s.destroy(new Error('No answer from the broker at ' + host + ':' + port)));
    s.once(this.o.tls ? 'secureConnect' : 'connect', () => s.write(this._connectPacket()));
    s.on('data', d => this._data(d));
    s.on('error', e => { this.error = e.message; });
    s.on('close', () => {
      const was = this.connected; this.connected = false; this.sock = null; clearInterval(this.timer);
      if (was) this.emit('offline'); this.emit('status');
      if (!this.closed) { this.retryT = setTimeout(() => this._open(), this.retryMs); this.retryMs = Math.min(this.retryMs * 2, 30000); }
    });
  }
  // try again now, not after the wait (wait_ha: the Home Assistant Pi was just powered on, Rule 6.42)
  retryNow() {
    if (this.closed || this.connected || this.sock) return;
    clearTimeout(this.retryT); this.retryMs = 2000; this._open();
  }
  _connectPacket() {
    const o = this.o; let flags = 0x02;                      // clean session
    const payload = [enc(o.clientId)];
    if (o.will) { flags |= 0x04 | (o.will.retain ? 0x20 : 0) | ((o.will.qos ?? 0) << 3); payload.push(enc(o.will.topic), enc(o.will.payload)); }
    if (o.username) { flags |= 0x80; payload.push(enc(o.username)); }
    if (o.username && o.password) { flags |= 0x40; payload.push(enc(o.password)); }
    const ka = Buffer.alloc(2); ka.writeUInt16BE(o.keepalive);
    return packet(1, 0, Buffer.concat([enc('MQTT'), Buffer.from([4, flags]), ka, ...payload]));
  }
  _data(d) {
    this.buf = Buffer.concat([this.buf, d]);
    for (;;) {
      if (this.buf.length < 2) return;
      let len = 0, mul = 1, i = 1, b;
      do { if (i >= this.buf.length) return; b = this.buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
      // a message bigger than 1 MB is not one Skynet asked for: drop the connection instead of holding it all in memory
      if (len > 1024 * 1024) { this.buf = Buffer.alloc(0); this.sock?.destroy(new Error('The broker sent a message bigger than 1 MB')); return; }
      if (this.buf.length < i + len) return;
      const head = this.buf[0], body = this.buf.subarray(i, i + len);
      this.buf = this.buf.length === i + len ? Buffer.alloc(0) : this.buf.subarray(i + len);
      this._packet(head >> 4, head & 15, body);
    }
  }
  _packet(type, flags, body) {
    if (type === 2) {                                         // CONNACK
      const rc = body[1];
      if (rc !== 0) {
        this.error = ['', 'broker does not support MQTT 3.1.1', 'client id refused', 'broker unavailable', 'wrong user name or password', 'not authorised'][rc] ?? 'refused (' + rc + ')';
        this.emit('status'); this.sock?.destroy(); return;
      }
      this.sock.setTimeout(0);
      this.connected = true; this.error = ''; this.retryMs = 2000; this.emit('status');
      this.timer = setInterval(() => this.sock?.write(Buffer.from([0xc0, 0])), this.o.keepalive * 500);
      if (this.subs.size) this._subscribe([...this.subs]);
      this.emit('connect');
    } else if (type === 3) {                                  // PUBLISH
      const tl = body.readUInt16BE(0), topic = body.subarray(2, 2 + tl).toString('utf8');
      let p = 2 + tl; const qos = (flags >> 1) & 3;
      if (qos > 0) { const id = body.readUInt16BE(p); p += 2; this.sock?.write(packet(4, 0, Buffer.from([id >> 8, id & 255]))); }
      this.emit('message', topic, body.subarray(p).toString('utf8'), { retain: !!(flags & 1) });
    }
  }
  _subscribe(topics) {
    const id = this.nextId = (this.nextId % 65535) + 1;
    const parts = [Buffer.from([id >> 8, id & 255])];
    for (const t of topics) parts.push(enc(t), Buffer.from([0]));
    this.sock?.write(packet(8, 2, Buffer.concat(parts)));
  }
  subscribe(topic) { this.subs.add(topic); if (this.connected) this._subscribe([topic]); }
  unsubscribe(topic) {
    this.subs.delete(topic); if (!this.connected) return;
    const id = this.nextId = (this.nextId % 65535) + 1;
    this.sock.write(packet(10, 2, Buffer.concat([Buffer.from([id >> 8, id & 255]), enc(topic)])));
  }
  publish(topic, payload, { retain = false } = {}) {
    if (!this.connected) return false;
    this.sock.write(packet(3, retain ? 1 : 0, Buffer.concat([enc(topic), Buffer.from(String(payload), 'utf8')])));
    return true;
  }
  end() {
    this.closed = true; clearInterval(this.timer);
    if (this.sock) { try { if (this.connected) this.sock.write(Buffer.from([0xe0, 0])); } catch { } this.sock.end(); }
    this.connected = false;
  }
}

// ---------------------------------------------------------------- what is shared and what may be changed
// .API is the one switch for the web API, MQTT and voice (OakBarn Brewery, 2026-11-13, Rule 6.18: "We need to build for all three.
// API seems to be the place to do it"; "even if they are not true api, the sorta act like it"):
//   Off            not shared at all
//   Get only       MQTT and voice read it (a voice assistant hears it)
//   Get and Put    they can also change it, with the same safeguards as the web API (lib/itemapi.js apiPut)
// A gGlobal has no .API (Rule 1.33), so it is never shared. Silencing an alarm that is shared is always allowed.
const NO_VALUE = ['gGlobal', 'global', 'picture', 'label', 'manual'];
const apiOf = el => ['get', 'getput'].includes(el?.api) ? el.api : 'off';
export const isShared = el => !!el && !NO_VALUE.includes(el.type) && apiOf(el) !== 'off';
const READ_ONLY_TYPES = ['digitalIn', 'temperature', 'analogIn'];
export function itemRule(store, el) {
  return { voice: isShared(el), control: isShared(el) && apiOf(el) === 'getput' && !READ_ONLY_TYPES.includes(el.type) && !el.readOnly };
}
// There are no separate MQTT and voice ticks any more: .API decides (older ticks are dropped when MQTT is saved)
export function cleanItems() { return {}; }

const slug = s => String(s).trim().replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
const topicName = s => String(s).replace(/[/+#]/g, '_');

export class MqttBridge extends EventEmitter {
  constructor(store, engine, opts = {}) {
    super();
    this.store = store; this.engine = engine; this.hw = opts.hw; this.dataDir = opts.dataDir;
    this.client = null; this.pending = new Map(); this.flushTimer = null;
    this.byTopic = new Map(); this.lastError = ''; this.discovery = new Set();
    store.on('change', (name, prop) => this._changed(name, prop));
    store.on('config', () => this.restart());
    engine.on('scripts', () => { clearTimeout(this._st); this._st = setTimeout(() => this._publishScripts(), 200); });
  }

  get cfg() { return this.store.config.mqtt ?? {}; }
  get base() { return slug(this.cfg.baseTopic || 'brewpanel'); }
  status() {
    const c = this.cfg;
    if (!c.enabled) return { state: 'off', text: 'MQTT is off' };
    if (this.client?.connected) return { state: 'on', text: `Connected to ${c.host}:${this.client.o.port}` };
    // shut down on purpose by a Process (shutdown_ha, Rule 6.42): quiet, not an error, until wait_ha or the broker comes back
    if (this.haOff) return { state: 'off', text: `Home Assistant is off (shut down after brewing). Skynet connects again when it is back on.` };
    return { state: 'error', text: `Not connected to ${c.host || '(no broker set)'}` + (this.client?.error ? ': ' + this.client.error : '') };
  }

  start() {
    const c = this.cfg;
    if (!c.enabled || !c.host) { this.emit('status'); return; }
    this.client = new MqttClient({
      host: c.host, port: c.port || undefined, tls: !!c.tls, username: c.username || '', password: (this.dataDir ? unseal(this.dataDir, c.password) : c.password) || '',
      clientId: c.clientId || `brewpanel_${this.base}_${Math.random().toString(16).slice(2, 8)}`,
      will: { topic: `${this.base}/status`, payload: 'offline', retain: true },
    });
    this.client.on('status', () => this.emit('status'));
    this.client.on('connect', () => { this.haOff = false; this._online(); });
    this.client.on('message', (t, p, f) => this._message(t, p, f).catch(e => this._say(`MQTT: ${e.message}`)));
    this.client.subscribe(`${this.base}/set/+`);
    this.client.subscribe(`${this.base}/cmd/#`);
    this.client.subscribe(`${this.base}/ha/reply`);      // Home Assistant's answer to "shut down?" (shutdown_ha, Rule 6.42)
    this.client.start();
  }
  stop() {
    if (this.client) { this.client.publish(`${this.base}/status`, 'offline', { retain: true }); this.client.end(); }
    this.client = null; this.emit('status');
  }
  restart() {
    const key = JSON.stringify(this.cfg) + JSON.stringify(this.store.list().map(e => [e.name, e.type, e.label, e.readOnly, e.units]));
    if (key === this._key && this.client) return this._online();   // layout edit: re-announce, keep the connection
    this._key = key; this.stop(); this.start();
  }
  _say(m) { this.engine.print?.('system', m); }

  // ---- Home Assistant on its own Pi, powered by a relay only on brew days (Rule 6.42, Help 252) ----
  // wait_ha: is the broker answering? haWake: stop being quiet and try to connect now. haAsk: Skynet asks "shut down?" on
  // <base>/ha/shutdown; Home Assistant's automation answers "shutting down" on <base>/ha/reply (the 'haReply' event).
  haEnabled() { return !!(this.cfg.enabled && this.cfg.host); }
  haConnected() { return !!this.client?.connected; }
  haWake() { const was = this.haOff; this.haOff = false; this.client?.retryNow(); if (was) this.emit('status'); }
  haSleep() { this.haOff = true; this.emit('status'); }
  haAsk() { return !!this.client?.publish(`${this.base}/ha/shutdown`, 'shut down?'); }

  shared() { return [...this.store.list(), ...(this.store.manualValves?.() ?? [])].filter(isShared); }      // a Hose Bib too (Rule 18.49)

  _online() {
    const c = this.client;
    this.byTopic.clear();
    for (const el of this.shared()) this.byTopic.set(topicName(el.name), el.name);
    c.publish(`${this.base}/status`, 'online', { retain: true });
    for (const el of this.shared()) this._publishEl(el.name);
    this._publishScripts();
    this._announce();
  }

  // ---- outgoing values ----
  payload(name) {
    const el = this.store.get(name), r = this.store.snapshotOne(name);
    switch (el.type) {
      case 'digitalOut': case 'switch': case 'digitalIn': return r.state ? 'ON' : 'OFF';
      case 'alarm': return r.active ? 'ON' : 'OFF';
      case 'timer': return toStr(r.value);
      default: {
        const v = this.store.getProp(name, 'value');
        if (typeof v === 'boolean') return v ? 'ON' : 'OFF';
        if (typeof v === 'number') return toStr(v, el.precision ?? r.precision ?? undefined);
        return toStr(plain(v));
      }
    }
  }
  _publishEl(name) {
    if (!this.client?.connected) return;
    const el = this.store.get(name); if (!isShared(el)) return;
    this.client.publish(`${this.base}/state/${topicName(name)}`, this.payload(name), { retain: true });
    if (el.type === 'timer') this.client.publish(`${this.base}/state/${topicName(name)}/running`, this.store.getProp(name, 'running') ? 'ON' : 'OFF', { retain: true });
  }
  _changed(name, prop) {
    if (!this.client?.connected) return;
    const el = this.store.get(name);
    if (!isShared(el) || !['value', 'state', 'active', 'running'].includes(prop)) return;
    this.pending.set(name, true);
    this.flushTimer ??= setTimeout(() => { this.flushTimer = null; for (const n of this.pending.keys()) this._publishEl(n); this.pending.clear(); }, 500);
  }
  _publishScripts() {
    if (!this.client?.connected) return;
    const running = [...this.engine.running.keys()].sort();
    this.client.publish(`${this.base}/processes/running`, running.length ? running.join(', ') : 'none', { retain: true });
  }

  // ---- incoming commands ----
  async _message(topic, text) {
    const pre = this.base + '/';
    if (!topic.startsWith(pre)) { this._discoverySeen?.(topic, text); return; }
    const rest = topic.slice(pre.length);
    if (rest === 'ha/reply') { this.emit('haReply', String(text ?? '').trim()); return; }
    if (rest.startsWith('set/')) return this.setFromMqtt(this.byTopic.get(rest.slice(4)) ?? rest.slice(4), text);
    if (rest === 'cmd/stopall') { this.engine.stopAll(); this._say('MQTT: stopped all processes'); return; }
    // Manual Valve Set (Rule 6.14) and Done: press Done on the pop-up showing now (payload: its name, or empty for the oldest);
    // Override: the same as the Override button (payload: a Process, or empty for Any)
    if (rest === 'cmd/manualvalve/set' || rest === 'cmd/done') {
      const name = String(text ?? '').trim(), valves = rest !== 'cmd/done';
      const why = this.engine.pressDone?.(/^press$/i.test(name) ? '' : name, valves) ?? 'not available';      // PRESS: a Home Assistant button
      if (why) this._say(`MQTT: ${valves ? 'Manual Valve Set' : 'Done'}: ${why}`);
      return;
    }
    // Acknowledge (OakBarn Brewery, 2026-12-02: "Acknowledge is 'Roger' or 'Tally Ho' or 'Fox One'"): closes the ✔ Acknowledge
    // pop-ups on every screen (the blue ones, Flame Out, Brain notices); the Brain does it (server.js)
    if (rest === 'cmd/acknowledge') { this.emit('acknowledge'); this._say('MQTT: Acknowledge'); return; }
    // Alarm Off (OakBarn Brewery, 2026-12-05: "Need Voice Command to Cancel Alarm like 'Alarm Off'"): the Alarm that went On first is
    // turned Off; the next one stays On until it is said again (like Done)
    if (rest === 'cmd/alarmoff') { const n = this.store.alarmOff?.(); this._say(`MQTT: Alarm Off${n ? ': ' + n : ': no Alarm was On'}`); return; }
    if (rest === 'cmd/override') {
      const name = String(text ?? '').trim();
      const moved = this.engine.override?.('MQTT or voice', /^press$/i.test(name) ? '' : name) ?? [];
      this._say(`MQTT: Override${moved.length ? ': ' + moved.join(', ') : ': no Process was waiting'}`);
      return;
    }
    // Open <Graph> / Close Graph (PR 965 test run, new item 12; Rule 6.18)
    if (rest === 'cmd/closegraph') { this.emit('closeGraph'); this._say('MQTT: Close Graph'); return; }
    { const g = /^cmd\/graph\/(.+)$/.exec(rest);
      if (g) {
        const el = (this.store.config.elements ?? []).find(e => e.type === 'graph' && topicName(e.name) === g[1]);
        if (!el) return this._say(`MQTT: no Graph "${g[1]}" to open`);
        this.emit('showGraph', el.name); this._say(`MQTT: Open ${el.label || el.name}`);
        return;
      } }
    // Open <Tab> Tab (OakBarn Brewery, 2026-12-16, Rule 6.18): every screen showing the Tabs goes to that Tab, the same as a Process's show
    let m = /^cmd\/tab\/(.+)$/.exec(rest);
    if (m) {
      const hit = tabVoices(this.store.config.workspaces).find(t => slug(t.w.id || t.w.name) === m[1]);
      if (!hit) return this._say(`MQTT: no Tab "${m[1]}" to open`);
      this.emit('showTab', hit.w.name); this._say(`MQTT: ${TAB_VOICE_WORD} ${hit.voice}`);
      return;
    }
    m = /^cmd\/script\/(.+)\/(start|stop)$/.exec(rest);
    if (m) {
      const name = m[1];
      if (!this.engine.exists(name)) return this._say(`MQTT: no process "${name}"`);
      if (m[2] === 'stop') { this.engine.stop(name); return; }
      if (!(this.cfg.scripts ?? []).includes(name)) return this._say(`MQTT: starting "${name}" is not allowed (Settings > MQTT and voice)`);
      this.engine.start(name, 'mqtt'); return;
    }
    // a Gas Burner Valve's Burner Voice Command (OakBarn Brewery, 2026-12-06: "Turn on Brew Kettle Burner would open the gas valve and
    // ignitor if required"): ON turns its Igniter on, then opens the gas; OFF closes the gas, then turns the Igniter off
    m = /^cmd\/burner\/(.+)$/.exec(rest);
    if (m) {
      const name = this.byTopic.get(m[1]) ?? m[1], el = this.store.get(name);
      if (!el?.burnerVoice) return this._say(`MQTT: no Burner "${name}"`);
      // the Gas Burner (Rule 6.49): only an Electronic igniter is sparked, and only here in Direct; in Hysteresis or Duty Cycle the Brain
      // sparks it each time the gas really opens (lib/burnerlight.js)
      let mth = 'onoff'; try { mth = heatMethodKey(this.store.getProp(name, 'method')) ?? 'onoff'; } catch { }
      const sparks = !isIntegratedBurner(el) && (!el.ignition || isElectronic(el)) && mth === 'onoff';
      const on = toBool(String(text ?? '').trim()), ig = sparks && el.flameIgniter && this.store.get(el.flameIgniter) ? el.flameIgniter : '';
      // a built-in Igniter is part of its Burner (Rule 2.75) and follows the Gas Valve's .API (OakBarn Brewery, 2026-12-12: "Brew Kettle
      // burner does not work on voice": its Igniter's .API was Off); a Stand Alone Igniter keeps its own .API (Rule 6.14)
      const igEl = ig ? this.store.get(ig) : null, builtIn = igEl?.burnerOf === el.name && igEl.igniterLook !== 'standalone';
      if (on && ig && builtIn && !itemRule(this.store, el).control) return this.setFromMqtt(name, 'ON');      // the Gas Valve's own refusal, nothing turned on
      const igSet = v => { try { if (builtIn) this.store.setProp(ig, 'state', v, 'mqtt'); else apiPut(this.store, ig, null, v); return ''; } catch (e) { this._say(`MQTT: ${el.burnerVoice}: Igniter: ${e.message}`); return e.message; } };      // the burner's own part
      if (on && ig && igSet(true)) return;
      const e2 = this.setFromMqtt(name, on ? 'ON' : 'OFF');
      if (!on && ig) igSet(false);
      if (!e2) this._say(`MQTT: ${el.burnerVoice} ${on ? 'On' : 'Off'}`);
      return;
    }
    m = /^cmd\/timer\/(.+)\/(start|stop|reset)$/.exec(rest);
    if (m) {
      const name = this.byTopic.get(m[1]) ?? m[1], el = this.store.get(name);
      if (!el || el.type !== 'timer') return this._say(`MQTT: no timer "${name}"`);
      if (!itemRule(this.store, el).control) return this._say(`MQTT: "${name}" cannot be changed from MQTT`);
      if (m[2] === 'reset') { this.store.setProp(name, 'running', false, 'mqtt'); this.store.setProp(name, 'value', 0, 'mqtt'); }
      else this.store.setProp(name, 'running', m[2] === 'start', 'mqtt');
    }
  }

  // Returns an error text, or '' when the value was set.
  setFromMqtt(name, text) {
    const el = this.store.get(name);
    const refuse = msg => { this._say('MQTT: ' + msg); this._publishEl(name); return msg; };
    if (!isShared(el)) return refuse(`no shared element "${name}"`);
    let v = text.trim();
    try { const j = JSON.parse(v); v = (j && typeof j === 'object' && 'value' in j) ? j.value : j; } catch { }
    // Silencing an alarm is always allowed: it can only make things quieter.
    if (el.type === 'alarm' && !toBool(v)) { this.store.setProp(name, 'active', false, 'mqtt'); return ''; }
    if (!itemRule(this.store, el).control) return refuse(`"${name}" cannot be changed from MQTT or voice (its .API is not Read & Control)`);
    const prop = mainProp(el) || 'value';
    if (prop === 'state' || prop === 'active' || typeof this.store.getProp(name, prop) === 'boolean') v = toBool(v);
    try { apiPut(this.store, name, null, v); } catch (e) { return refuse(e.message); }      // the web API's safeguards (Rule 6.18)
    return '';
  }

  // ---- Home Assistant discovery (voice assistants) ----
  _announce() {
    const c = this.client, ha = this.cfg.homeAssistant ?? {};
    const prefix = slug(ha.prefix || 'homeassistant'), node = this.base;
    const want = new Map();
    if (ha.enabled !== false) for (const [t, body] of this.discoveryConfigs()) want.set(`${prefix}/${t}/${node}/${body.unique_id}/config`, body);
    // Clear entities announced earlier that are no longer wanted. The broker keeps them (retained), so ask it what is there.
    const old = new Set(this.discovery);
    this._discoverySeen = (topic, text) => { if (text && topic.startsWith(prefix + '/')) old.add(topic); };
    const wild = `${prefix}/+/${node}/+/config`;
    c.subscribe(wild);
    clearTimeout(this._annTimer);
    this._annTimer = setTimeout(() => {
      c.unsubscribe(wild); this._discoverySeen = null;
      for (const t of old) if (!want.has(t)) c.publish(t, '', { retain: true });
      for (const [t, body] of want) c.publish(t, JSON.stringify(body), { retain: true });
      this.discovery = new Set(want.keys());
    }, 1500);
  }

  discoveryConfigs() {
    const b = this.base, title = this.store.config.title || 'Skynet Panel';
    const device = { identifiers: [`brewpanel_${b}`], name: title, manufacturer: 'OakBarn', model: 'Skynet Panel' };
    const common = id => ({ unique_id: `${b}_${slug(id)}`, availability_topic: `${b}/status`, device });
    // an item's own entities: Home Assistant knows them by the item's hidden key (lib/keys.js haIdOf), so a rename (a new Interface ID
    // or Tab ID, Rule 3.2) keeps the same entity, automations and voice exposure; the entity id it suggests the first time is the name's
    const keyOf = el => el?.[KEY] || this.store.texts?.get?.(el?.name)?.g?.[KEY] || '';
    const own = (el, part = '') => { const k = keyOf(el), n = el.name + (part ? '_' + part : ''); return { ...common(n), ...(k ? { unique_id: `${b}_${haIdOf(k)}${part ? '_' + slug(part) : ''}` } : {}), _eid: `${b}_${slug(n)}` }; };
    const out = [], shared = this.shared(), said = voiceNames(shared);      // every Voice Command Unique (Rule 6.18)
    for (const el of shared) {
      const rule = itemRule(this.store, el);
      if (!rule.voice) continue;
      const name = said.get(el.name) || el.name, t = topicName(el.name);      // API_Name first, else a Label no other item has, else the Name (Rule 6.18)
      const base = { ...own(el), name, state_topic: `${b}/state/${t}` };
      const cmd = `${b}/set/${t}`;
      switch (el.type) {
        case 'temperature': case 'analogIn': {
          const u = el.units ?? '';
          const temp = el.type === 'temperature' || /°|deg|^[CF]$/i.test(u);
          out.push(['sensor', { ...base, unit_of_measurement: temp ? (/C/i.test(u) ? '°C' : '°F') : (u || undefined), device_class: temp ? 'temperature' : undefined, state_class: 'measurement' }]);
          break;
        }
        case 'digitalIn': out.push(['binary_sensor', { ...base }]); break;
        case 'digitalOut': case 'switch':
          out.push(rule.control ? ['switch', { ...base, command_topic: cmd }] : ['binary_sensor', { ...base, device_class: 'running' }]);
          // a Gas Burner Valve's Burner: its gas valve and its Igniter as one switch ("Turn on Brew Kettle Burner", 2026-12-06)
          if (rule.control && el.burnerVoice) out.push(['switch', { ...own(el, 'burner'), name: el.burnerVoice, state_topic: `${b}/state/${t}`, command_topic: `${b}/cmd/burner/${t}`, icon: 'mdi:fire' }]);
          break;
        case 'alarm':
          out.push(['binary_sensor', { ...base, device_class: 'problem' }]);
          out.push(['button', { ...own(el, 'silence'), name: `Silence ${name}`, command_topic: cmd, payload_press: 'OFF' }]);
          break;
        // a Graph (PR 965 test run, new item 12; OakBarn Brewery, 2026-12-22: "if I had a Voice Command "Blue Tilt Graph" for the Blue
        // Tilt Graph, what would happen?"): "Open Blue Tilt Graph" goes to its Tab on every screen and fills the area with it ("Graph" never
        // said twice); "Close Graph" brings the Tab back
        case 'graph':
          out.push(['button', { ...own(el, 'open'), name: `${TAB_VOICE_WORD} ${/(^| )graph$/i.test(name) ? name : `${name} Graph`}`, command_topic: `${b}/cmd/graph/${t}`, icon: 'mdi:chart-line' }]);
          break;
        case 'timer':
          out.push(['sensor', { ...base, icon: 'mdi:timer-outline' }]);
          if (rule.control) for (const a of ['start', 'stop', 'reset']) out.push(['button', { ...own(el, a), name: `${a[0].toUpperCase() + a.slice(1)} ${name}`, command_topic: `${b}/cmd/timer/${t}/${a}` }]);
          break;
        default: {      // every other item with a value: a Value, Text, Time or Switch Widget, a PID, a pump speed ...
          const cur = this.store.getProp(el.name, mainProp(el) || 'value');
          const dt = el.dataType ?? (typeof cur === 'boolean' ? 'bool' : typeof cur === 'number' ? 'value' : 'string');
          if (!rule.control || dt === 'time' || dt === 'datetime') out.push(['sensor', { ...base, unit_of_measurement: dt === 'value' && el.units ? el.units : undefined }]);
          else if (dt === 'bool') out.push(['switch', { ...base, command_topic: cmd }]);
          else if (dt === 'value') out.push(['number', { ...base, command_topic: cmd, min: el.min ?? -100000, max: el.max ?? 100000, step: el.step ?? (el.precision ? 10 ** -el.precision : 1), mode: 'box', unit_of_measurement: el.units || undefined }]);
          else out.push(['text', { ...base, command_topic: cmd, max: 255 }]);
          break;
        }
      }
    }
    out.push(['sensor', { ...common('running_processes'), name: 'Running processes', state_topic: `${b}/processes/running`, icon: 'mdi:script-text-play' }]);
    out.push(['button', { ...common('stop_all_scripts'), name: 'Stop all processes', command_topic: `${b}/cmd/stopall`, icon: 'mdi:stop-circle' }]);
    out.push(['button', { ...common('done'), name: 'Done', command_topic: `${b}/cmd/done`, icon: 'mdi:check-circle' }]);
    out.push(['button', { ...common('acknowledge'), name: 'Acknowledge', command_topic: `${b}/cmd/acknowledge`, icon: 'mdi:thumb-up' }]);
    out.push(['button', { ...common('override'), name: 'Override', command_topic: `${b}/cmd/override`, icon: 'mdi:skip-next' }]);
    out.push(['button', { ...common('alarm_off'), name: 'Alarm Off', command_topic: `${b}/cmd/alarmoff`, icon: 'mdi:bell-off' }]);
    out.push(['button', { ...common('manual_valve_set'), name: 'Manual Valve Set', command_topic: `${b}/cmd/manualvalve/set`, icon: 'mdi:valve' }]);
    if (shared.some(e => e.type === 'graph' && itemRule(this.store, e).voice)) out.push(['button', { ...common('close_graph'), name: 'Close Graph', command_topic: `${b}/cmd/closegraph`, icon: 'mdi:chart-line-variant' }]);
    // each Tab's Voice Command: a button "Open Brew House Tab" (Rule 6.18; Home Assistant knows it by the Tab's hidden key, so a new Tab ID keeps the same button)
    for (const { w, voice } of tabVoices(this.store.config.workspaces)) out.push(['button', { ...common('tab_' + (w.id || w.name)), ...(w[KEY] ? { unique_id: `${b}_${haIdOf(w[KEY])}_tab`, _eid: `${b}_${slug('tab_' + (w.id || w.name))}` } : {}), name: `${TAB_VOICE_WORD} ${voice}`, command_topic: `${b}/cmd/tab/${slug(w.id || w.name)}`, icon: 'mdi:tab' }]);
    for (const s of this.cfg.scripts ?? []) if (this.engine.exists(s)) out.push(['button', { ...common('start_' + s), name: `Start ${s}`, command_topic: `${b}/cmd/script/${s}/start`, icon: 'mdi:play' }]);
    for (const [comp, body] of out) {
      for (const k of Object.keys(body)) if (body[k] === undefined) delete body[k];
      body.default_entity_id = `${comp}.${(body._eid || body.unique_id).toLowerCase()}`;    // suggested Home Assistant entity id (from the name)
      delete body._eid;
    }
    return out;
  }
}
