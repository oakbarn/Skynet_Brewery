// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brewing guides (OakBarn Brewery, 2026-12-30: "and Dialog with links to the Oakbarn page for all of the instructions"; Rule 11.18,
// Help 270): the ☰ Menu > Brewing guides tab lists every how-to page on oakbarnbrewery.com/brewing/ and opens each one in the
// person's own default browser (extlinks.js). Only OakBarn Brewery's own pages are listed here: no shop or affiliate links.
//
// TO ADD A GUIDE: add one line to its group below: [page file name on the site, the title shown, the short tip shown on hover].
// Keep the groups and titles the same as on https://oakbarnbrewery.com/brewing/ (its index.html). A new group is one more entry.
// "All brewing guides" opens that index page, so a page added to the site shows there before Skynet's list is updated.

export const GUIDES_BASE = 'https://oakbarnbrewery.com/brewing/';
export const GUIDES_INDEX = GUIDES_BASE;

export const GUIDE_GROUPS = [
  ['Getting started', [
    ['how-beer-is-made.html', 'How beer is made: from grain to glass', 'Malt, mash, boil, hops, chill, yeast, ferment and package, in plain words.'],
    ['sanitation.html', "Sanitation: killing what you can't see", 'Why sanitation matters most, what to sanitize, which sanitizers to use, and No Boil kits and kitchen pots.'],
    ['brewery-setups.html', 'Brewery setups: one, two and three vessels', 'All in One, brew in a bag, two vessel, three vessel, HERMS and RIMS compared.'],
    ['extract-brewing.html', 'Your first extract brew', 'A first 5 gallon batch from malt extract, with specialty grains, on a stovetop.'],
    ['no-boil-steps.html', 'No Boil brewing, step by step', 'A No Boil kit from start to finish: what to buy, the water, sanitizing, mixing the kit and pitching the yeast.'],
    ['all-grain-brewing.html', 'Moving to all grain', 'What changes from extract to all grain: equipment, mash, sparge, efficiency and time.'],
  ]],
  ['Mash and sparge', [
    ['brewing-water.html', 'Water for brewing', 'Chlorine, mash pH, minerals, and how much strike water to use and how hot.'],
    ['mashing.html', 'Mashing: temperatures and rests', 'The enzymes, mash temperature and body, step mashes, mash out and holding temperature.'],
    ['fly-sparge-by-hand.html', 'Fly sparging by hand', 'Vorlauf, sparge water temperature, water over the grain bed, flow rate and when to stop.'],
    ['fly-sparge-automated.html', 'Fly sparging with automation', 'Floats, flow meters, pumps and valves: what the controller watches and what you still do.'],
    ['low-oxygen-brewing.html', 'Low oxygen brewing', 'What it is, why some brewers use it, and simple steps to keep oxygen out of the hot side.'],
  ]],
  ['Boil, hops and chilling', [
    ['boil-and-hops.html', 'The boil and hop additions', 'Why wort is boiled, how long, and when to add hops for bitterness, flavor and aroma.'],
    ['hop-stands.html', 'Hop stands and whirlpool hops', 'Hops after the boil: what temperature to use and how it changes the beer.'],
    ['hop-infusers.html', 'Hop infusers and hop backs', 'An inline hop infuser between the kettle and the chiller, and what it does.'],
    ['chilling-wort.html', 'Chilling wort', 'Why to chill fast, and the ways to do it: ice bath, immersion, counterflow and plate chillers.'],
  ]],
  ['Yeast and fermentation', [
    ['yeast-and-pitching.html', 'Yeast and pitching', 'Picking a yeast, how much to pitch, dry or liquid, and oxygen for the wort.'],
    ['yeast-starter.html', 'Making a yeast starter', 'How big, what wort, stir plate or shaking, and when to pitch.'],
    ['kveik-yeast.html', 'Kveik: Norwegian farmhouse yeast', 'Why Kveik ferments hot and fast, how to brew with it, and how to dry and keep it.'],
    ['fermentation-temperature.html', 'Fermentation temperature', 'The ranges for ales and lagers, and easy ways to control them.'],
  ]],
  ['Kegs, cleaning and tasting', [
    ['kegging-and-bottling.html', 'Kegging and bottling', 'Priming sugar for bottles, kegging and force carbonating, CO2 pressures and safety.'],
    ['fermenting-in-kegs.html', 'Fermenting and transferring in Cornelius kegs', 'Fermenting, lagering and moving beer in Cornelius kegs with CO2.'],
    ['cleaning-and-sanitizing.html', 'Cleaning your brewing gear', 'Cleaning by the way you brew: kitchen pots and No Boil kits, one pot and All in One, pumps and a manifold.'],
    ['brew-day-cleanup.html', 'How we clean up on brew day', 'The brewery rules, the clean-up order, and cleaning the kettle, mash tun, pump and chiller.'],
    ['spent-grain.html', 'What to do with spent grain', 'The wet grain left after an all grain brew: feeding livestock safely, composting and baking.'],
    ['rating-beer.html', 'How we rate a beer', 'A 1 to 10 rating sheet, the words from Throw Away to OMG, and what common faults tell you.'],
  ]],
  ['Building your brewery', [
    ['esp32-temperature-probes.html', 'Start automating with one ESP32 and temperature probes', 'The easiest first step into automation: one ESP32 and a few temperature probes that track temperatures and control nothing.'],
    ['calibrating-probes-and-kettles.html', 'Calibrating thermometers and kettles', 'Check a thermometer or temperature probe in an ice bath and in boiling water.'],
    ['manifold-2-vessel.html', 'A 2 vessel manifold you can upgrade', 'A hand-valve manifold for 2 vessels and 1 pump that can be motorized later, with a parts list.'],
    ['manifold-3-vessel.html', 'A 3 vessel manifold you can upgrade', 'A hand-valve manifold for 3 vessels and one or two pumps that can be motorized later.'],
  ]],
];

export const guideUrl = file => GUIDES_BASE + file;
// every guide in order, with its group: { group, file, title, tip, url }
export const allGuides = () => GUIDE_GROUPS.flatMap(([group, list]) => list.map(([file, title, tip]) => ({ group, file, title, tip, url: guideUrl(file) })));

export const GUIDES_TIP = 'How-to guides for brewing on oakbarnbrewery.com: click one to open it in your web browser';
export const GUIDES_NOTE = 'Each guide opens on oakbarnbrewery.com in your web browser. It needs the internet.';
