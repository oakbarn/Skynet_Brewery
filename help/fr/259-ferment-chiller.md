# Ferment Chiller et Manual Glycol Chiller {#ferment-chiller-and-manual-glycol-chiller}

Un refroidisseur de glycol refroidit un réservoir de glycol avec un compresseur ; des pompes ou des vannes envoient le glycol froid
aux serpentins ou aux doubles parois des fermenteurs, puis il revient. Skynet a deux sortes de refroidisseur de glycol (Règle Skynet 6.48).
Les deux montrent la même image Skynet de refroidisseur de glycol, avec un IP **Glycol Return** à gauche et un IP **Glycol Out** à
droite, pour que les tuyaux et les tubes s'y joignent. Le glycol traverse son réservoir comme un tuyau : c'est la pompe sur sa ligne qui le fait avancer.

Un refroidisseur de glycol n'est pas un refroidisseur de moût. Un refroidisseur à plaques, à contre-courant ou à immersion est toujours
la même chose qu'un tuyau, sans marche ni arrêt.

## Ferment Chiller (un Device) {#ferment-chiller-a-device}

Un **Ferment Chiller** est un seul Device sur un Port d'une Interface (un relais, un SSR ou un contacteur). Ajoutez-le avec
**Add Device** > **Ferment Chiller**. Son ID de Device Type est **FChill**, par exemple `MB_D7_DO@FChill_Glycol_FR`.

Double-cliquez dessus. Sous **Ferment Chiller: its Method**, choisissez comment il marche :

- **Direct** : simplement marche ou arrêt (100 % ou 0 %), par un clic ou un Process. Pour un refroidisseur avec son propre
  thermostat sur une prise commandée.
- **Hysteresis** : il refroidit selon sa **Temperature Probe** (le glycol). Il se met en marche au-dessus du **Setpoint** de la valeur
  de l'**Offset**, et s'arrête au Setpoint. L'Offset d'un refroidisseur est toujours plus. **On delay** attend avant de le remettre en
  marche : il commence à 300 secondes (5 minutes) pour que le compresseur ne fasse jamais de cycles courts.
- **Duty Cycle** : il marche un % de chaque cycle. Il est marqué *(not recommended)* : commuter un compresseur par courtes fenêtres
  l'use. Un avertissement rouge s'affiche une fois avant que vous l'utilisiez.

Cochez **Hysteresis allowed too** ou **Duty Cycle allowed too** pour passer de l'un à l'autre d'un clic sur l'Onglet, ou depuis un Process.

## Manual Glycol Chiller (un Widget) {#manual-glycol-chiller-a-widget}

Un **Manual Glycol Chiller** a son propre thermostat et est branché sur une prise murale : aucune Interface ni aucun Port ne le
commande. Ajoutez-le avec **Add Widget** > **Manual (you do it by hand)** > **Manual Glycol Chiller**. Son ID de Widget Type est
**MGly**, par exemple `wgt_MGly_Glycol~1_FR`.

Un clic dessus, ou une ligne de Process, montre une fenêtre qui vous demande de le mettre en marche ou à l'arrêt à la main et
d'appuyer sur **Done** ; alors seulement il montre marche ou arrêt, et un Process attend ce Done.

## Depuis un fichier importé {#from-an-imported-file}

Dans le Setup Interview, la fenêtre **What each On / Off Port runs** a une colonne **Glycol Chiller**. Cochez-la pour le Port où votre
glycol chiller est branché : il devient alors un Ferment Chiller, nommé comme `LR_18_DO@FChill_Chiller`. Skynet la coche pour vous
(ombrée) quand le nom dit glycol ou chiller et n'est ni une pompe, ni une vanne, ni un wort chiller ; vérifiez-la.

## Dans un Process {#in-a-process}

Les mots sont les mêmes que pour un Heating Element :

```
MB_D7_DO@FChill_Glycol_FR.method = "Hysteresis"
MB_D7_DO@FChill_Glycol_FR.setpoint = 28
MB_D7_DO@FChill_Glycol_FR.onoffset = +2
MB_D7_DO@FChill_Glycol_FR = On
wgt_MGly_Glycol~1_FR.state = true
```

⚠ L'électricité peut tuer. OakBarn Brewery et Skynet ne sont pas électriciens et ne peuvent donner aucun conseil en électricité. Consultez un électricien qualifié.

## Avec les Fermentation Schedules {#with-the-fermentation-schedules}

Un seul refroidisseur à glycol sert les fermenteurs. Un **Ferment Chiller** (un Device) s’allume de lui-même quand le premier fermenteur
démarre son Fermentation Schedule, et reste allumé tant qu’un fermenteur l’utilise. Un **Manual Glycol Chiller** (un Widget) : le Process
vous demande de l’allumer à la main, puis d’appuyer sur Done. Skynet **n’éteint jamais le refroidisseur de lui-même** : quand un fermenteur
est vidé (Dirty) et qu’aucun autre fermenteur n’a de bière, on vous demande : **Keep it On** (un unitank ou une cuve de garde peut encore en
avoir besoin) ou **Turn it OFF** (pour un manuel : **I turned it OFF by hand**). Sans réponse, il reste allumé. Emergency Off n’est pas
changé.

Un Fermentor Control venu de l’Importer (nommé d’après sa sonde, comme Ferm1 Temp Fermentor) est trouvé par sa sonde, donc le
Fermentation Schedule règle sa température comme pour celui que Skynet a fait.
