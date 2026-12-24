// Tab Link (OakBarn Brewery, 2026-12-24, Rule 5.53: "The Manifold on the hot side could be connected to the manifold on the Fermentor
// tab. So that means a need for a Connection device between Tabs"; his brewery: "The plate chiller output goes to a hose that goes
// through a wall ... The hose in the fermentor room is movable with a QD"). A Tab Link is an IP with a Link name (.tabLink). Two Tab
// Links with the same Link name, on two different Tabs, are one real pipe or hose: flow goes in one and comes out of the other, so the
// flow colors carry on to the other Tab. A pipe or hose joins a Tab Link like any IP, and a Quick Disconnect hose can be connected to
// one (Hose_1.connect = Link_1 on its Tab). One partner only: for several fermentors, Tees and valves after it do the picking.
// A Link with no partner (none yet, a third one with the same name, or both on one Tab) is an open end, as a hose hanging there would be
// (OakBarn Brewery, 2026-12-24): flow that reaches it pours out. A shut valve or check valve before it, or an End Cap on it, stops it.

export const linkKey = n => String(n ?? '').trim().toLowerCase();
export const isTabLink = g => g?.kind === 'ip' && !!linkKey(g.tabLink);

const sameName = (graphics, k) => (graphics ?? []).filter(x => isTabLink(x) && linkKey(x.tabLink) === k);

// the other end of a Tab Link, or null when it has none
export function tabPartner(graphics, g) {
  const k = isTabLink(g) && linkKey(g.tabLink);
  if (!k || !g.workspace) return null;
  const all = sameName(graphics, k);
  if (all.length !== 2) return null;
  const o = all.find(x => x.id !== g.id);
  return o && o.workspace && o.workspace !== g.workspace ? o : null;
}

// why a Tab Link has no partner, in plain words ('' when it has one)
export function linkProblem(graphics, g) {
  if (!isTabLink(g)) return 'It has no Link name.';
  if (tabPartner(graphics, g)) return '';
  const all = sameName(graphics, linkKey(g.tabLink));
  if (all.length < 2) return `No other Tab has a Tab Link named ${String(g.tabLink).trim()}.`;
  if (all.length > 2) return `${all.length} Tab Links are named ${String(g.tabLink).trim()}. Only two can share a Link name.`;
  return 'Both Tab Links with this Link name are on the same Tab. Put the other one on another Tab.';
}

// the Tab itself and every Tab joined to it through Tab Links, one after the other (Hot Side -> Fermentors -> ...)
export function linkedTabs(graphics, ws) {
  const out = [ws], links = (graphics ?? []).filter(isTabLink);
  if (!links.length) return out;
  for (let i = 0; i < out.length; i++) {
    for (const g of links) {
      if (g.workspace !== out[i]) continue;
      const o = tabPartner(graphics, g);
      if (o && !out.includes(o.workspace)) out.push(o.workspace);
    }
  }
  return out;
}

// the next free Link name: Link_1, Link_2 ...
export function nextLinkName(graphics) {
  const used = new Set((graphics ?? []).filter(isTabLink).map(g => linkKey(g.tabLink)));
  let n = 1; while (used.has(`link_${n}`)) n++;
  return `Link_${n}`;
}

// the Link name was changed on one end (old -> now): the partner it had takes the new name too, so the pair stays one.
// Returns the partner that was renamed, or null.
export function renameLink(graphics, g, old) {
  const k = linkKey(old);
  if (!k || !isTabLink(g) || linkKey(g.tabLink) === k) return null;
  const was = sameName(graphics, k).filter(x => x.id !== g.id);
  if (was.length !== 1 || was[0].workspace === g.workspace) return null;
  was[0].tabLink = String(g.tabLink).trim();
  return was[0];
}
