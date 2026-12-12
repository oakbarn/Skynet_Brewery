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

### 5 fils {#5-wires}

Câblez ses **deux fils moteur** comme une vanne à inversion de polarité (un relais avec contacts NC et NO, ou un pont en H). Ses fils ouverte et fermée servent seulement à un voyant hors de Skynet : laissez-les hors de la carte, ou câblez-les à votre voyant comme son schéma l'indique.

## Autres cartes {#other-boards}

- **Une vanne avec un fil commun, un fil Open et un fil Close, ou une vanne à 2 ou 5 fils :** voir [Autres sortes de vannes motorisées](#other-kinds-of-motorized-valves) plus haut.
- **Un actionneur AC** (120 V) : câblez-le comme une pompe sur un SSR ou un relais, par un électricien qualifié.
- **Arduino Opta :** utilisez un de ses relais à la place de la carte relais.

## Le côté technique {#the-technical-side}

- Une vanne consomme le plus pendant qu'elle bouge : dimensionnez l'alimentation pour toutes les vannes qui peuvent bouger en même temps.
- Dans le programme du Mega (`Mega_BrewPanel.ino`), le Port doit être dans `OUTPUT_PINS`.
