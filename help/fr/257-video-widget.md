# Video Widget {#video-widget}

Le **Video Widget** lit une vidéo sur un Tab, par exemple un petit tutoriel pour le jour de brassage ou un court film de votre
brasserie. Il ressemble à l'Audio Widget, mais il montre une vidéo au lieu de jouer un son.

## En ajouter un {#add-one}

En **Edit layout**, choisissez **Add Widget > On-screen controls > Video Widget**. Il commence en 320 x 180 (la forme d'un écran large) ; tirez
ses coins pour le dimensionner. Ses Properties ont :

- **Video (.path_video)** : sa seule vidéo. Choisissez-la dans la liste, ou **Add new ...** pour taper un chemin ou un lien web.
- **Repeat video** : actif, elle se lit en boucle. Inactif, elle s'arrête à la fin, revenue au début.
- **Play when Skynet starts** : actif, elle se lit au démarrage de Skynet. Inactif (l'habituel), elle attend un clic ou un Process.

- **Play at the start of the boil** : actif, elle se lit d'elle-même au début de l'ébullition (quand le Brew Day démarre le minuteur
  d'ébullition).
- **Play at the end of the boil** : actif, elle se lit d'elle-même à la fin de l'ébullition (quand le minuteur d'ébullition arrive à zéro).
- **Big screen** : actif, elle remplit la plus grande partie de l'écran pendant qu'elle se lit, par-dessus tous les Tabs. Elle se ferme
  à la fin de la vidéo, ou d'un clic dessus. Inactif, elle se lit à sa place sur le Tab.

Un clic dessus la lit ; un autre clic l'arrête et revient au début.

## À l'ébullition {#at-the-boil}

Skynet lit une vidéo d'ébullition de lui-même, donc vous n'ajoutez rien à un Process. Elle démarre quand le minuteur d'ébullition
démarre et se lit de nouveau quand le minuteur d'ébullition arrive à zéro. Si l'ébullition est arrêtée plus tôt (**Stop (all off)**
ou **New Brew Day**), rien ne se lit à la fin.

Chaque Tab avec un bouton **Start Brew Day** a la vidéo **Ein, zwei, g'suffa** de Skynet à côté, réglée pour se lire au début et à la
fin de l'ébullition, en Big screen. Pour utiliser votre propre vidéo, ouvrez ses Properties et choisissez une autre **Video**. Pour
n'avoir aucune vidéo d'ébullition, mettez les deux interrupteurs d'ébullition sur inactif, ou supprimez le Widget (Skynet ne le remet
pas).

La chanson passe d'abord. Les houblons à ajouter au début de l'ébullition (ou à l'arrêt du feu) allument quand même leur Alarm tout de
suite, mais le son de l'Alarm et la voix du houblon attendent la fin de la vidéo ou votre clic pour la fermer (60 secondes au plus).

## Où sont les vidéos {#where-videos-live}

Mettez vos vidéos dans le dossier **videos** du dossier media (`media/videos`) avec la page Media : **⬆ Add pictures / sounds /
videos**. La liste de ses Properties montre les vidéos de ce dossier. Une vidéo peut aussi être un **lien web** vers un fichier
vidéo (`https://...`) ; il faut alors Internet.

Types de vidéo : **mp4**, **m4v**, **webm** et **ogv**. Tous les navigateurs courants les lisent, sur les téléphones aussi. La
plupart des fichiers .mp4 utilisent H.264, qui se lit partout ; quelques-uns utilisent H.265 (HEVC), que certains navigateurs ne
lisent pas. Si l'une ne se lit pas, enregistrez-la de nouveau en .mp4 H.264.

Une grosse vidéo se charge lentement depuis le Brain en Wi-Fi. Les clips courts marchent le mieux.

## Le son {#sound}

Le son d'une vidéo suit l'icône **Sound** de la Menu Bar :

- Sound **inactif** : la vidéo se lit quand même, sans son.
- Sound **actif** : la vidéo se lit avec son son, après le premier clic ou toucher sur l'écran. Les navigateurs exigent ce clic, et
  Skynet ne peut pas passer outre (comme pour tous les sons, voir [Alarmes et son](21-alarms-and-sound)).
- Un seul son joue à la fois : pendant qu'une Alarm ou un Audio Widget sonne, la vidéo continue sans son.

## Dans un Process {#in-a-process}

```
wgt_VID_Intro_BH.path_video = "videos/Brew_Day.mp4"
wgt_VID_Intro_BH.play = true
wgt_VID_Intro_BH.play = false
wgt_VID_Intro_BH.loop = true
```

`.play = true` la lit et `.play = false` l'arrête. `start wgt_VID_Intro_BH` et `stop wgt_VID_Intro_BH` font la même chose. Un nom de
fichier seul (`"Brew_Day.mp4"`) est cherché dans le dossier videos. `.path` et `.file` marchent comme sur toute image et tout son
(voir [Chemins en deux parties](194-two-part-paths)). **Stop (all off)** et le chargement d'un autre Schema arrêtent toutes les vidéos.

Chaque écran lit sa propre copie, donc deux écrans peuvent avoir une ou deux secondes d'écart.
