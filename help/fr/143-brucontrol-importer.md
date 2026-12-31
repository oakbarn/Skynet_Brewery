# BruControl Importer

Le **Skynet BruControl Importer** transforme une installation BruControl en Schema Skynet. C'est
la seconde porte du même programme Skynet : il utilise les propres Devices, Widgets, Templates, images et Règles du panneau, donc ce qu'il
crée est exactement ce que crée le panneau.

- **Windows seulement**, sur le **même ordinateur que BruControl** (BruControl ne tourne que sous Windows).
- Il ne fait que **lire** les fichiers de BruControl. BruControl et ses fichiers ne sont jamais changés.
- Il n'a besoin ni de Brain, ni de cartes, ni de connexion. Il s'ouvre dans sa propre fenêtre épurée, comme le panneau.
- **Il a été fait pour BruControl Firmware 46 et avant.** Les firmwares plus récents n'ont pas été vérifiés. Un fichier de configuration
  BruControl ne dit pas quel firmware utilisent ses cartes, donc l'Importer l'affiche sur sa première page et sur la page où vous choisissez le fichier.

## Le démarrer {#starting-it}

Double-cliquez sur **Skynet BruControl Importer** sur le Bureau ou dans le menu Démarrer (dossier Skynet Panel). Le Setup .exe Skynet
l'y met quand vous répondez Oui à sa question BruControl (voir Installer l'Importer). Une fenêtre de commande noire s'ouvre et reste ouverte pendant que vous utilisez l'Importer ; **✖ Close Importer** en haut à droite l'arrête.

## Page 1 : Bienvenue {#page-1-welcome}

Un court mot de bienvenue : ce que fait l'Importer, et qu'il ne change jamais BruControl ni ses fichiers. Cliquez sur **Next ▶**.

**Déjà exporté ?** Une fois que l’Importer a exporté un fichier, un grand encadré rouge en haut de la page de bienvenue le dit, avec sa
date : si vous avez déjà configuré votre Skynet Brewery avec, ne le refaites pas, sauf si vous voulez tout recommencer. **Exporter à
nouveau relance le Setup Interview dans Skynet** : Skynet demande alors une fois **Keep my brewery** ou **Start Over**, et Start Over
construit un nouveau Schema. L’encadré ne bloque rien. **↺ Restart Fresh**, **Start over** et **Start again** retirent aussi l’encadré, pour que la page de bienvenue
soit comme la première fois ; le fichier exporté reste où il est, et l’encadré revient après le prochain export.

**Not importing from BruControl?** Vous n'avez pas besoin de l'Importer pour utiliser Skynet. L'encadré sous le mot de bienvenue a
un bouton **Launch Skynet** : il ouvre le Skynet Panel (pour faire le tour, ou pour monter une nouvelle brasserie avec le Setup
Interview) et ferme l'Importer. Vous pouvez relancer l'Importer à tout moment depuis son raccourci.

La première fois que l'Importer s'ouvre sur un ordinateur, la fenêtre rouge **Safety First!** s'affiche sur cette page. Cliquez sur
**✔ Acknowledge**. Elle ne s'affiche plus sur cet ordinateur.

## Page 2 : BruControl et Skynet {#page-2-brucontrol-and-skynet}

En haut, un encadré rouge **Safety First!** : c'est vous, et non Skynet, qui êtes toujours le premier responsable de la sécurité et du
contrôle. Skynet peut aider dans certains cas, mais vous restez le seul responsable de la sécurité et du contrôle de votre brasserie et de son équipement.

Cette page vous dit ce qui reste pareil (vos cartes, le câblage, les Devices, les écrans, les scripts, les images), ce qui est différent
dans Skynet (il tourne dans un navigateur, quelques mots nouveaux, les images et Templates Skynet, tout arrive à la façon Skynet), et les étapes
par lesquelles l'Importer va vous guider. Sous **Your Scripts**, elle vous parle aussi des **Preset Schema Templates** (ce que
BruControl appelait Configurations) que vous pouvez facilement changer, et pourquoi (OakBarn Brewery : « Je voulais brasser, pas écrire du code ! »).
Cliquez sur **Start ▶**.

| BruControl | Skynet |
|---|---|
| Configuration (.brucfg, ou sa sauvegarde .bak) | Schema |
| Workspace | Tab |
| Script | Process |
| Element avec un port | Device |
| Element sans port | Widget |
| Display name | Label |
| Global | gGlobal |
| Device (une carte) | Interface |
| Timer | Timer Widget |
| Alarm | Alarm Widget |
| Inspector | Clone, ou un Value, Text, Time ou DateTime Widget |
| Graph (Chart) | Graph Widget |

**📖 More** sous le tableau ouvre le reste de la liste des mots (Toggle Switch, Button, Mode of control, Property, Theme, Z Order ...)
et chaque Widget Skynet, sans répéter le tableau. Un Widget que BruControl n'avait pas porte **New in Skynet. None in BruControl**. Sous **Pictures and Sounds**, la page dit aussi que Skynet fait sa propre copie SVG nette de la plupart des images
(jamais des photos ni des images de l'Aide ; votre fichier d'origine n'est jamais modifié), et que **☰ Menu > Settings > Pictures** peut
régler une image sur **Use original**. La page est plus large que les autres, il y a donc moins à faire défiler.

**Sortie et variables des scripts.** Dans Skynet, les lignes affichées par un Process et ses variables restent un choix, comme dans
BruControl : dans l'éditeur de Processes, la liste **Output** à côté du code a **Current Process** (ce qu'affiche le Process ouvert) et
**All Variables** (la valeur actuelle de ses variables et de chaque gGlobal). Skynet ajoute **Reset every Start** : activé, les anciennes
lignes Output sont effacées chaque fois que le Process démarre. Voir [L'éditeur de Processes](30-process-editor).

## Page 3 : Choisir votre fichier de configuration BruControl {#page-3-pick-your-brucontrol-config-file}

**📄 Browse for the config file…** ouvre la propre boîte Ouvrir de Windows dans **Documents\BruControl**, où BruControl garde ses
fichiers de configuration, montrant les fichiers `.brucfg` et les sauvegardes de BruControl (`.bak`) : choisissez le vôtre et il est choisi. Vous pouvez aussi choisir dans la liste :

L'Importer cherche d'abord **seulement dans Documents\BruControl** (le vrai dossier Documents, même quand Windows le garde sur
OneDrive). La liste a deux parties. D'abord viennent les **sauvegardes** de BruControl (`.bak`) de
**Documents\BruControl\Config Backup**, les plus récentes d'abord. Dessous viennent les **fichiers de configuration** (`.brucfg`) de Documents\BruControl,
les plus récents d'abord. Chacun montre sa date d'enregistrement et sa taille. Le fichier choisi est seulement lu ; rien ne lui est fait, donc il est
inchangé après l'import.
BruControl peut aussi y garder une **configuration par défaut** ; elle est listée en dernier et marquée *(BruControl default)*.

**Les sauvegardes marchent aussi.** Les sauvegardes BruControl finissent par `.bak` (par exemple `default.brucfg.20260615.bak`). Une sauvegarde contient le même
fichier de configuration, donc elle s'importe de la même façon. Les sauvegardes sont listées en premier, marquées *(backup of
2026-06-15)*, et le Schema porte son nom, par exemple `default_Backup_2026-06-15`. BruControl garde ses sauvegardes dans
**Documents\BruControl\Config Backup** ; tout ce qui s'y trouve est listé aussi (sauvegardes et tout `.brucfg` que vous y mettez), avec *Config Backup\* devant le nom.
Pour chercher ailleurs, utilisez **📁 Change folder…** (n'importe quel dossier avec un fichier `.bak` ou `.brucfg`) ou **📄 Browse for the config
file…** ; **⌂ Documents\BruControl** revient au propre dossier de BruControl.

- **Taper un dossier :** un dossier complet comme `D:\Brewing` marche. Un court comme `\downloads` ou `Downloads` veut dire ce dossier
  dans votre propre dossier Windows (`C:\Users\<you>\Downloads`).
- **Browse et Change folder** ouvrent la propre boîte de Windows devant l'Importer. Tant qu'elle est ouverte, une note le dit ; si vous ne
  la voyez pas, regardez dans la barre des tâches.
- **« The Importer has stopped »** en haut veut dire que l'Importer ne tourne plus (il a été fermé, ou l'ordinateur a redémarré),
  donc aucun bouton ne peut marcher. Fermez la fenêtre de l'Importer et relancez-le depuis son raccourci. L'Importer tourne en
  arrière-plan sans fenêtre noire ; **Close Importer** l'arrête.

