// Skynet Panel - server
// Run:  node --no-warnings server.js   then open http://<this computer>:8080 in any browser
import { skynetPicId, skynetPicRows, SKYNET_IMAGES } from './lib/skynetpicids.js';
import { mediaDefaults, userFolderError, cleanFolder, DEFAULT_WORDS, AUDIO_FOLDERS, USER_VIDEO } from './public/mediapaths.js';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
// The Brain's own addresses on a home network (OakBarn Brewery, 2026-11-16: "it is possible for Skynet to suggest a Network address
// based on the Brain's IP address"): IPv4, not the Brain talking to itself, home ranges first (192.168, 10, 172.16-31); a Tailscale
// 100.x address is left out, as no board is on it. The Add Interface pop-up suggests a board address on the same network (Rule 18.39).
function brainIps() {
  const home = a => /^192\.168\./.test(a) ? 0 : /^10\./.test(a) ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 2 : 9;
  try {
    return Object.values(os.networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal && home(n.address) < 9)
      .map(n => n.address).sort((a, b) => home(a) - home(b));
  } catch { return []; }
}
import { fileURLToPath } from 'node:url';
import { readStandby, writeStandby, clearStandby, onBrainComputer, otherScreens, startAgain, spawnInBackground } from './lib/brainstate.js';
import { brainJob } from './lib/startbrain.js';
import net from 'node:net';
import { writeStopKey, removeStopKey, stopAllowed } from './lib/stoppanel.js';
import { openAppWindow, closeAppWindow, openInDefaultBrowser } from './lib/appwindow.js';
import { DONATE_LINK } from './lib/donation.js';
import { hopAlertToAlarms, hopAlarmOff, brewWidgets, brewTab, catchUpHopDrop } from './lib/processwidgets.js';
import { brewPanel, panelOf, panelLines, panelProcesses, mayWrite } from './lib/brewpanel.js';      // the Brew Day panel of an Interview build (Rule 16.19)
import { ProcessTemplates, MAJOR_STEPS, FIELDS, RECIPE_FIELDS, brewSetup, buildBrewDay, recipeValues, brewNames, isBrewName, SKIP } from './lib/brewprocess.js';
import { checkControlled } from './public/semi.js';
import { isCodeValue } from './public/codevalue.js';
import { controlMethods, offsetSigns } from './public/heatmethod.js';
import { Store, fixValveLists, cleanName, ELEMENT_TYPES, G_KINDS, API_MODES, INPUT_PROPS, mainProp, attrsOf, boolAttrs, insertGroup } from './lib/store.js';
import { followGoLines } from './lib/goline.js';
import { CLASSES, addSteps } from './lib/scaffold.js';
import { Engine, tokenize } from './lib/engine.js';
import { ErrorLog } from './lib/errorlog.js';      // the Process Error Log and the Fix before next Brew Day list (Rule 10.13)
import { runCheck } from './lib/checkrun.js';
import { unitsOnSave, unitsOnShow, unsureWarning } from './lib/proctemp.js';
import { Logger, LOG_MODES } from './lib/logger.js';
import { cleanDatabase, ApiGuard, apiList, apiItem, apiPut, byApiName } from './lib/itemapi.js';
import { apiNameListError, apiNameItems, voiceUsed } from './public/apiname.js';
import { buildCsv, readingUnits, csvReading, csvFileName, cleanLogSets } from './lib/logcsv.js';
import { Hardware, loadSerial } from './lib/hardware.js';
import { firmwareFiles, FW_CHIPS } from './lib/espflash.js';
import { loadBoard, backupBoard, restoreBoard, canLoad, versionOf, LOADABLE, guardLoad, BOARD_FW } from './lib/boardflash.js';
import { listPorts as listSerial } from './lib/samflash.js';
import { switchRows, switchCheck, settingsRows, settingsText, settingsFileName, listBackups as listFwBackups, switchBoard, afterSwitch, goBackRows, goBackCheck, goBackBoard, afterGoBack } from './lib/fwswitch.js';
import { parseWifiReport, hydroFor, decodeBle, hydroForBle } from './public/hydrometer.js';
import { importBeerXml } from './lib/beerxml.js';
import { Control } from './lib/control.js';
import { addNewBrewDay } from './lib/newbrewday.js';
import { voiceCurtain, voiceOnSave } from './lib/voicecurtain.js';
import { BoilVideo, addBoilVideo } from './lib/boilvideo.js';      // the boil videos (Rule 7.28)
import { catchUpFlow, catchUpGrainWords } from './lib/flowcatchup.js';
import { catchUpDeltas, deltaTick } from './lib/mashdelta.js';      // the Mash and Fermentor Deltas (Rule 2.90)
import { addFermentProcesses } from './lib/fermrun.js';      // one Process and one schedule display per fermentor (Rule 16.20)
import { keepFermOn, restoreFermOn } from './lib/fermrestart.js';
import { BACKUP_MS, writeBackup, readBackup as readFermBackup, restoreBatches, runningFermentors, clockSuspect, readOffset, writeOffset, clockApart } from './lib/fermbackup.js';
import { catchUpAdvanceLamp } from './lib/advancelamp.js';      // the Advance switch as a Lighted Button, Lamp only (Rule 1.20)
import { catchUpStepPanel } from './lib/steppanel.js';      // the Brew Day step panel of the 3 Vessel Brew House (Rule 16.19)
import { addManifoldSets, addManifoldIso, addCannedSets } from './lib/manifoldcatchup.js';      // Manifold Sets for a Schema saved before them (Rule 16.17)
import { listSamples, loadSample, sampleOverwrites } from './lib/samples.js';
import { addSampleRecipes } from './lib/samplerecipes.js';
import { Schemas, tabLockedMsg } from './lib/schemas.js';
import { cleanTransfers, cleanFirst, cleanLowFactor, isTank } from './public/transfers.js';
import { cleanSets, twiceNamed } from './public/manifoldsets.js';      // Manifold Sets (Rule 16.17)
import { brewDayUses } from './public/valveswitch.js';      // 🔁 Manual to Motorized (Rule 6.62)
import { EOFF_SCOPES, eoffScopeOf, eoffSpared, processSpared } from './public/eoffscope.js';      // what Emergency Off stops (Rule 6.41)
import { pushRateGlobals } from './lib/xferglobals.js';
import { importFolder, listSchemaFiles, listJsonFiles, IMPORT_LATEST, readSchemaFile } from './lib/importer.js';
import { ownImportSummary, mergeOwnImport } from './lib/ownimport.js';
import { findHeld, heldTotals, clearHeld } from './lib/heldclear.js';
import { importedGraphs } from './public/importgraphs.js';
import { isMediaFile, writeMediaFiles, mediaFileName } from './lib/importmedia.js';
import { portsFromFile } from './public/importports.js';      // Interfaces and Ports from the Importer's file (Rule 6.46)
import { THEME_KEYS, forceLookOnTabs, restoreTabs } from './public/themes.js';
import { EquipmentProfiles, withVolumes, lockedMsg as lockedMsgFor } from './lib/equipment.js';
import { ProfileStore, PROFILE_KINDS, DEFAULT_PUMP_OVERLAY, DEFAULT_VALVE_OVERLAY, NEW_TAB_KEYS } from './lib/profiles.js';
import { readRecipeFile, cleanRecipe, RecipeStore, datedCopy, HopAlerts, recipeView, brewOnTab, defaultBrewOn, fitBrewOn, brewOnEfficiency, recipeForBrowser, brewOnFromBrowser } from './lib/recipe.js';
import { newUserRecipe, expectedGravity, measuredEfficiency, averageEfficiency, RECIPE_LEVELS } from './public/recipecalc.js';
import { LEARNED, entryOf, setEntry, learnedStored, learnedShown } from './public/volumes.js';
import { Templates } from './lib/templates.js';
import { catchUpGroupKeys } from './lib/groupkeys.js';
import { seedDefaults, renameOldProcessesFolder } from './lib/seed.js';
import { applyKeptSettings } from './lib/freshstart.js';
import { setupPictureGroups, listGroups, setupAudioFolders } from './lib/picgroups.js';
import { VIDEO_MIME } from './public/videowidget.js';
import { SkynetPictures } from './lib/skynetpics.js';
import { MusicPack } from './lib/musicpack.js';
import { listBackups, readBackup, checkConfigText, applyConfigText } from './lib/configfile.js';
import { Pictures, isHelpPicture } from './lib/vectorize.js';
import { helpPictureSvg } from './lib/helppictext.js';
import { MediaFiles } from './lib/mediafiles.js';
import { FileMove, missingMedia, ownMedia } from './lib/filemove.js';
import { MqttBridge, isShared, itemRule, cleanItems } from './lib/mqtt.js';
import { voicePress, wordsToButton, VOICE_BUTTON_IDS } from './lib/voicepress.js';
import { seal } from './lib/seal.js';
import { plain } from './lib/values.js';
import { Help, IMPORTER_HELP } from './lib/help.js';
import { englishPieces, exportParts, importParts, keepEnglish, ownKeep, saveOwnKeep, userLanguage, userBalloons, userStatus, userFonts, addUserFont, removeUserFont, packageFonts, fontsCss, fontFileName, FONT_TYPES, PART_KB } from './lib/helplang.js';
import { clock } from './lib/simclock.js';
import { portUse, fwOffBack } from './lib/fwportuse.js';      // ⚡ Load firmware turns the Interface on that USB Port Off, then On (2027-01-01)
import { Simulation, SPEEDS, JUMP_WHEN } from './lib/simulation.js';
import { timeline } from './lib/timeline.js';
import { Messaging, CARRIERS } from './lib/messaging.js';
import { watchAlarmEmails } from './lib/alarmemail.js';
import { cleanTalkLine } from './public/boardtalk.js';      // Board Talk (Rule 6.27)
import { watchAlarmOutputs } from './lib/alarmoutputs.js';      // Alarm Digital Outputs (Rule 7.19)
import { watchContactors } from './lib/contactor.js';      // a Contactor turned Off while its heater is On (Rule 6.63)
import { watchDinPresses, followPressRename } from './lib/dinpress.js';      // a DIN button's On Press (Rule 6.38)
import { BrainPower } from './lib/brainpower.js';      // sleep, Windows Update restarts and restarts (Rule 6.31)
import { FlameWatch } from './lib/flamewatch.js';      // gas burner Flame Out safety (Rule 6.33)
import { BurnerLight } from './lib/burnerlight.js';      // lighting a gas burner: Igniter 10 s, then the Burner Lit Alarm (Rule 2.75)
import { checkIds, ID_RE, ID_RULE, rtdPinError, ethernetPinError, linkPinError, tidyLabel } from './public/naming.js';
import { elementNameError, checkFileName } from './public/names.js';
import { keepDeviceFixed } from './public/templates.js';
import { addGroup, groupById, checkGroupName, renameGroupInText } from './lib/dbgroups.js';
import { renameInProcesses, renameInProcess, renameMap, renameElementRefs, renameGraphicRefs, followRenames } from './lib/renames.js';
import { applyIdChanges, afterIdChanges, idRenames, changedItems, followNames } from './lib/idchange.js';
import { cleanUserStyles } from './public/styles.js';
import { kindChangeError } from './public/gkinds.js';
import { Patron } from './lib/patron.js';
import { lockDataFolder } from './lib/lockdata.js';
import { Devices, isBrainItself } from './lib/devices.js';
import { useKeySecret, newKey, KEY, refOf, keyReplacer, dropKeys, claimKeys, keyRenames, followClones, stripKeysText, keepKeysByName } from './lib/keys.js';
import { readVersion, VersionCheck } from './lib/version.js';
import { checkOfficial, repair as repairOfficial, canLock, setReadOnly, coreFiles } from './lib/official.js';
import { moveHoseEnd, isQdHose, connectChoices } from './lib/qdhose.js';
import { chillerTemplates, chillerVessels, moveChiller } from './lib/chiller.js';
import { followProcessRename, hideWhileRunning } from './public/processwidget.js';
import { followProcessRenameLed } from './public/semi.js';
import { applyPendingMove, makeMoveFile, unlock, saveChecked, stageMove, checkedFile, lastMove, usbInterfaces, remapConfig, remapSchemaFiles, suggestPorts, MAX_MOVE, MIN_MOVE_PASSWORD } from './lib/brainmove.js';
import { BoilTemp } from './lib/boiltemp.js';
import { startPowerOff, finishPowerOff, cannotWhy } from './lib/brainoff.js';
import { Auth, cleanPasswordRules, describePasswordRules, PW_CHARSETS, PW_LIMITS, COOKIE, ROLES, ROLE_INFO, roleAtLeast, isPrivateAddress, parseCookies } from './lib/auth.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = path.resolve(process.env.BREWPANEL_CONFIG ?? path.join(ROOT, 'config', 'brewery.json'));
const DATA = path.resolve(process.env.BREWPANEL_DATA ?? path.join(ROOT, 'data'));
// the key the Setup and the uninstall use to stop the panel (Rule 9.19, lib/stoppanel.js); a new one each start
const STOP_KEY = writeStopKey(DATA);
// Standby (Rule 6.32, lib/brainstate.js): an Admin put the Brain in Standby. It starts with no board connected, no Process and no
// MQTT, and every screen shows only "The Brain is in Standby" until an Admin clicks Start. Never on the Importer's Build page.
const STANDBY = process.env.SKYNET_IMPORT_BUILD === '1' ? null : readStandby(DATA);
if (STANDBY) console.log(`The Brain is in Standby (put there by ${STANDBY.by || 'an Admin'}). An Admin starts it again from any screen.`);
const PROCESSES = path.resolve(process.env.BREWPANEL_PROCESSES ?? path.join(ROOT, 'processes'));
const PUBLIC = path.join(ROOT, 'public');
// The 3 Vessel sample ships in the panel (samples/configs); every other Sample Schema comes with the add-only Skynet Sample Schemas
// Setup into sample_schemas/ (Rule 9.13). Both are listed together.
const SAMPLES = [path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')];
const HELP = path.resolve(process.env.BREWPANEL_HELP ?? path.join(ROOT, 'help'));
// The BruControl Importer's Build page (OakBarn Brewery, 2026-11-08: "Connect to your Brewery will use the same Build page as in
// Skynet Panel"; "The Only thing I see is the Process Icon needs to be greyed Out"). The Importer starts this same Panel with
// SKYNET_IMPORT_BUILD=1 on its own folder in Brewing\Import\build: no board is connected, no Brain Move or first-start copies, and
// Processes greyed out. Signing in: the Importer makes a random one-time key (SKYNET_IMPORT_KEY, at least 32 characters) and opens
// the page with it once; the page then keeps it in its own cookie. Without that key nobody is signed in.
const IMPORT_BUILD = process.env.SKYNET_IMPORT_BUILD === '1';
// a program answering on this port of this computer (the Importer, for the Setup Interview's .brucfg Import)
const portListening = port => new Promise(done => { const k = net.connect({ host: '127.0.0.1', port }); k.setTimeout(1000, () => { k.destroy(); done(false); }); k.once('connect', () => { k.destroy(); done(true); }); k.once('error', () => done(false)); });
const IMPORT_KEY = IMPORT_BUILD && String(process.env.SKYNET_IMPORT_KEY ?? '').length >= 32 ? String(process.env.SKYNET_IMPORT_KEY) : '';
const IMPORT_COOKIE = 'skynet_import_build';

// The processes folder (Rule 9.18): earlier trial versions called it scripts. A panel that still has only scripts/ gets it
// renamed once, before anything is read, so its Processes are kept.
if (!IMPORT_BUILD) try { if (renameOldProcessesFolder(PROCESSES)) console.log(`Renamed the scripts folder to ${path.basename(PROCESSES)}`); }
catch (e) { console.log(`Could not rename the scripts folder to processes: ${e.message}`); }

// Move Brain (Rule 9.9, lib/brainmove.js): a Brain Move file brought in from the old Brain is put in place first, before anything
// is read. This Brain's own config, data, processes and media go to backups/before_brain_move_<date>.
const MOVE_DIRS = { config: path.dirname(CONFIG), data: DATA, processes: PROCESSES, media: path.join(path.dirname(CONFIG), '..', 'media') };
let moved = null;
if (!IMPORT_BUILD) try { moved = applyPendingMove(ROOT, MOVE_DIRS); } catch (e) { moved = { lines: [`Brain Move failed: ${e.message}`], failed: true }; }
if (moved) for (const l of moved.lines) console.log(l);
// A release has its samples in defaults/: a folder you don't have yet (first start) gets a copy; yours are never touched
const seeded = IMPORT_BUILD ? [] : seedDefaults(ROOT);
if (seeded.length) console.log(`First start: copied the samples into ${seeded.join(', ')}`);
lockDataFolder(DATA);         // only this computer account can open the data folder (Rule 8.5, lib/lockdata.js)
useKeySecret(DATA);           // hidden keys: the browser only ever gets stand-ins for them (lib/keys.js)
const store = new Store(CONFIG, DATA);
store.load();
// a Modified Fresh Start kept the Default settings (lib/freshstart.js): they go back in now
if (!IMPORT_BUILD && applyKeptSettings(store)) console.log('Modified Fresh Start: your Default settings were put back');
// Picture groups: the eleven Skynet folders in media/Images are made (lib/picgroups.js)
setupPictureGroups(store._findMedia('Images'));
// The Skynet Audio folders (Panel Update 9, Rule 7.27): Songs, Text_to_voice, Fanfare, Beep, Nature, Go_to_work, and under Patron
if (!IMPORT_BUILD) setupAudioFolders(store._findMedia('sounds'), AUDIO_FOLDERS);
// The User Video folder (the Video Widget, Rule 7.28): media/videos is made when it is missing
if (!IMPORT_BUILD) { const vd = store._findMedia(USER_VIDEO); if (vd) try { fs.mkdirSync(vd, { recursive: true }); } catch { /* a read only media folder: the panel still runs */ } }
const logger = new Logger(store, path.join(DATA, 'brewlog.db'));
const engine = new Engine(store, PROCESSES, logger);
// Processes: a temperature is typed and shown in Settings > Units and kept in °C (Rule 2.59, lib/proctemp.js)
const procUnits = () => store.config.brewDefaults?.units === 'Metric' ? 'Metric' : 'US';
const procKeep = text => unitsOnSave(text, procUnits(), n => store.get(n), tokenize);
const procShow = text => unitsOnShow(text, procUnits(), n => store.get(n), tokenize);
// Device names given their General Type@ when a Schema loads (Rule 3.1, lib/store.js): every Process follows
const typeAtProcesses = map => { const r = renameInProcesses(engine, map); if (r.length) console.log(`Processes following the renamed Devices and Widgets: ${r.map(x => x.name).join(', ')}`); };
if (store.loadRenames?.size) typeAtProcesses(store.loadRenames);
store.on('loadRenames', typeAtProcesses);
engine.giveKeys();            // every Process has its hidden key (lib/keys.js)
let fwJob = null;      // Load firmware (Rule 6.34): the one board being loaded now, or the last one
let swJob = null;
// the Ethernet address sent to a board once its Skynet firmware runs: the ESP32-EVB's own Ethernet, or a Mega / Grand Central Ethernet
// shield ('DHCP' = the router picks; blank = no Ethernet, USB only)
const ethIpFor = (board, v) => (['esp32evb', 'mega', 'grandCentral', 'featherM0'].includes(board) ? String(v ?? '').trim() : '');      // Switch every board to the Skynet firmware (Rule 6.52): the board being switched now, or the last one
// an Interface that ⚡ Load firmware turned Off, and a Brain that stopped before the load ended: it is On again (2027-01-01)
if (fwOffBack(store.config.devices ?? [])) store.writeConfig();
const hw = new Hardware(store, { off: IMPORT_BUILD || !!STANDBY });      // the Importer's Build page and a Brain in Standby never connect a board
hw.logSink = rows => { const n = logger.addLog(rows); if (n) console.log(`Fermentation log: ${n} readings the ESP32 kept while the Brain was away`); };      // OakBarn Brewery, 2026-12-22
hw.logDir = path.join(DATA, 'logs', 'boards');
hw.holdFile = path.join(DATA, 'fermholds.json');      // each board's last confirmed fermentor holds (Rule 6.3), for the alert after a Brain restart      // Board settings: Diagnostic logging (Rule 6.27)
const auth = new Auth(DATA);
auth.passwordRules = () => store.config.passwordRules;    // Settings > Password rules
const passwordRulesView = () => ({ ...auth.rules(), text: describePasswordRules(auth.rules()), choices: Object.fromEntries(Object.entries(PW_CHARSETS).map(([k, v]) => [k, v.text])), limits: PW_LIMITS });
const messaging = new Messaging(DATA);
const devices = new Devices(DATA);
const patron = new Patron(DATA);        // the Patron Level (Rule 12.4, lib/patron.js): a Patron code unlocks the Patron perks      // Approved Devices (Rule 8.6, lib/devices.js)
const clientDev = new Map();            // event stream -> its device cookie, so removing a device signs it out at once
// Panel version (version.json, stamped by GitHub on every merge): Menu Bar and ☰ Menu > About
const PANEL_VERSION = readVersion(ROOT);
const versionCheck = new VersionCheck(PANEL_VERSION);
// Official Skynet (Rule 9.14, lib/official.js): on every start the core program files are checked against OakBarn Brewery's list of
// this version. Official and unchanged: they are made Read-only. Changed or not Official: every screen is warned, ☰ Menu > About
// names the files and an Admin can Repair. Never stops anything: a brew carries on whatever it finds. Not on the Importer's Build page.
let official = IMPORT_BUILD ? { state: 'importbuild', text: '', changed: [], missing: [], added: [] } : { state: 'checking', text: 'Checking the program files ...', changed: [], missing: [], added: [] };
async function runOfficialCheck() {
  try { official = await checkOfficial(ROOT); } catch (e) { official = { state: 'unknown', text: `Could not check the program files: ${e.message}`, changed: [], missing: [], added: [] }; }
  if (official.state === 'official' && canLock(ROOT)) setReadOnly(ROOT, coreFiles(ROOT));
  if (official.state !== 'official') console.log(official.text);
  broadcast('official', official);
  return official;
}
if (!IMPORT_BUILD) setTimeout(runOfficialCheck, 1500);   // after the panel is up, so the start is not slowed
const sim = new Simulation({ store, engine, hw });          // Simulator (settings on the Simulator bar): no real boards, faster time
sim.forNewSchema({ boot: true });                           // a new Schema not yet switched to Real starts in Simulation (Rule 10.15)
sim.apply();
engine.onRealMode = name => sim.realForBrewDay(name);       // the Brew Day's first step picked Start in Real mode (ask_mode, Rule 10.15)
hw.start();
const control = new Control(store);
control.start();
// The boil temperature here and now (☰ Menu > Default settings > Boil temperature, Rules 1.18 and 2.27): skn_Boil_Temp for every Process.
// The BruControl Import program has no running Brain, so it never asks for a weather report.
const boil = new BoilTemp(DATA, { store });
if (!IMPORT_BUILD) boil.start();
hw.onSimStep = t => control.tick(t);                         // a skip ahead runs the controls between simulator steps
const timerDt = clock.stepper();
setInterval(() => store.tickTimers(timerDt() / 1000), 100);   // timers follow the clock (faster in simulation mode)
setInterval(() => store.pollFiles(), 1000);
setInterval(() => { try { deltaTick(store); } catch (e) { console.error(`Delta not worked out: ${e.message}`); } }, 1000);      // the Mash and Fermentor Deltas (Rule 2.90)            // Long String gGlobals follow their text files
store.on('warn', m => engine.print('system', m));
store.on('sdcard', m => { engine.print('system', m); broadcast('alert', { text: m }); });
store.on('holdwarn', m => { engine.print('system', m); broadcast('alert', { text: m }); });   // a held Fermentor turned Off while its board can't be reached (Rule 6.3)   // an SD card in an Ethernet Mega's shield (Skynet Rule 6.11)
const pictures = new Pictures(store, () => store.mediaRoots());     // PNG/JPG pictures get a sharp SVG copy (lib/vectorize.js)
const mediaFiles = new MediaFiles(() => store.mediaRoots());
const skynetPics = new SkynetPictures(() => store._findMedia('Images'), { source: store.config.skynetPictures });   // ☰ Menu > Get Skynet pictures        // Media page: add / rename / delete pictures and sounds
const musicPack = new MusicPack(() => store._findMedia('sounds'), { source: store.config.musicPack });   // ☰ Menu > Get Music Pack (Rule 9.25)
const fileMove = new FileMove(() => ({ root: ROOT, media: store.mediaRoots()[0], processes: PROCESSES, help: HELP }));   // File Move page
// the User Language (Rule 11.16, lib/helplang.js): in the data folder, so a Setup never touches it and Move Brain takes it along
const HELP_USER = path.join(DATA, 'help_user');
const HELP_BACKUPS = path.join(DATA, 'help_user_backups');
const FONTS_PKG = path.join(ROOT, 'fonts');            // the add-only Skynet Language Fonts Setup puts its fonts here (Rule 9.24)
const FONTS_USER = path.join(DATA, 'fonts');           // fonts an Admin added with Add Font to Brain
const help = new Help(HELP, null, 'en', HELP_USER);                 // Help tab: the manual, one Markdown file per page
engine.on('started', n => logger.scriptStarted(n));
engine.on('started', n => broadcast('started', { script: n }));      // Panel Update 13 item 4: the Output's Reset every Start
if (moved) for (const l of moved.lines) engine.print('system', l);
// The MQTT broker password is locked like the email app password (Rule 8.5, lib/seal.js): a plain one is locked when the Brain
// starts and after a Config Editor save; lib/mqtt.js unlocks it only to connect. It never goes to a browser.
function lockMqttPassword() {
  const c = store.config.mqtt;
  if (c?.password && seal(DATA, c.password) !== c.password) { c.password = seal(DATA, c.password); store.writeConfig(); }
}
lockMqttPassword();
const mqtt = new MqttBridge(store, engine, { dataDir: DATA });
if (!STANDBY) mqtt.start();
// Schemas (the Schema dropdown at the top) and Equipment Profiles (☰ Menu > Equipment Profile)
const profiles = new EquipmentProfiles(path.join(path.dirname(CONFIG), 'equipment'));
const schemas = new Schemas(store, { engine, hw, profiles });
// New Brew Day (Rule 16.16, lib/newbrewday.js): a Schema with a Start Brew Day button gets its New Brew Day button and Process once,
// when the Brain starts and when a Schema or a sample is loaded, so an update brings it without loading the sample again
// The Importer's answer to "Will you use Voice Commands?" (OakBarn Brewery, 2026-12-19: "make sure that the Importer No Voice gets carried
// over to Skynet defaults"; Rule 6.18): the file's top-level voiceCommands true / false becomes Use Voice Commands (brewDefaults.voiceCommands).
// A file with none leaves it as it is. True when it changed.
// The Setup Interview's import is not one of these: it gets the file's answer (fileVoice) and puts it on its Voice Commands page only
// once .brucfg Import is ticked on the Plan (OakBarn Brewery, 2026-12-19: "Did not come over from importer!"; public/app.js importVoiceTake).
const importVoiceOf = obj => { const v = obj?.voiceCommands ?? obj?.schema?.voiceCommands; return typeof v === 'boolean' ? v : null; };
function takeImportVoice(obj) {
  const v = importVoiceOf(obj);
  if (v === null || voiceUsed(store.config) === v) return false;
  store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), voiceCommands: v }; store.writeConfig();
  if (!v) try { voiceCurtain(store); } catch (e) { console.error(`Voice Commands not set: ${e.message}`); }
  try { broadcast('config', {}); } catch { }
  return true;
}
const catchUpNewBrewDay = () => {
  if (IMPORT_BUILD) return;
  // Bundle and Chimera (Rule 1.12a, lib/groupkeys.js): the hidden key `bundled` becomes `grouped`, names bndl1_ become grp1_, once
  try { const gk = catchUpGroupKeys(store, engine); if (gk.length) { console.log(`Group keys changed over: ${gk.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Group keys not changed over: ${e.message}`); }
  try { const r = addNewBrewDay(store, engine); if (r.widgets.length || r.process) console.log(`New Brew Day added: ${[...r.widgets, ...(r.process ? ['Process BrewDay_New'] : [])].join(', ')}`); }
  catch (e) { console.error(`New Brew Day not added: ${e.message}`); }
  // the boil video (Rule 7.28, lib/boilvideo.js): "Ein, zwei, g'suffa" beside the Brew Day buttons, once
  try { const v = addBoilVideo(store); if (v.length) { console.log(`Boil video added: ${v.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Boil video not added: ${e.message}`); }
  // the Mash Delta and Fermentor Delta boxes (Rule 2.90, lib/mashdelta.js), once; the Brew Day's Mash Delta lines after the flow fixes
  try { const d = catchUpDeltas(store, engine, { lines: false }); if (d.widgets.length) { console.log(`Delta boxes added: ${d.widgets.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Delta boxes not added: ${e.message}`); }
  // Brew Day fixes for a BrewDay_Flow already on the Brain (lib/flowcatchup.js): only the exact lines Skynet shipped are changed
  try { const f = catchUpFlow(engine); if (f.length) console.log(`BrewDay_Flow fixed: ${f.join(', ')}`); }
  catch (e) { console.error(`BrewDay_Flow not fixed: ${e.message}`); }
  // the All in One words follow its Grain Holder (Rule 5.52, lib/flowcatchup.js): "BIAB bag", "malt pipe" or "grain basket", once
  try { const g = catchUpGrainWords(engine); if (g.length) console.log(`Grain Holder words: ${g.join(', ')}`); } catch (e) { console.error(`Grain Holder words not set: ${e.message}`); }
  try { const d = catchUpDeltas(store, engine); if (d.processes.length) console.log(`Mash Delta lines added: ${d.processes.join(', ')}`); } catch (e) { console.error(`Mash Delta lines not added: ${e.message}`); }
  // the Brew Day Advance switch becomes a Lighted Button, Style Lamp only (Rule 1.20, lib/advancelamp.js), once
  try { const a = catchUpAdvanceLamp(store); if (a.length) { console.log(`Advance as a Lamp: ${a.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Advance Lamp not set: ${e.message}`); }
  // the Brew Day step panel (Rule 16.19, lib/steppanel.js): the step Text Widgets renamed, the 3 Vessel Brew House laid out again, once
  try { const sp = catchUpStepPanel(store, engine); if (sp.renamed.length || Object.keys(sp.tabs).length) { console.log(`Step panel: ${[...sp.renamed.map(([a, b]) => `${a} -> ${b}`), ...Object.entries(sp.tabs).map(([t, n]) => `${t}: ${n.length} items`)].join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Step panel not set: ${e.message}`); }
  // Manifold Sets (Rule 16.17, lib/manifoldcatchup.js): the Transfer Profile rows of a Schema saved before them get their Skynet Sets, once
  try { const m = addManifoldSets(store); if (m.rows.length) { console.log(`Manifold Sets added: ${m.sets.join(', ') || 'none new'} (Transfer Profile rows: ${m.rows.length})`); try { broadcast('config', {}); } catch { } } }
  catch (e) { console.error(`Manifold Sets not added: ${e.message}`); }
  // the canned Skynet Sets (the HERMS Bath, 2026-12-31): empty, once per Schema
  try { const cs = addCannedSets(store); if (cs.length) { console.log(`Skynet Manifold Sets added: ${cs.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Skynet Manifold Sets not added: ${e.message}`); }
  // the Isolation Valve (Rule 16.17): the Skynet Sets the rows pick get their last motorized Open valve ticked, once
  try { const iso = addManifoldIso(store); if (iso.length) { console.log(`Isolation Valves set: ${iso.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Isolation Valves not set: ${e.message}`); }
  // the Hop Drop Alarm (Rule 7.12, lib/processwidgets.js): a Hop Alarm made before it becomes one, once per Schema
  try { const hd = catchUpHopDrop(store); if (hd.length) { console.log(`Hop Drop Alarms: ${hd.join(', ')}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Hop Drop Alarms not set: ${e.message}`); }
  // the Fermentation Schedule (Rule 16.20, lib/fermrun.js): each fermentor's own Process and its schedule display, once
  try { const fr = addFermentProcesses(store, engine, store.config.brewDefaults?.units === 'Metric', engine.skyNow()); if (fr.processes.length || fr.displays.length) { console.log(`Fermentation Schedule: ${[...fr.processes, ...fr.displays].join(', ')}`); try { broadcast('config', {}); } catch { } } }
  catch (e) { console.error(`Fermentation Schedule Processes not added: ${e.message}`); }
  // the sample's own saved Recipes (lib/samplerecipes.js): put in the Recipe library once for a Schema made from that sample
  try { const sr = addSampleRecipes(SAMPLES, store, recipes); if (sr.length) console.log(`Sample Recipes saved: ${sr.join(', ')}`); } catch (e) { console.error(`Sample Recipes not saved: ${e.message}`); }
  // Use Voice Commands = No (Rule 6.18, lib/voicecurtain.js): every Voice Command kept Unique behind the curtain
  try { const v = voiceCurtain(store); if (v.length) { console.log(`Voice Commands set behind the curtain: ${v.length}`); try { broadcast('config', {}); } catch { } } } catch (e) { console.error(`Voice Commands not set: ${e.message}`); }
};
schemas.onLoaded = () => { sim.forNewSchema(); catchUpNewBrewDay(); };      // a new or imported Schema starts in Simulation (Rule 10.15)
// Mash and Boil Profiles (Menu > Mash Profile / Boil Profile), shared by every Schema
const brewProfiles = Object.fromEntries(Object.keys(PROFILE_KINDS).map(k => [k, new ProfileStore(path.join(path.dirname(CONFIG), 'profiles', k), k)]));
schemas.tabLooks = brewProfiles.tab;      // a Tab Profile is only copied onto a Tab, never linked (Rule 2.62 #9)
// Tap Water (Rule 17.12): every Brain has one; a Recipe or the Default tab with no Water Profile picked uses it
try { brewProfiles.water.ensureTap(store.config.brewDefaults?.units); } catch (e) { console.log('Tap Water profile: ' + e.message); }
// the Default Pump Profile (Dialog 2 #3, 2026-11-16): always one marked Default. A new Pump or Valve Profile starts with the Overlay of
// the one marked Default (OakBarn Brewery, 2026-11-17: the Overlays moved off Default settings onto the profiles); the old Default
// settings value is used only where no profile names one yet, so nothing changes for a Brain that set it
brewProfiles.pump.seed = () => ({ imageOverlay: brewProfiles.pump.marked()?.imageOverlay || store.config.brewDefaults?.newPumpOverlay || DEFAULT_PUMP_OVERLAY });
brewProfiles.valve.seed = () => ({ imageOverlay: brewProfiles.valve.marked()?.imageOverlay || store.config.brewDefaults?.newValveOverlay || DEFAULT_VALVE_OVERLAY });
try { brewProfiles.pump.ensureDefault(); } catch (e) { console.log('Default Pump Profile: ' + e.message); }
try { brewProfiles.valve.ensureDefault(); } catch (e) { console.log('Default Valve Profile: ' + e.message); }      // always one Default Valve Profile too (Rule 18.41); it fills the Overlays first
// a new Tab's pipe and hose pixels, Width and Height moved from ☰ Menu > Default settings into the Tab Profile (OakBarn Brewery,
// 2026-11-17: "Tab Profile"): the values set there go, once, into the Tab Profile picked for a new Tab (a new "Default Tab Profile"
// when none is picked, or a copy when it is a Skynet one), so nothing set is lost
try {
  const bd = store.config.brewDefaults, moved = bd && Object.fromEntries(NEW_TAB_KEYS.map(([k]) => [k, bd[k]]).filter(([, v]) => v !== undefined && v !== '' && v !== null));
  if (moved && Object.keys(moved).length) {
    const tabs = brewProfiles.tab, picked = bd.tabProfile && tabs.has(bd.tabProfile) ? bd.tabProfile : null;
    let id = picked && !tabs.skynet(picked) ? picked : null;
    if (!id) { const made = tabs.create(picked ? tabs.get(picked).name + ' (my Tabs)' : 'Default Tab Profile', picked ? { from: picked } : {}); id = made.id; bd.tabProfile = id; }
    const p = tabs.get(id); tabs.save(id, { ...moved, ...p });
    for (const k of Object.keys(moved)) delete bd[k];
    store.writeConfig();
  }
} catch (e) { console.log('Tab Profile: ' + e.message); }
// the Default tab's Valve Profile box is gone (OakBarn Brewery, 2026-11-14: "So remove them from the Tab"): the one it named becomes the
// Valve Profile marked Default, once, and the box's value goes
if (store.config.brewDefaults?.valveProfile !== undefined) {
  try { brewProfiles.valve.markOnce(store.config.brewDefaults.valveProfile); } catch (e) { console.log('Valve Profile: ' + e.message); }
  delete store.config.brewDefaults.valveProfile; try { store.writeConfig(); } catch { }
}
// Vessel and Bundled Fitting Templates: Skynet ones ship in templates/, the ones made here live in config/templates
const templates = new Templates(path.join(ROOT, 'templates'), path.join(path.dirname(CONFIG), 'templates'));
// every number is kept in metric (Rule 2.59): an older Mash, Boil or Water Profile, Equipment Profile or Vessel Template kept in US
// units is turned into metric once, the old file kept beside it (.before_metric). Skynet does this in the Background and needs no user input.
try {
  const n = Object.values(brewProfiles).reduce((a, ps) => a + ps.keepMetric(), 0) + profiles.keepMetric() + templates.keepMetric();
  if (n) console.log(`Kept in metric: ${n} saved profile${n > 1 ? 's' : ''} and template${n > 1 ? 's' : ''} turned from US units`);
} catch (e) { console.log('Metric numbers: ' + e.message); }
engine.mqtt = mqtt;      // ha_power_on, wait_ha, shutdown_ha: Home Assistant powered by a relay only on brew days (Rule 6.42)
engine.templates = templates;      // place_Chiller = Immersion_Chiller, BK_Vessel picks a Chiller Template (Rule 5.42)
// The Standard Skynet Brew Process (☰ Menu > Brew Process): Skynet Process Templates ship in templates/process, User ones live
// in config/process_templates. skn_rcp_ Recipe values use the Default tab's Mash and Boil Profiles while no Recipe is loaded.
const processTemplates = new ProcessTemplates(path.join(ROOT, 'templates', 'process'), path.join(path.dirname(CONFIG), 'process_templates'));
engine.waterList = () => brewProfiles.water.list();      // the Brew Day water steps (Rule 17.28 pt 6)
engine.boilInfo = () => boil.status();      // the boil point and where it came from, for the Probe Calibration's boiling water (Rule 6.61)
engine.recipe = () => recipeValues(store.config, { mash: brewProfiles.mash.list(), boil: brewProfiles.boil.list(), water: brewProfiles.water.list(), eff: brewOnEfficiency(store.config, profiles) }, { kept: true });      // a Process reads them in metric (Rule 2.59)
engine.onLock = (what, on, by) => schemas.lock(on, `Process ${by}`);      // lock_Equipment / unlock_Equipment
// The Recipe (☰ Menu > Recipe): the one in use is config.recipe, saved ones are in config/recipes. Hop alerts run in the background.
const recipes = new RecipeStore(path.join(path.dirname(CONFIG), 'recipes'));
const currentRecipe = () => store.config.recipe ?? null;
// the Recipe's Boil Profile (its Hop Stand boxes), picked as the Process picks it (lib/brewprocess.js)
const boilProfileOf = rc => brewProfiles.boil.list().find(x => x.id === (rc?.boilProfile || store.config.brewDefaults?.boilProfile)) || null;
// A hop alert turns On the Alarm Widgets that show the hop alerts (OakBarn Brewery, 2026-12-05, Rules 17.4, 17.20): no bar on top. With none
// on a Tab, the Process log says so with the alert's words. Every screen still gets it for the voice.
// an alert's Audio File is there: the one picked in Add Audio File (a web link counts), else its own voice file (Rule 17.5)
const alertAudioFound = a => { const p = a.sound || a.audio; if (/^https:\/\//i.test(p ?? '')) return true; const f = p && store.resolveMedia(p); return !!f && fs.existsSync(f); };
const sendHopAlert = a => {
  // the Sanitize Brew Day Reminder (Rules 17.30, 16.23): it names the fermentors planned for this brew, and each one not Sanitized yet gets
  // its own Process alarm, whose tap sets it Sanitized
  if ((a.parts ?? []).some(p => p.remind === 'sanitize')) {
    const fv = engine.plannedFermentors().map(g => g.label || g.name);
    if (fv.length) { const nm = s => String(s ?? '').replace(/: Sanitize\./, `: Sanitize ${fv.join(' and ')}.`); a = { ...a, text: nm(a.text), speak: nm(a.speak) }; }
    engine.fermSanitizeAlarms(a.by);
  }
  const alarms = hopAlertToAlarms(store, a, store.config.brewDefaults ?? {});
  if (!alarms.length) engine.print('system', `Hop alert: ${a.text} (no Alarm on a Tab shows the hop alerts: Building the Brew Day puts a Hop Drop Alarm on its Tab)`);
  // "Add the Hops would be an Alarm that needs to pause to be clicked before proceeding. The Pre Hop alarm does not need to be clicked to
  // proceed" (OakBarn Brewery, 2026-12-11): a drop holds the Process that runs the hop alerts until it is clicked; a warning never does
  if (a.kind === 'drop' && /^Process /.test(a.by ?? '')) engine.hopHold(a.by.slice(8), a, alarms);
  // is its voice file there (Rule 17.5: played when its Audio File is ticked)
  const audioFound = alertAudioFound(a);
  broadcast('hopAlert', { ...a, alarms, audioFound });
};
const hopAlerts = new HopAlerts({ store, timers: engine.brewTimers, clock: () => clock.now(), send: sendHopAlert, defaults: () => store.config.brewDefaults ?? {}, recipe: currentRecipe, boilProfile: boilProfileOf });
// a Recipe always has its Brew on Tab when this Schema has a Tab with an Equipment Profile (Rule 17.13); its Expected Gravity uses
// that Tab's profile's Efficiency and nothing else
// A Recipe that comes in (imported, opened from the library or saved on the Recipe tab) lets a Process waiting in ask_recipe go on
// (Rule 16.14). A NEW Recipe does not: it is still to be filled in and saved.
function useRecipe(rc, fresh = false) {
  if (!fresh) engine.recipeIn();
  const r = cleanRecipe(rc);
  if (!brewOnTab(store.config, r)) r.brewOn = fitBrewOn(store.config, r) ?? defaultBrewOn(store.config, profiles);      // the smallest Tab it fits (Rule 17.25)
  r.expectedSG = expectedGravity(r, brewOnEfficiency(store.config, profiles, r));
  store.config.recipe = r; store.writeConfig(); broadcast('recipe', {}); return store.config.recipe;
}
const recipeOut = v => ({ ...v, recipe: recipeForBrowser(v.recipe, store.config, profiles) });
// a recipe file on the Brain: a path inside the Brain's folder (or a media folder), .bsmx or .xml only
function recipeFile(p) {
  const rel = String(p ?? '').trim().replace(/\\/g, '/');
  if (!/\.(bsmx|xml)$/i.test(rel)) throw new Error('The recipe file must be a .bsmx or .xml file');
  const tries = [path.resolve(ROOT, rel), ...store.mediaRoots().map(r => path.resolve(r, rel))];
  const f = tries.find(x => fs.existsSync(x) && fs.statSync(x).isFile());
  if (!f) throw new Error(`No recipe file "${rel}" on the Brain (looked in ${[ROOT, ...store.mediaRoots()].join(', ')})`);
  return f;
}
// import_recipe "Recipes/My IPA.bsmx"   import_recipe "Recipes/All.bsmx", "Zombie Dust"
engine.onRecipe = (cmd, args, by) => {
  if (cmd === 'import') {
    const f = recipeFile(args[0]), got = readRecipeFile(fs.readFileSync(f), f, args[1]);
    const rc = useRecipe(got.recipe);
    return `Recipe "${rc.name}" imported from ${path.basename(f)} (${rc.ingredients.fermentables.length} fermentables, ${rc.ingredients.hops.length} hops, ${rc.ingredients.yeasts.length} yeasts, ${rc.ingredients.miscs.length} misc)`;
  }
  if (cmd === 'start') { const r = hopAlerts.start(args[0], `Process ${by}`, args[1]); boilVideoStart(hopAlerts.run?.timer, hopAlerts.run?.spm, hopAlerts.run?.sch?.boilTime, by); return r; }
  if (cmd === 'stop') { boilVideo.stopped(); return hopAlerts.stop() ? 'Hop alerts stopped' : 'Hop alerts were not running'; }
  if (cmd === 'alert') return hopAlerts.sendAlert(args[0], `Process ${by}`);      // hop_alert "Mash" (Rule 17.20)
};
// Hop alerts are Skynet back house (OakBarn Brewery, 2026-12-11: "And the prehop warning is skynet back house"; "All Hop warning should
// work in manual mode"): the Brain runs them by itself. When a Process starts the boil timer (skn_Boil_Timer, or the Brew Process's
// Boil timer pick) and none are running, the Brain starts them on that timer; its drops hold that Process. They never act on a Device.
// The boil videos (OakBarn Brewery, 2026-12-18, Rule 7.28, lib/boilvideo.js): a Video Widget with "Play at the start of the boil" On
// plays when a Process starts the boil timer, one with "Play at the end of the boil" On when that timer runs out. Played by the Brain,
// so every screen shows it at once; a line in the Process's Output says so.
const boilVideo = new BoilVideo({ store, timers: engine.brewTimers, clock: () => clock.now(), play: (names, when, by) => {
  for (const n of names) { try { store.setProp(n, 'active', true, 'script'); } catch { } }
  store.holdSounds(names);      // the song first: Alarm sounds wait until it ends (OakBarn Brewery picked it, 2026-12-18)
  if (names.length && by) try { engine.print(by, `Skynet: the ${when === 'start' ? 'start' : 'end'} of the boil plays ${names.join(', ')}`); } catch { }
  return names;
} });
// the Brew Day's Boil step Process (Brew_5_Boil), or one it started (Brew_5_Boil.2)
const isBoilStep = p => /^Brew_\d+_Boil(\.\d+)?$/.test(String(p ?? ''));
function boilVideoStart(timer, perMinute, boilTime, by) {
  if (boilTime === undefined || boilTime === null) { try { boilTime = currentRecipe() ? hopAlerts.schedule().boilTime : null; } catch { boilTime = null; } }
  try { boilVideo.start({ timer, perMinute: perMinute ?? 60, boilTime, by }); } catch (x) { console.error(`Boil video not played: ${x.message}`); }
}
engine.on('timerStart', ({ name, process }) => {
  const f = brewSetup(store.config).fields || {}, boil = f.Boil_Timer;
  if (name !== 'skn_Boil_Timer' && name !== boil) return;
  // one Step timer for both the Mash and the Boil (the Brew Day panel's, 2027-01-01): only the Boil Process starting it is the boil
  // (OakBarn rehearsal, 2027-01-01: the Mash starting the Step timer started the hop alerts and "Sanitize the fermentor, while the wort boils")
  if (name === boil && f.Mash_Timer === boil && !isBoilStep(process)) return;
  boilVideoStart(name, 60, undefined, process);
  if (hopAlerts.run || !currentRecipe()) return;
  try { engine.print(process, `Skynet: ${hopAlerts.start(name, `Process ${process}`)}`); } catch (x) { engine.print(process, `Skynet: no hop alerts (${x.message})`); }
});
if (schemas.ensure()) console.log(`Your setup is now the Schema "${store.config.schema.name}" (config/schemas)`);
catchUpNewBrewDay();      // New Brew Day for the Schema loaded now (Rule 16.16)
// The Fermentation Rule (Rule 16.20, lib/fermbackup.js): Skynet's clock offset, a batch the Schema lost back from the newest good backup,
// and the clock checked against that backup's date and time (a clock earlier than it is wrong: every schedule holds until it is checked)
const fermBackup = IMPORT_BUILD || STANDBY ? null : readFermBackup(DATA);
if (!IMPORT_BUILD && !STANDBY) {
  engine.fermClock.offset = readOffset(DATA);
  try { const back = restoreBatches(store.config, fermBackup); if (back.length) { store.writeConfig(); console.log(`Fermentation Schedule back from its backup: ${back.join(', ')}`); } } catch (e) { console.error(`Fermentation backup not read: ${e.message}`); }
  if (runningFermentors(store.config).length) engine.fermClock.suspect = clockSuspect(engine.skyNow(), fermBackup?.stamp);
  if (engine.fermClock.suspect) console.log(`Fermentation Schedule: the clock reads ${engine.fermClock.suspect}; every schedule holds until it is checked`);
  // every 5 minutes, one small backup, taking turns between two files
  const fermEvery = setInterval(() => { try { if (!engine.fermClock.suspect && (store.config.graphics ?? []).some(g => g.fermBatch || g.fermStatus)) writeBackup(DATA, store.config, engine.skyNow()); } catch (e) { console.error(`Fermentation backup not written: ${e.message}`); } }, BACKUP_MS);
  fermEvery.unref?.();
}
engine.on('fermClock', () => { try { broadcast('fermClock', { suspect: engine.fermClock.suspect }); } catch { } });
// no daily backup: a Schema is backed up every time a change is saved (OakBarn Brewery, 2026-11-13, Rule 9.17)

// ---------------- live updates to browsers (Server-Sent Events) ----------------
const clients = new Map();       // response -> session token (closed when the session ends)
const screens = new Map();       // response -> { ua, ip }: which kind of screen it is (Standby and Close warn about the others, Rule 6.32)
let pending = Object.create(null);   // no prototype: a name or prop such as __proto__ stays a plain key
// A browser that stops reading (a phone asleep, a laptop lid closed, WiFi gone without a goodbye) would make the Brain keep
// every update for it in memory. Once more than 2 MB waits for one browser it is let go; it joins again by itself when it
// wakes up and loads everything fresh.
const SSE_BACKLOG = 2 * 1024 * 1024;
function sse(res, msg) {
  if (res.writableLength > SSE_BACKLOG) { clients.delete(res); res.destroy(); return; }
  res.write(msg);
}
function broadcast(type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of [...clients.keys()]) sse(res, msg);
}
function flush() { if (Object.keys(pending).length) { broadcast('values', pending); pending = Object.create(null); } }
let fermOnReady = false; const fermOnLast = { s: null };      // the Fermentors that are On (lib/fermrestart.js), kept only once the start-up is done
store.on('change', (name, prop, v) => {
  if ((prop === 'state' || prop === 'target') && fermOnReady && store.get(name)?.type === 'fermentor') keepFermOn(DATA, store, fermOnLast);      // Rule 6.31.3: kept at once
  if (prop === 'active' && v === false) { hopAlarmOff(store, name); engine.hopSweep(); }      // the next hop alert starts a new text; a hop drop clicked Off lets its Process go on
  // a Momentary button's short "true" is sent at once so every screen sees the flash
  if (v === false && pending[name]?.[prop] === true) flush();
  (pending[name] ??= {})[prop] = plain(v);
});
setInterval(flush, 150);

// Code Value Widget (OakBarn Brewery, 2026-11-08, Rule 1.27): a person set its Value (a tap and Set, or the .API), so its Code
// runs once with {value} = that Value. A Process setting the Value does not run it (no endless loops).
function runWidgetCode(name, prop, by) {
  const el = store.get(name);
  if (!isCodeValue(el) || String(prop ?? 'value').toLowerCase() !== 'value') return;
  try { engine.runWidgetCode(el.name, by); } catch (e) { engine.print(`${el.name} (code)`, 'NOT RUN - ' + e.message); }
}
const codeAfterApi = r => { if (r?.attribute) runWidgetCode(r.name, r.attribute, 'api'); else if (r?.set && 'value' in r.set) runWidgetCode(r.name, 'value', 'api'); return r; };

// Push Buttons (gGlobal) are on only while a finger or mouse holds them. The browser repeats "down"
// every 0.5 s while held; if it goes quiet (closed tab, lost WiFi) the button lets go by itself.
// A Valve or Heating Element set to Push Button (OakBarn Brewery, 2026-11-09, Rule 2.46) is On only while its picture is held; if it was
// already On when pressed, the push is reversed: Off while held, back On when let go. A Process ignores the Push Button choice.
const holds = new Map();     // name -> { t: the let-go timer, rest: what it goes back to when let go }
function hold(name, down) {
  const el = store.get(name), out = el?.type === 'digitalOut', prop = out ? 'state' : 'value';
  const was = holds.get(name); clearTimeout(was?.t); holds.delete(name);
  const rest = was ? was.rest : out ? !!store.getProp(name, 'state') : false;
  if (down) holds.set(name, { rest, t: setTimeout(() => { holds.delete(name); store.setProp(name, prop, rest, 'ui'); }, 1500) });
  store.setProp(name, prop, down ? !rest : rest, 'ui');
}
engine.on('scripts', () => { clearTimeout(engine._bt); engine._bt = setTimeout(() => broadcast('scripts', engine.list()), 100); });
// an LED linked to a Process Widget or a Process: ON while that Process runs (Rule 1.20, 2026-12-20)
engine.on('scripts', () => { try { store.followProcesses(engine.list()); } catch (e) { console.log('LED follow: ' + e.message); } });
try { store.followProcesses(engine.list()); } catch { /* no Processes yet */ }
// a Process Widget set to Hide while running (Rule 1.31, Panel Update 8): .visible = false while its Process runs, true once it stops
const hidRunning = new Set();
engine.on('scripts', () => {
  for (const { name, visible } of hideWhileRunning(store.config.elements, engine.list(), hidRunning)) {
    try { store.setProp(name, 'visible', visible, 'engine'); } catch { /* it was deleted */ }
  }
});
engine.on('print', e => broadcast('print', e));
// the Process Error Log (Rule 10.13): every Process error by itself; a saved Process keeps a changed error line as its fix
const errorLog = new ErrorLog(DATA);
const errorLogChanged = () => { clearTimeout(errorLog._bt); errorLog._bt = setTimeout(() => broadcast('errorlog', { open: errorLog.openCount() }), 200); };
engine.on('procError', e => { try { errorLog.addError(e); errorLogChanged(); } catch (x) { console.log('Error Log: ' + x.message); } });
engine.on('written', (name, text) => { if (errorLog.saved(name, text)) errorLogChanged(); });
const checkState = new Map();      // entry id -> the variables and line where its last Check stopped (for ▶ Override)
// Alarm Email Notification (Rule 7.17): through the mail server picked in Settings > Sending codes; what happened shows in the Console
watchAlarmEmails(store, {
  send: (to, subject, text) => { if (!messaging.emailReady()) throw new Error('no mail server is set up (Settings > Sending codes)'); return messaging.sendEmail(to, subject, text); },
  users: () => auth.listUsers(), title: () => store.config.title || 'Skynet',
  log: text => { console.log(text); broadcast('print', { script: 'Alarm Email', text, ts: Date.now() }); },
});
// Alarm Digital Outputs (Rule 7.19): up to 2 Devices go ON and OFF with their Alarm
watchAlarmOutputs(store, { log: text => { console.log(text); broadcast('print', { script: 'Alarm', text, ts: Date.now() }); } });
watchContactors(store, { log: text => { console.log(text); broadcast('print', { script: 'Skynet', text, ts: Date.now() }); } });
// On Press (OakBarn Brewery, 2026-11-19, Rule 6.38): a DIN push button runs a Process, Advances (Override) or cancels all alarms
watchDinPresses(store, engine, { log: text => { console.log(text); broadcast('print', { script: 'DIN button', text, ts: Date.now() }); } });
engine.on('show', ws => broadcast('show', ws));
mqtt.on('showTab', ws => broadcast('show', ws));
mqtt.on('showGraph', n => broadcast('showGraph', n));      // Open <Graph> by voice (PR 965 test run, new item 12)
mqtt.on('closeGraph', () => broadcast('closeGraph', {}));      // Open <Tab> Tab from voice (Rule 6.18): the same as a Process's show
engine.on('alert', a => broadcast('alert', a));
engine.on('flow', f => broadcast('flow', f));
engine.on('brewTimers', v => broadcast('brewTimers', v));      // the Skynet Brew Timers on every screen (Rule 2.68)           // flow colors a Process set (Rule 5.21)
engine.on('config', () => { store.writeConfig(); broadcast('config', {}); });     // a Process moved a Quick Disconnect hose (Rule 5.34)
engine.on('overrides', v => broadcast('overrides', v));
engine.on('errorStops', v => broadcast('errorStops', v));      // a Process stopped on an error: ▶ Resume / ⏭ Skip on every screen (Rule 10.14)      // Override pop-ups up now (Rule 2.26)
engine.on('valves', v => broadcast('valves', v));          // Manual valves waiting for someone to turn them by hand            // a Process that kept failing and was not restarted again
store.on('config', () => broadcast('config', {}));
store.on('devices', () => broadcast('devices', hw.list()));
// Sleep, Windows Update restarts and restarts (OakBarn Brewery, 2026-11-12, Rule 6.31): kept awake while brewing, a notice after a
// stop or a sleep during a brew, and one when Windows has an update waiting to restart the computer. Not on the Importer's Build page.
const power = IMPORT_BUILD || STANDBY ? null : new BrainPower({ store, engine, hw, dataDir: DATA, notify: list => broadcast('brainNotices', list), log: text => { console.log(text); engine.print('system', text); } });
// Flame Out safety for gas burners (OakBarn Brewery, 2026-11-14, Rule 6.33): the gas is shut and every screen is told. Not on the
// Importer's Build page.
const flame = IMPORT_BUILD ? null : new FlameWatch({ store, notify: list => broadcast('flameOut', list), log: text => { console.log(text); engine.print('system', text); } });
flame?.start(() => clock.now());      // the simulator's clock, so a faster simulation counts the minutes faster too
// each time a gas burner turns on: its Igniter for 10 s, then its Burner Lit Alarm until acknowledged (OakBarn Brewery, 2026-12-07, Rule 2.75)
const burnerLight = IMPORT_BUILD ? null : new BurnerLight({ store, defaults: () => store.config.brewDefaults ?? {}, log: text => { console.log(text); engine.print('system', text); } });
pictures.on('changed', () => broadcast('config', {}));
mqtt.on('status', () => broadcast('mqtt', mqtt.status()));
// Acknowledge from MQTT or voice (Rule 6.14): Flame Out and the Brain notices close here, the blue pop-ups on every screen
// (and from the web voice button Acknowledge, lib/voicepress.js: the same)
function acknowledgeAll() {
  for (const n of [...(flame?.list() ?? [])]) flame.close(n.id);
  for (const n of [...(power?.notices ?? [])]) power.dismiss(n.id);
  broadcast('acknowledge', {});
}
mqtt.on('acknowledge', acknowledgeAll);
boil.on('status', st => broadcast('boil', st));
sim.on('status', () => { clearTimeout(sim._bt); sim._bt = setTimeout(() => broadcast('sim', sim.status()), 100); });
// add a Set-Cookie line without losing one already set (the device cookie and the sign-in cookie can go together)
function addCookie(res, line) { const had = res.getHeader('Set-Cookie'); res.setHeader('Set-Cookie', had ? [].concat(had, line) : line); }
// a device that was removed (or the switch turned On) is signed out at once
function dropUnapprovedDevices() { for (const [res, dev] of clientDev) if (!devices.on ? false : !devices.approved(dev) && !res._brainItself) { res.end(); clients.delete(res); screens.delete(res); clientDev.delete(res); } }
function dropEndedSessions() { for (const [res, token] of clients) if (!auth.check(token)) { res.end(); clients.delete(res); screens.delete(res); } }
setInterval(() => { dropEndedSessions(); for (const res of [...clients.keys()]) sse(res, ': ping\n\n'); }, 20000);

// ---------------- helpers ----------------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.bmp': 'image/bmp', '.ico': 'image/x-icon',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac',
  ...VIDEO_MIME,      // the Video Widget's videos (Rule 7.28)
  ...FONT_TYPES,
};
function send(res, code, body, type = 'application/json') {
  const data = type === 'application/json' ? JSON.stringify(body, keyReplacer) : body;     // hidden keys never leave the Brain (lib/keys.js)
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(data);
}
const ok = (res, body = { ok: true }) => send(res, 200, body);
const fail = (res, code, msg) => send(res, code, { ok: false, error: msg });
function readBody(req, limit = 10 * 1024 * 1024, raw = false) {      // raw: the bytes (a .bsmx file may not be UTF-8)
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('Body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(raw ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
// a hidden key sent in from outside is thrown away; only Save layout may send the stand-ins it was given (lib/keys.js)
async function jsonBody(req, keepRefs = false) { const t = await readBody(req); return t ? dropKeys(JSON.parse(t), keepRefs) : {}; }

function sendFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return fail(res, 404, 'File not found: ' + file);
    const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');      // Safari needs ranges for audio and video
    if (range && (range[1] || range[2])) {
      // "bytes=-500" is the last 500 bytes (a browser asks for the end of a video to find its length)
      const start = range[1] ? +range[1] : Math.max(0, st.size - +range[2]), end = range[1] && range[2] ? Math.min(+range[2], st.size - 1) : st.size - 1;
      if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      fs.createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
      fs.createReadStream(file).pipe(res);
    }
  });
}

// Images, sounds and text files are given by PATH. Only files inside the folders listed in config "mediaRoots" are served.
const resolveMedia = p => store.resolveMedia(p);
// a Media file from the Importer (lib/importmedia.js): its pictures and sounds go in the media folder, never over a file that is there
function putMediaFile(m) { const r = writeMediaFiles(m, store.mediaRoots()[0]); for (const t of r.added) { const f = resolveMedia(t); if (f) pictures.add(f); } if (r.added.length) broadcast('media', {}); return { ...r, missing: (m.missing ?? []).length, tooBig: (m.tooBig ?? []).length }; }

// BruControl ran on Windows, where file names ignore upper/lower case. Find "Wave/X.WAV" as "wave/x.wav" too
// (and the old picture folder name oakbarn/ as Images/), see Store.findMedia
const findMedia = p => store.findMedia(p);

function apiKeyOk(req, url) {
  const key = store.config.apiKey;
  return !!key && (req.headers['x-api-key'] === key || url.searchParams.get('key') === key);
}
// Keeps a bot from guessing the API key (Fritz, 2026-10-30: safeguards so a bot can't take over): too many wrong keys from one
// address and it is shut out for a while (lib/itemapi.js)
const apiGuard = new ApiGuard();
// Siri is always on (OakBarn Brewery, 2027-01-01: "Siri always on"; Rule 6.64): the Brain makes its own Voice key once, so the brewer never
// has to; every voice button call still needs it. ☰ Menu > Siri Shortcuts can make a new one (a lost phone).
if (!IMPORT_BUILD && !store.config.voiceKey) { store.config.voiceKey = 'v' + crypto.randomBytes(12).toString('hex'); store.writeConfig(); }
// every change an outside program makes is written in the Processes console, so you can see what it did
function apiSaid(r, ip) {
  const what = r.set ? Object.entries(r.set).map(([a, v]) => `${r.name}.${a} = ${v}`).join(', ') : `${r.name}.${r.attribute} = ${r.value}`;
  engine.print('system', `API (${ip}): ${what}`);
  return r;
}

// ---------------- login ----------------
// Who may do what. viewer < operator < admin. New routes default to viewer for GET and admin for changes.
// Beer money pop-up settings (Settings > Beer money pop-up). The PayPal address is fixed in lib/donation.js.
function cleanDonation(d = {}) {
  const days = (v, def) => { const n = Math.round(Number(v)); return n >= 1 && n <= 3650 ? n : def; };
  return {
    enabled: d.enabled !== false,
    message: String(d.message ?? '').slice(0, 1000), button: String(d.button ?? '').slice(0, 60),
    everyDays: days(d.everyDays, 30), donatedDays: days(d.donatedDays, 60),
  };
}

// Predictive text in the Process editor: every Device, Widget and Process name, each with its attributes, and the Tab names.
// Only names go out: never a hidden key (Rule 3.10). Clones are graphics, not elements, so they are never offered (Rule 4.4).
function processWords() {
  return {
    elements: [...[...store.list(), ...store.manualValves(), ...store.textWidgets()].map(el => ({ name: el.name, type: el.type, main: mainProp(el), attrs: attrsOf(el), bools: boolAttrs(el), ...(controlMethods(el) ? { methods: controlMethods(el) } : {}), ...(insertGroup(el) ? { group: insertGroup(el) } : {}), ...(offsetSigns(el) ? { signs: offsetSigns(el) } : {}) })),
      // pipes and hoses have one Process attribute, .flow_Color; tab.flow_Color is the Tab on the screen (Rule 5.21)
      ...(store.config?.graphics ?? []).filter(g => (g.kind === 'pipe' || (g.kind === 'ip' && (!g.fitting || g.fitting === 'point'))) && g.name).map(g => isQdHose(g)
        // a Quick Disconnect hose also has .connect (Rule 5.34): after "Hose_1.connect =" the list shows where it can go
        ? { name: g.name, type: 'QD hose', attrs: ['connect', 'flow_Color'], bools: [], connect: connectChoices(store.config, g) }
        : { name: g.name, type: g.kind === 'ip' ? 'ip' : g.hose ? 'hose' : 'pipe', main: 'flow_Color', attrs: ['flow_Color'], bools: [] }),
      { name: 'tab', type: 'tab', main: 'flow_Color', attrs: ['flow_Color'], bools: [] }],
    processes: engine.names(),
    tabs: (store.config?.workspaces ?? []).map(w => w.name).filter(Boolean),
    // place_Chiller = (the Chiller Templates), (the Vessels, the Brew Kettle first); remove_Chiller = (the Vessels) (Rule 5.42)
    chillers: chillerTemplates(templates).map(t => t.name),
    vessels: chillerVessels(store.config).map(g => g.name),
  };
}

// keep (or, with null, let go of) the unfinished Build: a Build Tab with the Devices, Widgets and graphics on it
function setBuildDraft(v) {
  const good = v && typeof v === 'object' && v.workspace && typeof v.workspace.name === 'string' && Array.isArray(v.elements) && Array.isArray(v.graphics);
  if (good) store.config.buildDraft = { workspace: { ...v.workspace, build: true }, elements: v.elements, graphics: v.graphics };
  else delete store.config.buildDraft;
  store.writeConfig();
}
function needRole(p, m) {
  if (p === '/ui/set' || p === '/ui/brain/notice' || p === '/ui/flameout/close' || p === '/ui/brain/resume' || p === '/ui/sound/finished' || p === '/ui/hose' || p === '/ui/chiller' || p === '/ui/hold' || p === '/ui/valve/confirm' || p === '/ui/cleaner/check' || p === '/ui/reading' || p === '/ui/override' || p === '/ui/brewprocess/start' || p === '/ui/stopall' || p === '/ui/emergencyoff' || p === '/ui/import/beerxml' || p.startsWith('/ui/recipe') || p === '/ui/log/sets' || /^\/ui\/log\/now\//.test(p) || /^\/ui\/scripts\/[^/]+\/(start|stop|restart|restartstep|resume)$/.test(p) || p === '/ui/errorstop/close' || p === '/ui/errorstop/hold' || p.startsWith('/ui/errorlog')) return 'operator';
  if (p === '/ui/boiltemp/test') return 'operator';
  if (p === '/ui/clock' || p === '/ui/clock/use') return 'operator';      // Use this computer's time (Rule 16.20): a brewer      // Get Boil Temperature when the Boil starts (Rule 2.78): a brewer gets the report now
  if (p === '/ui/ports') return 'admin';
  if (p === '/ui/voicekey') return 'admin';      // a new Voice key (Rule 6.64)
  if (p.startsWith('/ui/firmware')) return 'admin';      // Load firmware (Rule 6.34): writes a board's program
  if (p.startsWith('/ui/fwswitch')) return 'admin';      // Switch every board to the Skynet firmware (Rule 6.52): backs up and writes boards' programs
  if (p === '/ui/boardtalk') return 'admin';      // Board Talk (Rule 6.27): sending lines to a board is for admins
  if (p === '/ui/boardwifi') return 'admin';      // 📶 Set its WiFi: an admin sends a board its WiFi name and password
  if (/^\/ui\/equipment\/[a-z0-9-]+\/lock$/.test(p)) return 'operator';      // brewers lock and unlock the Equipment Profile
  if (p === '/ui/tab/lock') return 'operator';      // brewers lock and unlock the equipment on a Tab (Rule 2.62)
  if (p === '/ui/openlink') return 'viewer';
  if (p === '/ui/patron/feature') return 'viewer';      // a Patron's Request a Feature (Rule 12.4): anyone signed in on a Patron Brain
  if (p === '/ui/brokenlink') return 'viewer';      // anyone who can read Help can report a broken link (Rule 11.10)      // an outside link opens in the default browser (anyone who can read Help)
  if (p === '/ui/mqtt') return m === 'GET' ? 'viewer' : 'admin';     // MQTT and voice settings: everyone sees the list, admins change it
  if (p.startsWith('/ui/config')) return 'admin';      // Config Editor: the whole config, API key included
  if (/^\/ui\/schemas\/[a-z0-9-]+\/export$/.test(p)) return 'admin';   // Schema.json: Save as .json file
  if (p.startsWith('/ui/schemas/import') || p === '/ui/ownimport' || p === '/ui/schemas/mediabeside' || p === '/ui/schemas/putmedia') return 'admin';   // Schema.json: Open a Schema file (Brewing\\Import), and its pictures and sounds
  if (p.startsWith('/ui/filemove/')) return 'admin';   // File Move: copies files onto the Brain
  if (p.startsWith('/ui/skynetpics/')) return 'admin';
  if (p.startsWith('/ui/musicpack/')) return 'admin';   // Get Music Pack: copies the pack's sounds from GitHub onto the Brain
  if (p.startsWith('/ui/brainmove')) return 'admin';   // Move Brain: every file, logins included, and the USB ports   // Get Skynet pictures: copies pictures from GitHub onto the Brain
  return m === 'GET' ? 'viewer' : 'admin';
}
const PUBLIC_FILES = new Set(['/login.html', '/login.js', '/eye.js', '/genpw.js', '/style.css', '/favicon.ico', '/favicon.svg', '/themeboot.js', '/login_skynet.jpg']);
const clientIp = req => req.socket.remoteAddress ?? '';
// HTTPS through a proxy on this computer (for example "tailscale serve")
const viaHttps = req => req.headers['x-forwarded-proto'] === 'https' && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(clientIp(req));
// Changes must come from a page served by this panel, not from another web site (stops cross-site tricks)
function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o || o === 'null') return !o;
  try { const h = new URL(o).host; return h === req.headers.host || h === req.headers['x-forwarded-host']; } catch { return false; }
}

// The MQTT password never goes to the browser; Settings shows whether one is saved.
function browserConfig() {
  const c = store.config;
  if (!c.mqtt) return c;
  const { password, ...m } = c.mqtt;
  return { ...c, mqtt: { ...m, hasPassword: !!password } };
}
function mqttView() {
  return { status: mqtt.status(), items: store.list().filter(isShared).map(e => ({ name: e.name, type: e.type, label: e.label ?? '', ...itemRule(store, e), fixed: ['digitalIn', 'temperature', 'analogIn'].includes(e.type) })) };
}


function csv(rows) {
  const q = s => `"${String(s ?? '').replaceAll('"', '""')}"`;
  return 'time,name,value,reason\n' + rows.map(r => [new Date(r.ts).toISOString(), q(r.name), q(r.value), r.reason].join(',')).join('\n');
}

// ---------------- routes ----------------
async function route(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  const m = req.method;
  if (m === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE', 'Access-Control-Allow-Headers': 'Content-Type,X-API-Key' }); return res.end(); }

  // The Setup and the uninstall stop the panel before they delete files (Rule 9.19, lib/stoppanel.js): this computer only, with the
  // key written in data\stop.key at start. The normal stop, every output Off first (Rule 6.31).
  if (p === '/ui/localstop' && m === 'POST') {
    if (!stopAllowed(clientIp(req), req.headers, STOP_KEY)) { res.writeHead(403); return res.end('Forbidden'); }
    console.log('Stopped by the Skynet Setup or uninstall');
    broadcast('closing', { by: 'Skynet Setup' });
    ok(res); setTimeout(() => shutdown(), 300);
    return;
  }
  const token = parseCookies(req.headers.cookie)[COOKIE];
  // the Importer's Build page: signed in only with the Importer's one-time key (compared in constant time), never with a password
  const importMe = () => { const k = parseCookies(req.headers.cookie)[IMPORT_COOKIE]; return IMPORT_KEY && k && k.length === IMPORT_KEY.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(IMPORT_KEY)) ? { name: 'Importer', role: 'admin' } : null; };
  if (IMPORT_BUILD && req.url.startsWith('/import-build?key=')) {
    const k = new URL(req.url, 'http://x').searchParams.get('key') ?? '';
    if (!IMPORT_KEY || k.length !== IMPORT_KEY.length || !crypto.timingSafeEqual(Buffer.from(k), Buffer.from(IMPORT_KEY))) { res.writeHead(403); return res.end('Forbidden'); }
    const q = new URL(req.url, 'http://x').searchParams, tab = q.get('tab') ?? '';      // the Importer's Build Tab page for one Tab
    res.writeHead(302, { 'Set-Cookie': `${IMPORT_COOKIE}=${k}; Path=/; HttpOnly; SameSite=Strict`, Location: tab ? `/#tab=${encodeURIComponent(tab)}` : '/' }); return res.end();
  }
  // Approved Devices (Rule 8.6): signed in AND an approved device, the Brain's own computer, or the switch Off
  const dev = IMPORT_BUILD ? null : devices.idOf(parseCookies(req.headers.cookie), viaHttps(req));
  if (dev?.set) addCookie(res, dev.set);
  const deviceOk = u => { if (!u || !dev) return u; if (!devices.allowed(req, dev.token)) return null; devices.seen(dev.token); return u; };
  const me = IMPORT_BUILD ? importMe() : deviceOk(auth.check(token));
  const ip = clientIp(req);

  // ===== Sign in / out, first-time setup, users =====
  if (p.startsWith('/auth/')) {
    if (m !== 'GET' && !sameOrigin(req)) return fail(res, 403, 'Request came from another web site');
    const login = (tok, extra = {}) => { addCookie(res, auth.cookie(tok, viaHttps(req))); return send(res, 200, { ok: true, ...extra }); };
    // a right password (or code) from a device that is not approved: no sign-in; the device waits for an Admin (Rule 8.6)
    const gate = (tok, extra = {}) => {
      const who = auth.check(tok);
      if (IMPORT_BUILD || !dev) return login(tok, extra);
      if (!devices.anyApproved() && who?.role === 'admin' && isPrivateAddress(ip)) { devices.approve(dev.token, who.name, req.headers['user-agent'], 'first Admin device'); return login(tok, extra); }
      if (devices.allowed(req, dev.token)) return login(tok, extra);
      auth.logout(tok);
      const d = devices.ask(dev.token, who?.name ?? '', req.headers['user-agent'], ip);
      return send(res, 403, { ok: false, waiting: true, device: d.name, error: `This ${d.name} is waiting for an Admin to approve it. Ask your Admin to open Settings > Approved Devices, then sign in again.` });
    };
    if (p === '/auth/status' && m === 'GET') return ok(res, { ok: true, user: me, deviceWaiting: !!(dev && devices.on && !devices.allowed(req, dev.token) && devices.find(dev.token)?.state === 'waiting'), setup: auth.needsSetup(), setupAllowed: isPrivateAddress(ip), roles: ROLE_INFO, title: store.config.title || 'Skynet Panel', codeSignIn: messaging.emailReady() || messaging.twilioReady(), passwordRules: passwordRulesView(), version: me ? PANEL_VERSION?.version ?? '' : undefined });      // version: for 🐞 Report a problem (Rule 2.61), signed in only
    if (p === '/auth/setup' && m === 'POST') {
      if (!auth.needsSetup()) return fail(res, 400, 'Setup is already done. Sign in instead.');
      if (!isPrivateAddress(ip)) return fail(res, 403, 'First-time setup only works from your own network');
      const { name, password } = await jsonBody(req);
      auth.addUser(name, password, 'admin');
      if (dev) devices.approve(dev.token, auth.findUser(name).name, req.headers['user-agent'], 'first Admin setup');
      return login(auth.newSession(auth.findUser(name).name), { recoveryCode: auth.makeRecoveryCode() });
    }
    if (p === '/auth/recover' && m === 'POST') {
      if (!isPrivateAddress(ip)) return fail(res, 403, 'Password recovery only works from your own network (home WiFi or Tailscale)');
      const { name, code, password } = await jsonBody(req);
      const r = auth.recover(name, code, password, ip); dropEndedSessions();
      if (dev) devices.approve(dev.token, r.name, req.headers['user-agent'], 'recovery code');      // the recovery code proves it (Rule 8.6)
      return login(auth.newSession(r.name), { recoveryCode: r.code });
    }
    // sign in with a code sent by email or text. The answer is the same whether or not the user exists.
    if (p === '/auth/code/send' && m === 'POST') {
      const wait = auth.blockedFor(ip);
      if (wait) return fail(res, 429, `Too many wrong tries. Wait ${wait} seconds and try again.`);
      const { name } = await jsonBody(req);
      const said = { ok: true, message: 'If that user has an email or mobile number set up, a code is on its way. It works for 10 minutes.' };
      const made = auth.makeSignInCode(name);
      if (made) {
        const contact = auth.getContact(made.name);
        if (messaging.targets(contact).length) {
          const title = store.config.title || 'Skynet Panel';
          messaging.deliver(contact, `${title} sign-in code`, `${made.code} is your ${title} sign-in code. It works once, for 10 minutes. If you did not ask for it, change your password.`)
            .catch(e => console.error(`Sign-in code for ${made.name} not sent: ${e.message}`));
        }
      }
      return ok(res, said);
    }
    if (p === '/auth/code/login' && m === 'POST') { const { name, code } = await jsonBody(req); return gate(auth.loginWithCode(name, code, ip)); }
    if (p === '/auth/login' && m === 'POST') { const { name, password } = await jsonBody(req); return gate(auth.login(name, password, ip)); }
    if (p === '/auth/logout' && m === 'POST') { auth.logout(token); dropEndedSessions(); addCookie(res, auth.clearCookie()); return ok(res); }
    if (!me) return fail(res, 401, 'Please sign in');
    // the Safety First pop-up acknowledged by this person (OakBarn Brewery, 2026-12-21), kept with the date
    if (p === '/auth/safety' && m === 'POST') { auth.ackSafety(me.name); return ok(res); }
    if (p === '/auth/password' && m === 'POST') {
      const { current, password } = await jsonBody(req);
      try { auth.login(me.name, current, ip); } catch { return fail(res, 400, 'Your current password is wrong'); }
      auth.setPassword(me.name, password); auth.endSessionsFor(me.name); dropEndedSessions();
      return login(auth.newSession(me.name));
    }
    // contact details for sign-in codes: your own, or anyone's for an admin
    if (p === '/auth/contact') {
      const who = url.searchParams.get('user') || me.name;
      if (who.toLowerCase() !== me.name.toLowerCase() && me.role !== 'admin') return fail(res, 403, 'Only an admin can change other users');
      if (m === 'GET') return ok(res, { ...auth.getContact(who), carriers: Object.fromEntries(Object.entries(CARRIERS).map(([k, v]) => [k, v.name])), twilio: messaging.twilioReady(), email: messaging.emailReady() });
      if (m === 'PUT') { auth.setContact(who, await jsonBody(req), CARRIERS); return ok(res); }
    }
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can manage users');
    if (p === '/auth/messaging' && m === 'GET') return ok(res, messaging.publicSettings());
    if (p === '/auth/messaging' && m === 'PUT') { messaging.save(await jsonBody(req)); return ok(res); }
    if (p === '/auth/messaging/test' && m === 'POST') {
      const sent = await messaging.deliver(auth.getContact(me.name), 'Skynet Panel test message', 'This is a test from your Skynet Panel. Sign-in codes will arrive like this.');
      return ok(res, { ok: true, sent: sent.map(t => `${t.kind} to ${t.to}`) });
    }
    if (p === '/auth/users' && m === 'GET') return ok(res, auth.listUsers());
    // Approved Devices (Rule 8.6): the list, the On/Off switch, Approve, Rename, Refuse / Remove
    if (p === '/auth/devices' && m === 'GET') return ok(res, { ...devices.view(dev?.token), brainItself: isBrainItself(req) });
    if (p === '/auth/devices' && m === 'PUT') { const b = await jsonBody(req); if ('on' in b) devices.setOn(b.on); if (b.on && dev) devices.approve(dev.token, me.name, req.headers['user-agent'], me.name); dropUnapprovedDevices(); return ok(res); }
    const dv = /^\/auth\/devices\/([0-9a-f]{12})$/.exec(p);
    if (dv && m === 'PUT') { const b = await jsonBody(req); if (b.state === 'approved') devices.setState(dv[1], 'approved', me.name); if (b.name) devices.rename(dv[1], b.name); return ok(res); }
    if (dv && m === 'DELETE') { devices.setState(dv[1], 'removed', me.name); dropUnapprovedDevices(); return ok(res); }
    if (p === '/auth/recovery' && m === 'GET') return ok(res, auth.recoveryInfo());
    if (p === '/auth/recovery' && m === 'POST') return ok(res, { ok: true, code: auth.makeRecoveryCode() });
    if (p === '/auth/users' && m === 'POST') { const { name, password, role } = await jsonBody(req); auth.addUser(name, password, role); return ok(res); }
    const u = /^\/auth\/users\/(.+)$/.exec(p);
    if (u && m === 'PUT') {
      const { role, password } = await jsonBody(req);
      if (role) auth.setRole(u[1], role);
      if (password) auth.setPassword(u[1], password);
      auth.endSessionsFor(u[1]); dropEndedSessions();      // they sign in again with the new role / password
      if (u[1].toLowerCase() === me.name.toLowerCase()) return login(auth.newSession(me.name));
      return ok(res);
    }
    if (u && m === 'DELETE') { auth.removeUser(u[1]); dropEndedSessions(); return ok(res); }
    return fail(res, 404, 'Unknown route');
  }

  // ===== Hydrometers over Wi-Fi (OakBarn Brewery, 2026-11-09, Rule 6.25): an iSpindel, GravityMon, Floaty or BrewBrain Float sends its
  // readings here (its HTTP setting: this Brain's address, port and /api/hydrometer). It can't sign in, so from your own network it needs
  // nothing; from anywhere else it needs the API key (?key=...). Its Name or ID picks the Hydrometer Device; it can't change anything else.
  if (p === '/api/hydrometer' && m === 'POST') {
    if (!apiKeyOk(req, url) && !isPrivateAddress(ip)) return fail(res, 401, 'Missing or wrong API key (?key=...)');
    let rep; try { rep = parseWifiReport(await jsonBody(req)); } catch (x) { return fail(res, 400, x.message); }
    const el = hydroFor(store.list('hydrometer'), rep, 'wifi') ?? hydroFor(store.list('hydrometer'), rep, 'cloud');
    if (!el) { hw.hydroHeardAdd(rep, 'wifi'); return fail(res, 404, `No Hydrometer has the Hardware ID "${rep.name || rep.id}" with the Connection Wi-Fi yet. Pick it in the Hydrometer's Properties.`); }
    return ok(res, { ok: true, hydrometer: el.name, ...hw.hydroReport(el, rep, undefined, true) });
  }

  // ===== Hydrometers over Bluetooth (OakBarn Brewery, 2026-11-09, Rule 6.25, PR 2): a listener (an ESP32 near the fermentor, or the
  // Raspberry Pi's own Bluetooth, firmware/) sends what it heard: { from, ads: [{ address, rssi, mfg: { company: hex } }] }. The Brain
  // reads each advert (public/hydrometer.js decodeBle): a Tilt by its Color, a RAPT Pill by its Hardware ID. Same rules as Wi-Fi: from
  // your own network it needs nothing, from anywhere else the API key. It can't change anything but the Hydrometers' readings.
  if (p === '/api/hydrometer/bluetooth' && m === 'POST') {
    if (!apiKeyOk(req, url) && !isPrivateAddress(ip)) return fail(res, 401, 'Missing or wrong API key (?key=...)');
    let body; try { body = await jsonBody(req); } catch (x) { return fail(res, 400, x.message); }
    const ads = Array.isArray(body?.ads) ? body.ads.slice(0, 200) : [];
    const read = [], unknown = [];
    for (const ad of ads) for (const rep of decodeBle(ad)) {
      const el = hydroForBle(store.list('hydrometer'), rep);
      if (!el) { if (rep.kind === 'tilt') unknown.push(`${rep.color} Tilt`); else { hw.hydroHeardAdd(rep, 'bluetooth'); unknown.push(rep.id); } continue; }
      hw.hydroReport(el, rep, undefined, true); read.push(el.name);
    }
    return ok(res, { ok: true, from: String(body?.from ?? ''), read: [...new Set(read)], notSetUp: [...new Set(unknown)] });
  }

  // ===== Voice buttons over the web (OakBarn Brewery, 2027-01-01, Rule 6.64): GET or POST /api/voice/<button>?key=<Voice key> presses
  // Advance, Done, Override, Alarm Off, Acknowledge or Manual Valve Set, or says what is waiting (status), with no MQTT or Home Assistant:
  // an iPhone Shortcut for Siri, or any hub that can call a web address. The Voice key can press only these buttons (a lost phone can't
  // run a pump); the API key works too. The answer is plain text, a sentence Siri says back.
  // The Siri setup address (OakBarn Brewery, 2027-01-01: "we can have almost all of the commands pre set"; "And maybe all of them"):
  // /api/voice/<Voice key>/<button> is the same, with the key in the address, so one copied address + a button's word is a whole
  // ready-made Shortcut. /say?words=... is the one Shortcut for everything (the spoken words pick the button); /setup?phone=<name> is
  // Siri Setup Complete (the phone is written down; nothing in the brewery changes).
  { const vb = /^\/api\/voice(?:\/(v[0-9a-f]{24}))?(?:\/([^/]*))?\/?$/.exec(p);
    if (vb) {
      const say = (code, text) => send(res, code, text, 'text/plain; charset=utf-8');
      if (STANDBY) return say(409, 'Skynet is in Standby. Start it again on the panel first.');
      if (apiGuard.blocked(ip)) return say(429, 'Skynet shut this phone out for a while: too many wrong keys. Try again in 15 minutes.');
      const sent = String(vb[1] ?? req.headers['x-api-key'] ?? url.searchParams.get('key') ?? '');
      const vk = store.config.voiceKey;
      if (!((vk && sent === vk) || (!vb[1] && apiKeyOk(req, url)))) { if (sent) apiGuard.wrong(ip); return say(401, sent ? 'Skynet did not take the Voice key. Copy the web address again from the Siri Shortcuts page on the Skynet Menu.' : 'The web address has no Voice key. Copy it again from the Siri Shortcuts page on the Skynet Menu.'); }
      if (m !== 'GET' && m !== 'POST') return say(405, 'Use GET or POST.');
      let button = vb[2] || 'status';
      if (button === 'say') { button = wordsToButton(url.searchParams.get('words') ?? ''); if (!button) return say(200, `Skynet did not understand "${String(url.searchParams.get('words') ?? '').slice(0, 60)}". Say Step Complete, Alarm Off or Status.`); }
      if (!VOICE_BUTTON_IDS.includes(button)) return say(404, `Skynet has no voice button "${cleanName(button)}". It has ${VOICE_BUTTON_IDS.join(', ')}.`);
      if (button === 'setup') {      // Siri Setup Complete: which phone, and when (☰ Menu > Siri Shortcuts lists them and turns green at once)
        const phone = String(url.searchParams.get('phone') ?? '').replace(/[<>"]/g, '').trim().slice(0, 60) || 'A phone';
        const list = (store.config.voicePhones ?? []).filter(x => x.name.toLowerCase() !== phone.toLowerCase());
        store.config.voicePhones = [...list, { name: phone, at: new Date().toISOString() }].slice(-20); store.writeConfig();
        engine.print('system', `Siri Setup Complete: ${phone} (${ip})`); broadcast('siriSetup', { name: phone });
        return say(200, `Siri setup complete. Skynet knows ${phone} is set. On a Brew Day, say Step Complete.`);
      }
      const r = await voicePress(button, { store, engine, acknowledge: acknowledgeAll, name: url.searchParams.get('name') ?? '' });
      if (r.pressed) engine.print('system', `Voice button (${ip}): ${button}`);
      return say(200, r.text);
    } }

  // ===== Public API (Fritz, 2026-10-30): any Device or Widget whose .API is Get only (read) or Get and Put (read and change) =====
  // Allowed with the API key, or when signed in. Reading without either only works from your own network.
  if (p.startsWith('/api/')) {
    if (STANDBY && m !== 'GET') return fail(res, 409, 'The Brain is in Standby: an Admin starts it again from the panel');
    if (apiGuard.blocked(ip)) return fail(res, 429, 'Too many wrong API keys from this address. Try again later.');
    const sentKey = req.headers['x-api-key'] ?? url.searchParams.get('key');
    if (!apiKeyOk(req, url)) {
      if (sentKey) apiGuard.wrong(ip);                     // a wrong key counts, even when the caller is signed in
      if (me) {
        if (m !== 'GET' && !sameOrigin(req)) return fail(res, 403, 'Request came from another web site');
        if (!roleAtLeast(me.role, m === 'GET' ? 'viewer' : 'operator')) return fail(res, 403, 'Your account is view only');
      } else if (!(m === 'GET' && isPrivateAddress(ip))) return fail(res, 401, 'Missing or wrong X-API-Key');
    }
    if (p === '/api/items' && m === 'GET') return ok(res, apiList(store));
    if (p === '/api/items' && (m === 'POST' || m === 'PUT')) {      // { name: value, ... }: several at once
      const body = await jsonBody(req); const done = [], errors = [];
      for (const [n, v] of Object.entries(body)) { try { apiSaid(codeAfterApi(apiPut(store, n, null, v)), ip); done.push(n); } catch (e) { errors.push(`${n}: ${e.message}`); } }
      return ok(res, { ok: !errors.length, set: done, errors });
    }
    let g = /^\/api\/items\/([^/]+)(?:\/([^/]+))?$/.exec(p);
    if (g) {
      if (m === 'GET') { const r = apiItem(store, g[1], g[2]); return r ? ok(res, r) : fail(res, 404, `No item named "${cleanName(g[1])}" that outside programs may read`); }
      if (m === 'PUT' || m === 'POST') {
        const t = await readBody(req); let v = t;
        try { const j = JSON.parse(t); v = (j && typeof j === 'object' && !Array.isArray(j) && !g[2]) ? j : (j && typeof j === 'object' && 'value' in j) ? j.value : j; } catch { }
        try { return ok(res, apiSaid(codeAfterApi(apiPut(store, g[1], g[2], v)), ip)); } catch (e) { return fail(res, e.status ?? 400, e.message); }
      }
    }
    g = /^\/api\/log\/(.+)$/.exec(p);         // send its reading to the database now
    if (g && m === 'POST') { const it = apiItem(store, g[1]); if (!it) return fail(res, 404, `No item named "${cleanName(g[1])}" that outside programs may read`); logger.logNow(it.name, 'api'); return ok(res); }
    if ((p === '/api/log' || p === '/api/log.csv') && m === 'GET') {
      // name= may be the Voice Command (API_Name) too, the same as /api/items (OakBarn Brewery, 2026-12-28: "Use the Voice Command Instead")
      const q = Object.fromEntries(url.searchParams); if (q.name) { const it = byApiName(store, q.name); if (it) q.name = it.name; }
      const rows = logger.query(q);
      return p.endsWith('.csv') ? send(res, 200, csv(rows), 'text/csv; charset=utf-8') : ok(res, rows);
    }
    // Node-RED and other programs: POST a .bsmx or BeerXML file to /api/import/recipe?file=MyBeer.bsmx and it becomes the Recipe
    if (p === '/api/import/recipe' && m === 'POST') {
      const got = readRecipeFile(await readBody(req, 32 * 1024 * 1024, true), url.searchParams.get('file') ?? '', url.searchParams.get('pick') ?? undefined);
      const rc = useRecipe(got.recipe); return ok(res, { ok: true, name: rc.name, names: got.names });
    }
    // a BeerXML file becomes the Recipe too (its values are the skn_rcp_ names); Globals are filled only when Settings > BeerXML mapping names them
    if (p === '/api/import/beerxml' && m === 'POST') {
      const buf = await readBody(req, 32 * 1024 * 1024, true), got = readRecipeFile(buf, 'recipe.xml'), rc = useRecipe(got.recipe);
      const map = store.config.beerxml && Object.keys(store.config.beerxml).length ? store.config.beerxml : null;
      return ok(res, { ok: true, recipe: rc.name, name: rc.name, names: got.names, hops: rc.ingredients.hops.length, ...(map ? { globals: importBeerXml(buf.toString('utf8'), store, map) } : {}) });
    }
    return fail(res, 404, 'Unknown API route');
  }

  // ===== Everything below needs a signed-in user =====
  if (m === 'GET' && PUBLIC_FILES.has(p)) return sendFile(req, res, path.join(PUBLIC, p));
  if (!me) {
    if (m === 'GET' && (p === '/' || p === '/index.html' || p === '/help.html' || p === '/picids.html')) { res.writeHead(302, { Location: '/login.html' + (url.searchParams.get('from') === 'importer' ? '?from=importer' : '') }); return res.end(); }
    return fail(res, 401, 'Please sign in');
  }
  const need = needRole(p, m);
  if (!roleAtLeast(me.role, need)) return fail(res, 403, need === 'admin' ? 'Only an admin can do that' : 'Your account is view only');
  if (m !== 'GET' && !sameOrigin(req)) return fail(res, 403, 'Request came from another web site');
  // Standby (Rule 6.32): nothing can be changed, only Start (an Admin) and Close on the Brain's own computer
  if (STANDBY && m !== 'GET' && !['/ui/wake', '/ui/close', '/ui/poweroff'].includes(p)) return fail(res, 409, 'The Brain is in Standby: an Admin starts it again from the panel');

  // ===== Browser UI =====
  if (p === '/ui/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 2000\n\n');
    clients.set(res, token); if (dev) { clientDev.set(res, dev.token); res._brainItself = isBrainItself(req); }
    req.on('close', () => clientDev.delete(res));
    screens.set(res, { ua: String(req.headers['user-agent'] ?? ''), ip: clientIp(req) });
    req.on('close', () => { clients.delete(res); screens.delete(res); });
    return;
  }
  if (p === '/ui/state' && m === 'GET') {
    const config = me.role === 'admin' ? browserConfig() : { ...browserConfig(), apiKey: undefined, voiceKey: undefined };
    return ok(res, { me, safetyAck: IMPORT_BUILD ? 'import' : auth.safetyAck(me.name), importBuild: IMPORT_BUILD, roles: ROLES, config, mqtt: mqttView(), brainOs: process.platform, donateLink: DONATE_LINK, panelVersion: PANEL_VERSION, official, passwordRules: passwordRulesView(), values: store.snapshot(), scripts: engine.list(), devices: hw.list(), fwVersions: Object.fromEntries(LOADABLE.map(b => [b, versionOf(b)])), types: ELEMENT_TYPES, gKinds: G_KINDS, apiModes: API_MODES, processClasses: CLASSES, patron: { brewery: patron.has('breweryname'), name: patron.status().name || '', active: !!patron.status().active }, words: processWords(), valves: engine.valveList(), overrides: engine.overrideList(), errorStops: engine.errorStopList(), flow: engine.flowView(), brewTimers: engine.brewTimers.view(), logModes: LOG_MODES, sim: sim.status(), closable: CLOSABLE, onBrain: onBrainComputer(clientIp(req), req.headers), brainIps: brainIps(), standby: STANDBY, brainNotices: power?.notices ?? [], flameOut: flame?.list() ?? [], simSpeeds: SPEEDS, jumpWhen: JUMP_WHEN, console: engine.console.slice(-300) });
  }
  // a brewer closed a Brain notice (Rule 6.31): it goes away on every screen
  // PID Auto-tune (Rule 6.39, Help 237): admins start or stop it on a Heating Element; it runs on the Brain (lib/control.js)
  if (p === '/ui/autotune' && m === 'POST') {
    if (IMPORT_BUILD) return fail(res, 400, 'Auto-tune runs on the Brain, not in the BruControl Import program');
    const { name, action, highest } = await jsonBody(req);
    if (action === 'stop') { control.stopTune(String(name ?? '')); engine.print('system', `${name}: Auto-tune stopped`); return ok(res); }
    const bad = control.startTune(String(name ?? ''), { highest });
    if (bad) return fail(res, 400, bad);
    engine.print('system', `${name}: Auto-tune started (Highest temperature ${highest})`);
    return ok(res);
  }
  if (p === '/ui/flameout/close' && m === 'POST') { flame?.close(String((await jsonBody(req)).id ?? '')); return ok(res); }
  // Resume after an error (Rule 10.14): { skip: true } goes on at the line after the one that stopped it
  { const mm = p.match(/^\/ui\/scripts\/([^/]+)\/resume$/);
    if (mm && m === 'POST') {
      const b = await jsonBody(req);
      try { const r = engine.resumeAfterError(decodeURIComponent(mm[1]), { skip: b.skip === true, auto: b.auto === 'quiet' ? 'quiet' : b.auto === true || b.auto === 'popup', ignore: b.ignore === true, by: me?.name || 'user' }); return r.ok ? ok(res, r) : fail(res, 400, r.msg || 'Not resumed'); } catch (e) { return fail(res, 400, e.message); }
    } }
  // ✔ Save and run from line N (Rule 10.14): the fixed line from the red pop-up is saved and the Process runs from it (admins change code)
  { const mm = p.match(/^\/ui\/scripts\/([^/]+)\/fixline$/);
    if (mm && m === 'POST') {
      const b = await jsonBody(req);
      try { const r = engine.fixErrorLine(decodeURIComponent(mm[1]), String(b.text ?? ''), me?.name || 'user'); return r.ok ? ok(res, r) : fail(res, 400, r.msg ? `Saved, but it did not start: line ${r.line}: ${r.msg}` : 'Saved, but it did not start'); } catch (e) { return fail(res, 400, e.message); }
    } }
  if (p === '/ui/errorstop/close' && m === 'POST') { engine.closeErrorStop(String((await jsonBody(req)).process ?? '')); return ok(res); }
  if (p === '/ui/errorstop/hold' && m === 'POST') { engine.holdErrorStop(String((await jsonBody(req)).process ?? '')); return ok(res); }
  if (p === '/ui/brain/notice' && m === 'POST') { power?.dismiss(String((await jsonBody(req)).id ?? '')); return ok(res); }
  // the Resume button on that notice (Rule 6.31): turns back On what was On and starts each Process again at its step
  if (p === '/ui/brain/resume' && m === 'POST') {
    if (!power) return fail(res, 400, 'Nothing to resume here.');
    try { return ok(res, power.resume(String((await jsonBody(req)).id ?? ''), me?.name ?? '')); } catch (e) { return fail(res, 400, e.message); }
  }
  if (p === '/ui/version/latest' && m === 'GET') return ok(res, await versionCheck.latest());
  // Official Skynet (Rule 9.14): check again (everyone), Repair (admins, needRole)
  if (p === '/ui/official' && m === 'GET') return ok(res, IMPORT_BUILD ? official : await runOfficialCheck());
  if (p === '/ui/official/repair' && m === 'POST') {
    if (IMPORT_BUILD) return fail(res, 400, 'Repair is in the Skynet Panel');
    try { const r = await repairOfficial(ROOT); engine.print('system', `Repair: ${r.fixed.length} file(s) put back, ${r.moved.length} moved to ${r.backup || 'backups'}${r.failed.length ? `, ${r.failed.length} failed` : ''}`); return ok(res, { ok: true, ...r, official: await runOfficialCheck() }); }
    catch (e) { return fail(res, 400, e.message); }
  }
  // a screen played an Alarm's sound to its end (Rule 7.18): one that does not repeat lets the next Alarm in line play
  if (p === '/ui/sound/finished' && m === 'POST') {
    const { name } = await jsonBody(req);
    const el = store.get(name);
    if (el?.type !== 'alarm') return fail(res, 404, `No Alarm "${name}"`);
    if (store.getProp(name, 'active') && !store.getProp(name, 'loop')) store.setProp(name, 'finished', true, 'sound');
    return ok(res);
  }
  if (p === '/ui/set' && m === 'POST') {
    const { name, prop, value } = await jsonBody(req);
    const el = store.get(name);
    if (!el) return fail(res, 404, `No element "${name}"`);
    // a Text Widget is set from its Tab only when Tap to type is on, and only its Text (Rule 1.36)
    if (el.type === 'text' && !(store.config.graphics ?? []).some(g => g.kind === 'text' && g.name === el.name && g.tapType === true && ['text', 'value'].includes(String(prop).toLowerCase()))) return fail(res, 400, `"${name}" is a Text Widget without Tap to type`);
    if (INPUT_PROPS[el.type]?.includes(String(prop).toLowerCase()) && el.device && hw.devices.get(el.device)?.connection !== 'simulator') return fail(res, 400, `"${name}" is a hardware input`);
    store.setProp(name, prop, value, 'ui');
    runWidgetCode(name, prop, 'user');      // a Code Value Widget runs its Code (Rule 1.27)
    logger.clicked(name, prop);      // "When Clicked" (Rule 6.14): set on its Tab, so it goes to the database now
    return ok(res);
  }
  // the free end of a Quick Disconnect hose, moved on a Tab outside Edit layout (Fritz, 2026-11-05, Rule 5.28): operators may
  if (p === '/ui/hose' && m === 'POST') {
    const r = moveHoseEnd(store.config, await jsonBody(req));
    if (r.error) return fail(res, 400, r.error);
    store.writeConfig(); broadcast('config', {});
    return ok(res, r);
  }
  // an Immersion Chiller moved by hand on a Tab outside Edit layout (OakBarn Brewery, 2026-11-17, Rule 5.42): operators may
  if (p === '/ui/chiller' && m === 'POST') {
    const r = moveChiller(store.config, await jsonBody(req));
    if (r.error) return fail(res, 400, r.error);
    store.writeConfig(); broadcast('config', {});
    return ok(res, r);
  }
  // a Manual Valve Widget about to be opened by a click (Rule 16.25): the red cleaner Nanny comes first, before its by-hand pop-up
  if (p === '/ui/cleaner/check' && m === 'POST') { const b = await jsonBody(req); return ok(res, { ok: true, held: !!engine.cleanerAsk(String(b?.name ?? '')) }); }
  if (p === '/ui/valve/confirm' && m === 'POST') { { const b = await jsonBody(req); engine.confirmValve(b.name, b.value); }; return ok(res); }
  if (p === '/ui/hydrometers/heard' && m === 'GET') return ok(res, hw.hydroHeardList());      // Hardware IDs heard but not claimed (Rule 6.25)
  if (p === '/ui/reading' && m === 'POST') { engine.readingAction(await jsonBody(req), me?.name); return ok(res); }      // take_reading's pop-up (Rule 6.25)
  // the Override button (Fritz, 2026-10-30): every running Process moves on past the wait, sleep or loop that holds it
  // Each button is set to one Process or to Any (empty); a pop-up names its Process (OakBarn Brewery, 2026-11-19)
  if (p === '/ui/override' && m === 'POST') {
    const b = await jsonBody(req);
    const g = b.id ? (store.config.graphics ?? []).find(x => x?.id === b.id && x.kind === 'override') : null;
    const process = String(g ? g.process ?? '' : b.process ?? '').trim();
    const processes = engine.override(me.name, process);
    // no Process is holding a flow (OakBarn Brewery, 2026-12-04: "need an Override button anytime there is a flow (open valve, wort going
    // down the drain...)"; "Override for manual Pump or manual Tap Water Source"): a pump turned on by hand goes off and an open Tap Water
    // valve closes, on the button's Tab (Rule 16.11)
    const stopped = [];
    if (!processes.length && !processes.locked?.length) for (const el of store.config.elements ?? []) {      // a second tap within the lockout (2026-12-31) stops nothing
      if (el.type !== 'digitalOut' || !['pump', 'valve'].includes(el.subtype) || (g?.workspace && el.workspace !== g.workspace)) continue;
      if (el.subtype === 'valve' && !el.tapwater) continue;
      if (!store.getProp(el.name, 'state')) continue;
      store.setProp(el.name, 'state', false, 'ui'); logger.clicked(el.name, 'state'); stopped.push(el.label || el.name);
    }
    return ok(res, { process, processes, stopped });
  }
  if (p === '/ui/hold' && m === 'POST') {
    const { name, down } = await jsonBody(req);
    const el = store.get(name);
    // a Push Button (Semi_Widgets_Devices), a Push Button gGlobal, or an output or switch set to "push button (on while held)"
    const push = el && (el.type === 'pushButton' || (el.type === 'gGlobal' && el.kind === 'pushbutton') || (['digitalOut', 'switch'].includes(el.type) && (el.tap === 'hold' || el.tap === 'dual')));      // Dual Action held (Rule 2.50)
    if (!push) return fail(res, 400, `"${name}" is not a Push Button`);
    hold(el.name, down);
    return ok(res);
  }
  // An unfinished Build (Rule 4.1, OakBarn Brewery, 2026-11-16: "I want to add things to an existing Build and leave in Build Mode"):
  // kept in the Schema as buildDraft, never run or shown on Brew Day, until ✅ Finish Build puts it on a Tab or it is thrown away
  if (p === '/ui/build' && m === 'PUT') {
    const body = await jsonBody(req, true);
    setBuildDraft(body.buildDraft);
    return ok(res, { ok: true });
  }
  // What a new Interface ID or Tab ID would rename, for the pop-up that asks first (Rule 3.2, lib/idchange.js). Nothing is changed.
  // { what: 'Interface' | 'Tab', ref, id } -> { names: [{ from, to, api, apiName }], clash: [...] }
  if (p === '/ui/id-change' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an Admin can change a saved ID');
    const { what, ref, id } = await jsonBody(req, true);
    const list = what === 'Tab' ? store.config.workspaces : store.config.devices;
    const item = (list ?? []).find(x => x?.[KEY] && refOf(x[KEY]) === ref);
    if (!item) return fail(res, 400, `That ${what === 'Tab' ? 'Tab' : 'Interface'} is not saved yet, so its ID can still be typed`);
    const want = String(id ?? '').trim().toUpperCase();
    if (!ID_RE.test(want)) return fail(res, 400, `${what === 'Tab' ? 'Tab' : 'Interface'} ID "${want}": use ${ID_RULE}`);
    if (list.some(x => x !== item && String(x.id ?? '').toUpperCase() === want)) return fail(res, 400, `The ID ${want} is already used by ${list.find(x => x !== item && String(x.id ?? '').toUpperCase() === want).name}. Each ID must be different.`);
    const changes = changedItems(store.config, { [what === 'Tab' ? 'workspaces' : 'devices']: [{ ...item, id: want }] });
    const r = idRenames(store.config, changes);
    return ok(res, { names: r.names, clash: r.clash });
  }
  if (p === '/ui/layout' && m === 'PUT') {
    const body = await jsonBody(req, true);
    // each item gets the hidden key of the item it stands for; a copy gets a new one and remembers its first item (lib/keys.js)
    for (const list of ['elements', 'graphics', 'workspaces', 'devices']) if (Array.isArray(body[list])) claimKeys(body[list], store.config[list]);
    // a User version of a Skynet Device Template (Rule 5.16): its fixed attributes are put back to its own saved ones, whatever was sent.
    // The Template is only read to copy it once, when it is placed or its Orientation picks another one of the set (Rule 2.62).
    for (const el of body.elements ?? []) if (el?.template && el.templateCls === 'skynet') {
      const old = el[KEY] && (store.config.elements || []).find(o => o[KEY] === el[KEY]);
      keepDeviceFixed(el, old, templates.find('device', el.template));
    }
    // a gGlobal's Kind is set when it is made and never changes (Fritz, 2026-11-02, public/gkinds.js)
    { const bad = kindChangeError(store.config.elements, body.elements); if (bad) return fail(res, 400, bad); }
    for (const el of body.elements ?? []) fixValveLists(el);      // a tap water valve: always on Close all, never on Open all (Rule 6.15)
    for (const el of body.elements ?? []) cleanDatabase(el);     // .database and .API: only the known settings are kept (lib/itemapi.js)
    for (const g of body.graphics ?? []) if (g?.kind === 'ip' && g.fitting === 'manualValve') cleanDatabase(g);      // a Hose Bib's too (Rule 18.49)
    // Use Voice Commands (Rule 6.18, lib/voicecurtain.js): the hidden voiceFix kept; with No, each Voice Command follows its Label and is
    // made Unique behind the curtain (a number at the end) instead of refusing the save
    let voiceChanged = [];
    if (body.elements || body.graphics) {
      const olds = new Map([...(store.config.elements ?? []), ...(store.config.graphics ?? [])].filter(o => o?.[KEY]).map(o => [o[KEY], o]));
      voiceChanged = voiceOnSave(store.config, apiNameItems({ elements: body.elements ?? store.config.elements, graphics: body.graphics ?? store.config.graphics }), x => (x?.[KEY] && olds.get(x[KEY])) || null);
    }
    { const bad = (body.elements || body.graphics) && apiNameListError(apiNameItems({ elements: body.elements ?? store.config.elements, graphics: body.graphics ?? store.config.graphics })); if (bad) return fail(res, 400, bad); }     // API_Name is Unique across every Device and Widget, Hose Bibs too (Rule 6.18)
    // device_controlled (Semi_Widgets_Devices, public/semi.js): only a Device with an ON / OFF state; a deleted one goes back to None
    if (body.elements) { const { errors } = checkControlled(body.elements); if (errors.length) return fail(res, 400, errors[0]); }
    // any number of Override buttons on a Tab (Rule 2.26 changed, OakBarn Brewery, 2026-11-19): no check here
    schemas.checkLayout(body.graphics);                  // a locked Equipment Profile: the equipment and pipes on its Tab can't change
    if (body.workspaces) schemas.keepTabProfiles(body.workspaces);   // each Tab's profile is picked on the ☰ Menu only
    if (body.devices) checkIds(body.devices, 'interface');   // Interface IDs: Rule 3.2, unique (public/naming.js)
    // a saved Interface ID or Tab ID is changed only by an Admin, and every Device name that holds it follows; a renamed Interface is
    // found by its hidden key and what is on it follows its new Name (Rule 3.2 changed, OakBarn Brewery, 2026-12-28, lib/idchange.js)
    const idc = applyIdChanges(store.config, body, { admin: me.role === 'admin' });
    if (idc.error) return fail(res, 400, idc.error);
    // a backup of the Schema as it was, every time a change is saved (OakBarn Brewery, 2026-11-13, Rule 9.17)
    if (schemas.active?.id) { try { schemas.backupSchema(schemas.active.id); } catch (e) { console.log('Schema backup failed: ' + e.message); } }
    // renamed items, found by their hidden key (Fritz, 2026-10-27): old name -> new name. Clones of a renamed item follow it.
    const renames = new Map(), clones = new Map();
    if (body.elements) {
      const r = keyRenames(store.config.elements, body.elements);
      const texts = new Set((body.graphics ?? store.config.graphics).filter(g => g.kind === 'text').map(g => g.name));
      const c = followClones(body.elements, r, texts);
      for (const m of [r, c]) for (const [a, b] of m) renames.set(a, b);
      for (const [a, b] of c) clones.set(a, b);
    }
    if (body.graphics) {
      const r = keyRenames(store.config.graphics, body.graphics), c = followClones(body.graphics, r);
      for (const m of [r, c]) for (const [a, b] of m) if (!renames.has(a)) renames.set(a, b);
      for (const [a, b] of c) clones.set(a, b);
    }
    // every Label: no © ® ™ @ ~ and no space at the start or end (OakBarn Brewery, 2026-11-11, Rule 3.4; public/naming.js tidyLabel)
    for (const k of ['elements', 'graphics']) for (const x of body[k] ?? []) if (x && typeof x.label === 'string') x.label = tidyLabel(x.label);
    // a new or newly spelled Device or Widget name follows Fritz's rules (public/names.js); names that were there already stay as they are
    for (const el of body.elements ?? []) { const bad = !el.instanceOf && !store.has(cleanName(el.name)) && elementNameError(el.name); if (bad) return fail(res, 400, bad); }
    // ... and so does every other new or newly spelled name: Tabs, Texts, pipes, vessels ... (Fritz, 2026-10-29, Skynet Rule 3.11)
    for (const [k, what] of [['workspaces', 'Tab'], ['graphics', 'item']]) {
      const had = new Set((store.config[k] ?? []).map(x => x?.name));
      for (const x of body[k] ?? []) { const bad = x?.name && !x.of && !had.has(x.name) && elementNameError(x.name, what); if (bad) return fail(res, 400, bad); }
    }
    // an RTD on a Mega: chip-select (CS) pin only on D14-D17, D22-D39, D41-D43, D47-D49 or D53 (Skynet Rule 6.9, public/naming.js)
    for (const el of body.elements ?? []) { const bad = rtdPinError(el, body.devices ?? store.config.devices); if (bad) return fail(res, 400, bad); }
    // an Ethernet Mega: no Device on pin D10, its Ethernet shield's pin (Skynet Rule 6.10, public/naming.js)
    if (body.devices || body.elements) for (const d of body.devices ?? store.config.devices) { const bad = ethernetPinError(d, body.elements ?? store.config.elements) || linkPinError(d, body.elements ?? store.config.elements); if (bad) return fail(res, 400, bad); }
    // a valve swapped Manual / Motorized in Edit layout (OakBarn Brewery, 2026-12-25): a new item, so the browser names the swap: the old
    // valve (gone from this save) -> the new one (in it). Every Process, Manifold Set, Transfer row and job then names the new one
    if (Array.isArray(body.swaps) && body.elements && body.graphics) {
      const had = new Set([...store.config.elements, ...store.config.graphics].map(x => x?.name).filter(Boolean)), now = new Set([...body.elements, ...body.graphics].map(x => x?.name).filter(Boolean));
      for (const sw of body.swaps.slice(0, 200)) { const from = String(sw?.from ?? ''), to = String(sw?.to ?? '');
        if (from && to && from !== to && had.has(from) && !now.has(from) && now.has(to) && !renames.has(from)) renames.set(from, to); }
    }
    if (renames.size && body.elements) for (const el of body.elements) renameElementRefs(el, renames);     // settings that point to a renamed one (follow, input ...)
    // the browser already changed what points to a name it renamed; a clone renamed here needs the same done on the Brain
    if (clones.size) for (const g of body.graphics ?? store.config.graphics) renameGraphicRefs(g, clones);
    // the names a changed ID gave were made here, not in the browser: what points to them follows on the Brain too
    const idMap = new Map(idc.names.map(r => [r.from, r.to]));
    if (idMap.size) for (const g of body.graphics ?? store.config.graphics) followNames(g, idMap);      // heater, of, pipe ends and QD dev:<name>:<port>
    store.saveLayout({ ...body, renames });
    if ('buildDraft' in body) setBuildDraft(body.buildDraft);      // an unfinished Build is kept, never run (Rule 4.1)
    // a fermentor just built onto a Tab (Finish Build, the Setup Interview): its own Process, display, Override and the Tab's Alarm, once (Rule 16.20)
    if (body.graphics || body.elements) try { const fr = addFermentProcesses(store, engine, store.config.brewDefaults?.units === 'Metric', engine.skyNow()); if (fr.processes.length || fr.displays.length) setTimeout(() => { try { broadcast('config', {}); } catch { } }, 50); } catch (e) { console.error(`Fermentation Schedule Processes not added: ${e.message}`); }
    if (body.devices) { store.config.devices = body.devices.map(d => ({ ...d })); store.writeConfig(); hw.restart(); }
    if (idc.changes.length && afterIdChanges(store.config, idc.changes, idMap)) store.writeConfig();
    const out = { ok: true };
    if (renames.size) {
      out.renamed = [...renames].map(([from, to]) => ({ from, to, clone: clones.has(from) }));
      out.processes = followRenames(store, engine, renames);           // Processes, Transfer rows, Manifold Sets, Brew Process jobs (lib/renames.js)
      out.otherSchemas = schemas.usingNames([...renames.keys()]);   // other Schemas that still have a Device or Widget by the old name
    }
    // a valve made a pipe in Edit layout (➖ Make it a pipe; OakBarn Brewery, 2026-12-26): gone from the Schema, so out of every Manifold Set
    if (Array.isArray(body.gone) && Array.isArray(store.config.manifoldSets) && body.graphics && body.elements) {
      const now = new Set([...store.config.elements, ...store.config.graphics].map(x => x?.name).filter(Boolean)), gone = new Set(body.gone.slice(0, 200).map(String).filter(n => !now.has(n)));
      if (gone.size) { let n = 0; for (const m of store.config.manifoldSets) if (Array.isArray(m?.steps)) { const k = m.steps.length; m.steps = m.steps.filter(st => !gone.has(String(st?.valve ?? ''))); n += k - m.steps.length; }
        if (n) { store.writeConfig(); out.setsDropped = n; } }
    }
    if (voiceChanged.length) { out.voice = voiceChanged.length; try { broadcast('config', {}); } catch { } }      // the browser gets the Voice Commands set behind the curtain
    if (body.updateVersion) Object.assign(out, schemas.newVersion());   // the "Update Version" switch next to Save
    return ok(res, out);
  }
  if (p === '/ui/settings' && m === 'PUT') {
    const body = await jsonBody(req);
    const tl = body.brewDefaults?.textLarge;         // \L large text in strings: bigger than normal text (18 px)
    if (tl !== undefined && tl !== null && !(+tl > 18 && +tl <= 200)) return fail(res, 400, 'Large text size must be more than 18 (normal text) and at most 200');
    // the Setup Interview's Brew Processes still to build (brewPending, public/app.js brewAfterBuild) stay until they are built: a save of the
    // Default settings that does not name them keeps them; null clears them
    if (body.brewDefaults && typeof body.brewDefaults === 'object') {
      const bd = body.brewDefaults;
      if (!('brewPending' in bd) && store.config.brewDefaults?.brewPending) bd.brewPending = store.config.brewDefaults.brewPending;
      if (bd.brewPending === null) delete bd.brewPending;
      // imported from the other program (public/bruimported.js, Rule 11.3): once marked, it stays, whatever a later save leaves out
      if (store.config.brewDefaults?.bruImported && bd.bruImported !== false) bd.bruImported = true;
      // what the import held for later was cleared (Rule 15.5 point 8): kept until a save names it (reading an Importer's file again sets it false)
      if (store.config.brewDefaults?.bruHeldCleared && !('bruHeldCleared' in bd)) bd.bruHeldCleared = store.config.brewDefaults.bruHeldCleared;
    }
    const voiceWas = voiceUsed(store.config);
    for (const k of ['mediaRoots', 'apiKey', 'autostart', 'beerxml', 'title', 'chooseSample', 'vesselLists', 'warnOffBrainPaths', 'restartLimit', 'restartAlarm', 'brewDefaults', 'menuOrder']) if (k in body) store.config[k] = body[k];
    if ('mediaDefaults' in body) {       // the User Graphic and User Audio folders (Rule 7.23); the Skynet ones can never be changed
      const md = body.mediaDefaults ?? {}, out = {};
      for (const k of ['userGraphic', 'userAudio']) { const bad = userFolderError(md[k]); if (bad) return fail(res, 400, `${DEFAULT_WORDS[k]} folder: ${bad}`); if (cleanFolder(md[k])) out[k] = cleanFolder(md[k]); }
      if (Object.keys(out).length) store.config.mediaDefaults = out; else delete store.config.mediaDefaults;
    }
    if ('userStyles' in body) store.config.userStyles = cleanUserStyles(body.userStyles);     // a Skynet Style can never be changed (public/styles.js)
    if ('theme' in body) { if (!THEME_KEYS.includes(body.theme)) return fail(res, 400, 'That Look (theme) is not one of the Skynet Looks'); store.config.theme = body.theme; }
    if ('donation' in body) store.config.donation = cleanDonation(body.donation);
    if ('passwordRules' in body) store.config.passwordRules = cleanPasswordRules(body.passwordRules);
// Use Voice Commands turned to No (Rule 6.18): every Voice Command kept Unique behind the curtain at once
    if (voiceWas && !voiceUsed(store.config)) try { voiceCurtain(store); } catch (e) { console.error(`Voice Commands not set: ${e.message}`); }
        store.writeConfig(); broadcast('config', {});
    if ('mediaRoots' in body) pictures.start();
    return ok(res);
  }
  // the Transfer Profile (Rule 16.15): the open Schema's rows, shown and saved on ☰ Menu > Default settings (Rule 2.42: the same value)
  if (p === '/ui/transfers' && m === 'PUT') {
    const b = await jsonBody(req);
    if (!Array.isArray(b.transfers)) return fail(res, 400, 'transfers must be a list of rows');
    const rows = cleanTransfers(b.transfers), names = new Set();
    for (const r of rows) { const k = r.name.toLowerCase(); if (names.has(k)) return fail(res, 400, `Two Transfer Profile rows are named "${r.name}": each name must be different`); names.add(k); }
    // each Vessel's Current Volume typed there: litres, or null for not known
    if (b.volumes && typeof b.volumes === 'object') for (const g of store.config.graphics ?? []) if (isTank(g) && g.name in b.volumes) {
      const v = b.volumes[g.name];
      if (v === null || v === '') delete g.currentVolume;
      else if (Number.isFinite(Number(v)) && Number(v) >= 0) g.currentVolume = Math.round(Number(v) * 1000) / 1000;
      else return fail(res, 400, `${g.label || g.name}: Current Volume must be a number, 0 or more`);
    }
    if (b.first !== undefined) store.config.transferFirst = cleanFirst(b.first);
    if (b.lowFactor !== undefined) store.config.transferLowFactor = cleanLowFactor(b.lowFactor);      // Low = Regular / this (OakBarn Brewery, 2026-12-04)      // the First fill seconds (OakBarn Brewery, 2026-12-04)
    store.config.transfers = rows; store.writeConfig(); pushRateGlobals(store); broadcast('config', {});
    return ok(res, { transfers: rows, first: cleanFirst(store.config.transferFirst), lowFactor: cleanLowFactor(store.config.transferLowFactor) });
  }
  // the Manifold Sets (Rule 16.17), kept with the open Schema: Name + valves in order, each Open or Close
  // 🔁 Manual to Motorized (Rule 6.62): which of these Manual Valves no Manifold Set, Transfer row or Process names (once Motorized nothing
  // would open them on a Brew Day, so the table warns of them)
  if (p === '/ui/valveswitch/unused' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can switch valves');
    const body = await jsonBody(req), names = (Array.isArray(body?.names) ? body.names : []).slice(0, 500).map(String);
    const texts = engine.names().map(n => { try { return engine.read(n); } catch { return ''; } });
    return ok(res, { unused: names.filter(n => !brewDayUses(store.config, texts, n)) });
  }
  if (p === '/ui/manifoldsets' && m === 'PUT') {
    const b = await jsonBody(req);
    if (!Array.isArray(b.sets)) return fail(res, 400, 'sets must be a list of Manifold Sets');
    const sets = cleanSets(b.sets), two = twiceNamed(sets);
    if (two) return fail(res, 400, `Two Manifold Sets are named "${two}": each name must be different`);
    store.config.manifoldSets = sets; store.writeConfig(); broadcast('config', {});
    return ok(res, { sets });
  }
  // the Look on every Tab (Rule 2.39): apply keeps the Tabs' colors first (lookUndo), restore puts them back
  if (p === '/ui/look/tabs' && m === 'POST') {
    const b = await jsonBody(req);
    let tabs;
    if (b.action === 'apply') tabs = forceLookOnTabs(store.config, store.config.theme);
    else if (b.action === 'restore') { if (!store.config.lookUndo) return fail(res, 400, 'Nothing to put back'); tabs = restoreTabs(store.config); }
    else return fail(res, 400, 'Unknown action');
    store.writeConfig(); broadcast('config', {});
    return ok(res, { tabs });
  }
  // ---- The Brew Process (☰ Menu > Brew Process): everyone sees it, admins change it, operators start the Brew Day
  if (p === '/ui/brewprocess' && m === 'GET') {
    const v = recipeValues(store.config, { mash: brewProfiles.mash.list(), boil: brewProfiles.boil.list(), water: brewProfiles.water.list(), eff: brewOnEfficiency(store.config, profiles) });
    return ok(res, { steps: MAJOR_STEPS, fields: FIELDS, setup: brewSetup(store.config), templates: processTemplates.list(), recipeFields: RECIPE_FIELDS,
      recipe: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])), processes: brewNames(brewSetup(store.config)).filter(n => engine.exists(n)) });
  }
  if (p === '/ui/brewprocess' && m === 'PUT') {
    const b = await jsonBody(req), cur = brewSetup(store.config);
    for (const s of MAJOR_STEPS) { const n = b.templates?.[s.key]; if (n !== undefined) { if (n !== SKIP && !processTemplates.find(s.key, n)) return fail(res, 400, `${s.title}: no Process Template "${n}"`); cur.templates[s.key] = n; } }
    for (const f of Object.keys(FIELDS)) if (b.fields && f in b.fields) { if (b.fields[f]) cur.fields[f] = String(b.fields[f]); else delete cur.fields[f]; }
    store.config.brewProcess = cur; store.writeConfig(); broadcast('config', {});
    return ok(res, cur);
  }
  const bpt = /^\/ui\/brewprocess\/template\/([A-Za-z_]+)\/([A-Za-z0-9_-]+)$/.exec(p);
  if (bpt && m === 'GET') { const t = processTemplates.find(bpt[1], bpt[2]); return t ? ok(res, t) : fail(res, 404, 'No Process Template ' + bpt[2]); }
  if (bpt && m === 'PUT') { processTemplates.saveUser(bpt[1], bpt[2], (await jsonBody(req)).text ?? ''); return ok(res); }
  if (bpt && m === 'DELETE') { processTemplates.deleteUser(bpt[1], bpt[2]); return ok(res); }
  if (p === '/ui/brewprocess/build' && m === 'POST') {
    // the Brew Day panel down the left of the Brew Day's Tab, when it has none (OakBarn Brewery, 2027-01-01: "No standard Brew Day Process
    // widgets on the left"; lib/brewpanel.js): made first, so its Step timer can be the Mash and Boil timer when none is picked
    const setup0 = brewSetup(store.config), bTab = brewTab(store.config, setup0.fields);
    { const bp = brewPanel(store.config, bTab);
      if (bp.added.length) { store.saveLayout({ workspaces: bp.workspaces, elements: bp.elements, graphics: bp.graphics }); broadcast('config', {}); } }
    const panel = panelOf(store.config, bTab);
    if (panel?.stepTimer) {
      let set = false;
      for (const j of ['Mash_Timer', 'Boil_Timer']) if (!setup0.fields[j]) { setup0.fields[j] = panel.stepTimer; set = true; }
      if (set) { store.config.brewProcess = setup0; store.writeConfig(); }
    }
    const setup = brewSetup(store.config);
    let out = buildBrewDay(setup, processTemplates, store.config.elements ?? [], n => (v => v ? `${v}.${n}` : n)(store.builtInVessel(n)));
    if (panel) { const titles = Object.fromEntries(MAJOR_STEPS.map(s => [s.key, s.title])); out = panelLines(out, panel, out.map(x => titles[x.name.replace(/^Brew_\d+_/, '')])); }
    const busy = out.map(x => x.name).filter(n => engine.running.has(n));
    if (busy.length) return fail(res, 409, `Stop ${busy.join(', ')} before building the Brew Day again`);
    store.config.processClasses ??= {};
    for (const { name, text } of out) {
      if (engine.exists(name) && engine.read(name) !== text) engine.backup(name);      // the one it replaces is kept as .bak
      store.config.processClasses[name] = 'flow';
      engine.write(name, text);
    }
    // a Brew_ Process the list no longer has (a step skipped or renamed, or the numbers moved) goes to the bin, so only one
    // chain of Brew_ Processes is left (it can be brought back from there)
    const keep = new Set(out.map(x => x.name)), gone = [];
    for (const n of engine.list().map(x => x.name ?? x).filter(isBrewName)) if (!keep.has(n) && !engine.running.has(n)) { engine.remove(n); gone.push(n); }
    store.writeConfig(); engine.renumber();
    // the Brew Day's Widgets (OakBarn Brewery, 2026-12-05): a Hop Alerts Alarm and an Override that shows while a Process waits, on the
    // Brew Day's Tab, when the Schema has none yet
    const w = brewWidgets(store.config, brewSetup(store.config).fields, store.config.brewDefaults ?? {});
    if (w.added.length) { store.saveLayout({ elements: w.elements, graphics: w.graphics }); broadcast('config', {}); }
    // Start Brew Day / Stop (all off) / New Brew Day of the panel, made again for the Brew Day just built (one the brewer changed is kept)
    if (panel) {
      const alarms = (store.config.elements ?? []).filter(e => e.workspace === bTab && e.type === 'alarm').map(e => e.name);
      for (const { name, text } of panelProcesses(panel, out.map(x => x.name), alarms)) {
        if (!mayWrite(engine, name) || engine.running.has(name)) continue;
        if (engine.exists(name) && engine.read(name) !== text) engine.backup(name);
        engine.write(name, text); w.added.push(name);
      }
      store.writeConfig();
    }
    return ok(res, { built: out.map(x => x.name), removed: gone, widgets: w.added });
  }
  if (p === '/ui/brewprocess/start' && m === 'POST') {
    const first = brewNames(brewSetup(store.config))[0];
    if (!first || !engine.exists(first)) return fail(res, 400, 'Build the Brew Day first (☰ Menu > Brew Process)');
    engine.start(first, me.name || 'user'); return ok(res);
  }
  // Simulation mode: everyone sees it, admins change it
  // ☰ Menu > Default settings > Boil temperature: the airport's ICAO code, Elevation and a typed pressure. Everyone sees it, Admins change it.
  // ☰ Menu > Probe Calibration (Rule 6.61): start the Process Probe_Calibrate for one probe, or put its old correction back (Admins)
  if (p === '/ui/probecal/start' && m === 'POST') { try { const b = await jsonBody(req), r = engine.startCalibration(b.probe, me.name || 'user'); return r?.ok === false ? fail(res, 400, r.msg) : ok(res, { process: 'Probe_Calibrate' }); } catch (e) { return fail(res, 400, e.message); } }
  if (p === '/ui/probecal/undo' && m === 'POST') { try { return ok(res, engine.undoCalibration((await jsonBody(req)).probe)); } catch (e) { return fail(res, 400, e.message); } }
  if (p === '/ui/boiltemp' && m === 'GET') return ok(res, boil.status());
  if (p === '/ui/boiltemp' && m === 'PUT') { try { return ok(res, await boil.save(await jsonBody(req))); } catch (e) { return fail(res, 400, e.message); } }
  if (p === '/ui/boiltemp/test' && m === 'POST') return ok(res, await boil.refresh());      // Test: fetch the report now
  if (p === '/ui/sim' && m === 'GET') return ok(res, { ...sim.status(), upcoming: sim.upcoming() });
  if (p === '/ui/sim' && m === 'PUT') { sim.save(await jsonBody(req)); broadcast('config', {}); return ok(res, sim.status()); }
  const tl = /^\/ui\/sim\/timeline\/([^/]+)$/.exec(p);
  if (tl && m === 'GET') { if (!engine.exists(tl[1])) return fail(res, 404, 'No process ' + tl[1]); return ok(res, timeline(engine, tl[1])); }
  if (p === '/ui/sim/skip' && m === 'POST') {
    const b = await jsonBody(req);
    if (b.next) return ok(res, { ok: true, ...sim.skipToNext() });
    return ok(res, { ok: true, skipped: sim.skip(Number(b.seconds) * 1000) });
  }
  // the Voice key (Rule 6.64): POST makes a new one (the old one stops working at once, for a lost phone)
  if (p === '/ui/voicekey' && m === 'POST') { store.config.voiceKey = 'v' + crypto.randomBytes(12).toString('hex'); store.writeConfig(); engine.print('system', 'A new Voice key was made: the old one no longer works'); return ok(res, { ok: true, voiceKey: store.config.voiceKey }); }
  if (p === '/ui/mqtt' && m === 'GET') return ok(res, mqttView());
  if (p === '/ui/mqtt' && m === 'PUT') {
    const body = await jsonBody(req), old = store.config.mqtt ?? {};
    const c = {
      enabled: !!body.enabled, host: String(body.host ?? '').trim(), port: Number(body.port) || (body.tls ? 8883 : 1883), tls: !!body.tls,
      // How is the MQTT Broker connected (Rule 6.14): Home network = plain, Cloud = always TLS
      ...(body.where === 'home' || body.where === 'cloud' ? { where: body.where, ...(body.where === 'home' && ['brain', 'ha', 'other'].includes(body.homeAt) ? { homeAt: body.homeAt, ...(body.homeAt === 'brain' ? { host: 'localhost' } : {}) } : {}), tls: body.where === 'cloud', port: Number(body.port) || (body.where === 'cloud' ? 8883 : 1883) } : {}),
      username: String(body.username ?? '').trim(), password: body.password === undefined ? (old.password ?? '') : seal(DATA, String(body.password)),
      baseTopic: String(body.baseTopic ?? 'brewpanel').trim() || 'brewpanel',
      homeAssistant: { enabled: body.homeAssistant?.enabled !== false, prefix: String(body.homeAssistant?.prefix ?? 'homeassistant').trim() || 'homeassistant' },
      scripts: Array.isArray(body.scripts) ? body.scripts.map(String) : (old.scripts ?? []),
      items: cleanItems(store, body.items && typeof body.items === 'object' ? body.items : (old.items ?? {})),
      // Home Assistant on a Pi, Pi Auto Shutdown and its power relay (Rule 6.42): only on brew days, switched by the Brew Day
      ...(body.haPi ? { haPi: true, ...(body.haAutoShutdown ? { haAutoShutdown: true } : {}), ...(body.haRelay ? { haRelay: String(body.haRelay) } : {}) } : {}),
    };
    store.config.mqtt = c; store.writeConfig(); mqtt.restart(); broadcast('config', {});
    return ok(res, mqttView());
  }
  if (p === '/ui/import/beerxml' && m === 'POST') return ok(res, { ok: true, ...importBeerXml(await readBody(req), store, store.config.beerxml) });
  // Config Editor (admin only, see needRole)
  // The Config Editor never shows the hidden keys; on Save each item gets its key back by its name (lib/keys.js)
  // no copy on opening: one is made before every save or restore (Rule 9.17)
  if (p === '/ui/config/open' && m === 'POST') return ok(res, { ok: true, text: stripKeysText(fs.readFileSync(CONFIG, 'utf8')), file: path.relative(ROOT, CONFIG) });
  if (p === '/ui/config/check' && m === 'POST') return ok(res, { ok: true, problem: checkConfigText(await readBody(req, 16 * 1024 * 1024), DATA) });
  if (p === '/ui/config' && m === 'PUT') {
    let text = await readBody(req, 16 * 1024 * 1024);
    try { const problem = checkConfigText(text, DATA); if (problem) return ok(res, { ok: false, problem }); } catch { /* applyConfigText says what is wrong */ }
    try { text = JSON.stringify(keepKeysByName(dropKeys(JSON.parse(text)), store.config), null, 2); } catch { /* not JSON: applyConfigText says so */ }
    try { const r = applyConfigText(text, { store, engine, hw, pictures, dataDir: DATA }); lockMqttPassword(); return ok(res, { ok: true, ...r }); }
    catch (e) { if (e.problem) return ok(res, { ok: false, problem: e.problem }); throw e; }
  }
  if (p === '/ui/config/backups' && m === 'GET') return ok(res, listBackups(store));
  const cb = /^\/ui\/config\/backups\/([^/]+?)(\/restore)?$/.exec(p);
  if (cb && m === 'GET' && !cb[2]) return ok(res, stripKeysText(readBackup(store, cb[1])));
  if (cb && m === 'POST' && cb[2]) {
    const r = applyConfigText(readBackup(store, cb[1]), { store, engine, hw, pictures, dataDir: DATA }); lockMqttPassword();
    return ok(res, { ok: true, ...r, text: stripKeysText(fs.readFileSync(CONFIG, 'utf8')) });
  }
  if (p === '/ui/samples' && m === 'GET') return ok(res, listSamples(SAMPLES));
  // the Processes a sample would write over (lib/samples.js sampleOverwrites): asked before it is loaded
  const smo = /^\/ui\/samples\/([\w-]+)\/overwrites$/.exec(p);
  if (smo && m === 'GET') return ok(res, { names: sampleOverwrites(SAMPLES, smo[1], engine) });
  const smp = /^\/ui\/samples\/([\w-]+)\/load$/.exec(p);
  if (smp && m === 'POST') {
    const meta = listSamples(SAMPLES).find(x => x.id === smp[1]); if (!meta) return fail(res, 404, 'No such sample');
    // a sample comes in as a new Schema; the pick on the very first start fills (and names) the one you have.
    // Clone a Schema can name it (Fritz, 2026-10-28: the 1, 2 and 3 vessel samples clone to a User Schema like any other)
    const b = await jsonBody(req).catch(() => ({})), want = String(b?.name ?? '').trim();
    if (want && schemas.list().some(x => x.name.toLowerCase() === want.toLowerCase())) return fail(res, 400, `There is already a Schema called "${want}"`);
    const sname = want || meta.name;
    if (!store.config.chooseSample) { hw.allOff?.(); schemas.startNew(sname); } else if (store.config.schema) store.config.schema.name = schemas.freeName(sname);
    // its Interfaces are all simulated, and the whole panel goes to Simulator mode too, as for a new empty Schema (Rule 10.5)
    const wasSim = sim.cfg.on;
    if (!wasSim) sim.save({ on: true });
    const loaded = loadSample(SAMPLES, smp[1], { store, engine, hw }); catchUpNewBrewDay();
    return ok(res, { ...loaded, schema: store.config.schema, wasSim });
  }

  // Schemas: everyone sees the list, admins load, add, rename and delete
  const schemaView = () => ({ active: store.config.schema, list: schemas.list() });
  if (p === '/ui/schemas' && m === 'GET') return ok(res, schemaView());
  // Schema Templates (templates/schema, Rule 16.6): the questions' starting points, and the real Interfaces they can use
  if (p === '/ui/schematemplates' && m === 'GET') {
    const dir = path.join(ROOT, 'templates', 'schema');
    const list = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => { try { return { name: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }; } catch { return null; } }).filter(Boolean) : [];
    return ok(res, { templates: list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99)), interfaces: schemas.realInterfaces() });
  }
  if (p === '/ui/schemas' && m === 'POST') {
    const b = await jsonBody(req);
    const real = b.iface ? schemas.realInterfaces().find(d => d.name === b.iface) : null;
    if (b.iface && !real) return fail(res, 400, `There is no Interface called "${b.iface}"`);
    if (b.fromProfile) { schemas.fromProfile(b.name, String(b.fromProfile)); return ok(res, { ...schemaView(), fromProfile: true }); }   // Rule 19.6 #2
    schemas.create(b.name, { empty: !!b.empty });
    if (real) schemas.useInterface(real);
    // Wiring Table Save as a new Schema (Rule 6.45): the copy is your own Schema, no longer the sample's (Rule 10.6), so it can be saved over
    if (b.own && store.config.sample) { delete store.config.sample; store.writeConfig(); }
    // a new empty Schema has no Interface (OakBarn Brewery, 2026-11-14). A Skynet Schema Template with no real Interface to use
    // brings its own pretend Mega (b.pretend, public/schemabuild.js): then the whole panel goes to Simulator mode (Fritz, 2026-10-27)
    const wasSim = sim.cfg.on, pretend = !real && b.pretend && typeof b.pretend === 'object' ? { name: String(b.pretend.name || 'New_Mega_2560_1'), id: String(b.pretend.id || 'NM'), connection: 'simulator', board: 'mega' } : null;
    if (pretend) { store.config.devices = [pretend]; store.writeConfig(); if (!wasSim) sim.save({ on: true }); }
    return ok(res, { ...schemaView(), simulator: !!pretend, wasSim, iface: pretend?.name, real: !!real });
  }
  // the Equipment Profile of one Tab of the loaded Schema (b.tab: the Tab's name), and its Default Layout
  if (p === '/ui/schema/profile' && m === 'PUT') { const b = await jsonBody(req); const r = schemas.setProfile(b.tab, b.id || null, { only: b.only }); return ok(res, { ...schemaView(), ...r }); }
  if (p === '/ui/tab/equip' && m === 'PUT') { const b = await jsonBody(req); const eq = schemas.setTabEquip(b.tab, b.equip || {}); broadcast('config', {}); return ok(res, { equip: eq }); }      // a Tab's own Equipment numbers (Rule 2.62)
  if (p === '/ui/tab/lock' && m === 'PUT') { const b = await jsonBody(req); const msg = schemas.lockTab(b.tab, !!b.locked, me?.name || ''); broadcast('config', {}); return ok(res, { ok: true, msg }); }      // 🔒 on a Tab's row (Rule 2.62)
  if (p === '/ui/schema/layout' && m === 'POST') { const b = await jsonBody(req); return ok(res, schemas.layoutAction(b.tab, b.action, b.id)); }
  // Open a Schema file (Fritz, 2026-11-06): the files the BruControl Importer saved in the Brewing folder's Import subfolder,
  // or a .json file sent from this browser. It becomes a new Schema; its Processes are written. A Process you already have is never
  // written over (OakBarn Brewery, 2026-11-13, Rule 9.17): one with the same name but other text comes in as Name_1 (_2 ...), and the
  // imported Schema's Process lines and Process Widgets point to it.
  if (p === '/ui/schemas/importfolder' && m === 'GET') return ok(res, listSchemaFiles(importFolder(ROOT)));
  // Interfaces and Ports from the Importer's file (Rule 6.46): only its Interfaces and the items on their Ports (name, Display Name, type).
  // The file is a Path on the Brain (OakBarn Brewery, 2026-12-12: "The Importer's file should be a Path and C:\Brewing\Import the default
  // directory"): it starts at Import\import.json; the .json files of a typed folder (and its subfolders) are listed to pick from. Admin only.
  if (p === '/ui/schemas/importpath' && m === 'GET') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const def = importFolder(ROOT), dir = url.searchParams.get('dir');
    const folder = dir ? path.resolve(dir.trim()) : def;
    // latestMs: the time of the Importer's newest file (Import\\import.json), so the Panel can tell a new export from one already used (2026-12-21)
    let latestMs = null; try { latestMs = fs.statSync(path.join(def, IMPORT_LATEST)).mtimeMs; } catch { }
    return ok(res, { ...listJsonFiles(folder), defaultFolder: def, latest: path.join(def, IMPORT_LATEST), latestMs, sep: path.sep });
  }
  // the Setup Interview's .brucfg Import Tick Box with no Importer's file yet starts the Importer program (importer.js, Rule 15.4) on this
  // computer (OakBarn Brewery, 2026-12-14, his Brewer Type 3.2 picture: "If checked, launches the Importer program and close this one"; one
  // exception to Rule 11.3). Admin only; never from the Importer's own Build page. It runs in the Background with no window of its own
  // (this Brain has none either, so a window it opened never showed: "did not open another browser window"); the Panel's own browser
  // opens it once it answers. Answers { port } when it is listening (it was already running, or it started within 30 s).
  if (p === '/ui/importer/start' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    if (IMPORT_BUILD || !fs.existsSync(path.join(ROOT, 'importer.js'))) return fail(res, 404, 'The Importer is not on this Brain computer');
    const job = brainJob(ROOT, 'importer');
    if (!await portListening(job.port)) {
      try { fs.mkdirSync(path.dirname(job.log), { recursive: true }); const win = process.platform === 'win32', out = fs.openSync(job.log, 'a'); if (win) fs.closeSync(out);
        const c = spawnInBackground({ args: ['--no-warnings', 'importer.js'], cwd: ROOT, env: { ...process.env, SKYNET_WINDOW: 'none' }, out: win ? 'ignore' : out, log: job.log }); c.on?.('error', () => { }); c.unref?.(); if (!win) fs.closeSync(out); }
      catch (e) { return fail(res, 500, `The Importer did not start: ${e.message}`); }
      const end = Date.now() + 30000; while (Date.now() < end && !await portListening(job.port)) await new Promise(r => setTimeout(r, 500));
      if (!await portListening(job.port)) return fail(res, 500, `The Importer did not start. Its log: ${job.log}`);
    }
    return ok(res, { ok: true, port: job.port });
  }
  if (p === '/ui/schemas/importports' && m === 'GET') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const want = (url.searchParams.get('path') || '').trim();
    if (!want || !/\.json$/i.test(want)) return fail(res, 400, 'Type the Path of a .json file (the Importer saves import.json in the Import folder)');
    const full = path.resolve(want);
    let raw; try { raw = fs.readFileSync(full, 'utf8'); } catch { return fail(res, 404, `There is no file at ${full}`); }
    // its vessels list too (the Importer's count of the vessels it sees), for the Setup Interview's import
    // whole=1: the file's Interfaces and Devices as they are, for 🔨 Save and Build all to build the ones the Interview has no page for
    if (url.searchParams.get('whole') === '1') { try { const obj = JSON.parse(raw.replace(/^\uFEFF/, '')), sc = obj?.schema?.elements ? obj.schema : obj; return ok(res, { schema: { devices: sc?.devices || [], elements: sc?.elements || [] } }); } catch { return fail(res, 400, 'That file is not a Skynet Schema file (it is not JSON).'); } }
    try { const obj = JSON.parse(raw.replace(/^\uFEFF/, '')); const fileVoice = importVoiceOf(obj); const units = ['US', 'Metric'].includes(obj?.connect?.units) ? obj.connect.units : '';      // the Importer's Units (2026-12-26)
      return ok(res, { ...portsFromFile(obj), ...(fileVoice !== null ? { fileVoice } : {}), ...(units ? { units } : {}), vessels: Array.isArray(obj?.vessels) ? obj.vessels : [], ...(typeof obj?.source === 'string' && obj.source ? { source: path.basename(obj.source) } : {}) }); } catch (e) { return fail(res, 400, e instanceof SyntaxError ? 'That file is not a Skynet Schema file (it is not JSON).' : e.message); }
  }
  // the pictures and sounds file beside an Importer's file (<name>_media.json), by its name in the Import folder (file=) or its Path
  // (path=): how many it holds, so the Panel asks once before it puts them in (OakBarn Brewery, 2026-12-16: "a Popup that says media
  // files found, import them for Skynet? ... OK copy them"); POST puts them in the media folder, never over a file that is there
  if ((p === '/ui/schemas/mediabeside' && m === 'GET') || (p === '/ui/schemas/putmedia' && m === 'POST')) {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const fileQ = url.searchParams.get('file'), pathQ = (url.searchParams.get('path') || '').trim();
    if (fileQ && !/^[^\\/:*?"<>|]+\.json$/i.test(fileQ)) return fail(res, 400, 'Pick a .json file from the Import folder');
    if (!fileQ && !/\.json$/i.test(pathQ)) return fail(res, 400, 'Give the Path of a .json file');
    const at = mediaFileName(fileQ ? path.join(importFolder(ROOT), fileQ) : path.resolve(pathQ));
    let mf = null; try { mf = JSON.parse(fs.readFileSync(at, 'utf8').replace(/^\uFEFF/, '')); } catch { /* no Media file beside it */ }
    if (!isMediaFile(mf)) return ok(res, { found: false, pictures: 0, sounds: 0 });
    if (m === 'GET') return ok(res, { found: mf.files.length > 0, pictures: mf.files.filter(f => f.kind === 'picture').length, sounds: mf.files.filter(f => f.kind !== 'picture').length });
    try { return ok(res, { media: putMediaFile(mf) }); } catch (e) { return fail(res, 400, e.message); }
  }
  // Share with other brewers (Rule 10.9): the loaded Schema's own pictures and sounds, to save and send with its file
  if (p === '/ui/schemas/sharemedia' && m === 'GET') return ok(res, { files: ownMedia(store.config, findMedia) });
  if (p === '/ui/schemas/import' && m === 'POST') {
    const pick = url.searchParams.get('file');
    let raw;
    if (pick) {
      if (!/^[^\\/:*?"<>|]+\.json$/i.test(pick)) return fail(res, 400, 'Pick a .json file from the Import folder');
      try { raw = fs.readFileSync(path.join(importFolder(ROOT), pick), 'utf8'); } catch { return fail(res, 404, 'That file is not in the Import folder any more'); }
    } else raw = await readBody(req, 450 * 1024 * 1024);      // a Media file (pictures and sounds) can be big
    let obj;
    try { obj = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { return fail(res, 400, 'That file is not a Skynet Schema file (it is not JSON).'); }
    raw = null;
    // a Media file from the Importer (lib/importmedia.js): its pictures and sounds go in the media folder, never over a file that is there
    const putMedia = putMediaFile;
    if (isMediaFile(obj)) {
      try { return ok(res, { media: putMedia(obj) }); } catch (e) { return fail(res, 400, e.message); }
    }
    takeImportVoice(obj);      // the Importer's Use Voice Commands answer (Rule 6.18)
    let got;
    try { got = readSchemaFile(dropKeys(obj)); } catch (e) { return fail(res, 400, e.message); }
    const procs = { written: [], renamed: [], same: [], failed: [] };
    const moved = new Map(), taken = new Set([...engine.names(), ...got.processes.map(x => x.name)].map(n => n.toLowerCase()));
    for (const { name, text } of got.processes) {
      if (!engine.exists(name) || engine.read(name) === text) continue;
      let i = 1; while (taken.has(`${name}_${i}`.toLowerCase())) i++;
      moved.set(name, `${name}_${i}`); taken.add(`${name}_${i}`.toLowerCase());
    }
    for (const [a, b] of moved) { followProcessRename(got.schema.elements, a, b); followProcessRename(got.schema.graphics, a, b); followProcessRenameLed(got.schema.elements, a, b); }
    const made = schemas.addFromFile(got.schema, { from: pick || got.source || 'a .json file' });
    for (const p of got.processes) {
      const name = moved.get(p.name) ?? p.name, text = moved.size ? renameInProcess(p.text, moved) : p.text;
      try {
        if (engine.exists(name) && engine.read(name) === text) { procs.same.push(name); continue; }
        engine.write(name, text); procs.written.push(name);
        if (moved.has(p.name)) procs.renamed.push(`${p.name} → ${name}`);
      } catch (e) { procs.failed.push(`${name} (${e.message})`); }
    }
    if (procs.written.length) engine.renumber();
    // a Schema file picked from the Import folder brings its Media file (beside it, <name>_media.json) with it
    let media = null;
    // media=0: the brewer said No on the "Pictures and sounds found" pop-up
    if (pick && url.searchParams.get('media') !== '0') { try { const mf = JSON.parse(fs.readFileSync(path.join(importFolder(ROOT), mediaFileName(pick)), 'utf8')); if (isMediaFile(mf)) media = putMedia(mf); } catch { /* no Media file beside it */ } }
    if (url.searchParams.get('load') === '1') schemas.load(made.id);
    return ok(res, { ...schemaView(), made, processes: procs, media, draft: got.draft, warnings: got.warnings.slice(0, 200), warningCount: got.warnings.length });
  }
  // the brewer's BruControl Graphs from the Importer's file the Setup Interview opened (PR 965 test run, new item 10; public/importgraphs.js):
  // each Graph and the Interface and Port of the items it draws. No file opened by the Interview: none
  // the Importer's file the Setup Interview opened: kept as its bare name when it was picked from the Import folder (import.json), so it is
  // found there, not beside the Brain's program (PR 965 test run, item 10: the Graphs Tab was never made from it)
  const importFilePath = want => path.isAbsolute(want) ? want : fs.existsSync(path.join(importFolder(ROOT), want)) ? path.join(importFolder(ROOT), want) : path.resolve(want);
  if (p === '/ui/import/graphs' && m === 'GET') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const want = String(store.config.brewDefaults?.importPorts?.file || '').trim();
    if (!want || !/\.json$/i.test(want)) return ok(res, { graphs: [] });
    try { return ok(res, { graphs: importedGraphs(JSON.parse(fs.readFileSync(importFilePath(want), 'utf8').replace(/^\uFEFF/, ''))) }); }
    catch { return ok(res, { graphs: [] }); }
  }
  // ☰ Menu > Import my Workspaces and Scripts (OakBarn Brewery, 2026-12-18; lib/ownimport.js): the Importer's file the Setup Interview opened
  // (brewDefaults.importPorts.file), or a Path. GET: its Tabs, Scripts and Globals, and the Schemas to start from. POST: a NEW Schema, a
  // copy of the base one with the Tabs and the Scripts (as Processes) added; nothing else is changed. Admin only.
  if (p === '/ui/ownimport' && (m === 'GET' || m === 'POST')) {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const b = m === 'POST' ? await jsonBody(req) : {};
    const want = String((m === 'POST' ? b.path : url.searchParams.get('path')) || store.config.brewDefaults?.importPorts?.file || path.join(importFolder(ROOT), IMPORT_LATEST)).trim();
    if (!/\.json$/i.test(want)) return fail(res, 400, 'Give the Path of the Importer\'s .json file');
    let file; try { file = JSON.parse(fs.readFileSync(importFilePath(want), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { return fail(res, 404, e instanceof SyntaxError ? 'That file is not a Skynet Schema file (it is not JSON).' : `There is no file at ${path.resolve(want)}`); }
    let sum; try { sum = ownImportSummary(file); } catch (e) { return fail(res, 400, e.message); }
    if (m === 'GET') return ok(res, { path: importFilePath(want), ...sum, schemas: schemas.list().map(x => ({ id: x.id, name: x.name, active: x.active })), active: schemas.active?.id ?? null });
    const baseId = String(b.base || schemas.active?.id || '');
    if (!schemas.has(baseId)) return fail(res, 400, 'Pick the Schema to start from');
    const name = String(b.name ?? '').trim() || sum.name;
    const base = dropKeys(schemas.exportSchema(baseId).schema);
    let got; try { got = mergeOwnImport(base, file, { tabs: b.tabs, scripts: b.scripts, globals: b.globals, globalNames: b.globalNames, takenProcesses: engine.names(), source: String(file.source || '').split(/[\\/]/).pop() }); }
    catch (e) { return fail(res, 400, e.message); }
    const made = schemas.addFromFile({ ...got.schema, name, title: name }, { from: path.basename(want) });
    const written = [], failed = [];
    for (const x of got.processes) { try { engine.write(x.name, x.text); written.push(x.name); } catch (e) { failed.push(`${x.name} (${e.message})`); } }
    if (written.length) engine.renumber();
    return ok(res, { ...schemaView(), made, report: got.report, processes: got.processes.map(x => ({ name: x.name, script: x.script, marked: x.marked })), failed });
  }
  // ☰ Menu > 🗑 Clear the import items held for later (OakBarn Brewery, 2026-12-31, spelling fixed: "A METHOD TO CLEAR ALL THE HELD ONES
  // IF THEY ARE NEVER GOING BACK TO BruControl"; Rule 15.5 point 8, lib/heldclear.js). GET: what the Importer's files still hold, with counts,
  // for the warning. POST: takes it out of every one of them and marks this Schema (brewDefaults.bruHeldCleared), so the Menu stops offering
  // Import my Workspaces and Scripts. Devices, Tabs, Processes, the old program's own files and the firmware backups are never touched. Admin only.
  if (p === '/ui/import/held' && (m === 'GET' || m === 'POST')) {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const opened = String(store.config.brewDefaults?.importPorts?.file || '').trim();
    const found = findHeld(importFolder(ROOT), opened ? [importFilePath(opened)] : []);
    if (m === 'GET') return ok(res, { folder: importFolder(ROOT), files: found.map(x => ({ name: x.name, ...x.counts })), totals: heldTotals(found) });
    const got = clearHeld(found);
    store.config.brewDefaults = { ...(store.config.brewDefaults ?? {}), bruHeldCleared: got.when }; store.writeConfig();
    if (got.cleared.length) engine.print('system', `What the import held for later was cleared from ${got.cleared.join(', ')}`);
    return ok(res, { ...got, brewDefaults: store.config.brewDefaults });
  }
  let sc = /^\/ui\/schemas\/([a-z0-9-]+)(?:\/(load|backup|backups|restore|version|export|clone))?$/.exec(p);
  if (sc) {
    if (!schemas.has(sc[1])) return fail(res, 404, 'No such Schema');
    if (sc[2] === 'backup' && m === 'POST') return ok(res, { ok: true, file: schemas.backupSchema(sc[1]) });
    if (sc[2] === 'export' && m === 'GET') return ok(res, dropKeys(schemas.exportSchema(sc[1])));     // the file you keep has no keys: a Schema loaded from it gets new ones
    if (sc[2] === 'backups' && m === 'GET') return ok(res, schemas.listBackups(sc[1]));
    if (sc[2] === 'restore' && m === 'POST') { const b = await jsonBody(req); schemas.restore(sc[1], b.file, { version: !!b.version }); return ok(res, schemaView()); }
    if (sc[2] === 'version' && m === 'POST') { const r = schemas.newVersion(sc[1]); return ok(res, { ...schemaView(), ...r }); }
    if (sc[2] === 'clone' && m === 'POST') { const b = await jsonBody(req); const made = schemas.clone(sc[1], b.name, { load: !!b.load }); return ok(res, { ...schemaView(), made }); }
    if (sc[2] === 'load' && m === 'POST') { schemas.load(sc[1]); return ok(res, schemaView()); }
    if (!sc[2] && m === 'PUT') { const b = await jsonBody(req); schemas.rename(sc[1], b.name, b.about); return ok(res, schemaView()); }
    if (!sc[2] && m === 'DELETE') { schemas.remove(sc[1]); return ok(res, schemaView()); }
  }
  // The Recipe (☰ Menu > Recipe): everyone sees it, brewers (operators) import, change and save it
  if (p === '/ui/recipe' && m === 'GET') {
    const rcNow = currentRecipe() ?? { ...newUserRecipe(store.config.brewDefaults ?? {}, brewProfiles.boil.list()), brewOn: defaultBrewOn(store.config, profiles) };
    const v = recipeOut(recipeView(rcNow, store.config.brewDefaults ?? {}, boilProfileOf(rcNow)));
    for (const a of [...v.schedule.alerts, ...v.schedule.processAlerts]) a.audioFound = alertAudioFound(a);
    return ok(res, { ...v, has: !!currentRecipe(), saved: recipes.list(), alerts: hopAlerts.status() });
  }
  // a voice file for one hop alert, made on a text to voice web site and put here: media/Audio/Hops/<name>
  if (p === '/ui/recipe/audio' && m === 'PUT') {
    const name = url.searchParams.get('name') ?? '';
    if (!/^[\w.-]+\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name)) return fail(res, 400, 'A voice file must be .mp3, .wav, .ogg, .m4a, .aac or .flac');
    try { const r = await mediaFiles.upload(req, 0, 'Audio/Hops', name, true); return ok(res, { ok: true, ...r }); } catch (e) { return fail(res, 400, e.message); }
  }
  if (p === '/ui/recipe' && m === 'PUT') {
    const b = await jsonBody(req), was = currentRecipe();
    b.brewOn = 'brewOnRef' in b ? brewOnFromBrowser(b.brewOnRef, store.config) : was?.brewOn ?? null;
    useRecipe(b); return ok(res, recipeOut(recipeView(currentRecipe(), store.config.brewDefaults ?? {}, boilProfileOf(currentRecipe()))));
  }
  // the Recipe tab opened from a Process's Recipe ask holds that Process until ✔ Done on Recipe Steps (Rule 17.27, 2026-12-18)
  if (p === '/ui/recipe/hold' && m === 'POST') { const b = await jsonBody(req); return ok(res, { held: engine.recipeHold(b.process, true) }); }
  // the clock (Rule 16.20): a screen gives its time; more than 2 minutes from Skynet's, its pop-up asks Use this computer's time?
  if (p === '/ui/clock' && m === 'POST') {
    const b = await jsonBody(req).catch(() => ({})), sky = engine.skyNow(), fer = (store.config.graphics ?? []).some(g => g.fermBatch);
    return ok(res, { brain: sky, apart: fer && clockApart(b?.now, sky), suspect: engine.fermClock.suspect || '' });
  }
  if (p === '/ui/clock/use' && m === 'POST') {
    const b = await jsonBody(req).catch(() => ({})), at = +b?.now;
    if (!Number.isFinite(at)) return fail(res, 400, 'No time was given');
    engine.fermClock.offset = Math.round(at - (engine.skyNow() - engine.fermClock.offset)); writeOffset(DATA, engine.fermClock.offset);
    engine.fermClockOk();
    engine.print('system', `Skynet's clock now follows a screen's time: ${new Date(engine.skyNow()).toLocaleString()} (the computer's own clock is not changed)`);
    return ok(res, { brain: engine.skyNow() });
  }
  if (p === '/ui/recipe/done' && m === 'POST') { const b = await jsonBody(req); return ok(res, { done: engine.recipeHold(b.process, false) }); }
  // NEW (Rule 17.11): the Level picked comes with it (the NEW box or the No Recipe Found pop-up, Rule 16.14)
  if (p === '/ui/recipe/new' && m === 'POST') {
    const b = await jsonBody(req).catch(() => ({})), r = newUserRecipe(store.config.brewDefaults ?? {}, brewProfiles.boil.list()), L = RECIPE_LEVELS.find(x => x.level === +b?.level);
    if (L) { r.level = L.level; r.type = L.type; }
    // A Can Kit starts with No Boil (OakBarn Brewery, 2026-11-25: "The Boil time can be different for each kit and I did not even realize
    // the one I got was a No Boil one"): Boil Minutes 0, no Boil Profile; the brewer types the kit's own boil time (Rule 17.11).
    if (r.level === 1) { r.boilTime = 0; r.boilProfile = ''; }
    // a No Boil Kit brewer (OakBarn Brewery, 2027-01-01: "add No Boil Kit"): a Level 1 Recipe starts with No Boil ticked; the No Recipe
    // Found pick says which kind (noBoil), any other NEW goes by the Brewer Type on Default settings
    if (r.level === 1 && (b?.noBoil === true || (b?.noBoil == null && store.config.brewDefaults?.brewerType === 'noboilkit'))) r.noBoil = true;
    useRecipe(r, true); return ok(res);
  }
  if (p === '/ui/recipe/import' && m === 'POST') {
    const got = readRecipeFile(await readBody(req, 32 * 1024 * 1024, true), url.searchParams.get('file') ?? '', url.searchParams.get('pick') ?? undefined);
    useRecipe(got.recipe); return ok(res, { names: got.names, name: got.recipe.name, fileEfficiency: got.recipe.fileEfficiency ?? null });
  }
  if (p === '/ui/recipe/save' && m === 'POST') {
    // mode overwrite: the saved Recipe with this name is replaced (its old copy goes to config/backups/recipes); mode new: saved
    // as "Name #2" (the next free number), and the open Recipe takes that name. No mode: as before (the id given, or a new one).
    const b = await jsonBody(req), rc = currentRecipe() ?? {};
    if (b.mode === 'new') { const nm = recipes.freeName(rc.name); useRecipe({ ...rc, name: nm }); const s = recipes.save(currentRecipe()); return ok(res, { id: s.id, name: nm, saved: recipes.list() }); }
    if (b.mode === 'overwrite') { const same = recipes.byName(rc.name); if (same) recipes.backup(same.id); const s = recipes.save(rc, same?.id); return ok(res, { id: s.id, name: s.name, saved: recipes.list() }); }
    // mode dated (OakBarn Brewery, 2026-11-25, "No Recipe Found": "Save this recipe which saves the recipe as it has been fixed but the AAU
    // Actual are not sent because they need to be zero if used again. Save can include an Automatic date State in format yyyy:mm:dd;
    // if saved again on same date (n); Put at end of name"): a new saved Recipe "Name 2026:11:25", "Name 2026:11:25 (2)" ... with every
    // hop's Actual AAU at 0. The open Recipe keeps its name and its Actual AAUs.
    if (b.mode === 'dated') { if (!String(rc.name ?? '').trim()) return fail(res, 400, 'Give the Recipe a name first'); const s = recipes.save(datedCopy(rc, recipes, new Date())); return ok(res, { id: s.id, name: s.name, saved: recipes.list() }); }
    const s = recipes.save(rc, b.id || undefined); return ok(res, { id: s.id, saved: recipes.list() });
  }
  // Track the real Efficiency of each brew, by Schema (Rule 17.13; OakBarn Brewery, 2026-11-17: "Average over 10 brews with same schema";
  // "Track by schema"): the Recipe now loaded, its Brew on Tab and that Tab's Equipment Profile, the OG and the volume into the fermentor.
  // The Brew Day and PreBrew steps that would ask these wait in the Process Updates Sandbox (Rule 14.5); until then they are typed in.
  if (p === '/ui/recipe/efficiency' && m === 'POST') {
    const b = await jsonBody(req), rc = currentRecipe(), w = rc && brewOnTab(store.config, rc);
    if (!rc) return fail(res, 400, 'Load or make a Recipe first: the Efficiency is worked out from its grain bill.');
    if (!w?.equip) return fail(res, 400, 'Pick the Recipe\'s Brew on Tab first (a Tab with Equipment numbers).');
    const eff = measuredEfficiency(rc, b.og, b.liters);
    if (eff === null) return fail(res, 400, 'Skynet could not work out an Efficiency: check the OG (like 1.052), the volume into the fermentor, and that the Recipe has grains with their Potential.');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date ?? '') ? b.date : new Date().toISOString().slice(0, 10);
    const rec = { id: newKey(), date, recipe: String(rc.name || '').slice(0, 120), og: +b.og, liters: Math.round(+b.liters * 1000) / 1000, eff, tab: { [KEY]: w[KEY] }, by: me?.name ?? '' };
    store.config.effLog = [...(Array.isArray(store.config.effLog) ? store.config.effLog : []), rec];
    store.writeConfig(); broadcast('config', {});
    return ok(res, { ok: true, eff, average: averageEfficiency(store.config.effLog, w[KEY]) });
  }
  const effDel = /^\/ui\/recipe\/efficiency\/(k[0-9a-f]{16})$/.exec(p);
  if (effDel && m === 'DELETE') {      // a brew typed in wrong: taken out of the list (asked first in the panel)
    const log = Array.isArray(store.config.effLog) ? store.config.effLog : [];
    if (!log.some(x => x.id === effDel[1])) return fail(res, 404, 'That brew is not in the list');
    store.config.effLog = log.filter(x => x.id !== effDel[1]); store.writeConfig(); broadcast('config', {}); return ok(res, { ok: true });
  }
  // The Learned Numbers (Rule 16.24; OakBarn Brewery, 2026-12-24: "a Tab where that can pop up off the Hamburger menu where a Viewer can
  // see (and manually Change) those figures"; then "A. Admins only and a Popup to Nanny Are you sure and explain why not"): an Admin types
  // the number in use (the panel asks Are you sure first). Kept by Schema, by Tab, Boil Off by Boil Profile; the brews' own readings are
  // never changed ("some that are actually measured should not be changed").
  if (p === '/ui/learned' && m === 'POST') {
    const b = await jsonBody(req), cfg = store.config, w = (cfg.workspaces || []).find(x => x[KEY] && refOf(x[KEY]) === b.tab);
    const L = LEARNED[b.key];
    if (!w || !L) return fail(res, 400, 'Pick a Tab and a number first');
    const units = cfg.brewDefaults?.units === 'Metric' ? 'Metric' : 'US', v = learnedStored(L[1], b.value, units);
    if (v === null || v < 0) return fail(res, 400, 'Type a number, 0 or more');
    const bp = b.key === 'boilOff' ? String(b.bp || 'Boil') : '', e = entryOf(cfg, w[KEY], b.key, bp) ?? { hist: [] };
    setEntry(cfg, w[KEY], b.key, { ...e, value: v, hand: true, at: new Date().toISOString(), by: me?.name ?? '' }, bp);
    if (L[2] && w.equip) w.equip[L[2]] = learnedShown(L[1], v, w.equip.units === 'Metric' ? 'Metric' : 'US');
    store.writeConfig(); broadcast('config', {}); return ok(res, { ok: true });
  }
  const brewDel = /^\/ui\/brewlog\/(brew-\d+)$/.exec(p);
  if (brewDel && m === 'DELETE') {      // a brew typed in wrong: taken out of the Brew Reports (its numbers stay learned)
    const log = Array.isArray(store.config.brewLog) ? store.config.brewLog : [];
    if (!log.some(x => x.id === brewDel[1])) return fail(res, 404, 'That brew is not in the list');
    store.config.brewLog = log.filter(x => x.id !== brewDel[1]); if (store.config.brewNow === brewDel[1]) store.config.brewNow = null;
    store.writeConfig(); broadcast('config', {}); return ok(res, { ok: true });
  }
  if (p === '/ui/recipe/alerts' && m === 'POST') {
    const b = await jsonBody(req);
    const text = b.action === 'stop' ? (hopAlerts.stop(), 'Hop alerts stopped') : hopAlerts.start(b.timer || undefined, 'Recipe tab');
    engine.print('system', text); return ok(res, { text, alerts: hopAlerts.status() });
  }
  sc = /^\/ui\/recipes\/([a-z0-9-]+)(?:\/(open))?$/.exec(p);
  if (sc) {
    if (!recipes.has(sc[1])) return fail(res, 404, 'No such saved Recipe');
    if (sc[2] === 'open' && m === 'POST') { useRecipe(recipes.get(sc[1])); return ok(res); }
    if (!sc[2] && m === 'DELETE') { recipes.remove(sc[1]); return ok(res, { saved: recipes.list() }); }
  }
  // Mash, Boil, Water, Tab Background, Valve and Pump Profiles: everyone sees them, admins make and change them
  sc = /^\/ui\/profiles\/(mash|boil|water|tab|valve|pump)(?:\/([a-z0-9-]+))?$/.exec(p);
  if (sc) {
    const ps = brewProfiles[sc[1]];
    if (!sc[2] && m === 'GET') return ok(res, ps.list());
    if (!sc[2] && m === 'POST') { const b = await jsonBody(req); const made = ps.create(b.name, { from: b.from, units: b.units }); return ok(res, { made: made.id, list: ps.list() }); }
    if (sc[2] && !ps.has(sc[2])) return fail(res, 404, 'No such profile');
    if (sc[2] && m === 'PUT') { const q = ps.save(sc[2], await jsonBody(req)); return ok(res, { saved: q, list: ps.list() }); }
    if (sc[2] && m === 'DELETE') { ps.remove(sc[2]); return ok(res, { list: ps.list() }); }
  }
  // Vessel and Bundled Fitting Templates: everyone sees them, admins make and change them (Skynet ones only while Skynet builds them)
  if (p === '/ui/templates' && m === 'GET') return ok(res, templates.view());
  sc = /^\/ui\/templates\/(vessel|fitting|device)(?:\/([A-Za-z0-9_-]+))?$/.exec(p);
  if (sc) {
    if (!sc[2] && m === 'POST') { const b = await jsonBody(req); const made = templates.create(sc[1], b.name, { from: b.from, skynet: b.skynet }); return ok(res, { made: made.name, ...templates.view() }); }
    if (sc[2] && m === 'GET') return ok(res, templates.get(sc[1], sc[2]));
    if (sc[2] && m === 'PUT') { const t = templates.save(sc[1], sc[2], await jsonBody(req)); return ok(res, { saved: t, ...templates.view() }); }
    if (sc[2] && m === 'DELETE') { templates.remove(sc[1], sc[2]); return ok(res, templates.view()); }
  }
  // Equipment Profiles: everyone sees them, admins make and change them
  const profileView = () => profiles.list().map(q => ({ ...withVolumes(q), usedBy: schemas.usedBy(q.id), usedOn: schemas.usedOn(q.id) }));
  if (p === '/ui/equipment' && m === 'GET') return ok(res, profileView());
  if (p === '/ui/equipment' && m === 'POST') {
    const b = await jsonBody(req), made = profiles.create(b.name, b.from);
    if (b.assign && b.tab) schemas.saveTabAsProfile(b.tab, made.id);   // 💾 Save this Tab as a new Equipment Profile (Tab to Profile only, Rule 2.62)
    return ok(res, { made: made.id, list: profileView() });
  }
  // the profile's whole drawing and hardware, for 📋 Paste onto a Tab (Rule 19.6 #2); no hidden key goes with it (a paste gets its own)
  sc = /^\/ui\/equipment\/([a-z0-9-]+)\/hardware$/.exec(p);
  if (sc && m === 'GET') {
    if (!profiles.has(sc[1])) return fail(res, 404, 'No such Equipment Profile');
    const q = profiles.get(sc[1]);
    return ok(res, dropKeys({ graphics: q.graphics || [], hardware: q.hardware || null }));
  }
  sc = /^\/ui\/equipment\/([a-z0-9-]+)(\/lock)?$/.exec(p);
  if (sc) {
    if (!profiles.has(sc[1])) return fail(res, 404, 'No such Equipment Profile');
    if (sc[2] && m === 'PUT') {
      const on = !!(await jsonBody(req)).locked;
      schemas.lockProfile(sc[1], on, me.name);
      return ok(res, { list: profileView() });
    }
    if (sc[2]) return fail(res, 405, 'Use PUT');
    if (m === 'GET') return ok(res, withVolumes(profiles.get(sc[1])));
    if (m === 'PUT') { const q = profiles.save(sc[1], await jsonBody(req)); broadcast('config', {}); return ok(res, { saved: withVolumes(q), list: profileView() }); }
    if (m === 'DELETE') {
      const q = profiles.get(sc[1]); if (q.locked) return fail(res, 409, lockedMsgFor(q));
      schemas.dropProfile(sc[1], q.graphics || []); profiles.remove(sc[1]); return ok(res, { list: profileView() });
    }
  }
  if (p === '/ui/ports' && m === 'GET') return ok(res, { ...(await hw.listPorts()), platform: process.platform });      // win32: a USB Port is COM and its number
  // Load firmware (Rule 6.34, Help 260): the Skynet ESP32 firmware onto a board on this Brain's USB, then its board kind and WiFi
  if (p === '/ui/firmware' && m === 'GET') {
    let version = ''; try { version = firmwareFiles().version; } catch { /* no firmware files */ }
    const versions = Object.fromEntries(LOADABLE.map(b => [b, versionOf(b)]));      // each board's firmware (Rule 6.54); '' = its files are missing
    let loader = true; try { await import('esptool-js'); } catch { loader = false; }
    let ports; try { ports = await hw.listPorts(); } catch (e) { ports = { installed: true, ports: [], note: String(e.message || e) }; }      // a Brain that can't list its USB Ports: none found
    return ok(res, { ...ports, platform: process.platform, version, versions, loader, job: fwJob && { ...fwJob, lines: fwJob.lines.slice(-200) } });
  }
  // the two-step load: ▶ Start the load (the board is in its bootloader) or Stop before anything is written
  if (p === '/ui/firmware/start' && m === 'POST') {
    if (!fwJob?.running || !fwJob.waiting) return fail(res, 409, 'Nothing is waiting to start.');
    if (!fwJob.start?.()) return fail(res, 409, 'The board is not in its bootloader yet. Double-press the small RESET button on the board: Skynet finds it by itself.');
    return ok(res);
  }
  if (p === '/ui/firmware/stop' && m === 'POST') {
    if (!fwJob?.running || !fwJob.waiting) return fail(res, 409, 'Only a load that has not started writing can be stopped.');
    fwJob.cancel?.(); return ok(res);
  }
  // the one Interface ⚡ Load firmware is for (Rule 6.34; OakBarn Brewery, 2027-01-01: "When Ticked, it is the one to get the firmware"):
  // one at most, '' = none. Kept in the Schema, nothing restarts.
  if (p === '/ui/firmware/pick' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can load firmware');
    const name = String((await jsonBody(req)).name ?? '');
    if (name && !(store.config.devices ?? []).some(d => d.name === name)) return fail(res, 404, `No Interface named ${name}`);
    if (name) store.config.fwNext = name; else delete store.config.fwNext;
    store.writeConfig(); broadcast('config', {});
    return ok(res, { fwNext: name });
  }
  // 🔌 Use it for an Interface I already have…: that Interface now has the board just loaded, so its Latest firmware tick follows the load
  // (the version is the Brain's own record of the last load, never a number sent by the page)
  if (p === '/ui/firmware/loaded' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can load firmware');
    const name = String((await jsonBody(req)).name ?? ''), dev = (store.config.devices ?? []).find(d => d.name === name);
    if (!dev) return fail(res, 404, `No Interface named ${name}`);
    const r = fwJob && !fwJob.running && fwJob.result;
    if (!r?.version || fwJob.board !== dev.board) return fail(res, 409, 'No finished load for this board.');
    store.config.fwLoaded = { ...(store.config.fwLoaded ?? {}), [name]: { version: r.version, at: new Date().toISOString() } };
    if (store.config.fwNext === name) delete store.config.fwNext;
    store.writeConfig(); broadcast('config', {});
    return ok(res);
  }
  if (p === '/ui/firmware/load' && m === 'POST') {
    if (fwJob?.running) return fail(res, 409, 'A board is being loaded now. Wait for it to finish.');
    const b = await jsonBody(req), portPath = String(b.port ?? '').trim(), board = canLoad(b.board) ? b.board : '';
    if (!board) return fail(res, 400, 'Pick the board');
    if (FW_CHIPS[board] || board === 'esp8266') { try { await import('esptool-js'); } catch { return fail(res, 500, 'The ESP32 loader is not installed on this Brain. Run the Skynet Setup again (it gets it from the internet).'); } }
    if (!portPath) return fail(res, 400, 'Pick the USB Port the board is plugged into');
    if (ethIpFor(board, b.ethIp) && !/^(DHCP|\d{1,3}(\.\d{1,3}){3})$/i.test(ethIpFor(board, b.ethIp))) return fail(res, 400, 'The Fixed Ethernet address is four numbers with dots, like 192.168.1.60');
    // an Interface On on that USB Port: Skynet turns it Off for the load and On again after, also when the load fails (OakBarn Brewery,
    // 2027-01-01, his red stop "Turn Grand Central Valves M4 Off on the Devices page first"). In simulation mode the Brain never opens a
    // real board, so its USB Port is free already. A real board with a Process running: stop, say so.
    const use = portUse({ devices: store.config.devices ?? [], portPath, live: n => hw.devices.get(n), running: engine.list().filter(x => x.state === 'running').map(x => x.name) });
    if (use.refuse) return fail(res, 409, use.refuse);
    const sp = await loadSerial();
    if (!sp) return fail(res, 500, 'USB support is not installed on this Brain. Run the Skynet Setup again (it gets it from the internet).');
    const offName = use.off, usedBy = offName && store.config.devices.find(d => d.name === offName);
    if (offName) { usedBy.enabled = false; usedBy.fwOff = true; store.writeConfig(); hw.restart(); broadcast('config', {}); await new Promise(r => setTimeout(r, 1500)); }      // the USB Port is let go
    const info = (await listSerial(sp.SerialPort)).find(x => x.path === portPath);
    const wifi = String(b.ssid ?? '').trim() ? { ssid: String(b.ssid), password: String(b.password ?? ''), fixed: String(b.fixed ?? '').trim() } : null;
    // the Interface it is for, when its board matches: the one the dialog named, else the one of this board on this USB Port (2027-01-01: his
    // Mega loaded with no Load next tick showed Latest firmware "Not known yet")
    const sameBoard = (store.config.devices ?? []).filter(d => d.board === board);
    const iface = sameBoard.find(d => d.name === String(b.iface ?? ''))?.name ?? sameBoard.find(d => d.connection === 'serial' && String(d.port ?? '').toLowerCase() === portPath.toLowerCase())?.name ?? '';
    fwJob = { running: true, port: portPath, board, percent: 0, lines: [], result: null, error: '', by: me?.name ?? '', started: new Date().toISOString(), iface };
    if (offName) fwJob.lines.push(`${new Date().toLocaleTimeString('en-GB', { hour12: false })} Interface ${offName} is Off while the firmware loads. It is turned On again at the end.`);
    else if (use.sim) fwJob.lines.push(`${new Date().toLocaleTimeString('en-GB', { hour12: false })} Simulation mode: the Brain is not using the real board of Interface ${use.sim}, so its USB Port is free.`);
    // every step with its time, so one picture of the pop-up shows where a load stops (2026-12-31)
    const clock = () => new Date().toLocaleTimeString('en-GB', { hour12: false });
    const job = fwJob;
    console.log(`Load firmware: ${board} on ${portPath} (by ${job.by})`);
    // the two-step load on a board that shows up as a USB drive (Grand Central, Feather M0): into its bootloader, then ▶ Start the load
    const say = (t, pc = null) => { if (!job.running) return; if (t) { job.lines.push(`${clock()} ${t}`); console.log(`Load firmware: ${t}`); } if (pc != null) job.percent = pc; };
    const LIGHT = board === 'grandCentral' ? ' The larger light near the RESET button turns solid green, and the small red light fades in and out.' : ' Its red light fades in and out.';      // a hint only: Skynet looks for itself (2027-01-01)
    const ready = BOARD_FW[board]?.loader !== 'samba' ? null : (find, first) => new Promise((res, rej) => {
      job.waiting = true; job.bootPort = first;
      say(first ? `The board is in its bootloader on ${first}. If a program asks to scan the new drive, answer No. Then press ▶ Start the load.`
        : `Skynet could not put the board into its bootloader. Double-press the small RESET button on the board.${LIGHT} Skynet finds it by itself.`);
      const until = Date.now() + 15 * 60000;
      const look = setInterval(async () => {
        if (!job.waiting) return clearInterval(look);
        if (Date.now() > until) { job.cancel?.('Nothing was written: ▶ Start the load was not pressed within 15 minutes. Press ⚡ Load again when you are ready.'); return; }
        const now = await find().catch(() => '');
        if (!job.waiting || now === job.bootPort) return;
        job.bootPort = now;
        say(now ? `The board is in its bootloader on ${now}. If a program asks to scan the new drive, answer No. Then press ▶ Start the load.` : `The board left its bootloader. Double-press the small RESET button on the board.${LIGHT}`);
      }, 1000);
      job.start = () => { if (!job.waiting || !job.bootPort) return false; clearInterval(look); job.waiting = false; job.start = job.cancel = null; say(`▶ Start the load on ${job.bootPort}`); res(job.bootPort); return true; };
      job.cancel = (why = 'Stopped before anything was written.') => { clearInterval(look); job.waiting = false; job.start = job.cancel = null; rej(new Error(why)); };
    });
    guardLoad(loadBoard({ SerialPort: sp.SerialPort, portPath, portInfo: info, board, wifi, ethIp: ethIpFor(board, b.ethIp), ready,
      progress: (t, pc) => { if (!job.running) return; if (t) { job.lines.push(`${clock()} ${t}`); console.log(`Load firmware: ${t}`); } if (pc != null) job.percent = pc; } }), job)      // a load always ends (2026-12-31)
      .then(r => {
        job.result = r; job.percent = 100; job.lines.push(`${clock()} Done.`);
        // the Latest firmware tick until the board answers itself; the Load next tick is done with
        if (iface) { store.config.fwLoaded = { ...(store.config.fwLoaded ?? {}), [iface]: { version: r.version, at: new Date().toISOString() } }; if (store.config.fwNext === iface) delete store.config.fwNext; store.writeConfig(); broadcast('config', {}); }
      })
      .catch(e => { job.error = String(e?.message || e); job.lines.push(`${clock()} Stopped: ${job.error}`); console.error('Load firmware: ' + job.error); })
      .finally(() => {
        job.running = false;
        const d = offName && (store.config.devices ?? []).find(x => x.name === offName);
        if (d?.fwOff) { delete d.fwOff; delete d.enabled; store.writeConfig(); hw.restart(); broadcast('config', {}); job.lines.push(`${clock()} Interface ${offName} is On again.`); }
      });
    return ok(res, { started: true });
  }
  // Switch every board to the Skynet firmware, all or none (Rule 6.52, Help 261; lib/fwswitch.js): the check, the settings to write down,
  // then one board at a time: try a backup, the user picks when it fails, load, the Interface follows
  if (p === '/ui/fwswitch' && m === 'GET') {
    const live = Object.fromEntries(hw.list().map(d => [d.name, d.info]));
    const rows = switchRows(store.config.devices ?? [], store.config.fwSwitch?.done ?? [], live);
    let loader = true; try { await import('esptool-js'); } catch { loader = false; }
    let ports; try { ports = await hw.listPorts(); } catch (e) { ports = { installed: true, ports: [], note: String(e.message || e) }; }
    return ok(res, { ...ports, platform: process.platform, loader, rows, check: switchCheck(rows), settings: settingsRows(store.config.devices ?? []),
      backups: listFwBackups(DATA), job: swJob && { ...swJob, lines: swJob.lines.slice(-200), answer: undefined } });
  }
  if (p === '/ui/fwswitch/settings.txt' && m === 'GET') {
    const now = new Date();
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${settingsFileName(now)}"` });
    return res.end(settingsText(settingsRows(store.config.devices ?? []), now));
  }
  if (p === '/ui/fwswitch/answer' && m === 'POST') {      // a backup that did not work: load anyway (go) or stop
    const b = await jsonBody(req);
    if (!swJob?.ask || !swJob.answer) return fail(res, 409, 'Nothing is waiting for an answer.');
    const a = swJob.answer; swJob.ask = ''; swJob.answer = null; a(!!b.go);
    return ok(res);
  }
  if (p === '/ui/fwswitch/board' && m === 'POST') {
    if (swJob?.running || fwJob?.running) return fail(res, 409, 'A board is being loaded now. Wait for it to finish.');
    const b = await jsonBody(req), name = String(b.name ?? ''), portPath = String(b.port ?? '').trim();
    const live = Object.fromEntries(hw.list().map(d => [d.name, d.info]));
    const rows = switchRows(store.config.devices ?? [], store.config.fwSwitch?.done ?? [], live), chk = switchCheck(rows);
    if (!chk.canStart) return fail(res, 409, chk.why);
    const row = rows.find(r => r.name === name);
    if (!row || row.state !== 'ready') return fail(res, 400, row ? `${name}: ${row.why}` : 'Pick a board to switch');
    if (!portPath) return fail(res, 400, 'Pick the USB Port the board is plugged into');
    const run = engine.list().filter(x => x.state === 'running').map(x => x.name);
    if (run.length) return fail(res, 409, `Stop every Process first (running now: ${run.join(', ')}). A board can't be switched while a Process runs.`);
    const other = (store.config.devices ?? []).find(d => d.name !== name && d.connection === 'serial' && d.enabled !== false && String(d.port ?? '').toLowerCase() === portPath.toLowerCase());
    if (other) return fail(res, 409, `That USB Port is used by Interface ${other.name}. Plug ${name} into its own USB Port.`);
    const sp = await loadSerial();
    if (!sp) return fail(res, 500, 'USB support is not installed on this Brain. Run the Skynet Setup again (it gets it from the internet).');
    const dev = store.config.devices.find(d => d.name === name);
    // the board's link is turned off while it is switched, so the Brain does not hold its USB Port or send it lines
    const wasEnabled = dev.enabled !== false; dev.enabled = false; store.writeConfig(); hw.restart();
    const info = (await sp.SerialPort.list().catch(() => [])).find(x => x.path === portPath);
    const wifi = String(b.ssid ?? '').trim() ? { ssid: String(b.ssid), password: String(b.password ?? ''), fixed: String(b.fixed ?? '').trim() } : null;
    swJob = { running: true, name, port: portPath, board: dev.board, step: 'backup', percent: 0, lines: [], result: null, error: '', ask: '', answer: null, backupDir: '', backupError: '', by: me?.name ?? '' };
    const job = swJob;
    console.log(`Switch to the Skynet firmware: ${name} (${dev.board}) on ${portPath} (by ${job.by})`);
    switchBoard({ dev, dataDir: DATA, doBackup: b.backup !== false, backup: backupBoard, load: loadBoard,
      SerialPort: sp.SerialPort, portPath, portInfo: info, wifi, ethIp: ethIpFor(dev.board, b.ethIp),
      askGoOn: why => new Promise(res2 => { job.step = 'ask'; job.ask = why; job.answer = go => { job.step = go ? 'load' : 'stopped'; res2(go); }; }),
      progress: (t, pc) => { if (t) { job.lines.push(t); if (/^Loading the Skynet firmware/.test(t)) job.step = 'load'; } if (pc != null) job.percent = pc; } })
      .then(r => {
        job.backupDir = r.backupDir ? path.basename(r.backupDir) : ''; job.backupError = r.backupError;
        if (r.stopped) { job.lines.push('Stopped: nothing was written to the board.'); return; }
        job.result = r.result; job.percent = 100; job.step = 'done'; job.lines.push('Done.');
        const i = store.config.devices.findIndex(d => d.name === name);
        if (i >= 0) store.config.devices[i] = afterSwitch(store.config.devices[i], r.result, portPath);
        const fs2 = store.config.fwSwitch ?? { done: [] };
        store.config.fwSwitch = { ...fs2, done: [...new Set([...(fs2.done ?? []), name])] };
      })
      .catch(e => { job.error = String(e?.message || e); job.step = 'failed'; job.lines.push('Stopped: ' + job.error); console.error(`Switch to the Skynet firmware: ${name}: ${job.error}`); })
      .finally(() => {
        job.running = false; job.ask = ''; job.answer = null;
        // a board that had gone back to its old firmware (its link off) is turned on again once it has the Skynet firmware
        const d = store.config.devices.find(x => x.name === name); if (d && (wasEnabled || (d.fwBack && job.step === 'done'))) delete d.enabled;
        if (d && job.step === 'done') delete d.fwBack;
        store.writeConfig(); hw.restart(); broadcast('config', {});
      });
    return ok(res, { started: true });
  }
  // Going back: the old firmware put back from the backups, all or none, over USB (Rule 6.52, Help 261; lib/fwswitch.js). The user ticks
  // that every board ran version 46 of the old firmware (Skynet can't tell). Everything is switched off first, the board's link is off
  // while it is written, and stays off after (the old program needs the USB Port).
  if (p === '/ui/fwswitch/back' && m === 'GET') {
    const live = Object.fromEntries(hw.list().map(d => [d.name, d.info]));
    const rows = goBackRows(store.config.devices ?? [], store.config.fwSwitch?.done ?? [], live, listFwBackups(DATA));
    let ports; try { ports = await hw.listPorts(); } catch (e) { ports = { installed: true, ports: [], note: String(e.message || e) }; }
    return ok(res, { ...ports, platform: process.platform, rows, check: goBackCheck(rows), job: swJob && { ...swJob, lines: swJob.lines.slice(-200), answer: undefined } });
  }
  if (p === '/ui/fwswitch/back/board' && m === 'POST') {
    if (swJob?.running || fwJob?.running) return fail(res, 409, 'A board is being loaded now. Wait for it to finish.');
    const b = await jsonBody(req), name = String(b.name ?? ''), portPath = String(b.port ?? '').trim();
    if (b.fw46 !== true) return fail(res, 400, 'Only version 46 of the old firmware is put back. Tick that every board ran version 46 before it was switched.');
    const live = Object.fromEntries(hw.list().map(d => [d.name, d.info]));
    const rows = goBackRows(store.config.devices ?? [], store.config.fwSwitch?.done ?? [], live, listFwBackups(DATA)), chk = goBackCheck(rows);
    if (!chk.canStart) return fail(res, 409, chk.why);
    const row = rows.find(r => r.name === name);
    if (!row || row.state !== 'ready') return fail(res, 400, row ? `${name}: ${row.why}` : 'Pick a board to put back');
    if (!portPath) return fail(res, 400, 'Pick the USB Port the board is plugged into');
    const run = engine.list().filter(x => x.state === 'running').map(x => x.name);
    if (run.length) return fail(res, 409, `Stop every Process first (running now: ${run.join(', ')}). A board can't be written while a Process runs.`);
    const other = (store.config.devices ?? []).find(d => d.name !== name && d.connection === 'serial' && d.enabled !== false && String(d.port ?? '').toLowerCase() === portPath.toLowerCase());
    if (other) return fail(res, 409, `That USB Port is used by Interface ${other.name}. Plug ${name} into its own USB Port.`);
    const sp = await loadSerial();
    if (!sp) return fail(res, 500, 'USB support is not installed on this Brain. Run the Skynet Setup again (it gets it from the internet).');
    const dev = store.config.devices.find(d => d.name === name);
    hw.emergencyOff('fwback');      // heaters first, then pumps, then the rest, valves closed (Rule 6.41), before any link goes
    await new Promise(r => setTimeout(r, 1500));
    const wasEnabled = dev.enabled !== false; dev.enabled = false; store.writeConfig(); hw.restart();
    const info = (await sp.SerialPort.list().catch(() => [])).find(x => x.path === portPath);
    swJob = { running: true, name, port: portPath, board: dev.board, step: 'restore', percent: 0, lines: [], result: null, error: '', ask: '', answer: null, backupDir: row.backup, backupError: '', by: me?.name ?? '' };
    const job = swJob;
    console.log(`Old firmware put back: ${name} (${dev.board}) on ${portPath} from ${row.backup} (by ${job.by})`);
    goBackBoard({ dataDir: DATA, folder: row.backup, restore: restoreBoard, board: dev.board, SerialPort: sp.SerialPort, portPath, portInfo: info,
      progress: (t, pc) => { if (t) job.lines.push(t); if (pc != null) job.percent = pc; } })
      .then(r => {
        job.result = r; job.percent = 100; job.step = 'done'; job.lines.push('Done.');
        const i = store.config.devices.findIndex(d => d.name === name);
        if (i >= 0) store.config.devices[i] = afterGoBack(store.config.devices[i]);
        const fs2 = store.config.fwSwitch ?? { done: [] };
        store.config.fwSwitch = { ...fs2, done: (fs2.done ?? []).filter(x => x !== name) };
      })
      .catch(e => { job.error = String(e?.message || e); job.step = 'failed'; job.lines.push('Stopped: ' + job.error); console.error(`Old firmware put back: ${name}: ${job.error}`); })
      .finally(() => {
        job.running = false;
        const d = store.config.devices.find(x => x.name === name); if (d && wasEnabled && job.step !== 'done') delete d.enabled;      // not put back: as it was
        store.writeConfig(); hw.restart(); broadcast('config', {});
      });
    return ok(res, { started: true });
  }
  // Board Talk (Rule 6.27): the lines to and from a board, sending one, and Pause communications
  if (p === '/ui/boardtalk' && m === 'GET') { try { return ok(res, hw.talkSince(String(url.searchParams.get('name') ?? ''), Number(url.searchParams.get('after')) || 0)); } catch (e) { return fail(res, 400, e.message); } }
  if (p === '/ui/boardwifi' && m === 'POST') {
    const body = await jsonBody(req);
    try { return ok(res, await hw.setWifi(String(body.name ?? ''), body.ssid, String(body.password ?? ''), body.fixed)); } catch (e) { return fail(res, 400, e.message); }
  }
  if (p === '/ui/boardtalk' && m === 'POST') {
    const body = await jsonBody(req);
    try {
      if (typeof body.pause === 'boolean') {
        hw.pause(String(body.name ?? ''), body.pause);
        const d = store.config.devices?.find(x => x.name === body.name); if (d) { if (body.pause) d.paused = true; else delete d.paused; store.writeConfig(); }
        return ok(res, { ok: true });
      }
      hw.talkSend(String(body.name ?? ''), cleanTalkLine(body.line));
      return ok(res, { ok: true });
    } catch (e) { return fail(res, 400, e.message); }
  }
  if (p === '/ui/log/names' && m === 'GET') return ok(res, logger.names());
  // a Graph Widget's lines (Rule 1.26): /ui/graph?names=A,B&from=ms&to=ms&points=400
  if (p === '/ui/graph' && m === 'GET') {
    const sp = url.searchParams, names = (sp.get('names') || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 2);
    return ok(res, logger.graphSeries({ names, from: sp.get('from'), to: sp.get('to'), points: sp.get('points') }));
  }
  // Log page > Download CSV: pick values (or a saved CSV set) and a time span; the file is named after them
  if (p === '/ui/log/export.csv' && m === 'GET') {
    const sp = url.searchParams, names = (sp.get('names') || '').split(',').map(s => s.trim()).filter(Boolean), tz = Number(sp.get('tz')) || 0;
    const rows = logger.exportRows({ names, from: sp.get('from'), to: sp.get('to') });
    const label = sp.get('label') || (names.length === 1 ? names[0] : names.length ? `${names.length}_values` : 'All');
    const name = csvFileName(label, rows, tz);
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${name}"` });
    // each reading in the brewer's Units, its unit in the heading (PR 965 test run, new item 11)
    const to = store.config.brewDefaults?.units === 'Metric' ? 'Metric' : 'US', uMemo = new Map();
    const units = n => { if (!uMemo.has(n)) { const [nm, attr] = csvReading(n, x => store.get(x)?.type === 'hydrometer'); uMemo.set(n, readingUnits(store.get(nm), attr, to)); } return uMemo.get(n); };
    return res.end(buildCsv(rows, { names, layout: sp.get('layout'), tz, units }));
  }
  if (p === '/ui/log/sets' && m === 'PUT') { store.config.logSets = cleanLogSets((await jsonBody(req)).sets); store.writeConfig(); broadcast('config', {}); return ok(res); }
  let s = /^\/ui\/log\/now\/(.+)$/.exec(p);
  if (s && m === 'POST') { logger.logNow(s[1], 'ondemand'); return ok(res); }
  // Database Groups (Rule 6.14): ➕ Add new Group… and ✏ Change name in an item's Database and .API box
  if (p === '/ui/dbgroups' && m === 'POST') {
    const g = addGroup(store.config, (await jsonBody(req)).name);
    store.writeConfig(); broadcast('config', {});
    return ok(res, { group: g });
  }
  if (p === '/ui/dbgroups/rename' && m === 'POST') {
    const b = await jsonBody(req), g = groupById(store.config, b.id);
    if (!g) return fail(res, 404, 'That Group is gone');
    const to = checkGroupName(store.config, b.name, g.id), from = g.name;
    g.name = to; store.writeConfig(); broadcast('config', {});
    // Update All: every Process line send_db_group / start_db_group / stop_db_group Old gets the New Name
    const changed = [];
    if (from !== to) for (const name of engine.names()) {
      const text = engine.read(name), out = renameGroupInText(text, from, to);
      if (out === text) continue;
      engine.backup(name); engine.write(name, out);
      changed.push({ name, running: engine.running.has(name) });
    }
    return ok(res, { group: g, processes: changed });
  }

  // scripts
  // the Process Error Log and the Fix before next Brew Day list (Rule 10.13): everyone reads it, Brewers and Admins add and tick
  if (p === '/ui/errorlog' && m === 'GET') return ok(res, { items: errorLog.list().map(({ vars, ...e }) => e), open: errorLog.openCount() });
  if (p === '/ui/errorlog/issue' && m === 'POST') { const b = await jsonBody(req); const e = errorLog.addIssue({ ...b, by: me.name }); errorLogChanged(); return ok(res, e); }
  s = /^\/ui\/errorlog\/(\d+)(?:\/(fixed|open|check))?$/.exec(p);
  if (s) {
    const id = Number(s[1]), act = s[2];
    if (!act && m === 'DELETE') { checkState.delete(id); const done = errorLog.remove(id); errorLogChanged(); return ok(res, { ok: done }); }
    if (act === 'fixed' && m === 'POST') { const { note = '' } = await jsonBody(req); const e = errorLog.fixed(id, { by: me.name, note }); errorLogChanged(); return ok(res, e); }
    if (act === 'open' && m === 'POST') { const e = errorLog.reopen(id); errorLogChanged(); return ok(res, e); }
    if (act === 'check' && m === 'POST') {
      // 🧪 Check: a check-only run, nothing real is switched (lib/checkrun.js); override: true goes on past the wait it stopped at
      const { override = false } = await jsonBody(req), e = errorLog.get(id);
      if (!e || e.kind !== 'error' || e.widget) return fail(res, 400, 'Only a Process error can be checked');
      const last = override ? checkState.get(id) : null;
      if (override && !last) return fail(res, 400, 'Press Check first');
      const r = await runCheck({ store, dir: engine.dir, name: e.process, line: last ? last.line : e.line, lineText: last ? '' : e.lineText, vars: last ? last.vars : (e.vars ?? []), after: !!last });
      if (r.ok && r.reached) checkState.set(id, { line: r.reached.line, vars: r.vars }); else checkState.delete(id);
      const check = { at: Date.now(), by: me.name, ok: r.ok, from: r.from, reached: r.reached ?? null, end: !!r.end, error: r.error ?? null };
      // no error from just above the error line to the next wait or step: it is fixed, and the fix it keeps is the change to that line
      if (r.ok && !override && e.status === 'open') errorLog.fixed(id, { by: me.name, check }); else errorLog.setCheck(id, check);
      errorLogChanged();
      const { vars, ...rest } = r;
      return ok(res, { ...rest, entry: errorLog.get(id) && (({ vars, ...x }) => x)(errorLog.get(id)) });
    }
  }
  if (p === '/ui/scripts' && m === 'GET') return ok(res, engine.list());
  if (p === '/ui/scripts/check' && m === 'POST') { const kept = procKeep(await readBody(req)), chk = engine.check(kept.text), uw = unsureWarning(kept.unsure); return ok(res, uw ? { ...chk, warnings: [...(chk.warnings || []), uw] } : chk); }
  if (p === '/ui/scripts/words' && m === 'GET') return ok(res, processWords());
  if (p === '/ui/scripts/addsteps' && m === 'POST') return ok(res, { text: addSteps(await readBody(req)) });
  // Copy a whole Tab (Rule 4.8): each Process copied under its new name, with the copied Widgets' new names (and the copied Processes'
  // names) in it; the Devices stay the same (a Clone is the same Device). A name already taken is skipped, never written over.
  if (p === '/ui/scripts/copy' && m === 'POST') {
    const { copies = [], map = {} } = await jsonBody(req), names = renameMap(map), done = [], skipped = [];
    const vn = (store.config.graphics || []).filter(g => g.vdevice).map(g => g.name);
    for (const c of Array.isArray(copies) ? copies : []) {
      const from = cleanName(String(c?.from ?? '')), to = cleanName(String(c?.to ?? ''));
      if (!from || !to || !engine.exists(from)) continue;
      if (engine.exists(to)) { skipped.push(to); continue; }
      checkFileName(to, { ext: false, what: 'Process' });
      engine.write(to, renameInProcess(engine.read(from), names, [...vn, ...vn.map(n => names.get(n))]));
      try { engine.setClass(to, engine.classOf(from), { keep: true }); } catch { }
      done.push({ from, to });
    }
    if (done.length) engine.renumber();
    return ok(res, { copied: done, skipped });
  }
  s = /^\/ui\/scripts\/([^/]+)(?:\/(start|stop|restart|restartstep|rename|class|autorestart|order|version|vars))?$/.exec(p);
  if (s) {
    const name = s[1], act = s[2];
    if (act === 'version' && m === 'POST') return ok(res, { version: engine.newVersion(name) });
    if (act === 'vars' && m === 'GET') return ok(res, engine.varsOf(name));      // Panel Update 13: the Output's All Variables
    if (act === 'class' && m === 'POST') { const { cls } = await jsonBody(req); engine.setClass(name, cls); return ok(res); }
    if (act === 'start' && m === 'POST') {
      // a Process Widget of a Group (Panel Update 9, item 12): nothing starts while its Group is busy; else its Group goes to delay
      const w = new URL(req.url, 'http://x').searchParams.get('widget');
      if (w && store.has(w) && !store.pressGroup(w)) return ok(res, { ok: false, msg: 'Wait: another button of its Group is still going' });
      const r = engine.start(name, 'user');
      if (w && store.has(w) && r?.ok === false) try { store.setGroupPhase(w, '', 'user'); } catch { }
      return ok(res, r);
    }
    if (act === 'stop' && m === 'POST') return ok(res, { ok: engine.stop(name) });
    // Restart Step (Testing mode, 2026-12-18): the running Process starts again at the step it is on, with its variables
    if (act === 'restartstep' && m === 'POST') return ok(res, await engine.restartStep(name));
    if (act === 'restart' && m === 'POST') return ok(res, await engine.restart(name, 'user'));
    if (act === 'order' && m === 'POST') { const { n } = await jsonBody(req); return ok(res, { order: engine.setOrder(name, n) }); }
    if (act === 'autorestart' && m === 'POST') { const { on } = await jsonBody(req); engine.setAutoRestart(name, !!on); return ok(res); }
    if (act === 'rename' && m === 'POST') {          // the Process keeps its hidden key; the other Processes that start or stop it follow
      const { to } = await jsonBody(req), from = cleanName(name), now = cleanName(to);
      engine.rename(from, now);
      const auto = store.config.autostart ?? [];
      if (auto.includes(from)) { store.config.autostart = auto.map(n => n === from ? now : n); store.writeConfig(); }
      if (followProcessRename(store.config.elements, from, now) + followProcessRename(store.config.graphics, from, now) + followPressRename(store.config.elements, from, now) + followProcessRenameLed(store.config.elements, from, now)) { store.writeConfig(); broadcast('config', {}); }     // its Process Widgets follow (Rule 1.31)
      return ok(res, { ok: true, processes: renameInProcesses(engine, new Map([[from, now]])) });
    }
    if (!act && m === 'GET') { if (!engine.exists(name)) return fail(res, 404, 'No process ' + name); return send(res, 200, procShow(engine.read(name)), 'text/plain; charset=utf-8'); }      // temperatures in the Units (Rule 2.59)
    if (!act && m === 'PUT') {
      if (!engine.exists(name)) checkFileName(name, { ext: false, what: 'Process' });   // a new Process is the file processes/<name>.txt (public/names.js)
      // saved as typed (the Importer changes old files, lib/modernize.js), then every step is renumbered
      // goLine follows its line (Rule 16.10): lines added or taken out above the line it points at change its number
      const body = await readBody(req), gl = followGoLines(engine.exists(name) ? engine.read(name) : null, body);
      const kept = procKeep(gl.text);      // a plain temperature typed in the Units is kept in °C (Rule 2.59)
      engine.write(name, kept.text);
      engine.renumber();
      const text = engine.read(name), chk = engine.check(text), uw = unsureWarning(kept.unsure);
      return ok(res, { ...chk, warnings: uw ? [...(chk.warnings || []), uw] : chk.warnings, text: procShow(text), golines: gl.changed });
    }
    if (!act && m === 'DELETE') { engine.remove(name); return ok(res); }
  }
  // Recycle Bin of deleted Processes: list and look for everyone, restore or erase for admins (needRole)
  if (p === '/ui/recycle' && m === 'GET') return ok(res, engine.binList());
  s = /^\/ui\/recycle\/([^/]+?)(\/restore)?$/.exec(p);
  if (s) {
    const id = s[1];
    if (!s[2] && m === 'GET') return send(res, 200, engine.binRead(id), 'text/plain; charset=utf-8');
    if (s[2] && m === 'POST') {
      const { as } = await jsonBody(req);
      try { return ok(res, { ok: true, ...engine.binRestore(id, as) }); } catch (e) { if (e.code === 409) return ok(res, { ok: false, taken: true, msg: e.message }); throw e; }
    }
    if (!s[2] && m === 'DELETE') { engine.binPurge(id); return ok(res); }
  }
  // a broken Help link (OakBarn Brewery, 2026-11-12, Rule 11.10): ✉ Send in its pop-up emails the details to OakBarn Brewery support
  // when this Brain has email set up (Settings > Messaging); otherwise the page opens the computer's own mail program instead
  // ===== the Patron Level (Rule 12.4): GET for everyone signed in; an Admin pastes or removes the Patron code
  if (p === '/ui/patron' && m === 'GET') return ok(res, { ...patron.status(), emailReady: messaging.emailReady() });
  if (p === '/ui/patron' && m === 'PUT') { const { code } = await jsonBody(req); try { patron.set(code); } catch (e) { return fail(res, 400, e.message); } return ok(res, patron.status()); }
  if (p === '/ui/patron' && m === 'DELETE') { patron.clear(); return ok(res, patron.status()); }
  // Request a Feature (a Patron perk): sent to OakBarn Brewery from this Brain's own email account; without one, the panel
  // opens the user's own mail program instead. Nothing is kept on the Brain.
  if (p === '/ui/patron/feature' && m === 'POST') {
    if (!patron.has('feature')) return fail(res, 403, 'Request a Feature is a Patron perk');
    const b = await jsonBody(req), title = String(b?.title ?? '').trim().slice(0, 200), text = String(b?.text ?? '').trim().slice(0, 8000);
    if (!title || !text) return fail(res, 400, 'Give the feature a short title and say what it should do');
    if (!messaging.emailReady()) return ok(res, { sent: false });
    const st = patron.status();
    try { await messaging.sendEmail('support@oakbarnbrewery.com', `Skynet feature request: ${title}`, `${text}\n\nPatron: ${st.name} (${st.levelName}, until ${st.expires})\nUser: ${me?.name ?? ''}\nSkynet: ${(() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version; } catch { return ''; } })()}`); return ok(res, { sent: true }); }
    catch (e) { return ok(res, { sent: false, error: e.message }); }
  }
  if (p === '/ui/brokenlink' && m === 'POST') {
    let details = ''; try { details = String((await jsonBody(req))?.details ?? '').slice(0, 4000); } catch { /* nothing sent */ }
    if (!details || !messaging.emailReady()) return ok(res, { sent: false });
    try { await messaging.sendEmail('support@oakbarnbrewery.com', 'Skynet: a broken Help link', `${details}\nUser: ${me?.name ?? ''}`); return ok(res, { sent: true }); }
    catch { return ok(res, { sent: false }); }
  }
  // An outside link from the panel on this computer opens in the default browser, not in Skynet's clean window (lib/appwindow.js).
  // Only for a page on this same computer: a phone or another PC opens its links itself.
  if (p === '/ui/openlink' && m === 'POST') {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(clientIp(req)) && !req.headers['x-forwarded-for'];
    let url = ''; try { url = String((await jsonBody(req))?.url ?? ''); } catch { /* no body: nothing to open */ }
    return ok(res, { opened: local && CLOSABLE ? openInDefaultBrowser(url) : false });
  }
  if (p === '/ui/stopall' && m === 'POST') { engine.stopAll(); return ok(res); }
  // Emergency Off (Rule 6.41, Panel Update 8): one click, no pop-up. Every Process stops, then heaters, pumps, other outputs, valves
  // What it stops is picked ahead of time (Rule 6.41, 2026-12-23, public/eoffscope.js): Everything, Hot Side only, or By the List. Still
  // one click, no pop-up. A Process keeps running only when everything it drives is left running too.
  if (p === '/ui/emergencyoff' && m === 'POST') {
    const cfg = store.config, scope = eoffScopeOf(cfg), spared = eoffSpared(cfg), procs = engine.names();
    const keep = scope === 'all' ? new Set() : new Set(procs.filter(n => processSpared(n, cfg, x => engine.read(x), procs, spared)));
    if (!keep.size) engine.stopAll();
    else for (const n of [...engine.running.keys(), ...engine.pending.keys()]) if (!keep.has(n)) engine.stop(n);
    const n = hw.emergencyOff('emergency', spared);
    const left = [...keep].filter(x => engine.running.has(x)), word = EOFF_SCOPES.find(([k]) => k === scope)[1];
    broadcast('print', { script: 'Emergency Off', text: scope === 'all' ? `Every Process stopped; ${n} heater, pump, output and valve setting${n === 1 ? '' : 's'} switched off`
      : `${word}: ${n} heater, pump, output and valve setting${n === 1 ? '' : 's'} switched off; ${spared.size} item${spared.size === 1 ? '' : 's'} left running${left.length ? `; Processes still running: ${left.join(', ')}` : ''}`, ts: Date.now() });
    return ok(res, { scope, switched: n, spared: spared.size, running: left });
  }
  // the choice of what Emergency Off stops (Rule 6.41): admins, kept with the open Schema. keep = the unticked names (By the List), so a
  // new item starts ticked
  if (p === '/ui/emergencyscope' && m === 'PUT') {
    const b = await jsonBody(req);
    if (!EOFF_SCOPES.some(([k]) => k === b.scope)) return fail(res, 400, 'Pick Everything, Hot Side only or By the List');
    const keep = b.scope === 'list' && Array.isArray(b.keep) ? [...new Set(b.keep.map(String).filter(x => x && x.length < 300))] : [];
    store.config.emergencyOff = { scope: b.scope, ...(keep.length ? { keep } : {}) };
    if (b.scope === 'all') delete store.config.emergencyOff;
    store.writeConfig(); broadcast('config', {});
    return ok(res, { emergencyOff: store.config.emergencyOff ?? { scope: 'all' } });
  }
  // ☰ Menu > Close Skynet Panel and the Brain (Rule 2.25): stops the Brain and closes its window. Only on the Brain's own computer
  // (OakBarn Brewery, 2026-11-14: "This option only available if the Skynet Panel and Brain on same computer"); other screens use
  // Standby. Every open page is told first, so a phone shows that the Brain was closed, not just "lost connection".
  if (p === '/ui/close' && m === 'POST') {
    if (!CLOSABLE) return fail(res, 400, 'The Brain runs as a service here (it starts by itself), so it is put in Standby instead.');
    if (!onBrainComputer(clientIp(req), req.headers)) return fail(res, 403, 'Only on the Brain\'s own computer. From here, put the Brain in Standby.');
    console.log(`Closed from the panel by ${me?.name ?? 'an admin'}`);
    broadcast('closing', { by: me?.name ?? '' });
    ok(res); setTimeout(() => shutdown(), 300);
    return;
  }
  // The other screens with the panel open now, and whether anything is brewing: the warnings before Standby or Close (Rule 6.32)
  if (p === '/ui/screens' && m === 'GET') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    const list = [...clients].map(([r, t]) => ({ token: t, name: auth.check(t)?.name ?? '', ...(screens.get(r) ?? {}) }));
    const st = power?.status();
    return ok(res, { others: otherScreens(list, token), brewing: !!st?.brewing, on: st?.on ?? [], processes: (st?.processes ?? []).map(x => x.name) });
  }
  // ☰ Menu > Put the Brain in Standby (Rule 6.32, Admins only, from any screen): everything Off, every Process stopped, the boards let
  // go, and the Brain starts again in Standby. A brew that was running is written down, so Start shows what was On (Rule 6.31).
  if (p === '/ui/standby' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    if (STANDBY) return fail(res, 409, 'The Brain is already in Standby');
    writeStandby(DATA, me?.name ?? '');
    console.log(`Put in Standby by ${me?.name ?? 'an admin'}`);
    broadcast('standby', { by: me?.name ?? '', at: Date.now() });
    ok(res); setTimeout(() => shutdown({ reason: 'standby', again: true }), 300);
    return;
  }
  // ☰ Menu > Shut down the Brain's computer (Rule 6.40, Admins only, from any screen, also from Standby): only when Settings > Panel
  // settings > Shut Down Brain Option is On. Checked first, so a computer that refuses leaves everything running and says why.
  if (p === '/ui/poweroff' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    if (IMPORT_BUILD) return fail(res, 400, 'The Importer never shuts down the computer');
    if (!store.config.brewDefaults?.shutDownBrain) return fail(res, 400, 'Shut Down Brain Option is Off (☰ Menu > Default settings)');
    if (!(await startPowerOff())) return fail(res, 400, cannotWhy());
    console.log(`The Brain's computer is shut down from the panel by ${me?.name ?? 'an admin'}`);
    broadcast('closing', { by: me?.name ?? '', poweroff: true });
    ok(res); setTimeout(() => shutdown({ after: () => finishPowerOff() }), 300);
    return;
  }
  // Start, on the Standby page (Rule 6.32, Admins only, from any screen): the Brain starts again the normal way
  if (p === '/ui/wake' && m === 'POST') {
    if (me.role !== 'admin') return fail(res, 403, 'Only an admin can do that');
    if (!STANDBY) return ok(res, { ok: true, running: true });
    clearStandby(DATA);
    console.log(`Started again from Standby by ${me?.name ?? 'an admin'}`);
    broadcast('waking', { by: me?.name ?? '' });
    ok(res); setTimeout(() => shutdown({ reason: 'closed', again: true }), 300);
    return;
  }

  // ☰ Menu > Move Brain (Fritz, 2026-11-03, Rule 9.9, lib/brainmove.js): from a computer Brain to a Pi (or any new Brain)
  if (p.startsWith('/ui/brainmove')) {
    if (p === '/ui/brainmove' && m === 'GET') {
      const now = await hw.listPorts(), last = lastMove(DATA), ifs = usbInterfaces(path.dirname(CONFIG), store.config);
      const oldPorts = [...new Set(ifs.map(x => x.port))];
      return ok(res, { interfaces: ifs, ports: now, suggest: suggestPorts(oldPorts, last?.usbPorts ?? [], now.ports), service: !CLOSABLE, platform: process.platform,
        last: last && { from: last.from, made: last.made, movedIn: last.movedIn, platform: last.platform, usbPorts: last.usbPorts ?? [] },
        checked: fs.existsSync(checkedFile(ROOT)), minPassword: MIN_MOVE_PASSWORD });
    }
    // 1. Make a Brain Move file (on the old Brain): everything saved first, then one locked file to download
    if (p === '/ui/brainmove/export' && m === 'POST') {
      const { password } = await jsonBody(req);
      auth.flush(); store.persistNow();
      const tmp = path.join(os.tmpdir(), `skynet-brewlog-${process.pid}-${Date.now()}.db`);
      try {
        try { logger.copyTo(tmp); } catch (e) { console.log('Brew log copy for the Brain Move file failed: ' + e.message); }
        const r = makeMoveFile({ dirs: { ...MOVE_DIRS, media: store.mediaRoots()[0] }, password, brewlogCopy: tmp, ports: (await hw.listPorts()).ports,
          version: PANEL_VERSION?.version ?? '', from: os.hostname(), mediaRoots: store.config.mediaRoots ?? [] });
        console.log(`Brain Move file made by ${me?.name ?? 'an admin'}: ${r.manifest.files} files`);
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': r.file.length, 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${r.fileName}"` });
        return res.end(r.file);
      } catch (e) { return fail(res, 400, e.message); }
      finally { fs.rmSync(tmp, { force: true }); }
    }
    // 2. Bring in a Brain Move file (on the new Brain): unlocked and checked, then it waits for "Move in now"
    if (p === '/ui/brainmove/import' && m === 'PUT') {
      try {
        const buf = await readBody(req, MAX_MOVE, true);
        const man = saveChecked(ROOT, unlock(buf, decodeURIComponent(req.headers['x-move-password'] ?? '')));
        return ok(res, { ok: true, from: man.from, made: man.made, platform: man.platform, version: man.version, files: man.files, bytes: man.bytes, interfaces: man.interfaces ?? [], notMoved: man.notMoved ?? [] });
      } catch (e) { return fail(res, 400, e.message); }
    }
    // "Move in now": the panel stops; as it starts again the old Brain's files go in place
    if (p === '/ui/brainmove/go' && m === 'POST') {
      try { stageMove(ROOT); } catch (e) { return fail(res, 400, e.message); }
      console.log(`Brain Move started by ${me?.name ?? 'an admin'}: the panel stops and puts the old Brain's files in place when it starts again`);
      broadcast('closing', { by: me?.name ?? '', moving: true, service: !CLOSABLE });
      ok(res, { ok: true, service: !CLOSABLE }); setTimeout(() => shutdown(), 300);
      return;
    }
    // USB ports: each old port becomes the new one, in every Schema at once
    if (p === '/ui/brainmove/ports' && m === 'POST') {
      const { map } = await jsonBody(req), clean = {};
      for (const [from, to] of Object.entries(map ?? {})) { const t = String(to ?? '').trim(); if (t && t !== from) clean[from] = t; }
      if (!Object.keys(clean).length) return ok(res, { ok: true, changed: 0 });
      const live = remapConfig(store.config, clean);
      if (live) store.writeConfig();
      const others = remapSchemaFiles(path.dirname(CONFIG), clean, store.config.schema?.id);
      if (live) hw.restart();
      store.emit('devices');
      console.log(`USB ports changed by ${me?.name ?? 'an admin'}: ${Object.entries(clean).map(([a, b]) => `${a} -> ${b}`).join(', ')}`);
      return ok(res, { ok: true, changed: live + others });
    }
  }

  // media files by path
  if (p === '/media' && m === 'GET') {
    const f = findMedia(url.searchParams.get('path') ?? '');
    if (!f) return fail(res, 403, 'That path is not inside a media folder (see Settings > Media folders)');
    const use = pictures.pick(f, url.searchParams.get('as'));          // as=original / as=svg for side-by-side previews
    // a Help picture's words in the Help language picked (?lang=fr), with the picture under its words put inside it (Rule 7.25)
    if (isHelpPicture(use) && /\.svg$/i.test(use)) {
      try { return send(res, 200, helpPictureSvg(use, HELP, url.searchParams.get('lang'), HELP_USER), 'image/svg+xml; charset=utf-8'); } catch { }
    }
    return sendFile(req, res, use);
  }
  // File Move page (admin only, see needRole): copy files and folders from your computer to the Brain
  if (p.startsWith('/ui/filemove/')) {
    const q = Object.fromEntries(url.searchParams);
    if (p === '/ui/filemove/missing' && m === 'GET') return ok(res, { missing: missingMedia(store.config, findMedia) });
    if (p === '/ui/filemove/check' && m === 'POST') return ok(res, { items: fileMove.check((await jsonBody(req)).items) });
    if (p === '/ui/filemove/upload' && m === 'PUT') {
      try {
        const r = await fileMove.save(req, q.kind, q.path, q.overwrite === '1');
        if (q.kind === 'pictures') { pictures.forget(r.full); pictures.add(r.full); broadcast('media', {}); }
        if (q.kind === 'processes') engine.emit('scripts');         // the Processes list shows the new one
        return ok(res, { ok: true, saved: r.saved, use: r.use });
      } catch (e) { return fail(res, e.code === 409 ? 409 : 400, e.message); }
    }
    return fail(res, 404, 'Unknown File Move route');
  }
  // Get Skynet pictures (admin only, see needRole): what GitHub has that this Brain is missing, then copy them
  if (p === '/ui/skynetpics/check' && m === 'GET') return ok(res, await skynetPics.check());
  if (p === '/ui/skynetpics/get' && m === 'POST') {
    const { paths } = await jsonBody(req);
    const r = await skynetPics.get(Array.isArray(paths) ? paths.map(String) : [], f => pictures.add(f));
    if (r.saved.length) broadcast('media', {});
    return ok(res, { ok: true, ...r });
  }
  // Get Music Pack (admin only, see needRole; Rule 9.25): what the pack's GitHub Release has that this Brain is missing, then copy them
  if (p === '/ui/musicpack/packs' && m === 'GET') return ok(res, { packs: musicPack.list() });
  if (p === '/ui/musicpack/check' && m === 'GET') {
    try { return ok(res, await musicPack.check(url.searchParams.get('pack'))); }
    catch (e) { return fail(res, e.code === 404 ? 404 : 502, e.message); }
  }
  if (p === '/ui/musicpack/get' && m === 'POST') {
    const { pack, names } = await jsonBody(req);
    try {
      const r = await musicPack.get(pack ? String(pack) : null, Array.isArray(names) ? names.map(String) : []);
      if (r.saved.length) broadcast('media', {});
      return ok(res, { ok: true, ...r });
    } catch (e) { return fail(res, 400, e.message); }
  }
  // Media page
  if (p.startsWith('/ui/media/')) {
    const q = Object.fromEntries(url.searchParams), root = Number(q.root) || 0;
    if (p === '/ui/media/list' && m === 'GET') { const l = mediaFiles.list(root, q.dir ?? ''); if (!Number(root)) l.files = l.files.map(f => { const id = skynetPicId(f.use); return id ? { ...f, id } : f; }); return ok(res, l); }
    if (p === '/ui/media/tree' && m === 'GET') return ok(res, mediaFiles.tree(root));
    if (p === '/ui/media/groups' && m === 'GET') return ok(res, { groups: listGroups(store._findMedia('Images')) });
    if (p === '/ui/media/all' && m === 'GET') return ok(res, { files: mediaFiles.all(root, q.dir ?? '').map(f => { const id = Number(root) ? null : skynetPicId(f.use); return id ? { ...f, id } : f; }) });
    // the Skynet Picture numbers (Rule 7.22): the printable list, and the four default folders (Rule 7.23)
    if (p === '/ui/media/skynet-ids' && m === 'GET') return ok(res, { rows: skynetPicRows().map(r => ({ ...r, path: SKYNET_IMAGES + r.file })), defaults: mediaDefaults(store.config) });
    if (p === '/ui/media/upload' && m === 'PUT') {
      try {
        const r = await mediaFiles.upload(req, root, q.dir ?? '', q.name ?? '', q.overwrite === '1');
        for (const u of r.saved) { const f = resolveMedia(u); if (f) { pictures.forget(f); pictures.add(f); } }
        return ok(res, { ok: true, ...r });
      } catch (e) { return fail(res, e.code === 409 ? 409 : 400, e.message); }
    }
    const b = m === 'GET' ? {} : await jsonBody(req);
    if (p === '/ui/media/folder' && m === 'POST') { mediaFiles.mkdir(b.root, b.path); return ok(res); }
    if (p === '/ui/media/rename' && m === 'POST') { const from = mediaFiles.resolve(b.root, b.from); mediaFiles.rename(b.root, b.from, b.to); pictures.forget(from); pictures.add(mediaFiles.resolve(b.root, b.to)); return ok(res); }
    if (p === '/ui/media/delete' && m === 'POST') { const f = mediaFiles.resolve(b.root, b.path); mediaFiles.remove(b.root, b.path); pictures.forget(f); return ok(res); }
    return fail(res, 404, 'Unknown media route');
  }
  // Help in any language by AI translation (Rule 11.16, lib/helplang.js, Help 242): everyone reads the User Language;
  // Admins Export the Help for an AI, Import it back, keep the Keep English words and add fonts (needRole: anything but GET is admin)
  if (p.startsWith('/ui/helplang')) {
    const enBalloons = () => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(PUBLIC, 'hoverhelp-fr.json'), 'utf8'))); } catch { return []; } };
    const picWords = () => { try { return JSON.parse(fs.readFileSync(path.join(HELP, 'fr', '_pictures.json'), 'utf8')); } catch { return {}; } };
    if (p === '/ui/helplang/info' && m === 'GET') return ok(res, { user: userLanguage(HELP_USER) });
    if (p === '/ui/helplang/balloons' && m === 'GET') return ok(res, userBalloons(HELP_USER));
    if (p === '/ui/helplang' && m === 'GET') return ok(res, { user: userStatus(help, HELP_USER, enBalloons()), keep: keepEnglish(HELP, HELP_USER),
      ownKeep: ownKeep(HELP_USER), fonts: userFonts(FONTS_USER), packageFonts: packageFonts(FONTS_PKG), partKB: PART_KB });
    if (p === '/ui/helplang/export' && m === 'POST') {
      const b = await jsonBody(req), lang = userLanguage(HELP_USER);
      const pieces = englishPieces({ english: help, balloons: enBalloons(), pictureWords: picWords(), userDir: HELP_USER, onlyNew: !!b.onlyNew && !!lang, keep: keepEnglish(HELP, HELP_USER) });
      if (!pieces.length) return ok(res, { parts: [] });
      return ok(res, { parts: exportParts(pieces, { keep: keepEnglish(HELP, HELP_USER), name: lang?.name, english: lang?.english, partKB: b.partKB }) });
    }
    if (p === '/ui/helplang/import' && m === 'POST') {
      try {
        const b = JSON.parse(await readBody(req, 64 * 1024 * 1024) || '{}');
        const files = (Array.isArray(b.files) ? b.files : []).map(String);
        if (!files.length) return fail(res, 400, 'Pick the translated files to import');
        const r = importParts(files, { english: help, balloons: enBalloons(), pictureWords: picWords(), userDir: HELP_USER, backupsDir: HELP_BACKUPS, fontDirs: [FONTS_PKG], keep: keepEnglish(HELP, HELP_USER) });
        return ok(res, { ok: true, ...r });
      } catch (e) { return fail(res, 400, e.message); }
    }
    if (p === '/ui/helplang/keep' && m === 'PUT') { saveOwnKeep(HELP_USER, await readBody(req, 64 * 1024)); return ok(res, { ok: true, keep: keepEnglish(HELP, HELP_USER) }); }
    if (p === '/ui/helplang/font' && m === 'PUT') {
      try { const file = addUserFont(FONTS_USER, url.searchParams.get('name'), await readBody(req, 64 * 1024 * 1024, true)); return ok(res, { ok: true, file, fonts: userFonts(FONTS_USER) }); }
      catch (e) { return fail(res, 400, e.message); }
    }
    const fd = /^\/ui\/helplang\/font\/([^/]+)$/.exec(p);
    if (fd && m === 'DELETE') {
      try { removeUserFont(FONTS_USER, HELP_BACKUPS, fd[1]); return ok(res, { ok: true, fonts: userFonts(FONTS_USER) }); }
      catch (e) { return fail(res, e.code === 404 ? 404 : 400, e.message); }
    }
    return fail(res, 404, 'Unknown Help language route');
  }
  // the fonts for the Help pages and balloons: the Skynet Language Fonts and the user's own (Rule 9.12 point 4, Rule 9.24)
  if (p === '/fonts/fonts.css' && m === 'GET') { try { return send(res, 200, fontsCss(FONTS_PKG, FONTS_USER), 'text/css; charset=utf-8'); } catch { return send(res, 200, '', 'text/css; charset=utf-8'); } }
  const ff = /^\/fonts\/(pkg\/([a-z0-9-]+)|user)\/([^/]+)$/.exec(p);
  if (ff && m === 'GET') {
    const file = ff[2] ? (/^[\w.-]+\.(woff2|woff|ttf|otf)$/i.test(ff[3]) ? path.join(FONTS_PKG, ff[2], ff[3]) : '') : (fontFileName(ff[3]) === ff[3] ? path.join(FONTS_USER, ff[3]) : '');
    if (!file) return fail(res, 404, 'No such font');
    return sendFile(req, res, file);
  }
  // Help tab: everyone reads, admins edit
  // ?lang=fr: the French Help (Rule 11.11); a page not translated yet comes in English
  const hl = help.translation(url.searchParams.get('lang'));
  if (p === '/ui/help' && m === 'GET') return ok(res, hl.list().filter(pg => IMPORT_BUILD || !IMPORTER_HELP.has(pg.name)));      // the Importer's pages are not the Panel's (Rule 11.3)
  if (p === '/ui/help' && m === 'POST') { const { title } = await jsonBody(req); return ok(res, { ok: true, name: hl.create(title) }); }
  const hp = /^\/ui\/help\/([^/]+)$/.exec(p);
  if (hp) {
    try {
      if (m === 'GET') return send(res, 200, hl.read(hp[1]), 'text/plain; charset=utf-8');
      if (m === 'PUT') { hl.write(hp[1], await readBody(req, 1024 * 1024 + 1)); return ok(res); }
      if (m === 'DELETE') { hl.remove(hp[1]); return ok(res); }
    } catch (e) { return fail(res, e.code === 404 ? 404 : 400, e.message); }
  }

  // PNG/JPG -> SVG pictures
  if (p === '/ui/pictures' && m === 'GET') return ok(res, pictures.status());
  if (p === '/ui/pictures/convert' && m === 'POST') { const { force } = await jsonBody(req); return ok(res, { ok: true, queued: pictures.convertAll(!!force) }); }
  if (p === '/ui/pictures/mode' && m === 'PUT') { pictures.setMode((await jsonBody(req)).mode); if (pictures.mode !== 'off') pictures.convertAll(false); broadcast('config', {}); return ok(res); }
  if (p === '/ui/pictures/choice' && m === 'PUT') { const { path: rel, use } = await jsonBody(req); pictures.setChoice(String(rel), use); broadcast('config', {}); return ok(res); }

  // static UI
  if (m === 'GET') {
    const f = path.join(PUBLIC, p === '/' ? 'index.html' : path.normalize(p).replace(/^([\\/])+/, ''));
    if (!f.startsWith(PUBLIC)) return fail(res, 403, 'Forbidden');
    return sendFile(req, res, f);
  }
  fail(res, 404, 'Not found');
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Frame-Options', 'DENY');               // the panel cannot be hidden inside another site's page
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  route(req, res).catch(e => { if (!res.headersSent) fail(res, 400, e.message); });
});
const PORT = Number(process.env.PORT ?? store.config.port ?? 8080);
const RESTARTED = process.env.SKYNET_RESTARTED === '1';
server.listen(PORT, () => {
  console.log(`Panel version: ${PANEL_VERSION.version || 'not stamped (not from a GitHub merge)'}`);
  console.log(`Skynet Panel running:  http://localhost:${PORT}`);
  console.log(`Config:  ${CONFIG}\nProcesses: ${PROCESSES}\nData:    ${DATA}`);
  pictures.start();
  power?.start();
  if (STANDBY) console.log('Standby: no board, no Process, no MQTT.');
  if (auth.needsSetup()) console.log('No users yet: open the panel from a computer or phone on your home network to create the admin account.');
  if (!STANDBY) for (const n of store.config.autostart ?? []) { try { engine.start(n, 'autostart'); } catch (e) { console.error(e.message); } }
  // Rule 6.31.3's second exception (OakBarn Brewery, 2026-12-24, lib/fermrestart.js): a Fermentor that was On is On again, said once
  if (!STANDBY && !IMPORT_BUILD) { const w = restoreFermOn(DATA, store); if (w) { engine.print('system', w); broadcast('alert', { text: w }); } }
  fermOnReady = true; keepFermOn(DATA, store, fermOnLast);
  // the one exception to Rule 6.31.3 (OakBarn Brewery, 2026-12-21): a running Fermentation Schedule starts again by itself, where it is now
  if (!STANDBY && !IMPORT_BUILD) for (const { g, process: n } of runningFermentors(store.config)) {
    if (engine.running.has(n) || !engine.exists(n)) continue;
    try { engine.start(n, 'restart'); engine.print(n, `Restarted after the Brain started: ${g.label || g.name}'s Fermentation Schedule goes on where it is now`); } catch (e) { console.error(e.message); }
  }
  // Windows: the panel opens in its own clean window, whatever .bat started it (Rule 2.36, lib/appwindow.js)
  // started again by Standby or Start (SKYNET_RESTARTED): the window is already open, and its page reconnects by itself
  if (CLOSABLE && !IMPORT_BUILD && !RESTARTED) { const how = openAppWindow(`http://localhost:${PORT}`, { port: PORT }); if (how !== 'none') console.log(how === 'app' ? 'Opened the panel in its own window.' : 'Opened the panel in your default browser.'); }
});
// Skynet Panel double-clicked while the panel is already running (its window was closed with its X): open the window again
let portTries = 0;
server.on('error', e => {
  // started again by Standby or Start: the Brain before it may still hold the port for a moment
  if (e.code === 'EADDRINUSE' && RESTARTED && portTries++ < 40) { setTimeout(() => server.listen(PORT), 500); return; }
  if (e.code === 'EADDRINUSE' && CLOSABLE && !IMPORT_BUILD && process.platform === 'win32') {
    console.log(`The panel is already running on port ${PORT}. Opening its window again.`);
    openAppWindow(`http://localhost:${PORT}`, { port: PORT, list: () => [] });
    setTimeout(() => process.exit(0), 1500);
    return;
  }
  throw e;
});

