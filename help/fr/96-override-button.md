# Bouton Override {#override-button}

Le **bouton Override** (forcer) permet à une journée de brassage de continuer quand un Process est bloqué dans une attente. Chaque bouton est réglé sur **un Process** ou sur **Any** (n'importe lequel). Un appui et ce Process (Any : chaque Process qui tourne) avance, 100 ms plus tard, comme le fait **Skip** dans le simulateur, mais sur la vraie horloge :

- un **wait** où il est retenu (`wait Kettle_Temp >= 152`) est passé, comme s'il était atteint ;
- un **sleep** où il est se termine maintenant ;
- la **boucle** où il se trouve est quittée : le prochain `goto` qui saute vers le haut (souvent dans un `if`) est passé, donc le Process continue avec la ligne en dessous.

Après cela, le Process tourne normalement : le **wait** ou le sleep **suivant** attend comme d'habitude. Appuyez de nouveau sur Override pour passer celui-là aussi, après 3 secondes : un second appui dans les 3 secondes qui suivent le premier ne fait rien, donc un double appui rapide ne fait jamais avancer de deux étapes quand deux wait se suivent (ce temps est **Push Lockout** dans Default settings, le même que pour un bouton poussoir au mur). Un appui que rien n'utilise dans la seconde est abandonné, donc il ne saute jamais quelque chose plus tard par surprise.

**Les vannes manuelles attendent toujours** leur clic (Widget Manual Valve) ou leur bouton **Done**.

**Any laisse les Processes Looper tranquilles.** Un Looper (classe de Process Looper, comme `looper_LogTemps`) tourne seul en arrière-plan, par exemple en copiant une température pour le journal toutes les quelques secondes. Un bouton réglé sur Any ne le fait jamais avancer ; un bouton réglé sur ce Looper par son nom, oui.

Seul un operator ou un admin peut appuyer dessus. Chaque Process qui a avancé écrit une ligne dans sa console, par exemple `Override: the wait on line 12 was passed`.

## Des Processes côte à côte {#processes-side-by-side}

Les Processes tournent en même temps et chacun pour soi : un Process de brassage, et un Process Fire Hose ou Manifold lancé à côté. Réglez chaque bouton sur le Process qui lui correspond : un appui ne fait jamais avancer les autres.

## Shows : seulement quand son Process attend {#shows-only-while-its-process-waits}

Il n'y a **pas de fenêtre Override** : l'Override est toujours un bouton sur un Tab. Réglez son **5. Shows** sur **Only while its Process waits** et il n'est sur son Tab que pendant que son Process (Any : un Process qui tourne) vous attend. Un appui le fait avancer et le bouton repart.

- **Tout seul :** quand un Process attend depuis 3 secondes dans un `sleep` ou un `wait` sur un temps (un Timer). Un wait sur une température ou une autre mesure montre le bouton comme **Advance without waiting** (Avancer sans attendre) : vous voyez la cuve bouillir avant qu'elle atteigne la Boil Temp du jour et vous appuyez dessus. Un wait sur une personne (grain ajouté, un Done) ne montre aucun bouton.
- **Jamais tout seul dans une boucle :** un wait ou un sleep au-dessus duquel un `goto` plus bas revient (un `if` imbriqué qui attend une vanne ou un élément chauffant) n'est pas sûr à sauter à l'aveugle, donc le bouton ne vient pas tout seul.
- **À la demande :** `show_Override` dans un Process fait apparaître le bouton (avec un texte facultatif sous son Label : `show_Override "Press when the boil is rolling"`), et `hide_Override` l'enlève. Il part aussi quand on appuie dessus ou à la fin du Process. Voir [Langage des Process](22-process-language).
- **Aucun bouton pour lui :** quand un Process attend et qu'aucun bouton Override d'un Tab n'est réglé sur lui ni sur Any, sa console le dit une fois. L'Override à la voix marche toujours ([MQTT et voix](15-mqtt-and-voice)).
- **Construire le Brew Day** (☰ Menu > Brew Process) met un bouton Override (Any, Only while its Process waits) sur le Tab du Brew Day quand le Schema n'en a pas. L'exemple 3 Vessel 1 Pump en a un sur son Brew House.

## En ajouter un {#adding-one}

En Edit layout, appuyez sur **Override ➕** dans la barre Edit layout. Il est fait sur le 🔨 Build Tab, comme chaque nouveau Widget, et ses Properties s'ouvrent. **Finish Build ...** l'envoie vers un Tab.

- **Autant que vous voulez.** Un Tab peut avoir plusieurs boutons Override, et un Process peut avoir plusieurs boutons. Appuyez sur **COPY** dans ses Properties, puis **Finish Build ...** vers le même Tab ou un autre. Chaque bouton a son **propre Label, son propre Process et son propre aspect**.

## Override Button Widget Properties {#override-button-widget-properties}

- **1. Label** : ce que dit le bouton sur ce Tab, par exemple **Skip Fire Hose**. Un nouveau dit **Passer** (Override) ; vide le remet. Ce Label Override s'affiche dans la langue d'aide choisie (en français : **Passer**) ; un Label que vous tapez s'affiche tel que vous l'avez tapé. Les Rich Text Embedded Codes marchent ici (`\b`, `\n`, `\c{Yellow}` ...).
- **2. Tab** et **3. Name** (fait par Skynet à partir du Label et du Tab).
- **4. Process** : **Any** (chaque Process qui tourne sauf les Loopers, l'habituel) ou un Process de la liste. Si le Process change de nom, le bouton le suit.
- **5. Shows** : **Always**, **Only while its Process waits** (plus haut) ou **Only while tap water flows** (l'Override d'un Tap Water Fill).
- **Background** (Show ou None), **Fore color** (son ⬢ contient Font size, Font, Bold et Alignment) et **Back color**.
- **X**, **Y**, **Width**, **Height** et le **Widget Type**.

Il commence en **Passer** (Override) blanc gras sur rouge. Il n'a **pas d'image de fond**.
