# Raccourcis Siri (gratuit, sans Home Assistant) {#siri-shortcuts-free-no-home-assistant}

Dites **« Dis Siri, Brew Done »** et le Brew Day continue. Un iPhone, un iPad, un Mac ou une Apple Watch peut appuyer sur les boutons du
Brew Day de Skynet à la voix avec l'app **Raccourcis** (Shortcuts) d'Apple. C'est gratuit, et il ne faut ni Home Assistant, ni MQTT,
ni hub. Siri vous dit ce qui vient ensuite, vous gardez donc les mains sur le brassin.

C'est idéal pour un brasseur **No Boil** ou Extract sans Interfaces : le Brew Day n'a besoin que de **Advance**, **Done** et **Alarm Off**.

## Ce qu'il faut {#what-you-need}

- Un iPhone, iPad, Mac ou Apple Watch avec l'app **Raccourcis** (elle est fournie avec le téléphone).
- Le téléphone sur le **même Wi-Fi de la maison** que le Brain.
- **Use Voice Commands** coché dans **☰ Menu > Settings > MQTT and voice**. MQTT peut rester éteint.

## 1. Faire la Voice key {#1-make-the-voice-key}

Dans **☰ Menu > Settings > MQTT and voice**, sous **Siri on an iPhone, iPad, Mac or Apple Watch**, cliquez **Make the Voice key**.
Seul un Admin peut le faire. Un tableau montre une adresse web pour chaque bouton :

| Nom du Raccourci | L'adresse web finit par | Ce qu'il fait |
|---|---|---|
| Brew Advance | `/api/voice/advance` | Appuie sur Advance à l'étape du Brew Day affichée |
| Brew Done | `/api/voice/done` | Appuie sur Done dans la fenêtre qui l'attend (la plus ancienne d'abord) |
| Brew Alarm Off | `/api/voice/alarmoff` | Éteint l'Alarm allumée la première |
| Brew Status | `/api/voice/status` | Dit ce qui attend. Ne change rien |
| Brew Override | `/api/voice/override` | Le bouton Override : le Brew Day continue sans attendre |
| Brew Acknowledge | `/api/voice/acknowledge` | Ferme les fenêtres ✔ Acknowledge |
| Brew Valve Set | `/api/voice/valveset` | Manual Valve Set : Done dans la fenêtre de la vanne manuelle qui attend |

Pour un Brew Day No Boil, faites **Brew Advance**, **Brew Done**, **Brew Alarm Off** et **Brew Status**. Ajoutez les autres plus tard si vous voulez.

**La Voice key ne peut appuyer que sur ces boutons.** Elle ne peut jamais allumer une pompe, une chauffe ou une vanne : un téléphone
perdu ne peut donc pas faire tourner votre brasserie. Si un téléphone est perdu, cliquez **Make a new Voice key** : l'ancienne ne
marche plus tout de suite.

## 2. Essayez d'abord l'adresse web {#2-try-the-web-address-first}

Ouvrez Skynet Panel sur l'iPhone dans Safari (l'adresse du Brain, comme d'habitude), allez dans **Settings > MQTT and voice** et touchez
**Copy** sur la ligne **Brew Status**. Collez-la dans la barre d'adresse de Safari et allez-y. La page dit par exemple **Nothing is
waiting, and no Process is running.** Si oui, le téléphone joint le Brain et la clé est bonne.

## 3. Faire un Raccourci {#3-make-one-shortcut}

1. Sur l'iPhone, ouvrez **Raccourcis** et touchez **+**.
2. Touchez **Ajouter une action**, tapez **Obtenir le contenu de l'URL** (Get Contents of URL) dans la recherche et touchez-la.
3. Touchez **URL** dans l'action et collez l'adresse web copiée (Copy sur la ligne **Brew Done**, pour celui-ci).
4. Dans la recherche en bas, tapez **Énoncer le texte** (Speak Text) et touchez-la. Elle dit le **Contenu de l'URL**, les mots que
   Skynet renvoie.
5. Touchez le nom en haut, touchez **Renommer** et tapez **Brew Done**. Touchez **OK**.

Faites de même pour chaque bouton, avec sa propre adresse web et son propre nom. La première fois, l'iPhone demande de laisser
Raccourcis utiliser le réseau local ou se connecter à l'adresse du Brain : touchez **Autoriser** (ou **Toujours autoriser**).

## 4. Dites-le {#4-say-it}

Dites **« Dis Siri, Brew Done »**. Skynet appuie sur Done et Siri répond, par exemple **« Done: Add the malt extract. Now: Waiting for
Advance: Top off the fermentor ... »**. Si rien n'attendait, rien n'est appuyé et Siri le dit.

Le nom du Raccourci est ce que vous dites : choisissez des mots que Siri ne confondra pas avec les siens, comme **Brew Done** plutôt
que **Done** tout seul. Sur une Apple Watch et un Mac, les mêmes Raccourcis marchent une fois synchronisés par iCloud.

## Quand ça ne marche pas {#when-it-does-not-work}

- **Siri dit qu'il n'a pas pu se connecter :** le téléphone n'est pas sur le Wi-Fi de la maison, ou l'adresse du Brain a changé (un
  nouveau routeur, ou le Brain sur un autre ordinateur). Recopiez l'adresse web depuis Settings et collez-la dans le Raccourci.
- **« Skynet did not take the Voice key » :** une nouvelle Voice key a été faite. Copiez la nouvelle adresse web dans chaque Raccourci.
- **« Nothing was pressed » :** le bouton n'était pas affiché. Dites **Brew Status** pour entendre ce que Skynet attend. Une fenêtre où
  il faut taper ou choisir se règle toujours sur un écran.
- **« Too many wrong keys » :** dix mauvaises clés en 10 minutes bloquent ce téléphone pendant 15 minutes.

## Autres hubs et programmes {#other-hubs-and-programs}

Les adresses web sont simples : tout hub ou programme qui sait appeler une adresse web (GET ou POST) peut appuyer sur les mêmes boutons,
avec la Voice key en `?key=` ou dans l'en-tête `X-API-Key`. L'API key marche aussi. Home Assistant, Alexa et Google Home passent
toujours par MQTT ([Voice Commands](251-reserved-voice-commands)).
