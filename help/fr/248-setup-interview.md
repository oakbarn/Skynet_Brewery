# Setup Interview (Entretien de configuration) {#setup-interview}

Le **Setup Interview** règle vos paramètres Skynet, une question à la fois (règle Skynet 2.75). Il s’ouvre tout seul la première fois
qu’un Admin ouvre une nouvelle installation (aucun paramètre Skynet encore enregistré), avant la page de bienvenue qui propose un
Schema d’exemple. Un Admin peut le relancer à tout moment depuis **☰ Menu > 🧭 Setup Interview**.

## Comment ça marche {#how-it-works}

Les boutons, le titre et la bande d’étapes restent figés en haut : seule la page dessous défile.

- Une question par page, avec une courte explication dessous. La bande d’étapes en haut montre où vous en êtes, en 8 étapes :
  **1. Units · 2. Brewer Type · 3. Brewery · 4. Manifold · 5. Interface · 6. Other Defaults · 7. Recipe Defaults · 8. Help Language**. La page Done vient après la dernière question ; elle n’est pas dans la bande.
- Chaque page est numérotée dans le titre selon son étape : **1.1** est la première page de 1. Units, **3.2** la deuxième page de 3. Brewery, et ainsi de suite. Les numéros suivent les pages que vous voyez, donc ils changent avec vos réponses.
- **◀ Back** revient à la question précédente. **Next ▶** garde votre réponse et continue. Un choix de 6 ou moins est une case : un
  clic le choisit et continue. Un choix de plus de 6 est une liste déroulante (règle 2.6).
- Il faut répondre seulement aux deux premières étapes : **US or Metric** (toujours la première question) et **Brewer Type**. Tant que l’une
  d’elles n’a pas de réponse, son **Skip** et son **Next ▶** portent le signe ⛔ sens interdit et ne font rien : cliquez sur une
  réponse. Une fois répondue, Skip garde votre réponse et continue. **◀ Back** marche toujours (sauf sur la page de bienvenue : rien
  n’est avant elle).
- L’étape 4 **Interface** vient juste après la Brewery : sa première question décide quelles questions Interface suivent (voir le tableau).
- Les étapes 3 **Brewery**, 5 **Other Defaults** et 6 **Recipe Defaults** sont des branches. Chacune s’ouvre sur une page qui liste ce
  qu’elle demande. **Next ▶** la commence. **Skip** sur cette page saute toute la branche et garde les réponses de Skynet. Dans une
  branche, chaque question a son propre **Skip**. La page **Brewery** pose aussi sa première question, **Number of Hot Side Vessels** :
  ses mots et sa liste d’abord, puis la question avec une petite case à côté pour le nombre (des chiffres seulement, sans flèches haut
  et bas). **Skip** sur cette page saute toute l’étape Brewery. La page **Other Defaults** est aussi une seule page : ses mots, puis
  **Your nearest airport** (une petite case pour les 4 lettres), puis **How high is your brewery above sea level** avec sa petite case
  et **Test** à côté. **Skip** sur cette page saute toute l’étape.
- L’étape 7 **Help Language** est une seule question avec son propre **Skip** (anglais).
- **Skip** garde la réponse de Skynet et continue, et la question ne devient pas verte. Skynet ne vous le rappelle pas plus tard.
- Une question devient **verte** quand vous y répondez (Next). Une étape devient verte quand chacune de ses questions a une réponse.
  Cliquez sur une étape pour y aller.
- L’entretien s’ouvre sur la première question qui n’est pas verte. **Next ▶** et **Skip** passent toujours à la question
  suivante, dans l’ordre, même si elle est déjà répondue (verte) : aucune question n’est jamais sautée à votre place.
- Chaque page commence sur la réponse de Skynet (ou sur votre réponse enregistrée quand vous le relancez) : Next, Next, Next donne un
  panneau qui fonctionne.
- **La question 1, US or Metric**, commence par quelques mots sur les unités (toutes les données sont gardées en métrique à
  l’intérieur ; seul ce que vous voyez ou saisissez change), puis « And now for that 1st Question: US or Metric Units? Choose One. »
  avec deux **cases à cocher**. Cocher ne fait pas avancer : chaque **Next ▶** porte le ⛔ tant qu’aucune case n’est cochée.
