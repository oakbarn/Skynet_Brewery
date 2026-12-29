# L'éditeur de Processes {#the-process-editor}

L'écran **Processes** a deux rangées d'outils au-dessus de l'éditeur, la plupart en images (icônes) :

- **La rangée du haut :** la liste des Processes, **New**, puis **Delete** (la poubelle rouge), **Recycle Bin** (corbeille), **Check** (la coche verte), **Start** (rouge quand le Process est arrêté, vert quand il tourne), **Stop**, **Restart** et **Save**. Le nom de votre brasserie est au milieu (**Skynet Panel** si vous n'êtes pas Patron). Puis **Predictive text**, **Key** (ce que veut dire chaque couleur), **📐 Constants**, et la Menu Bar : Sound, Emergency Off, le **?** jaune et **☰ Menu** (voir [La Menu Bar](40-menu-bar)).
- **La deuxième rangée :** **Tout arrêter** (Stop all, le panneau Stop rouge : il arrête chaque Process qui tourne), **Find** (la loupe), **Find in All Processes** (la loupe sur fond violet : elle cherche dans chaque Process), **Go To** (la flèche) avec sa case **Line / Section**, puis **Insert Line After** avec sa case bleu clair et cinq boutons : **Conditionals**, **Skynet Special**, **Devices**, **Widgets** et **Common**, chacun avec un petit ▾ gris car il ouvre une liste (voir plus bas). À droite, **Undo**, **Save** et **Close**, à la même place sur chaque page.

L'image Save de la rangée du haut et le bouton Save font la même chose. Chacun d'eux est aussi dans le **☰ Menu** quand l'éditeur de Processes est ouvert, sous **Process Editor**. Le ☰ Menu a aussi le reste : le nom, la classe, la Version et l'état du Process, **Update Version**, **Add steps**, **Restart if it fails**, **Suggest**, **Picture**, **Save to file**, **Colors** et **Rename**. La barre jaune du Simulator est masquée quand l'éditeur de Processes est ouvert ; **☰ Menu > Show Simulator bar** la ramène jusqu'à ce que vous en sortiez.

**Les problèmes et l'Output** sont dans une colonne à droite du code :

- **En haut**, les problèmes trouvés par Check (cliquez sur l'un d'eux pour aller à sa ligne), ou *No problems found*, et **Clear**, qui vide la fenêtre Output.
- **Output** a une liste. **Current Process** montre ce qu'affiche (print) le Process ouvert dans l'éditeur. **All Variables** montre la valeur actuelle de chacune de ses variables (pendant qu'il tourne) et de chaque gGlobal, mise à jour chaque seconde. Sous **Running**, la liste a aussi chaque Process qui tourne : choisissez-en un, il s'ouvre dans l'éditeur et devient le Current Process, jusqu'à ce que vous en choisissiez un autre. **Start** ou **Restart** montre toujours le Process que vous venez de lancer.
- **Reset every Start** (désactivé au départ) : quand il est activé, les anciennes lignes Output d'un Process sont effacées chaque fois que ce Process démarre, pour ne voir que cette exécution. Chaque navigateur retient les deux choix.

Sur un téléphone, la colonne est sous le code.

Chaque étape de l'ajout d'un Process, avec des images : [Pas à pas : ajouter un Process](240-step-by-step-add-a-process).

## Insert Line After et les cinq boutons {#insert-line-after-and-the-five-buttons}

**Insert Line After** met des lignes pour vous, avec les bons noms et les bons mots. Sa case bleu clair contient un numéro de ligne : ce que vous choisissez va sur une **nouvelle ligne après cette ligne**, avec le même retrait, et le numéro descend d'un pour que le choix suivant aille dessous. Un clic dans le Process met dans la case la ligne cliquée, ou tapez un numéro (**0** met la ligne tout en haut).

- **Conditionals :** `if`, `elseif`, `else`, `endif`, `wait`, `goto`, `goLine`, `step` et un `[label]` où goto peut sauter.
- **Skynet Special :** les commandes que seul Skynet a (`ask`, `close_all_valves`, `open_all_valves`, `all_pumps_off`, `all_heaters_off`, `wait_boil`, `take_reading`, les alertes houblon, le Chiller et le verrou de l'Equipment), les **noms skn_** (ils vont au curseur) et les **📐 Constants**.
- **Devices :** Pumps, Valves, Manual Valve, PWM, Heating Element et Probe.
- **Widgets :** Text, Audio, Graphic, Value, Time et DateTime.
- **Common :** toutes les autres commandes habituelles (`sleep`, `delay`, `start`, `stop`, `play`, `print`, `show tab`, `new value` ...).

Une commande choisie dans Conditionals, Skynet Special ou Common est mise et la liste se ferme. Devices et Widgets restent ouverts pour d'autres choix ; un clic à côté, **Échap** ou le même bouton les ferment.

- **Les listes déroulantes de Devices et Widgets** ne listent que ce qui est déjà dans ce Schema. Rien n'est ajouté au Schema d'ici. Choisissez-en un d'abord.
- **Les boutons** sous une liste mettent la ligne pour celui choisi : `.visible = true`, `.state = true` (en marche ou ouvert), `.method = "PID"`, `.play = true`. Les boutons `.visible` et `.state` vont avec la dernière Pump, Valve, Manual Valve, PWM ou Heating Element choisie.
- **Les cases bleu clair** servent à taper une valeur pour la liste ou le bouton juste au-dessus : un fichier son, un fichier image, un nombre, une heure, une date et heure ou la consigne (SV) d'une Probe. Tapez-la et appuyez sur **Entrée** (ou sur le bouton **.path =** au-dessus), et toute la ligne est mise, par exemple `w_Strike_Volume = 7.5`.

**Faire une ligne en choisissant :** après un mot qui attend un nom (`if `, `wait `, `start ` ...) ou un signe (`== `, `and ` ...), le Device ou le Widget choisi va juste au curseur, puis **PV** (`.value`) ou **SV** (`.setpoint`) après lui. Ainsi Conditionals > **if**, puis Devices > Probe > votre Probe, puis **PV**, donne `if HLT_Probe.value` ; tapez la suite. **Ctrl+Z** retire tout cela.

`Audio_1.play = true` fait jouer un Audio Widget et `= false` l'arrête (comme `.active`).

## Numéros de ligne et Go To {#line-numbers-and-go-to}

Chaque ligne a son numéro sur le côté gauche. Un numéro rouge est une ligne qui a un problème, un vert est la ligne où en est un Process en marche.

**Go To** saute à une ligne ou à une Section :

- Choisissez **Line** dans la case à côté de la flèche Go To, tapez le numéro de ligne dans la case bleu clair et appuyez sur **Entrée** (ou sur la flèche Go To).
- Choisissez **Section**, tapez le nom de la Section (par exemple **Sparge**) et appuyez sur **Entrée**. Une Section est une ligne `step "Sparge"` ou un label `[Sparge]`. Le nom entier la trouve, une partie aussi. La case bleu clair s'élargit pendant que vous tapez.
- Avec la case vide, la flèche Go To (ou **Ctrl+G** sur un PC) demande le numéro de ligne. Ctrl+G marche aussi dans l'éditeur **Schema.json**.

La ligne est surlignée et amenée à l'écran.

## Ouvrir l'éditeur de Processes et choisir un Process {#opening-the-process-editor-and-picking-a-process}

Ouvrez l'éditeur de Processes depuis **☰ Menu > Processes**, ou, pendant que vous êtes dans **Edit layout**, avec **📝 Processes** sur la barre Edit layout (à côté de 🔨 Build Tab). Revenez avec **☰ Menu > Tabs**.

L'éditeur s'ouvre prêt à modifier : il montre le Process que vous aviez ouvert en dernier sur cet ordinateur ou ce téléphone (la première fois, le premier Process de la liste). Cliquez dans la zone et tapez, puis appuyez sur **Save**.

Choisissez le Process à travailler dans la liste en haut de l'éditeur. **➕ Add New Process...** est le premier de cette liste ; viennent ensuite vos Processes, groupés par classe (Flow, Sub, Repeat, Looper) dans leur Order. La liste sur le côté gauche marche toujours aussi, et c'est là que vous changez les numéros d'Order.

## Un nouveau Process {#a-new-process}

1. Appuyez sur **New** (ou choisissez **➕ Add New Process...** dans la liste) et tapez le nom. Les espaces sont permis : ils deviennent **_** dans le nom du Process (**My New Brew Process** devient **My_New_Brew_Process**, c'est ainsi qu'un autre Process le lance : `start My_New_Brew_Process`). La ligne 1 du nouveau Process garde le nom tel que vous l'avez tapé.
2. La boîte **New Process** demande de quelle sorte il est. Cliquez sur une des quatre cases (elle devient rouge), puis appuyez sur **Save** :
   - **Flow** : le brassage lui-même. Les Processes Flow suivent un jour de brassage, l'un lançant le suivant. Ils sont numérotés 1, 2, 3 ... dans l'ordre où ils se lancent.
   - **Sub** : une tâche utilisée à plus d'un endroit (remplir une cuve, faire un transfert), appelée par un Process Flow. Numérotés S1, S2, S3 ...
   - **Repeat** : un petit outil commun, souvent un endroit d'attente dans le Process qui l'appelle. Numérotés R1, R2, R3 ...
   - **Looper** : tourne en arrière-plan tout seul et n'est jamais appelé. Numérotés L1, L2, L3 ... Override et Stop all le laissent tourner.
3. **La sorte ne peut plus être changée une fois enregistrée.** Elle s'affiche à côté du nom du Process. Si vous avez choisi la mauvaise, faites un nouveau Process et collez-y le texte.

**Close** (ou ✕) ne crée rien. Le nouveau Process commence par quelques lignes : son nom, puis `// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.` (à vos propres risques ; suivez vos propres règles de sécurité ; vous êtes responsable. Chaque Process l'a en ligne 2, les exemples Skynet et les Process Templates aussi), **Created on** avec la date et l'heure de sa création (par exemple `//Created on 261123 14h 23M` : année, mois, jour, puis heures et minutes), la ligne `//This Process was written by its user, not by Skynet` (écrit par son utilisateur, pas par Skynet), puis quelques commentaires qui rappellent de dire ce que fait le Process et montrent comment s'écrivent les commentaires (`/* ... */` pour plusieurs lignes, `//` pour une seule). Le nouveau Process d'un Patron indique aussi **Created by** avec le nom de votre brasserie, la ligne MIT License et **Copyright ©** avec le nom de votre brasserie (voir [Patron](198-patron)). Skynet n'a pas écrit votre Process : sans nom de brasserie, ces lignes sont omises ; vous pouvez taper les vôtres.

Un Process a une clé cachée, donc **Rename** ne change que son nom : chaque autre Process qui le lance ou l'arrête est mis à jour tout seul avec le nouveau nom. Voir la page d'aide Name change and hidden keys.

## Texte prédictif : Ctrl+Espace {#predictive-text-ctrl-space}

Pendant que vous tapez, une liste propose les commandes et les noms qui conviennent ; appuyez sur **Ctrl+Espace** ou **💡 Suggest** pour voir ce qui peut aller au curseur. Pour un Device, il suffit de taper son ID d'Interface et son Port, comme `BR_1wire_1x1` ou `BR_2_`. Voir [Texte prédictif dans l'éditeur de Process](79-predictive-text).

## Chemins d'image : Alt+P {#picture-paths-alt-p}

Appuyez sur **Alt+P** (Option+P sur un Mac) ou sur le bouton **Picture** pour choisir une image ou un son dans une liste, un groupe ou tous, et faire taper son chemin là où est le curseur. Voir [Groupes d'images](57-picture-groups).

## Couleurs {#colors}

Les mots d'un Process sont colorés selon ce qu'ils font :

| Couleur | Ce que c'est | Exemple |
|---|---|---|
| Bleu | Les commandes et leurs mots | `if`, `wait`, `start`, `new value`, `true`, `now` |
| Magenta | Les Devices (sur un port d'un PLC) | `Pump_Red`, `HLT_Temp` |
| Bleu-vert | Les Widgets (seulement dans l'application) | `tm_Mash`, `alm_Hops` |
| Violet | Les gGlobals | `gV_Strike_Target` |
| Noir sur blanc | Les variables créées dans ce Process | `new value count`, puis `count` |
| Olive | Les noms de Processes | `start sub_Fill` |
| Orange | Les opérateurs | `=  +  -  *  /  <  >  ==  and  or  not` |
| Brun | Le texte entre guillemets | `"Mash in"` |
| Or | Les nombres et les durées | `185.5`, `00:10:00` |
| Vert | Les commentaires | `// note` |
| Gris | Les labels et les attributs | `[Mash]`, `goto Mash`, `tm_Mash.visible` |

Un nom qui n'est ni un Device, ni un Widget, ni un gGlobal, ni une variable, ni un Process reste sans couleur. C'est un moyen rapide de repérer une faute de frappe.

Appuyez sur **Color key** pour voir la liste à l'écran. L'interrupteur **Colors** éteint et rallume les couleurs pour vous seulement (les autres personnes gardent leur propre choix). Avec le téléphone ou le PC en mode sombre, les couleurs sont un peu plus claires pour être faciles à lire.

## Les commentaires d'autres langages {#comments-from-other-languages}

Un commentaire est une note pour les personnes ; le Process le saute. Tous ceux-ci marchent :

```
// a comment, as in C, C++, C#, JavaScript and Node.js
# a comment, as in Python
' a comment, as in Visual Basic
/* a comment that can go
   over several lines, as in C, C++, C#, JavaScript */
V_HLT_Out = true    // a comment can also go at the end of a line
```

(Commentaires à la manière de C, C++, C#, JavaScript et Node.js ; de Python ; de Visual Basic ; sur plusieurs lignes ; et en fin de ligne.)

Le texte entre guillemets n'est jamais un commentaire, donc `print "Pump #2"` affiche `Pump #2`. Les lignes à l'intérieur de `/* ... */` sont laissées telles quelles quand un Process est enregistré, donc les numéros d'étape et le nouveau style ne sont pas mis dans vos notes.

## Save to file (enregistrer dans un fichier) {#save-to-file}

Ouvrez la liste **Save to file...** et choisissez quoi enregistrer. Le fichier va dans le dossier Téléchargements (Downloads) de l'ordinateur ou du téléphone que vous utilisez.

- **Whole Process as text (.txt)** : tout le Process exactement comme il est dans l'éditeur.
- **Whole Process as XML in color (.xml)** : ouvrez-le dans n'importe quel navigateur web (Edge, Chrome, Safari, Firefox) pour voir le Process en couleurs avec les numéros de ligne et une légende. Le texte brut est aussi gardé dedans, pour que d'autres programmes puissent le lire.
- **Highlighted part as text (.txt)** et **Highlighted part as XML in color (.xml)** : surlignez d'abord quelques lignes dans l'éditeur (faites glisser dessus, ou sur un téléphone appuyez longuement, puis faites glisser les poignées), puis choisissez l'un de ces deux. Le nom du fichier dit quelles lignes, par exemple `Fill_HLT_lines_7-18.xml`.
- **Notepad++ colors file** : voir plus bas.

Ce qui est enregistré, c'est ce que vous voyez dans l'éditeur, même avant d'appuyer sur **Save**.

## Les couleurs dans Notepad++ {#colors-in-notepad}

**Notepad++ colors file** crée `Skynet_Process_Notepad++.xml` avec les mêmes couleurs que le panel et les noms de vos propres Devices, Widgets, gGlobals, variables et Processes. Quand vous ajoutez de nouveaux noms, enregistrez de nouveau le fichier et importez-le de nouveau.

Pour l'utiliser sur un PC Windows :

1. Ouvrez Notepad++.
2. Cliquez sur **Language**, puis **User Defined Language**, puis **Define your language...**.
3. Cliquez sur **Import...**, choisissez `Skynet_Process_Notepad++.xml` et cliquez sur **Open**. Fermez la fenêtre.
4. Fermez Notepad++ et rouvrez-le.
5. Ouvrez un Process (un fichier `.txt` du dossier `processes`), puis cliquez sur **Language** et choisissez **Skynet Process** près du bas de la liste.

Un fichier général qui colore les commandes, les commentaires, les nombres, le texte, les opérateurs et les noms qui commencent par `gG` (les gGlobals) est dans le dossier du panel sous `docs/Skynet_Process_Notepad++.xml`.

## Delete et la Recycle Bin (corbeille) {#delete-and-the-recycle-bin}

**Delete** n'efface pas un Process. Il demande d'abord, puis déplace le Process dans la **Recycle Bin** (le dossier `processes/Recycle_Bin` sur le Brain).

Appuyez sur **Recycle Bin** (la poubelle noire avec les flèches de recyclage, sur la rangée du haut) pour voir ce qui a été supprimé et quand :

- **Look** montre ce qu'il contient, en couleurs.
- **Restore** vous demande de confirmer, puis remet le Process dans la liste avec sa classe et son réglage « Restart if it fails ». Si un Process de ce nom existe maintenant, on vous demande un autre nom pour le restaurer.
- **Delete for good** vous demande de confirmer, puis l'efface. Cela ne peut pas être annulé.

Tout le monde peut regarder dans la Recycle Bin ; seuls les Admins peuvent restaurer ou effacer.

## Rechercher et remplacer {#find-and-replace}

**Find** (ou **Ctrl+F** ; **Ctrl+H** pour remplacer) cherche dans le Process ouvert. **Aa** respecte les majuscules et les minuscules, **Whole word** (mot entier) saute les noms plus longs. Les boutons haut et bas (ou **Entrée** et **F3**) passent d'une correspondance à l'autre. **Replace** change une correspondance, **Replace all** toutes ; appuyez sur **Save** pour les garder, **Ctrl+Z** les annule.

La même barre (Ctrl+F et Ctrl+H) se trouve dans l'éditeur de **Process Template** (☰ Menu > Brew Process > **👁 View** ou **✏ Edit**) et dans l'éditeur de texte de l'**Aide** (**✏ Edit page**). Chaque correspondance est surlignée, et la correspondance en cours est plus foncée. Un Skynet Process Template ne peut pas être changé : il a Find mais pas Replace.

**All Processes** cherche dans tous les Processes et liste chaque correspondance avec l'allure qu'aura la ligne après le changement. Décochez celles à laisser tranquilles, puis appuyez sur **Replace ticked** pour enregistrer ces Processes. Un Process en marche garde l'ancien texte jusqu'à ce qu'il soit relancé.

## L'éditeur Schema.json (Admins) {#the-schema-json-editor-admins}

La page **Schema.json** (Admins seulement, sur la Top Line ; elle s'appelait **Config** avant) montre tout le fichier de configuration, `config/brewery.json`, sous forme de texte : Tabs, Devices, Widgets, tuyaux, Interfaces et réglages. Elle a les mêmes **Find**, **Replace** et **Go to line**.

- **Check** teste le fichier comme le panel le charge au démarrage et montre la ligne qui pose problème.
- **Save** le vérifie d'abord et n'enregistre pas un fichier que le panel ne peut pas charger. Enregistrer arrête les Processes en marche et reconnecte les cartes. L'ancien fichier est d'abord copié dans `config/backups`.
- **Save as .json file** enregistre un Schema comme un seul fichier `.json` sur cet ordinateur (voir la page d'aide *Schema.json*).
- **Backups** liste les copies. **Open** en montre une dans l'éditeur (rien ne change tant que vous n'appuyez pas sur Save) ; **Restore** la remet après avoir demandé.