- **Pas de fichier de configuration là, ou seulement celui par défaut ?** L'Importer vous demande d'indiquer le dossier qui contient le vôtre : cliquez sur
  **📁 Change folder…** et choisissez le dossier, ou tapez le dossier dans la case et appuyez sur Entrée (ou cliquez sur **Look**). La fois suivante, la
  boîte Change folder s'ouvre sur le dernier dossier choisi.
- **⌂ Documents\BruControl** revient au dossier habituel.
- **Un fichier de configuration fait un Schema.** Vous pouvez avoir plus d'un fichier de configuration : choisissez-en un, et importez chaque autre
  séparément ensuite. Les fichiers de configuration ne sont jamais combinés.
- **Cliquez** sur un fichier pour voir ce qu'il contient : ses Interfaces (cartes), ses Tabs (workspaces), combien de Devices et Widgets (éléments),
  de Processes (scripts) et de gGlobals il a.
- **Double-cliquez** sur un fichier (ou cliquez dessus puis **Next ▶**) pour le choisir et continuer. Back et Next sont en haut et en bas.

**Informations de connexion BruControl.** Next ouvre une fenêtre avec les informations de connexion du fichier choisi : d'abord comment
charger un firmware (Skynet ou BruControl) par USB, puis chaque carte (Interface) : son ID, la carte BruControl, la carte Skynet, la
connexion, le port USB (COM) ou l'adresse IP et le port, le temps de réponse, Enabled, et combien d'éléments sont sur ses ports.
**🖨 Print** et **📄 Download** (un fichier texte qui s'ouvre dans le Bloc-notes) ont une bordure rouge, et le **Next ▶** de la fenêtre
montre ⛔ tant que vous n'avez pas cliqué l'un des deux pour ce fichier : gardez-le pendant que vous configurez vos Interfaces dans
Skynet. **◀ Back** (ou Échap) revient à cette page pour choisir un autre fichier.

## Noms {#names}

**Vos Labels peuvent être vos Voice Commands.** La première fois que la page Noms s'ouvre, une fenêtre bleue l'explique : chaque élément
reçoit un Label, et sa Voice Command (le nom qu'utilisent Alexa, Google Home ou Siri, comme dans « Turn on Red Pump ») part de lui : la
suggestion plus facile de Skynet quand il en a une, sinon les mots du Label ; une fois enregistrée, elle reste telle quelle, même si le
Label change plus tard. Écrivez donc chaque Label comme vous le direz. Chaque
Voice Command doit être unique : à l'export, chaque élément reçoit la Voice Command que vous lui avez donnée sur la page Voice Commands
(elle commence depuis son Label ; un °F à la fin se dit Temperature). La voix ne marche que si Voice Commands est activé dans Skynet (☰ Menu > Settings > MQTT and voice) et que le
.API de l'élément est Read & Control.

**Utiliserez-vous les Voice Commands ?** La même fenêtre bleue le demande, avec **Not now** et **Set Skynet for Voice Commands** (à droite). La voix peut
toujours être configurée bien plus tard. **Not now** : la page Voice Commands est sautée, et Skynet donne à chaque élément une Voice
Command en coulisses : depuis son Label, et un doublon reçoit un numéro à la fin (Boil Timer 2). Votre réponse va dans le fichier
exporté, donc Skynet démarre avec les Voice Commands désactivées ; quand vous les activez plus tard, Skynet liste celles qu'il a
numérotées pour que vous leur donniez de meilleurs mots.

**La page Voice Commands** vient après Interface/Ports. Elle liste chaque élément et chaque Widget que vous importez, avec sa **Voice
Command** dans une case (elle commence comme le Label) et une case à cocher **Voice**. Changez les mots si vous voulez, ou décochez **Voice**
pour que l'élément n'en ait pas. Une Voice Command qui est sur deux lignes est en rouge, et ces lignes sont ensemble en haut du tableau,
côte à côte : la première ligne garde sa coche et les autres commencent décochées. Donnez à l'une d'elles d'autres mots (la ligne est
cochée pour vous), ou décochez **Voice** si elle ne doit pas en avoir. **Accept** reste grisé tant qu'une ligne est rouge ou qu'une ligne cochée est vide ; une ligne rouge dit combien il en reste. Ce que
vous voyez sur cette page est ce que Skynet reçoit : rien n'est changé après, et aucune fenêtre n'apparaît à la fin.

Chaque ligne montre aussi son **BruControl Name** (deux lignes appelées COOL : Ferm2Cool et Ferm1Cool disent laquelle est laquelle)
et un **▶** : votre ordinateur dit la Voice Command à voix haute, pour que vous entendiez comment elle sonne. Là où les mots peuvent être
difficiles à dire (un mot abrégé comme Temp ou Cntl, des mots collés comme ChillerTemp, des symboles, pas de voyelles), la dernière colonne
dit **Hard to say?** ou **Easier to say:** avec une suggestion : **Use "Mash Tun Burner"** la met dans la case, et son propre **▶** la dit
d’abord. Une suggestion n’est jamais mise d’elle-même et ne bloque jamais **Accept**. Elle vient de règles fixes et d’une liste de mots
(Skynet n’a pas d’IA) : un mot que Skynet ne connaît pas reste tel quel. Une sonde de température finit par Temperature ; deux pareilles
sont distinguées par leur côté (**Brewery** pour le Hot Side, **Fermentor** pour la fermentation) ou par leur BruControl Name ; un Graph est
nommé d’après ce qu’il trace, comme **Mash Tun and HERMS Graph**. Skynet ne peut pas garantir qu’Alexa, Google Home ou Siri comprendront une
Voice Command : celle qui ne marche pas peut être changée plus tard dans Skynet, dans ☰ Menu > Voice Commands.

**Un défaut de BruControl : le même nom deux fois.** BruControl a laissé certains éléments avoir exactement le même nom. Skynet ne sait
pas comment c'est arrivé dans BruControl, mais c'est arrivé. Un Script nomme un élément seulement par son nom, il ne peut donc pas les
distinguer, et dans Skynet chaque nom doit être différent : un seul de chaque peut être importé. Juste après la lecture de votre
fichier, avant toute page, une fenêtre rouge liste chaque nom avec tous les éléments qui le portent. Le côté gauche, **BruControl (Read Only)**, montre son nom
BruControl, son Workspace, son Element Type, son Interface et son Port, sa place sur le Tab, son Layer, s'il était Hidden, et pour une Alarm son fichier son. Le bouton **📜 Where Used in
BruControl** à côté de chaque nom ouvre une fenêtre à gauche, avec **Close**, qui liste chaque ligne de Script BruControl qui utilise le nom
avec ce qu'elle fait (le montre, le cache, l'allume ...), pour que vous voyiez lequel était vraiment utilisé. Le côté
droit, **Skynet Conversion**, a une case **Import**, son Label (vous pouvez le changer ici) et une seule fois pour la paire, ce qu'il devient dans Skynet avec son
Skynet Name. Seul celui coché est importé : il reçoit donc un Skynet Name normal fait avec son Label (sans _2), le même nom que sur les pages suivantes et dans le fichier. Cocher
un **Import** décoche l'autre, pour que vous puissiez les échanger. Quand ils sont l'un sur l'autre sur le Tab, celui du dessus est coché
pour vous. **OK** s'active quand chaque nom a un élément coché. Celui laissé de côté montre une note rouge sous son Label sur sa page,
avec **Change** pour rouvrir la fenêtre.

