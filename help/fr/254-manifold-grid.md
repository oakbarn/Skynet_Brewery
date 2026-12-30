# Grille de collecteur {#manifold-grid}

Dessinez votre collecteur (Manifold) simplement : placez des **cercles** sur une grille, chacun avec un code (EV pour une vanne
motorisée, MV pour une vanne manuelle ...), et tracez des **lignes** entre eux. **🔨 Build** le construit ensuite sur le 🔨 Build Tab
avec de vrais tuyaux, tés, coudes, vannes et pompes. Vous n'avez jamais à dessiner un té ni un coude : quand un Pipe tourne, Skynet met
un cercle coude (Elbow) au virage, et là où trois Pipes se rejoignent il montre un té (Tee), pour que vous les voyiez sur la grille.
Quatre Pipes sur un même point font une croix.

## L'ouvrir {#opening-it}

- **Edit layout > Vessel > User Template > ▦ Manifold from a grid (circles and lines) ...**
- **Setup Interview > Manifold > Pre-Made Manifolds > Draw my Own > ▦ Draw it on the Manifold Grid…** (🔨 Save and Build all le construit)

La grille est gardée : elle se rouvre comme vous l'avez laissée, depuis l'un ou l'autre endroit.

## La grille du Setup Interview : placer seulement {#the-setup-interview-s-grid-placing-only}

La grille ouverte depuis le Setup Interview (Draw my Own) sert seulement au premier placement. Elle montre vos cuves, pompes, vannes
manuelles et vannes motorisées (celles importées et les autres) d'après vos réponses. On n'y trace pas de tuyaux et on n'y ajoute rien :
cliquez un cercle, puis un point gris pour le déplacer à peu près où il se trouve, et appuyez sur **H** ou **V** pour tourner une vanne. Un
double-clic n'y ouvre rien : les libellés, Interfaces et Ports se règlent plus tard sur le Build Tab. Rien d'autre en haut : seulement
**✔ Placement Good**, qui garde les places (Suppr, Ctrl+Z, H et V marchent au clavier). **🔨 Save and Build all** met
chacun sur le 🔨 Build Tab à peu près à sa place, sous sa cuve (les cuves vont de gauche à droite comme sur la grille, chacune à sa
taille ; les pompes déjà faites pour le Setup Interview vont sur les cercles de pompe), et vous y tracez les tuyaux. La grille de **Add equipment ➕** sur le Build Tab trace toujours les
tuyaux et tuyaux souples, comme ci-dessous.

## Remplie d'après vos réponses {#filled-from-your-answers}

La première fois que la grille s'ouvre (rien n'y est encore dessiné), Skynet la remplit d'après vos réponses du Setup Interview. Vous
ne tracez que les lignes :

- Vos cuves côté chaud sont réparties sur la rangée du haut. Une brasserie classique à 3 cuves se place ainsi : le HLT à gauche, la
  Mash Tun au milieu, la Boil Kettle à droite. Pas encore de cuves : un HLT, une Mash Tun et une Boil Kettle sont devinés.
- Les vannes manuelles (étape Manifold : How many Manual Valves?) vont deux sous chaque cuve, en partant de la gauche, en Vertical. Les autres vont sur la même rangée, aux points libres suivants.
- Les vannes motorisées vont dessous. Une vanne du fichier de l'Importer va sous la cuve que son nom indique (HLT, Mash, Kettle ou le
  libellé de la cuve), sinon sous la cuve dont elle était la plus proche. C'est une supposition : déplacez-la si elle est fausse.
