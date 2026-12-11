# Voice control with Home Assistant (Alexa, Google Home, Siri)

Step by step: say "Alexa, turn on Brew Pump" (or Hey Google, or Hey Siri) and a Skynet Device turns on.

Skynet talks to **Home Assistant** over **MQTT**. Home Assistant then talks to Alexa, Google Home and Apple Home (Siri).

```
 Skynet Brain  <──MQTT──>  Home Assistant (with Mosquitto)  ──>  Alexa / Google Home / Siri
```

The steps below use a Raspberry Pi 4 running Home Assistant, a Device called **Brew Pump**, and `192.168.1.x` for the
Home Assistant Pi's address. Use your own Device names and address.

## What you need

- Home Assistant running on its own Raspberry Pi (or other computer), with its address reserved on your router so it never changes.
- Home Assistant 2026.8 or later opens at `http://192.168.1.x` with **no port**. Older versions open at `http://192.168.1.x:8123`.
- For Alexa and Google Home: a **Home Assistant Link** subscription (see step 4). Siri is free.

## 1. Get Home Assistant ready

1. **Mosquitto broker:** in Home Assistant, **Settings > Apps** (older versions call them Add-ons) > **Install app** > **Mosquitto broker** > **Install**, then **Start**. Turn on **Start on boot**.
2. **A person for Skynet:** **Settings > People > Add person**, name it `skynet`, turn on **Allow login**, give it a password. Leave **Administrator** off. Skynet logs in to the broker with this name and password.

## 2. Connect Skynet to Home Assistant

1. In Skynet: **Settings > MQTT and voice**.
2. Tick **Turn on MQTT**.
3. **How is the MQTT Broker connected:** tick **Home network**, then **On Home Assistant**.
4. **Broker address:** `192.168.1.x`, port `1883`.
5. **User name / Password:** the `skynet` person from step 1.
6. Leave **Announce to Home Assistant** ticked.
7. **Save MQTT and voice.** The status line says it is connected.
8. For each Device you want to control by voice: open its **Properties** > **Database and .API** box, set **.API** to **Read & Control**, and give it a short **API_Name** you will say out loud, such as `Brew Pump`. Save.

## 3. Add Skynet in Home Assistant

