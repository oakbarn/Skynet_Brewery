# Volumes de brassage et Learned Numbers {#brew-volumes-and-learned-numbers}

Skynet garde deux volumes pour chaque cuve :

- l'**Estimated Volume** (volume estimé) : ce que Skynet calcule à partir des transferts et des pertes ;
- le **Measured Volume** (volume mesuré) : ce que vous avez tapé (ou, plus tard, ce que lit une balance), avec la température et l'heure.

Une lecture chaude est ramenée à 20 °C (68 °F), pour que les lectures chaudes et froides se comparent.

## Les lectures du Brew Day {#the-readings-on-brew-day}

À quelques moments, le Brew Day demande ce qu'il y a dans une cuve : l'eau d'empâtage, le premier et le deuxième jus, les volumes avant
et après ébullition, après refroidissement et dans le fermenteur. Chaque fois, c'est une **case vide** avec **Skynet estimates ...** à
côté.

- Tapez ce que vous mesurez, puis appuyez sur **Done**. C'est un Measured Volume.
- Laissez-la vide et appuyez sur **Done** pour garder l'estimation de Skynet. Rien n'est appris d'une case vide.
- Si vous avez mesuré la même cuve il y a quelques minutes et que rien n'a bougé, Skynet ne redemande pas.

Une fois les chiffres stables, vous pouvez laisser la plupart des lectures vides.

## Ce que Skynet apprend {#what-skynet-learns}

À partir de vos lectures mesurées, Skynet calcule, en coulisse :

| Chiffre | À partir de |
|---|---|
| Absorption du grain | l'eau d'empâtage et le premier jus |
| Boil Off (un par Boil Profile pour chaque bouilloire) | les volumes avant et après ébullition |
| Contraction au refroidissement | le volume après ébullition et après refroidissement |
| Perte du système (trub, refroidisseur, collecteur et tuyaux) | le volume après refroidissement et ce qui est arrivé au fermenteur |
| Perte du fermenteur | ce qui est entré dans le fermenteur et ce qui a été mis en fût ou en bouteilles |

Chacun garde vos 5 derniers brassins, et le chiffre utilisé est leur moyenne.

- Pour les 5 premiers brassins, une fenêtre bleue vous donne le nouveau chiffre. Il est enregistré tout seul.
- Ensuite il est enregistré sans rien dire, sauf s'il est loin de vos 5 derniers (plus de deux fois leur écart). Skynet demande alors :
  **laisser ce brassin de côté** (un débordement, une erreur de lecture) ou **l'apprendre**. C'est vous qui décidez.

L'**efficacité** est calculée pour chaque brassin à partir de l'OG et gardée dans le Brew Report, mais elle n'est jamais changée pour
vous : elle peut varier avec les ingrédients, donc le chiffre de votre Recipe reste le vôtre.

## Learned Numbers {#learned-numbers}

**☰ Menu > Learned Numbers** montre les chiffres appris de chaque Tab et de combien de brassins vient chacun. Tout le monde peut les
voir. Seul un **Admin** peut en changer un : tapez le chiffre, appuyez sur **Change**, et une fenêtre bleue **Are you sure?** explique
pourquoi c'est rarement utile. **Keep Skynet's** le laisse tel quel. L'efficacité de chaque brassin est listée aussi, verrouillée.

## Le Brew Report {#the-brew-report}

**☰ Menu > Brew Report** garde chaque brassin : ses lectures (mesurées ou estimées), ce qui a été calculé, l'OG, l'efficacité et vos
commentaires. Quand tout le moût a quitté le Hot Side, le Brew Day demande un commentaire (vide, c'est bien aussi).

- **⬇ CSV** enregistre le brassin pour un tableur.
- **🖨 Print** l'imprime.
- **🗑 Delete** (Admins) retire un brassin du rapport.

## Balances {#scales}

Avec une balance sous chaque cuve, chaque volume pourrait être mesuré tout seul. Voir **Scale Equipment** dans la documentation Skynet
pour les pièces des cuves de 10 à 50 gallons.
