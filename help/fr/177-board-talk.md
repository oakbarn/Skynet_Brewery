# Board settings et Board Talk {#board-settings-and-board-talk}

Chaque Interface (une carte à laquelle vos Devices sont câblés) a des **Board settings** (réglages de carte), et **Board Talk** montre chaque ligne que le Brain et la
carte s'envoient, en mots simples. Utilisez-les pour trouver ou corriger un problème de carte. Seul un admin peut les
changer.

## Board settings

Ouvrez la page **Devices** et cliquez sur **⚙ Change** sur l'Interface.

| Réglage | Ce qu'il fait |
|---|---|
| **On** | On : le panneau parle à cette carte. Off : le panneau ne l'ouvre jamais, et ses Devices apparaissent comme non connectés. Quand une carte est Off, aucun de ses Devices ne fonctionne. La passer sur Off affiche une fenêtre rouge à valider. |
| **🔌 Test Communication** | Une vérification pas à pas que le Brain et la carte se parlent, avec des exemples de réponses et quoi vérifier quand il n'y a pas de réponse ([Interfaces](76-interfaces)). |
| **Answer wait (seconds)** | Si la carte ne dit rien pendant ce temps, la page Devices affiche **no answer**. 2 à 600 ; Skynet utilise 10. |
| **Lost Comm (s)** | Une sécurité : si la carte n'entend rien du Brain pendant ce temps, elle met toutes ses sorties sur OFF. Vous restez la première sécurité. |
| **Diagnostic logging** | Normalement Off. Chaque ligne vers et depuis la carte est écrite, avec des mots simples, dans un fichier par jour dans le dossier des données (`logs/boards`). Ne l'utilisez que pour trouver un problème, quand vous savez ce que le journal veut dire. Skynet ne donne pas d'aide pour les problèmes de communication : le journal est un moyen pour vous, ou pour quelqu'un qui vous aide, de trouver le problème. Désactivez-le après. |
| **Network port** | Une carte en Ethernet ou WiFi seulement. Il doit être le même que le programme sur la carte ; les programmes de Skynet utilisent 4100. |

Il n'y a pas de case Baud (vitesse USB) : elle vient de la carte. Chaque programme de carte Skynet parle à 115200.

## Board Talk

Sur la page **Devices**, cliquez sur **💬 Board Talk** sur l'Interface. Une fenêtre s'ouvre :

- **→** les lignes que le Brain envoie à la carte, **←** les lignes que la carte renvoie, chacune avec son heure et son sens en mots simples.
- **Hide PING** (activé au départ) cache la ligne « tu es là ? » envoyée toutes les 2 secondes.
- **⏸ Pause communications** / **▶ Talk again** : le panneau arrête d'envoyer à la carte (seulement le PING « tu es là ? », pour que la carte garde ses sorties telles quelles) et n'utilise pas ce que dit la carte. Talk again renvoie chaque réglage et chaque sortie, pour que la carte corresponde à l'écran.
- Tapez une ligne dans la case et appuyez sur **Send** (ou Entrée) pour l'envoyer à la carte. Elle est envoyée même en pause. Par exemple `HELLO`
  demande à la carte qui elle est, et `DO 22 1` met la broche 22 sur ON. **Attention :** une ligne que vous envoyez met vraiment des choses en marche et à l'arrêt.

## Lignes perdues en route (cartes USB) {#lost-lines}

Une Mega, une ESP8266 ou une ESP32 sur USB parle à travers une petite puce USB-série, et la carte garde ce qui arrive dans une petite mémoire tampon jusqu'à ce qu'elle ait le temps de le lire. Le Brain envoie donc ses lignes une à une, à un court instant d'intervalle, jamais toutes à la fois.

Les cartes avec le micrologiciel Skynet plus récent (mega-1.2, gc-1.2, esp8266-1.2, m0-1.2, esp32-1.5 et plus) répondent aussi à une vérification des lignes perdues, `SYNC`, après les réglages et toutes les 30 secondes. Si la carte a reçu moins de lignes que le Brain en a envoyé, Board Talk le dit et le Brain renvoie chaque réglage et chaque sortie, pour que la carte corresponde à l'écran. Après 3 essais de suite, le Status de l'Interface dit que des lignes se perdent encore : vérifiez le câble USB.

Avec un micrologiciel plus ancien, une ligne comme `ERR unknown command: DPING` veut dire que deux lignes se sont collées, donc qu'une partie de l'une s'est perdue. Le Brain renvoie alors tout aussi. Chargez le micrologiciel plus récent (⚡ Load firmware) pour avoir la vérification et une mémoire tampon plus grande.

## Chaque ligne {#every-line}

