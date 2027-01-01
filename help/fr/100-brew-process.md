# Processus de brassage {#brew-process}

Le **Standard Skynet Brew Process** (processus de brassage Skynet standard) guide un brasseur pendant toute une journée de brassage, étape par étape, sans écrire de code. Appuyez sur **☰ Menu** et choisissez **Brew Process**.

Une journée de brassage est une liste de **grandes étapes** toutes faites, faites dans cet ordre. La liste peut s'allonger ou raccourcir dans les prochaines versions de Skynet.

| # | Grande étape | Ce qu'elle fait |
|---|---|---|
| 1 | **PreBrew** | Charger ou vérifier la recette, toutes les pompes à l'arrêt et chaque vanne fermée, faire le tour de la brasserie, verrouiller l'Equipment Profile. La même dans chaque Schema. |
| 2 | **Heat Strike** | Remplir le Hot Liquor Tank (la bouilloire sur une 2 cuves, la cuve sur une 1 cuve) et chauffer l'eau d'empâtage à la température d'empâtage de la recette. |
| 3 | **Strike** | L'eau d'empâtage dans la cuve d'empâtage, puis le grain (empâtage). |
| 4 | **Mash** | Chaque palier d'empâtage de la recette (monter à sa température, puis sa durée), le mash out et le rinçage. |
| 5 | **Boil** | Monter à l'ébullition, puis la minuterie Boil tourne pendant la durée d'ébullition de la recette. Les alertes de houblonnage de la recette tournent sur la minuterie Boil. |
| 6 | **Whirlpool and Chill** | Lancer le whirlpool, refroidir pendant qu'il tourne (avec un hop stand quand la recette a des houblons Whirlpool), puis laisser le trub se déposer. **Sautée au départ.** |
| 7 | **Chill** | Refroidir le moût à la température d'ensemencement (avec un hop stand quand la recette a des houblons Whirlpool, voir plus bas). |
| 8 | **Transfer to Fermentor** | Mettre le moût dans le fermenteur, mesurer la densité, aérer, ensemencer la levure et poser le barboteur. Puis le programme de fermentation du fermenteur démarre. |
| 9 | **Clean** | Rincer, nettoyer et rincer la brasserie, puis ouvrir les vannes et les vidanges pour sécher. La dernière étape du Hot Side. |

Il n'y a pas d'étape Ferment. La fermentation peut durer des semaines : chaque fermenteur suit donc son propre programme de fermentation, seul, et vous pouvez brasser de nouveau pendant ce temps (voir plus bas).

**Chaque Recipe Level, un seul Process :** Heat Strike, Strike, Mash, Boil et les étapes de refroidissement lisent la recette et prennent le chemin qui lui va, donc un brasseur peut passer d'un kit au All Grain avec le même Brew Process :

| Recette | Heat Strike | Strike | Mash | Boil et refroidissement |
|---|---|---|---|---|
| **No Boil** coché sur la recette (un kit No Boil, un hydromel, une Ginger Beer, une Root Beer, n'importe quelle recette) | L'étape Sanitize : l'eau choisie sur la recette (bouillie le temps indiqué puis refroidie, ou RO, en bouteille, bouillie à l'avance, du robinet avec un comprimé de Campden puis bouillie, ou vos propres mots) | Incorporer le kit (ou le miel) en remuant | Passée | Passées |
| **1 Can Kit** et **2 Extract** | Préchauffer l'eau dans la bouilloire (environ 70 °C / 158 °F) | Chauffe coupée, incorporer l'extrait en remuant | Passée | Comme d'habitude |
| **3 Partial Grain** | Chauffer l'eau d'infusion à la température du premier palier | Le sac de grain dans l'eau pour infuser | Infuser pendant la durée du premier palier, sortir le grain, puis incorporer l'extrait | Comme d'habitude |
| **4 All Grain** | Comme d'habitude | Comme d'habitude | Comme d'habitude | Comme d'habitude |

PreBrew, Transfer to Fermentor et Clean sont les mêmes pour chaque niveau.

**Un Brew Day No Boil, étape par étape :** l'eau est chauffée à la température de mélange (le Heat to du Recipe Interview, sinon 140 °F / 60 °C), car le malt se mélange beaucoup mieux dans une eau plus chaude ; pendant ce temps, mettez une boîte ou un bidon de malt liquide dans l'eau chaude du robinet pour l'assouplir (l'extrait de malt sec attend simplement). Incorporez le kit et le sucre de la recette, puis vos propres Recipe Steps. Le mélange refroidit à 130 °F (55 °C) avant d'aller dans le fermenteur, sauf si de l'eau est déjà dans le fermenteur. Complétez ensuite le fermenteur avec le reste de l'eau désinfectée, secouez pour aérer à la température d'ensemencement, lavez-vous les mains, ouvrez le sachet de levure avec des ciseaux désinfectés, et remplissez le barboteur désinfecté d'eau désinfectée ou de vodka.

**Whirlpool and Chill** et **Chill** font le même travail, donc une journée de brassage utilise l'une des deux. Pour faire un whirlpool, choisissez **Skynet_Whirlpool_and_Chill** pour Whirlpool and Chill et **(skip this step)** pour Chill.

**Les Hop Stands (les deux étapes de refroidissement) :** quand la recette a des houblons Whirlpool (d'arôme), le refroidissement s'arrête à chacun des trois **Hop Stands** qui a des houblons, du plus haut au plus bas : **High**, **Middle** et **Low**. À chacun il coupe l'eau de refroidissement, vous fait ajouter les houblons de ce stand et tient pendant sa durée, puis rouvre l'eau de refroidissement. Ensuite il refroidit jusqu'à la température d'ensemencement. Chaque houblon Whirlpool choisit son stand sur l'onglet Hops de la recette, avec la température et la durée du stand (pas de valeurs par défaut : la recette, ou son Boil Profile). Un stand sans température ou sans durée n'est pas un arrêt. Voir [Les trois Hop Stands](35-mash-and-boil-profiles#the-three-hop-stands).

**Hop Infuser :** un houblon Whirlpool marqué **Hop Rocket** dans l'onglet Hops de la recette va dans le Hop Infuser au lieu de la bouilloire. Le refroidissement ouvre la **vanne du Hop Infuser** (ou vous demande de mettre l'infuseur dans le circuit), fait passer le moût dedans, et le sort du circuit quand le refroidissement est fini.

Toute étape peut être réglée sur **(skip this step)** (sauter cette étape) dans sa liste. Une étape sautée est grisée et ne fait pas de Process.

Chaque grande étape a ses propres **petites étapes** (les lignes `step "..."` que vous voyez sur l'écran Processes pendant qu'elle tourne, comme **House cleaning: pumps off, valves closed**).

**Recipe Steps :** une recette peut ajouter ses propres étapes en plus à n'importe quelle grande étape, à son début ou à sa fin, ou avec des minutes qui restent dans l'ébullition (☰ Menu > Recipe > Recipe Steps, ou la dernière page de la Recipe Interview ). Chaque Skynet Process Template a une ligne `recipe_steps` à son début et à sa fin qui les montre, une à la fois, dans l'Alarm **Brew Day** (toute Alarm avec **Shows the Process alarms** sur On) ; touchez-la pour l'éteindre quand chacune est faite. S'il n'y en a pas, rien ne se montre. Les étapes standard ne changent jamais.

## Process Templates

Chaque grande étape utilise un **Process Template** :

- Les **Skynet Process Templates** viennent avec Skynet (`Skynet_PreBrew`, `Skynet_Mash` ...). Personne ne peut les changer ni les supprimer.
- Les **User Process Templates** sont les vôtres. Choisissez **➕ Add new User Process Template…** dans la liste d'une étape : il commence comme une copie du Template choisi maintenant, et vous changez la copie. **✏ Edit** en change un plus tard, **🗑 Delete** le retire (l'étape revient à celui de Skynet).

