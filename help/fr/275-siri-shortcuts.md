# Raccourcis Siri (gratuit, sans Home Assistant) {#siri-shortcuts-free-no-home-assistant}

Dites **« Dis Siri, Step Complete »** et le Brew Day continue. Un iPhone, un iPad, un Mac ou une Apple Watch peut appuyer sur les boutons du
Brew Day de Skynet à la voix avec l'app **Raccourcis** (Shortcuts) d'Apple. C'est gratuit, et il ne faut ni Home Assistant, ni MQTT,
ni hub. Siri vous dit ce qui vient ensuite, vous gardez donc les mains sur le brassin.

C'est idéal pour un brasseur **No Boil** ou Extract sans Interfaces : un seul Raccourci, **Step Complete**, suffit pour tout le Brew
Day. Il appuie sur **Done** dans la fenêtre qui vous attend, sinon sur **Advance** à l'étape affichée. Un appui fait une seule chose, et
il ne saute jamais une minuterie ni une attente de température.

## Ce qu'il faut {#what-you-need}

- Un iPhone, iPad, Mac ou Apple Watch avec l'app **Raccourcis** (elle est fournie avec le téléphone).
- Le téléphone sur le **même Wi-Fi de la maison** que le Brain.
- Rien à allumer : Siri est toujours prêt. MQTT peut rester éteint.

## 1. Copier l'adresse de réglage Siri sur le téléphone {#1-copy-the-siri-setup-address-on-the-phone}

Skynet fait la Voice key tout seul. Sur l'iPhone, ouvrez Skynet Panel dans Safari (l'adresse du Brain, comme d'habitude), connectez-vous
en Admin et ouvrez **☰ Menu > Siri Shortcuts**. (Le Setup Interview peut ouvrir cette page pour vous quand il est fini.) Touchez **Copy
the Siri setup address**. C'est l'adresse du Brain avec la Voice key dedans, par exemple `http://192.168.1.20:8080/api/voice/v...`.

**La Voice key ne peut appuyer que sur les boutons vocaux.** Elle ne peut jamais allumer une pompe, une chauffe ou une vanne : un
téléphone perdu ne peut donc pas faire tourner votre brasserie. Si un téléphone est perdu, cliquez **Make a new Voice key** : l'ancienne
ne marche plus tout de suite, et chaque téléphone recolle la nouvelle adresse de réglage Siri.

## 2. Ajouter les Raccourcis {#2-add-the-shortcuts}

Chaque Raccourci est tout prêt là où la page montre **➕ Add** : touchez-le, touchez **Ajouter le raccourci**, et collez l'adresse de
réglage Siri quand il la demande. Rien d'autre à taper.

| Nom du Raccourci | Ce qu'il fait |
|---|---|
| Step Complete | Termine l'étape qui attend : Done dans sa fenêtre, sinon Advance |
| Brew Advance | Appuie sur Advance à l'étape du Brew Day affichée |
| Brew Done | Appuie sur Done dans la fenêtre qui l'attend (la plus ancienne d'abord) |
| Brew Alarm Off | Éteint l'Alarm allumée la première |
| Brew Status | Dit ce qui attend. Ne change rien |
| Brew Override | Le bouton Override : le Brew Day continue sans attendre |
| Brew Acknowledge | Ferme les fenêtres ✔ Acknowledge |
| Brew Valve Set | Manual Valve Set : Done dans la fenêtre de la vanne manuelle qui attend |
| Siri Setup Complete | Dit à Skynet que ce téléphone est réglé. Ne change rien dans la brasserie |
| Skynet | Un Raccourci pour tout : dites « Dis Siri, Skynet », Siri demande quoi faire, et vous dites Step Complete, Alarm Off, Status ... |

Commencez par **Step Complete** et **Siri Setup Complete**. **Brew Alarm Off** et **Brew Status** sont pratiques aussi.

