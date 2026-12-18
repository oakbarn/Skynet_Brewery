// The Skynet Interface Name (OakBarn Brewery markup of the Importer's ID page, 2026-12-17): each Interface may get a new name in the Skynet
// Panel. An Interface called BruControl starts as its ID + _Skynet (BR_Skynet), since the word BruControl is never shown in the Panel
// (Rule 11.3). Shared by the Importer page and lib/importer.js.
export const skynetIfaceName = (name, id) => /brucontrol/i.test(String(name ?? '')) ? `${String(id ?? '').trim().toUpperCase() || 'IF'}_Skynet` : String(name ?? '').trim();