**👁 View** montre n'importe quel Template.

Certaines étapes ont un Template Skynet pour chaque sorte de brasserie : `Skynet_Heat_Strike_1_Vessel`, `Skynet_Strike_1_Vessel` et `Skynet_Mash_1_Vessel` pour une cuve avec un panier à grain, ceux en `_2_Vessel` pour une bouilloire et une cuve d'empâtage, et les Skynet simples pour 3 cuves. Un nouveau Schema à partir d'un Template Skynet choisit les bons (aide 157).

## Quel Device fait chaque travail {#which-device-does-each-job}

Sous les étapes, le panel ne demande que les travaux qu'utilisent les Templates choisis : le chauffage et la sonde du Hot Liquor Tank, le chauffage, la sonde, la pompe et la minuterie d'empâtage, le chauffage, la sonde et la minuterie d'ébullition, la pompe du whirlpool, la pompe du refroidisseur, l'eau de refroidissement et la sonde du moût, la vanne du Hop Infuser, la pompe vers le fermenteur, la commande et la sonde du fermenteur, et la pompe de nettoyage. Chaque liste ne contient que les Devices et Widgets qui conviennent (une liste de sondes ne montre que des sondes de température, une liste de pompes que des pompes).

**🎯 Click it on the Tab** (cliquez dessus sur le Tab) à côté d'un travail va au Tab, éclaire les éléments qui conviennent à ce travail et grise le reste : cliquez sur celui qui fait le travail, et vous revenez ici avec lui choisi (appuyez sur **💾 Save** pour le garder). **Cancel** ou **Échap** ne change rien. La liste est la solution de secours.

Laissez un travail sur **(none: Skynet asks you to do it by hand)** (aucun : Skynet vous demande de le faire à la main) et la journée de brassage affiche à la place une fenêtre pour lui, par exemple « Turn the Hot Liquor Tank heat on and set it to 163.2°F. Press Done when it is on. » (Allumez le chauffage du Hot Liquor Tank et réglez-le à 163.2 °F. Appuyez sur Done quand il est allumé.)

## Construire et démarrer {#build-and-start}

1. Choisissez les Templates et les Devices, puis appuyez sur **💾 Save**.
2. Appuyez sur **🔨 Build the Brew Day** (Admins). Il fait un Flow Process pour chaque étape utilisée, numéroté dans l'ordre de ces étapes : **Brew_1_PreBrew**, **Brew_2_Heat_Strike** ... **Brew_8_Clean**. Chacun démarre le suivant quand il se termine. Construire à nouveau les remplace, et les anciens sont gardés en `.bak`. Un Process Brew_ que la nouvelle liste n'a plus (une étape que vous avez sautée, ou une dont le numéro a bougé) va à la corbeille. Reconstruisez après avoir changé un choix ou un Template. Quand le Schema n'en a pas encore, il met aussi une Alarm **Hop Alerts** (les alertes houblon s'y affichent), une Alarm **Brew Day** (les lignes `ask` et les Recipe Steps s'y affichent) et un bouton **Override** qui ne s'affiche que pendant qu'un Process attend, sur le Tab du Brew Day, pour que rien le jour du brassage n'ait besoin d'une fenêtre. Voir [Bouton Override](96-override-button) et [Onglet Recipe](99-recipe-tab).
3. Appuyez sur **▶ Start Brew Day** (operators et Admins), ou démarrez **Brew_1_PreBrew** sur l'écran Processes.

Une nouvelle recette n'a pas besoin d'une nouvelle construction : les Processes lisent la recette quand ils tournent.

## Valeurs de la recette {#recipe-values}

Les Templates lisent la recette par des noms qui commencent par **`skn_rcp_`**. Ils sont en lecture seule dans un Process (changez-les dans la recette). En coulisse, un Process travaille en métrique : une température est en °C, un volume en litres et un poids en kilogrammes, quel que soit Units : `{{HLT_Heater}}.setpoint = skn_rcp_Strike_Temp` est juste en US aussi. Dans un message (un texte joint avec `+` dans un `ask`, `print` ou `show`, ou un `print` de la valeur seule), le nombre s'affiche dans vos Units (☰ Menu > Settings > Units) : `"Heat to " + skn_rcp_Strike_Temp + skn_rcp_Temp_Units` donne **Heat to 165.2°F** en US. Un nombre ajouté dans une formule est en °C (`skn_rcp_Boil_Start_Temp + 5` est 5 °C plus chaud). Les ingrédients de la recette dans leur propre unité (les oz ou g d'un houblon, l'Irish Moss ou le Yeast Nutrient en grammes, les Packs d'une levure) ne sont jamais convertis : ils sont seulement à lire.

| Nom | Ce que c'est |
|---|---|
| `skn_rcp_Loaded` | true quand une recette est chargée |
| `skn_rcp_Name`, `skn_rcp_Yeast_Name` | la recette et sa levure |
| `skn_rcp_Batch_Volume`, `skn_rcp_Boil_Volume` | dans le fermenteur, et au début de l'ébullition |
| `skn_rcp_Total_Grain_Weight` | tout le grain ensemble |
| `skn_rcp_Strike_Temp`, `skn_rcp_Strike_Volume` | l'eau d'empâtage |
| `skn_rcp_Mash_Steps` | combien de paliers d'empâtage |
| `skn_rcp_Mash_Step_1_Name`, `_Temp`, `_Time` | chaque palier d'empâtage (1, 2, 3 ... ; Time est en hh:mm:ss) |
| `skn_rcp_Mash_Out_Temp`, `skn_rcp_Sparge_Temp` | mash out (0 = aucun) et eau de rinçage |
| `skn_rcp_Boil_Time`, `skn_rcp_Boil_Start_Temp` | l'ébullition (hh:mm:ss), et la température où elle compte comme bouillante |
| `skn_rcp_Whirlpool_Minutes` | combien de temps tourne le whirlpool (0 = aucun) |
| `skn_rcp_Hop_Stand` | true quand il y a des houblons Whirlpool dans un Hop Stand qui a sa température et sa durée |
| `skn_rcp_Hop_Stand_High`, `skn_rcp_Hop_Stand_High_Temp`, `skn_rcp_Hop_Stand_High_Minutes` (et `_Middle_`, `_Low_`) | true quand ce Hop Stand a des houblons Whirlpool ; où le refroidissement s'arrête pour eux et combien de temps il tient |
| `skn_rcp_Hop_Infuser` | true quand un houblon Whirlpool passe par le Hop Infuser (Hop Rocket) |
| `skn_rcp_Mash_Hops`, `skn_rcp_First_Wort_Hops`, `skn_rcp_Whirlpool_Hops`, `skn_rcp_Dry_Hops` | ces houblons en une ligne de texte pour un message, par exemple "1 oz Cascade, 0.5 oz Citra" (vide s'il n'y en a pas). Chaque houblon garde sa propre unité. Les houblons d'ébullition ont les alertes de houblonnage de Skynet (`start_hop_alerts`) |
| `skn_rcp_Ferment_Temp` | température de fermentation et d'ensemencement |
| `skn_rcp_Temp_Units`, `skn_rcp_Volume_Units`, `skn_rcp_Weight_Units` | °F ou °C, gal ou L, lb ou kg : les mots de vos Units, pour les messages |

