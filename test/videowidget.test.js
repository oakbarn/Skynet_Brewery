// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Video Widget and the .aac / .flac sounds (OakBarn Brewery, 2026-12-17, Rules 7.6 and 7.28): a video file lives in media/videos,
// .path_video and .play work in a Process, start / stop and Stop (all off) stop it, its sound follows the Sound icon, and the Media
// page, the pick lists and the Brain take .aac and .flac as sounds and .mp4 .m4v .webm .ogv as videos.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEO_TYPE, VIDEO_FILE, VIDEO_MIME, videoMuted, isVideo } from '../public/videowidget.js';
import { SOUND_FILE, isBareFile, USER_VIDEO, DEFAULT_WORDS } from '../public/mediapaths.js';
import { SOUND, VIDEO, MediaFiles, keptFolder } from '../lib/mediafiles.js';
import { WIDGET_TYPE_IDS, widgetTypeId } from '../public/naming.js';
import { elementTopic } from '../public/helpmap.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- .aac and .flac are sounds everywhere (Rule 7.6) ----
for (const f of ['a.aac', 'B.FLAC', 'c.m4a', 'd.wav']) { assert.ok(SOUND_FILE.test(f), f); assert.ok(SOUND.test(f), f); }
assert.ok(isBareFile('Hop.flac', true) && isBareFile('Hop.aac', true));
assert.match(read('server.js'), /'\.aac': 'audio\/aac', '\.flac': 'audio\/flac'/, 'the Brain sends them with their sound type');
for (const f of ['lib/picgroups.js', 'lib/brucontrol.js', 'public/filemove.js', 'public/app.js']) assert.match(read(f), /m4a\|aac\|flac/, `${f} takes .aac and .flac`);
assert.match(read('public/index.html'), /\.aac,\.flac/, 'the Media page picks them');

// ---- the video files (Rule 7.28) ----
for (const f of ['Brew.mp4', 'b.M4V', 'c.webm', 'd.ogv']) assert.ok(VIDEO_FILE.test(f) && VIDEO.test(f), f);
for (const f of ['e.mov', 'f.avi', 'g.mp3']) assert.ok(!VIDEO_FILE.test(f), f);
assert.ok(!SOUND_FILE.test('a.mp4'), 'a video is not a sound');
assert.equal(VIDEO_MIME['.mp4'], 'video/mp4'); assert.equal(VIDEO_MIME['.webm'], 'video/webm');
assert.ok(isBareFile('Brew.mp4', 'video') && !isBareFile('Brew.mp4', true) && !isBareFile('videos/Brew.mp4', 'video'));
assert.equal(USER_VIDEO, 'videos'); assert.equal(DEFAULT_WORDS.userVideo, 'User Video');
assert.ok(isVideo({ type: VIDEO_TYPE }) && !isVideo({ type: 'soundPlayer' }));
assert.equal(WIDGET_TYPE_IDS.videoWidget, 'VID'); assert.equal(widgetTypeId({ type: VIDEO_TYPE }), 'VID');
assert.deepEqual(elementTopic({ type: VIDEO_TYPE }), ['video-widget']);
assert.ok(fs.existsSync(path.join(ROOT, 'help', '257-video-widget.md')) && fs.existsSync(path.join(ROOT, 'help', 'fr', '257-video-widget.md')), 'Help 257 in English and French');

// ---- its sound follows the Sound icon (Rule 2.69), waits for the first click and for any other sound (Rule 7.18) ----
assert.equal(videoMuted({ soundOn: true, tapped: true, otherSound: false }), false, 'sound On after a click: it plays with its sound');
assert.equal(videoMuted({ soundOn: false, tapped: true, otherSound: false }), true, 'sound Off: silent');
assert.equal(videoMuted({ soundOn: true, tapped: false, otherSound: false }), true, 'no click yet: browsers allow only a silent video');
assert.equal(videoMuted({ soundOn: true, tapped: true, otherSound: true }), true, 'an Alarm sounds: the video is silent');

