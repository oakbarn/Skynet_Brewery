# Liens entre onglets {#tab-links}

Un **Tab Link** relie un tuyau ou un boyau d'un onglet à un tuyau ou un boyau d'un autre onglet (Règle Skynet 5.53). Utilisez-le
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

## Un seul partenaire {#one-partner-only}

Un Tab Link a exactement un partenaire. Pour plusieurs fermenteurs, mettez des tés et une vanne pour chacun après le Tab Link, comme
dans un vrai collecteur, ou déplacez un boyau à raccord rapide de l'un à l'autre. Un Manifold Set peut ouvrir et fermer des vannes sur
les deux onglets.

Un Tab Link avec **No partner** dessous est fermé comme un bouchon : rien ne passe. En Edit layout, il a un anneau rouge. Son aide au
survol dit pourquoi :

- aucun autre onglet n'a de Tab Link avec ce Link name ;
- plus de deux Tab Links ont ce Link name ;
- les deux sont sur le même onglet.

## Le modifier {#changing-it}

- **Link name** : changez-le dans les Properties du Tab Link. Son partenaire prend le même nouveau nom.
- **Supprimer** : l'autre bout reste, avec **No partner**.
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

## Les transferts et le boyau {#transfers-and-the-hose}

Quand un transfert va dans un fermenteur, sur un onglet qui a un boyau à raccord rapide, Skynet vérifie où est le boyau avant qu'une pompe
démarre :

- Si le boyau est dessiné dans un autre fermenteur, ou libre, Skynet vous demande d'abord de le déplacer, par exemple **Hose_1 is in
  FV 2, this transfer needs FV 1**. Déplacez le vrai boyau et appuyez sur **Done**.
- Ensuite, la vérification bleue, **Is it set correctly?**, liste aussi le boyau : **Hose_1 is in FV 1**. La pompe attend **Yes**.

Une ligne de transfert sans Manifold Set montre aussi cette vérification bleue quand un boyau à raccord rapide est sur son chemin.

Avec deux boyaux à raccord rapide ou plus sur cet onglet et aucun dans le fermenteur, Skynet prend celui qui pend d'un Tab Link. S'il
ne peut toujours pas savoir lequel, il n'en déplace aucun, et la vérification bleue dit **No QD hose is shown in FV 1. Connect one before
the pump starts.** La pompe attend **Yes**.

Voir aussi : boyaux à raccord rapide, Manifold Sets.
