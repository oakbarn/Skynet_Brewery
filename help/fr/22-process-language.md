# Le langage des Processes et les étapes {#process-language-and-steps}

Les Processes s'écrivent maintenant comme dans la plupart des langages de programmation.

## Le nom seul est la valeur principale {#the-name-alone-is-the-main-value}

Écrivez le nom d'un Device ou d'un Widget tout seul. Vous n'avez jamais besoin de `value`, `state` ni `active`.

```
Pump_Red = true
alm_StrikeSpargeMash_ALARM = true
Kettle_SetPoint = 185.5
if Kettle_SetPoint == 185.5
wait tm_Mash <= 00:00:00
```

La valeur principale de chaque type :

- Digital Out, Switch, Digital In, Duty Cycle, Hysteresis : allumé ou éteint (`true` / `false`)
- Alarm : sonne ou non (`true` / `false`)
- Timer (minuterie) : son temps
- gGlobal : sa valeur
- Temperature, Analog In et Out, PWM, PID, Scale (balance) : leur lecture ou leur valeur
- Flow meter (débitmètre) : son débit

## Les autres attributs utilisent un point {#other-attributes-use-a-dot}

```
my_Widget.visible = false
tm_Mash.countdown = true
tm_Mash.label = "Mash rest"
Kettle_Temp.background = 2
Pump_Red.image = "RedPump.png"
if Hop_Text.visible == true
```

`.image` change l'image de l'élément : le chemin va dans .backpath et background devient 1. `.background = 1`, `2` ou `3` montre .backpath, .backpath_2 ou .backpath_3 ; 0, vide ou tout nombre au-dessus de 3 ne montre aucun fond. Voir [Images de fond (.backpath, .backpath_2, .backpath_3)](25-picture-paths). Le nom du fichier seul suffit (Skynet ajoute son dossier), une image Skynet peut aussi être donnée par son numéro, et chaque image ou son a `.path` (le chemin entier) et `.file` (le nom du fichier) : voir [Chemins en deux parties (.path et .file)](194-two-part-paths) et [Numéros des images Skynet](193-skynet-picture-numbers).

Tout attribut qui n'a que deux choix est `true` ou `false` :

- `.visible`
- `.countdown` pour les minuteries (`true` compte à rebours, `false` compte en avant)
- `.running` pour les minuteries, `.loop` pour les alarmes

Un nom n'est pas un attribut : le point va toujours entre le nom et son attribut (`Pump_Red.state`). Si un nom contient d'autres caractères que des lettres, des chiffres et `_`, mettez-le entre guillemets avant le point : `"BK (Front)".visible = true`.

## Visible et Hidden {#visible-and-hidden}

Chaque Device, Widget et Text a deux attributs vrai / faux :

- `.visible` : affiché ou non. Il accepte aussi les mots `visible` (comme `true`) et `hidden` (comme `false`), donc `Pump_Red.visible = hidden` marche.
- `.hidden` : un verrou qui garde l'élément caché. Seulement `true` ou `false`. **`.hidden = true` l'emporte sur `.visible = true`** : l'élément n'est sur le Tab que tant que `.visible` est `true` et `.hidden` est `false`.

```
Pump_Red.visible = true
Pump_Red.hidden = true        // stays hidden, even though .visible is true
Pump_Red.hidden = false       // shown again
```

(Après la deuxième ligne, la pompe reste cachée même si .visible est true ; la troisième la montre de nouveau.)

Vous pouvez aussi régler les deux dans les **Properties** de l'élément : **Visible** et **Hidden, locked** sont des interrupteurs. Dans Edit layout, un élément caché s'affiche estompé pour que vous puissiez quand même le trouver.

## Un Process tourne-t-il ? {#is-a-process-running}

`.running` sur un nom de Process vaut `true` tant que ce Process tourne et `false` quand il est arrêté, terminé ou arrêté par une erreur. Il marche dans un `if`, un `elseif`, un `wait` ou partout où va une valeur :

