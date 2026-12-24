# Mash Delta et Fermentor Deltas {#mash-delta-and-fermentor-deltas}

Un **Delta** montre l'écart entre une température et celle qu'elle devrait avoir : la lecture moins le Setpoint. C'est un **Value
Widget** avec **Temperature Delta** sur On (Règle Skynet 2.90).

| Il affiche | Couleur | Quand |
|---|---|---|
| **−1.1 °C Cold** | Bleu | sous le Floor (plancher) |
| **+0.2 °C On Temp** | Vert | entre le Floor et le Roof |
| **+0.9 °C Hot** | Rouge | au-dessus du Roof (plafond) |
| **---** | Gris | rien à montrer : pas d'empâtage en cours, le fermenteur est Off, ou la sonde n'a pas de lecture |

Le signe et le mot disent toujours la même chose que la couleur : on peut le lire sans les couleurs.

## Floor et Roof {#floor-and-roof}

- Le **Floor** est le Setpoint moins la **Band**, le **Roof** le Setpoint plus la Band. La Band commence à **1 °C**, soit **1.8 °F**
  quand vos Units sont US. C'est un écart, il n'y a donc pas de 32.
- Un **chauffage en Hysteresis** sur la même sonde s'allume au Setpoint plus son Offset et s'éteint au Setpoint. Quand il s'allume au
  Floor ou plus bas, le Floor descend à 0.5 °C sous son point d'allumage, pour qu'un cycle de chauffe normal reste Vert.
- Un **refroidisseur**, et le Cool Offset d'un **Fermentor Control**, déplacent le Roof de la même façon ; son Heat Offset déplace le Floor.
- Une fois Bleu ou Rouge, il ne redevient Vert qu'à 0.2 °C à l'intérieur de la ligne, pour qu'une lecture posée sur la ligne ne clignote pas.
- Vert veut dire que **la sonde** est à température. Un empâtage peut avoir des points chauds et froids : remuez et vérifiez à la main en cas de doute.

## Le Mash Delta le jour de brassage {#the-mash-delta-on-brew-day}

- Le Tab **Brew House** a un **Mash Delta** sous la sonde de la cuve d'empâtage.
- Au début de l'empâtage, le Brew Day met son Setpoint au **Mash Step 1**. Pendant la montée au Step 2 ou au Step 3, le Setpoint est la
  température de ce palier : il affiche **Cold** jusqu'à ce que l'empâtage y arrive.
- À **Mash Steps Done**, et quand vous faites Stop ou un New Brew Day, il revient au gris **---**.
- Dans votre propre Process : `wgt_VAL_Mash~Delta_BH.setpoint = skn_rcp_Mash_Step_1_Temp` le règle, et
  `wgt_VAL_Mash~Delta_BH.setpoint = NULL` l'efface.

## Fermentor Deltas {#fermentor-deltas}

- Chaque **Fermentor Control** a un **Fermentor Delta** à côté de sa sonde. Il suit le Setpoint du fermenteur tant que celui-ci est On.
  Off (vide ou au repos), il est gris.
- Un **cold crash** ou tout grand changement de Setpoint affiche Rouge ou Bleu jusqu'à ce que la bière rattrape. C'est normal.

## Ses Properties {#its-properties}

- **Temperature Delta** : On fait de n'importe quel Value Widget un Delta.
- **Delta Probe** : la sonde qu'il suit. **Mash Tun** suit la sonde de la cuve d'empâtage. **None** : un Process règle la valeur.
- **Band (±)** : jusqu'où autour du Setpoint c'est encore On Temp, tapé dans vos Units.

## Importé de votre fichier .brucfg {#imported-from-your-brucfg-file}

Un Inspector de votre ancienne installation qui montrait un écart de température, comme **MashTempDelta**, arrive comme un simple Value
Widget, réglé par son propre Process, sans couleurs : son ancien calcul peut ne pas correspondre à celui de Skynet. Pour le colorer, mettez
**Temperature Delta** sur On et choisissez sa **Delta Probe**, puis retirez les lignes de
son Process qui le règlent : Skynet le calcule alors lui-même.