- **Chaque réponse est enregistrée dès que vous la donnez** (Next, ou un clic sur un choix), sur le Brain, comme un gGlobal : elle
  reste même si votre ordinateur est éteint. Relancez l’entretien et il s’ouvre sur la première question sans réponse.
- La dernière page, **Done**, montre toutes les réponses. **✎** revient à cette question. **✔ Finish** les enregistre toutes.
- **Close** ou **✕** :
  - sur chaque écran, la page de bienvenue aussi, ils portent le signe ⛔ sens interdit et ne font rien tant que 1. Units et
    2. Brewer Type n’ont pas de réponse (Échap ne fait rien non plus). Chaque étape de la bande porte aussi le ⛔ jusque-là.
  - ensuite, quand certaines questions ne sont pas encore vertes, une fenêtre **bleue** dit : elles ont besoin d’une réponse ; régler
    Skynet dépend des réponses à beaucoup de ces questions pour qu’il soit vraiment le vôtre, mais il fonctionne avec seulement les 2
    premières questions. **◀ Keep answering** revient ; **Close** enregistre les réponses données et ferme. Relancez-le depuis
    ☰ Menu pour répondre au reste.

## Les six premiers écrans {#the-first-six-screens}

Chaque passage commence par six écrans avant la première question. **Next ▶** (en haut, ou après **Click to proceed:**) ou
**Skip** continue ; **◀ Back** revient à l’écran précédent.

1. **Welcome** (bienvenue) : voir plus bas.
2. **Le guide des boutons** : chaque bouton du haut, tel qu’il apparaît, et ce qu’il fait, avec ceux marqués ⛔ (Skip et Next ▶ sur
   1. Units et 2. Brewer Type tant qu’ils n’ont pas de réponse ; Close et ✕ tant que 1 et 2 n’ont pas de réponse).
3. **Comment répondre** : on répond aux questions de deux façons. La première est une **case à cocher** (« Are you a morning
   person? »), montrée avant et après un clic ; vous pouvez essayer la première ligne.
4. **Comment répondre, la deuxième façon** : une **liste déroulante** (« Favorite Ice Cream? »), montrée fermée, ouverte puis avec
   Chocolate choisi ; vous pouvez essayer la première. Elle limite vos choix : il y a parfois un choix Other pour ce qui n’est pas
   dans la liste ; sinon, choisissez la réponse la meilleure ou la plus proche. Les deux exemples sont aussi dans
   [Getting started](01-getting-started).
5. **Hot Spots** (zones cliquables) : la bande d’étapes en haut n’est faite que de zones cliquables : cliquez sur une étape pour y
   aller. La bande d’exemple de cet écran peut être essayée : cliquez sur une étape (elle commence sur 5. Other Defaults) et l’écran
   montre dessous à quoi ressemble la page de cette étape.
6. **Let's get to the Interview** (passons à l’entretien) : l’entretien commence par deux questions faciles. Il n’y a pas de mauvaise réponse : donnez votre meilleure estimation, mais plus vous êtes
   précis, plus les écrans de Skynet ressemblent à VOTRE brasserie. L’écran dit aussi que Skynet a des Processes « tout faits » pour
   le jour de brassage, du coaching pas à pas à une brasserie automatisée, et que le code qu’ils demandent doit être une échelle, pas
   une montagne.

## La page de bienvenue {#the-welcome-page}

L’entretien s’ouvre toujours sur une page **Welcome** (bienvenue). Son encadré bleu est la seule note sur
les téléphones et les petits écrans : Skynet peut être commandé depuis presque n’importe quel appareil doté d’un navigateur et d’une
connexion Internet, mais il est bien plus facile de concevoir sur un ordinateur, car les détails fins sont difficiles à voir sur un
petit écran. En dessous, la page explique ce qu’est l’entretien : rien n’est gravé dans le marbre, chaque réponse peut être changée à
tout moment dans **☰ Menu > Default settings**, et vous pouvez relancer l’entretien depuis ☰ Menu. Son **◀ Back** porte le ⛔ (rien n’est avant elle). **◀ Back** sur la
première question revient à l’écran Let's get to the Interview.

## Les questions {#the-questions}

