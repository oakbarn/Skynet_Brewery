# Importer : les pages des éléments et des Widgets {#importer-the-item-and-widget-pages}

Le BruControl Importer ([aide 143](143-brucontrol-importer)) pose des questions sur chacun de vos éléments en petites pages, une sorte à la fois.
Chaque page marche de la même façon, et chaque réponse est gardée un instant après que vous l'avez donnée, donc vous pouvez fermer l'Importer et continuer plus tard.

## Les colonnes de chaque ligne {#the-columns-on-every-line}

Ce que vous ne pouvez pas changer (nom BruControl, Display Name, Interface, Port, Skynet Name ...) est en gris ; les cases que vous pouvez changer ne le sont pas.

| Colonne | Ce que c'est |
|---|---|
| Display Name | les mots que BruControl montrait avec l'élément ; grisé quand il n'y en avait pas (alors son nom BruControl est montré) |
| Label | vos propres mots pour lui (HLT, Mash Tun ...). Il commence avec le Display Name. S'il n'y en a pas, il commence avec un Label simple tiré du nom BruControl (MB_66_sm6004_BK_Meter_B1 commence en sm6004 BK Meter), ou le type et un numéro (Flow Meter 1) quand il ne reste rien de lisible (un type général comme Digital Output garde le nom BruControl, avec des espaces) ; changez-le ici. C'est le Label dans Skynet, la Voice Command est faite avec lui, et c'est une partie de son Suggested Name. Jamais vide |
| Show | coché : le Label est affiché avec lui sur le Tab. Il commence comme BruControl affichait le nom |
| Skynet Name | le nom Skynet proposé fait avec votre Label ; il change pendant que vous tapez |
| Import | coché au départ : l'élément est importé. Décochez-le pour laisser l'élément complètement de côté, hors du Schema et du fichier d'import (sa ligne est grisée, et son Label peut rester vide) |

Les pages **Pumps** et **Electric Temperature Control** commencent par une note sur le Label (c'est en général aussi la Voice Command). Plusieurs Elements
BruControl sur un même Port (par exemple un Hysteresis et un PWM) font un seul Heating Element, montré comme **HE** avec leurs noms BruControl dessous ;
son Display Name est les mots du vessel + Heating Element (Big Mac Heating Element).

Il n'y a pas de case « tout cocher », exprès. Chaque élément doit être regardé : un nom BruControl est souvent un code que seul son constructeur
connaît, comme `M_6_B_1`, alors que son Label devrait dire ce qu'il est dans votre brasserie, comme *HLT*.

Quand une page s'ouvre, sa première case Label a le curseur (la première vide, s'il y en a une), pour taper tout de suite. Aucun Label ne peut
être vide, sur toutes les pages, les pages des Widgets aussi : décochez **Import** pour laisser un élément de côté. Une case marquée **(optional)** peut rester vide ; toutes les autres cases doivent être remplies. Une case n'est nécessaire que quand le
programme ou la carte en a besoin pour marcher, comme les Pulses d'un débitmètre à effet Hall. Une information qui n'a pas de place dans Skynet n'est pas demandée. Une case nécessaire seulement pour certains types est grisée pour les autres ; pour un type qui en a besoin, la laisser vide fait apparaître une
fenêtre, donc vous la remplissez ou vous quittez la page avec **◀ Back**. Chaque liste commence à **Pick one…** (Choose Probe pour un Probe Type) et ne contient que les propres choix du Skynet Panel.
**Accept ▶** marque une case vide en rouge et vous dit combien il y en a.

## Les pages des Widgets {#the-widget-pages}

Elles viennent juste après **Your Tabs**. Les **Application Elements** de BruControl (des choses sur un Workspace qui ne sont pas câblées à une carte) deviennent
le Widget Skynet qui fait le même travail :

| BruControl | Skynet |
|---|---|
| Timer | Timer Widget |
| Alarm | Alarm Widget |
| Toggle Switch | Switch Widget |
| Button | Button Widget : un Bouton lumineux qu'un appui ne fait que mettre sur ON ; un Processus le remet sur OFF (comme dans BruControl) |
| Script | Process Widget ([aide 173](173-process-widget)) : montre son Process avec Start / Stop ; un clic le démarre ou l'arrête |
| Graph (Chart) | Graph Widget ([aide 159](159-graph-widget)) |
| Inspector | aucun : il reste un Placeholder gris |

