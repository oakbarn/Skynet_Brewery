# Importer mes Workspaces et Scripts {#import-my-workspaces-and-scripts}

Une fois que le Setup Interview a construit votre brasserie à partir de votre **import .brucfg** (vos cuves, Interfaces et collecteurs),
ceci apporte le reste de votre ancienne installation : vos propres Onglets et vos Scripts, changés en Processus Skynet. Un **nouveau**
Schéma est créé. Le Schéma que vous avez n'est pas modifié.

Ouvrez-le par **☰ Menu > 📥 Import my Workspaces and Scripts** (Administrateurs). Vos Workspaces deviennent des Onglets et vos Scripts des
Processus. Il n'est dans le Menu que si vous avez importé votre brasserie avec l'Importer.

## Page 1 : le nom {#page-1-the-name}

- **New Schema name** commence avec le nom de votre fichier .brucfg (mybrewery.brucfg donne mybrewery). Changez-le comme vous voulez.
- **Start from** est le Schéma dont le nouveau est une copie : ses cuves, Interfaces, collecteurs, tuyaux et Processus. Il commence sur
  celui chargé maintenant, celui que le Setup Interview a construit.

## Page 2 : Onglets et Scripts {#page-2-tabs-and-scripts}

Une case pour chacun de vos Onglets et chaque Script. Décochez-en un pour le laisser de côté.

## Page 3 : Globales {#page-3-globals}

Chaque Globale commence sur ce que son usage suggère. Choisissez ce qu'elle **devient** (Becomes) :

- **gGlobal** : une valeur que seuls les Processus utilisent.
- **Both** : une gGlobal montrée sur son Onglet, là où elle était.
- **Widget** : montrée sur son Onglet, là où elle était, pour la voir ou la taper.
- **Leave out** : pas importée.

Le **nom de la gGlobal** commence par son Type (gV_ gS_ gT_ gD_ gB_) ; changez le reste si vous voulez.

Cliquez **✔ Make the Schema**.

## Ce que vous obtenez {#what-you-get}

- Chacun de vos Onglets devient un nouvel Onglet. Un nom déjà pris reçoit un numéro (Brew Day 2).
- Un Appareil sur la même Interface et le même Port qu'un Appareil du Schéma de départ **est** cet Appareil : un Clone de celui-ci est
  placé là où était le vôtre. Tout le reste arrive comme l'Importer l'a fait.
- Chaque Script devient un **Processus**, fait par des règles fixes. Une ligne que Skynet ne sait pas encore lire, ou qui nomme un élément
  que le nouveau Schéma n'a pas, est gardée en commentaire marqué **⚠** avec la raison. Un **if** sur une telle ligne devient
  **if false**, donc ce qu'il gardait ne s'exécute pas. Ouvrez le Processus et cherchez ⚠ pour les corriger.
- **Débitmètres :** une ligne qui remettait le compte à zéro (enabled = true) devient **.total = 0**. Un nombre comparé au total était en
  impulsions : il devient la même quantité dans les unités du débitmètre (qt, gal ou L) ; l'ancien nombre est dans un commentaire au-dessus.
  Tout autre usage du total reçoit une ligne ⚠ au-dessus : vérifiez les nombres avec lesquels il est utilisé.
- **Boutons :** leurs lignes fonctionnent telles quelles. Un appui met le Bouton sur ON ; votre Processus le remet sur OFF.
- **Inspecteurs (Inspectors) :** Skynet n'en a pas. Un Inspecteur montrait une variable de son Script ; il devient donc le Widget de ce
  genre de variable, là où était l'Inspecteur :
  - une **value** devient un **Value Widget**, une **string** un **Text Widget**, un **time** un **Time Widget**, un **datetime** un
    **DateTime Widget**, et un **onoff** un **LED Widget**.
  - celui que son Script remplit seulement en copiant un Device devient un **Clone** de ce Device.
  - celui qui montrait seulement son Label sur une image de fond devient un **Picture Widget** avec cette image.

  Le Processus fait à partir de son Script règle le Widget chaque fois qu'il règle la variable.
- **Graphiques (Graphs) :** votre première installation a mis chaque Graphique sur le seul Onglet **Graphs**. Dans le nouveau Schéma,
  chacun retourne sur son propre Onglet, là où votre ancienne installation l'avait, et son nom finit par l'ID de cet Onglet. Un Onglet Graphs resté vide
  n'est pas gardé. Le Schéma que vous avez garde son Onglet Graphs.
- **Le démarrage automatique (Auto Start) n'est jamais activé.** Les Scripts qui l'avaient sont listés : ajoutez-les à Auto Start une
  fois vérifiés.

La page 4 liste tout, chaque Inspecteur aussi, avec **Load it now**. Vérifiez chaque Processus, puis testez-le avec **Testing** activé avant un vrai brassage.

## Commandes vocales (Voice Commands) {#voice-commands}

Avec Use Voice Commands activé, le bouton devient **Load it now and set the Voice Commands**. Il charge le nouveau Schéma et ouvre
**☰ Menu > Voice Commands** : chaque Appareil et Widget avec les mots que vous dites à Alexa, Google Home ou Siri. **▶** les dit à voix
haute, **Hard to say?** et **Easier to say** proposent des mots plus simples, une ligne rouge est utilisée deux fois ou ne peut pas
servir, et **Save** les garde. Vous pouvez ouvrir le même tableau depuis le Menu à tout moment.

## Effacer ce que l'import garde pour plus tard {#clear-what-the-import-holds-for-later}

Vous ne reviendrez jamais à votre ancien programme ? **☰ Menu > 🗑 Clear the import items held for later** (Admins) supprime ce que
votre fichier d'import garde encore pour cette page : les Workspaces pas encore devenus des Onglets, les Scripts, Globales et
Inspecteurs, et les éléments gardés pour être importés plus tard.

- Un avertissement rouge vient d'abord. Il indique combien il y en a de chaque sorte, et dit que cela **ne peut pas être annulé**.
  **Go back** ne change rien ; **Yes, delete them** les efface.
- **Ceci reste :** vos Appareils, Onglets et Processus, les fichiers de votre ancien programme, et les sauvegardes de firmware
  qu'utilise **↩ Put the old firmware back**. Le Setup Interview peut toujours lire vos Interfaces et Ports dans le fichier d'import.
- Ensuite, les deux éléments du Menu disparaissent. Un nouvel export depuis l'Importer ramène les éléments.
