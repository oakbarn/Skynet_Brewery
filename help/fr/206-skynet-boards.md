# Cartes Skynet {#skynet-boards}

Une **carte** (une **Interface**) est l'Arduino, l'ESP ou le Raspberry Pi auquel vos Devices sont câblés. Vous la choisissez dans **➕ Add Interface > Board**. Skynet règle ensuite le reste d'après la carte : ses choix de **Connection** et ses **Ports** (broches IO), avec les bons Ports PWM, compteur, analogiques et de bus pour cette carte.

**Skynet est prévu et câblé pour l'Arduino Mega 2560** (une carte 5 V). Toutes les autres cartes de la liste peuvent aussi servir. Une carte doit être On et parler au Brain pour faire quoi que ce soit.

> **⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil en électricité. Consultez un électricien qualifié.** (Règle 6.20)

## Les cartes {#the-boards}

| Carte | Volts | Ports (broches IO) | Ports PWM vrais | Ports compteur (débitmètres) | Ports analogiques | Connection |
|---|---|---|---|---|---|---|
| **Arduino Mega 2560** (la norme) | 5 V | D2-D53 | D2-D13, D44-D46 | D2, D3, D18-D21 | A0-A15 (broche 54-69) | USB, shield Ethernet, WiFi par un pont ESP32 |
| Arduino Uno R3 | 5 V | D2-D13 | D3, D5, D6, D9, D10, D11 | D2, D3 | A0-A5 | USB, shield Ethernet |
| Arduino Uno R4 (Minima ou WiFi) | 5 V | D0-D13 | D3, D5, D6, D9, D10, D11 | D0-D3, D8 | A0-A5 | USB, shield Ethernet, WiFi (R4 WiFi seulement) |
| Arduino Nano | 5 V | D2-D13 | D3, D5, D6, D9, D10, D11 | D2, D3 | A0-A7 | USB, module Ethernet |
| Arduino Nano Every | 5 V | D0-D13 | D3, D5, D6, D9, D10 | tous les Ports | A0-A7 | USB, module Ethernet |
| Arduino Leonardo | 5 V | D0-D13 | D3, D5, D6, D9, D10, D11, D13 | D0-D3, D7 | A0-A11 (A6-A11 sont D4, D6, D8, D9, D10, D12) | USB, shield Ethernet |
| Arduino Micro | 5 V | D0-D13 | D3, D5, D6, D9, D10, D11, D13 | D0-D3, D7 | A0-A11 (A6-A11 sont D4, D6, D8, D9, D10, D12) | USB, module Ethernet |
| Arduino Due | **3,3 V** | D2-D53 | D2-D13 | tous les Ports | A0-A11 | USB, shield Ethernet |
| Arduino GIGA R1 WiFi | **3,3 V** | D0-D53 | D2-D13 | tous les Ports | A0-A11 | USB, shield Ethernet, WiFi |
| Arduino Nano ESP32 | **3,3 V** | D0-D13 | tous les Ports | tous les Ports | A0-A7 | USB, WiFi |
| Adafruit Grand Central M4 | **3,3 V** | D0-D53 | la plupart des Ports (liste d'Adafruit) | D0-D3, D6, D7, D14-D19, D23, D28, D32, D33 | A0-A15 (A0-A7 = broche 67-74, A8-A15 = broche 54-61) | USB, shield Ethernet |
| Adafruit Feather M0 (WiFi) | **3,3 V** | D0, D1, D5, D6, D9-D13 | D5, D6, D9-D13 | tous les Ports | A0-A5 | USB, WiFi (Feather M0 WiFi seulement) |
| ESP32 | **3,3 V** | GPIO 0, 2, 4, 5, 12-19, 21-23, 25-27, 32-36, 39 | tous les Ports de sortie | tous les Ports | A0, A3-A7 (GPIO 36, 39, 32-35) | USB, Ethernet (ESP32 avec prise), WiFi |
| ESP8266 (NodeMCU, Wemos D1) | **3,3 V** | GPIO 0, 2, 4, 5, 12-16 | tous les Ports sauf GPIO 16 | tous les Ports sauf GPIO 16 | A0 | USB, WiFi |
| Arduino Opta (Lite, RS485 ou WiFi) | alimentation **24 V** | Relais 1-4, I1-I8 | Relais 1-4 (un avertissement : voir plus bas) | I1-I8 (impulsions lentes) | I1-I8 (0-10 V) | USB, Ethernet (intégré), WiFi (Opta WiFi seulement) |
| Raspberry Pi | **3,3 V** | GPIO 2-27 | tous les Ports (PWM matériel : GPIO 12, 13, 18, 19) | tous les Ports | aucun (utilisez un ADS1115) | Ethernet, WiFi |

- **La liste des Ports ne propose que les Ports que la carte possède.** Un Port que la carte n'a pas est refusé. Sur un ESP32, les GPIO 6-11 sont la mémoire de la carte et ne sont jamais proposés, et les GPIO 34, 35, 36 et 39 ne peuvent que lire (entrées) : une sortie ne peut pas les utiliser.
- **Les Ports partagés avec l'Ethernet, le WiFi, l'USB ou une carte SD le disent toujours.** Dans la liste des Ports ils indiquent,
  par exemple, **SPI: not on Ethernet; shared with RTD boards** (D11-D13 sur un Uno, D50-D52 sur un Mega), **WiFi bridge
  (Serial1): not on WiFi** (D18 et D19 sur un Mega) ou **microSD slot** (une Olimex ESP32-EVB). Un Port qui ne peut pas marcher avec la
  connexion de l'Interface n'est pas proposé du tout : D18 et D19 d'un Mega en WiFi par un pont ESP32 ; en Ethernet, les broches SPI
  d'une carte avec un shield Ethernet (et une entrée sur D53 d'un Mega) ; les broches Ethernet d'un ESP32 (GPIO 19, 21, 22, 25, 26, 27)
  en Ethernet. Sur une carte installée en USB, choisir un de ces Ports donne un avertissement, pour le savoir avant de câbler. Les Ports qu'une
  carte ne peut jamais utiliser (USB, mémoire flash) sont **Not Available**.
