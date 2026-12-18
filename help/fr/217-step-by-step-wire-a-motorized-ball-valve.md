# Pas à pas : câbler une vanne à bille motorisée {#step-by-step-wire-a-motorized-ball-valve}

Une **vanne à bille motorisée** s'ouvre et se ferme par son propre petit moteur. Le type courant a **3 fils** : alimentation +, un fil de **commande**, et GND. Du courant sur le fil de commande l'ouvre ; sans courant elle se ferme. Ce guide câble la vanne **HLT out** de l'exemple 3 Vessel sur le Port **D24**.

> **⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil en électricité. Consultez un électricien qualifié.** (Règle 6.20)

> **Vous êtes responsable de votre propre sécurité.** Ce guide montre une façon simple et très générale de câbler cette pièce. Il ne peut pas connaître votre câblage, vos pièces ni votre installation électrique. Lisez la fiche technique de chaque pièce avant de la câbler, et faites faire ou vérifier par un électricien qualifié tout ce qui est sur le courant alternatif (secteur). Câblez hors tension, la carte débranchée.

La carte de l'exemple est l'**Arduino Mega 2560**, la carte standard de Skynet. Les autres cartes se câblent de la même façon : seuls les noms des Ports changent (voir [Skynet Boards](206-skynet-boards)).

## Il vous faut {#you-need}

