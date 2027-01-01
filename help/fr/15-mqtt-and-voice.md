# MQTT et la voix (Alexa, Google Home, Siri) {#mqtt-and-voice-alexa-google-home-siri}

**Settings > MQTT and voice** (Admin) relie le panel à un **broker MQTT**, un petit programme de messages comme Mosquitto sur le Raspberry Pi. Les cartes ESP32, les prises Tasmota, Node-RED et **Home Assistant** peuvent alors lire et changer des valeurs. Home Assistant relie le panel à **Alexa**, **Google Home** et **Apple Home (Siri)**, pour que vous puissiez demander « Alexa, what is the Kettle temperature? » (quelle est la température de la cuve ?).

Étape par étape, de Home Assistant jusqu'à « Alexa, turn on Brew Pump » (et Google Home et Siri) : [Voice control with Home Assistant](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Voice_Assistant_Setup.md).

## L'activer {#turn-it-on}

1. Installez Mosquitto sur le Pi (les étapes sont dans `docs/MQTT_AND_VOICE.md` dans le dossier du panel).
2. Dans **Settings > MQTT and voice**, cochez **Turn on MQTT**, puis cochez **How is the MQTT Broker connected** (comment le broker MQTT est relié) :
   - **Home network** (réseau de la maison) : le broker est sur votre propre réseau. Connexion simple, port 1883. Cochez ensuite où il tourne (la page montre **What to do**, quoi faire, étape par étape pour chacun) :
     - **On this computer (the Brain)** (sur cet ordinateur, le Brain) : le **Broker address** est rempli avec `localhost`. Mosquitto doit être installé vous-même sur le Brain : le Setup Skynet ne l'installe pas. Les étapes montrées sont celles de l'ordinateur du Brain (Windows, Raspberry Pi ou Linux, ou Mac).
     - **On Home Assistant** (sur Home Assistant) : ouvrez Home Assistant dans un navigateur à `http://` et son adresse, par exemple `http://192.168.1.108` (les versions avant 2026.8 ajoutent `:8123` à la fin). Installez l'app **Mosquitto broker** dans Home Assistant (Settings > Apps ; les anciennes versions les appellent Add-ons), ajoutez une personne pour le broker dans Settings > People avec **Allow login** activé (pas administrateur), et tapez l'adresse de Home Assistant (par exemple `192.168.1.108`).
     - **On another Pi or computer** (sur un autre Pi ou ordinateur) : installez Mosquitto dessus avec un utilisateur et un mot de passe, et tapez son adresse.

     Réservez l'adresse du broker dans votre routeur pour qu'elle ne change jamais.
   - **Cloud (over the internet)** (cloud, par Internet) : le broker est un service MQTT dans le cloud. Le **Broker address** est le nom que le service vous a donné (par exemple `abc123.hivemq.cloud`), pas un numéro 192.168. Toujours chiffré (TLS), port 8883 sauf si le service en donne un autre.

   Seules les cases de ce choix s'affichent.

   Sur un Raspberry Pi, le fichier de première installation peut installer le broker pour vous : l'étape [6/7] demande **Install the MQTT broker (Mosquitto) on THIS Pi?** (installer le broker MQTT sur CE Pi ?). Après un **Move Brain**, l'étape **4. MQTT** dans ☰ Menu > Move Brain dit s'il y a quelque chose à faire : un broker qui était sur l'ancien Brain lui-même doit être installé sur le nouveau (les étapes y sont listées). Tapez le nom d'utilisateur et le mot de passe si le broker en a un.
3. Laissez **Announce to Home Assistant** coché si vous voulez la commande vocale.
4. Touchez **Save MQTT and voice** en bas de la section. Rien n'est gardé avant, pas même Turn on MQTT. La ligne d'état indique s'il est connecté.

Le mot de passe du broker est verrouillé (chiffré) sur le Brain avec la clé du Brain, comme le mot de passe d'application de l'e-mail, donc un fichier de réglages ou une sauvegarde copié ne peut pas être lu. Il ne revient jamais à la page : la case montre **saved (type to change)**.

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
| **Done** | `brewpanel/cmd/done` | Done sur une fenêtre affichée en ce moment : une vanne manuelle (ouverte ou fermée), une Confirmation, un tuyau, un ask simple (aussi sur son Alarm), un ask « réglez-le à la main », la vérification « Le collecteur est-il bien réglé ? » (comme Oui) |
| **Acknowledge** | `brewpanel/cmd/acknowledge` | Chaque fenêtre ✔ Acknowledge : les bleues sur chaque écran, Flame Out, les avis du Brain |
| **Override** | `brewpanel/cmd/override` | Le bouton Override (envoyez un nom de Process, ou rien pour Any) |
| **Alarm Off** | `brewpanel/cmd/alarmoff` | Met Off l'Alarm qui s'est mise On la première ; la suivante reste On jusqu'à ce que vous le redisiez (la musique continue) |
| **Manual Valve Set** | `brewpanel/cmd/manualvalve/set` | Done sur une fenêtre de vanne manuelle seulement |