| Étape | Question | Ce qu’elle règle | Réponse de Skynet |
|---|---|---|---|
| 1 | **US or Metric?** (réponse obligatoire) | Units : l’unité de chaque quantité, température et Recipe affichée. Skynet garde tous les nombres en métrique (règle 2.59) : changer ne modifie jamais un nombre enregistré | US |
| 2 | **What type of Brewer are you now?** (réponse obligatoire) | Six **cases à cocher** sur un seul écran : Extract Kit, Extract Brewer add Own Hops, BIAB (Brew in a Bag), All In One Brewer, All Grain, All Grain Mill own Grain. C’est votre Brewer Type. C’est simplement une aide pour que le Panel ressemble à VOTRE brasserie, et il ne limite aucun outil : même un brasseur débutant peut construire un système automatisé compliqué. Choisissez celui qui vous correspond le mieux, ou le niveau suivant si vous êtes prêt. Chaque Next porte le ⛔ tant qu’aucune case n’est cochée. La fenêtre No Recipe Found commence sur lui (règle 16.14) | All Grain |
| 3 Brewery | **Number of Hot Side Vessels** (nombre de cuves du côté chaud ; la première question Brewery, pour tous les Brewer Types) : une case où vous tapez un nombre entier de **1 à 6** (plus ne tiendrait pas sur un Tab avec des jauges lisibles). Comptez les Kettles, Mash Tuns et HLT, pas les fermenteurs. Les questions suivantes dépendent du nombre : 1 demande **How is the vessel heated?** (ci-dessous) ; 2 à 6 posent les mêmes questions pour chaque cuve, l’une après l’autre (ci-dessous) ; les autres (All In One, sortie, pompe, combien de pompes, HERMS ou RIMS, All Grain Plus) sont dans Default settings | Avec les réponses de Default settings, elle calcule votre **Brewer Level**, de 1 Stove Top, One Pot, No Outlet jusqu’à 9 All Grain Plus | 7 Three Vessel |
| 3 Brewery | **How is the vessel heated?** (seulement avec 1 cuve) | Avec l’icône Sound allumée, la chanson d’OakBarn Brewery *The Brewery Construction Rap* joue une fois quand cette page (ou How is Vessel 1 heated?) s’affiche la première fois : vous commencez à construire votre brasserie. Dix **cases à cocher**, sur deux rangées de 5 : **None** en premier (pas chauffée, ou une Mash Tun glacière ; elle prend la place de l’ancien No Boil Brewer), Electric Stove Top, Gas Stove Top, Hot Plate, Turkey Fryer, Brewery Gas Burner, Internal Electric Element, Bottom Heater (une résistance sous le fond de la cuve), **All in One (Manual)** (réglé à la main sur son propre écran, comme une BrewZilla Gen 3.1 ou un DigiBoil : les pop-ups du Brew Day vous disent quoi régler) ou **All in One (Controllable)** (Skynet commande sa résistance et lit sa sonde, comme une BrewZilla Gen 4.1). Les deux All in One font de vous un brasseur de Level 4 All In One. Cochez **Internal Electric Element** et **Where on the vessel?** s’affiche sous les cases : choisissez où est la résistance (elle commence sur Back Mid Low Right). C’est la Heating Element de vos pièces. Aussi dans Default settings | pas réglé |
| 3 Brewery | **Choose the All in One that matches yours:** (seulement avec 1 cuve qui est un All in One) | Des images avec des mots simples dessous : **BrewZilla**, **Grainfather**, **DigiBoil** et **Build it from parts**. Cliquez sur une, puis **Next ▶**. Une image place cet All in One sur le Build Tab quand vous construisez, tout prêt : une IP sur la sortie de son robinet, et sur la BrewZilla un Pump Out Hose avec un raccord rapide (Quick Disconnect) au bout. Avec All in One (Manual), la BrewZilla et le DigiBoil viennent avec leurs interrupteurs et leur écran que Skynet vous demande de régler à la main. Il n’y a pas de pages de pièces, de taille ni d’images après. **Build it from parts** demande les pièces, la taille et les images, comme pour toute cuve. Aussi dans Default settings | pas réglé |
| 3 Brewery | **Vos pièces** (1 cuve, quelle que soit sa chauffe ; un All in One seulement avec Build it from parts) | Chaque cuve sauf un All in One est construite à partir de ses pièces et de sa taille (diamètre et hauteur), comme pour deux cuves : il n’y a plus d’images de marmites simples. **Does your vessel have any of these?** et The IPs of your vessel, comme pour deux cuves. Un Internal Electric Element commence avec sa Temperature Probe cochée (sa résistance se place sous les cases de Heat). Votre build reçoit aussi un **Gas Burner** et un **Burner Igniter** (Brewery Gas Burner) ou une **Heating Element** et une **Temperature Probe** (Internal Electric Element, Bottom Heater, All in One (Controllable)). Un All in One (Manual) n’ajoute rien à câbler. Aussi dans Default settings | non réglé |
| 3 Brewery | **As Built**, **the IPs explained** et **the final look** (chaque cuve, après sa taille) | Trois images de la cuve que Skynet construit à partir de vos réponses, à la place du choix d’un Template : telle que construite avec quelques tuyaux d’exemple ; les IP numérotées et leur liste à côté de la cuve construite ; puis construite avec tuyaux d’exemple à côté de construite. Chaque page a **↺ Redo** (retour aux pièces, ou à la marmite) et **⟲ Start over** (retour à la façon de chauffer la cuve) au cas où un raccord ou une pièce manque. Sans taille tapée, elle est dessinée à une taille d’exemple Un **Open Fitting (hole)** s’affiche comme une bague de raccord avec son trou ouvert ; un **Steam Slayer** comme son raccord de 2 po (son propre dessin viendra plus tard) ; un **End Cap** comme un bouchon gris fermé. | |
| 3 Brewery | **Size of your Vessel: Measure the inside of your vessel:** (chaque cuve, après ses pièces) | Des cases pour le **diamètre intérieur** et la **hauteur intérieure** (pouces ou cm), le **volume annoncé** (celui de la vente) et le **Dead Space** (ce qui reste dedans) si vous le connaissez, en gallons ou litres. Une cuve à Internal Electric Element demande aussi la distance **du haut de la cuve jusqu’au haut de la résistance** : Skynet en calcule le **Safe Element Volume** (le liquide qui couvre la résistance, plus 1 pouce de marge). Skynet calcule le volume à partir du diamètre et de la hauteur et l’affiche pendant la saisie ; il dessine votre cuve à la bonne taille. Skip la dessine à une taille d’exemple. Les cases sont petites, sans flèches haut et bas, et prennent des nombres avec 2 décimales au plus (le dessin les arrondit à 1). Le **Dead Space** peut aussi être tapé comme une mesure **du haut de la cuve jusqu’à ce qui reste dedans** : changez l’un et Skynet change l’autre (il lui faut le diamètre et la hauteur). Posez la souris sur le nom d’une case : son aide au survol montre une image de la façon de la mesurer. Celle de la résistance dit que Skynet calcule un volume pour que la résistance soit couverte, mais c’est votre responsabilité de ne jamais chauffer une résistance à sec : c’est une aide, pas une sécurité. Aussi dans Default settings **Entrée** passe à la case suivante ; sur la dernière case, elle continue, comme **Next ▶**. | non réglé |
| 3 Brewery | **Vessel 1 of 2, puis Vessel 2 of 2** (2 à 6 cuves : Vessel 1 of 3, Vessel 2 of 3, Vessel 3 of 3, et ainsi de suite jusqu’à Vessel 6 of 6) | Pour chaque cuve, l’une après l’autre, dans le même format : **How is the vessel heated?** (cases à cocher : None (pas chauffée, comme une Mash Tun glacière), Electric Stove Top, Gas Stove Top, Hot Plate, Turkey Fryer, Brewery Gas Burner, Internal Electric Element, Bottom Heater ; les deux All in One sont seulement pour une cuve ; un Internal Electric Element demande **Where on the vessel?** sous les cases), **What is it used for?** (Boil Kettle (BK), Hot Liquor Tank (HLT), BK and HLT, Mash Tun (MLT)), **Does it have any of these?** (Tangential Inlet, Steam Slayer, Sparge Arm, Sight Glass, Bottom Drain with Skirt, Temperature Probe, et avec un Internal Electric Element, **Heating Element** (où est la résistance ; elle commence sur Back Mid Low Right), et **End Cap (closed fitting)** pour un raccord de cuve fermé : cochez chacune de celles qu’elle a, ou aucune, et choisissez **Where on the vessel** se trouve chacune : les mêmes 10 emplacements à l’avant (Front) et à l’arrière (Back), de High Right à Low Left ; un Sight Glass est seulement à droite ou à gauche (Right ou Left) ; un Bottom Drain with Skirt est toujours dessous, au centre, donc rien à choisir. **📐 Vessel Layout** affiche une cuve exemple avec chaque emplacement, et ceux que vous avez cochés remplis), puis la **taille** de cette cuve et les trois images plus bas. Un Brewery Gas Burner ajoute un brûleur et un allumeur, un Internal Electric Element ou Bottom Heater ajoute une résistance et une sonde. Aussi dans Default settings À partir de la cuve 2, sa première page a **⧉ Copy Vessel 1** (et chaque cuve avant elle) : elle fait de cette cuve une copie exacte (chauffage, usage, ses pièces, sa taille), puis vous passez ses pages et changez ce qui diffère. | non réglé |
| 3 Brewery | **Additional Devices and Fittings** (au-dessus des pièces de chaque cuve) | La page des pièces commence par ce qu’est une IP : la plupart des pièces créent une IP (Initial Point) sur votre cuve, le trou où vous attachez des tuyaux ou des tubes pour faire un manifold. Vous faites le manifold plus tard ; la profondeur s’ajoute plus tard aussi. Cochez chacune de celles qui sont sur votre cuve : elle doit correspondre à une vraie cuve. Les pièces sont Tangential Inlet, Steam Slayer, Sparge Arm, Sight Glass, Bottom Drain with Skirt, Temperature Probe, **Additional Heating Element** (une deuxième résistance, dessinée de l’autre côté), **End Cap (closed fitting)** et, sur une deuxième ligne, **Open Fitting (hole)** (un raccord de cuve laissé ouvert). La première résistance d’un Internal Electric Element se place sous les cases de Heat, pas ici. Après les pièces vient la **taille** de la cuve, puis directement les images (as Built, les IP expliquées, l’aspect final, et **sur le Build Tab** : as Built sans tuyaux à côté de son aspect sur un Build Tab, un petit point rouge à chaque IP) : **les IP expliquées** numérote chaque IP sur la cuve avec sa liste. **↺ Redo** revient aux pièces si vous en avez oublié une ou si une est au mauvais endroit | |
| 3 Brewery | **Cold Side: Number of Fermentors** (tous les Brewer Types, après le Hot Side) | Une case pour un nombre entier de **1 à 9**. Puis pour chaque fermenteur, l’un après l’autre : **What kind of fermentor?** (une image au-dessus de chaque case : Conical, Unitank, Stainless Bucket, Glass Carboy, Plastic Carboy, Corny Keg (pas d’Other : cochez celui qui ressemble le plus au vôtre), et sur une deuxième ligne Stainless Conical Bucket, Plastic Pressure Conical, Plastic Pressure Fermentor, Ceramic Crock, Plastic Jug with Tap, Plastic Drum, Tall Plastic Bucket with Tap and Airlock et Plastic Bucket with Tap), puis **How is it cooled?** avec seulement les façons qui conviennent à ce type (Not Cooled, Fermentation Chamber, Peltier, Manual Ice Bath, Glycol Coil, Glycol Jacket ; Fermentation Chamber et Peltier sont toujours là). Aussi dans Default settings | non réglé |
| 4 Manifold | **The Manifold Interview** et **Number of Pumps** (une page) | La Manifold Interview commence par vos pompes ; les Chillers, le RIMS et le reste viendront plus tard. Une case pour un nombre entier de **0 à 8** : les pompes qui déplacent le moût et l’eau, 0 pour aucune. Aussi dans Default settings | pas défini |
| 4 Manifold | **Pump 1 of 2: Choose the pump that matches Pump 1:** (une page pour chaque pompe, jusqu’au nombre tapé) | Les mêmes images de pompes que **Add Pump** dans le Build Tab (March 809 et 815, Chugger, Blichmann Riptide, Topsflo, KegLand). Cliquez celle qui ressemble à la vôtre (elle s’allume), puis **Next ▶**. Aussi dans Default settings | pas défini |
| 4 Manifold | **Which Cover is on Pump 1?** (une page pour chaque pompe) | Cases à cocher : **None (no cover)**, **Red**, **Yellow**, **Blue**, **Green**, **Purple**, **Orange** ou **White** cover. Chaque pompe est ensuite sur la liste **Match each Device to a Port** de l’étape Interface : **⚙ Set** ouvre la même boîte Add Pump que dans le Build Tab, avec la pompe et le Cover choisis, et **🔨 Save and Build all** la place dans le Build Tab. Aussi dans Default settings | None |
| Default settings (pas demandée pour l’instant) | **Is your brewery a Piped Manifold?** | Oui : vos cuves et pompes sont reliées par des tuyaux fixes et des vannes, comme dans l’exemple 3 Vessel. Non : vous déplacez des tuyaux souples à la main. L’interrupteur **Piped Manifold** de Default settings | No |
| Default settings (pas demandée pour l’instant) | **Pipe size** et **Hose size** (seulement après Piped Manifold Oui) | La taille d’un nouveau tuyau rigide ou souple | 1/2" |
| 5 Interface | **How automated is your brewery?** (en premier à l’étape Interface) | Quatre cases à cocher sur une ligne : **No Automation**, **New to IoT Arduino**, **Know IoT Brewery not Wired**, **Brewery Wired**. No Automation saute le reste de l’étape Interface. New to IoT Arduino reçoit le **Read Me**, puis le **Plan**. Know IoT Brewery not Wired reçoit le **Plan**. Brewery Wired va droit à How many Interfaces. Aussi dans Default settings | pas réglé |
| 5 Interface | **New to IoT Arduino 1 of 9** à **9 of 9** (New to IoT Arduino seulement) | Neuf courts dialogues à lire : Introduction to Arduino; OK. You lost me!; Digital input/output; Analog input and PWM output; OK. I am still totally confused!; One limitation of Arduino Interfaces; Which board to get; Your Plan, and a word on wiring; The Daisy Chain. Des images montrent chaque chose la première fois qu’elle est nommée, et l’image de la Daisy Chain (Brain, Arduino, SSR, Pump) termine le dernier. Next ▶ va au dialogue suivant, puis au Plan. **📖 Read Me (all the pages)** sur chaque dialogue montre les neuf ensemble sur une page, à relire ou 🖨 imprimer | |
| 5 Interface | **Plan: Only Click One Box** (New to IoT Arduino et Know IoT Brewery not Wired) | Neuf cases à cocher, une par ligne, la case à droite : de **I am a novice brewer and do not want or need automation.** à **I am an All Grain Brewer and my Brewery is wired for IoT.** Cochez celle qui vous va le mieux. Aussi dans Default settings | pas réglé |
| 5 Interface | **Plan: Not every Brewer wants or needs Automation** (les quatre qui n’ont besoin d’aucune Automation) | Une page à lire : Skynet aide quand même une brasserie sans Automation, et vous pouvez ajouter une pièce à la fois plus tard. Next ▶ continue | |
| 5 Interface | **Plan: 4. Pumps are Better!** (tous ceux qui ont le Plan) | Une page à lire : comment OakBarn Brewery a grandi, ses Brewery Paradigms, et pourquoi la construction commence par une vanne manuelle à la sortie d’une marmite. Next ▶ continue | |
| 5 Interface | **Plan: Manual Valves** (tous ceux qui ont le Plan) | Une page à lire : Skynet ne peut pas bouger une vanne manuelle, mais il demande si vous l’avez ouverte ou fermée, et une commande vocale peut répondre. Next ▶ continue | |
| 5 Interface | **Manual Valves: Vessel 1** (tous ceux qui ont le Plan ; une page pour chaque Outlet et Tangential Inlet des cuves réglées à l’étape Brewery) | Cases à cocher : **Manual Butterfly**, **Manual Butterfly with Elbow**, **Manual Ball Valve**, **Manual Ball Valve with Elbow**, **None**. Cochez aussi **Quick Disconnect (QD) on its end** s’il y en a un. Pas de vanne, ou une vanne motorisée : None, ou Skip (une vanne motorisée s’ajoute sur l’onglet 🔨 Build). Build all met la vanne, et le QD, sur la cuve. Aussi dans Default settings | non réglé (pas de vanne) |
| 5 Interface | **How many Interfaces** (chaque réponse sauf No Automation) | Une case pour un nombre entier de **1 à 9** : les cartes (comme un Arduino Mega, un ESP32 ou un Raspberry Pi) que vous avez, ou prévoyez d’avoir. Aussi dans Default settings | pas réglé |
| 5 Interface | **Interface 1 of 2, puis Interface 2 of 2** (une page pour chaque Interface, jusqu’au nombre tapé) | **➕ Add Interface 1** ouvre **Add Interface**, la même fenêtre que pour ajouter une carte dans un Schema : son nom (Name), Interface ID, Board, Connection, USB Port ou Network address et Board Settings. **Add** la garde dans vos réponses ; la page l’affiche ensuite, avec **✎ Change Interface 1**. Skynet la crée quand votre brasserie est construite. Chaque Interface a besoin de son propre nom et de son propre Interface ID. Skip la configure plus tard | non réglé |
| 5 Interface | **Match each Device to a Port** (après les Interfaces, quand une cuve ou un fermenteur a des Devices) | Une liste de chaque Device dont vos réponses ont besoin : une résistance (Heating Element, et une Additional Heating Element), une sonde (Temperature Probe), une vanne de brûleur à gaz et un allumeur (Gas Burner Valve, Igniter), et pour un fermenteur refroidi sa Fermentation Chamber, son Peltier ou sa Glycol Valve avec sa sonde. **⚙ Set** ouvre la même fenêtre **Add Device** que dans une construction : son Label, son Interface (une des vôtres, des pages d’avant), son Port (seulement les Ports libres qui lui conviennent ; une sonde DS18B20 prend un 1-Wire Index), son Tab et son nom (Name). Son **💾 Save** la remet sur la liste comme **✔ SAVED**, pour passer à la suivante ; **✎ Change** la rouvre. Un Port enregistré pour un Device n’est pas offert au suivant. Une fois toutes enregistrées (SAVED), la page suivante les construit. Skip les associe plus tard | non réglé |
| 5 Interface | **Save and Build your Brewery** (la dernière page Interface, quand vous avez des cuves côté chaud) | Où votre brasserie est construite : **A new Schema (most common)**, un nouveau Schema avec son nom, ou **Add to the Schema loaded now**, le Schema chargé maintenant. **Left to right on the Build Tab** liste vos cuves : **◀** et **▶** déplacent une cuve à gauche ou à droite, pour qu’elles aillent sur le Build Tab dans l’ordre voulu. Rien n’est construit avant de cliquer **🔨 Save and Build all** : il enregistre vos réponses, crée le nouveau Schema (ou utilise celui-ci) avec vos Interfaces, puis construit chaque cuve une à la fois, de gauche à droite, avec chaque Device sur son IP, tel qu’enregistré (SAVED) sur la liste des Devices (son nom, son Interface et son Port). Un Device sans IP sur une cuve (une Gas Burner Valve, un Igniter, le refroidissement et la sonde d’un fermenteur) va sur le Build Tab sous sa cuve ou à côté. Ensuite raccordez-les avec des tuyaux et faites Save, ou **✅ Finish Build ...**, comme pour toute construction. Chaque Device doit d’abord être SAVED. **Next ▶** continue sans construire, mais seulement quand vous ajoutez au Schema chargé : pour **A new Schema**, Skip et Next ▶ montrent ⛔ et **🔨 Save and Build all** est le seul moyen de continuer | Un nouveau Schema |
| 6 Other Defaults | **Brewery Name** (Patrons seulement) | Le nom en haut de chaque Tab | Skynet Panel |
| 6 Other Defaults | **Airport** | L’aéroport (code OACI, par exemple KDFW) dont le bulletin météo donne la pression de l’air pour la température d’ébullition. **Test** le récupère tout de suite | vide : air standard |
| 6 Other Defaults | **Elevation** | L’altitude de votre brasserie, en pieds (US) ou en mètres (Metric) ; gardée en mètres | vide |
| 7 Recipe Defaults | **Yeast Starter** | Pour information : PreBrew vous le rappelle un jour ou deux avant | No |
| 7 Recipe Defaults | **Batch Size** | La quantité de bière d’une nouvelle Recipe, dans le fermenteur, en gallons (US) ou en litres (Metric) ; gardée en litres | 5 gallons (18,9 litres) |
| 7 Recipe Defaults | **Mash Profile** (All Grain seulement) et **Boil Profile** | Les Profiles avec lesquels une nouvelle Recipe commence | Single Step, Batch Sparge et le Boil Profile de 60 minutes de Skynet |
| 8 Help Language | **Help language** | Anglais ou français pour les pages d’aide et les bulles, dans ce navigateur. Dès qu’une User Language est sur ce Brain (? Help > 🌐 Languages), elle est aussi un choix | English |

