// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Did this brewer import their brewery from the other program? (OakBarn Brewery, 2026-12-23: "Use BruControl in Importers of BruControl
// only"; "And the Menu Item for Workspaces and Scripts only visible to BruControl importers"; Rule 11.3). ONE test for the whole Panel and
// the Brain, so the menu, the firmware warning and anything later never disagree. It reads the Schema's own saved defaults (kept on the
// Brain, so it holds after a restart, on every screen): the mark set when an Importer's file is opened in the Setup Interview, which
// Clear the import and Start Over keep, or that file itself. cfg: the Schema's config (S.config in the Panel, store.config on the Brain).
export const fromBruControl = cfg => !!(cfg?.brewDefaults?.bruImported || cfg?.brewDefaults?.importPorts?.file);
// the mark to save with brewDefaults when an Importer's file is read
// (bruHeldCleared false: a file read again may hold Workspaces and Scripts again, so the Menu offers them again, Rule 15.5 point 8)
export const BRU_IMPORTED = { bruImported: true, bruHeldCleared: false };
// what the import held for later (Workspaces, Scripts, Globals ...) still there? Cleared by ☰ Menu > Clear the import items held for later
export const bruHeld = cfg => fromBruControl(cfg) && !cfg?.brewDefaults?.bruHeldCleared;
