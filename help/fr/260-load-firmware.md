# Load firmware : une carte seule {#load-firmware-a-board-on-its-own}

Une carte a besoin du **firmware Skynet** (son programme) avant que Skynet puisse l'utiliser. Une ESP32 reçoit le firmware Skynet
ESP32 ; un Arduino Mega 2560 et une Adafruit Grand Central M4 reçoivent le firmware Skynet des cartes. Skynet l'installe pour vous,
par un câble USB, depuis la page Interfaces. Vous n'ouvrez jamais l'Arduino IDE et ne tapez jamais rien dans le programme (Règle
Skynet 6.34).

Cartes prises en charge :

- **ESP32** : une ESP32 DevKit et la plupart des cartes ESP32 (la puce ESP32 simple, module WROOM ou WROVER).
- **Olimex ESP32-EVB** : Ethernet intégré, deux relais (**Relay 1** et **Relay 2**) et le bouton **BUT1**.
- **ESP32-S2**, **ESP32-S3**, **ESP32-C3** et **ESP32-C6** : les cartes avec une puce plus récente. Le nom de la puce est imprimé sur
  le capot métallique de son module (par exemple ESP32-S3-WROOM-1 ou ESP32-C3-MINI-1). Elles se connectent par WiFi ou USB (pas
  d'Ethernet).

- **Arduino Mega 2560**, **Adafruit Grand Central M4**, **ESP8266** (NodeMCU ou D1 Mini) et **Adafruit Feather M0 (WiFi)** : voir plus bas.

Skynet lit la puce avant d'écrire quoi que ce soit. Si ce n'est pas la carte choisie dans Board, il s'arrête et vous dit laquelle
choisir.

**⚠ Aucun de ces firmwares n'a encore été testé sur une vraie carte.** Quand vous choisissez une carte, la page le dit : testez
chaque sortie sans rien de branché avant de l'utiliser.

**⚠ Tout firmware déjà sur la carte est écrasé.** La page le dit dans un cadre rouge. Load firmware ne fait pas de sauvegarde :
revenir au firmware d'avant se fait entièrement par vous, car Skynet ne peut pas savoir quel firmware exact était sur la carte. Pour
garder une sauvegarde, utilisez plutôt **🔁 Switch every board…** (Aide : Switch every board). Un câble USB qui transporte les données
est nécessaire. Gardez le courant de vos résistances, pompes et vannes coupé pendant que la carte est chargée.

## Pourquoi pas l'ESP32-H2 {#why-not-the-esp32-h2}

L'**ESP32-H2** n'a pas de WiFi. Il n'a que le Bluetooth LE, Zigbee et Thread. Skynet parle à ses cartes par USB, WiFi ou Ethernet, et
n'a pas de lien Bluetooth vers une carte. Le Bluetooth ne porte aussi qu'à environ 10 m à l'intérieur, moins à travers les murs, les
cuves en acier ou un frigo. Skynet n'utilise donc pas l'ESP32-H2, et le chargement s'arrête avec la raison si la carte en a un. Toute
ESP32 avec WiFi coûte à peu près pareil et porte aussi loin que votre WiFi.

## Mettre le firmware sur la carte {#put-the-firmware-on-the-board}

**Quelle carte** : sur la page Interfaces, cochez **Load next** sur la seule carte qui reçoit le firmware (une à la fois). **⚡ Load
firmware** s'ouvre alors sur cette carte : son **Board** et son **USB Port** sont remplis. S'il n'y a qu'une carte qui peut recevoir
le firmware Skynet, il s'ouvre sur elle sans coche. **Latest firmware** est coché par Skynet lui-même quand la carte dit avoir le
dernier firmware Skynet de ce Brain (ou après un chargement ici, jusqu'à ce que la carte réponde) ; **Not known yet** veut dire que
la carte n'a pas encore répondu.

**L'Interface sur ce USB Port** : inutile de l'éteindre. Skynet la met sur Off pendant le chargement du firmware et la remet sur On
à la fin, même quand le chargement s'arrête. En mode simulation, le Brain n'utilise pas la vraie carte : rien n'est éteint. Si un
Process tourne sur une vraie carte, le chargement s'arrête avant d'écrire quoi que ce soit : arrêtez d'abord le Process.

1. Branchez la carte sur un port USB de l'ordinateur du Brain (celui où tourne Skynet). Utilisez un câble USB qui transmet les
   données : certains câbles ne font que charger.
   **Un ESP32 livré déjà enfiché sur un bornier à vis : vérifiez-le d'abord.** Avant de brancher l'USB, vérifiez que les noms de
   broches imprimés sur l'ESP32 correspondent aux noms du bornier juste à côté. Certains arrivent enfichés à l'envers (tournés bout
   pour bout). Alors chaque nom de vis est faux, et une broche peut sembler être sur On en permanence, comme si le firmware était en
   panne. Retournez l'ESP32 pour que les noms correspondent. Et **CMD**, à côté de **5V** sur beaucoup de borniers, se lit
   facilement **GND** : n'y branchez rien.
2. Ouvrez **☰ Menu > Interfaces** et appuyez sur **⚡ Load firmware…**.
3. Choisissez la **Board** et le **USB Port** où elle est branchée. Absente de la liste ? Choisissez **🔄 Look again**.
   **Toujours pas de USB Port ?** Il manque peut-être à Windows le pilote de la puce USB de la carte. Dans le Gestionnaire de
   périphériques de Windows, une ligne avec un ⚠ jaune sous **Autres périphériques**, par exemple **CP2102 USB to UART Bridge
   Controller**, veut dire cela. Installez le pilote du fabricant de la puce (pour une CP2102 ou CP2104 : le **CP210x Universal
   Windows Driver** de Silicon Labs ; pour une CH340 : le pilote CH340 de WCH), débranchez la carte, rebranchez-la et choisissez
   **🔄 Look again**. La carte apparaît alors sous **Ports (COM et LPT)** avec son numéro COM.
4. Pour le WiFi, tapez le **WiFi name** et le **WiFi password** (WiFi 2,4 GHz seulement). Laissez la **Fixed address** proposée pour
   que Skynet trouve toujours la carte. Sur une **Olimex ESP32-EVB**, vous pouvez sauter le WiFi : branchez plutôt son câble Ethernet.
5. Appuyez sur **⚡ Load**. Une barre montre le firmware en cours d'écriture. Chaque partie est relue et vérifiée. Cela prend environ
   une minute.
6. Quand il affiche **✔ Done**, choisissez l'une des deux façons. Chaque bouton dit ce qu'il veut dire juste en dessous.
   - **🔌 Use it for an Interface I already have…** (en premier quand votre Schema a une Interface de cette carte) : cette carte
     remplace une carte que votre Brew Day utilise déjà. Une fenêtre, **Which Interface is this board?**, liste vos Interfaces de
     cette carte avec leur ID, Name, Connection, leur nombre de Devices et leur firmware. Elle commence sur celle cochée **Load next**,
     sinon sur **Choose**. Choisissez-en une et appuyez sur **OK** : **⚙ Change** s'ouvre avec le nouveau USB Port ou la nouvelle
     adresse de la carte déjà remplis. Ses Devices, ses Ports et ses Processes restent comme ils sont. Si une autre carte a déjà le
     firmware Skynet pour cette Interface, Skynet demande d'abord.
   - **➕ Add as a new Interface** : une carte en plus. Add Interface s'ouvre avec la carte, sa Connection et son adresse déjà
     remplies. Donnez-lui un **Name** et appuyez sur **Add**.
   Une **Mega 2560** et une **Grand Central M4** peuvent aussi prendre la place l'une de l'autre : voyez **Échanger une Mega 2560 et une Grand Central M4**.
   **Plusieurs cartes pareilles** (une brasserie importée avec trois ESP32) : la fenêtre donne le nom de la carte que vous venez de
   charger (comme **ESP32-77AA**) et son USB Port. Écrivez l'ID de l'Interface sur la carte (une étiquette ou du ruban) dès que vous
   la choisissez, pour toujours savoir laquelle c'est.

Ajoutez ensuite ses Devices sur le **Build Tab**, comme sur toute Interface. Sur une Olimex ESP32-EVB, les relais sont listés comme
**Relay 1 (GPIO 32)** et **Relay 2 (GPIO 33)**.

Si le chargement s'arrête avec **Failed to connect**, maintenez le bouton **BOOT** de la carte enfoncé, appuyez de nouveau sur **Load**,
et relâchez quand la barre commence à avancer. Une Olimex ESP32-EVB n'en a pas besoin.

Beaucoup de cartes avec une puce plus récente ont une prise USB reliée directement à la puce (souvent marquée **USB**, l'autre **UART**
ou **COM**). Les deux prises marchent sur une ESP32-S3, ESP32-C3 ou ESP32-C6. Son port USB peut changer de nom après le redémarrage
de la carte : Skynet le retrouve tout seul. Sur une **ESP32-S2**, utilisez la prise **UART**. Une carte ESP32-S2 avec une seule prise
USB (une Lolin S2 Mini, par exemple) : maintenez **BOOT** en la branchant, choisissez **🔄 Look again**, chargez-la, puis appuyez sur
son bouton **RST** et réglez son WiFi avec **Skynet-Setup** (plus bas).

## Arduino Mega 2560 et Adafruit Grand Central M4 {#arduino-mega-2560-and-adafruit-grand-central-m4}

Elles reçoivent le **firmware Skynet des cartes**, installé de la même façon : choisissez **Arduino Mega 2560** ou **Adafruit Grand
Central M4** comme **Board**.

- **Arduino Mega 2560** : écrit par le propre bootloader du Mega, celui qu'utilise l'Arduino IDE. Le bootloader n'est jamais touché.
  Cela prend une minute ou deux, car chaque partie est relue et vérifiée. Skynet vérifie que la puce est bien un Mega 2560 avant
  d'écrire quoi que ce soit.
- **Adafruit Grand Central M4** : Skynet la redémarre lui-même dans son bootloader. Son port USB peut changer de nom après le
  redémarrage : Skynet le retrouve. Si le Load dit que la carte n'est pas revenue, appuyez deux fois vite sur son bouton **RESET**
  (le plus grand voyant près de **RESET** devient vert fixe, et le petit voyant rouge s'allume et s'éteint doucement), puis appuyez de
  nouveau sur **⚡ Load**.
  - **Déjà dans son bootloader** : si vous avez appuyé deux fois sur **RESET** avant le Load, Skynet utilise le bootloader tel quel
    et ne le redémarre pas. Son port USB peut avoir un nouveau numéro : choisissez d'abord **Look again** dans la liste **USB Port**.
  - **Deux étapes** : **⚡ Load** met d'abord la carte dans son bootloader et n'écrit encore rien. Quand elle y est, la fenêtre le
    dit et **▶ Start the load** est prêt : répondez d'abord à toute question sur le nouveau lecteur, puis appuyez dessus. Si Skynet
    ne peut pas mettre la carte dans son bootloader, appuyez deux fois sur le petit bouton **RESET** de la carte (sur une Grand Central, le plus grand voyant près de **RESET** devient vert fixe et le petit voyant rouge s'allume et s'éteint
    doucement) : Skynet la trouve tout seul, sans **Look again**. **⏹ Stop** arrête avant que rien ne soit écrit.
  - **Son lecteur USB comme deuxième moyen** : si le port USB du bootloader ne répond pas, Skynet copie lui-même le firmware sur le
    propre lecteur USB de la carte (**GCM4BOOT** sur une Grand Central, **FEATHERBOOT** sur une Feather M0). La carte l'écrit et
    redémarre, puis Skynet vérifie qu'elle répond avec le nouveau firmware. Rien à faire pour vous : les étapes disent quel moyen a servi.
  - **Un lecteur USB apparaît** : pendant l'installation, la carte se montre un instant comme un lecteur USB (son propre chargeur,
    **GCM4BOOT**). Votre antivirus, Windows ou un programme de cloud comme Google Drive peut demander quoi faire de ce nouveau
    lecteur, proposer de l'analyser ou de l'ajouter : répondez **Non** ou **Pas maintenant** (**Not now**), ou fermez la fenêtre. Il n'y a rien à faire avec ce lecteur.
  - **Chaque étape a une limite de temps** : un Load finit toujours, avec ce qui n'a pas marché et quoi faire. Chaque étape s'affiche
    avec son heure dans la fenêtre, donc une seule image montre où un Load s'est arrêté ; **📋 Copy the steps** les copie toutes, pour les coller dans un message. Pendant un Load, **⚡ Load firmware** montre
    de nouveau sa progression au lieu d'un nouveau formulaire.
- **Réseau** : un **shield Ethernet** ou un **shield WiFi WINC1500** (firmware mega-1.1, gc-1.1). Pour l'Ethernet, cochez **Use the
  Ethernet shield**, puis tapez une **Fixed Ethernet address**, ou laissez vide pour que le routeur en choisisse une. Pour le shield
  WiFi, laissez la coche vide et tapez le **WiFi name** et le **WiFi password** (WiFi 2,4 GHz seulement). Sans l'un ni l'autre, la carte
  marche par USB.
- Le **shield WiFi** utilise **D5, D7 et D10**, et aussi **D50, D51 et D52** sur un Mega. Il ne démarre qu'une fois un nom de WiFi
  réglé, et jamais avec le shield Ethernet. Il ne crée pas de WiFi **Skynet-Setup** : réglez son WiFi par USB. Sa puce a son propre
  firmware : voir **Mettre à jour la puce WiFi** plus bas.
- Le shield Ethernet n'est démarré que si vous le cochez, jamais de lui-même : le démarrer utilise des broches qui peuvent porter vos
  Devices. Il a besoin de **D10** sur les deux cartes, et aussi de **D50, D51 et D52** sur un Mega. Un Device sur l'une d'elles est
  nommé, et le shield n'est pas démarré tant qu'il n'est pas déplacé.
- **Ports** : les mêmes Ports que le panneau propose pour la carte, et les mêmes que le câblage de vos cartes aujourd'hui : Skynet
  ne demande aucun recâblage. Les broches reçoivent leur rôle du Brain à chaque connexion : sorties, PWM, entrées, débitmètres,
  sondes 1-Wire, sondes RTD (PT100/PT1000), thermocouples, balances (HX711), un ADS1115 et moteurs pas à pas.
- **Grand Central** : ses broches acceptent **3,3 V au plus**. 5 V sur une broche peut l'abîmer.
- Chaque sortie est **Off** au démarrage de la carte (une sortie Active Low aussi), et toutes passent à **Off** si le Brain se tait
  pendant le temps **Lost Comm** de l'Interface.
- Pas de journal de fermentation sur ces cartes : une ESP32, une ESP8266 ou une Feather M0 en tient un.

## ESP8266 (NodeMCU ou D1 Mini) {#esp8266-nodemcu-or-d1-mini}

Choisissez **ESP8266 (NodeMCU or D1 Mini)** comme **Board**. Elle reçoit aussi le firmware Skynet des cartes.
Il marche sur une **NodeMCU** (module ESP-12E, puce USB CP2102) et une **D1 Mini** (module ESP-12F) : la même puce, et les mêmes
repères **D0-D8**.

- Tapez le **WiFi name** et le **WiFi password** comme pour une ESP32 (WiFi 2,4 GHz seulement), ou laissez-les vides pour l'USB. Une
  carte sans WiFi réglé crée le WiFi **Skynet-Setup** (plus bas).
- Si le Load s'arrête sur **Failed to connect** sur une NodeMCU, tenez son bouton **FLASH** enfoncé, appuyez de nouveau sur **⚡ Load**,
  et relâchez quand la barre commence à avancer. Une D1 Mini n'a pas de bouton FLASH : essayez un autre câble USB, puis fermez tout
  autre programme qui utilise le port USB.
- **Ports** : D0 (GPIO 16), D1 (GPIO 5), D2 (GPIO 4), D3 (GPIO 0), D4 (GPIO 2), D5 (GPIO 14), D6 (GPIO 12), D7 (GPIO 13) et D8 (GPIO 15).
  D3, D4 et D8 décident du démarrage de la carte, donc ils sont proposés en dernier. D0 n'a pas de PWM et ne peut pas compter un
  débitmètre. Le seul Port analogique est **A0** (0 à 3,3 V sur une NodeMCU ou une D1 Mini).
- Ses broches acceptent **3,3 V au plus**.
- **Journal de fermentation** et **maintien du fermenteur**, comme sur un ESP32 (plus bas ; firmware esp8266-1.1).

## Adafruit Feather M0 (WiFi) {#adafruit-feather-m0-wifi}

Choisissez **Adafruit Feather M0 (WiFi)** comme **Board**. Elle reçoit aussi le firmware Skynet des cartes,
installé comme sur une Grand Central : Skynet la redémarre lui-même dans son bootloader et retrouve son port USB. Si le Load dit que la
carte n'est pas revenue, appuyez deux fois vite sur son bouton **RESET** (le voyant rouge s'allume et s'éteint doucement), puis appuyez de nouveau sur **⚡ Load**.
Elle peut aussi se montrer un instant comme un lecteur USB (**FEATHERBOOT**) : répondez **Non** si votre antivirus pose la question.

- **WiFi** : la Feather M0 **WiFi** l'a intégré (sa puce ATWINC1500). Tapez le **WiFi name** et le **WiFi password**, ou laissez-les vides
  pour l'USB. Une Feather M0 sans la puce WiFi marche par USB seulement.
- **Ethernet** : une **Ethernet FeatherWing** (W5500) sous la carte. Cochez
  **Use the Ethernet FeatherWing** sur la page Load et branchez le câble d'abord. Elle utilise **D10**, donc D10 n'est pas proposée sur une
  Interface en Ethernet. Avec le WiFi réglé aussi, l'Ethernet sert tant que son câble est branché.
- **Ports** : D0, D1, D5, D6 et D9-D13, et les Ports analogiques **A0-A5**. Les broches de la puce WiFi (D2, D4, D7, D8) ne sont
  jamais proposées.
- Ses broches acceptent **3,3 V au plus**.
- **Journal de fermentation**, le même que sur une ESP32 (plus bas ; firmware m0-1.1), pendant environ 41 jours avec 4 sondes. Pas de
  **maintien du fermenteur** : si le Brain est perdu, ses sorties passent à Off (seulement l'ESP32 et l'ESP8266).

## Mettre à jour la puce WiFi {#update-the-wifi-chip}

La puce WiFi WINC1500 (sur un Feather M0 WiFi et sur un shield WiFi WINC1500) a son **propre firmware**, à part de celui de Skynet.
Quand il est plus ancien que celui pour lequel Skynet est construit, l'Interface affiche **⚠ WiFi chip firmware ... is older than ...**.
Le WiFi marche souvent quand même : c'est une mise en garde, pas un blocage. Si le WiFi tombe ou ne se connecte pas, mettez la puce à
jour une fois, sous Windows :

1. Installez l'**Arduino IDE 1.8** (le « Legacy IDE (1.8.X) » d'arduino.cc). Le guide d'Adafruit dit que l'outil a besoin de celui-ci.
2. Dans **Tools ▸ Manage Libraries**, installez **WiFi101**. Dans **Tools ▸ Board**, choisissez votre carte (installez d'abord
   **Adafruit SAMD Boards** pour un Feather M0 ou un Grand Central).