**Cases à cocher après Brewery** : chaque question à partir de 4 Manifold avec Oui/Non ou une courte liste de choix est en **cases à cocher** (Yeast Starter, Boil Profile, Help language et Mash Profile). Les cases à cocher n’ont pas de limite fixe, mais une page ne dépasse jamais l’écran : une longue liste va sur deux rangées, et une liste à laquelle vous ajoutez (Mash Profile, Boil Profile, Help language) devient une **liste déroulante** au-delà de 8. La fenêtre est assez large pour 8 cases à cocher sur une ligne. Un libellé peut aller jusqu’à 4 lignes. Cocher ne fait pas avancer : Next ▶ (ou Click to proceed) le fait, et il porte le ⛔ tant qu’aucune case n’est cochée. Ces questions ne sont pas obligatoires, donc **Skip** fonctionne, et la ligne « Skip keeps Skynet's answer » sous les cases dit ce que Skip garde. Les réponses tapées (Airport, Elevation, Batch Size) restent des champs à remplir.

**Click to proceed** : chaque question se termine par **Click to proceed: Next ▶** en bas (avec le ⛔ sur une question obligatoire pas encore répondue). Chaque page a la même taille, donc Next ▶ reste à la même place et votre souris est prête à cliquer.

L’étape Recipe Defaults règle seulement ce avec quoi une nouvelle Recipe commence. Un jour de brassage demande sa propre Recipe dans le
**Recipe Interview**.