- Les pompes de votre Manifold vont près du bas, une à gauche sous chaque cuve, avec leur libellé (et le port d'une pompe importée).

Avant de remplir le côté chaud avec deux cuves ou plus, **Order your vessels** s'ouvre : vos cuves sur une rangée, comme sur le Build
Tab. Déplacez chacune avec **◀** et **▶** jusqu'à ce qu'elles soient placées comme les vôtres, puis **✔ OK** (Close garde l'ordre d'avant).

**🪄 Fill from my answers** le refait à tout moment, à la place de ce qui est dessiné (il demande d'abord ; **↶ Undo** ramène votre
dessin). Une grille que vous avez déjà dessinée n'est jamais remplie toute seule.

## Côté chaud et fermenteurs {#hot-side-and-fermentors}

La grille est pour le **côté chaud** (Hot Side). Avec des fermenteurs, la grille a deux onglets : **🔥 Hot Side** et **🧊 Fermentors**.
L'onglet Fermentors est leur propre grille, avec chaque fermenteur sur la rangée du haut par son libellé, prêt pour son propre manifold.
Chaque onglet garde son propre dessin (↶ Undo agit sur l'onglet où vous êtes). **🔨 Build** (ou 🔨 Save and Build all) construit le côté
chaud sur le 🔨 Build Tab et le manifold des fermenteurs sur le Fermentor Tab, sous les fermenteurs ; la fenêtre des ports liste ensuite
les vannes et pompes des deux.

**Déplacer un cercle vers l'autre onglet :** cliquez une vanne ou une pompe pour la choisir (un anneau jaune), puis cliquez l'autre onglet.
Elle va au même endroit sur cette grille. Si cet endroit est pris, elle va au point libre le plus proche sur la même rangée, à droite
ou à gauche, le plus court (à droite quand les deux sont aussi proches). Une cuve reste sur son propre onglet.

## Les cercles {#the-circles}

| Code | Ce qu'il construit |
|---|---|
| **EV** | Une vanne motorisée (électronique) : une Skynet Motorized Ball Valve. Elle a besoin d'un port. |
| **MV** | Un Manual Valve Widget (pas de port : vous la tournez à la main). |
| **CV** | Un clapet anti-retour (le liquide ne passe que dans un sens). Retournez-le si sa flèche pointe du mauvais côté. |
| **P** | Une pompe, reliée par des tuyaux souples aux lignes de son cercle. Elle a besoin d'un port. |
| **FM** | Un débitmètre (Flow Meter, un raccord TC) sur la ligne. |
| **Indice d'import** | Avec un fichier de l'Importer, une ligne au-dessus de la grille nomme un élément RIMS ou refroidisseur de moût importé, pour placer un cercle RIMS Tube ou Counterflow Chiller (sur la grille du Setup Interview, qui ne fait que placer : l'ajouter sur le Build Tab après Save and Build all). Rien n'est ajouté tout seul. |
| **TP** | Un té à sonde de température (Temperature Probe Tee) sur la ligne : un Instrument Tee avec un Thermowell dans sa branche. Une sonde importée avec son Label (une sonde HERMS sur aucune cuve) y va. |
| **CH** | Un refroidisseur à contre-courant (Counterflow Chiller), relié par des tuyaux souples (côté chaud, il peut faire un HERMS modifié). |
| **RIMS** | Un tube RIMS, relié par des tuyaux souples. |
| **HB** | Un robinet d'eau (Hose Bib, eau du réseau), une seule ligne. |
| **HLT**, **MT**, **BK**, **FV** | Une extrémité de cuve : Hot Liquor Tank, Mash Tun, Boil Kettle, fermenteur. Aucune cuve n'est construite : la ligne est reliée à cette cuve. |
| **•** Joint | Un simple point où des lignes se rejoignent : il devient un té, un coude ou une croix. |
| **T** Tee, **E** Elbow | Placé à la main. Son image tourne selon ses lignes : la branche d'un té monte, ou descend quand sa troisième ligne vient d'en bas. Un Joint simple à angle droit devient toujours un coude de lui-même. |

## Dessiner {#drawing}

La rangée du haut montre chaque pièce avec son image Skynet : **Vertical Motorized Valve**, **Horizontal Motorized Valve**, **Vertical
Manual Valve**, **Horizontal Manual Valve**, **Manual Hose Bib**, **Brew Pump**, **RIMS Tube**, **Flow Meter**, **Temperature Probe Tee**, **Tee** et **Elbow**. Les moins courantes
sont dans deux listes après elles : **Select Device** (clapet anti-retour, Counterflow Chiller, Joint) et **Select Widget** (vos cuves,
par leur libellé : celles du Build Tab et celles que le Setup Interview a faites ; une ligne rejoint cette cuve, aucune cuve n'est
construite ici). Chaque cercle sur la grille montre la même image. À l'ouverture de la grille, chacune de ces cuves est déjà sur la
rangée du haut, par son libellé, prête pour ses lignes (les fermenteurs sont sur leur propre onglet **🧊 Fermentors**).
Une cuve de la rangée du haut choisie : **◀ Move** et **Move ▶** l'échangent avec la cuve suivante à gauche ou à droite, ses lignes
l'accompagnent. Sur la grille du Setup Interview, **Select Widget > ➕ Build a vessel…** ajoute
une cuve côté chaud : ses pages s'ouvrent, puis la grille revient avec votre dessin gardé. La Manifold Grid utilise tout l'écran sous la barre du haut : la grille grandit pour le remplir, en gardant sa forme.

**Une seule chose est choisie à la fois** : **⚙ Properties**, une image, **▬ Pipe** ou **〰 Hose**, entourée de jaune. Elle reste choisie jusqu'à ce
que vous choisissiez autre chose, et la ligne jaune au-dessus de la grille dit quoi cliquer ensuite.

1. Cliquez une image (ou choisissez dans une liste), puis un point gris de la grille pour l'y poser. Continuez à cliquer pour en poser
   d'autres. Inutile de viser le point lui-même : un clic tout près compte, et un anneau vert montre quel point c'est.
2. **Déplacer un cercle** : cliquez-le (il prend un anneau jaune), puis cliquez un autre point gris : il s'y déplace, avec ses lignes.
   Cliquez-le de nouveau pour enlever l'anneau jaune. (Pas quand ▬ Pipe ou 〰 Hose est choisi : les clics servent alors aux lignes.)
   Choisir une image ou un outil en haut enlève aussi l'anneau jaune : le clic suivant pose l'image et ne déplace jamais le cercle.
3. Cliquez **▬ Pipe** (ou **〰 Hose**), puis **double-cliquez** où il commence et **double-cliquez** où il finit, comme sur le Build Tab :
   chaque bout saute au cercle ou au point gris le plus proche (un point gris devient un Joint), et une ligne pointillée suit la souris. Avec une ligne choisie, Pipe ou
   Hose change aussi cette ligne. Une ligne Hose est verte et en pointillés, et elle est construite en tuyau souple. Une ligne entre deux cercles qui ne sont ni sur la même rangée ni
   sur la même colonne tourne une fois : un Pipe reçoit de lui-même un cercle coude (Elbow) au virage (un Hose se plie, il n'en reçoit
   pas). Tracez un troisième Pipe vers un coude et il devient un té (Tee) ; déplacez un cercle pour que ses Pipes soient de nouveau
   droits et le coude disparaît. Échap arrête une ligne.
4. Cliquez un cercle ou une ligne pour le choisir, puis **🗑 Delete** (ou la touche Suppr). Les lignes d'un cercle partent avec lui.
   **↶ Undo** (ou **Ctrl+Z**, **⌘+Z** sur un Mac) remet le dernier changement : un Delete, un déplacement, une ligne, un Clear ou un
   fichier ouvert. Appuyez encore pour revenir d'un pas de plus (jusqu'à 50, tant que la grille est ouverte). Une cuve effacée par erreur revient avec ses lignes.
5. Une vanne (EV, MV, CV) choisie : **↔ Horizontal** ou **↕ Vertical** règle dans quel sens elle est posée (une flèche s'affiche près
   de son cercle). Ses lignes partent de ce côté : une ligne qui doit tourner tourne après la vanne. Appuyez encore pour laisser ses
   lignes décider. Les touches **H** et **V** font de même, sur la vanne choisie ou sur la vanne sous la souris : **H** = Horizontal,
   **V** = Vertical. L'aide au survol d'une vanne le dit.
6. Avec **⚙ Properties** choisi, **double-cliquez** un cercle pour voir et régler ses propriétés : son **libellé**, le sens d'une vanne,
   et pour une vanne motorisée (EV) ou une pompe (P) son **Interface** et son **Port**. La
   liste des ports montre d'abord les ports du fichier de l'Importer pour cette interface (marqués imported), puis ses autres ports
   libres. **No Port** l'enlève.

Ce qui ne va pas encore s'affiche sous la grille avec un ⚠, et **🔨 Build** attend que ce soit corrigé : un clic montre alors chaque
problème sur une fenêtre rouge qui reste jusqu'à **✔ Acknowledge**, et chaque cercle qui a un problème reçoit un anneau rouge qui
clignote. Une vanne motorisée ou manuelle (EV, MV) peut être là où un Pipe tourne : 🔨 Build met un coude au virage et la vanne sur le
Pipe droit à côté (dans le sens de son ↔ ou ↕, sinon le Pipe le plus long), comme sur le Build Tab. Entre deux Hoses, la vanne reste sur
son point, car un tuyau souple se plie. Un clapet, un débitmètre ou un té à sonde (CV, FM, TP) doit être là où le Pipe est droit : déplacez-le, ou mettez un
Joint au coin.

## Ce que fait Build {#what-build-does}

- Le collecteur va sous les cuves, dans la Manifold Area du 🔨 Build Tab.
- Chaque cuve du 🔨 Build Tab se déplace à gauche ou à droite pour que la ligne de sa sortie (Outlet) descende tout droit vers sa ligne, et le collecteur ne prend que la place qu'il lui faut : plus de longs tuyaux qui reviennent vers les cuves. Une cuve verrouillée, ou déjà raccordée à autre chose, reste où elle est.
- La ligne d'un cercle de cuve est reliée à la **sortie** (Outlet) de cette cuve, ou à son **retour** (Return) quand la ligne vient
  d'en haut (ou que c'est sa deuxième ligne). Avec deux cuves du même genre, le premier cercle est la cuve de gauche. Une cuve qui
  n'est pas encore sur le Build Tab laisse la ligne ouverte (une extrémité rouge).
- Puis une seule fenêtre, **🔌 Ports for the new Manifold**, liste chaque vanne motorisée et chaque pompe avec une liste
  **Interface** et une liste **Port** à côté. Chacune commence sur l'interface et le port donnés par un double-clic. 💾 Save donne à chacune son port et son nom suggéré. Close les laisse sans port :
  réglez-le plus tard dans ses propriétés ou dans le Wiring Table.
- Save layout le garde, comme tout ce qui est sur le Build Tab.

## Depuis l'import {#from-the-import}

Quand vous avez ouvert le fichier de l'Importer avec **📥** sur la page Interfaces du Setup Interview, la grille a un bouton
**📥 From the import**. Il place chaque vanne motorisée et chaque pompe de ce fichier sur la grille **là où elle était sur son
onglet**, et chaque cuve cochée sur Vessel parts sur la rangée du haut, au-dessus de sa sonde de température. Le fichier n'a pas de
tuyaux, donc il n'y a pas de lignes : c'est vous qui les tracez.

Pas encore importé ? Sur la grille du Setup Interview, **📥 Importer's file…** ouvre le fichier de l'Importer sur place : ses interfaces
entrent dans l'Interview (l'étape Interface les trouve déjà là), puis les vannes et les pompes vont sur la grille.

