// ---- The vessel's General Type, its Fermentor Control, the pieces on each opening, and its real volume (OakBarn Brewery, 2026-11-08,
// Rule 19.5, Help 166). The old template Vessel Device Builder's questions and the BruControl Import's go-between were taken out
// 2026-12-05 (OakBarn Brewery: "do away with" them; Build a Vessel, Rule 19.13, is the one builder); see Delete/Dead_Code.md.

// the General Type of the vessel; "Other" lets the user type one, kept in the list as "USER: Hop Pot Strainer"
// BIAB (OakBarn Brewery, 2026-12-27: "BIAB needs to be a choice as well"): one pot, the grain in a bag, the HLT, Mash and Boil in it
export const VB_GENERAL = ['HLT', 'Mash Tun', 'Brew Kettle', 'BIAB', 'All In One', 'Whirlpool', 'Fermentor', 'Bright Tank'];
export const vbUserType = t => { const s = String(t ?? '').trim().replace(/^user:\s*/i, ''); return s ? 'USER: ' + s : ''; };

// the Fermentor Control (OakBarn Brewery, 2026-11-10, Rule 6.30, public/fermentor.js): a Fermentor (or any vessel) may have Heat and
// Cooling held by one Setpoint. They sit outside the vessel (a heat mat or wrap, a freezer, a glycol pump), so they take no spot.
export const VB_FERM = [['none', 'None'], ['auto', 'Heat & Cool'], ['heat', 'Heat only'], ['cool', 'Cool only']];
// what the Build Tab still needs picked for its Fermentor Control: { heat: true, cool: true }
export const vbFermWant = w => !w.fctl || w.fctl === 'none' ? {} : { ...(w.fctl !== 'cool' ? { heat: true } : {}), ...(w.fctl !== 'heat' ? { cool: true } : {}) };

// ---- Step 2: the pieces on each opening (OakBarn Brewery, 2026-11-08, Rule 19.5). Drain and Tangential: up to 3 pieces running out
// from the vessel, None, Valve, Elbow, Tee or Priming Tee (a Tangential has no Priming Tee); None ends the chain, so the next choice is
// greyed out. Sparge Arm: drawn inside the vessel, opposite its IP, with its own chain outside (no Priming Tee).
export const VB_PIECES = [['none', 'None'], ['valve', 'Valve'], ['elbow', 'Elbow'], ['tee', 'Tee'], ['primingTee', 'Priming Tee']];
export const VB_PIECE_TPL = { elbow: 'Elbow_90', tee: 'Tee', primingTee: 'Priming_Tee',
  instrumentTee: 'Instrument_Tee', reducer: 'Reducer_2_1_Concentric', steamSlayer: 'Steam_Slayer', rSteamSlayer: 'Steam_Slayer_Reducer' };      // the last three: the Sparge Return and Steam Slayer as the Setup Interview built them (2026-12-06)
export const VB_OPENING_WORD = { drain: 'Drain', tangential: 'Tangential Inlet', sparge: 'Sparge Arm', extra: 'Additional IP' };
export const vbPieceList = opening => opening === 'drain' ? VB_PIECES : VB_PIECES.filter(([k]) => k !== 'primingTee');
// the pieces kept: up to 3, ending at the first None
export function vbChainClean(list) {
  const out = [];
  for (const p of (list || []).slice(0, 3)) { if (!p || p === 'none') break; out.push(p); }
  return out;
}
// which way each piece runs: 'v' (up and down) or 'h' (level); an Elbow turns it. The Priming Tee always points up, so its run is level.
export function vbChainProblems(pieces, start, opening) {
  const out = []; let dir = start;
  for (const [i, p] of vbChainClean(pieces).entries()) {
    if (!vbPieceList(opening).some(([k]) => k === p)) out.push(`Piece ${i + 1}: a ${VB_OPENING_WORD[opening]} can not have a ${p === 'primingTee' ? 'Priming Tee' : p}.`);
    if (p === 'primingTee' && dir !== 'h') out.push(`Piece ${i + 1}: the Priming Tee always points up, so it only goes in a level run. Put an Elbow before it.`);
    if (p === 'elbow') dir = dir === 'v' ? 'h' : 'v';
  }
  return out;
}
// the real volume a vessel holds from its Diameter and Height (OakBarn Brewery, 2026-11-09: "Advertized gallons could also be wrong. Easy
// to calculate the real Volume based on the height and diameter"): a cylinder, in US gallons (231 cubic inches each); 0 when either is
// missing. Metric: both in cm. A Diameter vessel is drawn by this, never by the Gallons typed (Rule 19.2).
export function vbRealGallons(diameter, height, metric = false) {
  const k = metric ? 1 / 2.54 : 1, d = +diameter * k, hh = +height * k;
  return d > 0 && hh > 0 ? Math.PI / 4 * d * d * hh / 231 : 0;
}
