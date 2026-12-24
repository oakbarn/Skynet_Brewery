# Arrêt d'urgence {#emergency-off}

Le bouton **Emergency Off** (arrêt d'urgence) est le bouton champignon rouge sur la plaque jaune **en haut à droite de chaque page**. Il ressemble à celui d'une vraie machine.

**Un clic** arrête la brasserie tout de suite. Il n'y a pas de fenêtre.

**Laissez la souris dessus 2 secondes** et un grand bouton Emergency Off, de 400 pixels de large, apparaît dessous, pour qu'il soit facile à toucher. Un clic sur le grand fait exactement la même chose. Il disparaît quand la souris le quitte, ou avec Échap.

**Toujours là.** Quand un dialogue est ouvert, Emergency Off et l'icône Sound restent par-dessus, à la même place, et marchent de la même façon. Le reste de la barre de menu attend derrière le dialogue.

## Ce qu'il fait {#what-it-does}

Dans cet ordre :

1. **Chaque Process s'arrête**, comme avec **Stop all**.
2. **Les chauffes s'éteignent** : chaque Heating Element est mis sur Off, et chaque Duty Cycle, Hysteresis, PID et Deadband est désactivé.
3. **Les pompes s'arrêtent**, et tout moteur s'arrête.
4. **Chaque autre sortie s'éteint** : les sorties PWM et analogiques passent à 0, et les Switches passent sur Off.
5. **Les vannes se ferment.** Elles se ferment en dernier, pour qu'une pompe ne tourne jamais contre une vanne fermée.

Les **vannes manuelles** se tournent à la main, donc elles restent comme elles sont. Les Timers, les Alarmes et les sons ne sont pas touchés. La Console dit combien de choses il a changées.

Un Fermentor Control est mis sur Off avec les chauffes, pour qu'il ne puisse pas rallumer sa chauffe ou son refroidissement.

## Choisir ce qu'il arrête {#choose-what-it-stops}

Une fermentation peut continuer en arrière-plan pendant que vous brassez. Vous choisissez à l'avance ce qu'Emergency Off arrête, pour qu'il n'y ait rien à lire en cas d'urgence. C'est toujours un clic. Réglez-le dans **☰ Menu > Default settings > Emergency Off**. Les admins le règlent, et chaque Schema garde le sien.

- **Everything** (Tout, au départ et le choix recommandé) : tout s'arrête, comme ci-dessus.
- **Hot Side only** (Côté chaud seulement) : le côté chaud s'arrête. La fermentation continue : les fermenteurs, leurs Fermentor Controls avec leur chauffe et leur refroidissement, les refroidisseurs à glycol, et tout ce qui est sur un Fermentor Tab. Tout le reste est côté chaud, donc s'arrête.
- **By the List** (Selon la liste) : chaque élément est sur une liste avec une case. Seuls les éléments cochés s'arrêtent. Chaque élément est coché au départ, ainsi qu'un élément ajouté plus tard. Choisir By the List montre une fois un avertissement rouge, car tout ce que vous décochez continue de tourner, même en cas d'urgence.

Un Process continue seulement quand tout ce qu'il commande continue aussi, et qu'il ne lance aucun Process qui s'arrête. Un Process qui commande à la fois un élément du côté chaud et un élément de fermentation s'arrête. Avec By the List, un Process s'arrête sauf si vous le décochez aussi.

## Bon à savoir {#good-to-know}

- Les brasseurs et les admins peuvent l'appuyer. Un compte en lecture seule ne peut rien changer.
- Pour brasser de nouveau, remettez les choses sur On et relancez votre Process. Rien ne se remet sur On tout seul.
- **Stop (all off)** dans les exemples est un Process que vous pouvez changer. **Emergency Off** est intégré à Skynet et fait toujours ce que dit Default settings.
