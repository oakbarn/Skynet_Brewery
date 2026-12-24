# Tick if not wired yet : pas encore câblé {#tick-if-not-wired-yet}

Certains Devices ne sont câblés qu'en partie. Un relais peut être sur la carte avec son Port, mais l'élément chauffant, la pompe ou la
vanne qu'il commandera n'est pas encore installé. Une sonde, un interrupteur à flotteur, un débitmètre ou un hydromètre peut être
réglé dans Skynet avant d'être posé. Cochez pour un tel Device **Tick if not wired yet** (Règle Skynet 6.55). Chaque Device sur un
Port a cette case, sorties et entrées.

## Ce que cela fait {#what-it-does}

- Le Device **garde son Port**, rien d'autre n'y est mis.
- Sur son Tab il est **grisé**, avec les mots **Not wired yet**.
- **Une sortie** (élément chauffant, pompe, vanne, relais) : Skynet **ne l'allume jamais** : ni un clic sur son Tab, ni un Process, ni
  un Fermentor Control, ni la voix ou MQTT. Un clic dessus dit pourquoi il ne s'allume pas.
- **Une entrée** (sonde, flotteur ou autre interrupteur, débitmètre, balance, hydromètre) : Skynet **n'en prend aucune lecture**, donc
  une sonde non câblée ne montre jamais une fausse température. Ce qui régule par elle (une méthode de chauffe, un Fermentor Control)
  n'a pas de lecture et reste donc Off.
- Un **Process** qui arrive à une ligne qui allumerait une sortie marquée, ou lirait une entrée marquée, **s'arrête** avec un message
  simple qui la nomme, comme tout autre arrêt sur erreur (vous pouvez faire Resume ou Skip). Il ne saute jamais la ligne de lui-même :
  une attente de température ou un transfert ne tourne jamais sans que rien ne bouge.
- **Start Brew Day** donne **un avertissement** quand un Process utilise un Device marqué. Le Brew Day démarre quand même.
- Un **Fermentor Control** dont l'élément chauffant est marqué tourne en **Cool only** ; dont le refroidissement est marqué, en
  **Heat only** ; avec les deux marqués, ou sa sonde marquée, il reste **Off**. Décochez la marque et il chauffe et refroidit à
  nouveau.

## Où le régler {#where-to-set-it}

- Dans les **Properties** du Device : la case **Tick if not wired yet**, sous son State.
- Dans la **Wiring Table** (☰ Menu > Wiring Table) : la colonne **Tick if not wired yet** liste chaque Port marqué au même endroit.
  Décochez-la là une fois le matériel câblé, puis **💾 Save**.
- Dans l'**Importer** : la page **Review** a la même case sur chaque ligne. Une sortie cochée apparaît toujours sur sa propre page, où
  son **Primary Control** indique **Not wired yet**, et son partenaire sur la même sonde montre le côté sur lequel il tourne (Cool only
  ou Heat only).
