# Caractéristiques du Tout-en-un et interrupteurs de chauffe {#all-in-one-attributes-and-heater-switches}

Un Tout-en-un (BrewZilla, Grainfather, DigiBoil, Anvil Foundry ou toute autre marque électrique) fait tout le Hot Side dans une seule
cuve. Skynet garde ce qu'il a, pour que le Jour de Brassage ne demande que ce que votre appareil sait faire (Règle Skynet 5.52).

## En ajouter un {#adding-one}

**Add Widget** > **Manual** > **All in One** ouvre la fenêtre avec ses trois champs obligatoires (Graphic, Label, Size ; voir
[Widgets manuels, le raccord en Y et le Tout-en-un](267-manual-widgets-y-fitting-all-in-one.md)). **All in One (any other make)** est un
dessin simple de Tout-en-un électrique pour une marque dont Skynet n'a pas d'image.

Sous **What it has** :

- **Temperature Controller :** Built In (son propre panneau de commande) ou Separate (un boîtier de régulation à côté).
- **Pump :** Built In, External (une pompe à côté) ou None.
- **Outlets :** cochez chaque sortie qu'il a : Spigot, Bottom Drain, Pump Out, Recirculation Arm.
- **Grain Holder :** Malt Pipe, Basket, Bag ou None.
- **Heater Switches :** combien (None, 1, 2 ou 3) et les watts de chacun, si vous les connaissez.

Une marque connue les remplit pour vous. C'est un point de départ : vérifiez chacun sur votre propre Tout-en-un, puis cochez
**Checked** dans ses Propriétés. La ligne rouge reste jusque-là. Tous peuvent être changés plus tard dans ses Propriétés.

## Les interrupteurs de chauffe le Jour de Brassage {#heater-switches-on-brew-day}

Une BrewZilla Gen 3 a trois interrupteurs de chauffe et un DigiBoil en a deux, chacun allumant une partie de la résistance. Dans ses
Propriétés, choisissez quels interrupteurs sont sur On pour chaque partie du brassage :

- **Heating Strike Water**
- **Mash**
- **Heating to the Boil**
- **Boil**

Laissé sur **Suggested**, Skynet les utilise tous pour chauffer l'eau et atteindre l'ébullition, le plus petit pendant l'Empâtage, et
tous sauf le plus petit pour tenir l'ébullition. Trop de puissance peut brûler ou caraméliser le moût, donc l'Empâtage demande en
général le moins.

Quand un Process allume la chauffe, la fenêtre dit quels interrupteurs, par exemple *Turn ON only Switch 1 (1000 W) on your BrewZilla;
the others OFF.* Quand l'ébullition est atteinte, elle demande une fois de plus si les interrupteurs de l'ébullition ne sont pas les
mêmes.

Trouvez les réglages d'interrupteurs qui conviennent à votre brasserie et à votre environnement. La taille du brassin et la
température ambiante peuvent changer le meilleur choix un Jour de Brassage.

## Ce que le Jour de Brassage saute {#what-brew-day-skips}

Avec **Pump: None**, une étape de pompe sur lui est sautée, et le journal du Process le dit.