## Les Brewer Levels {#the-brewer-levels}

Chaque niveau a tout ce qu’a le niveau du dessous. Les questions Brewery Vessels (dans l’entretien et dans Default settings) le calculent.

1. **Stove Top, One Pot, No Outlet** : une marmite sur la cuisinière ; vous versez ou siphonnez.
2. **Stove Top, One Pot, Manual Outlet** : une marmite avec une vanne à bille en bas sur le côté.
3. **Stove Top with Pump** : une marmite sur la cuisinière et une pompe.
4. **All In One** : une cuve électrique avec panier et pompe intégrés.
5. **Two Vessel, One Pump** : une Mash Tun (parfois une glacière) et une Kettle.
6. **Two Vessel, Two Pumps**.
7. **Three Vessel** : HLT, Mash Tun et Kettle, une pompe.
8. **Three Vessel, Recirculating** : HERMS ou RIMS, deux pompes, vannes motorisées.
9. **All Grain Plus** : trois cuves ou plus, fermenteurs régulés, vannes motorisées, une rampe d’eau du robinet (Supply Manifold).

Le New Schema Interview démarre un nouveau Tab de brassage sur le Level qui correspond à votre Brewer Level.

## Où les réponses sont gardées {#where-the-answers-are-kept}

Chaque réponse est aussi sur **☰ Menu > Default settings** (règle 2.42), la même valeur enregistrée : changez-la là à tout moment. La
langue de l’aide est aussi dans la fenêtre d’aide **?**. Relancer le Setup Interview commence sur vos réponses enregistrées et sur
la première question qui n’est pas verte ; il ne change rien avant ✔ Finish (ou Close, qui enregistre les réponses données).

