# Dimensionner une cuve par ses gallons {#vessel-sizing-by-gallons}

Les cuves se dimensionnent à leur façon, **seulement les Vessel Widgets et les Vessel Devices** :
pour eux, cela remplace les poignées de redimensionnement habituelles, `.width` et `.height`, et les marques pâles.

## Gallons

Chaque Vessel Widget a un champ **Gallons** (**Liters** quand ses Units sont Metric). C'est un des premiers champs de Vessel Widget
Properties, donc une nouvelle construction depuis un Template le demande juste après le Label. Un Vessel Template commence à **10 gallons**, Templates Skynet et
User de même, et le nombre peut être changé.

**La taille suit le volume**, comme grandit une vraie marmite : deux fois plus de gallons donne environ 1,26 fois plus de largeur et de hauteur.

| Gallons | Taille sur le Tab (pas encore de Master) |
| --- | --- |
| 1 | 197 x 237 |
| 5 | 337 x 405 |
| 10 | 424 x 511 |
| 15 | 486 x 584 |
| 20 | 535 x 643 |

## Method : Proportional ou Diameter {#method-proportional-or-diameter}

- **Proportional :** la forme est celle de la cuve simple Skynet, le **One Gallon start** de **197 x 237** pixels. Une cuve plus grande garde
  ce rapport largeur / hauteur.
- **Diameter :** tapez son **Diameter** et sa **Height** (pouces, ou cm en Metric). Elle est dessinée à sa **taille réelle** : ils donnent sa
  forme (une cuve aussi large que haute est dessinée carrée) et sa grandeur. Les gallons annoncés peuvent être faux, donc les Gallons que vous tapez
  sont gardés comme ce qu'elle contient mais ne changent jamais le dessin. **Calculated Volume** (lecture seule) montre ce que contient vraiment une cuve de ce Diameter
  et de cette Height.

Le **Dead space** (ce qui reste au fond) et le **Safe Element Volume** (le moins de liquide qui couvre sa résistance chauffante) sont
aussi gardés avec la cuve.

## Largeur, hauteur et Keep Proportional {#width-height-and-keep-proportional}

Chaque cuve a sa propre **largeur** (Width) et sa propre **hauteur** (Height) sous **Label and place** dans ses Properties, avec une
case **Keep Proportional** (cochée au départ). Elles donnent la taille du dessin sur le Tab, jamais sa vraie hauteur, son diamètre ou
son volume.

- **Keep Proportional coché :** tapez une largeur et la hauteur se remplit pour garder sa forme, ou tapez une hauteur et la largeur se
  remplit. La cuve et tout ce qui est dessus (ses IPs, raccords, vannes, chaînes, Sparge Return et les appareils posés dessus)
  rapetissent ou grandissent ensemble. Un tuyau souple venu de l'extérieur se plie pour rester branché ; un tuyau rigide venu de
  l'extérieur se détache (une extrémité rouge : 🔗 Rejoin ends le rebranche).
- **Décoché :** largeur et hauteur sont libres, comme pour tout autre appareil ou widget. La cuve s'étire ; ses IPs gardent leur place
  sur elle et ses vannes et chaînes restent branchées dessus.
- Tirer un coin en Edit layout suit la même case.
- De nouveaux gallons ou une nouvelle méthode la redessinent à l'échelle de son Tab.

## Emplacements Not Placed : cachés jusqu'à Show All {#not-placed-spots-hidden-until-show-all}

Un emplacement **Not Placed** (aide : Vessel Widget) est caché partout, même sur le 🔨 Build Tab. Dans Vessel Widget Properties,
appuyez sur **👁 Show All** pour lister les emplacements Not Placed, afin d'en activer un, et pour montrer des marques pâles là où ils iraient. Appuyez sur
**🙈 Hide Not Placed** pour les cacher de nouveau. Ils sont cachés à nouveau quand les Properties se ferment.
