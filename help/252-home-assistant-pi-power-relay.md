# Home Assistant Pi: Power by Relay on Brew Days

Home Assistant can run on its own Raspberry Pi and be on only on brew days. The start is **by hand**: you turn the Pi on before
brewing and shut it down from its web page afterwards. With **Pi Auto Shutdown**, a relay on one of your Interface's Ports powers
the Pi, and the Brew Day does it for you: on at PreBrew, and off at the end of Clean, but only after Home Assistant has shut itself
down. Skynet never cuts its power while it is still running.

> **⚠ Electricity can kill. OakBarn Brewery and Skynet are not electricians and can give no electrical advice. Consult a Licensed Electrician.** (Rule 6.20)

![Home Assistant Pi powered by a relay](help_pictures/HA_Pi_Power_Relay.svg)

## You need

- One free **Port** on your Interface (the picture uses **D40** on the Mega).
- One **relay module** channel (opto-isolated, 5 V for a Mega), as in [Step by Step: Wire a Relay Board](215-step-by-step-wire-a-relay-board).
- A **USB-C power cable** for the Pi whose **+ wire** goes through the relay's **COM** and **NO**. Switching the 5 V side keeps the wall
  power out of it. Switch the wall power only with a relay rated for it, wired by a Licensed Electrician.
- MQTT on, connected to the Mosquitto broker on that Home Assistant ([MQTT and voice](15-mqtt-and-voice)).

## Set it up in Skynet

1. On the Build Tab, add the relay as a Device on its Interface and Port: **On/Off** > **Relay module / SSR / contactor (on-off)**
   ([Step by Step: Add a Device](207-step-by-step-add-a-device)). Give it a Label such as `HA Pi Power`.
2. **☰ Menu > Settings > MQTT and voice:** tick **Home Assistant on a Pi**, then under it **Pi Auto Shutdown**, and choose the relay
   in **Power relay**. Press **Save MQTT and voice**.

Not ticked, the Brew Day leaves Home Assistant alone.

## The Home Assistant automation

Skynet asks before it turns the power off. Home Assistant needs a small automation that answers and then shuts its Pi down. In
Home Assistant: **Settings > Automations & scenes > Create automation > Create new automation**, then **⋮ > Edit in YAML**, paste
this, and **Save**. If you changed the **Topic name** in Skynet (it starts as `brewpanel`), use yours in both topics.

```yaml
alias: Skynet shut down
description: Answers Skynet, then shuts the Pi down so its power can be turned off
triggers:
  - trigger: mqtt
    topic: brewpanel/ha/shutdown
    payload: "shut down?"
actions:
  - action: mqtt.publish
    data:
      topic: brewpanel/ha/reply
      payload: shutting down
  - delay: "00:00:05"
  - action: hassio.host_shutdown
mode: single
```

Don't press **Run** on it to try it: it really shuts Home Assistant down.

## What the Brew Day does

1. **PreBrew, first line:** the relay turns **On**. The Pi starts while you check the Recipe.
2. **PreBrew, before the Equipment check:** Skynet waits until Home Assistant's broker answers (about 2 minutes, at most 5).
3. **Clean, before the valves open to dry:** Skynet asks Home Assistant **"shut down?"**. It answers **"shutting down"** and shuts its
   Pi down. Skynet waits until the broker is gone, then **30 seconds** more.
4. Then the relay turns **Off**.

While Home Assistant is off on purpose, Settings > MQTT and voice shows it as off, not as an error. Skynet connects again by itself
when the Pi is back on. **Emergency Off** leaves this relay as it is, so a running Pi never loses its power.

## If Home Assistant does not answer

When Home Assistant does not start in 5 minutes, or does not answer "shut down?" in 60 seconds, the Process stops on that line and
**the power stays On**. The red pop-up lets you pick ([Resume after an error](247-fix-before-next-brew-day#resume-after-an-error)):

- **🔧 Fixed hardware: try line N again**: ask again (or wait again).
- **▶ Resume at the next line**: after you shut Home Assistant down from its web page yourself, this goes on to `ha_power_off`, which turns the relay Off.

## Process commands

They are in the Brew Day's PreBrew and Clean, and any Process can use them. They do nothing while **Pi Auto Shutdown** is not ticked.

| Command | What it does |
|---|---|
| `ha_power_on` | The Power relay On |
| `wait_ha 5` | Waits until Home Assistant has started, up to 5 minutes (1 to 30) |
| `shutdown_ha 60` | Asks Home Assistant to shut down (it has 60 seconds to answer, 10 to 600), waits until it is off, then 30 seconds |
| `ha_power_off` | The Power relay Off. Put it right after `shutdown_ha` |