**Le relancer après ✔ Finish.** Une fois ✔ Finish pressé, relancer l’interview commence sur la première question et ne saute rien.
Les réponses **Brewery**, **Manifold** et **Interface** sont déjà construites dans votre Brewery Schema : elles s’affichent avec un ⛔ et ne peuvent
pas être changées là (◀ Back et Next ▶ passent toujours par elles). Pour recommencer, la première page Brewery a **🆕 Start a new
Brewery Schema** : les réponses Brewery, Manifold et Interface recommencent, vides, pour un nouveau Brewery Schema. Vos Schemas restent tels
quels. Toutes les autres étapes (Units, Brewer Type, Other Defaults, Recipe Defaults, Help Language) peuvent toujours être changées.

**Le Brewery Build.** Les réponses Brewery (Number of Hot Side Vessels, How is the vessel heated?, Choose the pot et celles qui
suivent) sont aussi gardées ensemble comme votre **Brewery Build**, avec le Brewer Level qu’elles donnent. Seules les réponses qui
vont ensemble y entrent : avec trois cuves, How is the vessel heated? (une question pour une seule cuve) est laissée de côté. À la
fin de l’entretien, le Brewery Build sert à construire votre brasserie à partir
de vos réponses. Changer une réponse Brewery dans Default settings change aussi le Brewery Build.
