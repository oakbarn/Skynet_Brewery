# Passer à une nouvelle version {#updating-to-a-new-version}

**Un seul zip fait les deux :** une première installation et chaque mise à jour. Le zip n'a **pas** de dossiers `config`, `data`, `media` ni `processes`, donc le décompresser par-dessus votre panel ne peut pas remplacer les vôtres. Leurs exemples sont dans un dossier appelé `defaults`, et le panel ne les copie qu'à son tout premier démarrage, dans un dossier que vous n'avez pas encore.

**Les nouvelles images et les nouveaux sons Skynet viennent avec la mise à jour.** L'Update Setup apporte ceux ajoutés depuis le dernier ; le Brain ajoute ceux qu'il n'a pas encore et ne change jamais un fichier que vous avez. Rien de plus à lancer. Voir [Les images et sons Skynet](183-skynet-media-setup).

**La prise en charge des cartes USB n'est pas téléchargée de nouveau.** La première installation la prend sur internet (elle permet à Skynet de parler aux cartes USB et de charger le firmware ESP32). Une mise à jour la reprend seulement s'il en manque une partie, par exemple si la première installation n'avait pas internet, ou si la nouvelle version en demande une plus récente.

**Les Sample Schemas (Schemas d'exemple) nouveaux et corrigés viennent aussi avec la mise à jour.** Un exemple corrigé remplace son ancienne copie ; un Schema que vous en avez déjà fait est à vous et n'est jamais touché. Voir [Les Sample Schemas Skynet](184-skynet-sample-schemas-setup).

| Dossier | Ce qu'il contient | Lors d'une mise à jour |
|---|---|---|
| `config` | Vos Tabs, Devices, Widgets et réglages (`brewery.json`) | **Gardé.** Pas dans le zip. |
| `data` | Journal de brassage, valeurs enregistrées, utilisateurs, mots de passe, connexions, le code de secours | **Gardé.** Pas dans le zip. |
| `media` | Vos images et vos sons | **Gardé.** Pas dans le zip. |
| `processes` | Vos Processes (les versions précédentes appelaient ce dossier `scripts` : Skynet le renomme en arrière-plan, sans aucune action de votre part) | **Gardé.** Pas dans le zip. |
| `help` | Ce manuel | Remplacé par le nouveau manuel. Les programmes d'installation copient d'abord les anciennes pages dans `help/backups/before_update_<date>`. |
| `defaults` | La disposition et les Processes d'exemple | Remplacé. Utilisé seulement pour un dossier que vous n'avez pas. |
| `sample_schemas` | Les Sample Schemas Skynet en plus, et tout Schema d'un autre brasseur | **Gardé.** Les nouveaux exemples Skynet sont ajoutés et ceux corrigés remplacés ; les vôtres ne sont jamais touchés. |
| Tout le reste (`lib`, `public`, `server.js`, `samples` …) | Le programme lui-même | Remplacé. |

**Vous voulez retrouver les exemples dans un dossier ?** Relancez le programme d'installation et répondez **No** à « Keep all of them as they are? » (tout garder tel quel ?). Il pose alors la question pour chaque dossier (config, processes, data) et déplace ceux que vous choisissez vers `backups/<folder>_<date>`. Ou faites-le vous-même : arrêtez le panel et renommez le dossier (par exemple `processes` en `processes_old`). Le panel copie les exemples dans un nouveau `processes` au démarrage suivant. (Les images et les sons ne sont jamais remplacés : ils ne reviennent qu'avec le Full Setup, qui écrase tout.)

> **Les connexions sont gardées.** Une nouvelle version garde chaque utilisateur, mot de passe et le **code de secours**. La seule fois où une mise à jour les supprime, c'est quand vous choisissez **Update the program and reset all users** ou **Start Fresh** dans le programme d'installation et confirmez l'avertissement. Voir [Connexion, utilisateurs et mots de passe](10-login).

## Chaque mise à jour : arrêtez d'abord le panel {#every-update-stop-the-panel-first}

Pendant que le panel tourne, ses fichiers sont ouverts (la base de données du journal de brassage, les utilisateurs et les valeurs enregistrées). Copier par-dessus des fichiers ouverts échoue avec des erreurs comme « The action can't be completed because the file is open in Node.js » ou « Access denied ».

