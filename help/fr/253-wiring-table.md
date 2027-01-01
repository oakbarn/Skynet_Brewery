# Tableau de câblage {#wiring-table}

Le **Wiring Table** (tableau de câblage) règle l'interface et le port de chaque appareil en un seul endroit, pour qu'un Schema
corresponde au câblage réel de votre brasserie. Partez d'un exemple (l'exemple 3 Vessel 1 Pump, par exemple), ouvrez le Wiring Table
et donnez à chaque appareil la carte et la broche où il est câblé.

## L'ouvrir {#opening-it}

- **☰ Menu > Devices > ↳ Wiring Table**
- **Page Devices > 🔌 Interfaces > 🧵 Wiring Table…**

Seul un Admin peut l'ouvrir, et pas pendant que vous construisez (Edit layout).

## Le tableau {#the-table}

Chaque ligne est un appareil câblé à une carte. Laissez la souris sur le nom d'une colonne pour son aide au survol.

| Colonne | Ce qu'elle montre |
|---|---|
| **Tab** | L'onglet où se trouve l'appareil. |
| **Label** | Le Label affiché sur l'onglet. Tapez-en un nouveau ici ; il ne peut pas être vide. |
| **Device Type** | Le type d'appareil, par exemple DO@Pump. |
| **Interface** | La carte à laquelle cet appareil est câblé. **➕ Add new Interface…** (le premier choix) ajoute une carte. |
| **Port** | La broche de la carte où il est câblé, parmi les libres. Une sonde DS18B20 a son index 1-Wire (BM_1wire_1x4) à la place. |
| **Voice Command** | Les mots qui le commandent à la voix. Tapez-en de nouveaux, ou laissez vide pour aucun. Affiché quand les Voice Commands sont utilisées. |
| **Name** | Le nom de l'appareil, et son nouveau nom quand il change. |

**Seuls les ports d'exemple changent ici.** La carte d'un Schema d'exemple est une carte fictive (une Sample Interface, en
Simulator) : ses ports ne sont là que pour être déplacés vers votre câblage réel. Un appareil déjà sur un port d'une carte **réelle**
montre son interface et son port grisés avec ⛔ : un port réel est verrouillé une fois enregistré.

Une balance, un moteur pas à pas, un canal ADS1115 et un Heating Element intégré à une cuve à partir d'un autre montrent leur
interface et leur port grisés avec ⛔ : ils se règlent dans leurs propres propriétés.

## Changer un port {#changing-a-port}

1. Choisissez l'**Interface**. Déplacé vers une autre carte, l'appareil garde son port s'il y est libre, sinon il prend le premier
   port libre.
2. Choisissez le **Port**. La liste a tous les ports libres qui peuvent faire le travail, les meilleurs d'abord, pour suivre le câblage
   que vous avez déjà. Deux appareils ne partagent jamais un port. Un port qui est l'une des rares broches PWM ou compteur de la carte,
   pris par un appareil qui n'en a pas besoin, affiche un avertissement dans sa ligne ; Save fonctionne quand même.
3. La ligne reste ombrée jusqu'à **💾 Save**.

Besoin d'une autre carte ? Appuyez sur **➕ Add Interface…** au-dessus du tableau, ou choisissez **➕ Add new Interface…** dans une
ligne. La même fenêtre Add Interface que partout ailleurs s'ouvre (voir [Interfaces](76-interfaces)) ; la nouvelle carte figure
ensuite dans chaque liste d'interfaces.

Une sonde DS18B20 choisit son **index 1-Wire** au lieu d'une broche. Quelle sonde réelle est laquelle se règle dans
**Devices > 🌡 OneWire Probes**.

## Le nom suit le port et le Label {#the-name-follows-the-port-and-the-label}

Le port et le Label font partie du nom d'un appareil (BM_22_DO@Pump_Pump_BH est la pompe sur la broche 22 de BM). Quand vous changez
une ligne, son nom commence sur le nom suggéré par Skynet : le nouveau nom s'affiche en vert sous l'ancien, avec la case **New Name**
cochée. Décochez-la pour garder l'ancien nom.

