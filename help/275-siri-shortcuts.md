# Siri Shortcuts (free, no Home Assistant)

Say **"Hey Siri, Brew Done"** and the Brew Day goes on. An iPhone, iPad, Mac or Apple Watch can press Skynet's Brew Day buttons by
voice with Apple's own **Shortcuts** app. It costs nothing, and it needs no Home Assistant, no MQTT and no hub. Siri says back what
comes next, so you can keep your hands on the brew.

It is a good fit for a **No Boil** or Extract brewer with no Interfaces: the Brew Day only needs **Advance**, **Done** and **Alarm Off**.

## What you need

- An iPhone, iPad, Mac or Apple Watch with the **Shortcuts** app (it comes with the phone).
- The phone on the **same home Wi-Fi** as the Brain.
- **Use Voice Commands** ticked on **☰ Menu > Settings > MQTT and voice**. MQTT can stay off.

## 1. Make the Voice key

On **☰ Menu > Settings > MQTT and voice**, under **Siri on an iPhone, iPad, Mac or Apple Watch**, click **Make the Voice key**.
Only an Admin can. A table shows one web address for each button:

| Shortcut name | Web address ends in | What it does |
|---|---|---|
| Brew Advance | `/api/voice/advance` | Presses Advance on the Brew Day step showing now |
| Brew Done | `/api/voice/done` | Presses Done on the pop-up waiting for it (the oldest first) |
| Brew Alarm Off | `/api/voice/alarmoff` | Turns Off the Alarm that went On first |
| Brew Status | `/api/voice/status` | Says what is waiting. It changes nothing |
| Brew Override | `/api/voice/override` | The Override button: the Brew Day goes on without waiting |
| Brew Acknowledge | `/api/voice/acknowledge` | Closes the ✔ Acknowledge pop-ups |
| Brew Valve Set | `/api/voice/valveset` | Manual Valve Set: Done on the Manual valve pop-up waiting |

For a No Boil Brew Day, make **Brew Advance**, **Brew Done**, **Brew Alarm Off** and **Brew Status**. Add the others later if you want them.

**The Voice key can only press these buttons.** It can never turn on a pump, a heater or a valve, so a lost phone can't run your
brewery. If a phone is lost, click **Make a new Voice key**: the old one stops working at once.

## 2. Try the web address first

Open Skynet Panel on the iPhone in Safari (the Brain's address, as you always do), go to **Settings > MQTT and voice** and tap **Copy**
on the **Brew Status** row. Paste it into Safari's address bar and go. The page says something like **Nothing is waiting, and no
Process is running.** If it does, the phone can reach the Brain and the key is right.

## 3. Make one Shortcut

1. On the iPhone, open **Shortcuts** and tap **+**.
2. Tap **Add Action**, type **Get Contents of URL** in the search box and tap it.
3. Tap **URL** in the action and paste the web address you copied (Copy on the **Brew Done** row, for this one).
4. In the search box at the bottom, type **Speak Text** and tap it. It speaks the **Contents of URL**, the words Skynet sends back.
5. Tap the name at the top, tap **Rename** and type **Brew Done**. Tap **Done**.

Do the same for each button, with its own web address and its own name. The first time, the iPhone asks to let Shortcuts use the local
network or connect to the Brain's address: tap **Allow** (or **Always Allow**).

## 4. Say it

Say **"Hey Siri, Brew Done"**. Skynet presses Done and Siri answers, for example **"Done: Add the malt extract. Now: Waiting for
Advance: Top off the fermentor ..."**. When nothing was waiting, nothing is pressed and Siri says so.

The name of the Shortcut is what you say, so pick words Siri won't mix up with its own, such as **Brew Done** rather than just
**Done**. On an Apple Watch and a Mac the same Shortcuts work once they sync through iCloud.

## When it does not work

- **Siri says it could not connect:** the phone is not on the home Wi-Fi, or the Brain's address changed (a new router, or the Brain
  moved to another computer). Copy the web address again from Settings and paste it into the Shortcut.
- **"Skynet did not take the Voice key":** a new Voice key was made. Copy the new web address into each Shortcut.
- **"Nothing was pressed":** the button was not showing. Say **Brew Status** to hear what Skynet is waiting for. A pop-up that needs
  typing or a choice is always answered on a screen.
- **"Too many wrong keys":** ten wrong keys in 10 minutes shut that phone out for 15 minutes.

## Other hubs and programs

The web addresses are plain: any hub or program that can call a web address (GET or POST) can press the same buttons, with the Voice
key as `?key=` or in the `X-API-Key` header. The API key works too. Home Assistant, Alexa and Google Home still use MQTT
([Voice Commands](251-reserved-voice-commands)).
