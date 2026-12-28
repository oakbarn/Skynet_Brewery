# Switch every board : le firmware Skynet sur chaque carte {#switch-every-board-to-the-skynet-firmware}

Skynet fait marcher une brasserie seulement quand **chaque** carte du Schema a le **firmware Skynet** (son programme). C'est toutes
ou aucune : une brasserie avec des cartes sur un autre programme, ce sont deux systèmes, et un Process ne peut
pas faire marcher les deux.

Ouvrez **☰ Menu > Interfaces** et appuyez sur **🔁 Switch every board…**.

## Après Save and Build all {#after-save-and-build-all}

Quand **🔨 Save and Build all** de la Setup Interview est fini, un pop-up **bleu** dit **Your new Brewery is built** (votre nouvelle
brasserie est construite). Rien n'a changé sur vos cartes et vous ne vous êtes encore engagé à rien : la nouvelle brasserie est en
mode Simulation, donc rien de réel n'est allumé. Testez-la là d'abord (faites un Brew Day) et réglez les corrections ou ajouts. Une
brasserie importée de BruControl apprend que rien n'a changé dans BruControl et que ses cartes ont toujours le firmware BruControl,
donc elle peut continuer à brasser avec BruControl. **Test in Simulation First** a le focus et le ferme. **Change Firmware Now**
(**Load Firmware Now** pour une nouvelle installation) est en haut à gauche, à l'écart des autres : il n'a jamais le focus, donc
seul un clic ou un appui le presse, et il ouvre cette page. Pas de pop-up quand aucune carte n'en a besoin (seulement des Raspberry
Pi, ou chaque carte l'a déjà).

**Avant qu'un firmware soit chargé**, depuis cette page, depuis ce pop-up bleu ou depuis **⚡ Load firmware**, un seul pop-up
**rouge** vient à chaque fois. Il commence en grands mots gras : **Installing the Skynet Firmware will cause BruControl to stop
working with these boards** (installer le firmware Skynet empêchera BruControl de marcher avec ces cartes ; pour une brasserie qui ne
vient pas de BruControl : il écrase tout firmware déjà sur ces cartes), nomme les cartes, puis liste l'avertissement ci-dessous et
**Keep the power to your heaters, pumps and valves off while a board is loaded**. **Back Out, Change Nothing** a le focus (Échap et
✕ font pareil) et laisse chaque carte et réglage tels quels ; **Install the Skynet Firmware** demande un vrai clic ou appui.

## L'avertissement {#the-warning}

**Tout firmware déjà sur une carte est écrasé.** Revenir au firmware d'avant se fait entièrement par vous : Skynet ne peut pas savoir
quel firmware exact était sur la carte. Un câble USB qui transporte les données est nécessaire pour charger le firmware Skynet sur
chaque carte. Si votre brasserie vient d'un import, l'avertissement nomme le programme que vous utilisiez, dit que pour y revenir il
faut recharger son ancien firmware sur chaque carte (ce qui peut demander un câble USB vers chaque carte), et dit ce que la sauvegarde
ci-dessous peut faire.

## 1. La vérification {#1-the-check}

Chaque Interface du Schema est listée avec où elle en est :

- **○ To switch** : elle peut recevoir le firmware Skynet maintenant.
- **✔ Done** : elle l'a déjà.
- **– Skipped** : un Raspberry Pi n'a pas de firmware à remplacer.
- **⛔ No Skynet firmware** : il n'y a pas encore de firmware Skynet pour cette carte. Alors **rien n'est changé**, pas même les
  autres cartes.

Le firmware Skynet est prêt pour les cartes ESP32, l'Arduino Mega 2560, l'Adafruit Grand Central M4, l'ESP8266 et l'Adafruit Feather M0 (Aide : Load firmware). Le
firmware Skynet n'a encore été testé sur aucune vraie carte : la page le dit. Testez chaque sortie sans
rien de branché avant de l'utiliser.

## 2. Notez les réglages de chaque carte {#2-write-down-each-board-s-settings}

Une carte perd ses réglages quand son firmware est remplacé. La page montre l'Interface, la carte, la connexion et l'adresse de
chaque carte. Appuyez sur **📄 Save them as a file** pour les garder dans un fichier texte, et notez aussi le nom et le mot de passe
du WiFi de chaque carte. Cochez **I have written down every board's settings** : **Next** reste ⛔ tant que ce n'est pas coché.

## 3. Le WiFi {#3-the-wifi}

Tapez le **WiFi name** et le **WiFi password** une fois : chaque carte s'y connecte et garde l'adresse qu'elle a maintenant, donc
Skynet la trouve là où elle était. Laissez-les vides pour les cartes en USB ou en Ethernet (une Olimex ESP32-EVB garde son adresse
Ethernet). Un Mega ou une Grand Central n'a pas de WiFi : sur un shield Ethernet il garde son adresse Ethernet,
sinon il marche par USB.