- Passez la souris sur un cercle (ou cliquez-le) pour voir son **libellé** (Label) et son **interface et port**.
- Deux qui étaient au même endroit : la deuxième est placée sur le point libre le plus proche. Pour déplacer un cercle, cliquez-le,
  puis un autre point gris.
- Après **🔨 Build**, la fenêtre 🔌 Ports commence chacune sur **sa propre interface et son propre port** (la ligne est ombrée :
  vérifiez-la). Une vanne à deux ports (Dual Throw) garde aussi son deuxième port. Un port qu'un autre appareil a déjà est laissé à
  votre choix.
- Ce qui était dessiné sur la grille est remplacé, après que vous avez dit Yes.

## Le fichier Manifold Grid {#the-manifold-grid-file}

**💾 Save file** enregistre la grille dans un petit fichier texte (Manifold_Grid.json) ; **📂 Open file…** en pose un sur la grille.
Vous pouvez l'écrire vous-même, ou le faire écrire par une IA extérieure à partir d'une photo de votre dessin. Il ressemble à ceci :

```json
{ "skynetManifoldGrid": 1,
  "circles": [
    { "name": "HLT1", "code": "HLT", "col": 2, "row": 0 },
    { "name": "EV1",  "code": "EV",  "col": 2, "row": 3, "dir": "V" },
    { "name": "J1",   "code": "J",   "col": 2, "row": 6 },
    { "name": "P1",   "code": "P",   "col": 6, "row": 6 }
  ],
  "lines": [ ["HLT1", "EV1"], ["EV1", "J1"], ["J1", "P1"] ] }
```