```
if my_Process_Mash.running = true
  stop my_Process_Mash
endif
```

`if my_Process_Mash.running == true` veut dire la même chose : dans un `if`, un seul `=` pose la question, exactement comme `==`. Le style C marche aussi : `if (my_Process_Mash.running) stop my_Process_Mash;` et `if (!Looper_Temps.running) start Looper_Temps;`.

`.running` sur un Process est en lecture seule. Une ligne comme `my_Process_Mash.running = false` est une erreur (« my_Process_Mash.running is read only: use start my_Process_Mash or stop my_Process_Mash ») ; utilisez `start` et `stop` pour le changer. Le `.running` d'une minuterie est différent : il peut être réglé, et il démarre ou arrête la minuterie.

La saisie automatique (autofill) propose `running` après un nom de Process et un point.

## Les écritures de C, C# et JavaScript {#c-c-and-javascript-spellings}

Si vous connaissez C, C++, C# ou JavaScript, vous pouvez utiliser les écritures dont vous avez l'habitude. Ce ne sont que d'autres façons d'écrire les mêmes commandes de Process, donc le Process marche pareil dans les deux cas. Ce n'est pas du JavaScript : seules les écritures ci-dessous sont comprises.

| Vous pouvez écrire | Cela veut dire |
|---|---|
| `Kettle_SP = 185.5;` | Un `;` en fin de ligne est permis. Il permet aussi de mettre deux commandes sur une ligne : `Pump_Red = true; Pump_Blue = false;` |
| `new value vV_Hop1F = 10` | `new value vV_Hop1F` puis `vV_Hop1F = 10` à la ligne suivante (les deux façons marchent) |
| `vCount++` et `vCount--` | `vCount += 1` et `vCount -= 1` (`++vCount` marche aussi) |
| `if (a) { ... }` | `if a` ... `endif` |
| `} else if (b) {` | `elseif b` |
| `} else {` | `else` |
| `if (vCount > 5) print "done";` | un `if` avec une commande sur la même ligne, sans besoin de `endif` |
| `!=`  `&&`  `\|\|`  `!` | différent de, `and` (et), `or` (ou), `not` (non) (ceux-ci ont toujours marché) |
| `//` et `/* ... */` | des commentaires (ceux-ci ont toujours marché) |
| `+=`  `-=`  `*=`  `/=` | ajouter, retirer, multiplier, diviser (ceux-ci ont toujours marché) |

Un Process dans ce style :

```
new value vCount = 0;
[Again]
vCount++;
if (vCount < 3 && !alm_Hops) {
  print "pass " + vCount;
  goto Again;
} else if (vCount == 3) {
  print "three";
} else {
  print "done";
}
```