3. Ouvrez **File ▸ Examples ▸ WiFi101 ▸ FirmwareUpdater**. Sur un **Feather M0 WiFi**, ajoutez `WiFi.setPins(8, 7, 4, 2);` en
   première ligne de `setup()`. Sur un **shield WiFi** sur un Mega ou un Grand Central, ajoutez `WiFi.setPins(10, 7, 5, -1);`.
4. Fermez le Board Talk de Skynet et tout Serial Monitor, puis faites **Upload** du sketch.
5. Ouvrez **Tools ▸ WiFi101 / WiFiNINA Firmware Updater**. Choisissez le **port USB** de la carte, appuyez sur **Test connection**,
   choisissez le firmware **WINC1500** le plus récent de la liste, et appuyez sur **Update Firmware**. Gardez le câble USB branché ;
   cela prend une minute ou deux.
6. **Le sketch de mise à jour a remplacé le firmware Skynet sur la carte.** Rechargez le firmware Skynet depuis cette page
   (**⚡ Load**). Les réglages enregistrés sont gardés dans l'EEPROM d'un Mega, mais sur un **Feather M0** et un **Grand Central** ils
   sont effacés, ainsi que le **journal de fermentation** d'un Feather M0 : laissez d'abord le Brain lire le journal, puis retapez le
   WiFi sur la page Load.

