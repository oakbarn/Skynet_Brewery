# Pas à pas : ajouter un Widget {#step-by-step-add-a-widget}

Un **Widget** n'existe que dans l'application : il n'est câblé sur aucune carte, donc il n'a ni Interface ni Port. Les images, les textes, les interrupteurs, les minuteries, les alarmes, les raccords et la Manual Valve sont des Widgets. Ce guide ajoute un **Hose Bib** (le robinet extérieur en laiton, un Widget Tap Water Valve) appelé **Garden hose** au Tab **Brew House** de l'exemple 3 Vessel. Tous les autres Widgets s'ajoutent de la même façon.

> **⚠ Un nouveau Widget est créé sur le 🔨 Build Tab, pas sur votre Tab.** Il y reste jusqu'à ce que vous appuyiez sur **✅ Finish Build ... > Move to Tab** (étape 8). Jusque-là, il n'est sur aucun de vos Tabs. Ne vous arrêtez pas après **💾 Save**.

Seul un Admin peut ajouter un Widget.

## Étape 1. Ouvrir Edit layout {#step-1-open-edit-layout}

Appuyez sur **☰ Menu** (en haut à droite), puis sur **✎ Edit layout**. La barre Edit layout s'ouvre au-dessus du Tab.

![☰ Menu : Edit layout](help_pictures/Step_Add_Device_01_Edit_Layout.png)

## Étape 2. Choisir le type de Widget {#step-2-pick-the-kind-of-widget}

Sur la barre Edit layout, choisissez le type dans **Select Widget Type** (ici **Manual (you do it by hand)**), puis le Widget dans **Add Widget** (ici **Tap Water Source Valve (TWV): household hose bib Manual Valve Widget**).

Les boutons **➕** de la barre (**Picture ➕**, **Text ➕**, **Manual Valve ➕**, **Value ➕** ...) font la même chose en un clic.

![Select Widget Type et Add Widget](help_pictures/Step_Add_Widget_02_Widget_Type.png)

## Étape 3. Il est créé, et ses Properties s'ouvrent {#step-3-it-is-made-and-its-properties-open}

Le **🔨 Build Tab** s'ouvre tout seul, le Widget y est créé, et ses **Properties** s'ouvrent. Un Widget n'a pas de case Add : il n'y a pas de Port à choisir, donc il est créé tout de suite avec un nom comme `wgt_TWV_tap_water_1`.

![Les Properties du Hose Bib Widget](help_pictures/Step_Add_Widget_03_Properties.png)

## Étape 4. 1. Label {#step-4-1-label}

Tapez le **Label** : le nom que vous lui donnez, en mots simples, par exemple **Garden hose**. **Label Visible** montre le Label sur le Tab ; il est d'abord éteint.

![1. Label](help_pictures/Step_Add_Widget_04_Label.png)

## Étape 5. 3. Name {#step-5-3-name}

Le **Suggested Name** sous le Name suit le Label. Quand vous changez le Label, il va dans la case **Change Name** et une fenêtre bleue propose de changer le Name : appuyez sur **✏ Change Name** dans la fenêtre. Ou tapez votre propre nom dans **Change Name** et appuyez sur **✏ Change Name**. Voir [Interface, Tab and Device names](46-interface-tab-device-names).

![Change Name](help_pictures/Step_Add_Widget_05_Name.png)

## Étape 6. 2. Tab, puis Save {#step-6-2-tab-then-save}

Laissez **2. Tab** sur **Build Tab** pour l'instant : vous choisissez son Tab à l'étape 8. Regardez le reste (Orientation, Hose or Pipe, Cover, Overlay, les IP Fittings et sa place) ; chacun a une Hover Help. Appuyez sur **💾 Save**.

![2. Tab et Save](help_pictures/Step_Add_Widget_06_Save.png)

Si vous choisissez votre Tab dans **2. Tab** ici à la place, **💾 Save** l'envoie directement sur ce Tab, sans Finish Build.

## Étape 7. Il est sur le Build Tab {#step-7-it-is-on-the-build-tab}

Le nouveau Widget est sur le 🔨 Build Tab (un Hose Bib est petit : cherchez-le). **👁 Preview** montre à quoi il ressemblera le jour de brassage.

**Il n'est pas encore sur Brew House.** Appuyez sur **✅ Finish Build ...**.

