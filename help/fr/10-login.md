# Connexion, utilisateurs et mots de passe {#login-users-and-passwords}

Personne ne peut rien voir ni rien commuter sans se connecter. Les téléphones et les ordinateurs restent connectés pendant 30 jours sans utilisation.

## La première fois {#first-time}

La première fois que le panel s'ouvre, il vous demande de créer le **compte administrateur** (admin account : un nom d'utilisateur et un mot de passe ; par défaut au moins 8 caractères, voir [Règles des mots de passe](39-password-rules)). Cela ne marche que depuis votre réseau domestique, pour qu'un inconnu ne puisse jamais le créer.

Vous voulez que le panel choisisse un mot de passe pour vous ? Touchez la **clé** dans la case Password. Elle crée un mot de passe solide qui suit les [Règles des mots de passe](39-password-rules), le met dans les deux cases et l'affiche. **Notez-le** avant de toucher **Create admin account** (le navigateur peut aussi proposer de l'enregistrer quand vous vous connectez). Touchez l'œil pour le cacher. La même clé se trouve dans **Forgot password?**, **Settings > My account** et **Settings > Users** (Add user).

(Edge montrait autrefois sa propre clé ici. Elle a besoin d'Edge connecté et synchronisé, et la fenêtre propre de Skynet ne se synchronise jamais, donc Skynet a maintenant sa propre clé.)

## Rôles {#roles}

**Viewer** regarde, **Operator** mène une journée de brassage, **Admin** fait tout. Les Admins ajoutent et modifient les utilisateurs dans **Settings > Users** ; voir [Settings (réglages)](09-settings).

## Votre code de secours {#your-recovery-code}

Juste après la création du compte admin, le panel affiche un **code de secours** (recovery code) comme `K7QM-3XPD-9RTA-WF2H`. Il n'est montré qu'une fois, alors faites **Copy**, **Download** ou **Print**, et cochez **I saved my recovery code** pour continuer. Gardez-le loin du Brain, le Pi ou le PC qui fait tourner Skynet (dans votre portefeuille ou un gestionnaire de mots de passe). Deux cases rouges sur cette page le disent clairement : OakBarn Brewery ou Skynet ne vous enverra jamais d'e-mail au sujet d'un mot de passe (les mots de passe sont gardés sur le Brain), et OakBarn Brewery ne peut pas vous aider pour un mot de passe perdu, car elle n'a pas le code ni de moyen de changer un mot de passe. La plupart des brasseries n'ont qu'un seul utilisateur, l'admin : personne d'autre ne peut alors se connecter pour vous mettre un nouveau mot de passe, donc **gardez ce code**. (Settings > Users n'aide que s'il y a un deuxième admin, et l'outil de réinitialisation du mot de passe sur le Brain, plus bas, est le dernier recours.)

Un Admin peut créer un nouveau code dans **Settings > Recovery code**. L'ancien cesse de marcher.

## Se connecter avec un code par e-mail ou par SMS {#sign-in-with-a-code-by-email-or-text}

Au lieu d'un mot de passe, touchez **Email or text me a code** sur la page de connexion. Le panel envoie un code à 6 chiffres qui marche une fois, pendant 10 minutes.

Pour le configurer une fois, en tant qu'Admin :

1. **Settings > Sending codes** : touchez **Fill in for Gmail** (ou Outlook.com) et tapez votre adresse e-mail et un **mot de passe d'application** (app password ; pour Gmail, activez la validation en deux étapes, puis créez-en un sur https://myaccount.google.com/apppasswords).
2. **Settings > My account > Sign-in codes** : tapez votre e-mail et/ou votre numéro de portable et choisissez votre opérateur téléphonique sous **Send texts through**. Si votre opérateur n'accepte plus les e-mails vers SMS, utilisez plutôt **Twilio** (un service de SMS payant ; remplissez ses cases dans **Sending codes**).
3. Touchez **Send me a test**.

Chaque utilisateur peut régler son propre e-mail et son propre numéro. Les codes sont limités à un par minute et cinq par heure, et cinq essais faux verrouillent le code.

## Mot de passe oublié ? {#forgot-your-password}

Un mot de passe ne se change que sur votre propre Skynet. Il y a trois façons :

1. **Votre code de secours (le plus simple) :** sur la page de connexion, touchez **Forgot password?** et entrez votre nom d'utilisateur, le code de secours et un nouveau mot de passe. Cela ne marche que depuis votre réseau domestique ou par Tailscale. Vous êtes connecté, et le panel affiche un **nouveau** code de secours (chacun ne marche qu'une fois), alors enregistrez aussi celui-là.
2. **Votre Admin :** un Admin règle un nouveau mot de passe pour n'importe quel utilisateur dans **Settings > Users**.
3. **Sur le Brain lui-même :** quand il n'y a pas de code de secours et qu'aucun Admin ne peut se connecter, utilisez l'outil reset-password (voir plus bas).