Les **Units** sont demandées sur la page **Vessels**, la première page qui montre des unités (à côté du Volume). C'est obligatoire :
les cases US et Metric sont décochées au départ (cocher l'une décoche l'autre), et toute autre action sur cette page montre une fenêtre rouge tant qu'aucun n'est choisi. Ce que
montrent vos sondes BruControl (°F donne US, °C donne Metric) est donné à côté comme indice. Les changer convertit tout Volume déjà
tapé dans les nouvelles unités. La page Units du Setup Interview arrive ensuite cochée avec votre choix.

**Revenir plus tard.** Chaque réponse que vous donnez est gardée un instant après. Quand vous rouvrez l'Importer, la page
**Welcome** montre le fichier que vous étiez en train d'importer, avec trois boutons : **▶ Go to where I left off** (toutes vos réponses, sur
la page où vous étiez), **Next ▶ (review my answers)** (toutes vos réponses, depuis la première page, pour les vérifier) et **Start over**
(il demande d'abord, puis efface les réponses gardées pour ce fichier). Le bouton du haut de la page devient alors aussi **▶ Go to where I left off**, à la place de
**Next ▶**. Un fichier que vous avez déjà passé au-delà de la page 3 ne montre plus la fenêtre Connection Information. Vous pouvez aussi choisir
le même fichier de configuration : la page Names propose alors les trois mêmes choix : **▶ Carry on where I left off** (reprendre où j'en étais), **Next ▶ (review my
answers)** ou **Start again** (elle demande d'abord). Cliquer sur **Next ▶** à la place n'efface jamais vos réponses : il propose les trois mêmes
choix, et redemande avant de tout recommencer.

Sur chaque page, **◀ Back**, **Next ▶**, **Restore Page to Import** et **Restart Fresh** sont dans une barre figée en haut : elle y reste quand vous faites défiler.

**Restore Page to Import et Restart Fresh.** Deux boutons sont en haut de chaque page :
- **↩ Restore Page to Import** remet chaque réponse de cette page telle que l'import l'a donnée (sur Boards and Tabs : la petite étape où vous êtes). Les autres
  pages gardent leurs réponses. Il est grisé sur une page sans réponses, comme Welcome.
- **↺ Restart Fresh** efface chaque réponse que l'Importer a gardée pour le fichier de configuration sur lequel vous travaillez (vos autres fichiers gardent
  les leurs), et vous ramène à Welcome. Avant qu'un fichier soit choisi (sur Welcome ou les deux pages suivantes), c'est le fichier que la
  page de bienvenue propose de reprendre, et le prochain fichier choisi repart aussi de zéro. L'encadré rouge « You already exported a file » part aussi.

Chacun demande d'abord ; **No** ne change rien. Votre fichier de configuration BruControl et les Schemas que vous avez enregistrés ne sont jamais touchés.

**Aller à un sujet.** Les sujets en haut (Welcome, BruControl and Skynet ... Export the file) peuvent être cliqués pour revenir à
n'importe lequel déjà atteint. Sous **Boards and Tabs**, une seconde ligne liste ses petites étapes (Interfaces, IDs, Widgets, chaque page d'éléments, Vessels, Graphs (Charts),
Interface/Ports, Skynet) : cliquez sur n'importe laquelle déjà atteinte pour y aller.

Chaque case que vous remplissez est **grise avec du texte noir**, et **aucune case ne peut rester vide** : une case vide est marquée en rouge dès que la page
s'ouvre, **Accept ▶** reste grisé tant qu'elles ne sont pas toutes remplies, et une ligne rouge sous la page dit combien il en reste.
Tant qu'Accept est grisé, une grande boîte beige à côté dit en rouge **Fill in the Boxes Marked in Red First**.
Aucune fenêtre n'apparaît quand vous appuyez sur Accept.

Comment vos éléments sont nommés dans Skynet (ce choix est grisé pour l'instant : **il est fait bien plus tard dans l'Import**, et chaque élément
reçoit son nom Skynet) :

- **Skynet names (recommandé).** Chaque nom vous dit d'un coup d'œil son Interface, son Port, son Type, son Label et son Tab, par
  exemple une pompe nommée **Pump 1** sur l'Interface Main Brewery au Port 26, sur le Tab Brew House, devient `MB_26_DO@Pump_Pump~1_BH`.
- **Keep my BruControl names.** Permis, mais deux avertissements viennent d'abord, comme pour Start Fresh : **"Do you really want to keep your
  BruControl names?"** (voulez-vous vraiment garder vos noms BruControl ?) puis **"Last chance"** (dernière chance). **No** (utiliser les noms Skynet) est le choix par défaut les deux fois. Les espaces et les
  caractères qu'un nom ne peut pas avoir changent quand même.

En haut de la page Names, une boîte beige le dit clairement : les données BruControl sont seulement lues, et BruControl continue de fonctionner comme avant jusqu'à ce que vous chargiez le firmware Skynet. Vous choisissez quand le charger, et vous pouvez d'abord importer, monter une brasserie et la faire tourner en mode Simulation sans toucher à BruControl.

**BruControl and Skynet :** l'Importer ne change rien dans BruControl. Il lit seulement le fichier `.brucfg` ou `.bak` que vous lui
indiquez, donc BruControl continue de fonctionner comme avant, jusqu'à ce que vos cartes reçoivent le firmware Skynet. Pour faire
marcher votre brasserie, Skynet a besoin de son propre firmware sur **chaque** carte : toutes ou aucune. Une fois qu'une carte a le
firmware Skynet, BruControl ne peut plus l'utiliser.

**Revenir à BruControl est possible, mais il faut suivre ces étapes :**

1. Dans Skynet, arrêtez chaque Process, mettez chaque sortie sur Off et fermez Skynet.
2. Branchez chaque carte sur l'USB de l'ordinateur, une à la fois.
3. Remettez-y le firmware de BruControl avec le propre outil Firmware Tool de BruControl.
4. Réglez de nouveau chaque carte (son adresse réseau, le nom et le mot de passe du WiFi) avec les réglages des cartes notés avant le
   passage.
5. Ouvrez BruControl avec votre fichier de configuration et vérifiez que chaque Interface se connecte.
6. Testez chaque sortie avant de brasser.

