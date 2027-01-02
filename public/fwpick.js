// Which board ⚡ Load firmware is for, and whether a board has the latest Skynet firmware (OakBarn Brewery, 2027-01-01: "I added a
// board. It knows the type from what I added. This should default to the type. I think we should always load one at a time and a Tick
// mark for boards that do not have the Skynet Firmware, When Ticked, it is the one to get the firmware. and another Tick Latest Firmware
// loaded"; Rule 6.34). Shared by the Panel and the Brain, so both read a board's words the same way.

import { boardOf } from './links.js';      // an Interface with no board saved (a sample's pretend board) is a Mega

// the Skynet firmware's version in what a board said to HELLO ("GC-1A2B gc-1.1" -> "gc-1.1"); '' when it is not the Skynet firmware
export function fwVersionOf(text) {
  const m = /(?:^|\s)((?:esp32|mega|gc|esp8266|m0)-\d+\.\d[\w.]*)/i.exec(String(text ?? ''));
  return m ? m[1].toLowerCase() : '';
}

// The Interface ⚡ Load firmware opens on: the one ticked "Load next", else the only Interface whose board can be loaded, else none.
// devices = the Schema's Interfaces; next = the ticked Interface's name; loadable = the boards with Skynet firmware.
export function fwPickInterface(devices = [], next = '', loadable = []) {
  const can = (devices ?? []).filter(d => d?.name && loadable.includes(d.board));
  return can.find(d => d.name === next) ?? (can.length === 1 ? can[0] : null);
}

// Has this board the latest Skynet firmware? Only Skynet decides, from what the board said to HELLO (hello), or from the last load on
// this Brain (loaded = { version }) while the board has not said anything yet. latest = this Brain's firmware for that board.
// state: 'latest', 'older', 'unknown' (not heard from yet), 'none' (not the Skynet firmware), 'n/a' (no Skynet firmware for the board)
export function fwLatestState({ hello = '', latest = '', loaded = null } = {}) {
  if (!latest) return { state: 'n/a', text: 'No Skynet firmware for this board' };
  const said = fwVersionOf(hello);
  if (said) return said === latest ? { state: 'latest', text: `Latest (${said})` } : { state: 'older', text: `Older: ${said} (latest ${latest})` };
  if (String(hello ?? '').trim()) return { state: 'none', text: 'Not the Skynet firmware' };
  if (loaded?.version) return loaded.version === latest ? { state: 'latest', text: `Latest (${latest}, loaded here)` } : { state: 'older', text: `Older: ${loaded.version} (latest ${latest})` };
  return { state: 'unknown', text: 'Not known yet (the board has not answered)' };
}

// ⚡ Load firmware's Done page: which Interface of this Schema the board just loaded takes the place of (OakBarn Brewery, 2027-01-01:
// "we need more information for a user to say use this to replace an interface in the Standard Process. Then another dialog for which
// one with a DDLB of those in the Standard interface (abenaki has 3 esp-32 so he would need to know which one he uped the firmware on").
// One row per Interface of the same board: its words in the drop-down (ID, Name, Connection, Devices, firmware), whether it already
// runs the Skynet firmware from another board (ask first), and which one to start on (the Load next tick, else none = Choose).
//   devices: the Schema's Interfaces; live(name) = { hello }; elements: the Schema's items (el.device); links: connection words
// also: the other boards this one may take the place of (a Mega for a Grand Central and back, public/boardswap.js); boardName(b) names one
// (boardOf: a sample's pretend Interface has no board saved, and counts as a Mega)
export function fwUseRows({ devices = [], board = '', also = [], boardName = b => b, elements = [], live = () => null, latest = '', loaded = {}, next = '', links = {}, newName = '' } = {}) {
  const rows = (devices ?? []).filter(d => d?.name && (boardOf(d) === board || also.includes(boardOf(d)))).map(d => {
    const n = (elements ?? []).filter(el => el?.device === d.name).length;
    const hello = live(d.name)?.hello ?? '';
    const st = fwLatestState({ hello, latest, loaded: loaded?.[d.name] });
    const hasFw = st.state === 'latest' || st.state === 'older';
    const other = hasFw && String(hello).split(' ')[0] && String(hello).split(' ')[0] !== newName ? String(hello).split(' ')[0] : '';
    const conn = links[d.connection] ?? d.connection ?? '';
    const fw = hasFw ? `Skynet firmware ${st.text.replace(/^Latest \(|^Older: /, '').replace(/\)$/, '')}` : st.state === 'none' ? 'no Skynet firmware' : 'firmware not known yet';
    const kind = boardOf(d) === board ? '' : ` (now ${boardName(boardOf(d))})`;
    return { name: d.name, board: boardOf(d), label: `${d.id ?? ''} ${d.name}${kind}: ${conn}${d.port ? ' ' + d.port : ''}, ${n} Device${n === 1 ? '' : 's'}, ${fw}`.trim(), hasFw, other };
  });
  return { rows, start: rows.some(r => r.name === next) ? next : '' };
}
