# Sondes de température Movable {#movable-temperature-probes}

Une sonde **Movable** est dans un doigt de gant creux : vous pouvez la sortir et la déplacer à un autre endroit pendant un brassage.
Par exemple, une seule sonde peut lire la **Mash Tun** jusqu'à la fin de l'empâtage, le **Sparge Arm** pendant le rinçage, et la
sortie du **Plate Chiller** pendant le refroidissement (Règle Skynet 6.58).

C'est toujours **une sonde sur un Port**. Skynet sait où elle est seulement parce que vous le lui dites.

**C'est à vous de vous assurer qu'une sonde peut être déplacée, et qu'il est sûr de la déplacer.**

## Les limites {#the-limits}

- Au plus **2** sondes peuvent être Movable.
- Une sonde dans un **HLT** n'est jamais Movable. Le HLT n'a jamais fini avec sa sonde.
- Une sonde de Mash Tun peut être déplacée une fois l'empâtage fini, et une sonde de Boil Kettle une fois l'ébullition, le whirlpool
  et le refroidissement dans la cuve terminés.

## La mise en place {#setting-it-up}

1. Ouvrez les **Properties** de la sonde et mettez **Movable** sur On.
2. Appuyez sur le ⬢ à côté de **Places** et écrivez les endroits où elle peut aller. La **Home Place** (Place 1) est l'endroit
   où elle est d'habitude.
3. Pour chaque endroit, vous pouvez choisir :
   - **Heats or cools by it there** : le Heating Element, l'Hysteresis, le PID ou le Fermentor qui utilise cette sonde à cet endroit.
   - **Brew Day asks for the move** : l'étape du Brew Day où Skynet vous demande de la déplacer là.
4. **Where it is now** montre où Skynet pense que la sonde se trouve. Changez-le quand vous déplacez la sonde à la main.

Dans le **Setup Interview**, cochez **Movable** à côté de **4. Probe Type** ou de **11C. Sparge Probe** d'une cuve. La sonde est alors
construite Movable, avec cette cuve (ou son Sparge Return) comme Home Place. Ajoutez ses autres endroits ensuite dans ses Properties.

## Sécurité : Off tant que la sonde est ailleurs {#safety-off-while-the-probe-is-somewhere-else}

Tout ce qui chauffe ou refroidit par une sonde Movable marche **seulement tant que la sonde est à sa place**. Ce qui n'est choisi pour
aucun endroit utilise la Home Place. Ailleurs, Skynet ne lui donne aucune lecture, donc il reste **Off**, quelle que soit la façon dont il
est mis sur On : un bouton, un Process ou une commande vocale. Il remarche dès que la sonde est revenue.

Une coupure de haute température à part reste sage sur tout chauffage. Skynet ne peut pas sentir où la sonde est vraiment.

## Le jour du brassage {#on-brew-day}

Quand le Brew Day arrive à une étape que vous avez choisie, une fenêtre et les Process Alarms demandent :

> Move the probe Mash Probe from Mash Tun to Sparge Arm.

Elle nomme aussi ce qui reste Off jusqu'au retour de la sonde. Appuyez sur **Moved** quand elle est en place, ou sur **Not moved** pour
la laisser où elle était. Le Brew Day vous attend.

## Dans un Process {#in-a-process}

`move_probe Mash_Probe, "Plate Chiller"` demande le même déplacement à n'importe quel moment d'un Process, et attend. Rien n'est
demandé quand la sonde y est déjà.
