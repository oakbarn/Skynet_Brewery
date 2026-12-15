# Skynet dans sa propre fenêtre propre {#skynet-in-its-own-clean-window}

Sous Windows, Skynet Brewer ouvre le panel dans **votre navigateur par défaut**, celui que Windows utilise pour les liens web (Règle Skynet 2.36). Skynet n'ouvre jamais Microsoft Edge, sauf si Edge est votre navigateur par défaut.

## Comment ça marche {#how-it-works}

- Double-cliquez sur **Skynet Brewer** sur le Bureau. Il démarre le Brain en arrière-plan (aucune fenêtre noire ne reste ouverte, règle Skynet 6.32), et quelques secondes plus tard le panel s'ouvre. **Skynet Panel** dans le menu Démarrer (dossier Skynet Brewer) ouvre seulement le panel (il démarre d'abord le Brain s'il ne tourne pas).
- **Chrome, Edge, Brave ou Vivaldi** comme navigateur par défaut : le panel s'ouvre dans **une fenêtre propre à lui**, **sans barre d'adresse, sans barre de favoris et sans onglets**, en plein écran.
- **Tout autre navigateur par défaut** (DuckDuckGo, Firefox, Opera et d'autres) : le panel s'ouvre dans **un onglet normal** de ce navigateur. Ces navigateurs ne savent pas faire une fenêtre propre pour une page web.
- Pour changer le navigateur qui ouvre Skynet, changez votre navigateur par défaut dans Windows : **Paramètres > Applications > Applications par défaut**. La prochaine fois que vous double-cliquez sur **Skynet Brewer**, c'est le nouveau qui l'ouvre.
- Ça marche quel que soit le .bat avec lequel vous démarrez le panel, votre propre .bat dans C:\Brewing aussi.

## La chope de bière dans la barre des tâches {#the-beer-mug-on-the-taskbar}

La fenêtre propre montre la **chope de bière de Skynet Brewer** (la même chope que le raccourci du Bureau) dans la barre des tâches de Windows, donc quand Skynet est réduit, vous cliquez sur la chope pour le faire revenir. La chope est aussi dans la barre de titre de la fenêtre, sur la page de connexion et sur la fenêtre d'aide. Dans un onglet normal, la chope est sur l'onglet.

Si la barre des tâches montre encore l'icône du navigateur la première fois, fermez la fenêtre propre et double-cliquez à nouveau sur **Skynet Brewer** : la fenêtre prend la chope quand la page du panel se charge.

## Votre navigateur habituel n'est pas changé {#your-normal-browser-is-not-changed}

La fenêtre propre utilise **son propre petit profil de navigateur**, gardé dans `%LOCALAPPDATA%\SkynetBrewer\AppWindow`. Rien n'est touché dans votre navigateur habituel : sa barre de favoris, ses réglages, ses onglets et ses connexions sont exactement comme avant, pendant que Skynet tourne et après sa fermeture.

Comme elle a son propre profil, **connectez-vous une fois** dans la fenêtre propre la première fois. Elle se souvient de vous ensuite. Si vous la laissez enregistrer votre mot de passe, il est gardé seulement dans la fenêtre propre : la fenêtre ne se synchronise jamais avec votre compte Microsoft ou Google, et le **Start Fresh** de l'installateur la supprime.

Dans un **onglet normal**, Skynet est simplement une page web de plus dans votre navigateur : votre navigateur garde votre connexion et le mot de passe que vous le laissez enregistrer, comme pour tout autre site.

## Fermer {#closing}

- **☰ Menu > ⏻ Close Skynet Panel and the Brain** arrête le Brain et ferme aussi la fenêtre propre (voir [Fermer Skynet Brewer et la mise en veille](95-closing-skynet-brewer)). Un onglet normal n'est pas fermé : il affiche « Skynet Brewer is closed », et vous le fermez vous-même.
- Fermer la **fenêtre propre** ou l'onglet avec son X n'arrête **pas** le panel (un brassage ne doit jamais s'arrêter parce qu'une fenêtre a été fermée). Pour le rouvrir, double-cliquez à nouveau sur **Skynet Brewer** : le panel tourne toujours, il s'ouvre donc simplement à nouveau.

## Autres ordinateurs et téléphones {#other-computers-and-phones}

Les téléphones, tablettes et autres ordinateurs ouvrent le panel dans leur propre navigateur, comme avant (par exemple par Tailscale sur un iPhone).
