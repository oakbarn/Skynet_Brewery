# Reserved Voice Commands

Skynet comes with its own Voice Commands. Their names are **reserved**: they belong to Skynet, so a Device or a Widget can't
have one of them as its API_Name. Saving one is refused, the same as an API_Name another item already has. Capitals and extra
spaces don't count, so `done` and `DONE` are refused too. A Label that is a reserved name is fine on its Tab, but a voice
assistant calls that item by its Name instead.

They reach Alexa, Google Home and Siri through Home Assistant, the same way as your Devices and Widgets
(see [MQTT and voice](15-mqtt-and-voice)). Home Assistant gets a button for each one.

## Built-in commands

These names are always the same, and they are reserved:

| Voice Command | What it does |
|---|---|
| **Done** | Presses Done on the pop-up showing now: a Manual valve, a Confirmation, a hose, a plain ask, a "set it by hand" ask. With more than one showing, the oldest first. |
| **Acknowledge** | Closes every ✔ Acknowledge pop-up: the blue ones on every screen, Flame Out, Brain notices. |
| **Override** | The same as the Override button: a Process waiting or sleeping moves on. |
| **Manual Valve Set** | Done, on Manual valve pop-ups only. |
| **Alarm Off** | Turns off the alarm that went on first (music alarms are left alone). The next one stays on until you say Alarm Off again, like Done. |
| **Stop all processes** | Stops every running Process. |
| **Running processes** | Reads out the names of the Processes running now. |
| **Close Graph** | A Graph that fills the Tab (after **Open** *Graph*) goes back to its place, on every screen. Only when one of your Graphs has a Voice Command. |

## Commands made with a name

These are built from a word and the name of one of your items:

| Voice Command | What it does | Only when |
|---|---|---|
| **Start** *Process* | Starts that Process | The Process is ticked in Settings > MQTT and voice |
| **Silence** *Alarm* | Silences that alarm | The alarm's .API is on |
| **Start**, **Stop**, **Reset** *Timer* | Starts, stops or resets that timer | The timer's .API is Read & Control |
| **Turn on**, **Turn off** *API_Name* | Switches that Device or Widget | Its .API is Read & Control |
| **Turn on**, **Turn off** *Burner Voice Command* (a Gas Valve's, such as Brew Kettle Burner) | On: its Igniter on, then the gas open. Off: both off | The gas valve is Read & Control (an Igniter built into the Burner goes with it; a Stand Alone Igniter must be Read & Control too) |
| **Set** *API_Name* **to** *value* | Sets its value, for example "set OG to 52" keeps 1.052 | Its .API is Read & Control |
| **What is** *API_Name* | Reads its value | Its .API is Read Only or Read & Control |
| **Open** *Tab Voice Command* (it starts as the Tab's Name and the word Tab, such as **Open Brew House Tab**) | Every screen showing the Tabs goes to that Tab | The Tab has a Voice Command (Tab Settings; blank = none) |
| **Open** *Graph Voice Command* (such as **Open Blue Tilt Graph**; the word Graph is added only when it is not already the last word) | Every screen showing the Tabs goes to that Graph's Tab, and the Graph fills the Tab. **Close Graph** brings the Tab back | The Graph's .API is on |

Only the exact names above are refused. An API_Name that starts with one of these words is allowed, but could be mixed up. For example, a Widget with the API_Name **Start Mash**
sounds the same as **Start** for a Process named **Mash**.

## Your own words

The words you say are set in your voice assistant, not in Skynet. For example, an Alexa Routine "Alexa, Roger" can press
**Acknowledge**, and "Alexa, Roger Wilco" can press **Done**. The reserved names above are what Skynet sends to Home Assistant.

See also [API_Name: the name a Voice Command says](144-api-name-for-voice-commands).

With no Home Assistant, Siri can press the same buttons (and Advance) through an iPhone Shortcut: [Siri Shortcuts (free, no Home Assistant)](275-siri-shortcuts). The Shortcut's name is what you say, so it is not a reserved name.