## Label et Voice Command {#label-and-voice-command}

Tapez un nouveau **Label** ou une nouvelle **Voice Command** directement dans la ligne. Un Label ne peut pas être vide. Chaque Voice
Command doit être unique (majuscules et espaces ne comptent pas) et ne peut pas être une de celles de Skynet ; un problème s'affiche en
rouge dans la ligne, et Save attend qu'il soit corrigé.

Rien n'est renommé avant Save. Ensuite chaque Process, image, tuyau, Clone et Transfer Profile qui utilisait l'ancien nom suit le
nouveau tout seul.

## Problèmes {#problems}

Un problème s'affiche en rouge sous sa ligne, avec ⛔, et Save attend qu'il soit réglé : aucune interface ou aucun port choisi, ou une
broche que la carte garde pour autre chose. Un avertissement (une broche qu'il vaut mieux garder pour le PWM, une carte 3,3 V)
s'affiche une fois sous une ligne que vous avez changée ; il n'empêche pas Save.

## Les boutons {#the-buttons}

En haut à droite, toujours dans le même ordre : **💾 Save** enregistre et reste ouvert, **Undo** revient au dernier enregistrement,
**Close** et **✕** ferment (ils demandent d'abord si quelque chose n'est pas enregistré).

## Save demande le nom du Schema {#save-asks-for-the-schema-s-name}

Quand vous appuyez sur **💾 Save**, une seule fenêtre demande le **nom du Schema** où le câblage est enregistré. Elle s'ouvre sur
**💾 Save** : Entrée enregistre.

- **Un Schema venu d'un exemple** (l'exemple 3 Vessel 1 Pump, par exemple) n'est jamais écrasé. Le nom proposé est le suivant qui est
  libre, par exemple « 3 Vessel 1 Pump #2 » (un exemple chargé deux fois est déjà « #2 », il commence donc à « #3 ») ; tapez le nom de votre brasserie. Un nouveau Schema avec votre câblage est créé et chargé,
  et le Schema de l'exemple reste tel quel. Le nouveau est ensuite votre propre Schema.
- **Votre propre Schema** propose son propre nom : Save y enregistre le câblage. Tapez un autre nom pour créer plutôt un nouveau
  Schema avec ce câblage ; celui que vous aviez reste tel quel.
- Un nom qu'un autre Schema porte déjà ne peut pas être utilisé. Un nouveau Schema est chargé tout de suite : toutes les sorties sont
  d'abord coupées.
- **Close** ou **✕** n'enregistre rien : vos changements restent dans le tableau.

Un exemple lui-même n'est jamais modifié : charger un exemple crée toujours un Schema à lui (voir [Sample Schemas](83-sample-schemas)).

**Tous les Schemas utilisent les mêmes Processes.** Les nouveaux noms du Wiring Table y vont. Charger plus tard un exemple remet ses
propres Processes, avec les noms d'appareils de l'exemple : Skynet demande donc d'abord et nomme les Processes qu'il remplacerait.

## La liste des Interfaces et des ports {#the-interfaces-and-ports-list}

**📄 Interfaces and Ports (CSV)** télécharge la liste de chaque port utilisé, une ligne par port, avec quatre colonnes : **Name**,
**Label**, **Interface ID** et **Port**. Elle est triée par Interface ID, puis par numéro de port (D2 vient avant D10). Le fichier
s'ouvre dans Excel ou tout tableur, et sert à vérifier vos fils sur la carte.

