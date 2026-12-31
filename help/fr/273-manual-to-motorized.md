# Manuelle à Motorisée {#manual-to-motorized}

Quand une Manual Valve de votre brasserie est maintenant une vanne motorisée, **Devices page > 🔁 Manual to Motorized…** (ou **☰ Menu >
Devices > Manual to Motorized**) la change, avec autant d'autres que vous voulez, dans un seul tableau. Votre Brew Day tourne ensuite ces
vannes tout seul au lieu de vous demander de les tourner à la main. Seul un Admin peut le faire, et pas pendant qu'Edit layout est ouvert.

## Le tableau {#the-table}

Chaque Manual Valve du Schema a sa ligne. Un Hose Bib n'est pas dans la liste.

| Colonne | Ce que c'est |
|---|---|
| **Tab** et **Label** | Où est la vanne et son nom sur le Tab |
| **Manual Valve** | Ce qu'est la vanne maintenant, par exemple Butterfly, front elbow |
| **Motorized** | Cochez chaque vanne qui est maintenant motorisée. La case de l'en-tête les coche toutes |
| **Motorized valve** | L'image qu'elle reçoit. Elle commence sur la même vue et le même genre de vanne |
| **Interface** | La carte à laquelle la vanne est câblée. ➕ Add new Interface… ajoute une carte |
| **Open Port** | Le Port qui ouvre la vanne |
| **Close Port** | **None: one Port**, ou le Port qui la ferme |
| **Name** | Le nom qu'elle recevra (son Suggested Name, avec le Port dedans) |

## Un Port ou deux {#one-port-or-two}

- **Un Port (Close Port None) :** la vanne s'ouvre quand son Port est On et se ferme quand il est Off. Une vanne à inversion de polarité
  câblée par un relais avec des contacts NC et NO en fait partie aussi : le relais inverse les deux fils.
- **Deux Ports (un Close Port choisi) :** une vanne avec son propre circuit d'ouverture et son propre circuit de fermeture. Skynet met
  l'Open Port sur On pour l'ouvrir et le Close Port sur On pour la fermer, jamais les deux à la fois (Dual Throw). Son temps de course et
  le délai entre les deux sont dans ses Properties.

## Même place, même taille, mêmes tuyaux {#same-spot-same-size-same-pipes}

La vanne motorisée prend la place de la Manual Valve : la même place, la même taille de boîte, le même Tab, Label et Layer. Une vanne sur
une cuve reste en proportion de la cuve, et les vannes d'un manifold gardent la même taille. Chaque bout de tuyau ou de tuyau souple reste
sur le même bout de la vanne.

Une Manual Ball Valve sur un coude de face commence sur l'image motorisée **Butterfly, front elbow** : c'est la seule image motorisée
sur coude de face avec les deux mêmes points de tuyau. Vous pouvez choisir une autre image dans la ligne.

## Le Brew Day en tient compte {#the-brew-day-picks-it-up}

**💾 Save** demande d'abord le nom du Schema. Un Schema venu d'un sample est toujours enregistré comme un nouveau Schema à vous, pour que
le sample reste tel qu'il est.

Ensuite chaque Process, Manifold Set, ligne de Transfer et tâche du Brew Process qui nommait la Manual Valve nomme la vanne motorisée. Le
jour du Brew Day :

- une ligne de Process qui l'ouvre ou la ferme la tourne toute seule, sans pop-up pour la tourner à la main ;
- la vérification du Manifold Set ne la marque plus « ✋ by hand » ;
- un remplissage minuté n'attend plus les secondes pour que vous ouvriez une vanne à la main.

## Certaines maintenant, d'autres plus tard {#some-now-some-later}

Décochez une vanne et elle reste manuelle. Le Brew Day la demande toujours à la main, comme avant, et un Manifold Set peut avoir les deux
genres. Revenez au tableau quand la vanne suivante est changée.

## Une vanne que rien ne nomme {#a-valve-nothing-names}

Une Manual Valve qu'aucun Manifold Set, ligne de Transfer ou Process ne nomme reste comme vous l'avez tournée. Une fois motorisée, rien ne
l'ouvrirait, alors sa ligne montre un avertissement. Ajoutez-la d'abord à ses Manifold Sets : ouvrez ses Properties dans Edit layout et
utilisez **🧩 Manifold Sets…**.

## Une vanne à la fois {#one-valve-at-a-time}

Dans Edit layout, les Properties d'une Manual Valve ont **🔁 Make it Motorized** pour une seule vanne, et celles d'une vanne motorisée ont
**🔁 Make it Manual** pour une vanne qui tombe en panne un jour de Brew Day ([Valve Standard](131-valve-standard)).