- **Changer la connexion plus tard** (par exemple un Mega installé en USB qui reçoit un shield Ethernet) : si des Devices utilisent des
  Ports que la nouvelle connexion ne peut pas utiliser, Skynet ne refuse pas. Une fenêtre les liste chacun avec les Ports libres qui
  lui conviennent ; choisissez-en un pour chacun et appuyez sur **Move and switch**. Skynet les déplace, puis change la connexion de
  l'Interface. Déplacez aussi chaque fil sur la carte vers son nouveau Port. En passant à l'Ethernet, elle dit aussi : **Ensure there
  is no SD card in the slot. If there is one, remove it.** (Assurez-vous qu'il n'y a pas de carte SD dans la fente. S'il y en a une,
  retirez-la.) Sans Device sur le chemin, le changement se fait tout de suite.
- **Les broches de démarrage viennent en dernier.** Sur un ESP32 (GPIO 0, 2, 5, 12, 15) et un ESP8266 (GPIO 0, 2, 15), certains Ports décident de la façon dont la carte démarre. Skynet les propose en dernier.
- **Uno R4 : 8 mA par Port.** Un Port d'un Uno R4 donne au plus 8 mA (un Uno R3 ou un Mega donne 20 mA). Utilisez un module relais ou un SSR qui a son propre circuit de commande ; ne branchez jamais une bobine de relais nue ou une LED puissante directement sur le Port.
- **L'Ethernet utilise D10.** Sur une carte connectée par un shield ou un module Ethernet, D10 est au shield et n'est pas proposé. Sur un Mega qui n'est pas en Ethernet, D10 est proposé en orange avec *Reserved for Ethernet: see Help*, et le choisir donne un avertissement (Règle 6.10).
- **D4 est la broche de carte SD** d'un shield Ethernet. Sur toute carte qui prend un shield, D4 porte *SD card pin* et le choisir donne un avertissement : **SD Card Not Supported. Never insert an SD Card!** (Carte SD non prise en charge. N'insérez jamais de carte SD !) Laissez la carte SD dehors : elle pourrait gêner la connexion avec le Brain. Skynet n'a aucun code pour lire ou écrire une carte SD, elle ne sert donc à RIEN dans Skynet sur un Mega. D4 marche quand même pour un Device en Ethernet (chargez le nouveau programme du Mega). Chaque fois qu'un Mega est ajouté ou importé, une fenêtre rappelle de retirer toute carte SD de son shield. (Règle 6.11)
- **Leonardo et Micro : A6-A11 sont aussi D4, D6, D8, D9, D10, D12.** Une broche, deux noms : un Device sur A6 prend D4, donc D4 n'est plus proposé (et l'inverse).
- **Grand Central : un débitmètre par interruption.** Ses 16 Ports compteurs ont chacun leur propre interruption, donc tous les débitmètres peuvent tourner en même temps.
- **Nano ESP32 :** D1 donne peu de courant (une résistance est sur sa ligne), il est donc proposé en dernier pour les sorties. A4-A7 ne peuvent pas lire quand le WiFi de la carte est allumé : en WiFi, en choisir un donne un avertissement.
- **ESP32 : broches de démarrage GPIO 0, 2, 5, 12 et 15.** L'ESP32 les lit à la mise sous tension : elles sont donc proposées en dernier, marquées **start-up pin ⚠**. En choisir une ouvre une fenêtre rouge qui dit ce qui peut mal tourner : GPIO 12 tirée au niveau haut empêche la carte de démarrer ; GPIO 0 tenue au niveau bas la fait attendre un firmware ; GPIO 2 tenue au niveau haut peut empêcher le chargement du firmware par USB ; GPIO 5 et GPIO 15 peuvent passer à On un instant à la mise sous tension, ne les utilisez donc jamais pour un chauffage, une vanne de gaz ou une pompe. Vous pouvez quand même utiliser le Port, mais vous êtes responsable de la sécurité de votre brasserie et de tout ce qui y est branché. **Annuler** remet la liste comme avant.
- **ESP32 : GPIO 16 et GPIO 17** dépendent du module sur la carte. Lisez le nom imprimé sur le capot métallique du module ESP32 : sur un **WROOM** ce sont des Ports normaux, sûrs à utiliser ; sur un **WROVER** ils servent à la mémoire supplémentaire du module (PSRAM), donc un Device sur eux ne marchera pas et peut faire planter la carte ou la faire agir bizarrement. Ils sont proposés en dernier, et en choisir un donne un avertissement. Une fois que vous savez, réglez **ESP32 Module** sur l'Interface : **WROOM** arrête l'avertissement, **WROVER** cache GPIO 16 et GPIO 17 de toutes les listes de Ports, et **Unsure (Not Known)** garde l'avertissement. Une carte du fichier de l'Importer qui avait déjà un Device sur GPIO 16 ou GPIO 17 est réglée sur WROOM.

  Beaucoup de cartes ESP32 impriment GPIO 16 comme **RX2** et GPIO 17 comme **TX2** : cherchez ces deux noms sur la carte.

  ![WROOM : les Ports 16 et 17 sont sûrs à utiliser](help_pictures/ESP32_WROOM_Board.svg)

  Certaines cartes WROVER impriment quand même **16** et **17** à côté de deux broches. Ne les utilisez pas : la mémoire supplémentaire du module les utilise.

  ![WROVER : n'utilisez jamais les Ports 16 et 17](help_pictures/ESP32_WROVER_Board.svg)

- **Arduino Opta :** un automate (PLC) alimenté en 24 V. Ses Ports portent un nom : **Relais 1-4** (normalement ouverts, au plus 250 V CA et 10 A) et les entrées **I1-I8** (numériques 0-24 V ou analogiques **0-10 V**, pas 0-5 V). Tout Device peut y aller, comme sur un Mega : un relais prend toute sortie et une entrée prend toute lecture. Seule une lecture sur un relais est refusée (un relais ne peut pas lire). Comme sur un Mega, une sonde ou un chauffage demande quelque chose câblé entre lui et la carte, et Skynet donne **un avertissement** qui dit quoi :
  - **Sondes de température :** les entrées de l'Opta lisent 0-10 V, donc la plupart des sondes demandent un circuit ajouté. L'avertissement le nomme, selon le type de sonde :

    | Sonde Skynet | Quoi ajouter sur un Opta |
    |---|---|
    | NTC 10K (ou autre NTC) | Un transmetteur de température NTC à sortie 0-10 V (réglé sur votre NTC : 10K, B 3950), câblé sur I1-I8 |
    | RTD PT100 | Une **extension analogique Opta (A0602)**, qui lit elle-même les sondes PT100 ; ou un transmetteur PT100 à sortie 0-10 V, câblé sur I1-I8 |
    | RTD PT1000 | Un transmetteur PT1000 à sortie 0-10 V, câblé sur I1-I8 |
    | Thermocouple (K, J, T ...) | Un transmetteur pour votre type de thermocouple, à sortie 0-10 V, câblé sur I1-I8 |
    | LM35, TMP36 | Rien qu'une alimentation 5 V pour le capteur : sa sortie va directement sur I1-I8 (environ 0,25 °C par pas) |
    | DS18B20 (OneWire) | L'Opta n'a pas de OneWire : gardez les sondes DS18B20 sur un Mega (on peut mélanger les cartes), ou remplacez-les par des sondes NTC 10K ou PT100 avec un transmetteur. Un module DS18B20 vers RS485 marchera quand Skynet aura le RS485 |

    Réglez la plage du transmetteur (par exemple 0-150 °C) sur le transmetteur.
  - **Chauffage commandé en PWM ou Pseudo PWM :** une commutation rapide use un relais. Utilisez un SSR piloté par une **extension numérique Opta à sorties statiques (D1608S)**, ou faites marcher le chauffage en Marche/Arrêt avec Cycle de service ou Hystérésis.
  - **Un moteur pas à pas :** un driver pas à pas avec son propre contrôleur (un relais ne peut pas donner les impulsions de pas), ou mettez le moteur sur un Mega.
  - **Un ADS1115 :** l'Opta n'a pas de broches I2C pour lui ; câblez un capteur 0-10 V directement sur I1-I8, ou utilisez l'A0602.
  - **Un relais** donne un avertissement, avec l'avertissement électrique ; **une Entrée analogique** donne un avertissement 0-10 V.
  - Les modules d'extension se branchent sur le port latéral de l'Opta. Le programme Opta de Skynet et sa prise en charge des modules d'extension viendront plus tard dans le plan du firmware.
- **Raspberry Pi :** le Pi fait du PWM sur toutes les broches, mais GPIO 12, 13, 18 et 19 ont le PWM matériel : ils portent *Best for True PWM: see Help*, en bleu.

## Cartes 3,3 V {#3-3-v-boards}

Une carte 3,3 V ne doit jamais recevoir 5 V sur un Port : cela peut la détruire. Quand vous mettez un de ces Devices sur un Port d'une carte 3,3 V, Skynet montre **un seul avertissement**, puis vous décidez :

1. **Une entrée numérique** (un interrupteur, un interrupteur à flotteur, un bouton-poussoir) : câblez-la au 3,3 V, jamais au 5 V. Un interrupteur se place entre le Port et GND (le pull-up de la carte), ou utilisez un convertisseur de niveau.
2. **Un capteur analogique 0-5 V** (par exemple un capteur de pression) : il met plus de 3,3 V sur le Port. Utilisez un diviseur de tension, un capteur 3,3 V ou une carte ADS1115.
3. **Un relais** (un Digital Out ou une sortie PWM) : beaucoup de modules relais 5 V ne commutent pas depuis un Port 3,3 V. Utilisez un module relais fait pour un signal 3,3 V, ou un SSR (la plupart commutent de 3 à 32 V).

**Vous pouvez mélanger des cartes 5 V et 3,3 V.** Chaque carte est sa propre Interface, et les avertissements suivent la carte de chaque Device : un Mega et un Grand Central dans la même brasserie, c'est très bien.

## Le programme sur la carte {#the-program-on-the-board}

La liste des cartes rend justes les listes de Ports du Panel pour chaque carte. Le programme Skynet sur la carte (son firmware) est écrit et testé pour l'**Arduino Mega 2560**. Le programme des autres cartes est la prochaine étape du plan firmware Skynet : un seul programme partagé, écrit en pensant à chaque carte de cette liste.

L'**Arduino Opta** est dans la liste pour que vous puissiez dès maintenant prévoir ses Ports. Son propre programme viendra plus tard dans le plan du firmware Skynet (après le Mega et le Grand Central).
