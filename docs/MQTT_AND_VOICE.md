# MQTT and voice control

The Skynet Panel can share its Devices, and the gGlobals whose **.API** is on, over **MQTT**. MQTT is a small "message board" program (a *broker*) that many brewing and home gadgets understand: ESP32 boards, Tasmota smart plugs, Node-RED and Home Assistant.

Through **Home Assistant** you can then use your voice with **Alexa, Google Home and Siri** (Apple Home).

```
 ESP32 / Tasmota / Node-RED ─┐
                             ├──>  Mosquitto (broker, on the Pi)  <──>  Skynet Panel
 Home Assistant ─────────────┘
       │
       ├── Alexa        ("Alexa, what is the HLT temperature?")
       ├── Google Home  ("Hey Google, what is the Kettle temperature?")
       └── Apple Home   ("Hey Siri, is the Red Pump on?")
```

## 1. Install Mosquitto on the Raspberry Pi

Open a terminal on the Pi (or connect with `ssh`) and type these lines one at a time.

```
sudo apt update
sudo apt install -y mosquitto mosquitto-clients
```

Make a user name and password for the broker. Replace `brewer` with any name you like; it asks for the password twice:

```
sudo mosquitto_passwd -c /etc/mosquitto/passwd brewer
sudo chown root:mosquitto /etc/mosquitto/passwd
sudo chmod 640 /etc/mosquitto/passwd
```

Tell Mosquitto to accept connections from your home network, with that password:

```
sudo nano /etc/mosquitto/conf.d/brewpanel.conf
```

Type these three lines, then press Ctrl+O, Enter, Ctrl+X to save:

```
listener 1883
allow_anonymous false
password_file /etc/mosquitto/passwd
```

Start it now and every time the Pi starts:

```
sudo systemctl enable mosquitto
sudo systemctl restart mosquitto
```

**Check it works.** Open two terminals. In the first type
`mosquitto_sub -u brewer -P YOURPASSWORD -t test`
and in the second
`mosquitto_pub -u brewer -P YOURPASSWORD -t test -m hello`.
The first one shows `hello`.

> Do not open port 1883 on your internet router. For access away from home, use Tailscale like the panel itself.

## 2. Turn on MQTT in the Skynet Panel

1. Go to **Settings**, scroll to **MQTT and voice**.
2. Tick **Turn on MQTT**.
3. **Broker address**: `localhost` when Mosquitto runs on the same Pi as the panel. Otherwise the Pi's address, for example `192.168.1.50`.
4. **Port**: leave empty (1883).
5. **User name / Password**: the ones you made above.
6. **Save MQTT and voice.** The status line turns green: *Connected to localhost:1883*.

The password is stored locked (encrypted) in `config/brewery.json` with the Brain's own key (`data/seal.key`, Skynet Rule 8.5) and is never sent to a browser.

Home Assistant 2026.8 and later answers at `http://` and its address with no port (port 80); older versions use `:8123`.

## 3. What is shared

Everything uses the **Topic name** from Settings (default `brewpanel`).