- Un **Port** libre (le HLT out de l'exemple utilise **D24**).
- Un canal de **module relais** ([Pas à pas : câbler une carte relais](215-step-by-step-wire-a-relay-board)).
- Une **alimentation 12 V ou 24 V DC** : la tension de la vanne (une alimentation fait marcher plusieurs vannes).
- Une **vanne à bille motorisée**, 3 fils, un fil de commande (son câblage est sur son étiquette) (voir [Motorized Ball Valve](13-glossary#motorized-ball-valve)).

![Câblage : câbler une vanne à bille motorisée](help_pictures/Step_Wire_MBV_01_Wiring.svg)

## Étape 1. Le relais {#step-1-the-relay}

Câblez la carte relais au Mega, avec son **IN** sur le Port **D24**.

## Étape 2. L'alimentation permanente {#step-2-always-on-power}

Câblez le **+V** de l'alimentation au fil **power +** de la vanne, et aussi au **COM** du relais.

## Étape 3. Le fil de commande {#step-3-the-control-wire}

Câblez le **NO** du relais au fil de **commande** de la vanne.

## Étape 4. La masse {#step-4-ground}

Câblez le fil **GND** de la vanne au **-V** de l'alimentation.

## Étape 5. Ajouter le Device dans Skynet {#step-5-add-the-device-in-skynet}

Ajoutez-le comme dans [Pas à pas : ajouter un Device](207-step-by-step-add-a-device) : choisissez **Valves** > **Motorized Ball Valve, open / closed (relay)** sur le Port **D24**.

## Étape 6. Vérifier {#step-6-check-it}

Mettez le Device On : après quelques secondes la vanne tourne pour s'ouvrir. Off : elle tourne pour se fermer. Si elle fait l'inverse, votre vanne est du type « courant pour fermer » : passez sur son autre fil comme le montre son étiquette.

## Autres sortes de vannes motorisées {#other-kinds-of-motorized-valves}

Deux fils seuls ne disent pas comment une vanne fonctionne. Avant de la câbler, lisez son étiquette ou son schéma pour ses **volts**, **AC ou DC**, et si elle est **normalement ouverte** ou **normalement fermée**. Coupez le courant avant de toucher au câblage.

| Votre vanne | Comment elle fonctionne | Ports dans Skynet |
|---|---|---|
| **3 fils : alimentation +, un fil de commande, GND** (ce guide) | Le courant sur le fil de commande l'ouvre | Un |
| **3 fils : un fil commun, un fil Open et un fil Close** | Le courant entre le commun et le fil Open l'ouvre ; entre le commun et le fil Close la ferme. La polarité n'est jamais inversée | Deux (**Dual Throw**) |
| **2 fils, retour par ressort** | Le courant la fait bouger ; un ressort la ramène quand le courant est coupé | Un |
| **2 fils, inversion de polarité (DC)** | Inverser + et - l'ouvre ou la ferme ; elle reste en place sans courant | Un, par un relais avec contacts NC et NO, ou deux avec un pont en H |
| **5 fils** | Deux fils moteur la font marcher comme une vanne à inversion de polarité ; les autres fils disent seulement ouverte ou fermée (ils allument un voyant). Skynet ne les utilise pas | Comme l'inversion de polarité |

### Un fil commun, un fil Open et un fil Close {#a-common-wire-an-open-wire-and-a-close-wire}

Câblez le fil commun au **-V** de l'alimentation. Câblez le fil **Open** par un relais (son **NO**, avec **COM** sur **+V**) sur le Port **D24**, et le fil **Close** par un second relais sur le Port **D25**. Dans les Properties du Device, ⬢ Pin attributes, réglez **Dual Throw: second Port** sur **D25** : Skynet allume alors D24 pour ouvrir et D25 pour fermer, jamais les deux ensemble (voir [Dual throw](167-dual-throw)).

### 2 fils, retour par ressort {#2-wires-spring-return}

Câblez-la comme aux étapes 1 à 4, avec ses deux fils à la place des fils d'alimentation et de commande. Si son étiquette dit **normalement ouverte** (le courant la ferme), activez **Invert / active low** dans ses ⬢ Pin attributes, pour que On reste ouvert.

### 2 fils, inversion de polarité : un relais avec contacts NC et NO {#2-wires-reverse-polarity-a-relay-with-nc-and-no-contacts}

La plupart des brasseurs utilisent un relais avec **contacts NC et NO sur deux pôles** (un relais DPDT) pour inverser les deux fils. Un Port le commande. Relais au repos : la vanne reçoit - sur le fil A et + sur le fil B, et se ferme. Relais activé : + sur le fil A et - sur le fil B, et elle s'ouvre. Si elle fait l'inverse, échangez le fil A et le fil B.

![Câblage : vanne à 2 fils, inversion de polarité par un relais](help_pictures/Step_Wire_MBV_02_Reverse_Relay.svg)

### 2 fils, inversion de polarité : un pont en H {#2-wires-reverse-polarity-an-h-bridge}

Une **carte pont en H** (un canal moteur, comme un L298N ou un DRV8871) inverse aussi les fils. Elle prend deux Ports : **IN1** sur **D24** et **IN2** sur **D25**. Réglez **Dual Throw: second Port** sur **D25**, pour que D25 soit toujours l'inverse de D24 : D24 allumé l'ouvre, D25 allumé la ferme. Reliez le GND de la carte, le GND du pont en H et le -V de l'alimentation.

![Câblage : vanne à 2 fils, inversion de polarité par un pont en H](help_pictures/Step_Wire_MBV_03_HBridge.svg)

- **Pas encore testé sur du vrai matériel :** cette méthode suit les fiches techniques des cartes ; Skynet n'a pas encore commandé une vanne avec.
- **Choisissez une carte pour la tension de votre vanne.** Pour une vanne 12 V ou 24 V : une carte **L298N** (jusqu'à environ 35 V, 2 A) ou une carte **DRV8871** (jusqu'à 45 V, 3,6 A). Une carte **DRV8833** ne va que jusqu'à environ 10 V : pas pour une vanne 12 V ou 24 V.
- **Un pont en H s'allume avec HIGH** (la plupart des cartes relais s'allument avec LOW) : activez **Invert / active low** dans ses ⬢ Pin attributes, pour que D24 allumé mette le + sur OUT1.
- **L298N :** laissez son cavalier **ENA** en place (il allume le canal). Elle perd environ 2 V, donc une vanne 12 V reçoit environ 10 V ; la plupart des vannes 9-24 V s'en accommodent. En 24 V, retirez son cavalier **5V** et alimentez sa broche **+5V** par le 5 V de la Mega.
- **Votre vanne n'a pas de fins de course ?** Réglez son **Run time** (voir [Dual throw](167-dual-throw)), pour que les deux Ports s'éteignent après chaque mouvement.

**En option : un relais d'activation.** Pour plus de sécurité, une carte relais sur un troisième Port (ici **D22**) peut alimenter l'**ENABLE** du pont en H : le **COM** du relais au 5V de la Mega et son **NO** à ENABLE. Retirez le cavalier **ENA** de la carte et ajoutez une résistance de **rappel à la masse de 10k ohm** entre ENABLE et GND, pour que la vanne ne puisse pas bouger tant que ce relais est sur Off. Ajoutez ce Port comme Device **On/Off** ([Pas à pas : câbler une carte relais](215-step-by-step-wire-a-relay-board)).

![Câblage : pont en H avec un relais d'activation](help_pictures/Step_Wire_MBV_04_HBridge_Enable.svg)

### Pont en H fait maison ou tout fait ? {#homemade-or-ready-made-h-bridge}

**Achetez une carte pont en H toute faite.** Un pont en H, ce sont quatre interrupteurs autour du moteur : deux côté + et deux côté -. Un interrupteur + et l'interrupteur - en face font tourner la vanne dans un sens ; l'autre paire la fait tourner dans l'autre sens.

- **Court-circuit (shoot-through) :** si l'interrupteur + et l'interrupteur - du **même côté** sont allumés ensemble, même un instant, ils court-circuitent l'alimentation directement au GND : un transistor grille, un fusible saute ou un fil chauffe. La puce d'une carte toute faite ne peut pas le faire, quoi que reçoivent ses broches IN. Une carte faite maison a besoin de son propre **temps mort** (une courte pause après l'extinction d'un interrupteur avant que l'autre s'allume) et d'un **verrouillage**, pour qu'une mauvaise broche, un redémarrage de la carte ou un fil desserré ne puisse jamais allumer les deux.
- **Retour de tension :** le moteur renvoie une pointe de tension chaque fois qu'il s'arrête. Les cartes toutes faites ont les diodes intégrées ; une carte faite maison en demande quatre.
- **Chaleur :** les cartes toutes faites ont un dissipateur, ou une puce qui se coupe seule quand elle chauffe trop ou tire trop de courant.
- **Coût :** une carte toute faite coûte environ 3 à 10 $, à peu près le prix des pièces pour en faire une.

Le Dual Throw de Skynet éteint un Port avant d'allumer l'autre (le **Dual Throw delay** ajoute une pause), mais cela ne sert à rien quand la carte redémarre ou qu'un fil se desserre : la protection doit être dans le matériel. Si vous voulez construire le vôtre, construisez le **relais avec contacts NC et NO** ci-dessus : un seul relais déplace les deux pôles ensemble, donc, câblé comme son dessin le montre, il ne peut pas court-circuiter l'alimentation.

### 5 fils {#5-wires}

Câblez ses **deux fils moteur** comme une vanne à inversion de polarité (un relais avec contacts NC et NO, ou un pont en H). Ses fils ouverte et fermée servent seulement à un voyant hors de Skynet : laissez-les hors de la carte, ou câblez-les à votre voyant comme son schéma l'indique.

## Autres cartes {#other-boards}

- **Une vanne avec un fil commun, un fil Open et un fil Close, ou une vanne à 2 ou 5 fils :** voir [Autres sortes de vannes motorisées](#other-kinds-of-motorized-valves) plus haut.
- **Un actionneur AC** (120 V) : câblez-le comme une pompe sur un SSR ou un relais, par un électricien qualifié.
- **Arduino Opta :** utilisez un de ses relais à la place de la carte relais.

## Le côté technique {#the-technical-side}

- Une vanne consomme le plus pendant qu'elle bouge : dimensionnez l'alimentation pour toutes les vannes qui peuvent bouger en même temps.
- Dans le programme du Mega (`Mega_BrewPanel.ino`), le Port doit être dans `OUTPUT_PINS`.
- Une vanne sur pont en H prend ses deux Ports dans `OUTPUT_PINS` (ici D24 et D25).