## Appareils approuvés {#approved-devices}

Un bon mot de passe ne suffit pas : chaque téléphone, tablette ou ordinateur doit aussi être **approuvé** une fois par un Admin. Ainsi, un mot de passe volé ne suffit à personne pour entrer.

1. Connectez-vous sur le nouvel appareil. S'il n'est pas encore approuvé, il affiche **This device is waiting for an Admin to approve it**.
2. Un Admin ouvre **Settings > Approved Devices** et touche **Approve** (ou **Refuse**) à côté de lui.
3. Connectez-vous à nouveau sur le nouvel appareil.

L'ordinateur du Brain lui-même est toujours approuvé, donc un Admin peut toujours approuver depuis là. L'appareil qui a créé le compte admin, et un appareil qui utilise le code de secours, sont approuvés d'eux-mêmes. Téléphone perdu ou vendu ? Touchez **Remove** : il est déconnecté tout de suite. **Rename** donne à un appareil un nom simple, comme Tablette de la brasserie.

Un Admin peut mettre **Approved Devices** sur Off ; alors un bon mot de passe suffit pour se connecter. Si aucun appareil approuvé ne peut se connecter, lancez `node tools/reset-password.js --devices-off` sur le Brain (voir plus bas).

## Les e-mails au sujet de votre mot de passe sont une arnaque {#emails-about-your-password-are-a-scam}

**OakBarn Brewery ne vous envoie jamais d'e-mail au sujet de votre mot de passe.** OakBarn Brewery ne l'a pas : vos utilisateurs et vos mots de passe restent sur votre propre Brain. Un e-mail qui dit venir d'OakBarn Brewery et vous demande de changer votre mot de passe, de vous connecter ou d'envoyer un code est une arnaque (phishing, hameçonnage). Ne cliquez pas sur ses liens ; supprimez-le.

Votre propre panel peut vous envoyer des e-mails, mais seulement ce que vous avez activé dans ses Settings : les **codes de connexion** (plus haut) et les alarmes. Ils viennent de votre propre compte e-mail, au nom de **Brew Panel**, jamais d'OakBarn Brewery.

## Les mises à jour gardent vos connexions {#updates-keep-your-logins}

Installer une nouvelle version garde chaque utilisateur, mot de passe, connexion et le code de secours. Ils ne sont supprimés que si vous choisissez **Update the program and reset all users** ou **Start Fresh** dans le programme d'installation et confirmez son avertissement (voir [Passer à une nouvelle version](18-updating)). Le panel vous demande alors de créer à nouveau le compte admin. (L'ancien interrupteur Testing mode, qui effaçait les connexions à chaque nouvelle version, a été retiré le 2026-11-03.)

## Pas de code de secours et aucun Admin ne peut se connecter ? {#no-recovery-code-and-no-admin-can-sign-in}

Sur le Brain lui-même, dans le dossier du panel.

**Sur un Pi ou sous Linux :**

```
node tools/reset-password.js            (lists the users)
node tools/reset-password.js Brewer      (asks for a new password for the user Brewer)
sudo systemctl restart brewpanel
```

(La première ligne liste les utilisateurs ; la deuxième demande un nouveau mot de passe pour l'utilisateur Brewer ; la troisième redémarre le panel.)

**Sur un PC Windows :** ouvrez **Command Prompt** (l'invite de commandes), puis :

```
cd /d C:\Brewing\BrewPanel
node tools\reset-password.js            (lists the users)
node tools\reset-password.js Brewer      (asks for a new password for the user Brewer)
```

Puis **Start menu > Skynet Brewer > Stop the Skynet Brain** et redémarrez **Skynet Brewer**.

## Utiliser le panel hors de chez vous {#using-the-panel-away-from-home}

Utilisez **Tailscale**, un réseau privé gratuit entre vos propres appareils. Installez-le sur le Pi et sur votre téléphone, connectés au même compte, et ouvrez `http://brewpi:8080` de n'importe où. Pour un ordinateur Windows, suivez [Installer Tailscale sous Windows](00-tailscale-windows). Les étapes pour le Pi et les téléphones sont dans `docs/REMOTE_ACCESS.md` dans le dossier du panel.

> **N'ajoutez jamais** de redirection de port pour le panel sur votre box, et ne le mettez jamais sur une adresse web publique. Le panel commande des éléments chauffants, des brûleurs et des pompes.
