# Caractéristiques du Tout-en-un et interrupteurs de chauffe {#all-in-one-attributes-and-heater-switches}

Un Tout-en-un (BrewZilla, Grainfather, Anvil Foundry ou toute autre marque électrique) fait tout le Hot Side dans une seule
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
- **Diameter** et **Height :** mesurés à l'intérieur, comme une Kettle, en cm ou en pouces.
- **Heater Switches :** combien (None, 1, 2 ou 3) et les watts de chacun, si vous les connaissez.

Une marque connue les remplit pour vous à partir des pages des fabricants, et le Diameter et la Height pour la taille la plus proche
de votre Size. Ce ne sont que des suppositions : les fabricants les changent selon la taille, la tension et la version, et donnent
parfois des dimensions extérieures. Quand vous créez un Tout-en-un, une fenêtre bleue le dit. Réglez chacun pour votre propre modèle,
mesurez le Diameter et la Height intérieurs, puis cochez **Checked** dans ses Propriétés.

## Le DigiBoil {#the-digiboil}

Un DigiBoil est une Kettle électrique, pas un Tout-en-un. **Add** > **Vessel** > **DigiBoil** ouvre la même fenêtre avec son **Job**
obligatoire : **HLT**, **Brew Kettle** ou **BIAB vessel** (empâter et bouillir dedans avec le grain dans un sac ; il fonctionne alors
comme un Tout-en-un). Il n'a pas les lignes Controller, Pump ni Grain Holder, mais il a son Spigot, son Diameter et sa Height, et ses
deux interrupteurs de chauffe (un DigiBoil 110 V : Switch 1 = 1000 W, Switch 2 = 500 W, de gauche à droite). La même fenêtre bleue
dit que ce sont des suppositions.

## Les interrupteurs de chauffe le Jour de Brassage {#heater-switches-on-brew-day}

Une BrewZilla Gen 3 a trois interrupteurs de chauffe et un DigiBoil en a deux, chacun allumant une partie de la résistance. Dans ses
Propriétés, choisissez quels interrupteurs sont sur On pour chaque partie du brassage :

- **Heating Strike Water**
- **Mash**
- **Heating to the Boil**
- **Boil**

Laissé sur **Suggested**, Skynet les utilise tous pour chauffer l'eau et atteindre l'ébullition, et tous sauf le plus gros pendant
l'Empâtage. Pour tenir l'ébullition, il utilise le plus gros seul s'il fait 1900 W ou plus (comme le disent les manuels BrewZilla),
sinon tous (un DigiBoil 110 V bout sur les deux, 1500 W). Sans watts tapés, le Switch 1 est pris comme le plus gros et l'ébullition
les utilise tous. Trop de puissance peut brûler ou caraméliser le moût, donc l'Empâtage demande en
général le moins.

Quand un Process allume la chauffe, la fenêtre dit quels interrupteurs, par exemple *Turn ON only Switch 1 (1000 W) on your BrewZilla;
the others OFF.* Quand l'ébullition est atteinte, elle demande une fois de plus si les interrupteurs de l'ébullition ne sont pas les
mêmes.

Trouvez les réglages d'interrupteurs qui conviennent à votre brasserie et à votre environnement. La taille du brassin et la
température ambiante peuvent changer le meilleur choix un Jour de Brassage.

## Un seul Jour de Brassage pour chaque Tout-en-un {#one-brew-day-for-every-all-in-one}

Chaque Tout-en-un et chaque cuve BIAB font le même Jour de Brassage. Ses mots viennent de la cuve : son Label, l'endroit où vous lisez
et réglez sa température, et ce qu'elle a. Par exemple :

- un BrewZilla Gen 4 : *Set the BrewZilla Gen 4 Target to 152 °F, in the RAPT App or on its Control Panel* (réglez la cible dans la
  RAPT App ou sur son Control Panel) ;
- toute autre marque : *Set the temperature on your Grainfather to 152 °F*, puis *Click when the Grainfather Control Panel shows it*.

Skynet ne peut ni lire ni changer la température d'un appareil réglé à la main : il vous le demande et attend **Done**. Une pompe
qu'il n'a pas, ou une sortie non cochée, est sautée. Les Sample Schemas **Brewzilla 3**, **BrewZilla Gen 4**, **All in One** et
**DigiBoil BIAB** l'utilisent tous.

## Un Manifold vers et depuis votre Tout-en-un {#a-manifold-to-and-from-your-all-in-one}

Si votre Transfer Profile (☰ Menu > Default settings > Transfer Profile) a une ligne d'une autre cuve vers votre Tout-en-un, par exemple
un DigiBoil où vous chauffez l'eau de rinçage, Skynet envoie l'eau de rinçage par cette ligne une fois le grain soulevé. S'il a une ligne
de votre Tout-en-un vers un fermenteur, le moût passe par cette ligne, juste après le contrôle du fermenteur. Une pompe que vous faites
marcher à la main sur la ligne vous est demandée On puis Off. Sans ligne, vous rincez et utilisez le robinet (Spigot) à la main, comme
avant.

## La pompe le Jour de Brassage {#the-pump-on-brew-day}

Avec **Pump: External**, ses Propriétés montrent **Pump run by** :

- **une pompe sur un Port :** Skynet la met en marche et l'arrête quand le Jour de Brassage en a besoin, sans rien demander ;
- **une Manual Pump :** Skynet vous demande de la mettre en marche et de l'arrêter, par son Label ;
- **By hand :** Skynet vous demande de mettre en marche et d'arrêter la pompe à côté de votre Tout-en-un.

Une pompe **Built In** est demandée sur l'appareil lui-même.

## Le Grain Holder le Jour de Brassage {#the-grain-holder-on-brew-day}

Les mots du Jour de Brassage nomment ce qui tient votre grain : le malt pipe, le panier à grain ou le sac BIAB. Avec un **Bag** (BIAB) :

- le sac va dedans une fois l'eau d'empâtage chaude, pour qu'il ne repose jamais sur un fond chaud pendant que l'eau chauffe ;
- chaque fois que la maische chauffe avec le sac dedans (à partir de l'étape 2 de la maische, et le mash out), les mots disent de
  soulever le sac du fond ou de remuer pendant qu'elle chauffe, pour qu'il ne brûle pas ;
- à la fin de la maische : *Lift and drain the BIAB bag* (soulevez et égouttez le sac BIAB).

Avec **None**, le grain va directement dans l'eau et il n'y a pas d'étape pour soulever ou égoutter.

Un Jour de Brassage que vous avez déjà reçoit ces mots une fois, sauf si vous avez changé ces lignes vous-même.

## Ce que le Jour de Brassage saute {#what-brew-day-skips}

Avec **Pump: None**, une étape de pompe sur lui est sautée, et le journal du Process le dit.