// ---- the Media page lists videos and keeps the videos folder ----
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vid-'));
  fs.mkdirSync(path.join(d, 'videos', 'Brew'), { recursive: true });
  fs.writeFileSync(path.join(d, 'videos', 'Intro.mp4'), 'x'); fs.writeFileSync(path.join(d, 'videos', 'Brew', 'Mash.webm'), 'x');
  fs.writeFileSync(path.join(d, 'videos', 'notes.txt'), 'x');
  const mf = new MediaFiles(() => [d]);
  assert.deepEqual(mf.all(0, 'videos').map(f => [f.use, f.kind]), [['videos/Brew/Mash.webm', 'video'], ['videos/Intro.mp4', 'video']]);
  assert.deepEqual(mf.list(0, 'videos').files.map(f => f.kind), ['video']);
  assert.match(keptFolder(0, 'videos'), /video folder/, 'media/videos can\'t be deleted, renamed or moved');
  fs.rmSync(d, { recursive: true, force: true });
}

// ---- the Brain: .path_video, .play, a file name alone, start / stop, Stop (all off) ----
{
  const { Store } = await import('../lib/store.js');
  const { Hardware } = await import('../lib/hardware.js').catch(() => ({}));
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vidstore-'));
  fs.mkdirSync(path.join(d, 'cfg')); fs.mkdirSync(path.join(d, 'media', 'videos', 'Brew'), { recursive: true });
  fs.writeFileSync(path.join(d, 'media', 'videos', 'Brew', 'Mash.mp4'), 'x');
  fs.writeFileSync(path.join(d, 'cfg', 'c.json'), JSON.stringify({ elements: [
    { name: 'wgt_VID_Intro_BH', type: VIDEO_TYPE, path: 'videos/Intro.mp4', loop: true },
    { name: 'wgt_VID_Loop_BH', type: VIDEO_TYPE, path: 'videos/Loop.webm', autoPlay: true }] }));
  const s = new Store(path.join(d, 'cfg', 'c.json'), path.join(d, 'data')); s.load();
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'path_video'), 'videos/Intro.mp4');
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'file'), 'Intro.mp4', '.file is its file name (Rule 7.23)');
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'play'), false, 'it starts stopped');
  assert.equal(s.getProp('wgt_VID_Loop_BH', 'play'), true, 'Play when Skynet starts');
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'loop'), true);
  s.setProp('wgt_VID_Intro_BH', 'play', true);
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'active'), true);
  const { mainProp } = await import('../lib/store.js');
  assert.equal(mainProp(s.get('wgt_VID_Intro_BH')), 'active', 'its name alone is .play');
  s.setProp('wgt_VID_Intro_BH', 'path_video', 'Mash.mp4');
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'path_video'), 'videos/Brew/Mash.mp4', 'a file name alone is found in media/videos');
  s.setProp('wgt_VID_Intro_BH', 'path_video', 'New.mp4');
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'path'), 'videos/New.mp4', 'not there: the User Video folder and the name');
  const { attrsOf, boolAttrs } = await import('../lib/store.js');
  const el = s.get('wgt_VID_Intro_BH');
  for (const a of ['play', 'path_video', 'loop', 'visible']) assert.ok(attrsOf(el).includes(a), `.${a} is offered`);
  assert.ok(boolAttrs(el).includes('play') && boolAttrs(el).includes('loop'));
  s.setProp('wgt_VID_Intro_BH', 'visible', false);
  assert.equal(s.getProp('wgt_VID_Intro_BH', 'visible'), false, 'it has .visible like any Widget');
  if (Hardware) {
    const hw = Object.create(Hardware.prototype); hw.store = s;
    s.setProp('wgt_VID_Intro_BH', 'play', true);
    hw.allOff('ui');
    assert.equal(s.getProp('wgt_VID_Intro_BH', 'play'), false, 'Stop (all off) stops every video');
  }
  fs.rmSync(d, { recursive: true, force: true });
}
assert.match(read('lib/engine.js'), /SOUND_TYPES\.includes\(el\.type\) \|\| el\.type === 'videoWidget'/, 'start / stop work on a Video Widget');

console.log('videowidget.test.js: all good');
