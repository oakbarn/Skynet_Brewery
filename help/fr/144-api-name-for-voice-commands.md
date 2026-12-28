# API_Name : le nom que dit une commande vocale {#api-name-the-name-a-voice-command-says}

Chaque Device et Widget qui a une valeur a une case API_Name, appelée **Voice Command**, sur la troisième ligne de ses Properties, juste
sous **Label Visible**. Sur un nouvel élément, elle se remplit pendant que vous tapez le Label : la suggestion plus facile de Skynet
quand il en a une, sinon les mots du Label. Une fois l'élément enregistré, sa Voice Command reste telle quelle, même si le Label change
plus tard, pour que Home Assistant, Node-RED et l'API continuent de marcher ; pour la changer, tapez dans la case Voice Command. Si la
Voice Command qu'un nouvel élément reçoit est déjà utilisée, Skynet lui donne le numéro libre suivant à la fin (Red Pump 2) avec un
anneau violet autour de la case. Tout cela n'apparaît que quand **Use Voice Commands** est coché (☰ Menu > Settings > MQTT and voice, ou le Setup Interview) ; pas coché, Skynet garde chaque Voice Command pour vous en coulisse (voir [MQTT and voice](15-mqtt-and-voice)). Avec **Use Voice Commands** coché, un nouveau Device ou Widget commence aussi avec son **.API** à **Read & Control** (une lecture de carte à Read Only), pour qu'une Voice Command marche tout de suite. C'est une String (du texte), et c'est le nom qu'utilise une **Voice Command** (commande vocale).

## Unique

**Un API_Name doit être unique.** Deux éléments du même Schema ne peuvent pas avoir le même API_Name. Les majuscules et les espaces en trop ne
comptent pas, donc `Mash Temp`, `mash temp` et `Mash  Temp` sont le même API_Name. Enregistrer un nom déjà utilisé dit quel élément
l'a, et rien n'est enregistré tant qu'il n'est pas changé. Cela compte chaque Device et chaque Widget de chaque Tab, ceux du Build Tab
pas encore enregistrés, un Hose Bib aussi, et les Voice Commands de Skynet. Une que vous tapez et qui est déjà utilisée rend la case
rouge ; quitter la case ou **Save** ouvre une seule grande fenêtre, « The Voice Command must be Unique », qui dit quel élément l'a et sur
quel Tab, et remet le curseur dans la case. **Close** marche toujours.

**Chaque commande vocale est unique aussi**. Un élément sans API_Name est appelé par son Label. Quand deux
éléments ont le même Label (ou qu'un Label est l'API_Name d'un autre élément), un assistant vocal ne pourrait pas les distinguer,
donc chacun est appelé par son propre Name, qui est toujours unique. Pour lui donner un nom facile à dire, remplissez son API_Name.

Nommez-le comme vous le direz. Par exemple, une pompe dont l'API_Name est **Red Pump** se commande en disant
**"Turn on Red Pump"**. D'autres : `Hot Liquor`, `Mash Temp`. Les espaces sont permises. Ces caractères sont interdits :
`< > : " / \ | ? *`. 60 caractères au plus.

## Vide {#blank}

L'API_Name peut rester vide. Les Properties montrent alors un avertissement dessous :

> ⚠ API_Name is blank: a Voice Command can't be used for this item.

(L'API_Name est vide : aucune commande vocale ne peut servir pour cet élément.) L'élément marche toujours sur son Tab, dans les Processes, dans la base de données et dans l'API web par son Name. Seule une commande vocale ne peut pas
l'atteindre.

## Où il sert {#where-it-is-used}

- **Home Assistant (Alexa, Google Home, Siri)** : l'API_Name est le nom que l'élément reçoit là-bas et sur vos enceintes. Sans
  API_Name, son Label est utilisé, sauf si un autre élément a le même Label (alors son Name). L'élément doit quand même avoir son **.API** activé (Read Only pour le lire, Read & Control pour
  le changer) : l'API_Name n'ouvre rien à lui seul.
- **L'API web** (`/api/items`) : on peut demander un élément par son Name ou par son API_Name, par exemple
  `/api/items/Red%20Pump` ou `/api/items/Red_Pump` (un `_` dans l'adresse remplace une espace). La liste montre l'
  `apiName` de chaque élément.
- Les **Voice Commands** dans Skynet lui-même sont une étape future ; elles utiliseront l'API_Name.

L'API_Name n'est pas le Name de l'élément : le Name reste ce qu'utilisent les Processes, et changer l'API_Name
ne change jamais un Process.

Un nom de commande vocale réservée (Done, Override, Stop all processes ...) ne peut pas être un API_Name : l'enregistrer est refusé. Voir
[Commandes vocales réservées](251-reserved-voice-commands).

Voir aussi [Base de données et .API sur chaque Device et Widget](98-database-and-api).

## ☰ Menu > Voice Commands {#menu-voice-commands}

Tant que **Use Voice Commands** est actif, ☰ Menu a **Voice Commands** (Admins) : toutes les commandes vocales du Schema dans un seul
tableau, ses Devices, Widgets, Graphs et Tabs, comme la page Voice Commands de l’Importer. **▶** dit chacune à voix haute, une ligne qui
peut être difficile à dire reçoit une suggestion dans une seconde case à sa droite, après un espace : chaque version a sa propre case à cocher **Use** juste après elle, puis son propre ▶, et celle qui est cochée est utilisée et enregistrée (celle enregistrée commence cochée), et une ligne rouge est pareille à une autre ou pas permise. La Voice Command d’une vanne de gaz ne se voit jamais proposer les mots de son brûleur (Mash Tun Burner est la Burner Voice Command) ; si elle les a, sa ligne est rouge et propose **Use "Mash Tun Gas Valve"**. **💾 Save**
les garde. C’est la même Voice Command que dans les Properties de l’élément : un changement à un endroit se voit à l’autre et part vers
Home Assistant. Changer seulement la Voice Command laisse le Label tel quel. Skynet ne peut pas
garantir qu’Alexa, Google Home ou Siri comprendront une Voice Command.
