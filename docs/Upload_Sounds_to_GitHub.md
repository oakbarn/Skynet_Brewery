# Put sounds on GitHub for free (step by step)

This puts MP3 files on a free GitHub **Release** of the Skynet project. Every file gets its own lasting web link, and a Skynet
sound box can play that link (Skynet Rule 7.20, Help 186). It costs nothing, and there is no download limit for a public project.

A Release has no folders, so the **first word of each file name** says what kind of sound it is:

| Starts with | What it is | Example |
|---|---|---|
| `Song_` | Music | `Song_Brautag_im_Takt.mp3` |
| `Voice_` | Text to Speech (a computer voice) | `Voice_Mash_In.mp3` |

Only put up sounds you have the right to share (Skynet Rule 9.12). Each one also needs a row in `docs/Media_Licenses.csv`.

---

## Part 1: Get the files ready (on your computer)

1. Put all the MP3s you want to upload into one folder, for example `C:\Brewing\Upload_Sounds`.
2. **Rename each file** (right-click it, then pick **Rename**, or click it and press **F2**):
   - Start the name with `Song_` or `Voice_`.
   - Use `_` (underscore) instead of spaces. GitHub turns spaces into dots, which makes the links hard to read.
   - Use only letters, numbers, `_` and `-`. Leave out `'`, `&`, `#`, `ü`, `ß` and other special letters.
   - Keep `.mp3` at the end.
   - Examples: `Brautag im Takt - Malz und Marsch - Treblo.mp3` becomes `Song_Brautag_im_Takt_Malz_und_Marsch.mp3`.
     `Mash in now.mp3` becomes `Voice_Mash_In_Now.mp3`.
3. Each file can be up to 2 GB. An MP3 song is usually 3 to 10 MB, so size is not a problem.

## Part 2: Make the Release (one time only)

1. Open the Skynet project in your browser: <https://github.com/oakbarn/Skynet_Brewery> and sign in.
2. On the right side of the page, click **Releases**.
3. Near the top, click **Draft a new release**.
4. Click **Choose a tag**, type `Skynet-Sounds`, then click **+ Create new tag: Skynet-Sounds on publish**.
5. **Release title:** type `Skynet Sounds`.
6. **Description** (optional): for example *Songs and voice clips for Skynet. Song_ = music, Voice_ = Text to Speech.*
7. Go to Part 3 before you click Publish.

## Part 3: Upload the files

1. Open your `Upload_Sounds` folder in File Explorer.
2. Click one file, then press **Ctrl+A** to select them all.
3. Drag them onto the box near the bottom of the GitHub page that says **Attach binaries by dropping them here**.
4. Wait until every file shows a full green bar. A big song can take a minute.
5. Near the bottom, **untick "Set as the latest release"**. This matters: the Skynet Setup download must stay as the latest release.
6. Click **Publish release**.

## Part 4: Add more sounds later

1. Go to **Releases** and find **Skynet Sounds**.
2. Click the **pencil** (Edit) on it.
3. Drag the new files into the box, wait for the green bars, and click **Update release**.
4. To remove a file, click the trash can next to it while editing. Remember that a Skynet item using its link will then play the
   Missing Alarm Sound (an Alarm) or the Find The File song (a Sound Player) instead.

## Part 5: Get the links

- **The easy way:** tell Claude "the sounds are up", and Claude sends you the list of every file with its link.
- **By hand:** on the Release page, right-click a file name and pick **Copy link**. Every link looks like this:
  `https://github.com/oakbarn/Skynet_Brewery/releases/download/Skynet-Sounds/Song_Brautag_im_Takt.mp3`

## Part 6: Use a link in Skynet

In a sound box (an Alarm's Sound file, a Sound Player, or the sound before a hop alert), pick **Add new ...** and paste the link.
A Process can use it too: `SoundPlayer path = "https://github.com/oakbarn/Skynet_Brewery/releases/download/Skynet-Sounds/Song_Brautag_im_Takt.mp3"`.

A link needs the internet. For Hop and Brew Flow Alarms, a file on the Brain is the safest choice (Help 186).

---

## The Skynet Music Pack Release (Rule 9.25)

The Music Pack is a **separate** Release, so ☰ Menu > Get Music Pack (Help 243) finds only its files. Make it the same way as
Part 2 and Part 3, with these changes:

- **Tag:** `Skynet-Music-Pack` (type it exactly, then **+ Create new tag: Skynet-Music-Pack on publish**).
- **Release title:** `Skynet Music Pack`.
- **Files:** the MP3s from the `Skynet_Music_Pack` folder Claude gives you. Their names are already right (letters, numbers,
  `_` and `-` only), so do not rename them. Each one already has a row in `docs/Media_Licenses.csv`.
- **Untick "Set as the latest release"** before **Publish release**, as in Part 3. The keep-newest clean-up (Rule 9.23) never
  touches this Release.

To add a piece later: edit the Release (Part 4), drag the new MP3 in, and add its row to `docs/Media_Licenses.csv`. A brewer gets
it the next time they press **Check GitHub** in Get Music Pack. Please don't remove or change a file that is already up: Brains
that have it keep their copy (Rule #1).

## The OakBarn Brewery Songs 1 Release (Rule 9.25)

OakBarn Brewery's own songs are a pack of their own, so the Setups stay small. Make it the same way as the Music Pack above, with
these changes:

- **Tag:** `Skynet-OakBarn-Songs-1` (type it exactly, then **+ Create new tag: Skynet-OakBarn-Songs-1 on publish**).
- **Release title:** `OakBarn Brewery Songs 1`.
- **Files:** the 13 MP3s from the `OakBarn_Songs_1` folder Claude gives you (in the project files, `music-pack/OakBarn_Songs_1`).
  Their names are already right, so do not rename them. If the Release is already made, open it, press **Edit**, drag in only
  the new MP3s (for example `Dont_Cry_Over_Spilled_Malt.mp3`) and press **Update release**.
- **Untick "Set as the latest release"** before **Publish release**.

A brewer picks **OakBarn Brewery Songs 1** in the **Pack** drop down of Get Music Pack. Its songs land in
`media/sounds/Skynet_Music/OakBarn_Songs`. A later song pack (for example by style, or about 10 songs a pack) is one more Release
like this one, and Claude adds its row to the Pack drop down.
