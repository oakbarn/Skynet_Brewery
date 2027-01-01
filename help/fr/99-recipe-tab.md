# Le Tab Recipe {#the-recipe-tab}

Appuyez sur **☰ Menu** et choisissez **Recipe**. C'est la recette du jour de brassage. Faites-la venir de BeerSmith, ou commencez-en une nouvelle et remplissez-la. Il n'y a pas de limite au nombre de grains, houblons, levures ou adjuvants.

En haut :

- **IMPORT** fait venir un fichier de recette (plus bas).
- **NEW** vide la recette et en commence une à partir des valeurs par défaut (☰ Menu > Default).
- **🧭 INTERVIEW** crée la recette en vous posant des questions, une page à la fois : chaque quantité, durée et température. Voir [Recipe Interview](249-recipe-interview).
- L'**icône Gristmark** (un G crème sur fond vert, en haut) ouvre [Gristmark](https://gristmark.com/), un programme de recettes qui fonctionne dans le navigateur. Si vous l'avez installé depuis le navigateur comme une application, le lien l'ouvre là. Exportez une recette de Gristmark en BeerXML, puis faites **IMPORT** ici.
- **Library ...** ouvre une recette enregistrée, enregistre celle-ci (💾 **Save this Recipe to the library**), ou supprime une recette enregistrée (🗑). Les recettes enregistrées sont sur le Brain dans `config/recipes`. **Save this Recipe** l'enregistre telle qu'elle a été corrigée, avec la date à la fin de son nom (`Pale Ale 2026:11:25` ; enregistrée de nouveau à la même date : `Pale Ale 2026:11:25 (2)`). L'Actual AAU de chaque houblon est enregistré à 0, car il doit être à zéro si la recette sert de nouveau. La recette ouverte garde son nom et ses Actual AAU. Après un **IMPORT**, Skynet demande **Save this Recipe?** : Yes l'enregistre de la même façon, datée.
- **Cancel** et **Save**.

## Brew on : le Tab du brassin {#brew-on-the-tab-for-the-brew}

**Brew on** (à côté de Brew Length) choisit le Tab sur lequel cette recette est brassée. Il liste les Tabs qui ont des Equipment numbers, avec le rendement de brasserie (Brewhouse Efficiency) de chaque Tab. Le Tab choisi devient le Tab du brassin.

Une recette nouvelle ou importée commence sur le plus petit Tab dont le **Maximum Brew Length** (volume de brassin maximum) contient sa Brew Length (par exemple, une recette de 22 gal va sur le Tab de la grande brasserie, une de 5 gal sur le Tab du Brewzilla). Si aucun Tab n'a de Maximum Brew Length, ou si aucun n'est assez grand, elle commence sur le Tab avec une Mash Tun ou un All In One. Vous pouvez toujours en choisir un autre. Au début du Brew Day, une recette plus grande que le Maximum Brew Length de son Tab Brew on reçoit une seule fenêtre avec deux boutons, car chaque calcul utilise à la fois la taille de la brasserie et la recette : **Import New** ouvre cet onglet Recette et son IMPORT, pour choisir une autre recette ; **Resize** ouvre cet onglet Recette avec une fenêtre bleue **Resize Recipe** (voir plus bas). Le Brew Day ne continue que lorsque la recette tient ; si elle est encore trop grande, la fenêtre revient.

Une recette nouvelle ou importée commence sur le Tab dont l'équipement a une cuve d'empâtage (Mash Tun) ou un All In One, sinon sur le premier Tab qui a des Equipment numbers. Un Tab renommé reste choisi.

## Redimensionner la recette vers le haut ou vers le bas {#resize-the-recipe-up-or-down}

**Depuis la fenêtre du Brew Day :** **Resize** ouvre une seule fenêtre bleue **Resize Recipe** avec une case **New Brew Length** (elle commence au Maximum Brew Length du Tab). Tapez la nouvelle Brew Length et appuyez sur **↔ Resize** (ou Entrée) : toute la recette est redimensionnée, comme ci-dessous, et enregistrée, et le Brew Day continue. Un nombre trop grand est signalé dans la même fenêtre. **📥 Re Import** ouvre IMPORT pour choisir un autre fichier de recette.

**À la main :** la petite case à cocher **Resize** dans la case **Brew Length** redimensionne toute la recette pour l'équipement de ce Schema. Cochez-la, puis :