1. **Settings > Devices & services**. MQTT usually shows as **Discovered**: click **Add**. If not: **Add integration > MQTT** and pick the **Mosquitto broker** app.
2. Open **MQTT > Devices**. Skynet shows as one device, named after your panel title (**Skynet Brew Panel** unless you changed it), made by **OakBarn**.
3. Click it. You can rename it (for example to your brewery's name) and give it an **Area**, such as **Brewery**.
4. It shows your Devices (for example the **Brew Pump** switch), the buttons **Acknowledge**, **Alarm Off**, **Done**, **Manual Valve Set**, **Override** and **Stop all processes**, and the **Running processes** sensor.

Flip **Brew Pump** on and off here first. If the real pump follows, Skynet and Home Assistant are talking.

## 4. Why Alexa and Google need Home Assistant Link

Amazon and Google talk to your Home Assistant from the internet. **Home Assistant Link** (it was called Home Assistant Cloud, by Nabu Casa) makes that safe link for you: no open ports on your router, no web certificates. It is a paid subscription (about $6.50 a month in the US when this was written) with a free 1-month trial, and it pays for Home Assistant's development.

**The free way usually fails at home.** It needs a free web name (such as DuckDNS), a certificate, and a port opened on your router. That only works when your internet gives your house a **real public IP address**. Many home internet services do not: most 5G and satellite home internet (for example T-Mobile 5G Home Internet or Starlink) share one address among many homes (called **CGNAT**), so a port on your router can never be reached from outside. Ask your internet company before you try.

If you try the free way anyway: Home Assistant 2026 **ignores** the `http:` lines in its YAML file (it shows a repair saying they are ignored). Port and SSL are set in **Settings > System > Network > HTTP server** instead.

To start Home Assistant Link: **Settings > Home Assistant Link** (older versions: **Home Assistant Cloud**) and make an account.

## 5. Choose what voice assistants can see

1. **Settings > Voice assistants > Expose** tab.
2. Leave **Expose new entities** **off** for Amazon Alexa and Google Home, so only what you pick shows up.
3. Click **Brew Pump**. Turn on **Assist**, **Amazon Alexa** and **Google Home** (and Apple, if shown).
4. **Add alias** `Brew Pump`. Turn **off** the long default name (panel title + Device name), so the assistant uses the short one you say.
5. Do the same for each Device you want by voice.

We recommend **not** exposing **Stop all processes** to Alexa or Google: a misheard word could stop your brew.

## 6. Alexa

1. On your **phone**, open the **Alexa app** > **More** > **Alexa+ Store** (older apps: **Skills & Games**).
2. Search **Home Assistant** (blue house, by Home Assistant) > **Enable to use**.
3. Sign in with your **Home Assistant Link** login.
4. Say **"Alexa, discover devices"**.
5. Try **"Alexa, turn on Brew Pump."**

Good to know:
- Enabling the skill only works from the phone app. The Alexa PC app is gone, and the alexa.amazon.com web page can't enable skills. The skill search can be poor: type the full name.
- **Old devices** you no longer use: Alexa app > **Devices** > **Device Type** > **Other**, open each one and delete it. There is no delete-all.

## 7. Google Home

1. On your phone, open the **Google Home app** > **+** > **Device** > **Works with Google Home**.
2. Search **Home Assistant Cloud by Nabu Casa** and sign in with your **Home Assistant Link** login.
3. **Brew Pump** shows under the **four squares** (all devices) view, not under Favorites.
4. Try **"Hey Google, turn on Brew Pump."** It works on a Google TV too.

## 8. Siri (Apple Home): free, no Home Assistant Link

1. In Home Assistant: **Settings > Devices & services > Add integration > HomeKit Bridge** (not *HomeKit Device*).
2. Include only the **Switch** domain. You can add **Button** or **Input boolean** later with the bridge's **Configure**.
3. Open **Notifications** in Home Assistant: it shows a QR code.
4. On the iPhone: **Home** app > **+** > **Add Accessory**, scan the code, and finish the steps.
5. Rename the accessory to **Brew Pump** and put it in a room, such as **Brewery**.
6. Try **"Hey Siri, turn on Brew Pump"**, or hold the side button and say it.

Good to know:
- Siri reaches the Brew Pump only on your **home Wi-Fi**, unless you have an Apple TV or HomePod at home as a home hub.
- "Hey Siri" needs **Talk to Siri** turned on in the iPhone's Siri settings.

## 9. Adding more Devices later

1. In Skynet: set the Device's **.API** to **Read & Control** and give it a short **API_Name**.
2. In Home Assistant: **Settings > Voice assistants > Expose**, turn it on with a short alias (step 5).
3. **Alexa:** say "Alexa, discover devices". **Google:** picks it up by itself. **Siri:** add its domain in the HomeKit Bridge **Configure** if it is not a Switch.

## 10. When voice commands stop working

The most common cause is that **the broker's address changed**. Skynet sends everything to the **Broker address** in
**Settings > MQTT and voice**. If Home Assistant (with Mosquitto) now has a different address, Skynet can't reach it. Alexa,
Google and Siri still answer, but nothing reaches Skynet, and the status line on the MQTT and voice page no longer says connected.

This happens when:
- **You change or reset your router.** A new router, or one put back to its factory settings, hands out new addresses and forgets your reservations.
- **You switch which machine runs Home Assistant**, for example from a Pi to a PC plugged into the same network cable. Each machine has its own address.

To fix it:
1. Find Home Assistant's address now: in your router's list of connected devices, or in Home Assistant at **Settings > System > Network**.
2. **Reserve** that address on your router (often called Address Reservation or DHCP Reservation), so it never changes again.
3. In Skynet: **Settings > MQTT and voice** > **Broker address** = that address > **Save MQTT and voice**. The status line says it is connected.
4. Run only **one** Home Assistant with Mosquitto at a time.

If you moved to a **different** Home Assistant (a new install or another machine), it has its own settings: do steps 1, 3 and 5 to 8 again on it.

More about what MQTT and voice may change: Help page **MQTT and voice**, and [MQTT and voice](MQTT_AND_VOICE.md).