Skynet ne demande aucun recâblage. Tout changement de câblage que vous faites touche à la fois Skynet et BruControl : si vous avez
déplacé un fil, changez son Port dans BruControl pour qu'il corresponde. La seule exception est GPIO 3 d'un ESP32 : si GPIO 3 est utilisé, l'ESP32 doit se connecter en WiFi ou en
Ethernet dans Skynet, ou ce fil passe sur un autre Port pour passer en USB (l'Importer le dit dans une fenêtre quand votre fichier en a un).
Cette fenêtre prévient aussi que GPIO 3 est tiré au niveau haut moins d'une seconde à chaque mise sous tension (dans BruControl aussi) : une
sortie dessus peut passer à On pendant ce moment. Ne laissez jamais un chauffage, une vanne de gaz ou une pompe sur GPIO 3, et déplacez-le
sur un Port libre dès que possible.

Chaque Port est commuté comme il l'était dans BruControl. Une sortie avec Active Low coché arrive réglée sur Active Low, et une
sortie sans Active Low arrive en Active High. Une entrée (un interrupteur ou un flotteur) avec Active Low coché arrive avec Invert
coché.

Skynet essaiera de sauvegarder le firmware BruControl avant de charger le sien, mais ce n'est pas garanti. Gardez une copie du
Firmware Tool de BruControl et du fichier de firmware.

**Ou utilisez de nouvelles cartes pour Skynet.** Achetez de nouvelles cartes, mettez-y le firmware Skynet et gardez vos cartes
BruControl telles quelles. Revenir en arrière, c'est alors changer de cartes : facile sur une Mega avec un shield à bornier à vis, où
seuls les fils passent d'une carte à l'autre.

- **N'ayez jamais les deux jeux de cartes câblés au même équipement et alimentés.** Deux systèmes pourraient se disputer un même
  chauffage ou une même vanne.
- Une nouvelle carte a besoin de sa propre adresse réseau libre, ou de l'adresse de l'ancienne carte pendant que celle-ci est éteinte.
- Toutes ou aucune reste vrai : chaque carte que Skynet utilise a le firmware Skynet.

**Images et sons :** les chemins des images et les sons sont importés, et les fichiers restent où ils étaient, donc BruControl
continue de marcher normalement. Une copie de chacun est aussi toujours faite (ce n'est pas une question) : chaque image est copiée dans `media\Images\User` et chaque son
dans `media\sounds\User` du Skynet Panel, pour qu'ils soient tous ensemble si vous passez à un Pi ou à un autre ordinateur, et les éléments
utilisent les copies. Ils ne sont jamais supprimés à leur endroit d'origine, seulement copiés, et une copie déjà présente n'est jamais écrasée.
Les nouvelles images et nouveaux sons que vous ajoutez dans Skynet sont toujours mis dans ses dossiers media.

Votre **DisplayName** BruControl devient le **Label**, le nom affiché sur le Tab. Un DisplayName vide : le Label est le Name,
et il n'est pas affiché sur le Tab.

## Cartes et Tabs {#boards-and-tabs}

**Next ▶** fait l'**Import Copy** : votre fichier de configuration est copié dans `C:\Brewing\Import\BruControl` (nommé
*nom*_*date*T*heure*.brucfg, aussi quand vous avez choisi une sauvegarde `.bak`) et seule la copie est convertie, donc le propre fichier de BruControl n'est jamais changé.
Ensuite vous confirmez ce qui arrive, en petites étapes. Une barre **figée en haut** de la page (elle y reste quand vous faites défiler) a
**◀ Back**, chaque étape à cliquer, **Next ▶** (ou **Accept ▶**), **Restore Page to Import** et **Restart Fresh**.
Une étape en **bleu** (soulignée) est une étape déjà atteinte : cliquez dessus pour y revenir. Une étape **simple** n'est pas encore atteinte ; **Next ▶** vous y mène.

- **La première ligne** est ce dont l'import simple dans Skynet a besoin, dans cet ordre : Interfaces, IDs, Widgets, **Assign** (les éléments
  que Skynet n'a pas reconnus par leur nom : choisissez la page à laquelle chacun appartient, **Belongs To**, et il y va aussitôt, ou cochez **Do Not Import** pour le laisser de côté), **Review** (chaque Device trouvé sur les Ports de vos Interfaces, par Interface et par Port, avec la catégorie où il est maintenant : relisez-les et choisissez-en une autre dans **Belongs To** si l'une est fausse ; son **Side**, **Hot Side** (la brasserie) ou **Cold Side (Fermentor)** (la fermentation), rempli pour vous et modifiable, la même liste que sur les pages Vessels et Interface/Ports, toujours la même valeur ; **Do Not Import** le laisse de côté ; un Device qu'aucun Script n'utilise et qui est la LED de la carte commence avec **Do Not Import** coché et une note qui dit pourquoi). **Belongs To** propose aussi les types simples **Digital Output (Relay / SSR)**, **Digital Input**, **Analog Input** et **PWM Output** : un Device mis là arrive comme ce Device simple (seuls les types que son Port peut être sont proposés). Puis Pumps, Electric Temperature Control, Gas Burners (avec sa section Igniters), Temperature Probes, Valves,
  Flow Meters, Pressure Sensors (PSI), Hydrometers, Volume Meters, Floats, Vessels, pH Meters, Digital Inputs (DIN), Ferment Heating, Ferment Cooling, Graphs (Charts), Other
  items et **Interface/Ports** (chaque élément par son Interface et son Port). Sur ces pages chaque **Label** doit être rempli : **Accept**
  ne continue pas tant qu'il ne l'est pas, et ceux qui sont vides sont marqués en rouge. Sur **Interface/Ports**, vérifiez-les tous, chaque Interface
  jusqu'à la dernière ligne : son **Accept ▶** est en bas de l'écran, sous le dernier tableau. Une fenêtre bleue le rappelle chaque fois que vous
  arrivez sur cette page (une dernière revue : changez un Label ici, corrigez un détail sur sa propre page avec les noms de page bleus en haut), avec **✔ Acknowledge**.
- **Skynet**, la dernière page : pourquoi essayer d'abord la façon Skynet, que revenir à BruControl demande des étapes (ou un changement de cartes),
  et que toutes vos autres données BruControl (Workspaces, Scripts) sont gardées dans le fichier d'import, pour les amener plus tard. **Next ▶** exporte le fichier.
  Les pages Tabs, Inspectors, Switches, Timers et Alarms et le Summary ne sont pas demandés pour l'instant : ces éléments gardent les premières
  suppositions de l'Importer, et le Display Name sert de Label.

Les étapes sont expliquées une par une ci-dessous :

1. **Les Interfaces (cartes) trouvées.** Chaque Interface avec son **ID** (grisé, il est expliqué ensuite), combien d'éléments,
   son **Interface Type** (Arduino MEGA, ESP32 ...), sa **Connection** (une liste : USB, Ethernet ou WiFi, selon ce que la carte permet ; le fichier de BruControl dit seulement TCP ou Serial,
   donc Skynet met une carte TCP en Ethernet pour une Mega, une Grand Central, une Due ou une Uno, et en WiFi pour un ESP32, un ESP8266 ou
   une Feather M0 : changez-la si la vôtre utilise l'autre ; l'adresse TCP et le Port sont montrés dessous), si elle est
   **Enabled**, et une case **Import** : chaque Interface commence cochée, même une sans éléments (elle est branchée et prête pour vos propres raisons). Décochez-en une pour la laisser de côté, avec
   ses éléments. Quand une Interface est un **ESP32**, une note explique **WROOM ou WROVER** : lisez le nom sur le capot métallique du module
   ESP32. Sur un WROOM, GPIO 16 et GPIO 17 sont des Ports normaux ; sur un WROVER ils servent à la mémoire supplémentaire du module (PSRAM) et ne
   peuvent pas servir. Un ESP32 qui avait déjà un Device sur GPIO 16 ou GPIO 17 dans BruControl est un WROOM : la note le nomme, et Skynet ne donne
   pas d'avertissement pour ces deux Ports sur lui. **Next ▶**.
