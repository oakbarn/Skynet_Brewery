// Hidden under another item (Rule 2.86, OakBarn Brewery, 2026-12-18: "This was easy to do in BruControl and we need to do something so
// it is not as easy in Skynet. The Boil Timer was on top of the other so never visible. When Skynet is in Build mode, maybe a small Icon
// if a Device or Widget is hidden under another"). In Edit layout a Device or Widget that is covered by the items drawn above it
// gets a small 👁 mark on its top left corner; a click on the mark opens its Properties, where its Layer Order (1 = on top) brings it up.
// Only the drawing is looked at: nothing is moved or changed by itself.

export const HIDDEN_SHARE = 0.8;        // covered this much (8 of every 10 points of it) = hidden
const STEPS = 10;                       // points looked at across and down

// how much of rectangle r (left, top, right, bottom) the rectangles in covers hide, 0 to 1, by looking at a grid of points on it
export function coveredShare(r, covers) {
  const w = r.right - r.left, hgt = r.bottom - r.top;
  if (!(w > 0 && hgt > 0)) return 0;
  const on = covers.filter(c => c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom);
  if (!on.length) return 0;
  let hit = 0;
  for (let i = 0; i < STEPS; i++) for (let j = 0; j < STEPS; j++) {
    const x = r.left + (i + 0.5) * w / STEPS, y = r.top + (j + 0.5) * hgt / STEPS;
    if (on.some(c => x >= c.left && x <= c.right && y >= c.top && y <= c.bottom)) hit++;
  }
  return hit / (STEPS * STEPS);
}

// items listed bottom first (the order they are drawn in), each { rect, cover, check }: cover = it can hide what is under it,
// check = it is a Device or Widget to look at. Gives back the indexes of the hidden ones.
export function hiddenOnes(items, share = HIDDEN_SHARE) {
  const out = [];
  items.forEach((it, i) => {
    if (!it.check) return;
    const above = items.slice(i + 1).filter(o => o.cover).map(o => o.rect);
    if (coveredShare(it.rect, above) >= share) out.push(i);
  });
  return out;
}