// A panel started as a service (systemd sets INVOCATION_ID, for example on a Pi) restarts by itself, so only a panel started
// from its window (Skynet_Brewer.bat, the Linux or Mac launcher, npm start) can be closed from ☰ Menu.
const CLOSABLE = !process.env.INVOCATION_ID;
// reason: 'closed' (☰ Menu, Ctrl+C), 'standby' (☰ Menu > Put the Brain in Standby) or 'system' (Windows or the Pi shut down,
// restarted or signed out). again: Standby or Start, so the Brain starts again by itself and the clean window stays open (Rule 6.32).
// Every output is turned Off first and given a moment to reach the boards (Rule 6.31), so nothing waits for the boards' lost link.
let stopping = false;
function shutdown({ reason = 'closed', again = false, after = null } = {}) {
  if (stopping) return; stopping = true;
  console.log('Stopping...'); auth.flush(); power?.closing(reason); engine.closing = true; engine.stopAll(); control.stop(); store.persistNow();      // closing: the cleaner guard is kept (Rule 16.25)
  setTimeout(() => {
    mqtt.stop(); hw.stop(); pictures.stop(); logger.close(); removeStopKey(DATA, STOP_KEY);
    if (again) { server.close(); startAgain({ dataDir: DATA }); return setTimeout(() => process.exit(0), 200); }
    if (!IMPORT_BUILD) closeAppWindow();   // the panel's own clean window closes with it (Rule 2.36); the normal browser is never touched (the Importer's Build page leaves the real panel's window alone)
    after?.();                             // ☰ Menu > Shut down the Brain's computer (Rule 6.40): every output is Off now
    process.exit(0);
  }, 400);
}
// SIGHUP: the black window was closed with its X, or Windows is shutting down or restarting (Windows gives the panel a few seconds)
process.on('SIGINT', () => shutdown()); process.on('SIGTERM', () => shutdown({ reason: 'system' })); process.on('SIGHUP', () => shutdown({ reason: 'system' }));
