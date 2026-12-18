// The vessels the Importer's file shows, Retired items and the Discard choice (OakBarn Brewery, 2026-12-14; public/importports.js)
import assert from 'node:assert/strict';
import { vesselsFromFile, isRetired, keptItems, roleGuesses, kindGuesses, onOffItems, portsFromFile, gridItems, VESSEL_ROLES, ONOFF_KINDS, importPortsClean, DISCARD } from '../public/importports.js';

const D = 'Mega';
const el = (name, type, channel, extra = {}) => ({ name, type, device: D, channel, ...(type === 'temperature' ? { sensor: 'ntc' } : {}), label: extra.display || name, bru: { name, ...(extra.display ? { display: extra.display } : {}) }, ...extra });
const file = { kind: 'Skynet Schema file', schema: { devices: [{ name: D, id: 'MB', board: 'mega', connection: 'serial', port: 'COM3' }], workspaces: [{ name: 'Brewery' }],
  elements: [
    el('MB_57_10kBigMac_B1', 'temperature', 57, { display: 'Big Mac °F' }),
    el('MB_05_Hys_BigMac_H', 'digitalOut', 5, { display: 'Big Mac Hystersis', subtype: 'element', heatMethod: 'hysteresis', input: 'MB_57_10kBigMac_B1' }),
    el('old_MB_02_Duty80_BigMacElement2_Wo1', 'digitalOut', 2, { display: 'Old Big Mac Duty Cyle', subtype: 'element', heatMethod: 'dutyCycle', input: 'MB_57_10kBigMac_B1' }),
    el('MB_17_do_BigMac2Contactor_Wo1', 'digitalOut', 17),
    el('MB_58_10KRadiator_B1', 'temperature', 58, { display: 'Radiator °F' }),
    el('MB_08_Duty_Radiator_H', 'digitalOut', 8, { display: 'Radiator Duty Cycle', subtype: 'element', heatMethod: 'dutyCycle', input: 'MB_58_10KRadiator_B1' }),
    el('MB_07_PID_Quadzilla_WO1', 'digitalOut', 7, { display: 'Quadzilla PID', subtype: 'element', heatMethod: 'pid', input: 'MB_58_10KRadiator_B1' }),
    el('oldMB_15_do_QuadzillaContactor_Wo1', 'digitalOut', 15),
    el('MB_55_10K_Brew_Kettle_B1', 'temperature', 55, { display: 'Brew Kettle °F' }),
    el('MB_24_do_BrewKettleBurner_B1', 'digitalOut', 24),
    el('MB_23_do_BrewKettleIgnitor_Wo1', 'digitalOut', 23),
    el('MB_60_10K_MLT_Out_B1', 'temperature', 60, { display: 'Mash Tun Out °F' }),
    el('MB_09_PWM_RIMs_Heat', 'pwmOut', 9, { display: 'RIMs PWM' }),
    el('MB_19_do_RIMS_Radiator_Control_B1', 'digitalOut', 19),
    el('MB_14_do_RIMs_Contactor_Heat', 'digitalOut', 14),
    el('VGC_13_do_HermsWort_On_B1', 'digitalOut', 13, { subtype: 'valve' }),
    el('Ferm1TempProbe', 'temperature', 30), el('Ferm2TempProbe', 'temperature', 31),
    el('Ferm1Heat', 'digitalOut', 32, { subtype: 'element', input: 'Ferm1TempProbe' }), el('Ferm1Cool', 'digitalOut', 33, { input: 'Ferm1TempProbe', heatMethod: 'hysteresis' }),
    el('Ferm2Heat', 'digitalOut', 34, { subtype: 'element', input: 'Ferm2TempProbe' }), el('Ferm2Cool', 'digitalOut', 35, { input: 'Ferm2TempProbe', heatMethod: 'hysteresis' }),
    el('old_Pump_Spare', 'digitalOut', 40, { subtype: 'pump' }),
  ] },
  bru: { scripts: [{ name: 'scrPick', text: 'vS_Msg = "1 = Radiator\\n2 = Big Mac\\n3 = Brewzilla\\n4 = Digiboil\\n5 = Not A Choice\\n6 = BrewKettle"\nvS_X = "1 = Yes\\n2 = No\\n3 = Maybe"' }] } };

