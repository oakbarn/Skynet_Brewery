// Saved Recipes that come with a sample (OakBarn Brewery, 2026-12-28: "Make this a sample saved Recipe in the 3 Vessel Sample").
// A sample folder may have recipes/<name>.json: each is put in the Recipe library (☰ Menu > Recipe > Library) when the sample is
// loaded, and once for a Schema made from that sample before it had them. It is never put in over a saved Recipe with the same
// name, and a Recipe the brewer deleted is not put back: the Schema keeps the names it was given in config.sampleRecipes.
// The Recipe library is shared by every Schema, so this only adds; nothing is opened and the Recipe in use is not changed.
import fs from 'node:fs';
import path from 'node:path';
import { sampleFolder } from './samples.js';

export function sampleRecipeFiles(dirs, id) {
  const folder = id && sampleFolder(dirs, id), dir = folder && path.join(folder, 'recipes');
  if (!dir || !fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } })
    .filter(r => r && typeof r.name === 'string' && r.name.trim());
}

// store: the panel's store (config.sample names the sample); recipes: the RecipeStore. Returns the names put in the library.
export function addSampleRecipes(dirs, store, recipes) {
  const c = store.config, list = sampleRecipeFiles(dirs, c?.sample);
  if (!list.length) return [];
  const had = Array.isArray(c.sampleRecipes) ? c.sampleRecipes : [], added = [];
  let changed = false;
  for (const r of list) {
    if (had.includes(r.name)) continue;
    if (!recipes.byName(r.name)) { recipes.save(r); added.push(r.name); }
    had.push(r.name); changed = true;
  }
  if (changed) { c.sampleRecipes = had; store.writeConfig(); }
  return added;
}