Le `{` peut aussi aller sur une ligne à lui, sous le `if` ou le `else` (comme on écrit souvent en C#). Chaque `{` a besoin de son `}`, et la vérification du Process vous donne la ligne quand il en manque un.

Vous pouvez mélanger les deux styles dans un même Process. **Save** ne change jamais un style en l'autre.

## Les codes dans le texte {#codes-inside-text}

Un texte entre guillemets peut porter des codes qui changent son aspect à l'écran : `"\L\bBOIL\b\L 60 min"`, `"Mash at 152\degF"`. Ils marchent partout où un Process montre du texte : une valeur string sur un Tab, un label, les lignes `print` dans la sortie du Process, et les fenêtres comme le message d'une vanne manuelle. Chaque code (gras, italique, couleurs, °F et °C, nouvelles lignes et le reste) est listé dans [Rich Text Embedded Code](90-rich-text-embedded-code).

## Changer l'apparence d'un Device ou d'un Widget {#change-the-look-of-a-device-or-widget}

Un Process peut changer les couleurs, le placement et le type de valeur de n'importe quel Device ou Widget pendant qu'il tourne :

```
BK_Temp.valueColor = "Red"
BK_Temp.valueBackColor = "Black"
BK_Temp.nameColor = "#ffffff"
BK_Temp.nameAlign = "TopCenter"
BK_Temp.valueAlign = "MiddleRight"
BK_Temp.valueType = "Gauge"
BK_Temp.digits = 4
BK_Temp.valueColor = ""
```

- Les couleurs sont un nom (Red, Black, ...) ou un code comme `#ffffff`. `nameBackColor` est la même chose que `nameBg`, et `valueBackColor` la même chose que `valueBg`.
- Le placement est l'un de TopLeft, TopCenter, TopRight, MiddleLeft, MiddleCenter, MiddleRight, BottomLeft, BottomCenter, BottomRight.
- `valueType` est `LED`, `Text`, `Gauge` (chiffres LCD) ou `Dial` (le Skynet Dial : un arc avec une aiguille et la lecture dessous, Help 152). Ce qui a un état ON / OFF (une pompe, une vanne, un interrupteur) ne peut être que `LED` ou `Text`.
- `""` remet l'apparence réglée dans ses propriétés.

Chaque zone de texte a aussi `.foreColor`, `.backColor`, `.alignment` (Left, Center, Right), `.width`, `.height`, `.x_hPosition` et `.y_vPosition`, par exemple `Pump_1.foreColor = "Red"` ou `Text_1.x_hPosition = 400`. Un Text ajouté avec **+ Text** a aussi un nom (`Text_1`). Voir [Les zones de texte](49-text-boxes).

Le changement dure jusqu'au redémarrage du panel. Pour garder une apparence, réglez-la dans les propriétés de l'élément, ou faites commencer les nouveaux éléments avec un [Tab Profiles et Valve Profiles](36-tab-and-valve-profiles).

## Skynet Constants (constantes Skynet) {#skynet-constants}

Des nombres fixes pour les conversions courantes sont intégrés, pour qu'un Process puisse écrire `gV_Batch_L = gV_Batch_Gal * skn_const_L_p_Gal` (Label : Liters per Gallon, litres par gallon). `toF(x)` et `toC(x)` changent une température. Aucune ne peut être changée. La liste complète est dans [Constantes Skynet](94-skynet-constants), et **📐 Constants** dans l'éditeur de Process la montre aussi.

## NULL : la valeur vide {#null-the-empty-value}

`NULL` veut dire **aucune valeur du tout**. Ce n'est pas 0, pas `false` et pas `""` : c'est vide.

1. **Vider une valeur :** `gV_Strike = NULL`. Sa case sur le Tab s'affiche **vide** jusqu'à ce que quelque chose la règle de nouveau, et elle reste vide après un redémarrage.
2. **Demander si elle est vide :** `if gV_Strike == NULL` (ou `!= NULL` pour « a une valeur »).
3. **Les calculs ont besoin d'une valeur :** `gV_Strike + 5`, `gV_Strike += 1` ou `if gV_Strike > 150` sur une valeur vide **arrête le Process** et dit quelle valeur est vide. Testez-la d'abord :

```
if gV_Strike == NULL
  gV_Strike = 152
endif
gV_Strike = gV_Strike + 1
```

`NULL` marche pour chaque Kind (type) : un nombre, du texte, une durée, une date et une heure, ou vrai / faux, dans une variable de Process, un gGlobal ou un Value Widget. Un Device (une pompe, une vanne, un Heating Element) est toujours allumé ou éteint, donc `Pump_1 = NULL` est une erreur. `NULL`, `Null` et `null` sont le même mot.

### Le côté technique {#the-technical-side}

`NULL` est un mot réservé (plus bas). Seul `= NULL` rend une valeur vide : rien ne devient `NULL` tout seul, et un capteur sans lecture n'est pas `NULL`. `==` et `!=` sont les seules questions qui acceptent `NULL` ; `+ - * / ^`, `< > <= >=` et `+= -= *= /=` arrêtent le Process avec le numéro de ligne. `NUL` est un autre mot : c'est l'un des noms que Windows garde pour lui, donc il ne peut pas être un nom et ne fait rien dans un Process.

## Mots réservés {#reserved-words}

Ces mots appartiennent au langage des Processes, donc aucun d'eux ne peut être le nom d'un Device, d'un Widget, d'un gGlobal ou d'une variable de Process. Les majuscules et les minuscules sont pareilles (`NULL` = `null`).

- **Valeurs :** `NULL`, `true`, `false`, `on`, `off`, `now`, `visible`, `hidden`, `countdown`, `countup`, `none`
- **Mots de liaison :** `and`, `or`, `not`
- **Types de variable :** `value`, `string`, `bool`, `time`, `datetime`
- **Commandes :** `if`, `elseif`, `else`, `endif`, `goto`, `goLine`, `sleep`, `delay`, `wait`, `start`, `stop`, `restart`, `reset`, `print`, `show`, `new`, `declare`, `play`, `step`, `ask`, `ask_Tab`, `send_db`, `DBSend` (après un nom : `HLT_PID.setpoint DBSend`), `send_db_group`, `start_db_group`, `stop_db_group`, `lock_equipment`, `unlock_equipment`, `close_all_valves`, `open_all_valves`, `open_valve`, `close_valve`, `all_pumps_off`, `all_heaters_off`, `import_recipe`, `start_hop_alerts`, `stop_hop_alerts`, `hop_alert`, `take_reading`, `ask_recipe`, `pick_recipe`, `ask_mode`, `pick_fermentor`, `ready_fermentor`, `fermentor_status`, `set_fermentor_status`, `start_fermentor`, `ferment_schedule`, `recipe_steps`, `wait_boil`, `place_Chiller`, `remove_Chiller`, `show_Override`, `hide_Override`, `show_Alarm`, `hide_Alarm`, `transfer`, `transfer_time`, `read_volume`, `push_manifold`, `brew_comment`, `wait_until`, `set_manifold`, `check_equipment`, `move_probe`, `calibrate_probe`
- **Lieux :** `tab`, `workspace`
- **Skynet Constants :** chaque nom qui commence par `skn_const_` (voir plus haut)

Les noms que Windows garde pour lui (CON, PRN, AUX, NUL, COM1 à COM9, LPT1 à LPT9) ne peuvent pas non plus être des noms. Voir [Caractères permis dans les noms](63-allowed-names).

## Aller à une ligne : goLine {#go-to-a-line-goline}

Les Processes ont des numéros de ligne automatiques. `goLine` va à un numéro de ligne, comme `goto` va à une section (un `[label]`) :

```
234  some Code
235  [My New Section]

goto "My New Section"
goLine 235
```

Ces deux lignes font la même chose.

**Le numéro suit sa ligne** quand des lignes sont ajoutées ou enlevées. Skynet le fait en coulisse et n'a besoin d'aucune action de votre part.

Un goLine vers une ligne que le Process n'a pas est une erreur, et le Process ne démarre pas.

## Attendre un nombre de secondes : delay {#wait-a-number-of-seconds-delay}

`delay` attend un nombre de secondes avant que la ligne suivante s'exécute. C'est la même chose que `sleep`, qui compte en millisecondes (1000 ms = 1 seconde) :

```
delay 7          waits 7 seconds (the same as sleep 7000)
delay 0.5        waits half a second
delay vV_Secs    waits the seconds in a variable
```

Un `delay` fonctionne comme un `sleep` en tout point : un Override fait avancer le Process, et en Testing il va plus vite.

## Remplir ou déplacer un volume : transfer {#fill-or-move-a-volume-transfer}

`transfer` déplace un volume le long d'une ligne du [Profil de transfert](250-transfer-profile) (☰ Menu > Default settings). Le volume est en litres :

```
transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume
transfer "HLT to Mash tun", skn_rcp_Strike_Volume
```

Skynet vous demande de confirmer les volumes From et To, règle les vannes de cette ligne, minute l'écoulement (débit x volume), coupe tout, puis demande le Measured Volume (volume
mesuré). Le Current Volume de la cuve (`HLT_Vessel.volume`, en litres) en est réglé, et le débit est gardé pour le prochain
remplissage.