Tant qu'aucune recette n'est chargée, les valeurs viennent du Tab **☰ Menu > Default** : son Mash Profile et son Boil Profile. La température d'empâtage est calculée à partir du premier palier (rapport eau/grain 1.5 qt/lb ou 3.1 L/kg, grain à 68 °F ou 20 °C). PreBrew demande toujours d'abord une recette.

## Aucune recette trouvée {#no-recipe-found}

Un jour de brassage, il y a TOUJOURS une recette, de la plus simple à la plus complexe. Même un kit d'extrait en boîte a quelques détails à régler.

PreBrew commence donc par `ask_recipe`. Avec une recette chargée, il continue tout de suite. Sans recette, la fenêtre **No Recipe Found** s'affiche sur chaque écran. Choisissez dans sa liste, puis **Open ▶** :

- **Saved Recipe** : choisissez-la dans la bibliothèque de recettes. Elle s'ouvre tout de suite et le jour de brassage continue.
- **No Boil Kit** (une recette de niveau 1 avec No Boil coché), **Extract Can Kit**, **Extract Partial Grain and Hops**, **BIAB (Brew in a Bag)**, **All In One Brewer**, **All Grain** ou **All Grain (own Grain Mill)** : une NOUVELLE recette à ce niveau s'ouvre sur le Tab Recipe. Remplissez-la (ou importez-y un fichier de recette avec IMPORT) et appuyez sur **Save**. Une barre en haut indique que le jour de brassage attend ; dès que la recette est enregistrée, il continue.

La liste commence sur votre **Brewer Type** (☰ Menu > Default settings). Vous pouvez préparer la recette bien avant le jour de brassage dans ☰ Menu > Recipe, et l'enregistrer dans la bibliothèque de recettes pour la réutiliser.

## Nouvelle journée de brassage {#new-brew-day}

Pour brasser à nouveau depuis le début, appuyez sur **New Brew Day** sur le Tab Brew House (à côté de **Start Brew Day** et **Stop (all off)**). Cela marche à tout moment, même au milieu d'une journée de brassage.

La fenêtre **New Brew Day** commence sur **Keep:** et le nom de la recette ouverte. Choisissez-la pour brasser à nouveau cette recette, ou choisissez **Saved Recipe** ou une NOUVELLE recette, les mêmes choix que No Recipe Found. Puis **Open ▶**.

Ensuite la journée de brassage en cours s'arrête, tout s'éteint (pompes, vannes, chauffes), les minuteries, les alarmes et les alertes houblon sont effacées, ainsi que les nombres du Tab Reporting (ils sont allés à la base de données à leur étape). La journée de brassage recommence à l'étape 1 avec cette recette.

**✕** (ou un clic de plus sur **New Brew Day**) la ferme : pas de nouvelle journée de brassage, rien ne change, la journée de brassage continue.

Elle ne change jamais la recette, le Schema ni vos réglages. C'est le Process d'exemple **BrewDay_New**, vous pouvez donc le modifier.

Un Schema que vous avez déjà, avec un bouton **Start Brew Day**, reçoit **New Brew Day** tout seul, une fois, quand Skynet démarre ou quand le Schema est chargé : le bouton se place à côté de **Stop (all off)** (déplacez-le sur le Build Tab si vous voulez), et **BrewDay_New** est fait à partir de votre propre **BrewDay_Stop**. Si vous supprimez le bouton, il n'est pas remis.

L'écran Brew Process montre chaque valeur telle qu'elle est maintenant.

## Testing : Restart Step et Restart Process {#testing-restart-step-and-restart-process}

Quand l'interrupteur **Testing** du Tab est sur On et qu'un Process tourne, une barre en bas de l'écran a deux boutons :

- **↻ Restart Step** : le Process en cours repart au début de l'étape où il est (par exemple Mash Step 1), avec les valeurs qu'il a maintenant.
- **↻ Restart Process** : le Process en cours s'arrête et repart de sa première ligne.

La barre nomme le Process, son étape et la ligne où commence la Section de cette étape, par exemple **BrewDay_Flow: Fill_HLT (line 67)**. Elle part quand l'interrupteur Testing est sur Off.

Une Section est une ligne avec un nom entre crochets, comme `[Fill_HLT]`. `goto "Fill_HLT"` y va, et **Go To** dans le Process Editor la trouve. Les étapes du Brew Day ont des noms simples (Check_Recipe, Fill_HLT, Hot_Break, Transfer_To_Fermenter ...). Un Brew Day que vous avez déjà reçoit ces noms une fois, sauf si vous avez renommé une Section vous-même.

## Le panneau des étapes du Brew House {#the-brew-house-step-panel}

Sur le Tab **Brew House** de l'exemple 3 Vessel, le côté gauche suit la journée de brassage de haut en bas :

- **Step text** (wgt_TXT_Step~Text~Top_BH) : ce qu'il faut faire maintenant, dans une grande case.
- **Next** (wgt_TXT_Step~Next_BH) : la question sur une barre verte, par exemple **Grain Added?**, avec le voyant rond **Advance** à côté. Touchez le voyant quand c'est fait.
- **Name of Brew** (wgt_TXT_Brew_BH) : le nom de la recette, mis quand le Brew Day démarre.
- **Step text bottom** (wgt_TXT_Step~Text~BTM_BH) : d'autres instructions en dessous. Son Visible est sur Off pendant que le Step timer tourne, jusqu'à ce qu'un Process l'affiche (`wgt_TXT_Step~Text~BTM_BH.visible = true`).
- Le **Step timer** (son titre dit ce que fait le brassage, par exemple **Filling the HLT**), la rangée **Start Brew Day**, **Stop (all off)**, **New Brew Day** et **Testing**, puis le minuteur **Brew day**.

Comment il montre quoi faire :

- La plupart du temps, le Step text est blanc sur noir.
- Quand le Brew Day attend sur un minuteur, ou remplit ou transfère au temps, le Step text devient bleu et dit ce qu'il attend, par exemple **Waiting on Mashing Step 1. Click Override to advance early.** Le bouton bleu **Override** apparaît sous le Step timer. Quand l'attente est finie, le Step text reprend ses couleurs et ses mots. Une attente sur une température a le même aspect, avec **Advance without waiting**.
- La barre Next est **verte** avec un voyant vert quand vous pouvez prendre votre temps, **rouge** avec un voyant rouge quand il faut le faire assez vite (par exemple **Hot Break?**), et **bleue** sans voyant pendant qu'elle attend sur un minuteur.
- Le Step timer ne s'affiche que pendant qu'il tourne.

Tout cela, ce sont des lignes du Process **BrewDay_Flow** (`.backcolor`, `.forecolor`, `.visible`), vous pouvez donc tout changer. Un Lighted Button en Lamp only prend la couleur de sa Fore color : `wgt_SW_Advance_BH.forecolor = "Green"`.