- Sans fenêtre, rien ne se passe.
- Avec plus d'une fenêtre, la plus ancienne répond d'abord et la suivante reste affichée. Ou envoyez son Name, son Label ou son API_Name comme message.
- Les fenêtres qui demandent de taper ou de choisir (une case de réponse, une lecture, No Recipe Found, la fenêtre d'erreur) restent pour vous.
- Elle ne tourne jamais une vanne manuelle d'elle-même : tournez d'abord la vraie vanne, puis dites Done.
- **Vos propres mots :** l'assistant vocal décide de ce que vous dites. Par exemple, une Routine Alexa « Alexa, Roger » ou « Alexa, Tally Ho » appuie sur Acknowledge, et « Alexa, Roger Wilco » appuie sur Done.

## Quand les commandes vocales ne marchent plus {#when-voice-commands-stop-working}

Le plus souvent, l'adresse du broker a changé : un routeur neuf ou remis à zéro a donné de nouvelles adresses, ou Home Assistant tourne maintenant sur une autre machine (chaque machine a sa propre adresse). Skynet ne joint alors plus le broker, et la ligne d'état n'indique plus qu'il est connecté. Pour réparer : réservez l'adresse de Home Assistant dans votre routeur, puis mettez dans **Broker address** de **Settings > MQTT and voice** l'adresse de la machine qui tourne maintenant, et touchez **Save MQTT and voice**. Ne faites tourner qu'un seul Home Assistant avec Mosquitto à la fois.

## La densité par la voix {#gravity-by-voice}

Un assistant vocal peut mal entendre « un virgule zéro cinq deux ». Un élément SG (Units SG, ou un Hydrometer en SG) prend des **points de densité** : « set OG to 52 » garde **1,052**. 1052 marche aussi.

## Use Voice Commands

**Use Voice Commands** (☰ Menu > Settings > MQTT and voice, aussi demandé dans le Setup Interview après Brewer Type et le Plan) dit si vous parlez à Skynet par Alexa, Google Home ou Siri.

- **Coché (Oui) :** chaque Device et Widget montre sa **Voice Command**, qui commence comme son Label, et un nouveau commence avec son .API à Read & Control.
- **Pas coché (Non) :** Skynet ne montre rien sur les Voice Commands. Il les garde pour vous en coulisse : chacune est le texte de son Label, et quand deux éléments ont le même Label, le second reçoit un numéro à la fin (**Red Pump 2**). L'Aide en parle toujours. Un nouvel élément commence avec son .API à Off.
- **Passé à Oui plus tard :** une fenêtre liste chaque Voice Command à laquelle Skynet a ajouté un numéro (et celles que l'Importer n'a pas pu régler). Double-cliquez sur une ligne pour l'ouvrir ; sa case Voice Command est rouge jusqu'à ce que vous la changiez, ou la gardiez, et fassiez Save.

L'Importer pose la même question, et sa réponse devient cette case quand Skynet ouvre son fichier.

Chaque commande vocale intégrée, et les noms à ne pas donner à vos propres éléments, sont dans [Commandes vocales réservées](251-reserved-voice-commands).

Le guide complet, avec la liste des sujets (topics) et la configuration d'Alexa, est `docs/MQTT_AND_VOICE.md`.

Pour éteindre un Raspberry Pi qui fait tourner Home Assistant avant de couper son alimentation, étape par étape : [Shutting off the power to a Pi with Home Assistant](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Pi_Home_Assistant_Shutdown.md).

Pour configurer les sauvegardes automatiques et chiffrées de Home Assistant (gardées sur le Pi et dans le cloud), étape par étape : [Home Assistant Automatic Backup](https://github.com/oakbarn/Skynet_Brewery/blob/claude/project-thread-vzxi0a/docs/Home_Assistant_Backup.md).

**Seulement Siri, sans Home Assistant ni MQTT :** un Raccourci iPhone peut appuyer sur Done, Advance et les autres boutons du Brew Day, gratuitement. Étape par étape : [Raccourcis Siri (gratuit, sans Home Assistant)](275-siri-shortcuts).
