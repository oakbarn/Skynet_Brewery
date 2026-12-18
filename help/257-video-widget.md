# Video Widget

The **Video Widget** plays one video on a Tab, for example a how-to clip for brew day or a short film of your brewery. It is like the
Audio Widget, but it shows a video instead of playing a sound.

## Add one

In **Edit layout**, pick **Add Widget > On-screen controls > Video Widget**. It starts 320 x 180 (the shape of a wide screen); drag its corners to
size it. Its Properties have:

- **Video (.path_video)**: its one video. Pick it in the list, or **Add new ...** to type a path or a web link.
- **Repeat video**: On plays it over and over. Off stops it at its end, back at the start.
- **Play when Skynet starts**: On plays it when Skynet starts. Off (the usual) waits for a click or a Process.

- **Play at the start of the boil**: On plays it by itself when the boil starts (when the Brew Day starts the boil timer).
- **Play at the end of the boil**: On plays it by itself when the boil ends (when the boil timer runs out).
- **Big screen**: On fills most of the screen while it plays, over every Tab. It closes when the video ends, or with one click on it.
  Off plays it in its own place on the Tab.

One click on it plays it; one more stops it and goes back to the start.

## At the boil

Skynet plays a boil video by itself, so you don't add anything to a Process. It starts when the boil timer starts and plays again
when the boil timer runs out. If the boil is stopped early (**Stop (all off)** or **New Brew Day**), nothing plays at the end.

Every Tab with a **Start Brew Day** button has Skynet's **Ein, zwei, g'suffa** video beside it, set to play at the start and at the end
of the boil, on Big screen. To use your own video, open its Properties and pick another **Video**. To have no boil video, turn both
boil switches Off, or delete the Widget (Skynet does not put it back).

The song plays first. Hops that go in at the start of the boil (or at flame out) still turn their Alarm On at once, but the Alarm's
sound and the hop voice wait until the video ends or you click it away (60 seconds at the most).

## Where videos live

Put your videos in the **videos** folder of the media folder (`media/videos`) with the Media page: **⬆ Add pictures / sounds /
videos**. The list in its Properties shows the videos in that folder. A video can also be a **web link** to a video file
(`https://...`); it then needs the internet.

Video types: **mp4**, **m4v**, **webm** and **ogv**. Every common browser plays them, on phones too. Most .mp4 files use H.264, which
plays everywhere; a few use H.265 (HEVC), which some browsers can't play. If one does not play, save it again as H.264 .mp4.

A big video loads slowly from the Brain over Wi-Fi. Short clips work best.

## Sound

A video's sound follows the **Sound** icon on the Menu Bar:

- Sound **Off**: the video still plays, without its sound.
- Sound **On**: the video plays with its sound, after the first click or tap on the screen. Browsers insist on that click, and
  Skynet can't get around it (the same as for every sound, see [Alarms and sound](21-alarms-and-sound)).
- Only one sound plays at a time: while an Alarm or an Audio Widget sounds, the video plays on without its sound.

## In a Process

```
wgt_VID_Intro_BH.path_video = "videos/Brew_Day.mp4"
wgt_VID_Intro_BH.play = true
wgt_VID_Intro_BH.play = false
wgt_VID_Intro_BH.loop = true
```

`.play = true` plays it and `.play = false` stops it. `start wgt_VID_Intro_BH` and `stop wgt_VID_Intro_BH` do the same. A file name
alone (`"Brew_Day.mp4"`) is looked for in the videos folder. `.path` and `.file` work as on every picture and sound (see
[Two-part paths](194-two-part-paths)). **Stop (all off)** and loading another Schema stop every video.

Every screen plays its own copy, so two screens may be a second or two apart.
