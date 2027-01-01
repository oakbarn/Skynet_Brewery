# Échanger une Mega 2560 et une Grand Central M4 {#swapping-a-mega-2560-and-a-grand-central-m4}

Une **Arduino Mega 2560** et une **Adafruit Grand Central M4** ont la même forme et les mêmes numéros de broches : l'une peut donc
prendre la place de l'autre sur une Interface que vous avez déjà. Après **⚡ Load firmware** sur l'une d'elles, **🔌 Use it for an
Interface I already have…** liste aussi les Interfaces de l'autre carte. Quand vous en choisissez une, Skynet vérifie chaque Device
qu'elle porte et montre une liste avant tout changement. Rien n'est recâblé et aucun Port n'est changé : déplacez vous-même ce que la
liste nomme. Pour ce qui est branché sur la carte, voyez les documents des fabricants.

## Dans les deux sens {#both-ways}

- **Lectures analogiques :** les deux cartes donnent 0 à 1023, mais le haut est **5 V sur une Mega** et **3,3 V sur une Grand
  Central**. Le même capteur donne des nombres différents : étalonnez de nouveau chaque Device analogique.
- **Numéros des Ports analogiques :** chaque Port analogique garde son nom en A (A0, A1 ...), mais le nombre à côté change. A0 est
  54 sur une Mega et 67 sur une Grand Central.
- Les circuits 1-Wire et les broches SPI (D50 à D52) marchent de la même façon sur les deux.

## Une Mega à la place d'une Grand Central (peu de problèmes) {#a-mega-in-place-of-a-grand-central-few-issues}

**⚠ La Mega sort du 5 V. Tout ce qui y est branché et limité à 3,3 V ne doit pas être utilisé avec une Mega.**

Skynet liste chaque Device à déplacer :
- **D0 et D1** sont la ligne USB de la Mega.
- **Débitmètres :** une Mega ne compte les impulsions que sur D2, D3, D18, D19, D20 et D21.
- **PWM :** une Mega n'a du PWM que sur D2 à D13 et D44 à D46. Un Device PWM sur une autre broche peut utiliser le **Pseudo PWM**
  (un marche-arrêt lent) à la place, ou être déplacé.

Appuyez sur **OK** après avoir lu la liste.

## Une Grand Central à la place d'une Mega (plus de problèmes) {#a-grand-central-in-place-of-a-mega-more-issues}

**⚠ Assurez-vous que chaque entrée est en 3,3 V. Si une seule ne l'est pas, elle grillera la carte. Les broches peuvent différer, et
un peu de recâblage peut être nécessaire.**

Skynet liste :
- **Chaque entrée** (entrées numériques, flotteurs, débitmètres, sondes analogiques et de température, balances) : chacune doit être
  en 3,3 V.
- **Chaque sortie :** son signal est en 3,3 V. Vérifiez dans les documents du fabricant qu'elle marche avec un signal de 3,3 V.
- **PWM sur D10 ou D12 :** une Grand Central n'a pas de PWM là. Utilisez le Pseudo PWM, ou déplacez-le.
- **Débitmètres sur D20 ou D21 :** une Grand Central ne peut pas y compter les impulsions. Déplacez-les.

Cochez **Every input on this board is 3.3 V**, puis appuyez sur **OK**. OK attend la coche.

Puis **⚙ Change** s'ouvre avec la nouvelle carte, son USB Port ou son adresse déjà remplis. Ses Devices et ses Processes restent
comme ils sont.
