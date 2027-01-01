# MQTT and voice (Alexa, Google Home, Siri)

**Settings > MQTT and voice** (admin) connects the panel to an **MQTT broker**, a small message program such as Mosquitto on the Raspberry Pi. ESP32 boards, Tasmota plugs, Node-RED and **Home Assistant** can then read and change values. Home Assistant links the panel to **Alexa**, **Google Home** and **Apple Home (Siri)**, so you can ask "Alexa, what is the Kettle temperature?"

Step by step, from Home Assistant to "Alexa, turn on Brew Pump" (and Google Home and Siri): [Voice control with Home Assistant](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Voice_Assistant_Setup.md).

## Turn it on

1. Install Mosquitto on the Pi (steps in `docs/MQTT_AND_VOICE.md` in the panel folder).
2. In **Settings > MQTT and voice**, tick **Turn on MQTT**, then tick **How is the MQTT Broker connected**:
   - **Home network**: the broker is on your own network. Plain connection, port 1883. Then tick where it runs (the page lists **What to do** for each one, step by step):
     - **On this computer (the Brain)**: the **Broker address** is filled in as `localhost`. Mosquitto must be installed on the Brain yourself: the Skynet Setup does not install it. The steps shown are for the Brain's own computer (Windows, Raspberry Pi or Linux, or Mac).
     - **On Home Assistant**: open Home Assistant in a browser at `http://` and its address, such as `http://192.168.1.108` (versions before 2026.8 add `:8123` at the end). Install the **Mosquitto broker** app in Home Assistant (Settings > Apps; older versions call them Add-ons), add a person for the broker in Settings > People with **Allow login** on (not an administrator), and type the Home Assistant address (such as `192.168.1.108`).
     - **On another Pi or computer**: install Mosquitto there with a user and password, and type its address.

     Reserve the broker's address on your router so it never changes.
   - **Cloud (over the internet)**: the broker is a cloud MQTT service. The **Broker address** is the name the service gave you (such as `abc123.hivemq.cloud`), not a 192.168 number. Always encrypted (TLS), port 8883 unless the service gives another.

   Only the boxes for that choice show.

   On a Raspberry Pi, the first install file can install the broker for you: step [6/7] asks **Install the MQTT broker (Mosquitto) on THIS Pi?** After a **Move Brain**, step **4. MQTT** on ☰ Menu > Move Brain says whether anything needs doing: a broker that was on the old Brain itself must be installed on the new one (the steps are listed there). Type the user name and password if the broker has one.
3. Leave **Announce to Home Assistant** ticked if you want voice control.
4. Tap **Save MQTT and voice** at the bottom of the section. Nothing is kept until you do, not even Turn on MQTT. The status line shows whether it is connected.

The broker password is locked (encrypted) on the Brain with the Brain's own key, like the email app password, so a copied settings file or backup cannot be read. It never comes back to the page: the box shows **saved (type to change)**.

## What it may do

**.API is the one switch** for the web API, MQTT and voice. Set it in each Device's or Widget's Properties (its **Database and .API** box):

| .API | MQTT and voice |
|---|---|
| **Off** (the start) | Not shared |
| **Read Only** | Read it (a voice assistant hears it) |
| **Read & Control** | Read it and change it |

Hardware inputs and temperatures are always read only, and a gGlobal is never shared (it has no .API). A shared alarm can always be silenced, and every Process can always be stopped. The settings page lists every shared item with its .API, and the Processes that voice and MQTT may start (tick them there).

## Done, Override and Manual Valve Set

A pop-up or Widget button can be pressed by MQTT or by voice (Home Assistant gets a button for each):

| Command | Topic | What it presses |
|---|---|---|
| **Done** | `brewpanel/cmd/done` | Done on a pop-up showing now: a Manual valve (Opened or Closed), a Confirmation, a hose, a plain ask (also on its Alarm), a "set it by hand" ask, the "Is the manifold set correctly?" check (as Yes) |
| **Acknowledge** | `brewpanel/cmd/acknowledge` | Every ✔ Acknowledge pop-up: the blue ones on every screen, Flame Out, Brain notices |
| **Override** | `brewpanel/cmd/override` | The Override button (send a Process name, or nothing for Any) |
| **Alarm Off** | `brewpanel/cmd/alarmoff` | Turns Off the Alarm that went On first; the next one stays On until you say it again (music is left alone) |
| **Manual Valve Set** | `brewpanel/cmd/manualvalve/set` | Done on a Manual valve pop-up only |

- With none showing, nothing happens.
- With more than one showing, the oldest is answered first and the next one stays up. Or send its Name, Label or API_Name as the message.
- Pop-ups that need typing or a choice (an answer box, a reading, No Recipe Found, the Error pop-up) are left for you.
- It never turns a Manual valve by itself: turn the real valve first, then say Done.
- **Your own words:** the voice assistant decides what you say. For example, an Alexa Routine "Alexa, Roger" or "Alexa, Tally Ho" presses Acknowledge, and "Alexa, Roger Wilco" presses Done.

## When voice commands stop working

Most often the broker's address changed: a new or reset router handed out new addresses, or Home Assistant now runs on a different machine (each machine has its own address). Skynet then can't reach the broker, and the status line no longer says connected. To fix it, reserve Home Assistant's address on your router, then set **Broker address** in **Settings > MQTT and voice** to the address of the machine that is running now, and tap **Save MQTT and voice**. Run only one Home Assistant with Mosquitto at a time.

## Gravity by voice

A voice assistant may not hear "one point zero five two". An SG item (Units SG, or a Hydrometer in SG) takes **gravity points**: "set OG to 52" keeps **1.052**. 1052 works too.

## Use Voice Commands

**Use Voice Commands** (☰ Menu > Settings > MQTT and voice, also asked in the Setup Interview after Brewer Type and the Plan) says whether you talk to Skynet through Alexa, Google Home or Siri.

- **Ticked (Yes):** every Device and Widget shows its **Voice Command**, which starts the same as its Label, and a new one starts with its .API at Read & Control.
- **Not ticked (No):** Skynet shows nothing about Voice Commands. It keeps them for you behind the scenes: each one is its Label's words, and when two items have the same Label the second one gets a number at the end (**Red Pump 2**). Help still tells you all about them. A new item starts with its .API Off.
- **Turned to Yes later:** a pop-up lists every Voice Command Skynet gave a number (and any the Importer could not sort out). Double-click one to open it; its Voice Command box is red until you change it, or keep it, and Save.

The Importer asks the same question, and its answer becomes this tick when Skynet opens its file.

Every built-in Voice Command, and the names you shouldn't give your own items, is in [Reserved Voice Commands](251-reserved-voice-commands).

The full guide, with the topic list and Alexa setup, is `docs/MQTT_AND_VOICE.md`.

To shut down a Raspberry Pi running Home Assistant before you remove its power, step by step: [Shutting off the power to a Pi with Home Assistant](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Pi_Home_Assistant_Shutdown.md).

To set up automatic, encrypted backups of Home Assistant (kept on the Pi and on the cloud), step by step: [Home Assistant Automatic Backup](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Home_Assistant_Backup.md).

**Only Siri, with no Home Assistant and no MQTT:** an iPhone Shortcut can press Done, Advance and the other Brew Day buttons for free. Step by step: [Siri Shortcuts (free, no Home Assistant)](275-siri-shortcuts).