| Ligne | Envoyée | Ce qu'elle veut dire |
|---|---|---|
| `HELLO` | Brain → carte | Bonjour : le Brain demande à la carte qui elle est. La carte répond HELLO avec son nom et la version de son programme, puis indique toutes ses entrées. |
| `HELLO <name> <program>` | carte → Brain | Bonjour en retour : le nom de la carte et la version de son programme. |
| `PING` | Brain → carte | Tu es là ? Envoyée toutes les 2 secondes. Une carte qui n'entend rien pendant son Lost link delay arrête toutes ses sorties (une sécurité). |
| `SYNC <n>` | Brain → carte | Vérification des lignes perdues (cartes USB) : combien de lignes as-tu reçues depuis la dernière vérification ? Envoyée après les réglages et toutes les 30 secondes. |
| `SYNC <n> <lines>` | carte → Brain | Le compte de lignes de la carte. S'il en manque, une ligne s'est perdue en route, et le Brain renvoie chaque réglage et chaque sortie. |
| `CFG WD <seconds> S` | Brain → carte | Lost link delay : si la carte n'entend rien du Brain pendant ce nombre de secondes, elle arrête toutes ses sorties. |
| `DO <pin> <0\|1>` | dans les deux sens | Sortie numérique : broche arrêtée (0) ou en marche (1). Le Brain l'envoie ; la carte répond par la même ligne pour dire que c'est fait. |
| `PWM <pin> <0-255>` | dans les deux sens | Sortie PWM : combien de puissance sur une broche, 0 (aucune) à 255 (pleine). 128 est environ la moitié. |
| `AO <pin> <0-1000>` | Brain → carte | Sortie analogique en dixièmes de pour cent : 0 = 0 V ou 4 mA, 1000 = 10 V ou 20 mA. |
| `CFG DI <pin> <PULLUP\|NOPULL> <ms>` | Brain → carte | Régler une entrée numérique : sa résistance de tirage activée ou non, et combien de temps (ms) un changement doit tenir avant de compter (anti-rebond). |
| `CFG RTD <pin> <2\|3\|4>` | Brain → carte | Régler une carte de sonde PT100 / PT1000 (MAX31865) sur cette broche de sélection, avec 2, 3 ou 4 fils. |
| `CFG TC <pin> <type>` | Brain → carte | Régler une carte thermocouple (MAX31856 / MAX31855) sur cette broche de sélection, avec la lettre de son type (K, J, T ...). |
| `CFG FLOW <pin> S` | Brain → carte | Raspberry Pi seulement : compter les impulsions d'un débitmètre sur cette broche. |
| `CFG STEP <step> <dir> <enable> <flags> <top> <accel> <µs>` | Brain → carte | Régler un moteur pas à pas sur ses broches STEP et DIR, avec sa vitesse maximale et son accélération. |
| `CFG STEP4 <in1> <in2> <in3> <in4> <flags> <top> <accel>` | Brain → carte | Régler une carte de moteur pas à pas à 4 fils. |
| `CFG HOME <step> <switch pin> <flags>` | Brain → carte | L'interrupteur de position d'origine d'un moteur pas à pas. |
| `GO <step> <position> <steps/s>` | Brain → carte | Moteur pas à pas : aller à cette position. |
| `RUN <step> <steps/s>` | Brain → carte | Moteur pas à pas : continuer à tourner à cette vitesse (moins = en arrière, 0 = ralentir jusqu'à l'arrêt). |
| `STOP <step>` | Brain → carte | Moteur pas à pas : ralentir et s'arrêter. |
| `ZERO <step> <position>` | Brain → carte | Moteur pas à pas : appeler l'endroit actuel cette position. |
| `HOME <step> <steps/s> <max> <position>` | Brain → carte | Moteur pas à pas : tourner jusqu'à toucher l'interrupteur d'origine. |
| `EN <step> <0\|1>` | Brain → carte | Pilote du moteur pas à pas arrêté (0, le moteur tourne librement) ou en marche (1). |
| `DI <pin> <0\|1>` | carte → Brain | Entrée numérique : la broche lit OFF (0) ou ON (1). Envoyée à chaque changement, et toutes les quelques secondes. |
| `A <n> <0-1023>` | carte → Brain | Entrée analogique A<n> : sa lecture, 0 (0 V) à 1023 (5 V sur une carte 5 V, 3,3 V sur une carte 3,3 V comme un ESP32 ou une Grand Central). Chaque seconde. |
| `ADS <channel> <raw>` | carte → Brain | Carte analogique ADS1115, canal 0-3 : 0 à 32767 correspond à 0 à 6,144 V. Chaque seconde. |
| `RTD <pin> <raw\|NAN>` | carte → Brain | Lecture d'une sonde PT100 / PT1000 (0-32767). NAN = la sonde ne marche pas (une panne). |
| `TC <pin> <°C\|NAN>` | carte → Brain | Température d'un thermocouple en °C. NAN = la sonde est ouverte ou en court-circuit. |
| `T <probe id> <°F>` | carte → Brain | Température d'une sonde OneWire (DS18B20) en °F, par l'identifiant de 16 lettres propre à la sonde. |
| `P <pin> <count>` | carte → Brain | Débitmètre : impulsions comptées depuis le démarrage de la carte. Chaque seconde. |
| `W <pin> <raw>` | carte → Brain | Carte de capteur de pesée (HX711) sur cette broche DT : sa lecture brute. Chaque seconde. |
| `SP <step> <steps> <moving> <homed>` | carte → Brain | Moteur pas à pas : où il est (en pas), en mouvement (1) ou non (0), à l'origine (1) ou non (0). |
| `SH <step> <1\|0>` | carte → Brain | Mise à l'origine du moteur pas à pas finie : 1 = interrupteur trouvé, 0 = abandon. |
| `SD <0\|1>` | carte → Brain | Cartes Ethernet : 1 = une carte SD est dans le shield. Les cartes SD ne sont pas prises en charge : retirez-la. |
| `NET` | Brain → carte | Quelle est ton adresse réseau ? |
| `NET <address\|none> [WIFI\|ETH]` | carte → Brain | L'adresse réseau de la carte, et si elle est en WiFi ou en Ethernet. none = pas encore de réseau. |
| `WIFI <name hex> <password hex> [fixed address]` | Brain → carte | Rejoindre ce WiFi. Le nom et le mot de passe sont envoyés en hexadécimal ; Board Talk et le Log cachent le mot de passe. |
| `WIFI OFF` | Brain → carte | Oublier le WiFi : USB seulement (une carte avec un shield WiFi). |
| `WIFI <OK address\|FAIL why>` | carte → Brain | La carte a rejoint le WiFi à cette adresse, ou n'a pas pu, et pourquoi. |
| `WIFIFW?` | Brain → carte | Quel firmware est dans ta puce WiFi ? (cartes avec une puce WiFi WINC1500) |
| `WIFIFW <installed> <A\|B> <latest> \| NONE` | carte → Brain | Le firmware de la puce WiFi et le plus récent pour elle, ou NONE (pas de puce WiFi utilisée). |
| `ETHIP <fixed address\|DHCP\|OFF>` | Brain → carte | Ethernet : utiliser cette adresse fixe, ou laisser le routeur en donner une (DHCP), ou Ethernet éteint. |
| `ETHIP <OK ...\|FAIL why>` | carte → Brain | Ethernet réglé (la carte peut redémarrer), ou non, et pourquoi. |
| `LOG?` | Brain → carte | Envoie-moi ton journal de fermentation : les lectures gardées pendant l'absence du Brain. |
| `LOG <time> <0\|1> <reading> \| END <count> \| CLEARED` | carte → Brain | Une lecture du journal de fermentation (1 = son heure est estimée), la fin du journal, ou le journal est effacé. |
| `LOG CLEAR` | Brain → carte | Efface ton journal de fermentation (le Brain l'a enregistré). |
| `CFG BOARD <board>` | Brain → carte | Quelle carte c'est (la Board de l'Interface). La carte répond BOARD et peut redémarrer pour l'utiliser. |
| `BOARD <board>` | carte → Brain | La Board de la carte est maintenant celle-ci. |
| `CFG INV <pin> <0\|1>` | Brain → carte | 1 = ON met cette broche à LOW (Active Low) ; 0 = ON la met à HIGH. |
| `CFG OW <pin> <9-12>` | Brain → carte | Sondes OneWire sur cette broche, et la finesse de leurs lectures (9 à 12 bits). |
| `CFG HX <DT pin> <SCK pin>` | Brain → carte | Une carte de pesée (HX711) sur ces deux broches (une balance). |
| `CFG ADS 0 S` | Brain → carte | Une carte analogique ADS1115 sur les broches I2C. |
| `CFG KEEP <pins as hex>` | Brain → carte | Chaque broche de sortie qui a un Device (bit n = broche n). La carte oublie toute autre broche de sortie dont elle se souvient, et son Invert ; cette broche reste en entrée. |
| `KEEP <count>` | carte → Brain | Combien de broches de sortie gardées en mémoire la carte a oubliées. |
| `CFG TIME <Unix seconds>` | Brain → carte | L'heure, pour le journal de fermentation. |
| `U3 <0\|1>` | carte → Brain | ESP32 : GPIO 3 est un Port (1) ou la ligne de réception USB (0). |
| `ERR <text>` | carte → Brain | La carte signale un problème, dans ses propres mots. |

Une ligne que les programmes Skynet n'utilisent pas s'affiche comme « The Skynet programs do not use this line ». Une carte qui fait tourner un autre programme
parle autrement, donc ses lignes n'auront pas de sens ici. Tous les détails sont dans
docs/DEVICE_PROTOCOL.md.

Voir aussi [Interfaces](76-interfaces) et [Notes de connexion](69-connection-ratings).