## Lancer un transfert pendant un temps : transfer_time {#run-a-transfer-for-a-time-transfer-time}

`transfer_time` lance une ligne du Profil de transfert pendant un nombre de minutes, sans demander de volumes et sans apprendre de débit :

```
transfer_time "HLT to Mash tun", 5
transfer_time "HLT to Mash tun", gV_Transfer_Minutes
```

Skynet règle les vannes de cette ligne (avec son Manifold Set et sa vérification), démarre la pompe, la laisse tourner les minutes
données, puis coupe tout. Un Override l'arrête plus tôt. Les boutons Vessel to Vessel du Tab Water l'utilisent quand il n'y a pas de Tab SPG.
Quand la ligne a un débit enregistré, les Estimated Volumes des cuves bougent selon les minutes écoulées.

## Volumes et commentaires du Brew Day : read_volume, brew_comment {#brew-day-volumes-and-comments-read-volume-brew-comment}

`read_volume` demande un volume du Brew Day dans une case vide, avec l'estimation de Skynet à côté ; `brew_comment` demande un
commentaire pour le Brew Report, qui peut rester vide :

```
read_volume "preBoil"
brew_comment "hot"
```

Les lectures sont `strike`, `strikeAdd`, `firstRun`, `secondRun`, `flushPre`, `flushPost`, `preBoil`, `postBoil`, `postChill`,
`intoFerm` et `packaged`. `brew_comment "hot"` se place quand tout le moût a quitté le Hot Side, `brew_comment "cold"` après la mise en
fût ou en bouteilles. Voir Volumes de brassage et Learned Numbers.

