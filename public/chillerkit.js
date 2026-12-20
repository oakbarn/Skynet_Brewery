// Chiller Material, Number of Plates and IP Fittings (OakBarn Brewery, 2026-12-20, typos fixed: "Get rid of Copper Coil and Immersion
// Material attribute: Stainless or Copper. CounterFlow Material attribute: Stainless or Copper or Hose and Copper. Plate Chiller
// attribute NumPlates (integer). All get Fitting IPs Types"; Rule 19.10). A Chiller is still the same as a pipe (Rule 5.41): these are
// what it is, nothing it does. Used by the panel (public/app.js), the Templates (public/templates.js) and the Brain (lib/store.js).
import { isIpCode } from './iptype.js';

// which chiller it is: an Immersion chiller (a Chilling coil), a Counterflow chiller or a Plate chiller; '' for anything else
export function chillerKind(g) {
  if (g?.vesselType === 'ccoil') return 'immersion';
  if (g?.vesselType !== 'pchiller') return '';
  return /counterflow/i.test(`${g.vtype ?? ''} ${g.image ?? ''}`) ? 'counterflow' : 'plate';
}
// the Material choices: an Immersion chiller is Copper or Stainless; a Counterflow chiller also Hose and Copper (a copper tube
// inside a garden hose: drawn green, with brass ends). The Skynet pictures are drawn in copper, so Copper comes first.
export const CHILLER_MATERIALS = {
  immersion: [['copper', 'Copper'], ['ss', 'Stainless (SS)']],
  counterflow: [['copper', 'Copper'], ['ss', 'Stainless (SS)'], ['hose', 'Hose and Copper']],
};
export const chillerMaterials = g => CHILLER_MATERIALS[chillerKind(g)] || null;
// Number of Plates of a Plate chiller: a whole number, 1 to 500; it starts as the number in its Type (Brazed plate 30: 30), else 30
export const NUM_PLATES_MAX = 500;
export function cleanNumPlates(n) {
  const v = Math.round(+n);
  return Number.isFinite(v) && v >= 1 ? Math.min(v, NUM_PLATES_MAX) : undefined;
}
export const platesFromType = g => cleanNumPlates(/(\d+)/.exec(String(g?.vtype ?? ''))?.[1]) ?? 30;
// the IP Fitting a chiller port starts with: from its old Connection Standard ("NPT 1/2 MPT", "TC 1.5", or { type: 'MPT', size: 0.5 }),
// else MPT1/2 (the thread on the Skynet chiller pictures)
const FRAC = { 0.125: '1/8', 0.25: '1/4', 0.375: '3/8', 0.5: '1/2', 0.75: '3/4' };
const sizeCode = s => FRAC[+s] || String(s).trim();
export function ipFromStandard(std) {
  if (std && typeof std === 'object') {
    const t = { TC: 'TC', FPT: 'FPT', MPT: 'MPT', BSPFRp: 'BSP', BSPFRc: 'BSP', BSPMRp: 'BSP', BSPMRc: 'BSP' }[std.type];
    const c = t && std.size !== undefined && std.size !== '' ? t + sizeCode(std.size) : '';
    return isIpCode(c) ? c : '';
  }
  const s = String(std || '').trim();
  let m = /^TC\s*([\d./]+)$/i.exec(s); if (m && isIpCode('TC' + m[1])) return 'TC' + m[1];
  m = /^NPT\s*([\d./]+)\s*(FPT|MPT)$/i.exec(s); if (m && isIpCode(m[2].toUpperCase() + m[1])) return m[2].toUpperCase() + m[1];
  m = /^BSP\s*([\d./]+)$/i.exec(s); if (m && isIpCode('BSP' + m[1])) return 'BSP' + m[1];
  return '';
}
export const CHILLER_IP_START = 'MPT1/2';
// the IP Fitting of a chiller's port (its key, e.g. wortIn), '' when it is no chiller or the port has none
export const chillerPortIp = (g, k) => chillerKind(g) && isIpCode(g.ports?.[k]?.ipType) ? g.ports[k].ipType : '';
// Once per Schema (lib/store.js), and for a Template when it is read: a Copper Coil row is just an Immersion chiller in Copper, so
// nothing else changes there; a chiller with no Material (As drawn) is Copper, the color its Skynet picture is drawn in; a Plate chiller
// gets its Number of Plates; every installed chiller IP gets its IP Fitting. Returns how many were changed.
export function fillChiller(g) {
  const k = chillerKind(g); if (!k) return false;
  let changed = false;
  const mats = CHILLER_MATERIALS[k];
  if (mats && !mats.some(([v]) => v === g.material)) { g.material = 'copper'; changed = true; }
  if (k === 'plate') { const n = cleanNumPlates(g.numPlates) ?? platesFromType(g); if (g.numPlates !== n) { g.numPlates = n; changed = true; } }
  else if (g.numPlates !== undefined) { delete g.numPlates; changed = true; }
  for (const p of Object.values(g.ports || {})) {
    if (!p || p.installed === false || isIpCode(p.ipType)) continue;
    p.ipType = ipFromStandard(p.standard) || ipFromStandard(p.std) || ipFromStandard(g.std) || CHILLER_IP_START; changed = true;
  }
  return changed;
}
export function fillChillers(config) {
  let n = 0;
  for (const g of config?.graphics || []) if (g?.kind === 'vessel' && fillChiller(g)) n++;
  return n;
}
