# Pi de Home Assistant : alimenté par un relais les jours de brassage {#home-assistant-pi-power-by-relay-on-brew-days}

Home Assistant peut tourner sur son propre Raspberry Pi et n'être allumé que les jours de brassage. Au départ, c'est **à la main** :
vous allumez le Pi avant de brasser et vous l'éteignez depuis sa page web ensuite. Avec **Pi Auto Shutdown**, un relais sur l'un des
Ports de votre Interface alimente le Pi, et le Brew Day le fait pour vous : allumé au PreBrew, et éteint à la fin du Clean, mais
seulement après que Home Assistant s'est éteint lui-même. Skynet ne coupe jamais son alimentation tant qu'il tourne encore.

> **⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil en électricité. Consultez un électricien qualifié.** (Règle 6.20)

![Pi de Home Assistant alimenté par un relais](help_pictures/HA_Pi_Power_Relay.svg)

## Il vous faut {#you-need}

- Un **Port** libre sur votre Interface (l'image utilise **D40** sur la Mega).
- Un canal de **module relais** (opto-isolé, 5 V pour une Mega), comme dans [Pas à pas : câbler une carte relais](215-step-by-step-wire-a-relay-board).
- Un **câble d'alimentation USB-C** pour le Pi dont le **fil +** passe par **COM** et **NO** du relais. Commuter le côté 5 V garde le
  courant du secteur en dehors. Ne commutez le secteur qu'avec un relais prévu pour, câblé par un électricien qualifié.
- MQTT allumé, connecté au broker Mosquitto de ce Home Assistant ([MQTT et voix](15-mqtt-and-voice)).

## Le régler dans Skynet {#set-it-up-in-skynet}

1. Sur le Build Tab, ajoutez le relais comme Device sur son Interface et son Port : **On/Off** > **Relay module / SSR / contactor (on-off)**
   ([Pas à pas : ajouter un Device](207-step-by-step-add-a-device)). Donnez-lui un Label comme `HA Pi Power`.
2. **☰ Menu > Settings > MQTT and voice :** cochez **Home Assistant on a Pi**, puis dessous **Pi Auto Shutdown**, et choisissez le relais
   dans **Power relay**. Appuyez sur **Save MQTT and voice**.

Non coché, le Brew Day laisse Home Assistant tranquille.

## L'automatisation de Home Assistant {#the-home-assistant-automation}

Skynet demande avant de couper l'alimentation. Home Assistant a besoin d'une petite automatisation qui répond puis éteint son Pi. Dans
Home Assistant : **Settings > Automations & scenes > Create automation > Create new automation**, puis **⋮ > Edit in YAML**, collez
ceci, et **Save**. Si vous avez changé le **Topic name** dans Skynet (il commence à `brewpanel`), mettez le vôtre dans les deux topics.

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

N'appuyez pas sur **Run** pour l'essayer : il éteint vraiment Home Assistant.

## Ce que fait le Brew Day {#what-the-brew-day-does}

1. **PreBrew, première ligne :** le relais passe à **On**. Le Pi démarre pendant que vous vérifiez la Recipe.
2. **PreBrew, avant l'Equipment check :** Skynet attend que le broker de Home Assistant réponde (environ 2 minutes, 5 au plus).
3. **Clean, avant que les vannes s'ouvrent pour sécher :** Skynet demande à Home Assistant **"shut down?"**. Il répond **"shutting down"**
   et éteint son Pi. Skynet attend que le broker soit parti, puis encore **30 secondes**.
4. Ensuite le relais passe à **Off**.

Tant que Home Assistant est éteint exprès, Settings > MQTT and voice le montre éteint, pas en erreur. Skynet se reconnecte tout seul
quand le Pi est rallumé. **Emergency Off** laisse ce relais tel quel, pour qu'un Pi en marche ne perde jamais son alimentation.

## Si Home Assistant ne répond pas {#if-home-assistant-does-not-answer}

Quand Home Assistant ne démarre pas en 5 minutes, ou ne répond pas à "shut down?" en 60 secondes, le Process s'arrête sur cette ligne et
**l'alimentation reste On**. La fenêtre rouge vous laisse choisir ([Reprendre après une erreur](247-fix-before-next-brew-day#resume-after-an-error)) :

- **🔧 Fixed hardware: try line N again** : demander encore (ou attendre encore).
- **▶ Resume at the next line** : après avoir éteint Home Assistant vous-même depuis sa page web, cela passe à `ha_power_off`, qui met le relais à Off.

## Commandes de Process {#process-commands}

Elles sont dans le PreBrew et le Clean du Brew Day, et tout Process peut les utiliser. Elles ne font rien tant que **Pi Auto Shutdown** n'est pas coché.

| Commande | Ce qu'elle fait |
|---|---|
| `ha_power_on` | Le Power relay à On |
| `wait_ha 5` | Attend que Home Assistant ait démarré, jusqu'à 5 minutes (1 à 30) |
| `shutdown_ha 60` | Demande à Home Assistant de s'éteindre (il a 60 secondes pour répondre, 10 à 600), attend qu'il soit éteint, puis 30 secondes |
| `ha_power_off` | Le Power relay à Off. Mettez-la juste après `shutdown_ha` |