## Attendre une heure du jour : wait_until {#wait-until-a-time-of-day-wait-until}

`wait_until` attend une heure du jour (24 heures), ou demain à cette heure quand elle est déjà passée aujourd'hui :

```
wait_until "05:30:00"
wait_until gT_Heat_Start
```

Il fonctionne comme un `sleep` : un Override fait avancer le Process tout de suite, et en Testing il va plus vite. Un datetime attend cette date et cette heure.

## Régler le collecteur : set_manifold {#set-the-manifold-set-manifold}

`set_manifold` règle les vannes d'un [Manifold Set](256-manifold-sets) (☰ Menu > Default settings), dans leur ordre :

```
set_manifold "HLT to Mash tun"
```

Les vannes motorisées bougent toutes seules. Une vanne manuelle avec Wait for Done attend son propre Done ; les autres vannes manuelles sont sur une seule fenêtre bleue à la fin, avec un seul Done.

## Vérifier l’équipement : check_equipment {#check-the-equipment-check-equipment}

`check_equipment` montre UNE fenêtre bleue avec UN Done, qui liste ce que Skynet ne peut pas voir lui-même : chaque vanne manuelle et
sa position de départ (Closed), les pompes (Off, amorcées, tuyaux en place), les refroidisseurs (tuyaux en place, eau de refroidissement
prête), les tuyaux et raccords rapides, et le Manifold prêt pour le jour de brassage. Le Process attend Done. Le jour de brassage
(BrewDay_Flow) l’utilise une fois, juste après la Recipe et avant le premier usage du Manifold ; la vérification du Manifold Set
(set_manifold) vient toujours à chaque fois.

```
check_equipment
```

## Déplacer une sonde Movable : move_probe {#move-a-movable-probe-move-probe}

`move_probe Mash_Probe, "Plate Chiller"` demande à une personne de déplacer une sonde de température Movable vers un de ses
endroits, et le Process attend Moved ou Not moved. Rien n'est demandé quand la sonde y est déjà. Tant qu'elle est ailleurs, ce qui
chauffe ou refroidit par elle reste Off. Voir [Sondes de température Movable](265-movable-temperature-probes).

