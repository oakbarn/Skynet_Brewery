# Profil de transfert : remplissages minutés en secondes par gallon {#transfer-profile-timed-fills-by-seconds-per-gallon}

Skynet remplit une cuve avec le volume demandé par une Recette en se servant du **temps**. Chaque chemin que le liquide peut
prendre a un **débit de remplissage** : combien de secondes il faut pour déplacer un gallon (US) ou un litre (Métrique). Skynet fait
couler pendant **débit x volume**, puis coupe.

Les chemins et leurs débits forment le **Profil de transfert**, en bas de **☰ Menu > Default settings**. Chaque Schema garde le
sien, car chaque Schema a ses propres cuves, vannes et pompes.

## Les lignes {#the-rows}

Une ligne pour chaque chemin :

- **Name** : le nom qu'un Process utilise, par exemple *Tap Water to HLT*. Chaque nom doit être différent.
- **From** : **Tap Water** (l'eau du robinet, par le collecteur), **RO Water** (une conduite d'eau osmosée ou distillée sur le collecteur) ou une cuve. Une Recipe dont la Target water n'est pas Tap Water remplit par les lignes **RO Water** à Set Waters ; sans une telle ligne, elle vous demande de remplir à la main (voir [Recipe tab](99-recipe-tab)).
- **To** : la cuve où il va.
- **Turn on, in order** : les vannes, puis la pompe en dernier. **➕ Add…** en ajoute une, ✕ en retire une.
- **Close first** : les vannes qui doivent être fermées pour que le liquide n'aille que là où il doit aller.
- **Manifold Set** : choisissez-en un et le Set règle les vannes et demande si le collecteur est bien réglé (voir
  [Manifold Sets](256-manifold-sets)) ; ensuite **Then turn on, in order** démarre la pompe, puis l'**Isolation Valve** (vanne
  d'isolement) du Set s'ouvre. Close first n'est alors pas utilisé. **None** : les listes propres à la ligne.
- **Low** : quand moins de 12 litres (environ 3,2 gallons) sont déplacés, le débit Regular fois le **Low factor** (0,85 pour
  commencer, un pour le Schema, réglé avec First fill). Il est affiché, pas tapé. Chaque remplissage Low mesuré est compté, pour tester
  le facteur.
- **Regular** : le débit quand 12 litres ou plus sont déplacés.

**Fill in rows** ajoute une ligne de Tap Water vers chaque cuve, et de chaque cuve vers chaque autre cuve. Les lignes déjà là sont
gardées. Choisissez ensuite les vannes et les pompes de chacune. L'exemple **Three vessels, one pump** arrive avec ses lignes déjà
prêtes.

**Current Volume** (au-dessus des lignes) est ce qu'il y a dans chaque cuve maintenant. On le tape là, ou chaque remplissage le règle.

## Dans un Process {#in-a-process}

    transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume

Le volume est en **litres** dans un Process (une valeur de Recette l'est déjà). Skynet alors :

1. Vous demande de confirmer ce qu'il y a dans la cuve **From** maintenant (pas pour Tap Water), puis dans la cuve **To**. Chaque case
   commence avec son Current Volume (0, ou ce que le dernier transfert a laissé). Vérifiez, corrigez si c'est faux, et appuyez sur Done.
2. Ferme les vannes de **Close first**.
3. Allume la liste **Turn on** dans l'ordre. Une vanne manuelle ouvre une fenêtre et attend Done.
4. **Démarre le temps** quand la dernière est allumée : une vanne motorisée s'ouvre ou la pompe démarre. Avec une vanne manuelle en
   dernier, le temps démarre quand vous appuyez sur son Done. Avec un Manifold Set : le temps démarre quand son **Isolation Valve**
   reçoit son signal d'ouverture, et s'arrête quand elle reçoit son signal de fermeture. Un Set **sans Isolation Valve** mais avec une
   **vanne manuelle** sur le trajet attend les **Seconds to open a hand valve** (20 au départ, sous First fill ; 0 = pas d'attente)
   après la vérification et la pompe, puis le temps démarre.
5. Fait couler pendant débit x volume. Un **Override** l'arrête plus tôt. **Les vannes motorisées mettent du temps à bouger :** en
   s'ouvrant, une vanne ne laisse passer qu'une partie du débit, et après son signal de fermeture elle en laisse encore passer jusqu'à
   être tout à fait fermée. Son **Flow Time Factor** est le nombre de secondes de plein débit que représente cette course (3 au départ ;
   une vanne de 6 secondes laisse passer environ la moitié). Sans pompe (Tap Water), le débit perdu à l'ouverture et le débit gagné à
   la fermeture s'équilibrent. Quand une pompe est dans la liste, la pompe arrête le débit d'abord, donc le remplissage dure le Flow
   Time Factor de la vanne la plus lente en plus, et le débit est appris sur le temps à plein débit.
6. Coupe tout : l'Isolation Valve d'abord, puis la pompe, puis les vannes.
7. Demande le **Measured Volume** (volume mesuré). Mesurez ce qu'il y a dans la cuve et tapez-le. Il devient le **Current Volume**
   de la cuve. Une cuve d'où le liquide vient perd la même quantité.

## Le débit apprend {#the-rate-learns}

Après chaque remplissage, Skynet calcule le vrai débit : secondes écoulées / volume déplacé. Il garde les 20 plus récents pour
chaque colonne.

- Le premier est gardé comme débit de départ.
- Ensuite, il est comparé au débit enregistré (5 décimales). Écart de **0,049** ou moins : une fenêtre bleue dit que le **SPG est
  bon** (SPL en Métrique) et le débit enregistré reste.
- Écart de plus de 0,049 : il demande **Save the new rate?** (garder le nouveau débit ?). C'est vous qui décidez. Choisissez
  **Keep the saved rate** (garder le débit enregistré) si le remplissage s'est mal passé (un tuyau a glissé, le robinet était à moitié
  ouvert).

Chacune de ces demandes (les volumes, le débit) allume aussi l'Alarm **Brew Day**, avec vos images et votre son : une Alarm avec
**Shows the Process alarms** sur On. Répondez dans la fenêtre ; cela éteint l'Alarm. Pour la fenêtre bleue SPG est bon, toucher
l'Alarm pour l'éteindre vaut aussi Done. Voir [Alarm Widget](107-alarm-widget).

**Pas encore de débit ?** Le premier remplissage est un **étalonnage de 1 minute** (30 secondes dans une cuve de 5 gallons ou moins,
pour ne pas la faire déborder). Changez ces deux durées dans **First fill** du Profil de transfert. Skynet le fait couler, demande le
Measured Volume, garde le débit, puis remplit le reste à ce débit.

**Chaque débit est aussi un gGlobal**, nommé d'après son From et son To, avec ~ pour un espace et Tap pour Tap Water (`gV_SPG_Tap_HLT`). Le chemin du Mash tun vers le Boil
kettle a `gV_SPG_Mash~tun_Boil~kettle`, son débit Regular. Il garde des **secondes par
gallon**, avec 5 décimales, et 0 veut dire pas encore de débit. Un Process peut le lire, ou le régler, et le transfert suivant
utilise le nouveau débit :

    gV_SPG_Mash~tun_Boil~kettle = 9.84

**Un débit allumé à la main ?** Le bouton Override réglé pour se montrer pendant que l'eau coule se montre aussi pendant qu'une
pompe de son Tab est allumée. Sans Process qui minute un débit, appuyer dessus éteint les pompes et ferme les vannes Tap Water ouvertes
de ce Tab.

**Astuce :** un régulateur de pression d'eau avant les vannes garde l'eau du robinet à la même pression, donc le débit reste le même.

## Lire le Current Volume {#reading-the-current-volume}

`HLT_Vessel.volume` lit ou règle ce qu'il y a dans une cuve maintenant, en litres. Dans un message, il s'affiche dans vos Unités :

    print "The HLT holds " + HLT_Vessel.volume + " " + skn_rcp_Volume_Units
    HLT_Vessel.volume = 0

Deux autres sont en lecture seule, aussi en litres : `HLT_Vessel.capacity` est son **Stated Vol** (le volume vendu), et
`HLT_Vessel.calcMax` est son **Calc Vol**, calculé d'après son Diamètre et sa Hauteur (le plus qu'elle peut contenir, pour le nettoyage).

## Régler les débits et remplir depuis le Tab Water {#setting-up-the-rates}