Les alarmes et les éléments pour l'eau sont sur le côté droit du Tab.

### Le panneau des étapes d'une brasserie faite par le Setup Interview {#the-step-panel-on-a-brewery-the-setup-interview-built}

Une brasserie faite par le Setup Interview (tout Brewer Type : One Pot, Two Pot, Three Pot, Multi Pot, All in One ou BIAB) reçoit le même panneau à gauche de son Brew House quand **🔨 Build the Brew Day** s'exécute et que ce Tab n'en a pas encore. Si quelque chose est déjà à gauche, le panneau va en dessous, donc rien n'est caché.

- **Start Brew Day** lance **Brew_Day_Start** : il démarre le minuteur **Brew day** et le premier Process du Brew Day, et reste actif jusqu'à la fin du dernier.
- **Stop (all off)** lance **Brew_Day_Stop** : le Brew Day s'arrête, et les pompes, chauffages, vannes, alertes houblon, minuteurs et Alarms s'éteignent.
- **New Brew Day** lance **Brew_Day_New** : il demande de garder cette Recipe ou d'en choisir une autre, éteint tout, puis recommence à l'étape 1.
- La barre **Next** montre l'étape du Brew Day en cours (par exemple **Step 5 of 8: Boil**), le **Step text** montre le nom de chaque étape, et **Name of Brew** montre le nom de la Recipe une fois vérifiée.
- Le **Step timer** sert de minuteur du Mash et du Boil quand aucun minuteur n'est choisi pour ces travaux, donc les alertes houblon le suivent.
- Les Alarms vont sur le côté droit du Tab, et l'**Override** bleu sous le Step timer.

Rien n'y attend une sonde, donc une brasserie où Skynet ne contrôle rien fonctionne de la même façon, avec une fenêtre pour chaque chose à faire à la main. Skynet refait les trois Process à chaque construction du Brew Day. Si vous en changez un et retirez sa ligne « Made by Skynet for the Brew Day panel », le vôtre est gardé.

Un Schema que vous avez déjà reçoit les nouveaux noms une fois, quand Skynet démarre ou quand le Schema est chargé, et chaque Process les suit. Si son Brew House est encore disposé comme Skynet l'a livré, il reçoit aussi la nouvelle disposition et les deux nouvelles cases de texte ; ce que vous avez déplacé reste où vous l'avez mis. Les Process du Brew Day que vous n'avez jamais changés reçoivent les nouveaux ; ceux que vous avez changés restent tels quels.

## Les étapes standard du jour de brassage {#the-standard-brew-day-steps}

Le jour de brassage de l'échantillon 3 Vessel suit les étapes standard :

1. **Check Recipe** : un jour de brassage a toujours une recette.
2. **Set Waters** et **Fill HLT** : l'eau d'empâtage et l'eau de rinçage. Avec une eau cible qui n'est pas Tap Water, l'eau est préparée à Set Waters et le remplissage à l'eau du robinet est sauté.
3. **Heat Strike Start** : une fenêtre demande quand chauffer l'eau d'empâtage. Appuyez sur **Done** pour chauffer maintenant, ou tapez une heure (sur 24 heures, 05:30:00 pour 5 h 30) pour remplir la veille et chauffer le matin. Le texte de l'étape devient bleu pendant l'attente ; **Override** lance la chauffe tout de suite. Seule une chauffe électrique peut attendre ainsi.
4. **Start Brew Day** : touchez la lampe quand vous êtes là et prêt à brasser. La minuterie **Brew day** démarre ici.
5. **Heat Strike Water** : elle continue tout de suite si l'eau est déjà chaude.
6. L'eau d'empâtage dans la cuve d'empâtage, **Add Grain**, **Vorlauf**, puis les paliers. Le HLT reste à la température d'empâtage jusqu'à ce que le grain soit dedans (il faut parfois plus d'eau), puis chauffe l'eau de rinçage pendant l'empâtage.
7. Les jus, le rinçage et l'ébullition. 45 minutes avant la fin de l'ébullition arrive le rappel Sanitize (voir Brew Day Reminders dans l'aide de l'onglet Recipe), et environ 15 minutes avant la fin il dit de désinfecter le refroidisseur et d'avoir le fermenteur désinfecté prêt.
8. Whirlpool et refroidissement, le transfert au fermenteur, la densité initiale, l'aération, la levure, puis **Airlock** (un barboteur ou un tube de débordement).
9. **Clean** et **Rinse** : la dernière étape du Hot Side.

**Extrait et Partial Grain** (niveaux de recette 1 à 3) sautent l'empâtage, les jus et le rinçage. L'eau d'ébullition va directement dans la bouilloire, vous touchez la lampe pour lancer la minuterie **Brew day**, et un **Partial Grain** fait infuser son grain dans un sac à la température du premier palier, pour sa durée (un extrait simple saute l'infusion). Puis la bouilloire chauffe près de l'ébullition, la chauffe s'arrête pendant que vous incorporez l'extrait, et l'ébullition continue comme toujours.

**Tout-en-un** (les échantillons Brewzilla 3, BrewZilla Gen 4, All in One et DigiBoil BIAB, un seul Jour de Brassage pour chaque marque : ses mots, ses interrupteurs, sa pompe, ses sorties et son porte-grain viennent des réglages de la cuve) : pas de transfert de l'eau d'empâtage ni du moût, et pas de second Vorlauf car la pompe fait recirculer la maische. Remplissez-le avec toute l'eau et mélangez, puis versez tout sauf l'eau d'empâtage dans la casserole où vous chauffez l'eau de rinçage : l'eau de rinçage d'un tout-en-un est toujours chauffée ailleurs. Une fois l'empâtage commencé, il vous demande de lancer la chauffe de cette eau. Puis viennent Airlock et Clean, comme sur le 3 Vessel.

### Sans rinçage (No Sparge) {#no-sparge}

Quand le **Sparge Type** de la Recette est **No sparge**, toute l'eau entre à l'empâtage, donc le jour de brassage saute le rinçage et le second soutirage. Tout le reste se passe comme avant.

