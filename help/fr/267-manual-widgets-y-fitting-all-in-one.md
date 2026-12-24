# Widgets manuels, le raccord en Y et le Tout-en-un {#manual-widgets-the-y-fitting-and-the-all-in-one}

Ils étaient marqués « coming » dans la liste de mots de l'Importateur. Ils sont maintenant dans le Panel (Règle Skynet 5.51).

## Les Widgets manuels {#the-manual-widgets}

Chacun est dessiné sur un Onglet comme la vraie pièce, mais aucune Interface ni aucun Port ne le commande. Un clic dessus, ou une
ligne de Process comme `wgt_MGB_Burner~1_BH.state = true`, montre une fenêtre qui vous demande de le faire à la main. Il change,
et le Process continue, seulement quand vous appuyez sur **Done**.

- **3 Way Valve (MV3) :** une vanne à bille 3 voies à passage en L avec un levier. Elle a trois IP : **In**, **A** et **B**.
  Off = In vers A, On = In vers B. Le côté vers lequel elle n'est pas tournée est fermé : le débit sur l'Onglet ne va que dans ce sens.
- **Gas Burner (MGB) :** un brûleur que vous allumez à la main avec une allumette ou un briquet. La fenêtre dit **LIGHT** ou
  **TURN OFF**, et sous Done : *You, the end user, are solely responsible for safety. Follow all the gas safety instructions from your gas supplier.*
- **Gas Igniter (MGI) :** un allumeur que vous actionnez à la main, comme un bouton d'étincelle.
- **RO Valve (MRO) :** la vanne d'un filtre à osmose inverse. Elle marche comme la Tap Water Valve : l'eau en sort quand elle est
  ouverte, et son débit est bleu.

Ajoutez-les dans **Edit layout** > **Add Widget** > **Manual**. La 3 Way Valve, la RO Valve et le Gas Burner sont aussi dans la liste
**Valves**. Comme tout nouveau Widget, ils sont d'abord faits sur l'Onglet 🔨 Build.

## Le raccord en Y {#the-y-fitting}

Un raccord de tuyau en forme de **Y** : une tige et deux bras à 45°. Son nom est **Y_1**, **Y_2** ... Le débit le traverse dans tous
les sens, comme un Tee. Ajoutez-le dans **Edit layout** > **Elbows, Tees ...** ou **Add Widget** > **Fitting**. Les boutons de rotation le tournent.

## Le QD Hose {#the-qd-hose}

Le tuyau à raccord rapide était déjà dans le Panel : **Draw QD hose** dans la barre Edit layout. Son nom est **Hose_1**, **Hose_2** ...
Voir [Raccords rapides et tuyaux QD](127-quick-disconnects-and-qd-hoses.md).

## Le Tout-en-un {#the-all-in-one}

**Add Widget** > **Manual** > **All in One** (ou la liste **Vessel**) ouvre une fenêtre avec trois champs obligatoires :

1. **Graphic :** quel Tout-en-un c'est : BrewZilla Gen 3, BrewZilla Gen 4, Grainfather, Anvil Foundry ou une autre marque. Un
   BrewZilla vient avec ses propres Controls et vannes, réglés à la main ([DigiBoil et Brewzilla](158-digiboil-and-brewzilla.md)). Un
   DigiBoil est une Kettle électrique, pas un Tout-en-un : il a sa propre ligne dans la liste **Vessel**.
2. **Label :** montré sur l'Onglet, et utilisé dans les mots qu'un Process vous montre. Par exemple, avec le Label **BrewZilla**,
   l'étape de l'eau d'empâtage dit *Set the temperature on your BrewZilla to 162 °F*. Changez le Label et les mots changent avec lui.
3. **Size :** ce qu'il contient, dans vos Unités (gallons ou litres).

**✔ OK** reste ⛔ tant que les trois ne sont pas remplis.

Ce qu'il a (régulateur, pompe, sorties, support de grain et interrupteurs de chauffe) : voir [Caractéristiques du Tout-en-un et interrupteurs de chauffe](268-all-in-one-attributes-and-heater-switches.md).