2. **La colonne ID : nouvelle dans Skynet.** Skynet donne à chaque Interface un **ID** de quatre lettres au plus. C'est la première partie du
   **Suggested Name Skynet** de chaque Device de cette carte : *ID d'Interface*_*Port*_*ID de Type*_*Label*_*ID de Tab*, un `_` entre les
   parties, une espace dans le Label devient `~`, par exemple `MP_45_DO_M~HLT~Pump_MD` ; un nom qui serait identique à un autre
   reçoit `_2` avant son ID de Tab, donc chaque nom est unique. L'Importer a choisi les IDs pour vous ; vous pouvez les changer (4 lettres au plus,
   **2 de préférence**, chacun différent) ; un Admin peut changer un ID plus tard. Seules les Interfaces que vous importez sont listées. La colonne **Skynet Interface Name** est
   le nom que chaque Interface reçoit dans le Skynet Panel ; vous pouvez le changer. Il commence comme le nom BruControl, mais un nom avec le mot
   BruControl commence comme son ID + `_Skynet` (`BR_Skynet`), car le Skynet Panel n'utilise pas ce mot. Chaque **ESP32** a aussi une liste
   **ESP32 Module** : **Unsure (Not Known)**, **WROOM** ou **WROVER**. Elle commence sur WROOM quand la carte avait un Device sur GPIO 16 ou GPIO 17 dans
   BruControl, sinon sur Unsure (Not Known) ; le Setup Interview et le Skynet Panel gardent votre choix (le même choix est sur l'Interface). La note
   WROOM ou WROVER est aussi dans la case de gauche. **Accept ▶** les utilise dans chaque nom et continue.
3. **Vos Tabs (workspaces).** Une ligne par Tab : son ID, ses **Items** et une colonne pour chaque sorte de **Placeholder** trouvée
   (Timers, Counter Devices ...) et une case **Import Tab**. Un Tab avec des éléments commence coché, un Tab vide commence décoché ; vous pouvez cocher
   ou décocher n'importe lequel, et un Tab décoché n'est pas importé, avec tout ce qu'il contient. Une note à côté du tableau explique que le premier Schema
   est fait de vos Elements, Interfaces et Ports avec les propres Processes de Skynet, que vous pouvez essayer en Simulator mode. **Accept ▶** continue.
3a. **Vos Widgets.** Les Application Elements de BruControl (ce qui n'est pas câblé à une carte) deviennent des Widgets Skynet : un Timer un
   **Timer Widget**, une Alarm un **Alarm Widget**, un Toggle Switch un **Switch Widget**, un élément Script un **Process Widget** ([aide 173](173-process-widget)), un Graph (Chart)
   un **Graph Widget**. La première page liste chaque sorte de Widget Skynet et combien des vôtres en deviennent un ; puis il y a une page pour
   chaque sorte trouvée, avec les mêmes colonnes Display Name, Label et Show que les éléments plus bas. La première page liste aussi vos
   Inspectors BruControl (nom, Display Name, Tab) : ils y sont seulement listés, et chacun est traité un par un plus tard, quand vous
   importez le reste de votre Schema BruControl dans le Skynet Panel. La première page ne fait qu'informer (une note à côté du tableau liste les Widgets que BruControl n'avait pas),
   donc son bouton est **Next ▶**. Sur chaque page, la case **Import** (à droite du
   Skynet Name) laisse un élément complètement de côté quand elle est décochée. Voir [aide 165](165-importer-item-and-widget-pages).
4. **Les éléments de chaque Interface.** Un tableau par Interface (carte) : chaque élément câblé à un de ses ports, par port, avec son
   nom BruControl, son **Display Name** (sans Display Name, le nom BruControl est affiché grisé), une case **Label**,
   une case **Show** (cochée quand BruControl affichait le nom), ce qu'il devient dans Skynet (Pump, Cool / Warm Pump, Heating Element, Analog
   Input ...), son **Skynet Name** (fait avec votre Label, et il change pendant que vous tapez ; tant que vous n'avez pas tapé de Label il est fait avec le
   Display Name et grisé) et son Tab.
   Regardez chaque Label, car un nom BruControl comme `M_6_B_1` devrait devenir des mots comme HLT. Un élément sur un Tab que vous
   avez laissé de côté est marqué *left out*.
   - **Labels.** Les réglages Display Name de BruControl arrivent comme **Label** de l'élément dans Skynet. Le Label peut être affiché sur le Tab exactement
     comme l'était le Display Name dans BruControl, et c'est la partie Label du Suggested Name Skynet. Utilisez les mots que vous employez pour
     décrire votre brasserie (HLT, Mash Tun, Boil Kettle).
   - Chaque case Label commence avec le Display Name de l'élément (le nom BruControl s'il n'y en a pas). Changez-le là si vous voulez : la Voice
     Command est faite avec lui, et le Skynet Name change avec lui. Ce que vous ne pouvez pas changer est en gris.
   - Un Label peut avoir des espaces ; dans le Suggested Name Skynet, une espace devient `~` (*Mash Tun* est `Mash~Tun`).
   - Un Label n'a pas besoin d'être différent des autres : une résistance, une sonde de température et une vanne peuvent toutes être **HLT**, et leurs
     Suggested Names sont quand même tous différents (par exemple `MB_25_DO@H_Element_HLT_BH`, `MB_A0_TEMP@10KNTC_HLT_BH`, `MB_30_MBV_HLT_BH`). La page montre
     trois exemples faits à partir de vos propres éléments quand elle en trouve, ou des exemples inventés.
   - Les noms Skynet sont la façon préférée de nommer les choses dans Skynet.
   - **Accept ▶** est en bas de la page. Aucun Label ne peut être vide : ceux qui sont vides sont marqués en rouge, Accept reste
     grisé, et une ligne rouge dit combien il en reste. Quand ils
     sont tous remplis, les Suggested Names Skynet sont refaits avec vos Labels, et chaque Label est le Label de l'élément dans le nouveau Schema.
5. **Les pages des éléments :** Pumps, Electric Temperature Control, Gas Burners, Temperature Probes, Valves, Flow Meters, pH Meters, Pressure Sensors (PSI),
   Hydrometers, Volume Meters, Floats, Digital Inputs, Ferment Heating, Ferment Cooling et Other items, une page chacune, dans cet ordre. Chaque page liste seulement les éléments trouvés
   (aucune ligne en plus n'est ajoutée ici ; une page où aucun n'est trouvé est sautée : si vous en avez, ils sont faciles à ajouter dans Skynet). Chaque ligne a les colonnes Display Name, Label et Show, une liste
   **Belongs To** qui la déplace vers sa bonne page, et ses détails. Rien ne peut rester à **Pick one…** : si aucun choix ne convient, choisissez **User
   defined** et tapez vos propres mots. La page Electric Temperature Control a une liste déroulante **Primary Control**, comme dans le Skynet Panel : choisissez la méthode avec laquelle chaque élément démarre ; les autres sont là pendant le fonctionnement, d'un clic.
   Une méthode qui n'est pas recommandée dit d'abord pourquoi, avec **Use it anyway**. Les vannes demandent leur type, la **Connection** (TC, NPT ou BSP : comment la vanne est montée dans votre collecteur), la **Size** et le
   **Voltage**. Tout est dans l'[aide 165](165-importer-item-and-widget-pages). Un élément en plus que vous ajoutez n'a pas de Port d'Interface, donc il
   deviendra un **Confirmation Widget** : Skynet vous demande de le faire à la main et de confirmer que c'est fait.
   La page **Floats** donne un conseil : les flotteurs de Fly Sparge sont en général **Normally Closed**, mais **Normally Open** peut
   fonctionner avec un délai (le **Pump restart delay** du flotteur dans Skynet Panel). Les deux sont intégrés à Skynet Panel.
   Un **débitmètre** à impulsions arrive comme un Débitmètre Skynet : ses impulsions par unité viennent de son diviseur de débit (Rate
   Divider), ses unités de son suffixe. Un débitmètre analogique (par exemple un débitmètre magnétique 4-20 mA) ou un **capteur de volume**
   arrive comme une entrée analogique avec ses propres étalonnages, marquée débitmètre analogique ou capteur de volume quand ses unités ou
   son nom le disent. Un **Bouton** arrive comme un Bouton lumineux qu'un appui ne fait que mettre sur ON ; un Processus le remet sur OFF,
   comme dans BruControl.