- **col** va de 0 à 31, de gauche à droite ; **row** de 0 à 11, de haut en bas. Un seul cercle par point.
- Chaque **name** n'est utilisé qu'une fois ; chaque ligne relie deux noms.
- **dir** (une vanne seulement, et seulement si vous le voulez) : **H** pour horizontale, **V** pour verticale.
- Une ligne avec un troisième mot **"hose"** est construite en tuyau souple : `["P1", "CH1", "hose"]`.

## Instructions pour une IA extérieure {#instructions-for-an-outside-ai}

Dessinez votre collecteur sur papier : des cercles avec leurs codes, reliés par des lignes. Prenez-le en photo, puis donnez la photo à
une IA (ChatGPT, Claude, Gemini ...) avec le texte ci-dessous (il reste en anglais, l'IA le comprend). Enregistrez sa réponse dans un
fichier qui finit par .json et ouvrez-le avec **📂 Open file…**. Vérifiez la grille avant de construire : une IA peut mal lire un dessin.

```text
Turn the drawing in the picture into a Skynet Manifold Grid file. Answer with the JSON only, nothing else.

The drawing has circles, each with a code written in it, joined by lines.
Codes: EV = motorized valve, MV = manual valve, CV = check valve, FM = flow meter, P = pump, CH = chiller, RIMS = RIMS tube,
HB = hose bib (tap water), HLT = hot liquor tank, MT = mash tun, BK = boil kettle, FV = fermentor,
J = a joint (a dot or a place where lines meet or branch, with no code).
T = a tee, E = an elbow (when the drawing names them).

Rules:
1. Put the circles on a grid of 32 columns (col 0 to 31, left to right) and 12 rows (row 0 to 11, top to bottom),
   keeping their places in the drawing: circles that line up in the drawing share a row or a column.
2. Only one circle on a grid point.
3. Where three or four lines meet and there is no circle, add a J circle there.
4. EV, MV and CV have at most two lines, in a straight line through them; HB has one line; J has two to four.
5. Give each circle a name used only once: its code and a number (EV1, EV2, J1 ...).
   For a valve (EV, MV, CV) add "dir": "H" when it sits on a level line, "V" when on an up and down line.
6. Each line joins two names. A line may bend once with no circle at the bend; where it bends more than once, add a J
   at each bend after the first. A line that ends on another line gets a J where they meet.
   A line drawn as a hose (wavy, dashed or marked hose) is written with a third word: ["P1", "CH1", "hose"].

The format:
{ "skynetManifoldGrid": 1,
  "circles": [ { "name": "HLT1", "code": "HLT", "col": 2, "row": 0 } ],
  "lines": [ ["HLT1", "EV1"] ] }
```

Quand le fichier est ouvert, ce qui n'a pas pu être posé sur la grille (un nom utilisé deux fois, un code que Skynet ne connaît pas,
une ligne vers un cercle absent) est listé dans un message ; le reste est sur la grille, à corriger à la main.
