# Ajouter un Schema exemple {#add-a-sample-schema}

La liste des Schemas (sur la Menu Bar, sur le Tab ☰ Menu > Schema et sur le Tab About) a en bas une section appelée **Add a Sample Schema**. Elle liste les brasseries exemples toutes prêtes fournies avec Skynet. Pour l'instant, il y en a deux :

- **Three vessels, one pump** (trois cuves, une pompe ; c'est aussi le Schema avec lequel commence un nouveau panel)
- **Brewzilla 3** : un Brewzilla tout-en-un de 65 L sans automatisation, tout se règle à la main. Skynet vous dit quoi
  régler sur le Brewzilla (marche, consigne, chauffes, pompe) et attend votre **Done**. Il a aussi le **Water Tab** de
  l'exemple à 3 cuves : ses deux vannes d'eau sont automatisées, mais vous les lancez quand même avec un bouton.

L'exemple à 3 cuves est tenu à jour de chaque nouvelle Règle, c'est donc l'endroit où essayer les nouveautés. L'autre ancien
exemple (Two vessels, one pump) a été mis de côté pour l'instant. Chacun revient, un à la fois, avec le prochain **Update Setup**, une fois
mis à jour des Règles actuelles (voir [Les Sample Schemas Skynet](184-skynet-sample-schemas-setup)).
Les exemples de ce Setup sont aussi listés ici, après l'exemple à 3 cuves. (Certains peuvent aussi revenir comme Schema Templates, voir
[Nouveau Schema à partir d'un Skynet Template](157-schema-templates).)

## Vidéos : l'exemple à 3 cuves, pas à pas {#videos-the-3-vessel-sample-step-by-step}

- ▶ **How to use the 3 Vessel sample, step by step** (comment utiliser l'exemple à 3 cuves, pas à pas ; vidéo bientôt disponible)
- ▶ **How to add another Pump and edit the manifold in the 3 Vessel sample** (comment ajouter une autre pompe et modifier le collecteur dans l'exemple à 3 cuves ; vidéo bientôt disponible)

Les liens seront ajoutés ici dès que les vidéos seront sur YouTube.

Seul un Admin voit cette section.

Les mêmes exemples sont sur le Menu tab **Schema** : appuyez sur **☰ Menu > Schema** (sous **Menu tabs**), puis sur **➕ Add This Schema Template** à côté de l'exemple sous **Add a Sample Schema**.

## En ajouter un {#adding-one}

1. Ouvrez la liste des Schemas.
2. Sous **Add a Sample Schema**, choisissez l'exemple que vous voulez (chacun commence par ➕).
3. Le panel demande si vous voulez continuer. Si des Processes tournent, il les liste, car changer de Schema les arrête et éteint chaque sortie.
4. Appuyez sur **OK**. Une copie de l'exemple est ajoutée comme **nouveau Schema** et chargée.

Le nouveau Schema est nommé d'après l'exemple. Si vous avez déjà un Schema de ce nom, un numéro est ajouté (par exemple « Three vessels, one pump 2 »), vous pouvez donc ajouter le même exemple plus d'une fois.

## Vos propres Schemas ne sont jamais écrasés {#your-own-schemas-are-never-written-over}

Un exemple arrive toujours comme un Schema à lui. Le Schema que vous utilisiez est enregistré tel qu'il était et reste dans la liste des Schemas : choisissez-le pour y revenir. Vous pouvez renommer, cloner ou supprimer la copie de l'exemple comme tout autre Schema.

## Save as User sample {#save-as-user-sample}

Les changements faits sur le Schema d'un exemple restent dans ce Schema. Ajouter l'exemple de nouveau vous en donne une copie neuve.

Pour garder un Schema comme point de départ à vous, choisissez **Save as User sample ...** dans la liste des Schemas. Donnez-lui un
nom et, si vous voulez, une ligne sur ce que c'est. Le Schema et vos Processes, tels qu'ils sont maintenant, sont gardés comme
**User sample** (exemple à vous), listé avec 👤 sous **Add a Sample Schema**. L'ajouter plus tard crée un nouveau Schema, comme pour
tout exemple.

- Un nom déjà dans la liste des exemples reçoit #2, #3 ... : aucun exemple n'est jamais écrasé, et les exemples Skynet ne changent
  jamais.
- Le Schema chargé ne change pas et reste chargé.
- Les User samples sont gardés avec vos réglages (config/user_samples) : une mise à jour n'y touche jamais et Move Brain les emporte.

## Rien de réel n'est commandé {#nothing-real-is-switched}

- Chaque Interface (carte) d'un Schema exemple a **Connection Simulator**, elle parle donc à une carte fictive, jamais à une vraie.
- Tout le panel passe aussi en **Simulator mode** (🧪 à côté de ☰ Menu), comme pour un nouveau Schema vide. Une fenêtre vous dit quand cela arrive.

Pour faire tourner plus tard un exemple sur vos propres cartes : ouvrez chaque Interface (☰ Menu > 🔌 Interfaces), réglez sa vraie connexion (USB ou réseau) et son port, puis appuyez sur **🔌 Real** à côté de ☰ Menu. Voir [Simulateur ou vraies cartes](77-simulator-or-real-boards).

## Aussi dans Settings {#also-in-settings}

Settings > **Start from a sample Schema** montre les mêmes exemples sous forme de cartes. En charger un là l'ajoute aussi comme nouveau Schema et passe en Simulator mode.
