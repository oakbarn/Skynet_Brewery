# Load firmware : une carte ESP32 seule {#load-firmware-an-esp32-board-on-its-own}

Une carte ESP32 a besoin du **firmware Skynet ESP32** (son programme) avant que Skynet puisse l'utiliser. Skynet l'installe pour vous,
par un câble USB, depuis la page Interfaces. Vous n'ouvrez jamais l'Arduino IDE et ne tapez jamais rien dans le programme (Règle
Skynet 6.34).

Cartes prises en charge :

- **ESP32** : une ESP32 DevKit et la plupart des cartes ESP32 (la puce ESP32 simple, module WROOM ou WROVER).
- **Olimex ESP32-EVB** : Ethernet intégré, deux relais (**Relay 1** et **Relay 2**) et le bouton **BUT1**.

Les puces plus récentes (ESP32-S2, ESP32-S3, ESP32-C3 et autres) ne sont pas encore prises en charge. Skynet vous le dit si la carte en
a une.

## Mettre le firmware sur la carte {#put-the-firmware-on-the-board}

1. Branchez la carte sur un port USB de l'ordinateur du Brain (celui où tourne Skynet). Utilisez un câble USB qui transmet les
   données : certains câbles ne font que charger.
2. Ouvrez **☰ Menu > Interfaces** et appuyez sur **⚡ Load firmware…**.
3. Choisissez la **Board** et le **USB Port** où elle est branchée. Absente de la liste ? Choisissez **🔄 Look again**.
4. Pour le WiFi, tapez le **WiFi name** et le **WiFi password** (WiFi 2,4 GHz seulement). Laissez la **Fixed address** proposée pour
   que Skynet trouve toujours la carte. Sur une **Olimex ESP32-EVB**, vous pouvez sauter le WiFi : branchez plutôt son câble Ethernet.
5. Appuyez sur **⚡ Load**. Une barre montre le firmware en cours d'écriture. Chaque partie est relue et vérifiée. Cela prend environ
   une minute.
6. Quand il affiche **✔ Done**, appuyez sur **➕ Add as an Interface**. Add Interface s'ouvre avec la carte, sa Connection et son
   adresse déjà remplies. Donnez-lui un **Name** et appuyez sur **Add**.

Ajoutez ensuite ses Devices sur le **Build Tab**, comme sur toute Interface. Sur une Olimex ESP32-EVB, les relais sont listés comme
**Relay 1 (GPIO32)** et **Relay 2 (GPIO33)**.

Si le chargement s'arrête avec **Failed to connect**, maintenez le bouton **BOOT** de la carte enfoncé, appuyez de nouveau sur **Load**,
et relâchez quand la barre commence à avancer. Une Olimex ESP32-EVB n'en a pas besoin.

## Le WiFi sans câble USB {#wifi-without-a-usb-cable}

Une carte avec le firmware Skynet et sans WiFi réglé crée son propre WiFi, nommé **Skynet-Setup-** suivi de quatre lettres.
Rejoignez-le avec un téléphone. Une page s'ouvre (ou allez à **192.168.4.1**) : choisissez le WiFi de la brasserie, tapez son mot de
passe, appuyez sur **Save**. La carte crée aussi ce WiFi quand son propre WiFi a disparu depuis 2 minutes, pour que vous puissiez en
régler un nouveau après avoir changé de routeur.

## Sûre par elle-même {#safe-by-itself}

- Toutes les sorties sont **Off** quand la carte démarre.
- Si le Brain se tait pendant le temps **Lost Comm** de l'Interface, la carte met toutes les sorties sur **Off**.
- Les broches reçoivent leur rôle du Brain à chaque connexion. Recharger le firmware garde le WiFi de la carte.

## Ports

- **ESP32** : GPIO 2, 4, 5, 12-19, 21-23, 25-27, 32 et 33. GPIO 34, 35, 36 et 39 sont des entrées seulement. GPIO 6-11 (la mémoire
  de la carte) et GPIO 1 et 3 (USB) ne sont jamais proposés.
- **Olimex ESP32-EVB** : Relay 1, Relay 2, et GPIO 2, 4, 5, 12-17 sur son connecteur 40 broches ; GPIO 34 (BUT1), 35, 36 et 39 sont des
  entrées seulement. Les broches de l'Ethernet ne sont jamais proposées. GPIO 5 et 35 sont son port CAN, et 12 et 39 ses pièces IR :
  ils sont proposés en dernier.
- **Analogique** : A0 (GPIO36), A3 (GPIO39), A4 (GPIO32), A5 (GPIO33), A6 (GPIO34), A7 (GPIO35). Ce sont les seules broches
  analogiques qui lisent quand le WiFi est en marche. Elles lisent de 0 à 3,3 V.
- **Pas encore dans le firmware ESP32** : les moteurs pas à pas et les cellules de charge (HX711). Utilisez une Mega pour eux.
