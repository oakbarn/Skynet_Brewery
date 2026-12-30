# Nettoyant dans la cuve d'empâtage {#cleaner-in-the-mash-tun}

Avec une cuve d'empâtage (Mash Tun) à part, vous pouvez la nettoyer pendant que le moût bout. La cuve d'eau chaude (Hot Liquor Tank) ne
contient jamais que de l'eau, et la Mash Tun a fini son travail une fois les derniers écoulements dans la Boil Kettle. Skynet surveille
une seule erreur : une vanne qui laisserait le nettoyant atteindre la bière.

## Quand la garde est active {#when-the-guard-is-on}

Skynet ne peut pas savoir s'il y a du nettoyant dans la Mash Tun, donc la garde s'active d'elle-même :

- **Active** quand les derniers écoulements sont dans la Boil Kettle (le début de l'étape Boil du Brew Day).
- **Arrêtée** quand le moût est dans le fermenteur (la fin de l'étape Transfer to Fermentor), avec **New Brew Day**, quand le Brew Day
  est arrêté, et quand il est abandonné après une erreur.
- Un redémarrage du Brain au milieu de l'ébullition la garde active.

Une brasserie sans Mash Tun à part (un All in One, une cuve BIAB) n'a pas de garde.

## Quelles vannes demandent d'abord {#which-valves-ask-first}

Seulement une vanne dont l'ouverture **relierait la Mash Tun au moût** par des tuyaux ouverts. Skynet suit les tuyaux et les boyaux
depuis la Mash Tun, à travers les raccords, les pompes et les Tab Links, et à travers les vannes ouvertes en ce moment. Il demande quand
l'ouverture de la vanne atteindrait la Boil Kettle, un fermenteur ou toute autre cuve sauf la Hot Liquor Tank.

Ceci ne demande jamais :

- une vidange, ou tout ce qui laisse seulement sortir le nettoyant vers une extrémité ouverte ;
- la boucle propre de la Mash Tun par sa pompe et de retour dans la Mash Tun, quand rien d'autre n'est ouvert vers le moût ;
- la Hot Liquor Tank (de l'eau, pas de la bière) ;
- une vanne quand la Mash Tun et le moût sont déjà reliés.

## La fenêtre rouge {#the-red-pop-up}

La vanne reste fermée et une fenêtre rouge apparaît sur chaque écran : « If there is cleaner in the Mash Tun, opening this valve will
contaminate the beer. » Quand une pompe sur le chemin tourne, elle le dit, car le nettoyant bougerait tout de suite.

- **Do Not Open** (le premier bouton) garde la vanne fermée.
- **Open Anyway** fait revenir la même fenêtre rouge une seconde fois, marquée **SECOND CHANCE**. Seul Open Anyway sur la seconde ouvre
  la vanne. Do Not Open là garde la vanne fermée.

Elle demande pour un clic sur la vanne sur son onglet, une commande vocale, MQTT, un programme extérieur et une Alarme qui commute la
vanne. La voix et MQTT ne peuvent pas y répondre : répondez sur un écran.

## Processus {#processes}

Les étapes du Brew Day de Skynet ne demandent jamais : le Process du Brew Day qui a activé la garde, et chaque Process qu'il démarre (la
poussée du Manifold, un écoulement tardif, le whirlpool, le refroidissement et le transfert vers le fermenteur).

Un Process que vous démarrez vous-même pendant la garde (un Process Widget, un Process à vous) demande comme un clic. Il attend la fenêtre
rouge, et seul ce Process attend : la minuterie d'ébullition, les alertes de houblon et tous les autres Process continuent.

Do Not Open garde la vanne fermée et **arrête ce Process** là, avec la fenêtre rouge d'erreur qui dit pourquoi. Ainsi une pompe ou un
transfert minuté après elle ne tourne jamais comme si la vanne était ouverte. Un transfert arrête d'abord la pompe qu'il a démarrée.
Dans la fenêtre d'erreur, vous choisissez la suite, comme pour toute erreur : **🔧 Try again** (la fenêtre rouge revient), **▶ Resume
at the next line** (la vanne reste fermée et les lignes suivantes s'exécutent), ou la fermer pour laisser le Process arrêté.

Seuls les boutons d'un écran y répondent. Un Done par la voix ou MQTT ne le fait pas, la fenêtre n'a pas de ✕, et un Process arrêté
pendant qu'il attend laisse la vanne fermée.

## Vannes manuelles et pompes {#manual-valves-and-pumps}

Skynet ne peut pas tenir une vanne manuelle fermée. Il se fie à ce que la vanne manuelle montre sur son onglet. Un clic pour en ouvrir
une demande d'abord, avant la fenêtre « ouvrez-la à la main » ; Open Anyway deux fois la montre ouverte, et vous ouvrez la vraie vanne à
la main. Un Process qui demande d'ouvrir une vanne manuelle demande d'abord aussi, et Do Not Open veut dire pas de fenêtre « ouvrez-la à
la main ».

Skynet n'arrête jamais une pompe pour cela. Une pompe qui tourne continue de tourner ; seule la vanne est retenue.

Vous, et non Skynet, êtes toujours la principale sécurité et le principal contrôle.