La première page liste chaque sorte de Widget Skynet et combien des vôtres en deviennent un. Puis il y a une page pour chaque sorte trouvée sur
les Tabs que vous importez, donc *Timers (1 of 1)* quand les Timers sont la seule sorte.
Le Suggested Name d'un Widget est `wgt_`, sa sorte, le Label et l'ID du Tab, par exemple `wgt_TMR_Mash~Timer_BH`.

## Les pages des éléments {#the-item-pages}

Une page chacune, dans cet ordre : **Pumps, Electric Temperature Control, Gas Burners (avec sa section Igniters), Temperature Probes, Valves, Flow Meters, pH Meters, Pressure Sensors
(PSI), Hydrometers, Volume Meters, Floats, Digital Inputs, Ferment Heating, Ferment Cooling, Other items.**

- Une page liste seulement les éléments trouvés dans votre fichier de configuration : aucune ligne en plus n'est ajoutée ici. Une page où aucun n'est trouvé
  est sautée : Next passe directement à la suivante, et le résumé (Summary) liste les pages sautées (si vous en avez, ils sont faciles à ajouter dans Skynet). Seule la page **Vessels** peut ajouter une cuve que l'Importer a manquée.
- **Belongs To** déplace une ligne vers la page où elle va, par exemple un débitmètre arrivé dans Other items.