const v = vesselsFromFile(file);
const by = Object.fromEntries(v.map(x => [x.label, x]));
assert.deepEqual(v.map(x => x.label).sort(), ['Big Mac', 'Brew Kettle', 'Brewzilla', 'Digiboil', 'Ferm1', 'Ferm2', 'Mash Tun', 'Radiator']);
assert.deepEqual(by['Big Mac'].heaters.map(h => [h.name, !!h.retired]), [['MB_05_Hys_BigMac_H', false], ['old_MB_02_Duty80_BigMacElement2_Wo1', true]], 'heaters named alike are one vessel; Old ... is Retired');
assert.equal(by['Big Mac'].retired, false, 'a vessel is Retired only when all its heaters are');
assert.deepEqual(by['Big Mac'].contactors.map(c => c.name), ['MB_17_do_BigMac2Contactor_Wo1']);
assert.deepEqual(by.Radiator.heaters.map(h => h.name), ['MB_08_Duty_Radiator_H', 'MB_07_PID_Quadzilla_WO1'], 'two heaters on one probe are one vessel');
assert.deepEqual(by.Radiator.contactors.map(c => c.name), ['oldMB_15_do_QuadzillaContactor_Wo1']);
assert.equal(by['Brew Kettle'].heat, 'gasburner'); assert.equal(by['Brew Kettle'].role, 'bk');
assert.deepEqual(by['Brew Kettle'].igniters.map(i => i.name), ['MB_23_do_BrewKettleIgnitor_Wo1']);
assert.equal(by['Mash Tun'].heat, 'rims'); assert.equal(by['Mash Tun'].role, 'mlt');
assert.deepEqual(by['Mash Tun'].heaters.map(h => h.name).sort(), ['MB_09_PWM_RIMs_Heat', 'MB_19_do_RIMS_Radiator_Control_B1'], 'the RIMS parts are one, not the Radiator, and not a valve named after it');
assert.deepEqual(by['Mash Tun'].probes.map(p => p.name), ['MB_60_10K_MLT_Out_B1']);
assert.equal(by.Ferm1.role, 'fv'); assert.deepEqual(by.Ferm1.heaters.map(h => h.name).sort(), ['Ferm1Cool', 'Ferm1Heat'], 'Ferm1 and Ferm2 are two vessels');
assert.equal(by.Brewzilla.source, 'scripts'); assert.equal(by.Digiboil.source, 'scripts');
assert.ok(!by['Not A Choice'] && !by.Maybe, 'a menu entry that is not a vessel, and a menu with no vessels, are left out');
assert.deepEqual(v.map(x => x.n), v.map((_, i) => i + 1));
assert.deepEqual(vesselsFromFile({ ...file, bru: undefined }).filter(x => x.source === 'scripts'), []);

// Retired and Discard
assert.ok(isRetired({ name: 'old_MB_02' }) && isRetired({ name: 'oldMB_15' }) && isRetired({ name: 'x', display: 'Old Big Mac' }));
assert.ok(!isRetired({ name: 'Oldham_Pump' }) && !isRetired({ name: 'Golden' }) && !isRetired({ name: 'MB_02_old' }));
assert.ok(VESSEL_ROLES.some(([r]) => r === DISCARD) && ONOFF_KINDS.some(([k]) => k === DISCARD));
const { items } = portsFromFile(file), key = n => items.find(i => i.name === n).key;
const roles = roleGuesses(items);
assert.equal(roles[key('old_MB_02_Duty80_BigMacElement2_Wo1')], DISCARD, 'a Retired heater starts on Discard');
assert.notEqual(roles[key('MB_57_10kBigMac_B1')], DISCARD, 'its probe is not discarded with it');
const kinds = kindGuesses(items, roles);
assert.equal(kinds[key('old_Pump_Spare')], DISCARD, 'a Retired On / Off output starts on Discard');
assert.ok(!onOffItems(items, roles).some(i => i.key === key('old_MB_02_Duty80_BigMacElement2_Wo1')));
const ip = importPortsClean({ file: 'import.json', items, roles, kinds, picks: {} });
assert.equal(ip.roles[key('old_MB_02_Duty80_BigMacElement2_Wo1')], DISCARD, 'Discard is kept on the Brain');
assert.equal(ip.kinds[key('old_Pump_Spare')], DISCARD);
const kept = keptItems(ip);
assert.equal(kept.length, items.length - 3, 'the two Old heater and contactor rows and the old pump');
assert.ok(!kept.some(i => isRetired(i) && (ip.roles[i.key] === DISCARD || ip.kinds[i.key] === DISCARD)));
assert.ok(!gridItems(ip).some(i => i.key === key('old_Pump_Spare')), 'a Discarded pump is not on the Manifold Grid');

// 2026-12-16 (OakBarn Brewery: "Make sure the purported gallons are updated in Skynet and why only 1 fermentor, there is Ferm 1 and Ferm 2")
{
  const { fermentorNumbers, findParts } = await import('../public/importer/connect.js');
  const { pageVessels } = await import('../public/importports.js');
  const { importFermVessels, importPickAnswers } = await import('../public/setupinterview.js');
  assert.deepEqual(fermentorNumbers('Ferm1Heat Ferm2TempProbe FV2'), [1, 2]);
  assert.deepEqual(fermentorNumbers('Fermenter temp'), [0]);
  const p = findParts({ elements: [{ name: 'a', type: 'temperature', device: 'M', bru: { name: 'Ferm1TempProbe' } }, { name: 'b', type: 'temperature', device: 'M', bru: { name: 'Ferm2TempProbe' } }] });
  assert.deepEqual(p.vessels.map(v => v.name), ['Fermenter 1', 'Fermenter 2'], 'each numbered fermentor its own row');
  assert.deepEqual(findParts({ elements: [{ name: 'g', type: 'switch', bru: { name: 'gblS_Status_Fermentor_6' } }] }).vessels.map(v => v.name), ['Fermenter'], 'not on a Port: one row');
  const rows = pageVessels([{ name: 'HLT', side: 'hot', details: { use: 'hlt', heat: 'gas', volume: 15 } }, { name: 'Fermenter 1', side: 'cold', details: { volume: 7 } }, { name: 'Fermenter 2', side: 'cold', details: {} }], [], 'US');
  assert.deepEqual([rows[0].volume, rows[0].volumeUnits], [15, 'US']);
  assert.equal(importFermVessels(rows).length, 2);
  const c = importPickAnswers(rows[0], 1, { v1Size: { units: 'US', diameter: '16' } });
  assert.deepEqual(c.v1Size, { units: 'US', diameter: '16', volume: '15' }, 'the Volume typed in the Importer is the Purported Volume');
  assert.equal(importPickAnswers({ label: 'BK' }, 2).v2Size, undefined);
}
console.log('importvessels tests passed');