**À la main** (quand il n'y a pas de ➕ Add, ou sur un Mac) : touchez **Copy** sur la ligne, puis dans **Raccourcis** touchez **+**,
ajoutez **Obtenir le contenu de l'URL** (Get Contents of URL), collez l'adresse web dans **URL**, ajoutez **Énoncer le texte** (Speak
Text), et renommez le Raccourci de son nom (Step Complete, par exemple). La première fois, l'iPhone demande de laisser Raccourcis
utiliser le réseau local : touchez **Autoriser**.

Chaque adresse web finit par son bouton : `/step`, `/advance`, `/done`, `/alarmoff`, `/status`, `/override`, `/acknowledge`,
`/valveset`, `/setup` (Siri Setup Complete, avec `?phone=` et le nom du téléphone), et `/say?words=` (les mots du Raccourci pour tout).

## 3. Dites « Dis Siri, Siri Setup Complete » {#3-say-hey-siri-siri-setup-complete}

Siri répond **« Siri setup complete. Skynet knows iPhone is set. »** et la page Siri Shortcuts devient verte tout de suite, avec le
téléphone et quand il a été réglé. Rien ne change dans la brasserie. Si rien ne vient, voir plus bas.

## 4. Brassez {#4-brew}

Dites **« Dis Siri, Step Complete »**. Skynet appuie sur Done (ou Advance) et Siri répond, par exemple **« Done: Add the malt extract.
Now: Waiting for Advance: Top off the fermentor ... »**. Si rien n'attendait, rien n'est appuyé et Siri le dit.

Le nom du Raccourci est ce que vous dites : choisissez des mots que Siri ne confondra pas avec les siens, comme **Step Complete** ou
**Brew Done** plutôt que **Done** tout seul. Sur une Apple Watch et un Mac, les mêmes Raccourcis marchent une fois synchronisés par iCloud.

## Quand ça ne marche pas {#when-it-does-not-work}

- **Siri dit qu'il n'a pas pu se connecter, ou la page ne devient jamais verte :** le téléphone n'est pas sur le même Wi-Fi que le
  Brain ; le téléphone n'a pas permis à Raccourcis d'utiliser le réseau local (Réglages > Confidentialité et sécurité > Réseau local) ;
  l'adresse a été copiée pendant que Skynet était ouvert en localhost ; ou l'adresse du Brain a changé (un nouveau routeur, ou le Brain
  sur un autre ordinateur). Recopiez l'adresse de réglage Siri et collez-la dans chaque Raccourci.
- **« Skynet did not take the Voice key » :** une nouvelle Voice key a été faite. Collez la nouvelle adresse de réglage Siri dans chaque Raccourci.
- **« Skynet did not understand » :** le Raccourci Skynet a entendu des mots qu'il ne connaît pas. Dites Step Complete, Alarm Off ou Status.
- **« Nothing was pressed » :** le bouton n'était pas affiché. Dites **Brew Status** pour entendre ce que Skynet attend. Une fenêtre où
  il faut taper ou choisir se règle toujours sur un écran.
- **« Too many wrong keys » :** dix mauvaises clés en 10 minutes bloquent ce téléphone pendant 15 minutes.

## Autres hubs et programmes {#other-hubs-and-programs}

Les adresses web sont simples : tout hub ou programme qui sait appeler une adresse web (GET ou POST) peut appuyer sur les mêmes boutons,
avec la Voice key en `?key=` ou dans l'en-tête `X-API-Key`. L'API key marche aussi.

## Les Voice Commands avec Home Assistant à la place {#voice-commands-with-home-assistant-instead}

Les Raccourcis Siri n'appuient que sur les boutons du Brew Day. Pour allumer une pompe ou une vanne à la voix (« Alexa, allume la Brew
Pump »), ou pour utiliser Alexa ou Google Home, il faut **Home Assistant**, un programme domotique gratuit, avec MQTT. Cela demande :

- **Un second petit ordinateur** allumé pendant le brassage : souvent un Raspberry Pi 4 (ou plus récent) avec son alimentation et une
  bonne carte mémoire ou un SSD. Home Assistant tourne dessus.
- **Installer Home Assistant** : l'installer, ajouter l'app Mosquitto broker et un utilisateur pour Skynet, puis allumer MQTT dans
  Skynet ([MQTT et voix](15-mqtt-and-voice)).
- **Un service pour Alexa ou Google Home** : ils joignent Home Assistant par internet, avec Home Assistant Cloud (un service payant au
  mois) ou une installation à vous. Siri par Home Assistant passe par son HomeKit Bridge.
- **Cocher Use Voice Commands** : chaque Device et Widget a alors une Voice Command ([Voice Commands](251-reserved-voice-commands)).