```
move_probe Mash_Probe, "Plate Chiller"
```

## Étalonner une sonde : calibrate_probe {#calibrate-a-probe-calibrate-probe}

`calibrate_probe Mash_Probe, "both"` étalonne une sonde de température dans un bain de glace et dans l'eau bouillante (`"ice"`,
`"boil"`, `"both"` ou `"thermometer"`). Sans sonde ou sans façon, il le demande. Il attend une lecture stable à chaque point, montre
l'ancienne et la nouvelle correction et ne l'enregistre que quand Save est pressé. Ce qui chauffe ou refroidit par la sonde reste Off
pendant ce temps. Voir [Étalonnage des sondes](272-probe-calibration).

```
calibrate_probe Mash_Probe, "both"
```

## Les noms n'ont pas d'espaces {#names-have-no-spaces}

Les noms des Devices, des Widgets et des Processes ne peuvent plus contenir d'espaces. Quand vous tapez un espace dans un nom, il devient `_`. Les noms qui avaient déjà des espaces ont été changés une fois, par exemple `Test Timer` est devenu `Test_Timer`. L'écran montre toujours l'ancien nom, parce qu'il est devenu le **Label**. Chaque Process qui utilisait l'ancien nom a aussi été mis à jour, et une copie de chacun a été gardée sous `.before-no-spaces.bak`.

## Saisie automatique (autofill) {#autofill}