6. **Vos cuves.** Les cuves trouvées dans vos noms et Scripts BruControl, une ligne chacune : renommez-en une, réglez son **Side**,
   écartez-en une (**🗑 Discard**, dernière colonne : il demande d'abord, et **Ctrl+Z** la ramène avec ses réponses) ou **➕ Add a vessel**. Cochez à quoi chacune sert, **Used for** (BK, HLT, BK and HLT, MLT, All in One
   ou Other : la liste de l'Interview de configuration) et comment elle est chauffée, **Heated** (Not Heated, Gas ou Electric), une
   coche chacun ; les coches déjà mises sont des suppositions d'après vos noms et vos Scripts. Une coche Heated lue dans un Script (une résistance ou un brûleur que le Script commande, ou un message comme « Light Boil Kettle Now ») indique **(from Script)**, et le survol montre la ligne du Script ; une cuve que le Script vous dit d'allumer, sans rien sur un Port pour la chauffer, indique **lit by hand** (allumée à la main). Un fermenteur (Cold Side) a ses propres questions plus
   tard ; chaque fermenteur numéroté (Ferm1, Ferm2 ...) a sa propre ligne, et le nombre de fermenteurs (Number of Fermentors) de l'Interview de configuration part de ceux-ci. Son **Volume** est facultatif ; s'il est tapé, c'est le **Purported Volume** (volume annoncé) de la cuve dans l'Interview de configuration (la taille, Size, d'un fermenteur). Il n'y a pas de hauteur ni de diamètre ici : Skynet demande la taille, les sorties, les vannes et
   les raccords quand il construit chaque cuve dans l'Interview de configuration, et les suppositions de l'Importer à leur sujet vont
   quand même dans le fichier. **Accept ▶** continue.
7. **Boards and Tabs :** tout le reste qui arrive :

- vos **Interfaces** (cartes BruControl), chacune avec son ID d'Interface et combien d'éléments elle a. Une Interface **sans
  éléments (0)** n'est **pas** importée, sauf si vous cochez sa case **Import** ; alors elle **sera** importée ;
- le **Look (thème)** : le thème Skynet le plus proche du thème réglé dans BruControl (pour Office 2019, **Skynet
  Office Black**). Les thèmes BruControl ne marchent pas dans les navigateurs, donc Skynet a son propre petit jeu de thèmes Skynet, et vous pouvez
  construire votre propre User Theme. Un nouveau thème Skynet pour un Tab (ancien Workspace) peut être choisi à tout moment ;
- vos **Tabs** (workspaces BruControl), chacun avec son ID de Tab. Les fonds de Tab sont laissés de côté pour l'instant. Les Tabs avec des éléments **seront**
  importés. Un Tab sans éléments a une case : elle **doit** être cochée pour qu'il soit importé ; laissée décochée, il n'est **pas** importé, ni
  ses Placeholders. Un Tab sans éléments ni Placeholders est un bon candidat à laisser de côté ;
- vos **Globals** sont **seulement listés** pour l'instant, sur le résumé (chaque Global avec son Tab). Ils ne sont pas importés, ils n'ont pas de
  Placeholder, et rien n'est demandé à leur sujet : les Globals seront traités dans une étape future. Le fichier garde, pour chaque
  Global, s'il était affiché ou caché (Hidden), si vous pouviez y taper une valeur, combien de Scripts l'utilisent, et un nom Skynet
  proposé (`gblV_HLT_Temp` devient `gV_HLT_Temp`), prêt pour cette étape ;
- vos **pompes** deviennent des **Pump Devices** Skynet avec le dessin de pompe Skynet (le Pump Standard, avec les mêmes 8 IP que chaque pompe :
  Inlet au milieu à droite et Outlet en haut à droite au départ), donc n'importe quelle pompe peut être échangée plus tard ; vos **régulations de chauffe** gardent leurs réglages (la Target de BruControl devient le Setpoint, Kp, Ki, Kd ... ; le `target` d'un script s'écrit `.setpoint`, et une ancienne
  ligne `.target` marche toujours) et leur sonde de température, donc un
  clic sur cette sonde ouvre son SetPoint ; tout ce que BruControl marquait comme non commandable par l'utilisateur ne fait rien quand on clique dessus ;
- vos **Graphs (Charts)** : chaque Graph (Chart) BruControl devient un **Graph Widget** Skynet ([aide 159](159-graph-widget)) avec la même durée,
  le même rafraîchissement, les mêmes lignes de grille, couleurs et canaux, et chaque élément qu'il dessine est envoyé à la base de données pour que sa ligne se remplisse ;
- les **éléments sur un port de carte** (éléments BruControl qui ont une Interface et un Port). Pour l'instant, seuls ceux-ci arrivent ;
- vos **Widgets** (Timers, Alarms, Toggle Switches, Scripts), depuis les pages Widget ; une pompe que BruControl commandait par une régulation de température
  est une seule **Cool / Warm Pump** (ID de Device Type CPMP, [aide 164](164-cool-warm-pump)) ;
- un **Placeholder** pour chaque autre élément sur un Tab (un Inspector, un port Counter ...). C'est une case grise
  avec ⬚ et le nom BruControl, au même endroit et à la même taille que dans BruControl, pour que vous voyiez ce qui reste à venir. Le Placeholder d'un
  élément caché reste caché.
- le **Layer Order** de chaque élément (le Z Order de BruControl, [aide 114](114-universal-properties)) : le premier élément de chaque Workspace BruControl
  est au-dessus (Layer Order 1), le suivant est 2, et ainsi de suite, donc les éléments qui se chevauchent sont dessinés comme BruControl les dessinait.

- vos **images et sons** : leurs chemins sont importés, et **les fichiers restent où ils étaient**, donc BruControl continue de
  marcher normalement. BruControl avait une case Browse, donc ils peuvent être dans n'importe quel dossier. Pour les voir dans le panneau, ajoutez leur dossier (par
  exemple `C:\BruControl\Media`) dans **Settings > Media folders**. Un fichier qui n'est pas sur cet ordinateur est listé ; son chemin
  est gardé quand même.

La liste des nouveaux noms et les notes pour le rapport sont en bas.

## Relier votre brasserie {#connect-your-brewery}

**Pas demandé pour l'instant.** Après la page **Skynet**, **Next ▶** va tout droit à **Export the Schema file** : le fichier est exporté
juste après elle. Les premières suppositions de ce qui est relié à quoi restent dans le fichier telles quelles. La page ci-dessous
revient dans une étape plus tard.

### Les pages Build Tab {#the-build-tab-pages}

Chaque Tab que vous importez reçoit sa propre **page Build Tab**, une à la fois, dans l'ordre des Tabs dans BruControl (par exemple
MD, puis ME). Un Tab laissé décoché n'a pas de page. **◀ Previous Tab** et **Next Tab ▶** passent de l'une à l'autre. Chaque page a :

- **Before you build: the choices on a Build Tab** : ce que fait la barre Edit layout, ligne par ligne, et
  **❓ Show every Build Tab choice and its hover help**, une fenêtre avec chaque choix et le hover help qu'il montre dans le panneau.