- Le bouton est au-dessus du Tableau de câblage, et sur la page Devices sous celui-ci (☰ Menu > Devices > Interfaces and Ports (CSV)).
- Depuis le Tableau de câblage, la liste montre le tableau tel qu'il est, y compris les changements pas encore enregistrés.
- Une vanne à deux ports (ouverture et fermeture) a une ligne pour chacun ; la deuxième dit **(Close)**.
- Chaque circuit 1-Wire a une ligne pour sa broche de données, suivie de ses sondes, par exemple **D40 (1-Wire 1x2)**.
- Une Interface sans rien dessus a quand même une ligne, marquée **(no Ports used)**.
- Deux lignes avec le même port montrent un port utilisé deux fois. Le Tableau de câblage montre ce problème en rouge.

## Tâches du Brew Process d'après vos cuves {#brew-process-jobs-from-your-vessels}

Chaque cuve sait ce qu'elle est : un HLT, une Mash Tun ou une Brew Kettle. Une fois vos appareils câblés, appuyez sur
**🍺 Brew Process jobs from vessels…** au-dessus du tableau. Les tâches de chauffe et de sonde du Brew Process (☰ Menu > Brew Process)
reçoivent les appareils intégrés à la cuve qui fait chaque tâche : la chauffe et la sonde du HLT, la sonde de la Mash Tun, la chauffe
et la sonde de la Brew Kettle.

- Quand deux cuves peuvent faire la même tâche (deux HLT, par exemple), on vous demande une seule fois pour cette tâche laquelle le
  Brew Process utilise.
- Avant tout changement, une fenêtre liste les tâches qui changent ; **Save** les règle.
- Quand vos Process du Brew Day sont déjà construits, ils sont reconstruits avec les nouveaux appareils. Sinon, construisez-les dans
  **☰ Menu > Brew Process**.
- Enregistrez d'abord votre câblage : les tâches utilisent les noms d'appareils enregistrés.
- Un appareil renommé : ses tâches du Brew Process suivent le nouveau nom, comme ses Process.

Le Setup Interview fait de même sur sa page des ports : une tâche que deux cuves peuvent faire commence non choisie, en rouge, jusqu'à
ce que vous choisissiez laquelle.

Une fois la construction du Setup Interview enregistrée, il remplit aussi les tâches qu'une cuve ne peut pas dire, sauf celles que
vous avez choisies sur la page des ports :

- **Les pompes**, d'après vos lignes du Transfer Profile : la pompe qui vide la Mash Tun recircule la maische et envoie le moût vers
  la cuve d'ébullition, la pompe de la ligne HLT vers Mash Tun envoie l'eau de rinçage, et la pompe de la Brew Kettle fait le
  whirlpool, le refroidissement et le transfert.
- **Le flotteur du rinçage continu**, d'après son nom : celui qui contient Grant est le flotteur du Wort Grant ; le flotteur de la
  Mash Tun est le seul autre, ou celui qui dit Sparge, Mash ou Tun.
- **Les débitmètres**, d'après leurs noms : celui qui dit Sparge est le débitmètre du rinçage, celui qui dit Lauter, Wort, Runoff ou
  Kettle est celui du moût. Une brasserie sans débitmètre n'en reçoit aucun.
- **La sonde HERMS**, d'après son nom : la seule Temperature Probe qui dit HERMS. Avec elle, la maische est chauffée par le chauffage
  de la HLT qui suit cette sonde, seulement pendant que la pompe de maische tourne, et jamais avec l'eau de la HLT plus de 15 °F (8 °C)
  au-dessus de la température de maische. Une fois l'empâtage fini, la HLT chauffe l'eau de rinçage avec sa propre sonde.
- **La pompe HERMS Bath** : avec un HERMS externe (13. dans la boîte de la HLT), la pompe de la HLT. Elle fait passer l'eau de la HLT
  dans l'échangeur pendant que la Mash Pump fait passer le moût, et le chauffage de la HLT ne chauffe que pendant que les deux tournent.
- Une tâche qu'il ne peut pas dire reste vide, à choisir dans **☰ Menu > Brew Process**.

Sans minuterie d'ébullition ou d'empâtage choisie, le Brew Day utilise les minuteries Boil et Mash de Skynet, donc l'ébullition
montre toujours son temps restant et les alertes de houblon démarrent avec elle.
