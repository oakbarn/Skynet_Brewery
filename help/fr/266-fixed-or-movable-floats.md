# Flotteurs fixes ou mobiles {#fixed-or-movable-floats}

Un flotteur (un interrupteur à flotteur ou de niveau) est soit **Fixe**, soit **Mobile** (Règle Skynet 6.59).

- **Fixe** : le flotteur reste sur une seule cuve. Choisissez cette cuve dans ses Propriétés. Tout flotteur commence ainsi.
- **Mobile** : vous déplacez le flotteur à la main d'une cuve à l'autre, par exemple un flotteur sur une tige que vous mettez dans la
  cuve d'empâtage pour le rinçage. Il n'est sur aucune cuve.

Un flotteur intégré à une cuve (8. Float/Level dans la case de la cuve, dans l'Entretien de configuration) est toujours **Fixe** sur
cette cuve.

**C'est à vous de vous assurer qu'un flotteur Mobile est au bon endroit, et que c'est sans danger.** Skynet ne peut pas sentir où se
trouve le flotteur.

## La mise en place {#setting-it-up}

1. Ouvrez les **Propriétés** du flotteur.
2. Dans **Fixed or Movable**, choisissez **Fixed** (Fixe) ou **Movable** (Mobile).
3. Pour un flotteur Fixe, choisissez sa **Vessel** (cuve).

Avec l'Importateur, sa page **Floats** a une colonne **Fixed or Movable**. Elle commence sur
**Fixed**. La cuve d'un flotteur Fixe se choisit dans l'Entretien de configuration. Un flotteur Mobile n'est jamais proposé dans la case
d'une cuve : il va sur l'onglet Brew House, là où vont les pompes.

## Le jour de brassage {#on-brew-day}

Avant le rinçage en continu, le jour de brassage vous demande de mettre en place un flotteur Mobile : le flotteur de la cuve
d'empâtage dans la **Mash Tun**, et le flotteur du Wort Grant dans le **Wort Grant**. Le jour de brassage attend que vous appuyiez sur
**Done**. Un flotteur Fixe est déjà en place, rien n'est demandé.

## Dans un Process {#in-a-process}

`Float_Name.movable` vaut **true** pour un flotteur Mobile et **false** pour un flotteur Fixe. Il est en lecture seule : Fixe ou Mobile
se choisit dans les Propriétés du flotteur.

```
if SPARGE_FLOAT.movable == true
  ask "Put the float in the Mash Tun. Press Done when it is in."
endif
```

Voir aussi : Sondes de température mobiles.
