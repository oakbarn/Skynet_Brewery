# Siri Shortcuts (free, no Home Assistant)

Say **"Hey Siri, Step Complete"** and the Brew Day goes on. An iPhone, iPad, Mac or Apple Watch can press Skynet's Brew Day buttons by
voice with Apple's own **Shortcuts** app. It costs nothing, and it needs no Home Assistant, no MQTT and no hub. Siri says back what
comes next, so you can keep your hands on the brew.

It is a good fit for a **No Boil** or Extract brewer with no Interfaces: one Shortcut, **Step Complete**, is enough for the whole Brew Day.
It presses **Done** on the pop-up waiting for you, or else **Advance** on the step showing. One press does one thing, and it never skips
a timer or a temperature wait.

## What you need

- An iPhone, iPad, Mac or Apple Watch with the **Shortcuts** app (it comes with the phone).
- The phone on the **same home Wi-Fi** as the Brain.
- Nothing to turn on: Siri is always ready. MQTT can stay off.

## 1. Copy the Siri setup address on the phone

Skynet makes the Voice key by itself. On the iPhone, open Skynet Panel in Safari (the Brain's address, as you always do), sign in as an
Admin and open **☰ Menu > Siri Shortcuts**. (The Setup Interview can open this page for you when it is finished.) Tap **Copy the Siri
setup address**. It is the Brain's address with the Voice key in it, such as `http://192.168.1.20:8080/api/voice/v...`.

**The Voice key can only press the voice buttons.** It can never turn on a pump, a heater or a valve, so a lost phone can't run your
brewery. If a phone is lost, click **Make a new Voice key**: the old one stops working at once, and each phone pastes the new Siri setup
address again.

## 2. Add the Shortcuts

Every Shortcut is ready-made where the page shows **➕ Add**: tap it, tap **Add Shortcut**, and paste the Siri setup address when it asks
for it. Nothing else to type.

| Shortcut name | What it does |
|---|---|
| Step Complete | Finishes the step waiting now: Done on its pop-up, or else Advance |
| Brew Advance | Presses Advance on the Brew Day step showing now |
| Brew Done | Presses Done on the pop-up waiting for it (the oldest first) |
| Brew Alarm Off | Turns Off the Alarm that went On first |
| Brew Status | Says what is waiting. It changes nothing |
| Brew Override | The Override button: the Brew Day goes on without waiting |
| Brew Acknowledge | Closes the ✔ Acknowledge pop-ups |
| Brew Valve Set | Manual Valve Set: Done on the Manual valve pop-up waiting |
| Siri Setup Complete | Tells Skynet this phone is set up. It changes nothing in the brewery |
| Skynet | One Shortcut for all: say "Hey Siri, Skynet", Siri asks what to do, and you say Step Complete, Alarm Off, Status ... |

Start with **Step Complete** and **Siri Setup Complete**. **Brew Alarm Off** and **Brew Status** are handy too.

**By hand** (when there is no ➕ Add, or on a Mac): tap **Copy** on the row, then in **Shortcuts** tap **+**, add **Get Contents of
URL**, paste the web address into **URL**, add **Speak Text**, and rename the Shortcut to its name (Step Complete, for example). The
first time, the iPhone asks to let Shortcuts use the local network: tap **Allow**.

Each web address ends with its button: `/step`, `/advance`, `/done`, `/alarmoff`, `/status`, `/override`, `/acknowledge`,
`/valveset`, `/setup` (Siri Setup Complete, with `?phone=` and the phone's name), and `/say?words=` (the words of the one Shortcut for
all).

## 3. Say "Hey Siri, Siri Setup Complete"

Siri answers **"Siri setup complete. Skynet knows iPhone is set."** and the Siri Shortcuts page turns green at once, listing the phone
and when it was set up. Nothing in the brewery changes. If nothing comes, see below.

## 4. Brew

Say **"Hey Siri, Step Complete"**. Skynet presses Done (or Advance) and Siri answers, for example **"Done: Add the malt extract. Now:
Waiting for Advance: Top off the fermentor ..."**. When nothing was waiting, nothing is pressed and Siri says so.

The name of the Shortcut is what you say, so pick words Siri won't mix up with its own, such as **Step Complete** or **Brew Done** rather
than just **Done**. On an Apple Watch and a Mac the same Shortcuts work once they sync through iCloud.

## When it does not work

- **Siri says it could not connect, or the page never turns green:** the phone is not on the same Wi-Fi as the Brain; the phone did
  not allow Shortcuts to use the local network (Settings > Privacy & Security > Local Network); the address was copied while Skynet was
  open as localhost; or the Brain's address changed (a new router, or the Brain
  moved to another computer). Copy the Siri setup address again and paste it into each Shortcut.
- **"Skynet did not take the Voice key":** a new Voice key was made. Paste the new Siri setup address into each Shortcut.
- **"Skynet did not understand":** the Skynet Shortcut heard words it does not know. Say Step Complete, Alarm Off or Status.
- **"Nothing was pressed":** the button was not showing. Say **Brew Status** to hear what Skynet is waiting for. A pop-up that needs
  typing or a choice is always answered on a screen.
- **"Too many wrong keys":** ten wrong keys in 10 minutes shut that phone out for 15 minutes.

## Other hubs and programs

The web addresses are plain: any hub or program that can call a web address (GET or POST) can press the same buttons, with the Voice
key as `?key=` or in the `X-API-Key` header. The API key works too.

## Voice Commands with Home Assistant instead

Siri Shortcuts only press the Brew Day buttons. To switch a pump or a valve by voice ("Alexa, turn on the Brew Pump"), or to use Alexa or
Google Home, you need **Home Assistant**, a free home automation program, with MQTT. It involves:

- **A second small computer** that stays on during brewing: usually a Raspberry Pi 4 (or newer) with its power supply and a good
  memory card or SSD. Home Assistant runs on it.
- **Setting up Home Assistant**: install it, add the Mosquitto broker app and a user for Skynet, then turn on MQTT in Skynet
  ([MQTT and voice](15-mqtt-and-voice)).
- **A service for Alexa or Google Home**: they reach Home Assistant over the internet, through Home Assistant Cloud (a paid monthly
  service) or a setup of your own. Siri through Home Assistant uses its HomeKit Bridge.
- **Tick Use Voice Commands**: each Device and Widget then has a Voice Command ([Voice Commands](251-reserved-voice-commands)).
