// The Video Widget (OakBarn Brewery, 2026-12-17: "OK we can make a video widget and maybe have the Sound Icon turn on both Sound and
// Video"; Rule 7.28): a new Skynet Widget (Rule 7.26: one path, one attribute) that plays one video file on a Tab. Its video is
// .path_video (a file in media/videos or a web link), .play = true plays it, .play = false stops it, .loop = true plays it over and over.
// Every screen plays its own copy, the same way every screen plays its own copy of a sound.
// Used by the panel (public/app.js) and the Brain (lib/store.js, lib/mediafiles.js, server.js), so both read a video the same way.

export const VIDEO_TYPE = 'videoWidget';
export const VIDEO_WORD = 'Video Widget';
export const VIDEO_CODE = 'VID';       // wgt_VID_Label_TabID (Rule 3.14)
// what every common browser plays (phones too): .mp4 / .m4v (H.264), .webm and .ogv (VIDEO_FILE lives in public/mediapaths.js)
export { VIDEO_FILE } from './mediapaths.js';
export const VIDEO_MIME = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg' };
export const VIDEO_TYPES_TEXT = 'mp4, m4v, webm, ogv';
export const isVideo = el => el?.type === VIDEO_TYPE;

// Does a video play with its sound now? Never before the first click or tap on the screen (browsers block it), never while the Sound
// icon is Off, and never while an Alarm or an Audio Widget sounds (only one sound at a time, Rule 7.18: a video's sound waits the same
// way an Audio Widget does).
export const videoMuted = ({ soundOn, tapped, otherSound }) => !soundOn || !tapped || !!otherSound;

// At the boil (OakBarn Brewery, 2026-12-18: "I want the ein zwei g'suffa mp4 to play at the start of boil taking most of the screen";
// "And again at the end of the Boil"; Rule 7.28): a Video Widget can play by itself when the boil starts (the Process starts the boil
// timer) and when the boil ends (that timer runs out). Big screen: while it plays it fills most of the screen, over every Tab; it
// closes when the video ends or with one click on it. The Brain plays it (lib/boilvideo.js), so every screen shows it at once.
export const BOIL_VIDEO_FIELDS = ['boilStart', 'boilEnd', 'bigScreen'];
export const playsAtBoil = (el, when) => isVideo(el) && (when === 'start' ? el.boilStart === true : when === 'end' ? el.boilEnd === true : el.boilStart === true || el.boilEnd === true);
// Skynet's own boil video: "Ein, zwei, g'suffa" (OakBarn Brewery's mugs video with his Treblo song, PR 849)
export const SKYNET_BOIL_VIDEO = 'videos/Skynet/Skynet_Ein_Zwei_Gsuffa.mp4';
