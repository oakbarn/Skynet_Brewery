// Which board ⚡ Load firmware is for, and whether a board has the latest Skynet firmware (OakBarn Brewery, 2027-01-01: "I added a
// board. It knows the type from what I added. This should default to the type. I think we should always load one at a time and a Tick
// mark for boards that do not have the Skynet Firmware, When Ticked, it is the one to get the firmware. and another Tick Latest Firmware
// loaded"; Rule 6.34). Shared by the Panel and the Brain, so both read a board's words the same way.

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
