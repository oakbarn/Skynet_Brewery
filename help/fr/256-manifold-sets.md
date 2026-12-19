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
  - **Isolation Valve** (vanne d'isolement) : la vanne réglée en dernier, après la vérification et après le début du débit (la pompe
    en marche), pour que rien ne reflue ni ne se vide. Avec l'eau du robinet, son ouverture lance le débit. Une par Set : en cocher
    une autre la déplace.
  - **✕** retire la vanne.

## Dans un Process {#in-a-process}

    set_manifold "HLT to Mash tun"

Les vannes sont réglées dans leur ordre :

1. Une vanne **motorisée** s'ouvre ou se ferme toute seule.
2. Une vanne **manuelle** avec **Wait for Done** affiche sa propre fenêtre, et le reste de la chaîne attend votre Done.
3. Les autres vannes **manuelles** ne sont pas demandées une par une. Elles vont sur la seule fenêtre bleue de la fin, marquées ✋.
4. **À chaque fois**, avant qu'une pompe démarre ou que l'eau du robinet coule, **une seule fenêtre bleue** demande **Le collecteur
   est-il bien réglé ?** Elle liste les vannes du Set et leurs positions dans l'ordre : celles à régler à la main sont marquées ✋
   (toutes les vannes manuelles du Set, même celles qui ont déjà eu leur propre Done), et l'Isolation Valve est marquée. Réglez les
   vannes ✋, vérifiez la liste, puis appuyez sur **✔ Yes**. Done par la voix ou par MQTT vaut Yes. **✖ No** : une deuxième fenêtre
   vous demande de régler les vannes à la main comme listé, et de corriger le Manifold Set ou le Process plus tard (le journal le
   note). Appuyez sur **✔ Confirm Manually set: Manifold Ready** et le débit continue. Ou appuyez sur **✎ Fix the Set and run it
   again** : une barre en haut a **✎ Open the Manifold Set**. Corrigez le Set, appuyez sur **Save**, puis sur **↻ Run it again** : le
   Set corrigé est relancé et redemande, donc la correction est testée le jour du brassage. Confirm Manually set est toujours là.
   **Le collecteur reste visible :** cette fenêtre, comme toutes les fenêtres et barres de vannes ou de collecteur du jour de
   brassage, s'ouvre à gauche de l'écran, pour que vous voyiez les vannes pendant la vérification. Pour la mettre ailleurs, saisissez sa ligne de titre (📋 Brew Day) avec la souris, ou un doigt, et
   faites-la glisser. Toutes les fenêtres du jour de brassage se déplacent de la même façon ; la suivante s'ouvre de nouveau à sa place.
5. L'**Isolation Valve** est réglée en dernier, après la vérification (dans un transfert, après le démarrage de la pompe).

## Sets Skynet et Sets de l'utilisateur {#skynet-sets-and-user-sets}

- Les **Skynet Manifold Sets** sont ceux qu'un Process Skynet utilise. Leur nom ne change pas (le Process les appelle par leur nom),
  et ils n'ont pas de Delete. Remplissez leurs vannes pour votre brasserie, ou laissez-en un vide.
- **Un Set Skynet vide** : le Process affiche une **fenêtre rouge** disant que le collecteur doit être réglé. Réglez les vannes à la
  main et appuyez sur Done ; une **fenêtre bleue** dit alors que le collecteur est réglé. Appuyez sur Done et le Process continue.
- Les **User Manifold Sets** sont les vôtres, pour vos propres Process. **➕ Add Manifold Set** en crée un ; **Copy to a User Set**
  en fait un à partir de n'importe quel Set, à modifier comme vous voulez.

## Avec le Transfer Profile {#with-the-transfer-profile}

Une ligne du Transfer Profile peut choisir un **Manifold Set** : le Set règle les vannes et fait sa vérification, puis la pompe de la
ligne démarre, puis l'Isolation Valve s'ouvre et le temps commence. À la fin, l'Isolation Valve se ferme d'abord, puis la pompe
s'arrête. Sans Isolation Valve et avec une vanne manuelle sur le trajet, le temps démarre **Seconds to open a hand valve** plus tard
(20 au départ ; sous First fill). Voir le [Profil de transfert](250-transfer-profile). L'exemple **Three vessels, one pump** a un Set Skynet pour
chacune de ses sept lignes. Un Schema enregistré avant les Manifold Sets les reçoit une fois, au premier chargement : chaque ligne
du Transfer Profile qui a des vannes reçoit un Set Skynet de son propre nom. De la même façon, chaque Set Skynet qu'une ligne choisit
reçoit sa dernière vanne motorisée Open cochée comme Isolation Valve, une fois.