- **Tapez la Brew Length de la nouvelle recette** (gallons ou litres) : chaque quantité monte ou descend avec elle. Grains et autres fermentescibles, houblons (ceux de l'ébullition et ceux du dry hop), adjuvants, eau, levure et son levain. La levure en Packs est arrondie au sachet entier supérieur (jamais moins de 1) ; les adjuvants comptés en tablettes, sachets ou unités vont à la demie la plus proche.
- **Choisissez un autre Tab Brew on** : les grains et les adjuvants changent pour le rendement de brasserie (Brewhouse Efficiency) de ce Tab (un Tab avec un meilleur rendement demande moins de grain). Les extraits et les sucres ne changent pas, car ils donnent tout leur sucre.

L'Expected Gravity et les IBU restent les mêmes. Le PreBoil Volume garde le même écart au-dessus de la Brew Length, car l'évaporation et les pertes ne grandissent pas avec le brassin. Les nombres d'empâtage et de rinçage sont recalculés. Vérifiez le PreBoil Volume pour le nouvel équipement, puis appuyez sur **Save**. **Undo** remet la recette comme elle a été enregistrée. Décochez **Resize** pour changer la Brew Length comme un simple nombre.

L'**Expected Gravity** et les points de densité utilisent le **rendement de brasserie de ce Tab**. C'est le seul rendement de Skynet : il n'y a pas de valeur par défaut générale, et une recette n'en garde jamais un à elle. Un nouvel Equipment Profile commence à 72 %, il est copié sur un Tab avec le profil, et vous le changez sur le Tab : **⚙ Numbers** sur ☰ Menu > Equipment Profile, ou Tab Settings ([Equipment Profiles](28-schemas-and-equipment-profiles)). Sans Tab choisi, les grains et les adjuvants n'ont pas de points de densité, et l'Expected Gravity reste vide.

## Le niveau {#the-level}

Choisissez le **Level** (niveau) de la recette en haut du Tab Recipe, à côté de NEW. **NEW** le demande aussi.

- **1 Can Kit** : un kit en boîte d'extrait, pour un brasseur débutant. Une boîte d'extrait de malt houblonné, souvent avec du sucre ou de l'extrait de malt sec, puis la levure. Pas de grain et pas de houblon à ajouter.
- **2 Extract** : extrait de malt (liquide ou sec) bouilli avec vos propres houblons. Pas de grain.
- **3 Partial Grain** : extrait avec une partie de grain et des houblons. Un peu de grain est empâté ou infusé dans un peu d'eau, puis l'extrait et vos propres houblons.
- **4 All Grain** : tout le sucre vient du grain empâté.

Le Tab Recipe ne montre que les cases et les onglets qu'utilise ce niveau. Le niveau 1 montre les onglets Fermentable, Yeast, Adjuncts et Waters. Le niveau 2 ajoute HOPs et Drops. Les niveaux 3 et 4 montrent tout. Changer de niveau ne supprime jamais rien : une case cachée garde sa valeur.

Aux niveaux 1 et 2, l'onglet Fermentable ne propose que des **extraits** (Extract et Dry Extract). Les niveaux 3 et 4 proposent aussi les adjuvants et les sucres, et l'onglet Grain.

Chaque niveau a l'onglet Waters, et il commence avec **Tap Water** : votre propre eau, remplie dans ☰ Menu > Default settings > **Tap Water**.

Un fichier de recette que vous importez (IMPORT) arrive à son propre niveau (une recette à l'extrait au niveau 2, un empâtage partiel au niveau 3, un tout-grain au niveau 4). Changez-le si c'est un kit en boîte.

Le côté technique : le niveau est le Skynet_Field `skn_rcp_Level` (1 à 4), donc un Process peut faire les étapes de son niveau. Il est enregistré avec la recette, et son type BeerXML dit la même chose (les niveaux 1 et 2 sont Extract, 3 est Partial Mash, 4 est All Grain).

## Les cases {#the-boxes}

Chaque case a un haut coloré qui dit de quelle sorte elle est :

- **Noir** : les noms (Beer Name, Style, Brew Length).
- **Gris** : les temps et les choix (Sparge Type, Sparge Minutes, Boil Minutes, Whirlpool Minutes, Grain Ratio).
  **Boil Minutes** 0 veut dire pas d'ébullition (No Boil). Chaque kit a son propre temps d'ébullition (certains sont No Boil), alors lisez le kit ; une nouvelle Recipe Can Kit commence à 0.
- **Bleu** : les volumes (Strike Volume, Sparge Volume, PreBoil Volume).
- **Orange** : les températures (Strike, Grain et Sparge Temperature, Pitch At, et les paliers d'empâtage). Une température n'est pas obligatoire.
- **Rouge** : une case à remplir (l'Actual AAU de chaque houblon).
- **Gris clair** : calculé par Skynet, pas tapé : **Grain Wt.**, **1st Mash** et **IBU** viennent des onglets Grain, MASH et HOPs.

La plupart des cases peuvent être changées. **Style** est une liste ; **Add new ...** y ajoute un style.

Dès qu'une case change, **Next ▶** devient **Calculate** (voir plus bas). Calculate calcule le poids total de grain, les ajouts de houblon, les avertissements et messages, la température du premier palier, les IBU (à partir de l'AAU réelle de chaque houblon), et le volume et la température d'empâtage ainsi que le volume et la température de rinçage, à partir de la température du grain et du rapport eau/grain. La température d'empâtage ajoute le **Strike offset** du Tab **Brew on** ([Profils d'équipement](28-schemas-and-equipment-profiles)). Il enregistre la recette et passe à l'onglet HOPs. Une recette importée arrive déjà calculée.

La recette est gardée en kilogrammes, litres et °C. Elle s'affiche dans les unités que vous choisissez sur le Tab Default (voir **Valeurs par défaut de la recette** plus bas).

## Next et Calculate : un onglet après l'autre {#next-and-calculate-one-tab-after-another}

L'onglet Recette et chacun de ses onglets (HOPs, Pre and Post Boil Hops, Drops, Grain, Fermentable, Yeast, Adjuncts, Waters, MASH, Recipe Steps) ont un bouton pour continuer, à la place de Calculate :

- **Next ▶** quand rien n'a changé sur la page : il va à l'onglet suivant dans cet ordre. Les onglets que le niveau de votre recette n'utilise pas sont sautés.
- **Calculate** dès que quelque chose change sur la page : il calcule toute la recette, l'enregistre, puis va à l'onglet suivant. Un houblon sans Actual AAU vous garde sur la page, et l'avertissement dit lequel.
- **Drops** est en lecture seule, sauf les cases **Browser Voice** et **Audio File** de chaque alerte et son **Picture** : **◀ Back** revient à l'onglet Hops, **Next ▶** continue.
- Sur **Recipe Steps**, le dernier onglet, le bouton dit **✔ Done** (ou **Calculate**) et revient à l'onglet Recette.
- Quand le Brew Day (PreBrew) a ouvert l'onglet Recette pour demander une recette, **✔ Done** enregistre la recette et revient à l'onglet d'où vous venez, et le Brew Day continue avec son étape suivante. Le Brew Day attend ce **✔ Done** : un **Calculate** en chemin enregistre la recette mais ne lance pas l'étape suivante.

Vous pouvez toujours ouvrir n'importe quel onglet avec son bouton sur l'onglet Recette.

## Sans rinçage (No Sparge) {#no-sparge}

Avec **Sparge Type** sur **No sparge**, toute l'eau entre à l'empâtage et il n'y a pas d'eau de rinçage. Deux cases de plus s'affichent à côté :

- **No Sparge Fill** : combien d'eau d'empâtage. **The most the boil needs** est le PreBoil Volume plus ce que le grain absorbe, mais jamais plus que ce que la Mash Tun du Brew on Tab contient avec le grain dedans. **A set Strike Volume** garde le Strike Volume que vous tapez. **The Grain Ratio** utilise la case Grain Ratio. C'est vous qui choisissez : Skynet ne choisit jamais à votre place.
- **Expected PreBoil** : le moût que reçoit la Boil Kettle, le Strike Volume moins ce que le grain absorbe.

Appuyez sur **Calculate**. Le Sparge Volume devient 0, et la Strike Temperature est calculée pour la maische plus liquide. Une fenêtre avec un bouton **READ** dit ce qui ne va pas, s'il y a lieu : l'eau s'arrête à ce que contient la Mash Tun, l'eau et le grain dépassent ce que contient la Mash Tun, le Brew on Tab n'a pas de taille de Mash Tun, ou l'Expected PreBoil est plus petit que le PreBoil Volume (complétez la Boil Kettle avec l'eau indiquée) ou plus grand. Rien n'est bloqué : la Recette est enregistrée comme toujours.

Le côté technique : le grain prend 0,67 L par kg (environ 0,08 gal/lb) dans la maische, et absorbe 1 L par kg (0,12 gal/lb). Un Process voit `skn_rcp_Sparge_Type` comme `none` et `skn_rcp_Sparge_Volume` comme 0.

## Skynet_Fields

Chaque case du Tab Recipe et de ses Daughter Tabs (onglets filles) est un **Skynet_Field** : elle a un nom Skynet fixe qui commence par `skn_rcp_`, montré quand la souris se pose sur la case. Un Process les lit (ils y sont en lecture seule), par exemple `skn_rcp_Strike_Temp`, `skn_rcp_Boil_Minutes` ou `skn_rcp_Pitch_Temp`. Les noms ne changent jamais.

| Case | Skynet_Field |
|---|---|
| Beer Name | `skn_rcp_Name` |
| Style | `skn_rcp_Style` |
| Level | `skn_rcp_Level` |
| Brew Length | `skn_rcp_Batch_Volume` |
| Grain Wt. | `skn_rcp_Total_Grain_Weight` |
| 1st Mash | `skn_rcp_First_Mash_Temp` |
| IBU | `skn_rcp_IBU` |
| Expected Gravity | `skn_rcp_Expected_Gravity` |
| Strike Volume | `skn_rcp_Strike_Volume` |
| Strike Temperature | `skn_rcp_Strike_Temp` |
| Grain Temperature | `skn_rcp_Grain_Temp` |
| Sparge Volume | `skn_rcp_Sparge_Volume` |
| Sparge Type | `skn_rcp_Sparge_Type` |
| Sparge Minutes | `skn_rcp_Sparge_Minutes` |
| Sparge Temperature | `skn_rcp_Sparge_Temp` |
| PreBoil Volume | `skn_rcp_Boil_Volume` |
| Boil Minutes | `skn_rcp_Boil_Minutes` |
| No Boil (une case à cocher) | `skn_rcp_No_Boil` |
| Low Oxygen (une case à cocher, recettes à empâtage seulement) | `skn_rcp_Low_Oxygen` |
| No Boil Water (son choix, et ses mots ; Skynet la fait bouillir : true pour Boil and cool it now et pour l'eau du robinet) | `skn_rcp_No_Boil_Water`, `skn_rcp_No_Boil_Water_Text`, `skn_rcp_No_Boil_Water_Boil` |
| No Boil Sanitizer (son choix, et ses mots) | `skn_rcp_No_Boil_Sanitizer`, `skn_rcp_No_Boil_Sanitizer_Text` |
| Boil the water, Cool the water to | `skn_rcp_Water_Boil_Minutes`, `skn_rcp_Water_Cool_Temp` |
| No Boil : chauffer l'eau de mélange à (le Heat to du Recipe Interview, sinon 60 °C / 140 °F), refroidir le mélange avant le fermenteur (55 °C / 130 °F) | `skn_rcp_Mix_Temp`, `skn_rcp_Pour_Temp` |
| Les sucres (quantité et nom), un extrait liquide (true ou false), l'eau mise d'abord dans le fermenteur | `skn_rcp_Sugars`, `skn_rcp_Extract_Liquid`, `skn_rcp_Prefill_Volume` |
| Whirlpool Minutes | `skn_rcp_Whirlpool_Minutes` |
| Pitch At | `skn_rcp_Pitch_Temp` |
| Grain Ratio | `skn_rcp_Grain_Ratio` |
| Waters : Water Profile | `skn_rcp_Water_Profile` |
| Waters : Target water | `skn_rcp_Water_Target` |
| MASH : Mash Profile | `skn_rcp_Mash_Profile` |
| Onglet Hops : nombre de lignes de houblon | `skn_rcp_Hop_Count` |

Chaque ligne de l'onglet Hops a ses propres Skynet_Fields, N = le numéro de la ligne (1, 2, 3 ... sans limite) :

| Case de l'onglet Hops | Skynet_Field |
|---|---|
| Hop N (son nom) | `skn_rcp_Hop_N_Name` |
| Ounces (ou Grams) | `skn_rcp_Hop_N_Amount` |
| Unit (oz ou g) | `skn_rcp_Hop_N_Measurement` |
| AAU % Recipe | `skn_rcp_Hop_N_AA_Recipe` |
| AAU % Actual | `skn_rcp_Hop_N_AA_Actual` |
| Calc oz | `skn_rcp_Hop_N_Calc_Amount` |
| Boil, Mash, 1st Wort, Secondary, Dry Hop ou Whirlpool | `skn_rcp_Hop_N_Use` |
| Hop N Min | `skn_rcp_Hop_N_Min` |
| Hop N Drop | `skn_rcp_Hop_N_Drop` |
| Hop N IBU | `skn_rcp_Hop_N_IBU` |
| Hop N Boil Group | `skn_rcp_Hop_N_Boil_Group` |
| Jours Secondary ou Dry Hop | `skn_rcp_Hop_N_Days` |
| Date Secondary ou Dry Hop | `skn_rcp_Hop_N_Date` |
| Température du Whirlpool | `skn_rcp_Hop_N_Whirlpool_Temp` |
| Hop Rocket | `skn_rcp_Hop_N_Hop_Rocket` |

Par exemple `skn_rcp_Hop_1_Name` est le premier houblon. Une ligne que la recette n'a pas se lit comme vide (ou 0).

Les onglets Grain et Fermentable marchent de la même façon : `skn_rcp_Grain_Count`, `skn_rcp_Grain_N_Name`, `_Amount`, `_Potential`, `_SRM`, `_PPG_SG`, et `skn_rcp_Fermentable_Count`, `skn_rcp_Fermentable_N_Name`, `_Type`, `_Amount`, `_Potential`, `_SRM`, `_PPG_SG`, `_After_Boil`, `_Add_At`.

L'onglet Yeast aussi : `skn_rcp_Yeast_Count`, `skn_rcp_Yeast_N_Name`, `_Form`, `_Amount`, `_Measurement` (Packs, g, oz ou ml), `_Attenuation`, `_Min_Temp`, `_Max_Temp`, `_Lab`, `_Product_ID`, `_Type`, `_Flocculation`, `_Starter`, `_Starter_Size`, `_Times_Cultured`, `_Mfg_Date`, `_Notes`. `skn_rcp_Yeast_Name` reste la première levure.

## Les Daughter Tabs {#the-daughter-tabs}

Les boutons sous les cases ouvrent les Daughter Tabs. **◀ Back to the Recipe tab** (ou **Recipe** dans le titre) revient.

- **HOPs** : ajouter, modifier ou supprimer les houblons d'ébullition. L'AAU réelle des houblons utilisés dans le brassin DOIT être mise à jour ; les quantités sont ajustées à partir d'elle pour garder les IBU.
- **Pre and Post Boil Hops** : les houblons qui ne sont pas des houblons d'ébullition : empâtage, premier moût, secondaire, houblonnage à cru et whirlpool. Leur AAU réelle doit aussi être mise à jour.
- **Drops** : les groupes d'ajouts de houblon, les délais d'avertissement et les textes d'alerte, calculés à partir des houblons (voir **Programme et alertes de houblonnage**).
- **Grain** : ajouter, modifier ou supprimer des grains. Leur poids total est le Grain Wt.
- **Fermentable** : ajouter, modifier ou supprimer les autres fermentescibles : adjuvants, extraits, sucres, fruits et jus.
- **Yeast** : ajouter, modifier ou supprimer des levures et des levains.
- **Ferment** : le programme de fermentation (voir **L'onglet Ferment**).
- **Adjuncts** : ajouter, modifier ou supprimer des adjuvants comme le Whirlfloc, un nutriment pour levure ou le gypse (BeerSmith les appelle Misc).
- **Waters** : le profil d'eau.
- **MASH** : le profil d'empâtage et de rinçage (Mash and Sparge Profile).
- **Recipe Steps** : les étapes en plus propres à cette recette (voir **L'onglet Recipe Steps**).

Tous les boutons des Daughter Tabs ont la même taille.

Les onglets Hops, Pre and Post Boil Hops, Grain, Fermentable, Yeast, Ferment, Adjuncts, MASH et Waters sont construits (plus bas). Les cases propres aux autres onglets viendront ensuite. En attendant, chacun montre ce que la recette contient pour lui, et Waters et MASH ont les listes de profils.

## L'onglet Hops {#the-hops-tab}

Une ligne pour chaque houblon d'ébullition, sans limite. **Add Hop +** met une nouvelle ligne en bas ; **Delete** sur une ligne la retire. **Next ▶** (ou **Calculate**, dès que quelque chose change) est en haut à droite des onglets Hops et Pre and Post Boil Hops.

- **Le titre de la ligne** est son groupe de houblon, en couleur : **Bitter Hops** (orange, amertume) au-dessus de 20 minutes, **Flavor Hops** (jaune, saveur) au-dessus de 5 jusqu'à 20, **Aroma Hops** (vert, arôme) 5 minutes ou moins. Il commence par le numéro du Hop Group, comme **Group 2 · Flavor Hops**, le même numéro que l'onglet Drops et les alertes de houblon. Les houblons ajoutés au même moment forment un seul Hop Group : ils ont le même numéro et leurs lignes sont ensemble dans un seul cadre. Il change dès que Min change.

- **Hop N** : le nom du houblon.
- **Ounces** (ou Grams) : la quantité dans la recette, dans l'**Unit** propre de la ligne.
- **Unit** : **oz** ou **g**, pour cette ligne de houblon seulement, quoi que dise Settings > Units. La changer convertit la quantité (1 oz s'affiche 28,3 g). Une nouvelle ligne commence dans les Units ; un houblon BeerSmith .bsmx arrive en oz, un houblon BeerXML comme le fichier le montre (en grammes s'il ne le dit pas).
- **AAU % Recipe** et **Actual** (rouge) : l'acide alpha du houblon de la recette, et celui des houblons que vous avez (sur le paquet). **Tapez l'Actual pour chaque houblon.** Il commence à 0, pour un houblon importé et pour un nouveau.
- **Calc oz** (ou **Calc g**) : la quantité à utiliser avec l'AAU réelle, pour que la bière ait les IBU de la recette, dans l'Unit de la ligne.

**oz → g** (à côté de Add Hop +) passe toutes les lignes de houblon en onces en grammes d'un seul appui. Les grammes sont plus précis, et certaines balances démarrent en grammes. Seule l'unité change ; la quantité de houblon reste la même. Appuyez sur Save pour la garder.
- **Hop N Min** : les minutes d'ébullition. Min = la durée d'ébullition, c'est un houblon de début d'ébullition.
- **Hop N Drop** : à quel moment de l'ébullition il est ajouté, en heure : 75 minutes s'affiche **01:15:00**. **Hop N IBU** : son amertume.

**La case carrée** d'une ligne envoie le houblon à l'onglet **Pre and Post Boil Hops**.

## L'onglet Pre and Post Boil Hops {#the-pre-and-post-boil-hops-tab}

Les houblons qui ne sont pas des houblons d'ébullition, chacun avec son AAU **Recipe** et **Actual** comme sur l'onglet Hops, et une case d'interrupteurs : **Mash Hops, 1st WORT Hops, Secondary Hops, DRY Hops, Whirlpool**. Un clic sur un interrupteur est gardé tout de suite : il n'y a ni Save ni Cancel sur une ligne. Désactivez son interrupteur et le houblon redevient un houblon d'ébullition, de retour sur l'onglet Hops. **Delete** a la même taille que la ligne.

- **Secondary Hops** et **DRY Hops** : la date, les jours, et la **Pull Date** (la date plus les jours : le jour où retirer les houblons).
- **Whirlpool** : les questions Whirlpool : **Hop Stand**, sa **Temperature** et son **Time** (elles commencent vides ; l'aide au survol donne les chiffres courants, voir [Les trois Hop Stands](35-mash-and-boil-profiles#the-three-hop-stands)), les **Min** propres au houblon, et **Hop Rocket** quand le whirlpool passe par un Hop Rocket.

**Ordre.** Avec **Calculate** et avec **Save**, les lignes se mettent en ordre : les houblons d'ébullition par moment d'ajout (un houblon de début d'ébullition d'abord, puis par minutes), puis les houblons Mash, 1st WORT, Secondary, DRY et Whirlpool.

Un changement de la **Temperature** ou du **Time** d'un Hop Stand sur un houblon Whirlpool est le Hop Stand propre à la recette : le Tab Recipe le montre tout de suite.

**Calculate a besoin que chaque AAU réelle soit au-dessus de 0**, sur l'onglet Hops et sur l'onglet Pre and Post Boil Hops. La recette est basée sur l'AAU de la recette, mais les vrais IBU d'un brassin viennent de l'AAU réelle, l'AAU sur le paquet de houblon. Quand une AAU réelle est à 0, rien n'est calculé : Skynet passe à l'onglet du premier, met en surbrillance chaque AAU réelle à 0 et affiche un avertissement qui nomme chaque houblon (Hop 3 (Cascade)). Appuyez sur **READ** pour le fermer, corrigez les AAU réelles et appuyez à nouveau sur Calculate. Un houblon dont l'AAU de la recette est 0 n'est pas demandé : un import lui donne une AAU réelle de 0,01.

**Calculate enregistre.** Quand il calcule la recette, il l'enregistre aussi.

## Les onglets Grain et Fermentable {#the-grain-and-fermentable-tabs}

Les fermentescibles d'une recette sont répartis sur deux onglets. **Grain** contient ceux de type Grain (le type n'est pas montré). **Fermentable** contient tous les autres types, choisis dans la liste **Type** (la liste BeerXML : Adjunct, Extract, Dry Extract, Sugar). Chaque ligne Fermentable a aussi une liste **Measurement** (Pounds, Ounces, Kilograms, Grams) pour sa propre quantité. Les deux listes sont à choix seulement. **Add Grain +** ou **Fermentable +** met une nouvelle ligne en bas ; **Delete** en retire une. Il n'y a pas de limite.

- **Name**, le poids, **Potential** (le rendement, %), **SRM** (la couleur) et **PPG>SG**, ses points de densité (calculés).
- Le poids s'affiche dans le **standard de poids du grain** choisi dans ☰ Menu > Default (Pounds ou Kg). Un fichier BeerSmith ou BeerXML importé y est aussi montré. Son étiquette, et l'étiquette PPG>SG, ne peuvent être changées que dans ☰ Menu > Default settings.
- **Points de densité** = Potential × 46.214 × livres × rendement ÷ gallons du brassin. Les grains et les adjuvants utilisent le rendement de brasserie du Tab **Brew on** ; les extraits, sucres, fruits et jus donnent tout leur sucre. Les points de chaque ligne s'additionnent dans la case **Expected Gravity** (densité attendue) du Tab Recipe (1 + points ÷ 1000), calculée chaque fois qu'une quantité change, et par Calculate. Il faut la Brew Length. Une case **PPG>SG** vide dit ce qu'elle attend : **Brew Length?**, **Potential?** ou **Brew on Tab?** (un grain n'a pas de points de densité sans le rendement de brasserie de l'Equipment Profile du Tab Brew on).
- La case **Grain Wt.** du Tab Recipe suit l'onglet Grain tout de suite : les grains et les fermentescibles de type Adjunct.
- **or Total Grain Weight** (onglet Grain) et **or Total Fermentable Weight** (onglet Fermentable) : cochez l'un d'eux quand vous ne connaissez que le poids de tous les grains, ou de tous les autres fermentescibles. **Add Grain +** (ou **Fermentable +**) disparaît et une case de poids s'affiche à côté, dans le standard de poids du grain. Les grains et les fermentescibles ensemble ne peuvent pas être à zéro : l'un d'eux peut être à 0 quand l'autre ne l'est pas. Tant qu'une case est cochée et que leur total fait 0, la case est rouge, et Next, Calculate, Done et Save restent sur cet onglet avec un avis rouge. Le Total Grain Weight compte comme le poids des grains (le Grain Wt., l'eau d'empâtage et Resize) ; le Total Fermentable Weight compte comme un fermentescible. Sans Potential pour chaque ligne, la densité attendue (Expected Gravity) n'est pas calculée à partir d'eux. Avec des lignes sur l'onglet, la case est grisée (⛔) : leurs poids font déjà le total ; supprimez-les d'abord pour n'utiliser qu'un poids. Décochez-la pour les lister à nouveau. Skynet_Fields `skn_rcp_Grain_Total_Only`, `skn_rcp_Grain_Total_Typed`, `skn_rcp_Fermentable_Total_Only` et `skn_rcp_Fermentable_Total_Typed`.
- Chaque ligne tient sur une ligne, toutes les cases à la même hauteur.
- **Balles de riz (Rice Hulls), une suggestion :** les balles de riz aident à éviter un brassin « bloqué » (Stuck). Le blé, le seigle, l'avoine et les grains en flocons ont peu ou pas d'enveloppe : la maische devient épaisse et collante, le lit de grains se tasse et le moût ne coule plus, surtout quand une pompe aspire. Quand ces grains font 15 % ou plus du poids des grains empâtés (Niveaux 3 et 4), les onglets Grain et Fermentable montrent une ligne qui le dit, avec la part et les grains comptés, et un bouton **Add n lb Rice Hulls** (en grammes en Metric). Il ajoute une ligne **Rice Hulls** sur l'onglet Adjuncts, Use Mash, 5 % du poids des grains ; changez la quantité là si vous voulez. Mélangez-les aux grains avant l'empâtage. Ce n'est qu'une suggestion : rien n'est ajouté tant que vous n'appuyez pas, et la ligne disparaît dès que la recette a des balles de riz. Rice Hulls est aussi dans **Adjunct +**.
- **After Boil** (onglet Fermentable seulement) : un interrupteur, montré seulement pour les types qu'un brasseur ajoute pendant ou après l'ébullition (Extract, Dry Extract, Sugar, Fruit, Juice). Activé veut dire qu'il est ajouté après l'ébullition. Le grain n'est jamais ajouté après l'ébullition, donc l'onglet Grain n'en a pas.
- **Add at** (onglet Fermentable seulement, tous les types, tant que After Boil est désactivé) : les minutes qui restent dans l'ébullition quand il est ajouté, pour un extrait, du DME, du miel, du dextrose ou un autre sucre ajouté tard (par exemple l'extrait sec à 15 minutes de la fin). Vide veut dire au début de l'ébullition. Une ligne avec Add at reçoit une alerte pendant l'ébullition, comme un houblon, et se montre dans l'onglet Drops. Un groupe sans houblon s'appelle **Group** au lieu de **Hop Group**. BeerXML n'a pas de temps pour un fermentescible, donc un IMPORT laisse Add at vide : tapez-le ici, ou répondez au « Minutes to end of boil » de la Recipe Interview.
- **Une ligne Grain dans un fichier de recette à l'extrait :** les Levels 1 et 2 n'ont pas d'onglet Grain, donc une ligne Grain serait cachée. Après l'IMPORT, un avis la nomme : **Steeping grain: make it Level 3** (Partial Grain, qui montre l'onglet Grain), ou **Malt syrup: make it Liquid Extract** quand le sirop a été entré comme grain dans BeerSmith. Cancel la laisse telle quelle.

Chaque onglet montre son poids total. Un import fait venir chaque champ de grain (notes, protéines, humidité et le reste aussi), prêt pour plus tard.

## L'onglet Yeast {#the-yeast-tab}

Une ligne pour chaque levure, sans limite. **Yeast +** met une nouvelle ligne en bas ; **Delete** en retire une.

- **Yeast N** (le nom), **Form** (Dry, Liquid, Slurry ou Culture), **Amount** et son **Unit** propre : **Packs**, **g**, **oz** ou **ml**. La plupart des levures viennent en sachets (Packs), certaines recettes donnent des grammes. L'Unit est celle de la ligne, quoi que dise Settings > Units.
- **Attenuation %** : la part du sucre que la levure consomme. **Min Temp** et **Max Temp** : la plage de température où elle fermente, affichée dans les Units.
- **▸ More** ouvre le reste sous la ligne : **Lab**, **Product ID** (par exemple US-05 de Fermentis), **Type** (Ale, Lager, Wheat, Wine, Champagne), **Flocculation** (Low, Medium, High, Very High), **Starter** (un interrupteur, avec un **Starter Size** facultatif), **Times Cultured**, **Mfg Date** (la date de fabrication sur le sachet) et **Notes**.

Un import remplit ce que le fichier contient. Une levure BeerSmith .bsmx est un nombre de Packs. Une levure BeerXML est en grammes (un poids) ou en millilitres (un volume), sauf si le fichier montre « pkg », ce qui donne des Packs.

## L'onglet Ferment {#the-ferment-tab}

Le programme de fermentation (Fermentation Schedule) : chaque étape de la fermentation, de haut en bas. Il commence quand le moût entre dans un fermenteur, et chaque fermenteur garde sa propre copie, pour que le jour de brassage suivant puisse utiliser une autre recette (voir [Le processus de brassage](100-brew-process)). **Row +** met une nouvelle ligne en bas, **▲** et **▼** déplacent une ligne, **Delete** en retire une. Pas plus de 20 lignes.

- **Row N** : le nom de l'étape, par exemple Primary, Diacetyl Rest, Secondary ou Cold Crash.
- **Status** : ce que montre le statut du fermenteur pendant cette étape : **Fermenting**, **Lagering** ou **Conditioning**.
- **Temperature** : le fermenteur est tenu à cette température, affichée dans les Units.
- **Days** : combien de temps dure l'étape. Laissez vide pour une étape qui dure jusqu'à ce que vous l'arrêtiez.

Les réponses Primary, Secondary et Cold crash de l'entretien de recette (Recipe Interview) la remplissent. Un fichier BeerXML ou BeerSmith la remplit avec ses étapes de fermentation, chacune avec ses jours. La garde en bouteille n'est pas dans le fermenteur, ce n'est donc pas une ligne. Une recette sans ligne commence avec une ligne Primary à la température de fermentation.

## L'onglet Adjuncts {#the-adjuncts-tab}

Whirlfloc, nutriment pour levure, gypse, épices : ce que BeerSmith et BeerXML appellent Misc. **Adjunct +** est une liste : cliquez sur **Whirlfloc**, **Irish Moss**, **Yeast Nutrient**, **Gypsum**, **Calcium Chloride**, **Epsom Salt**, **Lactic Acid**, **Campden Tablet**, **Gelatin**, **Coriander Seed**, **Orange Peel**, **Priming Sugar** ou **Rice Hulls** (Use Mash) pour ajouter sa ligne avec son Type, son Use, sa Measurement et son Time déjà remplis ; tapez la quantité. **Other** ajoute une ligne vide pour tout le reste. **Delete** en retire une, sans limite. À côté d'Adjunct + se trouvent trois cases : **Add Whirlfloc**, **Add Irish Moss** et **Add Yeast Nutrient**. Une case cochée ajoute cette ligne, comme Adjunct +, à 15 minutes de la fin de l'ébullition, avec une quantité normale pour le Brew Length de la recette : Whirlfloc 1 comprimé pour 10 gallons (au demi-comprimé près), Irish Moss 1 cuillère à café pour 5 gallons, Yeast Nutrient 1/2 cuillère à café pour 5 gallons (au quart de cuillère près). Changez la quantité si vous voulez. Sans Brew Length, tapez-la. Whirlfloc ou Irish Moss, pas les deux : cocher l'un retire l'autre. Décochez pour retirer la ligne. Aucune n'est obligatoire.

- **Adjunct N** (le nom), **Amount** et **Measurement** (mg, g, oz, lb, kg, ml, tsp, tbsp, cup, pt, qt, l, gal ou items).
- **Type** : Spice, Fining, Water Agent, Herb, Flavor ou Other. **Use** : Boil, Mash, Primary, Secondary ou Bottling.
- **Time** et **Time Unit** (min, hr, day, week). Pour un adjuvant Boil, la case dit **Boil Min** : les minutes restantes d'ébullition quand il est ajouté. Un adjuvant Boil reçoit un avertissement et une alerte d'ajout comme un houblon (l'onglet Drops).

Les listes sont à choix seulement, avec les listes BeerXML. Les grains en flocons et les autres adjuvants qui apportent du sucre sont sur l'onglet Fermentable, ils comptent donc dans l'Expected Gravity. Skynet_Fields : `skn_rcp_Adjunct_Count`, `skn_rcp_Adjunct_N_Name`, `_Amount`, `_Measurement`, `_Type`, `_Use`, `_Time`, `_Time_Unit`.

## L'onglet Recipe Steps {#the-recipe-steps-tab}

Les étapes en plus dont cette recette a besoin et que le jour de brassage n'a pas, au cas par cas. Le jour de brassage lui-même ne change jamais : Skynet ne fait qu'y ajouter ces étapes. Une ligne pour chacune, sans limite. **Step +** met une nouvelle ligne en bas ; **Delete** en retire une.

- **Step N** : ce qu'il faut faire, avec vos propres mots.
- **In** : l'étape du jour de brassage à laquelle elle appartient (PreBrew, Heat Strike, Strike, Mash, Boil, Whirlpool and Chill, Chill, Transfer to Fermentor, Clean, Ferment).
- **When** : **At the start** ou **At the end** de cette étape : l'Alarm **Brew Day** la montre à ce moment (une Alarm avec **Shows the Process alarms** sur On), et le jour de brassage attend qu'on la touche pour l'éteindre. Pour une étape Boil, aussi **Minutes left in the boil** : c'est alors une alerte d'ébullition, comme un houblon, et elle se montre dans l'onglet Drops.

Par exemple, sur un tout-en-un : Boil, minutes left 45, « Faire passer le moût dans le tuyau pour le désinfecter ». Une ligne sans mots ne montre rien. La dernière page de la Recipe Interview remplit aussi cet onglet.

## L'onglet MASH {#the-mash-tab}

Choisissez le **Mash Profile** : un Template Skynet, un des vôtres (☰ Menu > Mash Profile), ou **l'empâtage propre de la recette** (l'empâtage du fichier de recette, ou un que vous tapez ici).

- Un profil choisi s'affiche en lecture seule : chaque **Step** (palier) avec sa **Temp** et son **Time**, puis le rinçage (type, température, repos du batch) et le mash out. Ses notes sont sur la ligne du bas. **⧉ Use in this Recipe** en fait l'empâtage propre de la recette pour que vous puissiez le changer ici.
- **Create New Template** (en haut, à côté de l'icône Gristmark) fait un Mash Template à vous. Il commence comme une copie de celui qui est choisi, et s'ouvre sur ☰ Menu > Mash Profile pour que vous puissiez le changer.
- Aucune case de l'onglet MASH n'est obligatoire : laissez vide une température ou un temps que vous n'utilisez pas.
- L'empâtage propre de la recette : **Mash Step +** ajoute un palier, **Delete** en retire un, et les cases de rinçage sont les mêmes que sur le Tab Recipe.
- Calculate sur le Tab Recipe utilise le premier palier pour le 1st Mash et l'eau d'empâtage.

Skynet a deux Templates : **Skynet Single Step, Batch Sparge** (152 °F pendant 60 minutes, mash out à 168 °F, rinçage par batch avec un repos de 10 minutes) et **Skynet 3 Mash Steps, Fly Sparge** (122 °F pendant 15, 146 °F pendant 30, 158 °F pendant 20 minutes, mash out à 168 °F, rinçage continu avec de l'eau à 168 °F).

Skynet_Fields : `skn_rcp_Mash_Profile`, `skn_rcp_Mash_Step_N_Name`, `skn_rcp_Mash_Step_N_Temp`, `skn_rcp_Mash_Step_N_Time`.

## L'onglet Waters {#the-waters-tab}

L'eau n'est jamais obligatoire : une recette sans rien de choisi ici brasse avec votre Tap Water.

**Your water** (votre eau) est l'eau avec laquelle vous brassez. Elle commence avec **Tap Water** (votre propre eau, ☰ Menu > Default settings > Tap Water). Ses minéraux s'affichent après la coupe d'eau distillée ou osmosée (calcium, magnésium, sodium, sulfate, chlorure, bicarbonate, en ppm), avec le **% Distilled / RO**, le rapport **SO4 : Cl** (au-dessus de 2 sec et houblonné, en dessous de 1 rond et malté) et le **pH**. Ils sont en lecture seule ici ; changez le profil dans ☰ Menu > Water Profile.

**Target water** (eau cible) est l'eau avec laquelle la bière devrait être brassée. Elle commence sur **Tap Water**, votre eau telle qu'elle arrive. Choisissez un modèle Skynet pour le style (Balanced, Pale Ale Hoppy, Malty, Pilsen, Burton on Trent, Dublin, Munich, London ...) ou un des vôtres, ou choisissez **This Recipe's own** (celle de cette recette) et tapez les chiffres ici même. Un modèle s'affiche en lecture seule ; **⧉ Copy into this Recipe** fait de ses chiffres ceux de la recette, à changer. Une cible qui n'est pas Tap Water montre aussi **Build the water in** : Skynet la prépare dans le **HLT**, et quand l'eau d'empâtage et de rinçage (calculée par Calculate) n'y tient pas toute, le reste va dans le **Brew Kettle**. Avec deux HLT ou plus, vous choisissez lequel. **💾 Save as Template** garde les chiffres de la recette comme un Water Profile sous le nom que vous lui donnez, pour que toute recette puisse le choisir.

**Salts** (sels) : pour une cible qui n'est pas Tap Water, Skynet calcule les grammes de **Gypsum** (gypse), **Calcium Chloride** (chlorure de calcium), **Epsom Salt** (sel d'Epsom) et **Baking Soda** (bicarbonate de soude) qui rapprochent le plus votre eau de la cible : grammes par gallon (ou litre), grammes pour chaque cuve où l'eau est préparée, et au total. Les cases **... after salts** montrent votre eau avec eux. Les sels ne font qu'ajouter des minéraux : un minéral déjà au-dessus de la cible demande plus d'eau distillée ou osmosée. Pesez les sels et mélangez-les dans l'eau de chaque cuve avant qu'elle chauffe. Skynet_Fields `skn_rcp_Salt_Gypsum`, `skn_rcp_Salt_CaCl2`, `skn_rcp_Salt_Epsom`, `skn_rcp_Salt_Baking_Soda` (grammes au total).

**Le jour de brassage** (cible autre que Tap Water) : à **Set Waters**, à la fin du PreBrew, le Brew Day prépare l'eau une étape à la fois, chacune avec **Done** : remplir chaque cuve (le HLT d'abord, puis le Brew Kettle) avec son eau osmosée ou distillée et son eau du robinet, selon le % **Cut with distilled or RO water** de Your water (un Water Profile dont tous les minéraux sont à 0 est tout en eau osmosée). Une cuve qui a une ligne de Transfer Profile depuis **RO Water** ou **Tap Water** se remplit seule, au temps ; sans ligne, vous la remplissez à la main. Ensuite il montre les grammes de chaque sel pour cette cuve : ajoutez-les, mélangez, appuyez sur **Done**. Le Brew Day saute alors son propre remplissage du HLT à l'eau du robinet (le Skynet_Field `skn_rcp_Water_Built` est vrai). Après l'empâtage, l'eau préparée dans le Brew Kettle passe au HLT pour le rinçage (sa ligne de Transfer Profile, ou à la main). Un **All In One** prépare toute l'eau à la main, en lui-même : remplissez-le d'eau osmosée et d'eau du robinet, ajoutez les sels, mélangez, puis versez toute l'eau sauf celle de l'empâtage dans la marmite où vous chauffez l'eau de rinçage (un All In One chauffe son eau de rinçage ailleurs). S'il est trop petit pour toute l'eau, l'eau d'empâtage est préparée en lui et l'eau de rinçage dans cette marmite.

Sous la cible, chaque case **... to go** est la cible moins votre eau : un nombre + demande plus de ce minéral (les sels de brassage comme le gypse ou le chlorure de calcium l'ajoutent), un nombre - en demande moins (coupez avec plus d'eau distillée ou osmosée).

En dessous se trouvent les eaux que listait le fichier de recette.

Skynet_Fields : `skn_rcp_Water_Profile`, `skn_rcp_Water_Ca`, `skn_rcp_Water_Mg`, `skn_rcp_Water_Na`, `skn_rcp_Water_SO4`, `skn_rcp_Water_Cl`, `skn_rcp_Water_HCO3`, `skn_rcp_Water_Distilled_Pct`, `skn_rcp_Water_SO4_Cl`, `skn_rcp_Water_PH`, `skn_rcp_Water_Target`, `skn_rcp_Target_Ca`, `skn_rcp_Target_Mg`, `skn_rcp_Target_Na`, `skn_rcp_Target_SO4`, `skn_rcp_Target_Cl`, `skn_rcp_Target_HCO3`, `skn_rcp_Target_SO4_Cl`.

## Importer un fichier BeerSmith {#importing-a-beersmith-file}

Deux sortes de fichiers arrivent, et les deux apportent chaque grain, houblon, levure, élément divers, eau et palier d'empâtage :

- **.bsmx** : le fichier dans lequel BeerSmith 3 et BeerSmith 4 enregistrent les recettes. C'est le meilleur à utiliser. Si le fichier contient beaucoup de recettes (tout un dossier), Skynet demande laquelle.
- **BeerXML .xml** : dans BeerSmith, utilisez **File > Export > BeerXML**. La plupart des autres logiciels de recettes peuvent aussi l'exporter.

Note : dans un fichier .bsmx, BeerSmith garde ses propres unités américaines : les poids en **onces**, les volumes en **onces liquides**, les températures en **°F**. Un élément Misc garde l'unité que vous lui avez donnée dans BeerSmith (tsp, g, oz ...). Skynet les convertit toutes dans ses propres unités en lisant le fichier. (Les fichiers BeerXML utilisent les kilogrammes et les litres.)

**Le rendement du fichier.** Un fichier BeerSmith ou BeerXML dit à quel rendement de brasserie son auteur a brassé. Ce nombre peut ne rien vouloir dire (beaucoup de brasseurs ne le règlent jamais), donc après l'import Skynet demande :

- **Ignore it** (l'ignorer, choisi au départ) : le rendement du Tab reste tel quel.
- **Put on** le Tab Brew on : le nombre du fichier va dans le propre rendement de ce Tab. Skynet montre d'abord le changement (« 72 % → 75 % »), et **↩ Undo** remet l'ancien nombre pendant quelques secondes après. Cela change chaque recette brassée sur ce Tab.

**Hop Stands.** BeerSmith et BeerXML n'ont pas les Hop Stands de Skynet, donc une recette avec des houblons Whirlpool pose une boîte de plus après l'import (et après la question du rendement) :

- Chaque houblon Whirlpool : son **Hop Stand** (High, Middle ou Low), ou **No Hop Stand** (il est ajouté au flame out).
- Chaque Hop Stand : sa **température** et son **temps**.

Ce que le fichier donnait est déjà rempli : la température de whirlpool d'un fichier .bsmx et les minutes du houblon. Un fichier BeerXML n'en a pas, donc ces cases commencent vides. **Close** garde la recette telle qu'importée. Un Hop Stand choisi sans température ni temps donne un seul avertissement (« The chill won't stop for this hop. ») et enregistre quand même.

Vous pouvez aussi importer depuis la page **Import**, depuis Node-RED (envoyez le fichier par POST à `/api/import/recipe?file=MyBeer.bsmx`), ou depuis un Process (plus bas).

## Mash Profile : Skynet ou le vôtre {#mash-profile-skynet-or-your-own}

La liste Mash Profile (onglet MASH) liste vos propres profils d'empâtage et ceux de **Skynet** : Single Infusion (corps léger, moyen et plein, et sans mash out), Step Mash with a Protein Rest, Step Mash Beta and Alpha, Hochkurz et BIAB. Ceux de Skynet ne peuvent pas être changés ; dans ☰ Menu > Mash Profile, choisissez **Add new ...** et partez d'une copie de l'un d'eux pour faire le vôtre.

## Water Profile

Appuyez sur **☰ Menu** et choisissez **Water Profile**. Tapez votre analyse d'eau (calcium, magnésium, sodium, sulfate, chlorure, bicarbonate en ppm, et pH), puis la part de l'eau qui est **distillée ou osmosée** (50% = moitié-moitié). Skynet montre l'eau avec laquelle vous brassez et son rapport sulfate/chlorure.

**Tap Water** est toujours dans la liste. C'est l'eau avec laquelle commence une recette. Remplissez ses nombres dans ☰ Menu > Default settings > **Tap Water** (aide : Default settings). Elle ne peut pas être supprimée.

Les profils d'eau Skynet sont là aussi (Distilled or RO, Balanced, Pale Ale Hoppy, Malty, Pilsen, Burton, Dublin, Munich, London). Comme les profils d'empâtage Skynet, ils ne peuvent pas être changés, mais peuvent être copiés.

## Programme et alertes de houblonnage {#hop-schedule-and-alerts}

Skynet met les houblons dans l'ordre du jour de brassage : **Top of Mash, 1st Wort, Start of Boil, puis les houblons d'ébullition (Bitter, Flavor, Aroma), Whirlpool, Dry Hop**. Les houblons ajoutés en même temps forment un **Hop Group**.

Chaque groupe de houblons d'ébullition (et chaque élément Misc Boil) reçoit :

- un **avertissement** avant d'être ajouté (10 minutes sauf changement dans ☰ Menu > Default settings), et
- une alerte d'**ajout** (drop) quand il est ajouté.

Quand deux alertes tombent au même moment, par exemple un ajout et l'avertissement du groupe suivant, Skynet fait **une seule alerte qui contient les deux**. L'onglet Drops les marque avec ⚠ et les liste sous les alertes.

Le jour du brassage, chaque alerte met On l'Alarm **Hop Alerts** sur un Tab : la **Hop Drop Alarm** que Skynet fait, ou une Pre-Hop ou User Alarm avec **Shows the hop alerts** activé dans ses Properties. Sur la Hop Drop Alarm, chaque alerte montre sa propre **Picture**, choisie dans l'onglet Drops à côté des cases de voix (l'image de houblon Skynet au départ ; **↺** y revient). Son Text est l'alerte (vert derrière pour un avertissement, rouge pour un ajout), et une deuxième alerte avant qu'on la touche Off s'ajoute sous la première. Avec le son activé, elle joue le son de l'Alarm puis dit l'alerte à voix haute sur chaque écran. Il n'y a pas de barre en haut. Construire le Brew Day (☰ Menu > Brew Process) met une Alarm Hop Alerts (une Hop Drop Alarm) sur le Tab du Brew Day quand le Schema n'en a pas, et l'exemple 3 Vessel 1 Pump en a une sur son Brew House. Sans une telle Alarm, la console du Process montre l'alerte.

**Ajouter les houblons vous attend ; un avertissement non.** Un ajout (« Add Hop Group 2 now ») venant d'un Process arrête ce Process dès qu'il arrive, même au milieu d'une longue attente (le temps qui reste d'un sleep repart après), jusqu'à ce que vous éteigniez l'Alarm houblon d'un clic (ou appuyiez sur Done, ou le disiez). Sans Alarm houblon sur un Tab, une fenêtre avec **✔ Done** prend le clic. Un avertissement (préparer les houblons) ne retient jamais rien : il joue le **Westminster Chime Short** (14 s ; un autre son dans ☰ Menu > Default settings, Pre-Hop warning sound) et s'éteint tout seul après 14 s. Le minuteur d'ébullition continue.

**Skynet les fait tourner tout seul.** Quand un Process démarre le minuteur d'ébullition et qu'aucune alerte houblon ne tourne, Skynet les démarre sur ce minuteur. Elles n'allument jamais un Device, donc elles marchent aussi en mode Manual. Voir [Alarm Widget](107-alarm-widget).

Démarrez les alertes depuis un Process (plus bas), ou avec **▶ Start hop alerts** sur l'onglet Drops. Elles peuvent tourner sur la propre horloge de Skynet à partir de ce moment, ou suivre une **minuterie** à rebours comme la minuterie d'ébullition, donc une minuterie en pause ou les sauts de temps du simulateur sont suivis aussi.

### Avant et après l'ébullition {#before-and-after-the-boil}

Certains houblons sont ajoutés quand le brassage arrive à un moment donné, pas à une minute d'ébullition. Le Process envoie leurs alertes à ce moment-là (`hop_alert`, plus bas), et l'onglet Drops les liste sous **Alerts the Process sends** :

| Quand | Alerte |
| --- | --- |
| L'eau d'empâtage (Strike Water) atteint la température Strike | avertissement **Pre Boil** : préparez les houblons Mash et 1st Wort |
| Juste après le démarrage du Mash Timer | ajout **Mash** : les houblons Top of Mash |
| Juste avant le début du First Run | ajout **1st Wort** : les houblons 1st Wort vont dans la cuve d'ébullition |
| 10 minutes avant la fin de l'ébullition | avertissement **Post Boil** : chaque houblon Whirlpool, Hop Stand, Secondary et Dry Hop (une alerte minutée, avec les autres) |
| Le moût atteint la température d'un Hop Stand | ajout **Hop Stand** : les houblons de ce stand. L'eau de refroidissement est coupée pendant son temps, sur la minuterie Whirlpool / Chilling |
| Chaque fermenteur est rempli | houblons **Fermentor** : les houblons Secondary et Dry Hop, pour mettre un rappel sur votre téléphone |

Les alertes Pre Boil, Mash et 1st Wort sont pour les recettes **All Grain** seulement. Un houblon Whirlpool sans température ni temps de Hop Stand (un fichier BeerXML n'en a pas) est toujours ajouté au flame out.

### Brew Day Reminders {#brew-day-reminders}

Skynet donne aussi à chaque recette ses propres **Brew Day Reminders** (rappels du jour de brassage), pour qu'un brasseur débutant n'oublie pas les choses faciles à oublier. Ils arrivent comme les alertes de houblonnage, sur la même Alarm Hop Alerts, et chacun a sa ligne, sa voix et son image sur l'onglet Drops. Ce sont des avertissements : en vert, et ils ne retiennent jamais le Brew Day.

| Quand | Rappel | Pour qui |
| --- | --- | --- |
| 45 minutes avant la fin de l'ébullition | **Sanitize** : préparer le désinfectant et désinfecter le fermenteur, son couvercle, le barboteur, les tuyaux et tout ce qui touche le moût après l'ébullition | Chaque recette |
| Le début du Brew Day (PreBrew) | **Liquid yeast out of the fridge** : sortir la levure liquide du réfrigérateur, pour qu'elle se réchauffe avant d'être ensemencée | Une recette avec une levure Liquid (ou Slurry, Culture) |
| 30 minutes avant la fin de l'ébullition | **Rehydrate the dry yeast** : réhydrater la levure sèche, si vous la réhydratez | Une recette avec une levure Dry |
| 15 minutes avant la fin de l'ébullition | **Ice bath ready** : un évier ou un bac avec de la glace et de l'eau froide pour la cuve | Les recettes Extract (niveaux 1 et 2) |

Une ébullition plus courte que ces minutes a le rappel au début de l'ébullition. Une recette No Boil n'a pas d'ébullition, donc rien n'est assaini par l'ébullition : au début de PreBrew, une vérification retient le Brew Day jusqu'à ce que tout soit désinfecté (le fermenteur, nettoyé d'abord s'il est Dirty, la marmite de mélange, la cuillère, le couvercle, le barboteur et les tuyaux), avec les mots du **No Boil Sanitizer** choisi sur la recette : un désinfectant sans rinçage, l'iodophore, l'eau chaude, ou vos propres mots. Avec No Boil coché, la recette a aussi **No Boil Water** : Boil and cool it now (pendant les minutes de **Boil the water**, 10 si vide, puis refroidie à **Cool the water to**, le Pitch At si vide), Boiled and cooled ahead, RO or distilled, Bottled water, Tap water with a Campden tablet, then boiled (le comprimé enlève seulement le chlore et les chloramines ; c'est l'ébullition qui désinfecte), ou My own. Le Recipe Interview demande les deux quand l'ébullition est de 0 minute. Dans ☰ Menu > Default settings > **Brew Day Reminders**, chacun peut être éteint, et ses minutes et ses mots changés. Vos propres étapes en plus vont sur l'onglet Recipe Steps.

## Voix et fichiers audio {#voice-and-audio-files}

Chaque alerte de l'onglet Drops a deux cases à cocher, pour la façon dont elle sonne le jour de brassage. Vous pouvez en cocher une, les deux ou aucune :

- **Browser Voice** (voix du navigateur, cochée au départ) : la voix du navigateur lit l'alerte (chaque navigateur courant en a une, sur ordinateur et téléphone, sans besoin de site web).
- **Audio File** (fichier audio) : un fichier audio est joué. La cocher ouvre la fenêtre bleue **Add Audio File** : la ligne de l'alerte, une liste **Audio File** des sons de vos dossiers media (**Add new ...** accepte tout chemin media ou un lien web vers un MP3), et les trois étapes pour faire le fichier de voix de l'alerte. **Save** coche Audio File ; **Close** la laisse décochée. La dernière colonne montre le nom du fichier. Avec les deux cochées, le fichier est joué d'abord, puis la voix du navigateur. Avec Audio File cochée et le fichier absent, la voix du navigateur la dit à la place.

Les cases sont gardées avec la recette : enregistrez-la après les avoir changées. Le son de l'alarme de l'alerte (Default settings) est toujours joué avant.

Pour faire un fichier de voix (sur l'onglet Drops ou dans Add Audio File) :

1. Appuyez sur **1 Copy words** (copier les mots). Les mots vont dans le presse-papiers, pour les coller de nouveau quand vous essayez une autre voix.
2. Appuyez sur **2 Open voice site**. Un site web gratuit de synthèse vocale s'ouvre. Cliquez dans sa grande zone de texte et collez (Ctrl+V, ou ⌘+V sur un Mac). Choisissez une voix dans sa liste (comme US English / Joanna), appuyez sur **Read** pour l'écouter, puis sur **Download as MP3**. Pas la voix voulue ? Choisissez-en une autre et collez de nouveau.
3. Appuyez sur **3 Put the file here**. Vos fichiers s'ouvrent, le plus souvent sur Téléchargements : choisissez le MP3 que vous venez de télécharger. Dans Add Audio File vous pouvez en choisir plusieurs à la fois (maintenez Ctrl, ou ⌘ sur un Mac) quand vous avez essayé plusieurs voix : chacun a **▶** pour l'écouter, et **Use this one** copie seulement celui-là. Skynet le copie dans `media/Audio/Hops`. Sur l'onglet Drops il prend le nom de l'alerte ; dans Add Audio File il prend le nom de **Save as** (changez-le si vous voulez) et il est choisi dans Audio File.

Un navigateur ne peut pas ouvrir votre dossier Téléchargements ni y déplacer un fichier tout seul : vous choisissez le fichier, et Skynet le copie. Celui de Téléchargements y reste : supprimez-le si vous voulez. Skynet ne va pas non plus chercher la voix tout seul sur le site web : les sites de voix gratuits ne laissent pas entrer les programmes, cela se fait donc à la main.

## Valeurs par défaut de la recette {#recipe-defaults}

Dans **☰ Menu > Default** :

- **Water Profile** et **Water to grain ratio** : ce avec quoi commence une nouvelle recette. Chacun peut être changé dans la recette. Le Boil time vient du Boil Profile, la Grain temperature est 72 °F pour la planification, et le **Strike offset** appartient à l'équipement du Tab **Brew on** ([Profils d'équipement](28-schemas-and-equipment-profiles)).
- **How amounts show** (comment s'affichent les quantités) : grains (lb, kg, oz, g), houblons (oz, g), volumes (gal, L, qt), températures (°F, °C), eau/grain (qt/lb, L/kg) et éléments divers (comme la recette les donne, métrique, ou US).

Dans **☰ Menu > Default settings** :

- **Hop alerts** : les minutes d'avertissement avant chaque ajout, à quel point deux alertes doivent être proches pour n'en faire qu'une, un son avant chaque alerte, les dire à voix haute, et quelle voix du navigateur.

## Dans un Process {#in-a-process}

```
import_recipe "Recipes/Zombie Dust.bsmx"
import_recipe "Recipes/All My Recipes.bsmx", "Zombie Dust"
start_hop_alerts
start_hop_alerts "Boil_Timer"
start_hop_alerts "Boil_Timer", 1
stop_hop_alerts
hop_alert "Pre Boil"
hop_alert "Hop Stand High"
hop_alert "Fermenter"
```

- `import_recipe` lit un fichier .bsmx ou .xml sur le Brain (un chemin dans le dossier du Brain ou dans un dossier media) et en fait la recette. Un second texte choisit une recette dans un fichier qui en a beaucoup.
- `start_hop_alerts` démarre les alertes de houblonnage sur l'horloge de Skynet à partir de maintenant ; avec un nom de minuterie, il suit plutôt cette minuterie. Un nombre après la minuterie dit combien de secondes de minuterie font une minute d'ébullition : 60 (temps réel) au départ ; 1 quand un interrupteur Testing fait passer chaque minute en une seconde.
- `stop_hop_alerts` les arrête.
- `hop_alert` envoie une des alertes d'avant ou d'après l'ébullition (voir **Avant et après l'ébullition**) : `"Pre Boil"`, `"Mash"`, `"1st Wort"`, `"Hop Stand High"`, `"Hop Stand Middle"`, `"Hop Stand Low"` ou `"Fermenter"`. Sans recette, ou sans ces houblons, rien n'est envoyé et le Process continue.