Le Process **SPG_Calibrate** (dans l'exemple 3 Vessel 1 Pump) règle chaque débit dans l'ordre : d'abord **Tap Water dans chaque cuve**,
puis **chaque cuve vers les autres**. Il vous demande d'abord de vider les cuves, remplit chacune à la moitié de son Stated Vol, et
déplace tout ce qu'une cuve contient vers la suivante. Chaque chemin sans débit commence par le First fill ; vous tapez le Measured Volume après chacun.

Le **Tab Water** a un bouton **Fill** pour chaque cuve (**Fill Hot liquor tank**, **Fill Mash tun**, **Fill Boil kettle**). Il demande
combien d'eau, dans vos Unités, puis lance le même transfert depuis Tap Water : les volumes sont confirmés, le débit est minuté par son
débit enregistré, et le Measured Volume est demandé après. La quantité tapée est gardée dans `gV_Fill_Volume`.

Sous les boutons Fill se trouve la grille **Vessel to Vessel** : chaque ligne est la cuve d'où vient le liquide (From), chaque colonne
la cuve où il va (To), avec un bouton pour chaque paire qui a une ligne du Transfer Profile (**Hot liquor tank to Mash tun** ...). Avec
le Tab Water seul, un bouton demande **combien de minutes**, puis lance cette ligne pendant ce temps (`transfer_time`) : le collecteur
est réglé et vérifié, la pompe tourne, puis tout est coupé. Aucun volume n'est demandé et aucun débit n'est appris. Avec le Tab SPG
aussi, il demande **combien** à la place et le débit règle le temps, comme un bouton Fill. L'**Override** de chaque bouton est au même
endroit sous la grille ; seul celui du transfert en cours se montre.

Avec **No Water Tab** choisi dans le Setup Interview, chaque `transfer` d'un Process (celui du Brew Day aussi) demande **combien de
minutes** il doit tourner, avec les minutes tapées la dernière fois pour cette ligne déjà remplies, et tourne ce temps-là, comme
`transfer_time` : aucun volume n'est demandé et aucun débit n'est appris.

Une exception : quand la cuve remplie a été **mesurée juste avant** un transfert minuté (vous avez tapé son volume dans les 15
dernières minutes), Skynet redemande son volume après, dans une case vide. Tapez ce que vous mesurez et Skynet apprend le débit à partir du
temps et des deux volumes mesurés ; laissez-la vide et rien n'est appris. Une estimation n'apprend jamais le débit.

À droite de la grille, chaque cuve avec une résistance électrique a un bouton **Heat** (**Heat Hot liquor tank** ...). Il demande
l'heure du jour pour commencer (24 heures, hh:mm:ss) et la température, dans vos Unités. À cette heure (demain si elle est déjà passée
aujourd'hui), il règle la résistance à cette température et l'allume, pour que l'eau soit chaude à votre lever. Son Override sous les
boutons la lance tout de suite. La résistance reste allumée jusqu'à ce que vous ou un Process l'éteigniez.

## Tab Water et Tab SPG {#water-and-spg-tabs}

Les deux sont au choix. Choisissez-les dans la Setup Interview (la page **Water** de l’étape Manifold) ou plus tard dans **☰ Menu >
Water and SPG Tabs** : **Water Tab**, ou **Water Tab and SPG Tab** (le Tab SPG ne vient qu’avec le Tab Water), puis **Make the Tabs**.
Dans le Schema ouvert, cela :

- ajoute les lignes du Transfer Profile qui manquent : Tap Water vers chaque cuve, et chaque cuve vers chaque autre. Choisissez
  ensuite les vannes et pompes de chaque ligne, dans Default settings > Transfer Profile ;
- met sur le **Tab Water** un bouton **Fill** pour chaque cuve, avec son **Override** à côté (il ne se montre que pendant que l’eau coule),
  dessous la grille **Vessel to Vessel**, et un bouton **Heat** pour chaque cuve électrique ;
- avec SPG, met sur le **Tab SPG** le débit de chaque chemin, `gV_SPG_Tap_HLT`, `gV_SPG_HLT_Mash~tun` ..., en secondes par gallon
  (0 = pas encore de débit). Un clic dessus le règle à la main ; le prochain transfert de ce chemin l’utilise. Le bouton **SPG Calibrate**
  lance la calibration ci-dessus pour vos propres cuves.

Seul ce qui n’y est pas encore est ajouté, donc appuyer de nouveau ne fait pas de mal. Un Process n’est jamais écrasé : les Process
sont partagés par tous les Schemas, donc quand un autre Schema en a un du même nom avec d’autres mots, le nouveau prend _2.