| Topic | What it is |
|---|---|
| `brewpanel/status` | `online` or `offline` (the broker sets offline if the panel stops) |
| `brewpanel/state/<name>` | The value of a gGlobal or Device. On/off things are `ON` / `OFF`. Timers are `hh:mm:ss`. |
| `brewpanel/state/<timer>/running` | `ON` while a timer runs |
| `brewpanel/processes/running` | Names of the running processes, or `none` |
| `brewpanel/set/<name>` | Send a value here to change a gGlobal or Device (see the safety rules) |
| `brewpanel/cmd/stopall` | Stops all processes |
| `brewpanel/cmd/script/<script>/start` or `/stop` | Start or stop one process |
| `brewpanel/cmd/timer/<timer>/start`, `/stop`, `/reset` | Control a timer |
| `brewpanel/cmd/done` | **Done**: presses Done on the pop-up showing now (Manual valve, Confirmation, hose, plain ask, hand-set ask, the manifold check as its Yes; never one that needs typing or a choice). Empty message (or Home Assistant's `PRESS`): the oldest first, the next stays up; or send its Name, Label or API_Name. With none showing, nothing happens. |
| `brewpanel/cmd/acknowledge` | **Acknowledge**: closes every ✔ Acknowledge pop-up (the blue ones on every screen, Flame Out, Brain notices). |
| `brewpanel/cmd/override` | **Override**: the same as the Override button. Empty: Any; or send a Process name. |
| `brewpanel/cmd/manualvalve/set` | **Manual Valve Set**: Done, on Manual valve pop-ups only. |
| `brewpanel/cmd/alarmoff` | **Alarm Off**: turns Off the Alarm that went On first; the next stays On until it is said again (Sound only Alarms, music, are left alone). Home Assistant gets an **Alarm Off** button. |

An SG item (Units SG, or a Hydrometer in SG) set through `set/<name>` or the web API takes gravity points: `52` or `1052` is kept as `1.052`.

Values are kept on the broker ("retained"), so a gadget that connects later gets the latest value straight away. **A gGlobal whose .API is Off is never shared**, the same as the web API.

Example from any computer with `mosquitto-clients`:

```
mosquitto_sub -h 192.168.1.50 -u brewer -P YOURPASSWORD -t 'brewpanel/#' -v
mosquitto_pub -h 192.168.1.50 -u brewer -P YOURPASSWORD -t brewpanel/set/gV_BoilTime_Minutes -m 75
```

## 4. Safety: what MQTT and voice may change

**.API is the one switch** for the web API, MQTT and voice (Skynet Rule 6.18). It is in every Device's and Widget's Properties, **Database and .API** box:

| .API | MQTT and voice |
|---|---|
| **Off** (the start) | Not shared |
| **Read Only** (Get) | Read it; Home Assistant (and so Google, Alexa and Siri) gets it |
| **Read & Control** (Get and Put) | Read it and change it, with the same safeguards as the web API |

Always allowed: silencing a shared alarm, stopping processes. Starting a process: only the processes ticked in **Settings > MQTT and voice**. The table there lists every shared item with its .API. A gGlobal is never shared (it has no .API, Rule 1.33).

Temperatures and other hardware inputs can never be changed from outside. A refused change is written to the panel's console with the reason.

Think twice before giving a heater or burner Read & Control: a voice assistant can mishear, and a smart speaker in another room can be talked to by anyone in the house.

## 5. Voice: Home Assistant

Alexa, Google Home and Siri do not talk MQTT themselves. **Home Assistant** sits in the middle and links to all three. It is free and runs on its own Raspberry Pi, a spare PC, or a small box like the Home Assistant Green. (It can run on the same Pi 4 as the panel with Docker, but a separate one is simpler.)

1. Install Home Assistant: <https://www.home-assistant.io/installation/>.
2. In Home Assistant: **Settings > Devices & services > Add integration > MQTT**. Enter the Skynet Panel Pi's address, port 1883, and the broker user name and password.
3. In the Skynet Panel, keep **Announce to Home Assistant** ticked and save. A device named after your panel title (for example *Skynet Panel*) appears in Home Assistant by itself, with:
   * temperatures as sensors,
   * outputs as on/off status, or as switches when their .API is Read & Control,
   * timers as sensors (plus Start / Stop / Reset buttons if allowed),
   * alarms as problem sensors plus a **Silence** button,
   * **Running processes**, **Stop all processes**, and a **Start** button for each process you allowed,
   * every Widget whose .API is on (a Value Widget as a number, a Text Widget as text ...).

Name things the way you will say them: each item's **API_Name** (its Database and .API pop-up, Skynet Rule 6.18) becomes its name in Home Assistant and on your speakers. An API_Name is Unique. An item with a blank API_Name uses its **Label**.

### Alexa (start here)

**Easy way: Home Assistant Cloud.** This is a paid subscription from Nabu Casa, about $65 a year, and it also pays for Home Assistant's development.

1. In Home Assistant: **Settings > Home Assistant Cloud**, make an account and sign in.
2. On the same page turn on **Alexa**. Open **Manage entities** (or **Settings > Voice assistants > Expose**) and tick the Skynet Panel items you want Alexa to know. Untick the rest, so Alexa's device list stays short.
3. In the **Alexa app** on your phone: **More > Skills & Games**, search **Home Assistant**, tap **Enable to use**, and sign in with the same Home Assistant Cloud account.
4. Say **"Alexa, discover devices"**, or in the Alexa app use **Devices > + > Add Device > Other > Discover**.
5. The Skynet Panel items appear in the Alexa app under **Devices**. Rename any there if Alexa mishears a name.

**Free way:** Home Assistant's guide *Amazon Alexa Smart Home Skill* (home-assistant.io/integrations/alexa.smart_home). You make your own Alexa skill in a free Amazon developer account and an AWS Lambda function. Your Home Assistant also needs a web address Amazon can reach. Plan an evening for it.

**What Alexa can do with the Skynet Panel**

| Skynet Panel item | In Alexa | Say |
|---|---|---|
| Temperature | Temperature sensor | "Alexa, what is the **HLT Temp** temperature?" |
| Output or switch with .API Read & Control | Switch | "Alexa, turn on **Red Pump**" / "turn off ..." |
| Output with .API Read Only | Shown in the app (on/off) | Check it in the Alexa app, or use it in a Routine |
| **Stop all processes**, **Silence** alarm, **Start** process | Scene | "Alexa, turn on **Stop all processes**" |
| Alarm | Can start a Routine | Alexa app **Routines**: *When* Hop alarm turns on, *Alexa says* "Add the hops" |

Alexa does not read out text or timer values (for example the *Process status* message or the *Whirlpool timer*). For those, an Alexa **Routine** can speak when something changes, or ask Home Assistant's own **Assist** app on your phone.

### Google Home

The same as Alexa: in **Home Assistant Link** (it was called Home Assistant Cloud) turn on **Google Home** under **Settings > Voice
assistants**, then in the **Google Home app** tap **Devices > + Add > Works with Google Home** (some versions: **Add > Link app or
service > Works with Google**), search **Home Assistant Cloud by Nabu Casa** and sign in. The free way is Home Assistant's
*Google Assistant* guide.

Google now answers with **Gemini** on Android phones and on speakers upgraded to **Gemini for Home**. You still say "Hey Google". On a
phone, Gemini needs a personal Google account, the same one as the Google Home app, with Gemini's Activity on. Step by step, and what
each assistant keeps: [Voice control with Home Assistant](Voice_Assistant_Setup.md), steps 7 and 11.

### Siri (Apple Home)

In Home Assistant add the **HomeKit Bridge** integration, choose the Skynet Panel items, and scan the code it shows with the Home app on your iPhone. Then "Hey Siri, what is the HLT temperature?" works, on the iPhone, iPad, Apple Watch and HomePod.

Siri Shortcuts can also call the panel's web API directly without Home Assistant: a Shortcut with **Get Contents of URL** `http://<pi address>:8080/api/items/<name>` reads any Device or Widget whose .API is on, and **Speak Text** reads it out.

### What you can say

Exact words depend on the assistant, but for example:

* "Alexa, what is the Kettle temperature?"
* "Alexa, turn on Stop all processes."
* "Hey Google, what is the Kettle temperature?"
* "Hey Siri, what is the Whirlpool timer?"
* "Alexa, turn on Silence Hop alarm."

Some assistants are shy about reading sensors that are not temperatures; Home Assistant's own Assist app (on the phone) can answer any of them.
