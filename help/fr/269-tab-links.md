# Liens entre onglets {#tab-links}

Un **Tab Link** relie un tuyau ou un boyau d'un onglet à un tuyau ou un boyau d'un autre onglet. Utilisez-le
quand un seul vrai tuyau ou boyau va d'un équipement montré sur un onglet à un équipement montré sur un autre, par exemple du
refroidisseur du Hot Side aux fermenteurs de l'onglet des fermenteurs, ou d'un onglet pour vos autres cuves au Hot Side.

Deux Tab Links avec le même **Link name**, un sur chaque onglet, sont un seul tuyau ou boyau. Le flux entre sur un onglet et sort sur
l'autre, donc les couleurs de flux continuent sur l'autre onglet. Skynet ne dessine pas de jet à un Tab Link.

## Ajouter une paire {#adding-a-pair}

1. En Edit layout, choisissez **Tab Link** dans **Add equipment** (ou dans la liste des IP, raccords et bouchons). Il commence sur le
   🔨 Build Tab avec un Link name comme **Link_1**. Placez-le sur son onglet avec **Finish Build**.
2. Ajoutez un deuxième Tab Link et placez-le sur l'autre onglet. Quand un Tab Link n'a pas encore de partenaire, le nouveau prend son
   Link name.
3. Reliez un tuyau ou un boyau à chacun, comme à n'importe quel IP.

Sous chaque Tab Link, Skynet montre l'onglet vers lequel il va. Sur un onglet en marche, cliquez dessus pour ouvrir cet onglet.

## Tirer un boyau vers un autre onglet {#drawing-a-hose-to-another-tab}

Pendant que vous tirez un boyau, cliquez sur le bouton d'un autre onglet en haut (ou glissez le bout libre d'un boyau sur ce bouton). Skynet :

- termine le boyau sur cet onglet à un nouveau Tab Link, du côté le plus proche ;
- ouvre l'autre onglet, avec le Tab Link partenaire du côté opposé, dans un espace libre ;
- y dessine le même boyau qui arrive de là, avec assez de boyau pour saisir son bout libre et le mettre où il va.

Un boyau à raccord rapide reste un boyau à raccord rapide sur l'autre onglet. **Undo** (Ctrl+Z) annule le tout.

Un long boyau à raccord rapide reçoit un point de courbure bleu tous les 200 px, pour qu'il y en ait toujours un à portée pour le saisir et
le glisser. Changez l'intervalle dans ☰ Menu > Default settings, **QD Hose Bend Dot every (px)**.

## Un seul partenaire {#one-partner-only}

Un Tab Link a exactement un partenaire. Pour plusieurs fermenteurs, mettez des tés et une vanne pour chacun après le Tab Link, comme
dans un vrai collecteur, ou déplacez un boyau à raccord rapide de l'un à l'autre. Un Manifold Set peut ouvrir et fermer des vannes sur
les deux onglets.

Un Tab Link avec **⚠ Open end** dessous n'a pas de partenaire. Il est dessiné comme un bout ouvert, comme un boyau qui pend : ce qui
arrive jusqu'à lui coule dehors. Une vanne fermée ou un clapet anti-retour avant lui arrête le débit, et un bouchon sur lui le ferme. Il a
un anneau orange (rouge en Edit layout). Rien n'est demandé et aucune pompe n'est arrêtée. Son aide au survol dit pourquoi il n'a pas de
partenaire :

- aucun autre onglet n'a de Tab Link avec ce Link name ;
- plus de deux Tab Links ont ce Link name ;
- les deux sont sur le même onglet.

## Le modifier {#changing-it}

- **Link name** : changez-le dans les Properties du Tab Link. Son partenaire prend le même nouveau nom.
- **Supprimer** : l'autre bout reste, comme **⚠ Open end**.
- **Copier** : donnez à la copie son propre Link name.

## Un boyau à raccord rapide sur un Tab Link {#a-quick-disconnect-hose-on-a-tab-link}

Un boyau à raccord rapide peut pendre d'un Tab Link et être déplacé d'un fermenteur à l'autre, ou être relié à un Tab Link par un
Process, comme à un raccord rapide ou à une cuve :

```
Hose_1.connect = FV_1
Hose_1.connect = Link_2
```

La première ligne met le bout libre du boyau dans le haut de FV_1, la deuxième sur le Tab Link nommé Link_2.

Le boyau et le Tab Link doivent être sur le même onglet. Le jour de brassage attend que vous appuyiez sur **Done** après avoir déplacé
le boyau.

## La vérification du fermenteur et le boyau {#the-fermentor-check-and-the-hose}

Quand l'onglet d'un fermenteur a un boyau à raccord rapide, le **Fermentor check** du Hot Side, avant l'envoi du moût, a une ligne pour
lui (voir la page Brew Process) :

- **Hose_1 (Quick Disconnect hose) is connected to FV 1's fitting QD_1.** ou **... is inside the top of FV 1.** quand il y est
  dessiné. Sur un raccord ou dans le haut, les deux sont en place ;
- **Hose_1 is inside the top of FV 2: put it on FV 1's fitting QD_1.** quand il est dessiné ailleurs (sans raccord rapide sur le
  fermenteur : **put it inside the top of FV 1**). Déplacez le vrai boyau et appuyez sur **Done** : Skynet déplace aussi son dessin.

Les boyaux, tuyaux, vannes et raccords fonctionnent de la même façon sur chaque onglet : un boyau à raccord rapide se
branche sur le raccord rapide d'un fermenteur comme sur le Hot Side.

Avec deux boyaux à raccord rapide ou plus sur cet onglet et aucun dans le fermenteur, Skynet prend celui qui pend d'un Tab Link. S'il ne
peut toujours pas savoir lequel, la ligne dit **No Quick Disconnect hose is shown in FV 1:** et où en mettre un.

**Done** continue toujours. Un transfert n'a pas de question de boyau à lui : il démarre sa pompe comme avant.

Voir aussi : boyaux à raccord rapide, Manifold Sets.
