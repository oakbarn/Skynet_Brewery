# MQTT et la voix (Alexa, Google Home, Siri) {#mqtt-and-voice-alexa-google-home-siri}

**Settings > MQTT and voice** (Admin) relie le panel à un **broker MQTT**, un petit programme de messages comme Mosquitto sur le Raspberry Pi. Les cartes ESP32, les prises Tasmota, Node-RED et **Home Assistant** peuvent alors lire et changer des valeurs. Home Assistant relie le panel à **Alexa**, **Google Home** et **Apple Home (Siri)**, pour que vous puissiez demander « Alexa, what is the Kettle temperature? » (quelle est la température de la cuve ?).

## L'activer {#turn-it-on}

1. Installez Mosquitto sur le Pi (les étapes sont dans `docs/MQTT_AND_VOICE.md` dans le dossier du panel).
2. Dans **Settings > MQTT and voice**, cochez **Turn on MQTT**, puis cochez **How is the MQTT Broker connected** (comment le broker MQTT est relié) :
   - **Home network** (réseau de la maison) : le broker est sur votre propre réseau. Connexion simple, port 1883. Cochez ensuite où il tourne :
     - **On a Pi or other computer (Home Assistant)** (sur un Pi ou un autre ordinateur) : tapez l'adresse de cet ordinateur comme **Broker address** (par exemple `192.168.1.108`), avec l'utilisateur Mosquitto créé là.
     - **On this computer (the Brain)** (sur cet ordinateur, le Brain) : le **Broker address** est rempli avec `localhost`. Mosquitto doit être installé vous-même sur le Brain : le Setup Skynet ne l'installe pas.
   - **Cloud (over the internet)** (cloud, par Internet) : le broker est un service MQTT dans le cloud. Le **Broker address** est le nom que le service vous a donné (par exemple `abc123.hivemq.cloud`), pas un numéro 192.168. Toujours chiffré (TLS), port 8883 sauf si le service en donne un autre.

   Seules les cases de ce choix s'affichent. Tapez le nom d'utilisateur et le mot de passe si le broker en a un.
3. Laissez **Announce to Home Assistant** coché si vous voulez la commande vocale.
4. Touchez **Save MQTT and voice**. La ligne d'état indique s'il est connecté.

## Ce qu'il a le droit de faire {#what-it-may-do}

**.API est le seul interrupteur** pour l'API web, MQTT et la voix. Réglez-le dans les Properties de chaque Device ou Widget (sa case **Database and .API**) :

| .API | MQTT et la voix |
|---|---|
| **Off** (au départ) | Pas partagé |
| **Read Only** | Le lisent (un assistant vocal l'entend) |
| **Read & Control** | Le lisent et le changent |

Les entrées matérielles et les températures sont toujours en lecture seule, et un gGlobal n'est jamais partagé (il n'a pas de .API). Une alarme partagée peut toujours être coupée, et chaque Process peut toujours être arrêté. La page de réglages liste chaque élément partagé avec son .API, et les Processes que la voix et MQTT ont le droit de lancer (cochez-les là).

## Done, Override et Manual Valve Set {#done-override-and-manual-valve-set}

Un bouton de fenêtre ou de Widget peut être appuyé par MQTT ou par la voix (Home Assistant reçoit un bouton pour chacun) :

| Commande | Sujet (topic) | Ce qu'elle appuie |
|---|---|---|
| **Done** | `brewpanel/cmd/done` | Done sur une fenêtre affichée en ce moment : une vanne manuelle (ouverte ou fermée), une Confirmation, un tuyau, un ask simple, un ask « réglez-le à la main » |
| **Acknowledge** | `brewpanel/cmd/acknowledge` | Chaque fenêtre ✔ Acknowledge : les bleues sur chaque écran, Flame Out, les avis du Brain |
| **Override** | `brewpanel/cmd/override` | Le bouton Override (envoyez un nom de Process, ou rien pour Any) |
| **Alarm Off** | `brewpanel/cmd/alarmoff` | Met Off l'Alarm qui s'est mise On la première ; la suivante reste On jusqu'à ce que vous le redisiez (la musique continue) |
| **Manual Valve Set** | `brewpanel/cmd/manualvalve/set` | Done sur une fenêtre de vanne manuelle seulement |

- Sans fenêtre, rien ne se passe.
- Avec plus d'une fenêtre, la plus ancienne répond d'abord et la suivante reste affichée. Ou envoyez son Name, son Label ou son API_Name comme message.
- Les fenêtres qui demandent de taper ou de choisir (une case de réponse, une lecture, No Recipe Found, la fenêtre d'erreur) restent pour vous.
- Elle ne tourne jamais une vanne manuelle d'elle-même : tournez d'abord la vraie vanne, puis dites Done.
- **Vos propres mots :** l'assistant vocal décide de ce que vous dites. Par exemple, une Routine Alexa « Alexa, Roger » ou « Alexa, Tally Ho » appuie sur Acknowledge, et « Alexa, Roger Wilco » appuie sur Done.

## La densité par la voix {#gravity-by-voice}

Un assistant vocal peut mal entendre « un virgule zéro cinq deux ». Un élément SG (Units SG, ou un Hydrometer en SG) prend des **points de densité** : « set OG to 52 » garde **1,052**. 1052 marche aussi.

Chaque commande vocale intégrée, et les noms à ne pas donner à vos propres éléments, sont dans [Commandes vocales réservées](251-reserved-voice-commands).

Le guide complet, avec la liste des sujets (topics) et la configuration d'Alexa, est `docs/MQTT_AND_VOICE.md`.