- Sur les exemples à 3 cuves : le HLT est rempli de l'eau d'empâtage seulement (et de l'eau de poussée du Manifold), son chauffage s'arrête dès que l'eau d'empâtage est dans la cuve d'empâtage, et le premier soutirage passe directement à l'ébullition.
- Sur les exemples All in One : aucune eau de rinçage n'est chauffée, et le grain est seulement levé et égoutté.
- Si la cuve d'ébullition n'atteint pas le PreBoil Volume, complétez avec de l'eau. L'onglet Recette dit combien (voir **No Sparge Fill** dans l'aide de l'onglet Recette).

### Pousser le Manifold (Push the Manifold) {#push-the-manifold}

Après le dernier soutirage, un peu d'eau du HLT pousse le moût resté dans le Manifold vers la Boil Kettle. Cela se fait avec chaque Sparge Type. La quantité d'eau est **Manifold Push Water** dans Default settings (1 L, environ 0,26 gal, au départ ; 0 = pas de poussée), et le HLT en est rempli aussi.

Elle passe par la ligne du Transfer Profile nommée **Push the Manifold**. Sur un Manifold 3 cuves 2 pompes, cette ligne envoie l'eau du HLT par la pompe où le moût est passé, donc la pompe et ses tuyaux sont vidés aussi. Les Manifolds Pre-Made à 3 cuves de Skynet reçoivent cette ligne et son Manifold Set d'eux-mêmes. Sans cette ligne, le Template Mash vous demande de le faire à la main.

Un Manifold 2 cuves n'a pas de HLT, donc son Manifold Pre-Made a trois cases optionnelles, et vous pouvez en cocher n'importe lesquelles : **Tap Water avant la pompe** (la Tap Water entre au bout du tuyau de moût et la pompe la pousse vers la Boil Kettle), **Eau chaude d'une autre cuve** (par exemple une DigiBoil pompée) et **Une vidange au point le plus bas** (le moût resté dans le tuyau coule dans un pichet). Avec plus d'une case cochée, le Brew Day demande laquelle utiliser, ou vous pouvez sauter la poussée. Un Manifold Pre-Made 3 cuves peut aussi avoir la vidange ; avec un HLT, c'est toujours le HLT qui pousse, et la vidange sert au nettoyage. Dans un Process, la poussée est la commande `push_manifold`.

### Low Oxygen {#low-oxygen}

**Low Oxygen** est une case sur une recette à empâtage (All Grain, BIAB et All in One ; jamais une recette Extract ou No Boil). Une nouvelle recette commence cochée si vous avez coché Low Oxygen dans le Setup Interview, et sur le Sparge Method choisi là. Le Brew Day ajoute alors des mots à ses propres étapes : le couvercle fermé et votre capteur d'oxygène (par exemple le métabisulfite de sodium) au strike, l'empâtage par le bas (underlet, l'eau de strike entre par le bas) ou en remuant doucement sous la surface, le bout du tuyau sous le moût pendant les soutirages, et une levée lente du sac, du panier ou du malt pipe. Rien d'autre ne change.

### Vos cuves par leur rôle {#your-vessels-by-their-job}

Un jour de brassage nomme chaque cuve par son rôle et un numéro, pour que les mêmes étapes conviennent à votre brasserie :

| Nom | Ce que c'est |
|---|---|
| `skn_HLT_1` | votre première cuve de General Type HLT (`skn_HLT_2` la deuxième ...) |
| `skn_Mash~Tun_1` | votre première cuve d'empâtage (Mash Tun) |
| `skn_Brew~Kettle_1` | votre première bouilloire (Brew Kettle) |
| `skn_All_In_One` | vrai quand une cuve est un tout-en-un. Un tout-en-un est les trois : `skn_HLT_1`, `skn_Mash~Tun_1` et `skn_Brew~Kettle_1` |

Chacun a :

| | |
|---|---|
| `.heat` | sa chauffe : Electric, Gas Integrated, Gas Electronic, Gas Pilot, Gas Hand Lit, Manual (il chauffe seul et vous le réglez à la main, comme un Brewzilla), ou None |
| `.control` | Skynet (sa chauffe est sur un port d'interface), Manual (vous le chauffez), ou None |
| `.label` | son Label sur l'onglet |
| `.temp` | la lecture de sa sonde, ou NULL s'il n'en a pas |
| `.setpoint`, `.heater` | règlent sa chauffe : `skn_HLT_1.setpoint = skn_rcp_Strike_Temp`, puis `skn_HLT_1.heater = on`. Si rien sur un port ne le chauffe, une fenêtre vous le demande, par son nom : « Set the temperature on your Grainfather to 152.1 °F. » Un Brewzilla ou un DigiBoil nomme ses propres boutons. |
| `.pump` | la pompe d'un tout-en-un, à la main |

Le jour de brassage 3 Vessel les utilise : avant d'allumer un brûleur à gaz, un brûleur **Hand Lit** vous demande d'avoir le briquet prêt et un **Pilot** vous demande de vérifier que la veilleuse est allumée. Sans sonde dans une cuve, une fenêtre vous demande de cliquer quand elle est à la température.

### Rinçage continu (Fly sparge) {#fly-sparge}

Quand le **Sparge Type** de la recette est **Fly**, le Brew Process Template **Mash** fait un rinçage continu au lieu d'un rinçage par lots. Choisissez les travaux que vous avez sur l'écran Brew Process :

| Travail | Ce que c'est |
|---|---|
| `Sparge_Pump` | la pompe ou la vanne qui laisse passer l'eau de rinçage du Hot Liquor Tank vers la cuve d'empâtage |
| `Sparge_Float` | le flotteur de la cuve d'empâtage : fermé quand l'eau au-dessus du grain est assez haute |
| `Wort_Pump` | la pompe qui envoie le moût vers la cuve d'ébullition |
| `Grant_Float` | le flotteur du Wort Grant : fermé quand il y a du moût dans le Grant |
| `Wort_Flow` | un débitmètre sur le moût qui va vers la cuve d'ébullition |
| `Sparge_Flow` | un débitmètre sur l'eau de rinçage qui entre dans la cuve d'empâtage |

- **Avec un flotteur :** l'eau de rinçage coule tant que le flotteur de la cuve d'empâtage n'est pas fermé et s'arrête quand il l'est. Avec un flotteur de Wort Grant, la pompe à moût ne tourne que s'il y a du moût dans le Grant, elle ne tourne donc jamais à sec.
- **À 2 pompes (sans flotteur) :** les deux pompes tournent ; réglez le débit avec les vannes manuelles pour que l'eau entre aussi vite que le moût sort.

Skynet vérifie toutes les 2 secondes. Appuyez sur **Override** quand la cuve d'ébullition a le volume d'ébullition de la recette ; les deux pompes sont alors arrêtées.

**Avec des débitmètres** (les alarmes s'affichent sur chaque Alarm dont **Shows the Process alarms** est activé ; le rinçage continue pendant qu'elles s'affichent) :

- **Allumer la cuve d'ébullition :** dès que le débitmètre du moût a compté le **Safe Element Volume** de la cuve (un quart du volume d'ébullition si elle n'en a pas), une Alarm dit d'allumer le chauffage de la cuve, ou le brûleur pour une cuve au gaz.
- **Débit faible :** après la première minute, un débit plus lent que la moitié de celui qui remplit le volume d'ébullition en une heure, pendant 6 secondes, allume une Alarm de débit faible. Elle s'en va toute seule quand le débit revient. L'eau de rinçage n'est vérifiée que pendant que sa pompe ou sa vanne est ouverte, et le moût que pendant que sa pompe tourne, donc un flotteur qui les arrête n'est pas un débit faible.
- **Arrêter la filtration :** quand le débitmètre du moût a compté le volume d'ébullition de la recette, Skynet arrête tout seul la pompe (ou la vanne) de rinçage et la pompe à moût, et une Alarm vous demande de fermer les vannes. Vous pouvez toujours appuyer sur **Override** pour arrêter plus tôt.

Sans débitmètre sur le moût, Skynet ne peut pas savoir combien il y a dans la cuve, donc l'Override est le seul arrêt, comme ci-dessus.

Le Brew Day de l'échantillon 3 Vessel fait toujours un rinçage par lots.

Les houblons viennent de la recette comme alertes de houblonnage, à part des étapes. Un jour de brassage que vous avez déjà, encore tel que Skynet l'a livré, reçoit ces étapes une fois, quand Skynet démarre ou que le Schema est chargé. Un que vous avez changé reste tel quel.

## Quel fermenteur, et son statut {#which-fermentor-and-its-status}

Chaque fermenteur (un récipient dont le Type est Fermentor) a un **Status**. Dans l'ordre : **Owned**, **Dirty**, **Clean**, **Sanitized**, **Ready**, **Filled**, **OG Sample**, **Oxygenated**, **Yeasted**, **Fermenting**, **Secondary**, **FG Sample**, **Lagering** ou **Conditioning**, **Serving** (un Unitank seulement), puis de nouveau **Dirty**. Chaque fermenteur commence **Dirty**. Une étape que votre brassin n'utilise pas est sautée.

- **Owned** est un fermenteur que vous avez mais que vous n'utilisez pas maintenant, par exemple un neuf dans votre équipement. Il n'est jamais proposé pour un brassin.
- **Ready** veut dire que tous les tuyaux et vannes sont vérifiés et que le désinfectant est vidé : il est prêt pour le moût. Le moût ne va que dans un fermenteur Ready.
- Vous n'avez rien à préparer pour cela. Skynet change le statut lui-même quand il le sait par le jour de brassage et le programme (de Filled en avant). **C'est vous qui mettez Clean, Sanitized et Ready** : Skynet ne les devine jamais.
- **Le bouton du statut :** sur l'onglet de fermentation, sous le programme de chaque fermenteur, Skynet met un bouton qui montre le fermenteur et son statut, par exemple **Fermentor 1: Dirty**. Cliquez dessus et choisissez le nouveau statut dans la liste, ou **Keep**. Si Skynet pense qu'il y a de la bière dedans et que vous choisissez Owned, Clean, Sanitized ou Ready, il demande d'abord **Is this fermentor empty?** Oui termine son programme. Ainsi, un statut mis par erreur peut toujours être corrigé.
- **Au PreBrew, juste après la recette**, Skynet demande **Which fermentor will this brew use?**, puis **Another fermentor?** jusqu'à ce que vous appuyiez sur **That is all** (un brassin peut remplir plus d'un fermenteur). Seuls les fermenteurs libres sont listés (pas Owned, sans bière dedans), chacun avec son statut. Si un fermenteur choisi est **Dirty**, un seul avertissement dit de le nettoyer avant la fin de l'ébullition. Ceux qui sont Clean ou Sanitized n'ont pas d'avertissement : vous pouvez désinfecter pendant que le moût bout.
- À la fin de l'ébullition, pendant que le moût tourne en whirlpool ou refroidit, le **Fermentor check** retient le Brew Day jusqu'à **Done**. **Fermentor Ready veut dire que le fermenteur est désinfecté et vide, avec toutes les vannes bien réglées et l'arrivée du moût en place** (le fermenteur est demandé à ce moment-là, pas de nouveau au transfert) : le fermenteur et son statut, propre et désinfecté avec le désinfectant vidé, ses vannes vérifiées et fermées et son couvercle en place, le tuyau branché et serré, et (seulement s'il a un contrôle de température) ses lignes de chauffage et de refroidissement branchées et la température à laquelle il démarre. Le moût ne va que dans un fermenteur Ready : un fermenteur Dirty dit de le nettoyer d'abord, puis de le désinfecter. Un fermenteur que vous avez déjà mis Ready n'a qu'une courte confirmation. Done met son statut à **Ready** : c'est vous qui le mettez, Skynet ne le suppose jamais.
- Juste avant l'envoi du moût, une courte **vérification** vient toujours : ses vannes de vidange et de sortie sont fermées, et le tuyau est branché, serré et va à ce fermenteur. Un fermenteur pas encore Ready à ce moment-là a la vérification complète. Seulement alors il devient **Filled**, pour qu'un autre brassin ne le propose jamais.
- **Un tuyau Quick Disconnect vers le fermenteur :** quand l'onglet du fermenteur en a un, chaque Fermentor check a une ligne de plus pour lui, par exemple **Hose_1 (Quick Disconnect hose) is connected to FV 1's fitting QD_1.**, **Hose_1 (Quick Disconnect hose) is inside the top of FV 1.** ou **Hose_1 is inside the top of FV 2: put it on FV 1's fitting QD_1.** Sur un raccord ou dans le haut, les deux sont en place. Déplacez le vrai tuyau et appuyez sur **Done** : Skynet déplace aussi son dessin (sur le raccord rapide du fermenteur s'il en a un, sinon dans son haut) et continue. Le transfert démarre ensuite sa pompe sans question de tuyau à lui.
- **Des alarmes pour les fermenteurs de ce brassin** (ceux choisis au PreBrew). Quand l'eau d'empâtage (ou l'eau d'un brassin Extract) commence à chauffer, chacun qui est **Dirty** a une alarme : nettoyez-le maintenant. 45 minutes avant la fin de l'ébullition, le rappel Sanitize les nomme, et chacun qui n'est pas encore Sanitized ou Ready a une alarme : désinfectez-le maintenant (un fermenteur Dirty dit de le nettoyer d'abord). Ces alarmes ne retiennent jamais le Brew Day. Votre appui sur l'une met son statut (**Clean**, ou **Sanitized**) : c'est vous qui le mettez, pas Skynet.
- Le fermenteur choisi reçoit sa propre copie du programme de fermentation de la recette (l'onglet **Ferment** de la recette), pour que le jour de brassage suivant puisse charger une autre recette sans le changer.
- Son statut suit le moût : **OG Sample** quand vous prenez la DI, **Oxygenated** une fois aéré, **Yeasted** à l'ensemencement. Ensuite le programme du fermenteur met **Fermenting**, **Secondary**, **Lagering** ou **Conditioning** pour chaque ligne. **FG Sample** vient avant la première ligne Lagering ou Conditioning, ou à la fin. Ensuite **Dirty** une fois mis en bouteilles, en fût ou (un Unitank) servi jusqu'au bout, et son contrôle de température s'éteint. En dernier vient **Clean** : le programme est terminé.
- Dans un Process : `Fermentor_1.status` le lit, `Fermentor_1.status = "Clean"` le change. `pick_fermentor` demande quel fermenteur, et `fermentor_status "OG Sample"` change le statut de celui choisi. `skn_Fermentor` est le fermenteur choisi. Un Schema sans fermenteur ne pose pas la question.

Un jour de brassage que vous avez déjà, encore tel que Skynet l'a livré, reçoit ces lignes une fois au démarrage de Skynet ou au chargement du Schema.

## Chaque fermenteur suit son propre programme {#each-fermentor-runs-its-own-schedule}

Chaque fermenteur a son propre Process, **Ferment_Fermentor_1** et ainsi de suite, fait par Skynet. Il tourne en même temps que les autres fermenteurs et que le jour de brassage suivant.

- **Il démarre** quand le barboteur est en place (`start_fermentor`). Le côté chaud passe au nettoyage ; le fermenteur tourne seul à partir de là.
- **Chaque ligne** de son programme met son statut, puis sa température sur le Fermentor Control du fermenteur, et l'allume. Un fermenteur sans Fermentor Control reçoit un rappel à la place : **Set Fermentor 1 to 66.2 °F for Primary**, une fois par ligne.
- **Selon l'horloge :** une ligne avec des jours (Days) finit quand ses jours sont écoulés, et la ligne suivante commence. Une ligne sans jours attend que vous appuyiez sur son **Override**. Override finit aussi une ligne plus tôt.
- **La FG** est demandée avant la première ligne Lagering ou Conditioning, ou après la dernière ligne.
- **Quand la dernière ligne finit**, la dernière température est gardée pendant que vous mettez en bouteilles ou en fût. Un Unitank (son image est celle de l'Unitank) est **Serving** à la place : vous servez depuis lui jusqu'à ce qu'il soit vide. Ensuite **Dirty** (son contrôle s'éteint), le nettoyage, et **Clean** : le programme est terminé.
- **Sur l'onglet de fermentation**, Skynet met trois choses pour vous, une fois : un affichage à côté de chaque fermenteur (la recette, le statut, la ligne en cours, les jours qui restent et la ligne suivante), un bouton **Override** en dessous qui ne fait avancer que ce fermenteur, et une Alarm **Fermentors** qui montre la FG, la mise en bouteilles, le nettoyage et les rappels. Si vous en supprimez une, elle n'est pas remise. Gardez l'Alarm Fermentors : sans Alarm qui montre les alarmes de Process, ces questions sont sautées.
- **Brasser de nouveau pendant qu'il tourne :** Brew Day Stop, New Brew Day, une nouvelle recette et le jour de brassage suivant n'y touchent pas. `all_heaters_off`, `all_pumps_off`, `close_all_valves` et `open_all_valves` ne touchent pas non plus un fermenteur qui contient de la bière : son Fermentor Control, le chauffage et le refroidissement qu'il commande, et le refroidisseur à glycol. Le journal du Process dit ce qui a été gardé. Emergency Off éteint toujours tout.
- **Ce qui entre à son jour :** le programme demande chaque Dry Hop, houblon Secondary et ajout au fermenteur de la recette (un Misc Primary ou Secondary, comme un nutriment pour levure ou un clarifiant, et les étapes de la recette sur Ferment), chacun sur l'alarme **Fermentors** avec **Done**. Un Dry Hop entre à son jour de l'entretien de recette ; sans jour, pour que ses jours finissent avec la dernière ligne de fermentation, avant une ligne Lagering ou Cold Crash. Quand ses jours sont passés, on vous demande de le retirer. Ils sont copiés quand le fermenteur est rempli, donc la recette suivante ne les change pas.
- **Repos diacétyle pour les lagers :** une recette dont la levure est de type **Lager** reçoit une ligne **Diacetyl Rest** après sa Primary, 2 jours à 18 °C (64,4 °F), quand sa Primary est sous 15 °C (59 °F). Une lager fermentée à 15 °C ou plus est demandée une fois au début de son programme : **Add a Diacetyl Rest** ou **No**. Un onglet Ferment que vous avez réglé vous-même reste tel quel.
- Un Process que vous avez changé n'est jamais remplacé.

## Coupures de courant, sauvegardes et l'horloge {#power-cuts-backups-and-the-clock}

Une fermentation dure des jours ou des semaines, donc une coupure de courant arrivera un jour. Skynet est fait pour ne pas perdre votre place.

- **Deux petites sauvegardes.** Toutes les 5 minutes, le Brain écrit un petit fichier avec le programme, le statut et la date et l'heure de chaque fermenteur, en alternant entre deux fichiers (**ferment_backup_1.json** et **ferment_backup_2.json** dans le dossier data). Si le courant coupe pendant l'écriture de l'un, l'autre est toujours entier. Chaque fichier a un nombre de contrôle, donc un fichier coupé n'est jamais utilisé.
- **Quand le courant revient**, les programmes qui tournaient redémarrent tout seuls. C'est la seule exception à « rien ne se rallume après un redémarrage » : le contrôle de température du fermenteur est rallumé à la ligne où il en est **maintenant**. Le temps où le Brain était éteint compte. S'il a été éteint 3 jours et qu'une ligne a fini pendant ce temps, il passe directement à la ligne suivante.
- **Un programme réglé à la main** (sans Fermentor Control) ne redemande pas une ligne que vous avez déjà réglée.

**L'horloge.** Tout ce qui précède se fie à l'horloge du Brain. Un Raspberry Pi n'a pas d'horloge à pile : il prend l'heure sur Internet au démarrage. Sans Internet (le routeur est en panne aussi), il démarre à peu près à l'heure où il a été éteint, donc les jours où il était éteint sont perdus.

- Au démarrage, le Brain compare son horloge avec la date et l'heure de la dernière sauvegarde. Une horloge qui indique **plus tôt** que la dernière sauvegarde, ou plus d'un an plus tard, est fausse. Alors chaque programme **attend où il en est**, et l'Alarm Fermentors vous demande de vérifier la date et l'heure. Rien n'avance avant que vous appuyiez sur Done. Pendant cette attente, chaque Fermentor est **tenu à la température de l'étape où il était** (la dernière enregistrée), pour que la bière ne reste pas sans contrôle. Si cette étape n'a pas été enregistrée, le Fermentor reste sur Off et le journal du Process le dit.
- **Use this computer's time.** Quand vous ouvrez Skynet sur un ordinateur ou un téléphone dont l'heure est à plus de 2 minutes de celle du Brain, et qu'un fermenteur contient de la bière, une fenêtre demande **Use this computer's time?** Choisissez-le, et les programmes suivent cette heure. Skynet garde l'écart pour lui ; il ne change jamais l'horloge de l'ordinateur. Choisissez **Keep the Brain's time** quand le Brain a raison.
- **Le routeur revient** le plus souvent en quelques minutes, et le Pi règle alors son horloge sur Internet tout seul. Si vous aviez choisi Use this computer's time avant, vérifiez l'heure encore une fois quand le routeur est revenu.
- Un Brain Windows ou Mac garde son heure avec son horloge à pile, donc ceci concerne surtout un Pi.

## Nouvelles commandes de Process {#new-process-commands}

| Commande | Ce qu'elle fait |
|---|---|
| `ask "Add the grain, then press Done"` | une **alarme de Process** : elle allume chaque Alarm avec **Shows the Process alarms** sur On (l'Alarm **Brew Day**), ses mots comme Text de l'Alarm, avec l'aspect, les images et le son de cette Alarm. Le Process attend qu'on touche l'Alarm pour l'éteindre (ou qu'on dise Done ou Alarm Off). Sans une telle Alarm sur un Tab, pour l'instant elle est sautée : pas de fenêtre, pas d'attente, et la console du Process garde ses mots. Les codes de texte marchent (`\b`, `\n` ...). |
| `ask "Set the Run Time (hh:mm:ss)" wgt_TM_Set~Timer_BH` | la même fenêtre avec une **case pour la réponse**, remplie avec ce que le gGlobal, le Value Widget, le Time Widget ou le DateTime Widget contient maintenant ; **✔ Done** y met la réponse (un temps en hh:mm:ss, un nombre ou des mots), puis le Process continue. Il a **les deux** : l'Alarm **Brew Day** s'allume aussi (« Answer it in the pop-up. »), et répondre l'éteint. |
| `ask_Tab "Set the manifold, then click Done when ready"` | la même demande avec **✔ Done**, en barre en haut au lieu d'une fenêtre, pour que l'onglet marche toujours pendant ce temps (vannes, pompes, Override ...). Edit layout attend le Done. Mettez `show "Brew House"` avant pour amener chaque écran sur l'onglet concerné. |
| `newSec vV_Seconds = wgt_TMR_Boil_BH` | crée la variable de Process **vV_Seconds** et y met les **secondes** d'un Timer, d'un Time Widget ou d'un temps écrit de n'importe quelle façon (`01:02:03`, `02:03` est mm:ss, `1h 30m`, `90 s`, `7:30 PM` ...). Pour la garder dans un gGlobal qui existe déjà : `gV_Seconds = vV_Seconds`. Pour l'afficher : `wgt_TM_Elapsed_BH = vV_Seconds` (un Time Widget montre 90 comme 00:01:30). |
| `close_all_valves` | ferme chaque vanne de la liste **Close all valves** (toujours les vannes d'eau du robinet), puis demande **Have you closed all Manual Valves?** et attend **✔ Done** |
| `open_all_valves` | ouvre chaque vanne de la liste **Open all valves** (jamais une vanne d'eau du robinet ; l'état dans lequel on laisse tout après le nettoyage), puis demande **Have you opened all Manual Valves?** et attend **✔ Done** |
| `all_pumps_off` | arrête chaque pompe |
| `ask_recipe` | sans recette chargée, la fenêtre **No Recipe Found** (ci-dessus) ; le Process attend qu'une recette soit ouverte, importée ou enregistrée. Avec une recette chargée, il continue tout de suite. |
| `pick_recipe` | la fenêtre **New Brew Day** (ci-dessus), même avec une recette chargée : **Keep** continue tout de suite ; une autre recette continue dès qu'elle est ouverte, importée ou enregistrée. Sans recette chargée, c'est **No Recipe Found**. |
| `ask_mode` | la première étape du Brew Day : en mode Simulation, une fenêtre bleue avec **🔌 Start in Real mode** (le panneau passe sur les vraies cartes et le Brew Day repart du début) ou **🧪 Stay in Simulation** ; sur les vraies cartes il continue tout de suite. |
| `wait_boil -1` | attend que la Boil Probe soit 1 degré (dans vos Units) sous la température d'ébullition du jour. Voir [Température d'ébullition](238-boil-temperature). |
| `start skn_Boil_Timer` | démarre le Skynet Boil Timer avec le temps d'ébullition de la Recipe ; les alertes houblon le suivent. Voir [Les Skynet Brew Timers](246-skynet-brew-timers). |
| `all_heaters_off` | arrête chaque chauffage : chaque Heating Element (quelle que soit sa méthode, pour que son PID ou son Hysteresis ne le rallume pas), tout ancien contrôle PID, Hysteresis, Duty Cycle ou Deadband, et chaque brûleur à gaz (sa Solenoid Gas Valve fermée, son allumeur arrêté). Les mêmes chauffages que l'Emergency Off. |
| `open_valve DigiBoil_Spigot` | ouvre une seule vanne. Une vanne manuelle (une Manual valve, un Widget Manual Valve, un robinet de DigiBoil ou de Brewzilla) affiche une fenêtre et attend que ce soit fait à la main ; une vanne motorisée est commandée tout de suite. Voir [DigiBoil et Brewzilla, réglées à la main](158-digiboil-and-brewzilla) |
| `close_valve DigiBoil_Spigot` | ferme une seule vanne, de la même façon |
| `hop_alert "Hop Stand High"` | envoie une alerte houblon d'avant ou d'après l'ébullition : `"Pre Boil"` (température Strike atteinte), `"Mash"` (le Mash Timer a démarré), `"1st Wort"` (juste avant le début du First Run), `"Hop Stand High"`, `"Middle"` ou `"Low"` (le moût à ce stand), `"Fermenter"` (chaque fermenteur rempli). Pre Boil, Mash et 1st Wort sont pour All Grain seulement. Sans recette ou sans ces houblons : rien n'est envoyé. Voir [Recipe tab](99-recipe-tab) |

## Close all et Open all valves {#close-all-and-open-all-valves}

Chaque vanne qu'un Process commande (une **Motorized Valve Controlled By Skynet**, comme une Motorized Ball Valve) a deux interrupteurs dans ses Properties :

- **On the Close all valves list** (sur la liste Fermer toutes les vannes ; activé au départ)
- **On the Open all valves list** (sur la liste Ouvrir toutes les vannes ; activé au départ)

Désactivez-en un pour laisser cette vanne de côté. Une **vanne d'eau du robinet** est toujours sur la liste Close all et jamais sur la liste Open all, donc l'eau du robinet ne peut pas rester ouverte : ses Properties montrent On Close List activé et On Open List désactivé, tous deux grisés. La dernière étape de **Clean** ouvre chaque vanne de la liste Open (jamais une vanne d'eau du robinet) pour que la brasserie sèche. Une vanne **Manual** n'est sur aucune liste, car un Process la demande par son nom.

Skynet ne peut pas tourner une vanne Manual, donc après avoir fermé ou ouvert sa liste, le Process montre **un seul** rappel, **Have you closed all Manual Valves?** (avez-vous fermé toutes les vannes manuelles ?) ou **Have you opened all Manual Valves?** (avez-vous ouvert toutes les vannes manuelles ?), et attend **✔ Done**. Une brasserie sans vanne Manual n'a pas de rappel.

## Écrire votre propre Template {#writing-your-own-template}

Un Template est un Process avec quelques lignes de construction qui servent quand la journée de brassage est construite et n'arrivent jamais dans le Process :

| Ligne de construction | Veut dire |
|---|---|
| `{{HLT_Heater}}` | le Device choisi pour ce travail (voir les noms des travaux plus bas) |
| `@if HLT_Heater` ... `@else` ... `@end` | des lignes utilisées seulement quand un Device est choisi pour ce travail (ou, après `@else`, quand aucun ne l'est) |
| `@each_mash_step` ... `@end` | les lignes une fois pour chaque palier d'empâtage possible ; `{{n}}` vaut 1, 2, 3 ... |

Noms des travaux : `HLT_Heater`, `HLT_Probe`, `Mash_Heater`, `Mash_Probe`, `Mash_Pump`, `Mash_Timer`, `Sparge_Pump`, `Sparge_Float`, `Wort_Pump`, `Grant_Float`, `Wort_Flow`, `Sparge_Flow`, `Boil_Heater`, `Boil_Probe`, `Boil_Timer`, `Whirlpool_Pump`, `Chill_Pump`, `Chill_Water`, `Hop_Infuser_Valve`, `Wort_Probe`, `Transfer_Pump`, `Clean_Pump`.

Une ligne `//About: ...` près du haut est la description du Template sur l'écran Brew Process.

Voir [Le langage des Processes et les étapes](22-process-language), [Vannes d'eau du robinet](31-tap-water-valves) et [Mash Profiles et Boil Profiles](35-mash-and-boil-profiles).

## Anciens processus de brassage {#older-brew-processes}

Avant le 2026-11-07, la liste avait **Add Grain** et **Cool**. Add Grain est maintenant **Strike**. Cool est maintenant **Chill** plus **Transfer to Fermentor**. Un Brew Process enregistré change tout seul : un User Process Template fait pour Add Grain ou Cool passe à Strike ou Chill, et quand un User Template Cool était choisi, Transfer to Fermentor est sauté (ce Template déplaçait déjà le moût). Appuyez une fois sur **🔨 Build the Brew Day** pour faire les nouveaux Processes.