## Le WiFi sans câble USB {#wifi-without-a-usb-cable}

Une carte avec le firmware Skynet et sans WiFi réglé crée son propre WiFi, nommé **Skynet-Setup-** suivi de quatre lettres.
Rejoignez-le avec un téléphone. Une page s'ouvre (ou allez à **192.168.4.1**) : choisissez le WiFi de la brasserie, tapez son mot de
passe, appuyez sur **Save**. La carte crée aussi ce WiFi quand son propre WiFi a disparu depuis 2 minutes, pour que vous puissiez en
régler un nouveau après avoir changé de routeur.

## Sûre par elle-même {#safe-by-itself}

- Toutes les sorties sont **Off** quand la carte démarre.
- Si le Brain se tait pendant le temps **Lost Comm** de l'Interface, la carte met toutes les sorties sur **Off**.
- **Les fermenteurs continuent (ESP32 et ESP8266) :** un Fermentor Control allumé, dont la sonde 1-Wire et les sorties de chauffe
  et de refroidissement sont toutes sur un même ESP32 ou ESP8266, est tenu par la carte à sa **dernière consigne** (Setpoint) tant que
  le Brain est absent, même après une coupure de courant de la carte. Elle attend d'abord les délais On, pour qu'un compresseur de
  frigo ne démarre jamais dès le retour du courant. Quand le Brain revient, il reprend la main. Les étapes suivantes du programme
  attendent le Brain. Une Mega, une Grand Central ou une Feather M0 met ses fermenteurs sur Off.
  **Si la carte est injoignable** quand vous appuyez sur Emergency Off ou éteignez le Fermentor, la carte ne l'entend pas et peut
  encore chauffer ou refroidir. Skynet le dit aussitôt à l'écran : coupez à la main l'alimentation de la chauffe et du refroidissement
  de ce fermenteur. Quand le Brain rejoint de nouveau la carte, le maintien s'arrête.
  Le Brain retient quelles cartes tiennent un fermenteur : après un redémarrage du Brain, il dit la même chose si une telle carte reste
  injoignable.