- **Build your manifold as it really is** : ajoutez les pièces que vous tournez ou déplacez à la main : **Manual Valve ➕**, **Elbows, Tees ...** reliés avec
  **▬ Pipe** ou **〰 Hose**, **Draw QD hose**, et les pompes manuelles (elles deviennent des Confirmation Widgets, [aide 162](162-confirmation-widgets)).
- **🔨 Open the Build Tab for** ce Tab : le **propre Build Tab du Skynet Panel**, sur ce Tab, dans sa propre fenêtre. C'est le même panneau
  avec lequel vous construisez tous les jours. Seules deux choses sont différentes : **aucune carte n'est connectée**, et **les Processes sont grisés** (vos Scripts
  deviennent des Processes dans une étape future de l'Importer).

Fermez la fenêtre quand vous avez fini : votre travail est gardé dans `Brewing\Import\build`, et il entre dans votre Schema quand vous l'enregistrez sur
la dernière page. Si vous importez un autre fichier, les Build Tabs repartent de ce fichier. Vos cuves et les éléments de chaque Tab seront
placés pour vous une fois les Vessel Templates construits (le Vessel Device Builder, une étape future).

BruControl ne connaissait vos vannes et vos pompes que comme des boutons ; il n'a jamais su sur quelle cuve elles sont ni à quoi elles sont reliées. Cette
page demande **ce qui est relié à quoi** (OakBarn Brewery, 2026-11-07), une pièce à la fois, « comme l'os du genou est relié à l'os de la
jambe ». La page montre quelques lignes de la vieille chanson (*Dem Bones*) et la version brasserie, avec **▶ Play the song** (la propre
chanson de Skynet, *Skynet - Outlet to Valve*, faite par OakBarn Brewery ; elle ne joue jamais toute seule, et le bouton devient **■ Stop**) et
**▶ Hear it** à côté des lignes de la vieille chanson (le propre extrait d'OakBarn Brewery, chanté d'une voix comique).

- **Vos cuves.** Devinées d'après vos noms et Scripts (HLT, Mash Tun, Boil Kettle, Fermentor). Renommez, enlevez ou ajoutez-en une.
  Les cuves du **Hot Side** (côté chaud) sont reliées ici ; un **Fermentor** (Cold Side, côté froid) a ses propres questions.
- **Construire vos cuves**, une à la fois : **quel template ressemble le plus à votre cuve ?** Chaque format de cuve Skynet est montré
  par son image (les propres Vessel Templates du panneau) ; cliquez sur celui qui ressemble le plus à votre cuve. Le premier choix est une supposition
  d'après le nom. **Save, next vessel ▶** passe à la suivante. Votre cuve ressemble alors à ce template sur l'écran
  d'image, et la réponse est enregistrée avec elle, pour que son Vessel Device puisse en être construit.
- **Ce qui est relié à quoi.** Chaque **chaîne** commence à une ouverture de cuve (ou une pompe ou une vanne), puis dit à quoi cette pièce est
  **reliée**, puis à quoi *celle-ci* est reliée, jusqu'à atteindre une **fin** : une ouverture de cuve, **Tap Water** (l'eau du réseau), un
  **Drain** (l'égout), un **Quick Disconnect (QD)** ou **Not connected**. Un QD demande aussi **Male or Female** et **Open or Shut-off** ; un
  **Supply Manifold** demande lequel. Chaque liaison demande **by Pipe** (par tuyau) ou **by Hose** (par flexible) (Pipe est la supposition, Hose pour un QD).
  Après une pompe, la pièce suivante part de son **Out**.
- **Les premières suppositions** viennent de vos noms (la sortie d'une cuve vers sa propre vanne, puis sa propre pompe, par exemple *HLT Center
  Bottom Outlet > M_HLT PV2 > M_HLT Pump In* ; une pompe de whirlpool qui revient dans la cuve d'ébullition) et, sur un Tab BruControl avec une
  image de fond, d'une vanne posée juste à côté d'une pompe. Chacune est marquée **guess** jusqu'à ce que vous cliquiez sur **✓**.
- **Not joined yet** liste chaque pompe et vanne qu'aucune réponse n'utilise. Une réponse manquante la laisse libre, jamais avec un mauvais tuyau.
- **Une image comme guide.** Choisissez l'image de fond que vous aviez sur un Tab BruControl, ou **📷 Use a photo or drawing** de votre
  brasserie (elle reste sur cet ordinateur) ; le fond de l'image est toujours noir. Glissez chaque cuve, pompe et vanne à sa place,
  puis **cliquez sur l'une** (elle reçoit une bordure jaune) **puis sur une autre**, et une ligne les relie. Une ligne **bleue** est un **Pipe** (avec ses
  raccords), une ligne **jaune** est un **Hose** : **clic droit** sur une ligne pour la changer. **Cliquez** sur une ligne pour la choisir et appuyez sur **Suppr** pour
  l'enlever (une ligne au milieu d'une chaîne coupe la chaîne en deux). L'image n'est qu'un guide : elle n'est pas enregistrée et rien ne la lit.
  **🖼 Open the picture screen** l'affiche aussi grande que la fenêtre. Les cuves ressemblent à des cuves Skynet, les pompes à des pompes et
  les vannes à des vannes. Un Pipe ne va qu'horizontalement, verticalement, ou à 45 degrés ; un Hose pend en courbe. Les pièces reliées par Pipe
  sont empilées en colonne sous leur cuve, un Hose passe sur une autre colonne, avec de la place pour attraper chaque ligne. Cela commence avec deux fois plus
  de colonnes que de cuves : la cuve la plus à gauche dans la première colonne, la plus à droite dans la dernière, les autres espacées entre.
  **Set** déplace la cuve la plus à gauche d'une colonne vers la droite et la plus à droite d'une colonne vers la gauche, en laissant une colonne entre toutes les
  cuves ; **↺ Start** remet chaque pièce là où elle a commencé.
- **La liste sur son propre écran.** **Next ▶ (the list)** sur l'écran d'image montre **What is connected to what** aussi grand que la
  fenêtre ; son **◀ Back (the picture)** revient directement à l'image, pour passer vite de l'un à l'autre. **Next ▶**
  là revient à cette page, aux Fermentors (**📋 Open the list screen** l'ouvre depuis la page ; **Échap** ferme l'un ou l'autre écran).
- **Une cuve à la fois.** La liste a un bouton pour chaque cuve du Hot Side, **Other chains** (les chaînes qui n'atteignent aucune cuve) et
  **All**. **Save, next vessel ▶** marque la cuve comme faite (✓) et montre la suivante ; chaque réponse est gardée au fur et à mesure.
- **Comment chaque pièce est reliée :** **Vertical pipe** (la pièce suivante est dessous), **Pipe to the left**, **Pipe to the right** (la
  pièce suivante est à côté) ou **Hose**. Un tuyau vers la gauche ou la droite demande son raccord : **with an Elbow** (avec un coude), ou **with a Tee** (avec un té), qui
  met un vrai té dans la ligne : le tuyau entre dans le té, le té continue vers le bas jusqu'à la pièce suivante, et sa troisième ouverture commence
  une **branche** (sa propre chaîne, dessous). **⊤ Tee** ajoute un té après n'importe quelle pièce de la même façon. Revenir à un Elbow enlève de nouveau le té,
  sauf si sa branche est reliée à quelque chose. Tant que vous ne déplacez pas une pièce, l'image suit ces réponses.
- **Demander à une IA à propos de mon image (à vous de choisir).** L'Importer lui-même n'utilise jamais d'IA. **🤖 Copy the question and open it**
  copie une question toute prête (elle liste les noms de vos propres cuves, pompes et vannes) et ouvre le site d'IA gratuit que vous choisissez (Claude,
  ChatGPT ou Gemini). Ajoutez-y votre image et collez la question. Recopiez la réponse de l'IA dans la case et cliquez sur **Read
  the AI answer** : chaque ligne qu'il peut lire devient une liaison marquée **from the AI, check it** (de l'IA, à vérifier) ; une ligne qu'il ne peut pas lire est listée,
  jamais devinée. Votre image va à cette société d'IA sous votre propre compte, pas à Skynet.