- **Windows :** cliquez sur la fenêtre de commande noire du panel, appuyez sur **Ctrl + C** (tapez **Y** s'il demande `Terminate batch job (Y/N)?`), puis fermez la fenêtre.
- **Mac / Linux :** appuyez sur **Ctrl + C** dans la fenêtre Terminal du panel.
- **Raspberry Pi :** le programme d'installation arrête et redémarre le service du panel tout seul.

### Windows : si des fichiers sont encore verrouillés {#windows-if-files-are-still-locked}

Parfois, Node.js continue de tourner en arrière-plan après la fermeture de la fenêtre. Pour l'arrêter :

1. Appuyez sur **Ctrl + Maj + Échap** pour ouvrir le **Gestionnaire des tâches** (Task Manager). S'il a l'air petit, cliquez sur **Plus de détails** (More details).
2. Dans l'onglet **Processus** (Processes ; Windows 11 : la première icône à gauche), trouvez **Node.js JavaScript Runtime** (ou `node.exe`).
3. Cliquez dessus, puis sur **Fin de tâche** (End task). Faites-le pour chaque ligne Node.js.

Toujours verrouillé ? Redémarrez l'ordinateur, et ne lancez pas le panel avant la fin de la mise à jour.

## Mettre à jour avec le programme d'installation (le plus simple) {#update-with-the-installer-easiest}

Lancez le même programme d'installation que la première fois, celui de la nouvelle version. Il voit que le panel est déjà là et le **met à jour** :

- **Windows :** `Skynet_Panel_Update_<date>.exe`. Gardez le même dossier (`C:\Brewing\BrewPanel`).
- **Mac :** `Install Skynet Panel.command` à côté du nouveau zip.
- **Linux / Pi :** `bash install-skynet-panel.sh` à côté du nouveau zip.

Il demande d'abord ce que fait cette mise à jour (voir [Les quatre choix de mise à jour](#the-four-update-choices) plus bas ; le quatrième, déjà choisi, garde tout). Puis il demande **Keep all of them as they are?** pour vos dossiers config, data, media et processes. **Yes** (la réponse normale) les garde tous. Il met aussi une copie de votre disposition dans `config/backups/brewery_before_update_<date>.json`, au cas où. Les dates dans les noms de fichiers et de dossiers sont au format ISO 8601, par exemple `20261023T113005` (année, mois, jour, T, heure, minute, seconde).

## Les quatre choix de mise à jour {#the-four-update-choices}

Quand le programme d'installation trouve le panel déjà là, il demande ce que fait cette mise à jour. Les fichiers du programme sont toujours mis à jour. Sous Windows, c'est une page avec quatre boutons ronds ; sur un Mac, sous Linux ou sur un Pi, vous tapez **1**, **2**, **3** ou **4**.

1. **Start Fresh : tout supprimer, rien n'est gardé.** Le panel comme s'il n'avait jamais été installé. Un deuxième avertissement, rouge, vient d'abord : **ALL EXISTING DATA WILL BE DELETED** (toutes les données existantes seront supprimées). Il liste ce qui part, pour de bon et sans sauvegarde :
   - chaque Schema, Tab, Device, Widget, réglage, Profile et Recipe (`config`)
   - chaque utilisateur, mot de passe, connexion et le code de secours, le journal de brassage et les valeurs enregistrées (`data`)
   - chaque Process (`processes`) et les dossiers `backups`
   - toutes les images et tous les sons (`media`), ceux de Skynet aussi : le **Full Setup** les a tous
   - tout ce qui est dans le dossier **Import** (`C:\Brewing\Import`)
   - **No** sur l'avertissement revient en arrière. Rien n'est supprimé.
   - **Yes** les supprime. Le panel démarre alors comme une nouvelle installation à partir des exemples, et vous recréez le compte admin (notez le nouveau **code de secours**).
   - Sous Windows, il supprime aussi le nom d'utilisateur et le mot de passe dont se souvenait la fenêtre propre de Skynet, pour que rien d'ancien ne soit rempli. La fenêtre de Skynet ne se synchronise jamais avec votre compte Microsoft, donc une connexion synchronisée ne peut pas revenir non plus. Vous pouvez toujours enregistrer votre mot de passe dans la fenêtre de Skynet, et il se remplit au moment de Sign in comme d'habitude. Les cases de création de l'admin restent vides tant que vous ne cliquez ou ne tapez pas dedans, même si votre navigateur a enregistré un mot de passe pour le panel.

2. **Modified Fresh Start** (nouveau départ modifié). Un nouveau départ qui garde ce que vous avez préparé pour vous. Un avertissement vient d'abord ; **No** revient en arrière et rien n'est supprimé. **Yes** supprime, pour de bon, chaque Schema, Tab, Device, Widget et vos propres Templates, chaque utilisateur, mot de passe, connexion et le code de secours, le journal de brassage et chaque Process. **Gardés :**
   - vos **réglages par défaut** (☰ Menu > Default settings)
   - vos propres **Mash, Boil et Water Profiles** et **Equipment Profiles**
   - vos **Recipes** enregistrées
   - vos propres **images et sons**
   - les dossiers **backups** et le dossier **Import**

   Le panel démarre alors à partir des exemples avec vos réglages par défaut, et vous recréez le compte admin.

3. **Update the program and reset all users** (mettre à jour le programme et réinitialiser tous les utilisateurs). Un avertissement vient d'abord ; **No** revient en arrière et rien n'est supprimé. **Yes** supprime, pour de bon :
   - chaque utilisateur et mot de passe
   - chaque connexion, sur chaque ordinateur et téléphone
   - le code de secours
   - sous Windows, le nom d'utilisateur et le mot de passe dont se souvenait la fenêtre propre de Skynet

   Vos Schemas et réglages (`config`), le journal de brassage et les valeurs enregistrées (`data`), les Processes (`processes`), les images et les sons (`media`) sont **gardés**. Le panel s'ouvre sur la création de l'admin : recréez le compte admin et notez le nouveau **code de secours**.
4. **Update the program and keep everything** (mettre à jour le programme et tout garder ; recommandé, et déjà choisi pour vous). Vos Schemas, réglages, utilisateurs et mots de passe, journal de brassage, Processes, images et sons restent tels quels.

Le programme d'installation Windows (`Skynet_Panel_Update_<date>.exe`), celui du Mac et celui de Linux / Pi le demandent tous. Si Windows ne peut pas supprimer un fichier parce qu'un programme l'a encore ouvert, le programme d'installation le dit : redémarrez l'ordinateur et relancez-le.

> Vous voulez remettre un seul dossier aux exemples ? Choisissez **4** (ou **3**), puis répondez **No** à « Keep all of them as they are? » (plus haut). Cela déplace un dossier vers `backups` au lieu de le supprimer.

## Mettre à jour à la main : décompresser par-dessus le panel {#update-by-hand-unzip-over-the-panel}

1. Arrêtez le panel (plus haut).
2. Par sécurité, copiez votre dossier du panel : clic droit sur `C:\Brewing\BrewPanel`, **Copier**, puis **Coller**.
3. Clic droit sur `Skynet_BrewPanel_<date>.zip`, choisissez **Extraire tout…**, et extrayez dans **`C:\Brewing`** (le dossier *au-dessus* de BrewPanel).
4. Quand Windows demande ce qu'il faut faire des fichiers qui ont le même nom, choisissez **Remplacer les fichiers dans la destination**. Cela ne remplace que les fichiers du programme, les pages d'aide et les exemples de `defaults`. Vos `config`, `data`, `media` et `processes` ne sont pas dans le zip.
   Les fichiers du programme sont en **lecture seule** (voir [Mises à jour officielles de Skynet](191-official-skynet-updates)). Si Windows pose une question sur un
   fichier en lecture seule, choisissez **Oui**. S'il ne peut toujours pas en remplacer un, utilisez plutôt le Setup : il enlève la lecture seule tout seul.
5. Relancez le panel avec **Skynet Panel** sur le Bureau.

> **Les zips d'avant le 5 octobre 2026** contenaient encore `config`, `media` et `processes`. Si vous décompressez l'un d'eux par-dessus votre panel, choisissez **Ignorer ces fichiers** (ou renommez d'abord vos dossiers), sinon il remplace les vôtres.

Sur le Raspberry Pi à la main : `sudo systemctl stop skynet-brewer`, décompressez par-dessus le dossier du panel (`unzip -o Skynet_BrewPanel_<date>.zip -d ~/Brewing`), puis `sudo systemctl start skynet-brewer`.
