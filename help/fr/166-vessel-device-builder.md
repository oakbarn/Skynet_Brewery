# Construire un Vessel Device pas à pas {#build-a-vessel-device-step-by-step}

Le **Vessel Device Builder** demande ce qu'a votre cuve, puis la construit pour vous comme **Vessel Device**.
Ses résistances et sa sonde de température y sont **intégrées**, comme celles du RIMS tube, donc elles ne peuvent pas être perdues ni supprimées
seules.

## Où le trouver {#where-to-find-it}

En **Edit layout**, ouvrez **Vessel** sur la barre Edit layout et choisissez **🔨 Build a Vessel (a plain stainless pot, then its parts)**.
Il est aussi sous **Add Widget > Vessels**, et dans le **☰ Menu** sous **🔨 Add Vessel** (il active Edit layout).

**Ce sont les pages de cuve du Setup Interview.** La première page demande l’usage de la cuve (**Used for**) et son **Label** (BIAB est l’un des usages), sa **Size**, **How is it heated?** et **Does your vessel have any of these?** ; la deuxième est sa boîte, **as Skynet will build it**, où **🔨 Build** la pose sur le Build Tab avec le Vessel Builder à côté. Rien de ce que vous répondez ici ne change les réponses du Setup Interview. Les questions ci-dessous sont celles que pose encore **📋 Interview questions** dans les Properties d’une cuve.

## 1. Les questions {#1-the-questions}

Chaque cuve part d'une **simple marmite inox**, dessinée à sa propre Hauteur et à son propre Diamètre. Chaque pièce va à sa hauteur
habituelle au-dessus du fond intérieur, mesurée sur de vraies cuves, quelle que soit leur taille. Gauche et Droite se lisent face à la cuve.

