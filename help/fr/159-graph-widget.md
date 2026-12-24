# Widget Graph {#graph-widget}

Un **Graph Widget** dessine un **graphique en ligne dans le temps** sur un Tab, par exemple la température de votre fermenteur sur les 5 derniers jours, ou la
densité d'un iSpindel sur 2 semaines (Règle Skynet 1.26). Il s'appelait autrefois le Chart Widget.
Chaque Graph dessine jusqu'à **deux** Devices ou Widgets :

- Le **Channel 1** utilise l'axe de **gauche**.
- Le **Channel 2** utilise l'axe de **droite**, donc une température et une densité peuvent partager un Graph.

Les lignes viennent des lectures gardées dans la **base de données de brassage** (voir [Base de données et .API sur chaque Device et Widget](98-database-and-api)). Un Device ou Widget
doit être **envoyé à la base de données** (sa case **Database**, par exemple Every 1 minute), sinon sa ligne reste vide, et le Graph le dit.

## En ajouter un {#add-one}

**Edit layout > Add Widget > On-screen controls > Graph (a line graph of recorded readings)**. Il commence à 610 x 190 pixels avec un
Span d'1 heure. Double-cliquez dessus pour ses Properties.

## Ses Properties {#its-properties}

| Properties | Ce qu'elle fait | Attribut de Process |
|---|---|---|
| **1. Label** | Le titre au-dessus du graphique (jamais vide) | `.label` |
| **Channel 1 (left axis)** | Le Device ou Widget dessiné. Le ⬢ à côté : **Draws** (sa lecture, ou la température d'un hydromètre), **Auto scale** (l'axe s'ajuste aux lectures), **Axis lowest** et **Axis highest** (quand Auto scale est désactivé), **Line color**, **Axis color** | `.ch1element`, `.ch1value`, `.ch1autoscale`, `.ch1ymin`, `.ch1ymax`, `.ch1linecolor`, `.ch1axiscolor` |
| **Channel 2 (right axis)** | La même chose pour la seconde ligne | `.ch2element` ... `.ch2axiscolor` |
| **Span (seconds)** | Jusqu'où le graphique remonte : 3600 = 1 heure, 86400 = 1 jour, 432000 = 5 jours. Le ⬢ à côté : **Grid lines across** (lignes horizontales), **Grid lines up and down** (lignes verticales, 0 = aucune) et la **Time axis color** | `.spanseconds`, `.hgridlines`, `.vgridlines`, `.xaxiscolor` |
| **Refresh interval (seconds)** | À quelle fréquence le graphique est redessiné avec les lectures les plus récentes | `.refreshinterval` |

Comme tout Widget, il a aussi un Tab, X, Y, Width, Height, Visible, Hidden Locked et Lock.

## Températures {#temperatures}

Une ligne de température et son axe s'affichent dans vos **Units** (☰ Menu > Settings > Units) : °F en US Standard, °C en Metric.
Vous tapez aussi **Axis lowest** et **Axis highest** dans vos Units ; Skynet les garde en °C, comme tous les nombres qu'il garde
(Rule 2.59), donc changer d'Units ne déplace jamais la ligne.

Un **hydromètre** a deux lectures. Sa densité est tracée, sauf si **Draws** du Channel est réglé sur **A hydrometer's temperature**.
Tant qu'un Graph trace la température d'un hydromètre, cette température est envoyée à la base de données avec sa densité, aux
mêmes moments. Un hydromètre sur les deux Channels trace sa densité à gauche et sa température à droite.

Un Process peut changer un Graph pendant qu'il tourne, par exemple :

```
wgt_GPH_Conical_CT.spanseconds = 86400
wgt_GPH_Conical_CT.ch1element = "BS_62_AI_S_Ferm~Temp_CT"
wgt_GPH_Conical_CT.ch1linecolor = "#00B050"
```

(Ici le graphique montre 1 jour, dessine la température du fermenteur et la trace en vert.) Un Graph créé avant le nouveau nom garde son ancien nom (`wgt_CHT_...`) et marche de même ; les noms déjà créés ne changent jamais
d'eux-mêmes (Règle 3.5).

## Remplir le Tab, et Download CSV {#fill-the-tab-and-download-csv}

Chaque Graph a deux petits boutons en bas à droite (pas pendant que vous modifiez la mise en page) :

- **⛶** remplit la zone du Tab avec ce Graph, pour que ses lignes soient faciles à lire. **⛶** à nouveau, **✕** ou **Échap** ramène le
  Tab. Cela ne change que ce que cet écran montre, jamais la mise en page enregistrée.
- **⬇ CSV** télécharge les lignes de ce Graph sur le temps qu’il montre, en fichier .csv : une ligne par pas de temps égal, chaque valeur
  remplie sur chaque ligne (la courbe d’un tableur n’a donc pas de trou), chaque lecture dans vos Units avec son unité dans le titre.

## Vos Graphs importés {#your-imported-graphs}

Quand votre brasserie est configurée à partir du fichier de l’Importer, **🔨 Save and Build all** fait aussi un Tab **Graphs** avec les
Graphs (Charts) de votre fichier importé : chacun avec ses propres lignes, sa durée, sa taille et son nom. Seuls les Graphs dont les éléments ont été
importés sont faits ; une ligne dont l’élément n’est pas dans le Schema reste vide. Un Graph dont le nom ne correspond pas à ses lignes
garde son nom : changez son Label si vous voulez. Un Graph déjà fait n’est pas fait deux fois, aussi par ☰ Menu > Import my Workspaces and
Scripts plus tard.

## À la voix {#by-voice}

Un Graph dont le .API est actif a une commande vocale : **Open** et sa Voice Command, comme **Open Blue Tilt Graph** (le mot Graph n’est
pas dit deux fois). Tous les écrans qui montrent les Tabs passent sur son Tab et le Graph remplit le Tab. **Close Graph** ramène le Tab
([Commandes vocales réservées](251-reserved-voice-commands)).