![Le Build Tab : Finish Build](help_pictures/Step_Add_Widget_07_Build_Tab.png)

## Étape 8. ✅ Finish Build ... > Move to Tab {#step-8-finish-build-move-to-tab}

La case **Finish Build** demande où il doit aller. Sous **Move to Tab**, choisissez le Tab (ici **Brew House**) et appuyez sur **Move to Tab**.

![Finish Build : Move to Tab](help_pictures/Step_Add_Widget_08_Finish_Build.png)

Tout ce qui est sur le Build Tab va sur ce Tab, et le Build Tab se ferme. Les autres choix : **As a Template** (pas pour les Widgets), **Throw it away**, **Keep building**.

## Étape 9. Le faire glisser à sa place {#step-9-drag-it-to-its-place}

Aucun Tab n'avait été choisi pour lui avant, donc il arrive **au milieu du Tab** et **brille en rouge jusqu'à ce que vous cliquiez dessus**. Faites-le glisser à sa place.

![Il arrive au milieu du Tab](help_pictures/Step_Add_Widget_09_Drag.png)

## Étape 10. Save layout {#step-10-save-layout}

Appuyez sur **Save layout** pour le garder.

![Save layout](help_pictures/Step_Add_Widget_10_Save_Layout.png)

## Étape 11. C'est fait {#step-11-done}

Appuyez sur **Exit** pour quitter Edit layout. Le Garden hose est sur le Tab Brew House.

![Le nouveau Hose Bib sur Brew House](help_pictures/Step_Add_Widget_11_Done.png)

Ce qu'il reste à faire :

1. **Tracer son tuyau souple ou son tuyau** : **🛠 Build (Edit layout) > Draw hose** ([Tuyaux et tuyaux souples](24-pipes-and-hoses)).
2. **Le changer quand vous voulez** : dans Edit layout, double-cliquez dessus pour ouvrir ses Properties.

## Les codes de type des Widgets {#widget-type-codes}

Le nom de chaque Widget est **wgt_Type_Label_TabID**. Le Type est quelques lettres pour sa sorte, et **Add Widget** le montre après chaque nom, par exemple **Switch (SW)**. La liste est en groupes :

| Groupe | Widgets et leur Type |
|---|---|
| Boolean | Switch **SW**, Slider **SLD**, Checkbox **CHK**, Lighted Button **LTB**, Push Button **PB**, Pulse Button **PL**, LED **LED** |
| Process | Process Switch **PSW** |
| Value, Text, Time ... | Value **VAL**, Code Value **CV**, Text **TXT**, Label **LBL**, Time **TM**, DateTime **DT**, Timer **TMR**, Graph **GPH**, Picture **PIX**, Audio **AUD**, Video **VID** |
| Alarms | Basic Skynet Alarm **ALM~SB**, User Alarm **ALM~USR**, Pre-Hop Alarm **ALM~PH**, Hop Drop Alarm **ALM~HD** (Skynet le fait pour le Brew Day) |
| Override | Override **OVR** |
| Manual | Manual Valve **MV**, Manual Pump et Sump Pump à la main **MPmp**, Tap Water Source Valve **TWV** |
| Fitting, Equipment, Vessel | gardent leurs propres noms : Pipe_1, Hose_1, Tee_1, Elbow_1, IP_1 ... |

Dans le Type d'une Alarm, le **~** garde un seul trait de soulignement entre les parties, comme une espace dans un Label : `wgt_ALM~USR_Brew~Day_BH`. Un Schema fait avant ces codes voit les noms de ses Alarms et Manual Pumps changés une fois à son chargement, et chaque Process qui les utilise suit.

## Si vous vous êtes arrêté avant Finish Build {#if-you-stopped-before-finish-build}

Une construction pas finie n'est jamais perdue : elle est gardée sur le Brain et revient sur le 🔨 Build Tab la prochaine fois que vous ouvrez **Edit layout**, avec une note. Appuyez sur **✅ Finish Build ...** pour l'envoyer sur son Tab, ou sur **🗑 Discard Build** pour la jeter. Voir [Saving never ends the Build](55-build-tab#saving-never-ends-the-build).

Plus : [Build Tab](55-build-tab), [Tap Water Valve](141-tap-water-valve), [Semi_Widgets_Devices](112-semi-widgets-devices), [Pas à pas : ajouter un Device](207-step-by-step-add-a-device).
