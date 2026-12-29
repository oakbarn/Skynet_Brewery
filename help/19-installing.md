# Installing the panel

The Skynet Panel runs on **Windows, Mac, Linux or a Raspberry Pi**. Each release comes with a `ReadMe.txt` (outside the zip) that has these same steps, so you can follow them before the panel is running.

**New to this?** Each platform has its own beginner ReadMe for a first install by hand, with every download, click and check spelled out, and a first-install file that checks Node.js, gets the USB board support, puts **Skynet Panel** on the Desktop and starts the panel. They come with each release in `First_Install_<platform>` folders, and are in the panel's `install` folder:

| Platform | ReadMe | First-install file |
|---|---|---|
| Windows | `install/windows/ReadMe_Windows.txt` | `Skynet_First_Install.bat` |
| Mac | `install/mac/ReadMe_Mac.txt` | `Skynet First Install.command` |
| Linux | `install/linux/ReadMe_Linux.txt` | `skynet-first-install.sh` |
| Raspberry Pi | `install/pi/ReadMe_Raspberry_Pi.txt` | `skynet-first-install-pi.sh` (also makes the panel start by itself at boot) |

Every way needs **Node.js** (free, from <https://nodejs.org>). The installers get it for you, or tell you how. On Windows, `Skynet_Brewer.bat` and `Skynet_First_Install.bat` also install it by themselves when it is missing.

**Where to get it:** <https://github.com/oakbarn/skynet_brewery/releases/latest> always has the newest version. Scroll to **Assets** and click a file to download it. No GitHub account is needed. The [Releases](https://github.com/oakbarn/skynet_brewery/releases) list keeps only the newest version and the one before it. **⬆ Update available** tells you when a newer one is there.

Every version on that page is an **Official Skynet update**: once installed, Skynet checks on every start that its program files are still the ones OakBarn Brewery sent, and shows **✓ Official** on the Menu Bar. See [Official Skynet updates](191-official-skynet-updates).

| File in the release | What it is for |
|---|---|
| `Skynet_Panel_Update_<date>.exe` | Windows installer. The whole panel is inside it. |
| `Skynet_Panel_Full_Setup_<date>.exe` | The same Windows installer with every Skynet picture, sound and Sample Schema inside too. The way on a new computer. See [The Skynet pictures and sounds](183-skynet-media-setup). |
| `Skynet_BrewPanel_<date>.zip` | The panel itself: a first install or an update by hand, and for Mac, Linux and the Pi. It has no `config`, `data`, `media` or `processes` folders, so unzipping it over your panel can't replace yours. |
| `Install Skynet Panel.command` | Mac installer |
| `install-skynet-panel.sh` | Linux and Raspberry Pi installer |
| `Skynet_Brewer.bat` | Sample Windows start file |
| `ReadMe.txt` | How to install |
| `First_Install_ReadMes_<date>.zip` | The beginner ReadMes and first-install files for every platform |
| `Minimum_Equipment_and_Limitations.txt` | What the boards can do today |

The panel goes in **`C:\Brewing\BrewPanel`** on Windows, and in **`Brewing/BrewPanel`** in your home folder on a Mac, Linux or a Pi. Every installer puts a **Skynet Panel** shortcut on the Desktop.

> **Updating?** Stop the panel first, then run the same installer again, or unzip the zip over the panel. Neither one replaces your layout and settings (`config`), brew data, users and passwords (`data`), pictures and sounds (`media`) or processes (`processes`). See [Updating to a new version](18-updating).

## Windows: the installer

1. Close the panel if it is running (**☰ Menu > Close Skynet Panel and the Brain**). The installer also stops it by itself.
2. Double-click `Skynet_Panel_Update_<date>.exe` (or `Skynet_Panel_Full_Setup_<date>.exe`, which also brings the Skynet pictures and sounds). Windows may say **Windows protected your PC**: click **More info**, then **Run anyway**. The installer is signed by **OAK BARN ENTERPRISES, INC.** (Windows shows it as the Publisher), but Skynet Panel is a new program: Windows SmartScreen calls it unrecognized until enough different people have downloaded and run it. Every Setup is scanned by Microsoft Defender before it goes on the Releases page, and the Release notes say so. The first screen shows the **Version** it installs, the same name as on the Releases page.
3. Keep the folder `C:\Brewing\BrewPanel` and click **Install**.
   - If Node.js is missing, it offers to install it. Windows asks for permission.
   - The **Full Setup** is always a full install that **overwrites everything**. If a Skynet is already there it shows one warning first, with a link to the Update Setup and **Close and Do Not Install**, and asks only one thing: **1. Install with no backup** (already picked: your old folders are deleted for good) or **2. Install and back up my old folders first** (they are moved to `C:\Brewing\Skynet_Backups`).
   - With the Update Setup, if the panel is already there, it asks what the update does: **1. Start Fresh: delete everything, nothing saved**, **2. Modified Fresh Start** (keeps your Default settings, own Profiles, Recipes, pictures and sounds), **3. Update the program and reset all users**, or **4. Update the program and keep everything** (the normal choice, already picked). Choices 1, 2 and 3 show a warning first, so you can still back out (see [Updating](18-updating)).
   - If you had the panel straight in `C:\Brewing` before, it offers to copy your data, layout, processes and pictures across. The old folder isn't changed.
4. Start it with **Skynet Panel** on the Desktop. It starts the Brain in the Background (no window stays open) and opens the panel a few seconds later.

To remove it: **Settings > Apps > Skynet Panel > Uninstall**. After one red warning it deletes **everything** in `C:\Brewing`: your Schemas, users, brew log, Processes, backups, pictures and sounds, and the Import folder with every file in it. Copy anything you want to keep somewhere else first. It stops the panel by itself first (every output turned Off), so nothing is left behind.

**Not removed:** helper programs you installed, like **Node.js** or **Tailscale** (see [Installing Tailscale on Windows](00-tailscale-windows)). Other programs may use them too, so the uninstall leaves them alone. If you no longer want one, remove it yourself in **Settings > Apps**.

## Windows: by hand, with a .bat file

1. Make the folder `C:\Brewing` and copy `Skynet_BrewPanel_<date>.zip` into it.
2. Right-click the zip, choose **Extract All…**, and extract into `C:\Brewing`. It makes the sub folder `C:\Brewing\BrewPanel` by itself. (If Windows suggests `C:\Brewing\Skynet_BrewPanel_<date>`, change it to `C:\Brewing`.)
3. Copy `Skynet_Brewer.bat` from the release (it is also in `C:\Brewing\BrewPanel\install\windows`) into `C:\Brewing`.
4. Right-click the `.bat`, choose **Show more options > Send to > Desktop (create shortcut)**, and rename the shortcut to **Skynet Panel**.
5. Double-click it. A black window shows the first-time steps, starts the Brain in the Background and then closes by itself. The panel opens a few seconds later. Closing the panel window does not stop the Brain. To stop it, use **☰ Menu > Close Skynet Panel and the Brain** (see [Closing Skynet Panel and Standby](95-closing-skynet-brewer)). On a PC used for brewing, also read [Sleep, Windows Update and restarts](190-sleep-updates-and-restarts).

**You don't need to install Node.js first.** Every time `Skynet_Brewer.bat` starts, it checks for Node.js. If it is missing or older than 22.13, it downloads the LTS version from nodejs.org and installs it, then carries on. This needs the internet and takes a few minutes; when Windows asks *"Do you want to allow this app to make changes to your device?"*, click **Yes**. It also gets the USB board support the first time. If that ever fails, the black window says so and opens the Node.js download page so you can install it by hand.

If your panel is not in `C:\Brewing\BrewPanel`, open the `.bat` in Notepad and change the line `set "PANEL=C:\Brewing\BrewPanel"`.

## Mac

1. Double-click `Skynet_BrewPanel_<date>.zip`. Safari may already have unzipped it into a **BrewPanel** folder; that's fine.
2. Put `Install Skynet Panel.command` next to the zip (or the BrewPanel folder), or use the one inside `BrewPanel/install/mac`.
3. Double-click **Install Skynet Panel.command**. If macOS says it can't be opened, right-click it, choose **Open**, then **Open** again.
   - If Node.js is missing, the Node.js page opens. Install the **macOS Installer (.pkg)** for the LTS version, then run the installer again.
4. Start it with **Skynet Panel** on the Desktop. The Terminal window is the panel running.

## Linux

1. Put `install-skynet-panel.sh` and the zip in the same folder.
2. Open a terminal there and run `bash install-skynet-panel.sh`. Don't put `sudo` in front; it asks for your password when it needs it. On Debian, Ubuntu, Mint and similar it installs Node.js if needed.
3. On a Raspberry Pi it asks whether the panel should start by itself when the Pi starts (on another Linux computer it does not ask; run it with `--service` if you want that). Start it with **Skynet Panel** on the Desktop or in the applications menu.

## Raspberry Pi (the brain)

Use Raspberry Pi OS (64-bit recommended) on a Pi 4 or newer.

1. Copy `install-skynet-panel.sh` and the zip to the Pi (a USB stick, or download them on the Pi).
2. Open a terminal in that folder and run `bash install-skynet-panel.sh`.
3. It installs Node.js, lets the panel use USB boards, and sets the panel to **start by itself every time the Pi starts**. Say **Yes** when it asks.
4. At the end it prints the Pi's address, for example `http://192.168.1.50:8080`. Open that on any phone or computer at home. **Skynet Panel** on the Pi's own desktop just opens the panel in the Pi's browser.

| To | Type in a terminal on the Pi |
|---|---|
| Stop the panel | `sudo systemctl stop skynet-brewer` |
| Start it again | `sudo systemctl start skynet-brewer` |
| See its messages | `journalctl -u skynet-brewer -f` |

**Moving from a computer Brain to a Pi?** Install the Pi like this, then use **☰ Menu > Move Brain** to bring everything over
from the computer: Schemas, settings, Processes, pictures, saved values, logins and the brew log. See [Move Brain](119-move-brain).

## The first time

The panel asks you to create the **admin account**, then shows a **recovery code**. Save it: it's how you get back in if you forget the password. See [Login, users and passwords](10-login). To reach the panel away from home, use Tailscale: see [Installing Tailscale on Windows](00-tailscale-windows). Never open a port on your router for it.

## Making a release (for whoever builds the panel)

On a Linux computer with NSIS (`sudo apt install nsis`) and zip, run `bash tools/build-release.sh` in the panel folder. It writes every file in the table above to `release/`. You normally don't need to: on every merge GitHub builds them and attaches them to that version's Release by itself (`.github/workflows/panel-version.yml`).