Il y a plus à ce sujet, y compris **Ctrl+Espace** et l'écriture d'une ligne en choisissant, dans [Texte prédictif dans l'éditeur de Process](79-predictive-text).

Pendant que vous tapez dans un Process, une liste de noms s'ouvre. Les noms que vous avez déjà utilisés plus haut dans ce Process viennent en premier, puis vos Devices, Widgets et Processes. Utilisez **Haut** et **Bas** pour en choisir un, **Entrée** ou **Tab** pour le prendre, et **Échap** pour fermer la liste.

Après un point, la liste montre les attributs de cet élément. Quand les lettres que vous avez tapées ne correspondent qu'à un seul attribut, il est rempli tout seul : `my_Widget.b` devient `my_Widget.background = `. En début de ligne, vous obtenez aussi ` = ` ; à l'intérieur d'un `if` ou d'un `wait`, vous n'obtenez que le nom de l'attribut. Vous pouvez quand même continuer à taper le mot entier, car les lettres déjà remplies sont sautées.

## Les classes de Process {#process-classes}

Chaque Process appartient à une classe. La liste de l'écran Processes est groupée par classe, et vous pouvez cliquer sur un titre pour replier ce groupe.

| Classe | À quoi elle sert | Devinée d'après un nom qui commence par |
|---|---|---|
| **Flow** | Le brassage lui-même : un Process Flow lance le suivant. | `scr`, ou un nom qui contient `flow` |
| **Sub** | Appelé par les Processes Flow pour des tâches utilisées à plus d'un endroit. | tout le reste |
| **Repeat** | De petites aides communes, souvent un endroit où attendre dans le Process qui appelle (comme `inscpt_scrAdvancewithSwitch`). | `inscpt` |
| **Looper** | Tourne en arrière-plan tout seul et n'est jamais appelé. | `looper` |

Si la devinette est fausse, changez-la dans la liste déroulante à côté de **Save**.

## Les étapes (Steps, l'échafaudage) {#steps-scaffolding}

Une ligne `step` marque une section d'un Process :

```
step "Mash in"
```

Quand vous enregistrez, chaque étape de chaque Process est renumérotée :

- Les Processes Flow reçoivent 1, 2, 3 et ainsi de suite, dans l'ordre où ils se lancent les uns les autres. Leurs étapes sont numérotées **1.00000**, **1.00001** et ainsi de suite, et le Process Flow suivant commence à **2.00000**.
- Les Processes Sub, Repeat et Looper comptent chacun de leur côté : **S1.00000**, **R1.00000**, **L1.00000**.

Si vous ajoutez une étape au milieu, les numéros qui suivent montent tout seuls. Ne tapez jamais le numéro vous-même.

**Add steps** (à côté de Save) met une étape au début du Process et après chaque `[label]` qui n'en a pas encore. Enregistrez ensuite pour les numéroter.

Pendant qu'un Process tourne, l'écran Processes montre l'étape où il en est. Pour la montrer sur un Tab, ajoutez un **gGlobal** de type **Step**. Dans ses propriétés, **Shows the steps of** choisit la classe à suivre (Flow si vous ne le changez pas). Il affiche alors, par exemple, `2.00003  Mash in`.

## Verrouiller l'équipement {#lock-the-equipment}

`lock_Equipment` verrouille l'équipement de chaque Tab du Schema chargé qui a de l'équipement (en général les Tabs Hot Side et Fermentation), pour que ses cuves, IP, tuyaux rigides et souples ne puissent pas être changés. `unlock_Equipment` les déverrouille. Mettez-les sur une ligne à part, par exemple au début et à la fin d'une journée de brassage :

```
lock_Equipment
step "Mash in"
...
unlock_Equipment
```

La sortie du Process dit quels Tabs ont été verrouillés. L'interrupteur 🔒 Locked sur la ligne d'un Tab de ☰ Menu > Equipment Profile fait la même chose pour un seul Tab. Voir [Schemas et Equipment Profiles](28-schemas-and-equipment-profiles). Un `lock_BrewDayRecipe` assorti vient avec la Brew Day Recipe.

## Demander l'Override : show_Override {#ask-for-the-override-show-override}

Un Process peut demander son **Override** : un bouton Override sur un Tab, réglé sur ce Process ou sur Any, dont le **Shows** est **Only while its Process waits**, apparaît. Il n'y a pas de fenêtre. Un appui fait avancer seulement ce Process, au-delà du wait ou du sleep qui le retient (et hors de la boucle où il se trouve). Voir [Bouton Override](96-override-button).

```
show_Override "Press when the boil is rolling"
wait Kettle_Temp >= skn_Boil_Temp
hide_Override
```

- `show_Override` fait apparaître le bouton ; le texte après est facultatif et s'affiche sous son Label.
- Il reste jusqu'à ce qu'on appuie dessus, jusqu'à `hide_Override`, ou jusqu'à la fin du Process.
- Un `wait` ou un `sleep` simple (pas dans une boucle) demande tout seul après 3 secondes. Un wait **dans une boucle** (un `goto` plus bas revient au-dessus, par exemple un `if` imbriqué qui attend une vanne ou un élément chauffant) ne demande jamais tout seul : ajoutez `show_Override` seulement là où avancer est sans danger.
- Sans bouton Override sur un Tab réglé sur ce Process ou sur Any, la console le dit une fois.

## Une alarme de Process qui n'attend pas : show_Alarm {#a-process-alarm-that-does-not-wait-show-alarm}

```
show_Alarm "Low flow: check the grain bed"
hide_Alarm "Low flow: check the grain bed"
```

- `show_Alarm` allume chaque Alarm dont **Shows the Process alarms** est activé, avec ses mots, comme `ask`, mais le Process **continue** : il n'attend pas qu'on la touche. Utilisez-la dans une boucle qui doit continuer, comme une boucle qui fait tourner des pompes.
- Les mêmes mots à nouveau pendant qu'elle s'affiche ne font rien. Elle s'en va quand on la touche pour l'éteindre, avec `hide_Alarm` et les mêmes mots, ou quand son Process est arrêté. `hide_Alarm` seul enlève toutes celles de ce Process. Un Process qui se termine tout seul laisse son alarme jusqu'à ce qu'on la touche.
- Sans une telle Alarm sur un Tab, rien ne s'affiche ; le journal du Process garde les mots.
