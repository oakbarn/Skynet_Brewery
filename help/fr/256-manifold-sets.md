# Manifold Sets : réglages de vannes nommés {#manifold-sets-named-valve-settings}

Un **Manifold Set** est une liste de vannes avec un nom, chacune **Open** (ouverte) ou **Close** (fermée), dans l'ordre où elles sont
réglées. Un Process règle tout le collecteur en une ligne, et le Brain fait le reste. Les vannes motorisées bougent toutes seules ;
les vannes manuelles se règlent à la main.

## Où {#where}

**☰ Menu > Default settings > Manifold Sets**, sous le Transfer Profile. Chaque Schema garde les siens, car chaque Schema a ses
propres vannes. Appuyez sur **Save** en haut quand vous avez fini.

## Un Set {#a-set}

- **Name** : le nom qu'un Process utilise, par exemple *HLT to Mash tun*. Chaque nom doit être différent.
- **➕ Add Valve** (en haut du Set) ajoute une vanne à la fin de la chaîne.
- Chaque vanne a sa ligne :
  - **Le numéro** : sa place dans la chaîne. Cliquez dessus et tapez un autre numéro pour y déplacer la vanne ; les autres vannes
    montent ou descendent d'une place, comme Layer Order.
  - **La vanne** : choisissez-la dans la liste. Vannes motorisées et manuelles peuvent être mélangées dans un même Set.
  - **Open / Close** : activé = ouverte, désactivé = fermée.
  - **Wait for Done** (vannes manuelles seulement) : activé = la chaîne s'arrête à cette vanne jusqu'à ce que vous appuyiez sur son Done.
  - **✕** retire la vanne.

## Dans un Process {#in-a-process}

    set_manifold "HLT to Mash tun"

Les vannes sont réglées dans leur ordre :

1. Une vanne **motorisée** s'ouvre ou se ferme toute seule.
2. Une vanne **manuelle** avec **Wait for Done** affiche sa propre fenêtre, et le reste de la chaîne attend votre Done.
3. Les autres vannes **manuelles** ne sont pas demandées une par une. À la fin, **une seule fenêtre bleue** liste les vannes du Set et
   leurs positions ; celles à régler à la main sont marquées ✋. Réglez-les, puis appuyez sur le seul **Done**. La liste montre toutes
   les vannes manuelles du Set, même celles qui ont déjà eu leur propre Done.

Pas de fenêtre bleue quand chaque vanne manuelle a déjà eu son propre Done, ou quand le Set n'a que des vannes motorisées.

## Sets Skynet et Sets de l'utilisateur {#skynet-sets-and-user-sets}

- Les **Skynet Manifold Sets** sont ceux qu'un Process Skynet utilise. Leur nom ne change pas (le Process les appelle par leur nom),
  et ils n'ont pas de Delete. Remplissez leurs vannes pour votre brasserie, ou laissez-en un vide.
- **Un Set Skynet vide** : le Process affiche une **fenêtre rouge** disant que le collecteur doit être réglé. Réglez les vannes à la
  main et appuyez sur Done ; une **fenêtre bleue** dit alors que le collecteur est réglé. Appuyez sur Done et le Process continue.
- Les **User Manifold Sets** sont les vôtres, pour vos propres Process. **➕ Add Manifold Set** en crée un ; **Copy to a User Set**
  en fait un à partir de n'importe quel Set, à modifier comme vous voulez.

## Avec le Transfer Profile {#with-the-transfer-profile}

Une ligne du Transfer Profile peut choisir un **Manifold Set** : le Set règle les vannes, puis la pompe de la ligne démarre et le
temps commence. Voir le [Profil de transfert](250-transfer-profile). L'exemple **Three vessels, one pump** a un Set Skynet pour
chacune de ses sept lignes. Un Schema enregistré avant les Manifold Sets les reçoit une fois, au premier chargement : chaque ligne
du Transfer Profile qui a des vannes reçoit un Set Skynet de son propre nom.
