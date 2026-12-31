# Ventilateur, Contacteur et Gyrophare {#fan-contactor-and-alarm-light}

Trois Devices sur un Port de sortie, chacun avec son image et ses propres Properties : un **Fan** (ventilateur), un **Contactor** (ou
**Safety Relay**, relais de sécurité) et une **Alarm Light** (gyrophare). Chacun est un seul Device sur un seul Port. Ajoutez-en un avec
**Add Device > Devices: outputs**. L'Importer a une page pour chacun : **Fans**, **Contactors** et **Alarm Lights**.

## Ventilateur {#fan}

Un ventilateur de cassure à chaud, une ventilation ou un ventilateur de refroidissement. Un clic l'allume ou l'éteint, un Process aussi
(`Hot_Break_Fan = on`). Sur un Port PWM, c'est une vitesse de ventilateur (PWM@Fan).

## Contacteur ou relais de sécurité {#contactor-or-safety-relay}

Certaines brasseries alimentent un chauffage par un Contactor ou un Safety Relay qui doit être On avant que le chauffage ait du courant,
en plus du On / Off du chauffage lui-même. **Which one** dit lequel vous avez ; les deux fonctionnent de la même façon dans Skynet.

- **Chaque chauffage dit lequel l'alimente.** Les Properties d'un Heating Element (aussi le chauffage d'un RIMS Tube) ont **Contactor or
  Safety Relay** : **None**, ou un de vos Devices Contactor. Un Contactor peut alimenter plusieurs chauffages. Les Properties du Contactor
  montrent sous **Powers** les chauffages qui le nomment.
- **Un Process l'allume d'abord.** Quand un Process allume un de ces chauffages, Skynet allume d'abord son Contactor, puis le chauffage.
  Quand un Process éteint le chauffage, le Contactor s'éteint aussi, dès qu'aucun autre chauffage qu'il alimente n'est On.
- **Un clic, non.** Un clic qui allume un chauffage n'allume jamais son Contactor : vous l'allumez vous-même, comme votre propre étape de
  sécurité.
- **Éteint à la main.** Si vous éteignez le Contactor pendant que son chauffage est On, Skynet le laisse éteint et dit une fois que le
  chauffage n'a pas de courant. La prochaine fois qu'un Process allume le chauffage, le Contactor se rallume.
- **Toujours éteints ensemble.** `all_heaters_off`, Brew Day Stop et Emergency Off éteignent chaque Contactor avec les chauffages.
- Un chauffage sur **None**, et une brasserie sans Contactor, font chaque étape exactement comme avant.
- **Dans le Setup Interview.** Sur la page **How is Vessel 1 heated?** d'une cuve (ou **How is the vessel heated?**), un chauffage électrique (un Internal Electric Element, un
  Bottom Heater, un Electric Stove Top ou un Hot Plate) sous **Skynet Control?** a une case **Contactor or Safety Relay?** dessous. Elle
  est décochée au départ. Cochée, le Contactor ou Safety Relay a sa propre ligne dans la liste **Match each Device to a Port**, après le
  chauffage, et **⚙ Set** choisit son Interface et son Port. Quand le Contactor d'une autre cuve est déjà enregistré, **⚙ Set** demande
  d'abord : **Use** celui-là (un seul Contactor alimente les chauffages des deux cuves, un seul Device sur un seul Port), ou **A new one,
  on a Port of its own**. **✋ None** sur sa ligne la décoche. Quand la brasserie est construite, chaque chauffage nomme le Contactor de sa
  cuve.

## Gyrophare {#alarm-light}

Une lumière qui attire votre attention, comme un gyrophare, sur un seul Port. **Comes on with it** dit ce que vous avez :

| Choix | Ce que c'est |
|---|---|
| **Light Only** | La lumière seule (au départ) |
| **Light and Integral Horn** | Une lumière avec un klaxon intégré |
| **Light and Integral Siren** | Une lumière avec une sirène intégrée |
| **Light and External Horn (same Voltage)** | Une lumière et un klaxon séparé sur le même Port |
| **Light and External Siren (same Voltage)** | Une lumière et une sirène séparée sur le même Port |

Cela dit seulement ce que vous avez : Skynet allume et éteint son seul Port de la même façon. Un Process l'allume (`Alarm_Light = on`) pour
vous appeler, et une Alarm peut l'allumer avec elle : choisissez-la comme **Digital Output 1** ou **2** de l'Alarm, et elle est On tant que
l'Alarm est active et Off quand elle s'arrête.

## Après une importation {#after-an-import}

La fenêtre **What each On / Off Port runs** (après **Vessel parts**) a une colonne pour chacun : **Fan**, **Contactor or Safety Relay**,
**Igniter**, et **Light** avec **Siren** et **Horn**. Chaque ligne commence cochée selon ce que l'Importer a trouvé : un Port réglé sur sa page
**Fans**, **Contactors**, **Alarm Lights** ou **Igniters** n'est pas redemandé. Une seule case par ligne, sauf Light :

- **Light et Siren**, ou **Light et Horn** : une seule Alarm Light sur ce seul Port, au départ sur **Light and Integral Siren** ou **Light
  and Integral Horn**. Passez-la en External dans ses Properties. Siren et Horn ne peuvent pas être cochés ensemble.
- **Light** seule : une Alarm Light, **Light Only**, quand son nom parle d'alarme (ou que l'Importer en a fait une) ; sinon une simple lumière.
- **Siren** ou **Horn** seul : seulement cela, une sirène ou un klaxon.
- **Contactor or Safety Relay** : choisissez le chauffage qu'il alimente dans les Properties de ce chauffage.
