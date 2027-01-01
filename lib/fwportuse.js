// ⚡ Load firmware and an Interface that is On on the same USB Port (OakBarn Brewery, 2027-01-01, his red stop "Turn Grand Central Valves
// M4 Off on the Devices page first"): Skynet turns that Interface Off for the load and On again after, also when the load fails. A
// simulation stand-in never opens the real board, so its USB Port is free already. A real board while a Process runs: stop, say so.
//   devices: the Schema's Interfaces; live(name): the Brain's live link ({ connection, status }); running: names of running Processes
export function portUse({ devices = [], portPath = '', live = () => null, running = [] }) {
  const port = String(portPath).trim().toLowerCase();
  const usedBy = devices.find(d => d.connection === 'serial' && d.enabled !== false && String(d.port ?? '').trim().toLowerCase() === port);
  if (!port || !usedBy) return { off: '', sim: '', refuse: '' };
  const l = live(usedBy.name);
  const real = !!l && l.connection === 'serial' && l.status !== 'disabled';
  if (!real) return { off: '', sim: usedBy.name, refuse: '' };
  if (running.length) return { off: '', sim: '', refuse: `Interface ${usedBy.name} is on that USB Port and a Process is running (${running.join(', ')}). Stop the Process first: Skynet turns ${usedBy.name} Off while it loads the firmware.` };
  return { off: usedBy.name, sim: '', refuse: '' };
}

// an Interface left Off by a load that the Brain did not finish (it stopped or restarted): On again. true = something changed
export function fwOffBack(devices = []) {
  let back = false;
  for (const d of devices) if (d.fwOff) { delete d.fwOff; delete d.enabled; back = true; }
  return back;
}
