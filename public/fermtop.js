// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Where a Quick Disconnect hose goes into the top of a Fermentor (Rule 5.28; OakBarn Brewery, 2026-12-30: "vessels and Fermenters have
// a large IP at the top so you can drop in the hose"; "make sure that the IPs are on a fermentor top. and if is small opening like a
// carboy have the IP a green circle when the QD gets near").
// Each Fermentor picture (FERMENTOR_PICS, drawn in a 60 x 90 box and stretched to the Fermentor's own box) has its opening at the top
// middle; y is how far down that 90 tall picture the opening is. A wide top (a lid, a bucket, a conical) keeps the big drop place: the
// whole top third of the Fermentor. A small opening (a carboy neck, a Corny Keg lid) is a round IP on the opening itself: the hose end
// takes it only within SMALL_TOP_PX of it, and the green circle shows there as it does.
export const FERM_TOPS = {
  conical: [6], unitank: [7], brewbucket: [10], crock: [12], glasscarboy: [6, true], plasticcarboy: [6, true], corny: [8, true],
  ssconical: [8], pressureconical: [9], pressurefermentor: [8], plasticfermentor: [13], plasticjug: [4], plasticdrum: [7],
  opentub: [28], tallbucket: [7], buckettap: [7],      // the two old buckets are drawn as a Plastic Drum (2026-12-31)
};
export const SMALL_TOP_PX = 50;
export const SMALL_TOP_RING = 30;     // the green circle on a small opening, bigger than an IP's (OakBarn Brewery, 2026-12-30: "Maybe even bigger circle")      // how near a hose end must come to a small opening for it to go in (the green circle shows)
// the opening of a Fermentor g as drawn on its Tab: { x, y, small }, or null when g has no Fermentor picture
export function fermTopOf(g) {
  const t = g && FERM_TOPS[g.fermPic]; if (!t) return null;
  const w = +g.w || 90, hh = +g.h || 90, old = g.fermPic === 'tallbucket' || g.fermPic === 'buckettap';
  // with its Airlock drawn (2026-12-31) the picture is a little smaller under the Airlock, its opening lower
  const ty = (g.small?.airlock || (old && !g.small)) ? 14 + t[0] * 0.84 : t[0];
  return { x: Math.round((+g.x || 0) + w / 2), y: Math.round((+g.y || 0) + hh * ty / 90), small: !!t[1] };
}
// the top of a vessel the hose end at c goes into: a small opening only near it, a wide top anywhere in the vessel's top third.
// vessels = the vessels with a top on this Tab, the one drawn last first. Returns { v, c: [x, y] } or null.
export function topUnder(vessels, c, topPoint) {
  let best = null;
  for (const v of vessels) {
    const ft = fermTopOf(v); if (!ft?.small) continue;
    const d = Math.hypot(ft.x - c[0], ft.y - c[1]);
    if (d <= SMALL_TOP_PX && (!best || d < best.d)) best = { d, v, c: [ft.x, ft.y] };
  }
  if (best) return { v: best.v, c: best.c, small: true };
  const v = vessels.find(v => !fermTopOf(v)?.small && c[0] >= (v.x || 0) && c[0] <= (v.x || 0) + (v.w || 90) && c[1] >= (v.y || 0) && c[1] <= (v.y || 0) + (v.h || 90) / 3);
  return v ? { v, c: topPoint(v) } : null;
}