- Les **fermenteurs** sont demandés, pas dessinés (ils sont souvent dans une autre pièce) : comment il est refroidi (serpentin à glycol, double enveloppe, chambre,
  ceinture ou pas refroidi) et réchauffé, quelles vannes amènent et renvoient le glycol, quelles pompes le refroidissent et le réchauffent, et sa sonde et son
  capteur de pression. Chacun commence avec une supposition d'après les noms et les notes des Scripts (par exemple *"FV 2 // feed glycol"*).

Les réponses sont enregistrées dans le fichier du Schema. Les tuyaux et flexibles eux-mêmes sont dessinés quand les cuves sont construites (une étape future de
l'Import).

## Exporter le fichier Schema {#export-the-schema-file}

Après la page **Skynet**, **Next ▶** ouvre cette page. **Export the Schema file** enregistre ce que l'Importer a créé comme un seul fichier Schema Skynet (`.json`) dans le **dossier Import** :
`C:\Brewing\Import` quand le panneau est dans `C:\Brewing\BrewPanel`. Tapez le nom du Schema (les espaces deviennent `_`) et cliquez sur
**💾 Export the file**. Le fichier est nommé `<Name>_YYYY-MM-DDTHHMMSS.json`, donc un plus ancien n'est jamais écrasé. Le même fichier est aussi enregistré sous `import.json`, toujours le plus récent : 📥 Interfaces from the Importer's file du Setup Interview l'ouvre tout seul.
**Launch Skynet** (l'icône Skynet, dans la barre du haut sur chaque page, donc pas besoin d'exporter pour juste regarder) lance le Skynet Panel dans votre navigateur par défaut, comme son raccourci, pour y ouvrir le fichier. La page Export a un second bouton **Launch Skynet** à côté de **Next**. L'un ou l'autre ferme aussi l'Importer ; vos réponses sont gardées pour la prochaine fois.

Le fichier contient le Schema (Interfaces, Tabs, les éléments sur un port de carte et les Placeholders) et le rapport d'import. Il est
marqué comme **premier jet** : l'import est construit une étape à la fois, et les Processes n'y sont pas encore. La page dit ce
qui suit : vos Interfaces et Elements servent à monter une Brewery avec les Processes Skynet d'un Brew Day standard ; vos propres
Workspaces et Scripts sont gardés tels quels dans le fichier, et iront plus tard dans leur propre Schema bac à sable ; les Graphs (Charts) arrivent comme Graph Widgets sur leur Tab.

**Vos Elements et Scripts viennent tels quels.** Le fichier contient aussi chaque Element BruControl (chacun avec le nom Skynet qu'il
a maintenant, ou Placeholder, Global ou laissé de côté) et chaque Script BruControl, mot pour mot, avec son nom, Auto Start, User
Control, le Process Widget qui le lance et les noms qu'il utilise. Ce ne sont **pas** encore des Processes Skynet : ouvrir le fichier
n'en ajoute aucun comme Process ; les transformer en Processes est une étape à venir.

**Vos cuves.** Le fichier liste aussi les cuves qu'il voit (`vessels`), pour le Setup Interview : sur les Ports, chaque chauffe (une résistance, un brûleur à gaz ou un RIMS) avec les chauffes nommées pareil ou sur la même sonde (Big Mac Hysteresis et Old Big Mac Duty Cycle sont une seule cuve), ses sondes, son Igniter et son Contactor ; et les cuves que seuls vos Scripts nomment dans un menu de cuves numéroté ("1 = Radiator, 2 = Big Mac, 3 = Brewzilla ..."), qui n'ont rien sur un Port. Un élément nommé **Old ...** est marqué **Retired** (retiré) ; une cuve n'est retirée que si toutes ses chauffes le sont. La page Save liste les cuves trouvées.

**Vos images et sons viennent dans leur propre fichier.** À côté du fichier Schema, l'Importer enregistre `<Name>_YYYY-MM-DDTHHMMSS_media.json`
(et `import_media.json`, toujours le plus récent). Il contient une copie de chaque image et son que vos Elements utilisent, lue là où BruControl
les garde (les images de fond et les fichiers son ; vos fichiers ne sont jamais déplacés ni changés), chacun sous le nom que le Schema
utilise (`Images\User\<name>`, `sounds\User\<name>`). Un fichier qui n'était pas sur l'ordinateur y est listé. Les images de base de
BruControl (Valve, Pump, Fan ...) ne sont pas copiées : chacune montre son image de secours Skynet, et un Device ou Widget Skynet est le meilleur choix.

Ensuite, dans le **Skynet Panel**, ouvrez **Schema.json** et cliquez sur **Open a Schema file** (aide 44). Une fenêtre demande s'il faut importer
les images et les sons venus avec (ils sont copiés ; les vôtres restent où ils sont).

## Installer l'Importer {#installing-the-importer}

L'Importer fait partie du Setup .exe Windows de Skynet (un seul Setup, pas un deuxième). Lancez-le sur l'ordinateur qui a BruControl :
l'Importer doit être sur le même ordinateur que BruControl. Le Setup demande **"Will you import a BruControl configuration on this computer?"** (allez-vous importer une configuration BruControl sur cet ordinateur ?) Sous la question, il dit : « If you are a BruControl Brewer and want to import a BruControl .brucfg Configuration File, answer Yes. If you are not a BruControl Brewer, answer No. » (si vous êtes un brasseur BruControl et voulez importer un fichier de configuration .brucfg, répondez Oui ; sinon, répondez Non). Oui ajoute le raccourci **Skynet BruControl
Importer** sur votre Bureau, dans le menu Démarrer et dans le dossier Import (`C:\Brewing\Import`) ; Non le laisse de côté, et vous pouvez relancer le Setup pour l'ajouter plus tard. Lors d'une mise à jour, la réponse donnée la dernière fois est proposée par défaut. Si vous avez répondu Oui, la dernière page du Setup a deux cases à cocher, **Start the Skynet Brain and open the Skynet Panel now** et **Start the BruControl
Importer now** (cochée, donc l'Importer s'ouvre quand vous cliquez sur Finish) : une seule peut être cochée, donc un seul programme démarre. Le Setup n'efface jamais les réponses de l'Importer : utilisez **Restart Fresh**
dans l'Importer. Le Setup Skynet
crée toujours le dossier Import, car BeerSmith ou d'autres programmes peuvent aussi y enregistrer leurs fichiers.

## Prochaines étapes (en construction) {#next-steps-being-built}

L'import est construit une étape à la fois avec OakBarn Brewery : ensuite viennent les autres éléments BruControl (chaque Placeholder devient le bon
Device, Widget ou Template Skynet, avec quelques questions simples ; pour chaque cuve, celles-ci comprennent ses **autres ouvertures** : Not there,
Open, ou Plugged (bouchée) avec un Thermowell, un End Cap ou une résistance, où une ouverture bouchée ne montre pas d'IP), puis les Processes, avec un rapport de chaque changement.
La façon dont l'ancien code d'import faisait chaque partie est dans `docs/BruControl_Old_Import_Method.md`.
