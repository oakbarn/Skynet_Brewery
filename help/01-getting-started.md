# Getting started

Welcome to the **Skynet Panel**, the brewery control program. It runs on the Raspberry Pi (the "brain") and you use it from any browser: a PC, Mac, tablet, Android phone or iPhone, in Chrome, Edge, Safari, Firefox or DuckDuckGo.

The Pi keeps everything: the layout of your screens, your processes, pictures, sounds, the brew log and this manual. Every screen you open shows the same live brewery, and processes keep running when every browser is closed.

## Opening the panel

- On the Pi itself: `http://localhost:8080`
- From another computer or phone at home: `http://<Pi's address>:8080`, for example `http://192.168.1.50:8080`
- Away from home: through Tailscale only. See [Installing Tailscale on Windows](00-tailscale-windows) and [Login, users and passwords](10-login).

The very first time, the panel asks you to **create the admin account**. That only works from a phone or computer on your home network.

The first time each person signs in, a red **Safety First!** pop-up shows: you, and not Skynet, are always the Main Safety and Control.
Skynet can assist in some cases, but you remain the Sole Responsible Party for the Safety and Control of your brewery and its equipment. Click
**✔ Acknowledge**. It does not show again for that person.

## Finding your way

The buttons along the top are the main screens:

| Button | What it is for |
|---|---|
| **Tabs** | Your brewery screens: pumps, valves, temperatures, timers, pipes. Where you brew. |
| **Processes** | Write, check, start and stop processes (automatic brew steps). |
| **Variables** | Every gGlobal and its value. |
| **Log** | Values written to the brew database, with a CSV download. |
| **Devices** | The boards (PLCs) connected to the Pi, and the temperature probe list. |
| **Media** | Add pictures and sounds to the Pi from any browser. |
| **Import** | Bring in a BeerSmith recipe. |
| **Settings** | Samples, your password, users and panel settings. |
| **Help** | This manual. |

**Quick help:** right-click any item on a tab (or hold a finger on it on a phone), or press a yellow **?**, and this manual opens at the part about it. See [Right-click and ? for Help](43-right-click-help).

What you can see depends on your role. An **Admin** sees everything; an **Operator** can run a brew day; a **Viewer** can only watch. See [Login, users and passwords](10-login).

## Common jobs

- Start your own brewery Schema: [Step by Step: Add a Schema](188-step-by-step-add-a-schema). Every **Step by Step** guide is at the top of the Help page list.
- Add a pump, valve, probe or other Device: [Step by Step: Add a Device](207-step-by-step-add-a-device).
- Add a picture, switch, faucet or other Widget: [Step by Step: Add a Widget](208-step-by-step-add-a-widget).
- Change a tab's background picture or color: [Tab background picture and color](26-tab-background).
- Put your own pictures and sounds on the Pi: [Media](07-media).

## Answering a question: Tick Box and Drop Down list

Questions in Skynet (the Setup Interview, Rule 2.75, and other interviews) are answered in two methods. These are the same
samples the Setup Interview shows before its first question.

**1. A Tick Box.** Click the box of your answer; a green ✔ shows it is checked.

*Are you a morning person?*

| Yes | If 11:59 = morning | No |
|:---:|:---:|:---:|
| ☐ | ☐ | ☐ |

Click the middle box, and it is checked:

| Yes | If 11:59 = morning | No |
|:---:|:---:|:---:|
| ☐ | ✔ | ☐ |

**2. A Drop Down list box** that limits your choices. Sometimes there might be an **Other** choice that allows you to use
something not on the list, but if it is not there, you need to choose the best or closest answer. In the Ice Cream question below,
Other is not available as the Skynet Shop only has these flavors available today.

- Click the little down arrow ▼ of **Favorite Ice Cream?** to see your choices: Vanilla, Chocolate, Strawberry, Mint, Cookie,
  Orange Sherbet.
- Click to make your choice. Since my favorite is not available, I am choosing **Chocolate**.
- **Chocolate** was selected: the box now shows Chocolate.

More about Drop Down lists (typing a letter to jump, ➕ Add new ...): [List Boxes (Dropdowns)](189-list-boxes).

## Words used in this manual

The [Glossary](13-glossary) explains every special word. The three you will meet most:

- **Tab**: one brewery screen.
- **Device**: anything tied to a port or pin on a board (a pump relay, a probe, a valve).
- **Widget**: something that lives only in the app and is not tied to any board (a pipe fitting, a note, a timer).

Skynet uses plain words that say what they mean, so nothing reads backward. A plus means up and a minus means down: a heater's Offset of −1 turns it on 1 degree below the Setpoint. No "Who's on First?" mix-ups, as in Abbott and Costello's [famous routine](https://en.wikipedia.org/wiki/Who%27s_on_First%3F) ([watch it on YouTube](https://www.youtube.com/watch?v=5FsJe4DScDs)).

## Updating to a new version

Stop the panel first, then run the installer again or unzip the new zip over the panel. The zip has no `config`, `data`, `media` or `processes` folders, so your layout, settings, brew data, users, pictures, sounds and processes are never replaced. See [Updating to a new version](18-updating).

## About this manual

Click a page on the left (on a phone, the page buttons are at the top). Type in **Search the manual** to find a word on every page. When you open Help from another screen, it opens the page about that screen.

**Print** prints the page you are reading. Admins see **Edit page** and **New page**: see [Editing this manual](12-editing-help).