**Back up each board first** est coché au départ.

## 4. Une carte à la fois {#4-one-board-at-a-time}

Arrêtez d'abord chaque Process. Pour chaque carte : branchez-la sur l'USB du Brain avec un câble qui transporte les données,
choisissez son **USB Port** et appuyez sur **⚡ Switch**.

1. **La sauvegarde.** Skynet essaiera d'abord de sauvegarder l'ancien firmware de la carte, mais ce n'est pas garanti. Il lit toute la
   mémoire programme de la carte et vérifie la copie avec la carte elle-même. La copie est gardée sur le Brain, dans son dossier de
   données (**firmware-backups**), et n'est jamais montrée ni partagée : elle peut contenir le mot de passe WiFi de la carte.
2. **Si la sauvegarde n'a pas marché**, vous choisissez : **⚡ Load without a backup**, ou **✋ Stop** (rien n'est écrit sur la carte).
3. **Le chargement.** Le firmware Skynet est écrit, vérifié et démarré (environ une minute), puis la carte rejoint le WiFi.
4. **L'Interface suit** : sa nouvelle adresse (sur le port 4100) ou son USB Port. Ses Devices et ses Ports restent comme avant : Skynet ne demande aucun
   recâblage. La seule exception est GPIO 3 d'un ESP32 : si GPIO 3 est utilisé, l'ESP32 doit se connecter en WiFi ou en Ethernet,
   ou ce fil passe sur un autre Port pour utiliser l'USB. Avant le
   chargement, coupez le courant de ce qui est sur GPIO 3 d'un ESP32 : il porte la liaison USB pendant le chargement, il peut donc commuter tout seul.

Si une carte ne peut pas être chargée, le passage s'arrête et le dit. Ne brassez pas tant que chaque carte n'a pas le firmware
Skynet : ouvrez de nouveau **🔁 Switch every board…** et il continue avec les cartes qui restent.

## Revenir en arrière {#going-back}

Une fois qu'une carte a le firmware Skynet, le programme qu'elle avait avant ne peut plus l'utiliser. Il y a trois façons de revenir.

**↩ Put the old firmware back…** (Admin seulement, sur la page Interfaces, sous le passage) remet les sauvegardes faites par ce Brain. Il n'est là que si votre brasserie vient d'un import :

- **Toutes ou aucune.** Chaque carte passée par Skynet doit avoir une sauvegarde sur ce Brain. Une seule sans = rien n'est remis.
- **Version 46 seulement.** Skynet ne peut pas savoir quelle version de l'ancien firmware une sauvegarde contient : vous cochez que
  chaque carte avait la version 46 avant le passage. Si l'une avait une autre version, utilisez l'autre façon ci-dessous.
- **Une carte à la fois, par USB.** Arrêtez d'abord chaque Process. Tout est éteint (chauffages d'abord, vannes fermées), la
  sauvegarde est vérifiée, puis écrite et relue. Le bootloader n'est jamais touché.
- **Ensuite** Skynet désactive l'Interface de cette carte, pour que l'ancien programme puisse utiliser son USB Port. Ses Devices et
  ses Ports restent comme avant. Réglez de nouveau chaque carte dans l'ancien programme avec les réglages notés. Une Mega avec un
  shield Ethernet peut avoir besoin de ses réglages réseau à nouveau : une Mega les garde dans une petite mémoire que la sauvegarde
  ne contient pas.
- Pour reprendre Skynet, ouvrez **🔁 Switch every board…** : les cartes passent de nouveau et leurs Interfaces sont réactivées.
- Remettre l'ancien firmware n'a pas encore été testé sur une vraie carte.

Ou remettez l'ancien firmware avec l'outil de firmware de ce programme, puis réglez de nouveau chaque carte avec les réglages notés.

Ou gardez les anciennes cartes telles quelles : achetez de nouvelles cartes pour Skynet, mettez-y le firmware Skynet et câblez-les à la
place des anciennes. Revenir en arrière, c'est alors changer de cartes, ce qui est facile sur une Mega avec un shield à bornier à vis.

- **N'ayez jamais les deux jeux de cartes câblés au même équipement et alimentés.** Deux systèmes pourraient se disputer un même
  chauffage ou une même vanne.
- Une nouvelle carte a besoin de sa propre adresse réseau libre, ou de l'adresse de l'ancienne carte pendant que celle-ci est éteinte.
- Toutes ou aucune reste vrai : chaque carte que Skynet utilise a le firmware Skynet.