| Page | Elle demande |
|---|---|
| Pumps | Rien de plus : seul ce qui arrive dans Skynet est demandé. Le modèle, la puissance et le Control d'une pompe se règlent dans Skynet, sur la pompe quand on clique dessus |
| Electric Temperature Control | Les résistances et refroidisseurs électriques. **Direction** : Heating ou Cooling (deviné d'après le nom ; dans Skynet il règle le signe de l'Offset d'Hysteresis, moins chauffe, plus refroidit), **Primary Control** (elle démarre sur la méthode avec laquelle BruControl la commandait), avec les mots du Panel : Direct, PWM, Duty Cycle, Hysteresis, PID, Deadband, Precise |
| Gas Burners | Seulement **Comes in as** à droite du Port. Chaque élément nommé pour le gaz, un brûleur ou le propane vient ici, et arrive comme un seul **Gas Burner** (le Port de sa vanne de gaz), le Bundle Skynet qui a sa Gas Valve, son Igniter et sa Method dans un seul Device. **Comes in as** choisit sa Method : **Gas Burner: Direct (On / Off)**, **Hysteresis**, **Duty Cycle** ou **Integrated** (un brûleur qui se commande et s'allume lui-même). Il commence sur la façon dont BruControl le faisait marcher (PID ou Deadband arrivent en Hysteresis, ses réglages gardés) ; sa sonde reste pour la Flame Out. Son Gas Type, son Igniter et son Gas Valve Type se règlent dans Skynet, sur le Gas Burner quand on clique dessus |
| Igniters (une section de la page Gas Burners) | Seulement **Gas Burner it lights** à droite du Port. Chaque sortie nommée pour un allumeur ou une étincelle vient ici et arrive comme un allumeur électronique, **DO@Igniter**, sur son propre Port. Choisissez le Gas Burner qu'il allume (il commence sur le brûleur nommé pour la même cuve) : il devient l'Igniter intégré de ce Burner, garde son propre Port, et fait l'étincelle quand le Burner s'allume. Laissez-le sur Pick one… s'il n'allume aucun Gas Burner que vous importez |
| Temperature Probes | **Probe Type** (nécessaire), la propre liste du Skynet Panel, qui commence à Choose Probe : DS18B20, PT100, PT1000, les thermocouples, les thermistances NTC, LM35, TMP36. Une sonde qui garde la sorte de BruControl garde l'étalonnage de BruControl |
| Valves | **Valve type** (obligatoire) : **Motorized Valve Controlled By Skynet** ou **Manual Valve**, comme dans le Panel. Chaque ligne commence remplie, même une vanne déplacée ici depuis une autre page. Une Manual Valve garde son Port, pour pouvoir revenir en arrière plus tard, comme dans le Panel |
| Flow Meters | **Pulses per unit** (facultatif, d'après la fiche technique du débitmètre), pour un débitmètre à impulsions |
| pH Meters | **Device type** (facultatif) : la liste des capteurs analogiques du Panel (pH probe board, Analog input 0-5 V ...) |
| Pressure Sensors (PSI) | **Device type** (facultatif) : les listes des capteurs analogiques et des entrées numériques du Panel ; **Value at highest signal** (facultatif) |
| Hydrometers | **Hydrometer type** (nécessaire : les Templates du Panel, Tilt, iSpindel, RAPT Pill, PLAATO ...), la **Color** d'un Tilt ou le **Hardware ID** de toute autre sorte (nécessaire). Les trois vont sur l'hydromètre Skynet (son Template, sa Tilt Color et son Hardware ID) |
| Volume Meters | **Device type** (facultatif) : la liste des capteurs analogiques du Panel (Level transmitter 4-20 mA ...) ; **Value at highest signal** (facultatif) |
| Floats | **Contact** : Normally Closed ou Normally Open (nécessaire). Dans Skynet, un flotteur est un Float / level switch (FULL / LOW), et Normally Closed le rend Active Low |
| Digital Inputs | **Device type** (nécessaire) : la liste des entrées numériques du Panel (Switch, Push button, Toggle button, Momentary DIN / Pulse button, Latching input ...) |
| Ferment Heating | Le chauffage d'un fermenteur (ceinture, bande ou tapis chauffant), nommé pour un fermenteur (Ferm1Heat ...) ou utilisé avec un refroidisseur sur la même sonde. **Primary Control**, comme sur Electric Temperature Control ; il chauffe |
| Ferment Cooling | Le refroidisseur d'un fermenteur (congélateur, réfrigérateur, vanne de glycol ou refroidisseur), nommé pour un fermenteur (Ferm1Cool ...) ou utilisé avec un chauffage sur la même sonde. **Primary Control**, comme sur Electric Temperature Control ; il refroidit, donc Hysteresis est recommandé. Un chauffage et un refroidisseur sur la même sonde sont menés comme un seul Fermentor Control (**Dead Band**). Le fermenteur auquel chacun appartient se règle dans le Setup Interview |
| Other items | Rien de plus : Label, Show, Belongs To et Import |

Chaque liste est **la propre liste du Skynet Panel, avec les mêmes mots**, et chaque réponse est réglée sur le Device Skynet, de la même façon
que le menu Add du Panel la règle. Une case pour laquelle le Panel n'a pas de place n'est pas demandée.

## Primary Control (Electric Temperature Control) {#primary-control-electric-temperature-control}

Chaque ligne a une liste déroulante **Primary Control** (commande principale), comme dans le Skynet Panel : **On/Off, Speed (PWM), Duty Cycle, Hysteresis, PID, Deadband ou
Precise**. C'est la façon dont l'élément est commandé. Pour une résistance, c'est la méthode
avec laquelle elle démarre, la seule dont l'Importer a besoin : toute autre méthode peut être choisie à tout moment dans Skynet, sur la résistance
quand on clique dessus, ou par un Process. Son premier choix est **Direct**, tout ou rien.

Une méthode qui n'est pas recommandée dit d'abord pourquoi, avec un bouton **Use it anyway** (l'utiliser quand même) :

- **Une résistance :** Speed (PWM) est pour une pompe, un ventilateur ou un moteur ; une résistance sur une broche PWM est commandée par Duty Cycle, PID, Deadband ou Precise.

Une résistance démarre dans la méthode choisie sous Primary Control. Toute autre méthode est là pendant le fonctionnement : cliquez dessus dans Skynet et choisissez-en une autre d'un seul bouton.

**Un système de refroidissement** (congélateur, réfrigérateur ou refroidisseur à glycol) ne doit pas faire de **cycles courts**, c'est-à-dire remettre son compresseur en marche et l'arrêter à nouveau en quelques minutes. Commandez-le par Hysteresis avec un Offset assez large et un délai d'enclenchement (On delay), jamais par PWM ni par un Duty Cycle rapide.

Avec **Direction** Cooling, la liste Primary Control marque **Hysteresis (Recommended)** et PWM, Duty Cycle, PID, Deadband et Precise
**(not recommended)**, comme dans le Skynet Panel. En choisir un, ou passer une ligne à Cooling quand l'un d'eux est choisi, affiche une **mise en garde rouge**
sur les cycles courts une fois, avec un bouton pour le garder quand même. Une résistance (Direction Heating) n'a pas de marque. Une résistance et un
refroidisseur sur la même sonde sont commandés ensemble par un seul **Fermentor Control** : leur Primary Control affiche **Dead Band (heat and cool, 2 Ports) (Recommended)**.

⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil en électricité. Consultez un électricien qualifié.