- Les broches reçoivent leur rôle du Brain à chaque connexion. Recharger le firmware garde le WiFi de la carte.
- **Journal de fermentation :** un ESP32, un ESP8266 ou une Feather M0 enregistre la fermentation toutes les 15 minutes pendant au moins un mois si
  la connexion avec le Brain est perdue, tant que la carte est alimentée. Il utilise la mémoire de la carte (aucune carte SD nécessaire). Toutes les
  sondes de la carte sont enregistrées. Quand le Brain revient, il prend les relevés dans sa base de données (les Graphes et les
  fichiers Log les montrent) et la carte efface son journal. Après une coupure de courant, la carte repart de la dernière heure
  enregistrée (un ESP32 ou un ESP8266 garde deux copies de la date et de l'heure ; une Feather M0 la garde avec les relevés) ; le Brain remet la bonne heure à la reconnexion. Les relevés d'avant
  une deuxième coupure sont gardés avec une heure estimée. Une carte avec le premier firmware Skynet (esp32-1.0) doit être rechargée
  pour cela. Après une coupure de courant de **la carte elle-même** sans Brain, elle relit les broches des sondes 1-Wire que le Brain a
  réglées en dernier, et le journal continue (firmware esp32-1.4, esp8266-1.1 et m0-1.1 ; les cartes RTD et thermocouple attendent le Brain).

## Sondes de température 1-Wire (DS18B20) {#1-wire-temperature-probes-ds18b20}

Ajoutez un **➕ New 1-Wire circuit** sur l'Interface. Sa broche habituelle est proposée en premier. Chaque sonde a trois fils :

- **Rouge** : 3,3 V (jamais 5 V sur une carte ESP32).
- **Noir** : GND.
- **Jaune** (données) : la broche du circuit. Ajoutez une résistance de 4,7 kΩ entre la broche de données et le 3,3 V, une par
  circuit, pas une par sonde.

Sur une **Olimex ESP32-EVB**, le plus simple est son connecteur **UEXT** (10 broches sur deux rangées ; la broche 1 est marquée sur
la carte) :

| Broche UEXT | Ce que c'est | Fil de la sonde |
|---|---|---|
| 1 | 3,3 V | Rouge, et un bout de la résistance de 4,7 kΩ |
| 2 | GND | Noir |
| 3 | GPIO 4 (la broche 1-Wire habituelle) | Jaune, et l'autre bout de la résistance |

La carte continue sur sa batterie LiPo quand le courant est coupé, donc la sonde continue à lire. Les chauffages et les
refroidisseurs s'arrêtent quand même, car ils ont besoin du courant eux aussi.

## Ports

- **ESP32** : GPIO 0, 2, 4, 5, 12-19, 21-23, 25-27, 32 et 33. GPIO 34, 35, 36 et 39 sont des entrées seulement. GPIO 6-11 (la mémoire
  de la carte) et GPIO 1 et 3 (USB) ne sont pas proposés. GPIO 0 est la broche du bouton BOOT, il est donc proposé en dernier.
- **GPIO 3** est la ligne de réception de l'USB. Seul un Device que votre import avait dessus le garde, et seulement tant
  que l'ESP32 se connecte en WiFi ou en Ethernet. Déplacer ce Device sur un autre Port demande de confirmer que le fil est déplacé, et
  c'est définitif : GPIO 3 n'est plus jamais proposé sur cette carte. Passer cet ESP32 en USB pendant que GPIO 3 est utilisé affiche une
  fenêtre rouge. Quand un ESP32 est chargé par USB, coupez d'abord le courant de ce qui est sur GPIO 3 : il peut commuter tout seul.
- **Olimex ESP32-EVB** : GPIO 3 n'est jamais utilisé, sur aucune connexion.
- **Olimex ESP32-EVB** : Relay 1, Relay 2, et GPIO 2, 4, 5, 12-17 sur son connecteur 40 broches ; GPIO 34 (BUT1), 35, 36 et 39 sont des
  entrées seulement. Les broches de l'Ethernet ne sont jamais proposées. GPIO 5 et 35 sont son port CAN, et 12 et 39 ses pièces IR :
  ils sont proposés en dernier.
- **Analogique** : A0 (GPIO 36), A3 (GPIO 39), A4 (GPIO 32), A5 (GPIO 33), A6 (GPIO 34), A7 (GPIO 35). Ce sont les seules broches
  analogiques qui lisent quand le WiFi est en marche. Elles lisent de 0 à 3,3 V.
- **ESP32-S2** : GPIO 0-18, 21 et 33-42 ; GPIO 46 est une entrée seulement. Analogique A0-A7 = GPIO 1-8.
- **ESP32-S3** : GPIO 0-18, 21, 38-42 et 46-48. GPIO 33-37 ne sont jamais proposés (la mémoire de la plupart des modules S3).
  Analogique A0-A7 = GPIO 1-8.
- **ESP32-C3** : GPIO 0-10. Analogique A0-A4 = GPIO 0-4.
- **ESP32-C6** : GPIO 0-11, 14, 15 et 18-23. GPIO 10, 11 et 14 manquent sur certaines puces C6, ils sont donc proposés en dernier.
  Analogique A0-A6 = GPIO 0-6.
- Sur les puces plus récentes, les broches de la mémoire flash, de l'USB et de l'UART ne sont jamais proposées, et les broches de
  démarrage sont proposées en dernier.
- **Moteurs pas à pas et cellules de charge (HX711)** : ils fonctionnent sur toutes les puces ESP32 (firmware esp32-1.3), comme sur
  une Mega. La carte fait les pas elle-même, donc un mouvement ne dépend pas du WiFi ; une liaison perdue arrête le moteur comme
  toute autre sortie. Sur un ESP32 classique, le WiFi tourne sur l'autre cœur de la puce, donc les pas restent réguliers. Sur les
  puces à un seul cœur (ESP32-S2, C3, C6), le WiFi peut retarder un peu un pas à grande vitesse.
