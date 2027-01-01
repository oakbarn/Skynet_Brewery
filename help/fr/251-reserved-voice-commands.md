# Commandes vocales réservées {#reserved-voice-commands}

Skynet a ses propres commandes vocales (Voice Commands). Leurs noms sont **réservés** : ils appartiennent à Skynet, donc un Device
ou un Widget ne peut pas avoir l'un d'eux comme API_Name. L'enregistrer est refusé, comme un API_Name qu'un autre élément a déjà.
Les majuscules et les espaces en trop ne comptent pas, donc `done` et `DONE` sont refusés aussi. Un Label qui est un nom réservé
reste bon sur son Tab, mais un assistant vocal appelle alors cet élément par son Name.

Elles arrivent à Alexa, Google Home et Siri par Home Assistant, de la même façon que vos Devices et Widgets
(voir [MQTT et voix](15-mqtt-and-voice)). Home Assistant reçoit un bouton pour chacune.

## Commandes intégrées {#built-in-commands}

Ces noms sont toujours les mêmes, et ils sont réservés :

| Commande vocale | Ce qu'elle fait |
|---|---|
| **Done** | Appuie sur Done dans la fenêtre affichée maintenant : une vanne manuelle, une Confirmation, un tuyau, une simple question, une demande « réglez-le à la main ». S'il y en a plusieurs, la plus ancienne d'abord. |
| **Acknowledge** | Ferme toutes les fenêtres ✔ Acknowledge : les bleues sur chaque écran, Flame Out, les avis du Brain. |
| **Override** | Comme le bouton Override : un Process qui attend ou qui dort continue. |
| **Manual Valve Set** | Done, seulement sur les fenêtres de vanne manuelle. |
| **Alarm Off** | Arrête l'alarme qui s'est déclenchée en premier (les alarmes de musique ne sont pas touchées). La suivante reste allumée jusqu'à ce que vous redisiez Alarm Off, comme Done. |
| **Stop all processes** | Arrête tous les Process en cours. |
| **Running processes** | Lit les noms des Process en cours. |
| **Close Graph** | Un Graph qui remplit le Tab (après **Open** *Graph*) reprend sa place, sur chaque écran. Seulement quand l'un de vos Graphs a une Voice Command. |

## Commandes faites avec un nom {#commands-made-with-a-name}

Celles-ci sont faites d'un mot et du nom d'un de vos éléments :

| Commande vocale | Ce qu'elle fait | Seulement quand |
|---|---|---|
| **Start** *Process* | Démarre ce Process | Le Process est coché dans Settings > MQTT and voice |
| **Silence** *Alarme* | Fait taire cette alarme | Le .API de l'alarme est activé |
| **Start**, **Stop**, **Reset** *Minuterie* | Démarre, arrête ou remet à zéro cette minuterie | Le .API de la minuterie est Read & Control |
| **Turn on**, **Turn off** *API_Name* | Allume ou éteint ce Device ou Widget | Son .API est Read & Control |
| **Turn on**, **Turn off** *Burner Voice Command* (celle d’une Gas Valve, comme Brew Kettle Burner) | On : son Igniter allumé, puis le gaz ouvert. Off : les deux éteints | La vanne de gaz est Read & Control (un Igniter intégré au brûleur la suit ; un Igniter Stand Alone doit aussi être Read & Control) |
| **Set** *API_Name* **to** *valeur* | Règle sa valeur, par exemple « set OG to 52 » garde 1.052 | Son .API est Read & Control |
| **What is** *API_Name* | Lit sa valeur | Son .API est Read Only ou Read & Control |
| **Open** *Voice Command du Tab* (elle commence par le nom du Tab suivi du mot Tab, comme **Open Brew House Tab**) | Tous les écrans qui montrent les Tabs passent sur ce Tab | Le Tab a une Voice Command (Tab Settings ; vide = aucune) |
| **Open** *Voice Command du Graph* (comme **Open Blue Tilt Graph** ; le mot Graph n'est ajouté que s'il n'est pas déjà le dernier mot) | Tous les écrans qui montrent les Tabs passent sur le Tab de ce Graph, et le Graph remplit le Tab. **Close Graph** ramène le Tab | Le .API du Graph est actif |

Seuls les noms exacts ci-dessus sont refusés. Un API_Name qui commence par l'un de ces mots est permis, mais peut être confondu. Par exemple, un Widget dont l'API_Name est **Start Mash**
sonne comme **Start** pour un Process nommé **Mash**.

## Vos propres mots {#your-own-words}

Les mots que vous dites se règlent dans votre assistant vocal, pas dans Skynet. Par exemple, une Routine Alexa « Alexa, Roger »
peut appuyer sur **Acknowledge**, et « Alexa, Roger Wilco » sur **Done**. Les noms réservés ci-dessus sont ce que Skynet envoie
à Home Assistant.

Voir aussi [API_Name : le nom que dit une commande vocale](144-api-name-for-voice-commands).

Sans Home Assistant, Siri peut appuyer sur les mêmes boutons (et Advance) avec un Raccourci iPhone : [Raccourcis Siri (gratuit, sans Home Assistant)](275-siri-shortcuts). Le nom du Raccourci est ce que vous dites : ce n'est donc pas un nom réservé.