| Question | Choix |
| --- | --- |
| Units | US (gallons, pouces) ou Metric (litres, cm). Commence sur les Units des Default settings ; le changer convertit chaque Height et Diameter avec lui |
| 1. Hauteur, 2. Diamètre | intérieurs, en premier. La marmite est dessinée selon eux et son volume en découle. |
| Label | par exemple HLT (il ne peut pas être vide) |
| General Type | HLT, Mash Tun, Brew Kettle, All In One, Whirlpool, Fermentor, Bright Tank. **Other** vous demande d'en taper un. |
| Tab | le Tab où elle va quand le Build est enregistré |
| 3. Sortie | Front Low Center (environ 2 po au-dessus du fond), Front Mid Low Center (au quart de la hauteur, au centre), Bottom Drain (par le centre du fond), Bottom on Skirt (la même, dans une jupe de 6 po, la vidange centrée dedans), None. Sa vanne : Manual Ball Valve with Elbow, Motorized Ball Valve with Elbow, Manual Butterfly Valve with Elbow, Motorized Butterfly Valve with Elbow, Elbow with Manual Ball Valve, Elbow with Motorized Ball Valve, Elbow with Manual Butterfly Valve, Elbow with Motorized Butterfly Valve, Manual Ball Valve, Motorized Ball Valve, Manual Butterfly Valve, Motorized Butterfly Valve (**... with Elbow** : la vanne à plat sur l’IP, le coude sur sa sortie ; **Elbow with ...** : le coude sur l’IP, la vanne après lui, de haut en bas), ou **End Cap (closed)** : le raccord est là mais fermé, et le panneau le dit |
| 3b. Faux fond (Mash Tun seulement) | sa Hauteur au-dessus du fond, vide s'il n'y en a pas. Il est dessiné en pointillés. La Sortie reste en dessous, à sa hauteur habituelle. |
| 4. Température | Une case à cocher **4. Temperature Probe** : décochée, la cuve n'a pas de température. Cochée, **4. Probe Type** apparaît : une seule liste, les sondes que Skynet lit, puis Analog Gauge et External Controlled, en commençant sur les Temperature Defaults de Default settings. **External Controlled** est une température affichée sur son propre contrôleur (celui d’un Peltier, d’un All in One) : Skynet ne peut pas la lire, donc comme une Analog Gauge elle n’a ni Device ni Port, et la choisir montre une fenêtre à **✔ Acknowledge**. Puis Thermowell ou Direct, puis l'endroit : Front Mid Low Center (environ 5,5 po au-dessus du fond), Front Low Left, Front Low Right, Back Mid Low Left, Back Mid Low Center, Back Mid Low Right |
| 5. Entrée tangentielle | Front Low Left (environ 1,5 po au-dessus du fond), Front Low Right, None. Sa vanne : les mêmes choix que la Sortie, End Cap aussi. |
| 6. Indicateur de niveau | Left, Right, None. Son IP du bas est à 1 po du fond, son IP du haut juste au-dessus, à 1 po du haut. |
| 7. Capteur de volume par pression | Back Low Right, Back Low Left, Back Low Center, None (1 po au-dessus du fond) |
| 7a, 7b. Niveau ou flotteur 1 et 2 | Left, Right, Front, Back, None ; sa Hauteur depuis le fond ; Normally Closed ou Normally Open |
| 8. Chauffage | Résistance(s) électrique(s) : Heater 1 et Heater 2, Back Mid Low Right ou Back Mid Low Left (TC 2 po), chacune avec sa Hauteur au-dessus du fond. Brûleur à gaz : Natural Gas, High Pressure Propane ou Low Pressure Propane, et son allumeur : (none), Flat Plate (no Safety), Pilot with Valve Control, Pilot Light (No Safety), Hand Lit (No Safety) (allumé à la main avec une allumette ou un briquet, pas d'allumeur sur un Port). Pas chauffée. |
| 9. Retour de rinçage | Front High Right, Front High Left, None. Son arrêt : (none), Manual Ball Valve, Motorized Ball Valve. Son té avec sonde de température : (none), Instrument Tee, Long Tee. |
| 10. Steam Slayer | Front High Right, Front High Left, None. 10a. Steam Slayer IP : la taille de son IP et ce qui est dessus, dans une seule liste : 1.5 TC Steam Slayer (au départ, sans réduction) ou 2.0 TC Reducer 1.5 Steam Slayer. Un Steam Slayer est en 1.5 TC ; sa courte sortie latérale va sur l’IP, sans coude. L’image de la cuve le montre |
| 11. Serpentin HERMS (immersion) | Inlet Front Middle Left, Outlet Front Middle Right ; Inlet Front Middle Right, Outlet Front Middle Left ; Inlet and Outlet Front Middle Right ; Inlet and Outlet Front Middle Left (d'un seul côté : Inlet High ou Inlet Low). Cuivre ou inox. |
| 12. Contrôle de fermenteur | Chauffage et refroidissement tenus par une seule consigne (il faut une sonde de température Electronic) |
| 13. IP supplémentaires | jusqu'à 4, sur tout endroit du Vessel Layout qu'aucune pièce ci-dessus n'a pris : 1.5 TC, 2.0 TC, 3/4 TC, 1/2 TC, 1/2 BSP, 1/2 MPT, 1/2 FPT. Chacune est **Open** ou fermée par un **End Cap** |

Quand **Gas Burner** est choisi, un grand avertissement rouge s'affiche :

> ⚠ Le gaz peut tuer ou provoquer un incendie. Suivez toutes les précautions de sécurité pour le gaz. Vous êtes responsable de toute la
> sécurité quand vous utilisez du gaz. OakBarn Brewery et Skynet ne sont ni électriciens, ni plombiers, ni experts en chauffage et
> climatisation. Consultez un électricien, un plombier ou un professionnel du chauffage et de la climatisation agréé.

Appuyez sur **🔨 Build**. Une vanne manuelle sur la Sortie, l'Entrée tangentielle ou le Retour de rinçage est posée tout de suite, ainsi
que le **Sight Glass**, debout entre les deux IP de l'indicateur de niveau. Les deux IP sur lesquelles il se tient sont reliées, donc elles ne montrent pas de point.

Un interrupteur **Level or Float** et un **Volume Sensor** ont chacun leur propre image sur la cuve. Le Volume Sensor ferme son ouverture.

### Le premier regard {#the-first-look}

La première fois que vous construisez une cuve, une fenêtre la montre avant le 🔨 Build Tab :

1. **As Built** : l'aspect de votre cuve le jour du brassage, avec quelques tuyaux d'exemple pour imaginer le résultat final.
2. **Build et Built**, côte à côte : à gauche chaque IP en cercle rouge numéroté (en pointillé à l'arrière) avec la liste dessous ; à droite la cuve telle que construite, sans tuyaux d'exemple.

**Next ▶** continue ; **◀ Back** revient à la première image. Elle est dessinée à partir de vos réponses : rien ne change sur le Tab.

### 🔌 Interface, ports et noms {#interface-ports-and-names}

Juste après **🔨 Build**, une deuxième fenêtre demande chaque pièce qui a besoin d'un port : la sonde de température, les résistances et
les interrupteurs de niveau ou flotteurs. Choisissez l'**Interface** à laquelle ils sont câblés, puis le **Port** de chaque pièce (ou
son 1-Wire Index). **💾 Save** les crée toutes, intégrées à la cuve, chacune avec son **Suggested Name**. **✖ Close** les laisse à
choisir une par une dans le panneau Vessel Builder. Sans Interface pour l'instant, la fenêtre n'apparaît pas : ajoutez les pièces plus
tard, une fois l'Interface configurée.

## 2. La finir sur le Build Tab {#2-finish-it-on-the-build-tab}

La cuve est à gauche du **🔨 Build Tab**, avec sa résistance, son Thermowell et son serpentin HERMS, et les ouvertures de sa
vidange, de son Tangential Inlet, de son Sparge Arm ou Steam Slayer et de son serpentin HERMS. Chaque ouverture non choisie est cachée.

Le panneau **Vessel Builder** est à droite. Il a une ligne pour chaque chose qu'il vous reste à choisir, sous la barre Edit layout. Une pièce déjà choisie n'a pas de ligne, et quand il ne reste rien à choisir il n'y a pas de panneau :

- **Heating Element** ou **Thermowell / Probe** : cliquez sur la ligne (ou sur le petit point actif de son image pâle) et choisissez-en
  un existant dans la liste, ou **➕ Add new …**, qui ouvre la case d'ajout habituelle. Celui que vous choisissez est intégré à la cuve
  et garde son nom et son Port. Son affichage va sur la cuve, comme celui de la HLT dans l'exemple Three Vessel.
  Un élément déjà intégré à une cuve (les sondes et résistances de l'exemple Three Vessel aussi) n'est pas listé : il reste dans sa propre
  cuve, donc l'exemple n'est jamais changé par ce que vous construisez.
- **Drain, Tangential Inlet, Sparge Arm** : cliquez sur sa ligne et choisissez **jusqu'à 3 pièces**, depuis la cuve vers l'extérieur : **None, Valve,
  Elbow, Tee** ou **Priming Tee** (seulement sur le Drain). None termine la liste, donc les pièces après sont grisées. Un Elbow (coude) tourne
  le parcours. Le Priming Tee (un Instrument Tee avec une Manual Valve sur son côté court) pointe toujours vers le haut, donc il ne va que là où le
  parcours est horizontal : sur un Drain, mettez un Elbow avant. Chaque pièce est jointe à la précédente par un court tuyau.
- **Quelle vanne :** une vanne motorisée que vous avez déjà (une qui n'est pas encore sur un tuyau), **➕ Add New Motorized Ball Valve** (les cases
  d'ajout habituelles), ou **➕ Add Manual Valve Widget** : Plain, Manual Ball Valve (vue de côté) ou Manual Butterfly Valve. Une Manual Valve est
  tournée pour aller sur un parcours vertical, et vous la confirmez à la main (Confirmation Widget).
- Le **Sparge Arm** est dessiné dans la cuve, depuis son ouverture vers l'autre côté. Le choix **Steam Slayer** met un Steam Slayer
  sur l'ouverture, son drain vers le bas. Le **Gas Burner** arrive dans la prochaine mise à jour.
- **🔨 Build a Vessel** construit le **Sparge Return** et le **Steam Slayer** comme les montre l'image Built du Setup Interview. Le
  Sparge Return : son Inlet Shutoff (un coude tourné vers le bas avec la vanne dessous, ou la vanne sur le côté), puis l'Instrument Tee
  ou le Long Tee, sa branche droit vers l'extérieur. Le Steam Slayer : sa courte sortie latérale directement sur une ouverture 1.5 TC (sur une
  ouverture 2.0 TC, d'abord une réduction 2 à 1.5), debout. Le bout de chacun
  reste ouvert pour un tuyau ou un flexible. Un Tee avec une sonde de température peut prendre la place du Tee simple ; une vanne
  Motorized Ball Valve est listée dans le panneau, à ajouter.

Double-cliquez sur l'image d'une pièce sur la cuve pour ouvrir ses propres Properties (une image pâle ouvre son choix). Les Properties de la cuve
montrent une section pour chaque résistance et pour le Thermowell / Probe (aide : Vessel Widget).

Appuyez sur **✔ Done** pour fermer le panneau. Puis appuyez sur **✅ Finish Build ... > Move to Tab** pour mettre la cuve sur son Tab.

**Une fois sur un Tab et le layout enregistré, ses ouvertures et ses pièces intégrées ne peuvent pas changer une par une.** Son Name, ses Labels,
son Volume, son Tab et sa position peuvent encore changer, et toute la cuve peut être construite à nouveau avec ses questions de l'interview (ci-dessous).

## 3. La changer avec les questions de l'interview {#3-change-it-with-the-interview-questions}

En Edit layout, double-cliquez sur la cuve et appuyez sur **📋 Interview questions** dans la ligne de titre de ses Properties. Les mêmes questions
s'ouvrent, remplies avec les réponses de la cuve : changez-en, ajoutez un Outlet, un Tangential Inlet, un Sparge Return, un Steam Slayer, une
Temperature Probe ... Son Port et son Interface ne sont jamais demandés. Une cuve faite avant les questions (comme celles du 3 Vessel sample) part
de ce que Skynet lit sur elle : vérifiez sa **Height** et son **Diameter** (ils commencent égaux, pour son volume).

Une cuve construite à partir des questions (🔨 Build a Vessel, ou **🔨 Save and Build all** dans le Setup Interview) ouvre plutôt les mêmes pages que 🔨 Build a Vessel, remplies avec ses propres réponses. Ce qui a été changé sur elle depuis sa construction commence sur sa page de boîte. **🔨 Rebuild** sur la dernière page la construit de nouveau.

**🔨 Rebuild** retire la cuve de son Tab et la construit à nouveau sur le **🔨 Build Tab**, au même endroit et avec le même Name, pour que
ses Processes la trouvent toujours :

- Chaque tuyau ou tuyau souple joint à elle **se détache** là où il est (un bout ouvert) : joignez-les à nouveau après.
- Les pièces sur ses ouvertures (Sparge Return, Steam Slayer) sont en proportion des autres raccords de son Tab, et ses affichages de Temperature
  et de Heater ont le style et la taille du 3 Vessel sample, sur tout Build.
- Les pièces construites sur ses ouvertures (vanne, coude, Sparge Return, Steam Slayer) sont construites à nouveau d'après les réponses.
- Sa Temperature Probe, ses Heating Elements, ses Level or Float switches, la sonde du Sparge Return et ses vannes motorisées reviennent avec
  leur propre Name, Label, Interface, Port et réglages. Celui qui n'a pas de place dans les nouvelles réponses est nommé dans le message.
- **↩ Undo** (Ctrl+Z) remet la cuve comme elle était.

Puis **✅ Finish Build ... > Move to Tab** la remet sur son Tab.
