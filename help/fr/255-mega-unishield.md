# BruControl MEGA UniShield {#brucontrol-mega-unishield}

Le **BruControl MEGA UniShield** est un shield dans lequel se branche une carte au format Mega : une **Arduino Mega 2560**, une
**Arduino Due** ou une **Adafruit Grand Central M4**. La carte garde son propre programme Skynet. Le UniShield ajoute **48 sorties de
puissance** (driver outputs) qui envoient le courant directement à une vanne motorisée, à la bobine d'un relais ou d'un contacteur, ou
à une petite pompe DC, si bien que la plupart des petites charges DC n'ont pas besoin de carte relais.

## Le régler dans Skynet {#setting-it-up-in-skynet}

1. Ajoutez l'Interface comme d'habitude (**Devices page > 🔌 Interfaces > ➕ Add Interface**) et choisissez sa **Board** : Arduino
   Mega 2560, Arduino Due ou Adafruit Grand Central M4.
2. Dans **Shield**, choisissez **BruControl MEGA UniShield**. La case Shield n'existe que pour ces trois cartes.
3. Choisissez la **Connection**. **USB** est la plus sûre. Un shield **Ethernet** s'empile sur la carte Riser du UniShield et prend les
   broches 4, 10 et 50, 51, 52 : ces Ports ne sont plus proposés. Le **WiFi** passe par le pont ESP32 de Skynet sur les broches 18 et 19.

## Ses limites {#its-limits}

D'après la Product Note du UniShield :

| Quoi | Le plus qu'il peut commuter |
|---|---|
| Une sortie de puissance (une borne D) | 2,5 A |
| Un driver (4 sorties) | 5 A |
| Une banque (VA, VB, VC ou VD : 3 borniers, 12 sorties) | 12 A |

Chaque banque a sa propre borne d'alimentation : une banque peut faire tourner des vannes en 24 V et une autre des relais en 12 V. Une
borne D sort la tension de sa banque quand elle est **On** : elle est donc **Active High seulement**. Invert (Active Low) ne marche que
sur une broche **P**, qui va directement à la broche de la carte et ne supporte que quelques milliampères.

## Running amps {#running-amps}

Chaque Device a **Running amps (A)** dans **⬢ Pin attributes** : le courant qu'il tire quand il est allumé. Lisez-le sur son étiquette,
ou calculez-le : watts ÷ volts = ampères. Une vanne motorisée de 2 W tire environ 0,17 A en 12 V et environ 0,08 A en 24 V.

Sur un UniShield, Skynet avertit **une fois** quand un Device y est réglé sur **Invert**, ou que son **Running amps** dépasse **2,5 A**,
à l'ajout ou au changement et dans le [Wiring Table](253-wiring-table). Ensuite, c'est vous qui décidez. Tout ce qui dépasse 2,5 A (une
résistance, une grosse pompe) passe par un relais ou un contacteur, avec seulement la bobine sur le UniShield.

**Pas encore vérifié :** les totaux de 5 A par driver et de 12 A par banque. Pour cela, Skynet a besoin du plan de câblage du UniShield
(quel Port est sur quelle borne). Vingt vannes à 0,17 A chacune ne font qu'environ 3,4 A en tout : les vannes seules en sont très loin.

⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil électrique. Consultez un électricien agréé.
