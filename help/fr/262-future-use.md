# Future Use : pas encore de matériel {#future-use-no-hardware-yet}

Certaines sorties ne sont câblées qu'en partie : un relais est sur la carte et a son Port, mais l'élément chauffant, la pompe ou la
vanne qu'il commandera n'est pas encore installé. Marquez une telle sortie **Future Use: No Hardware Yet** (Règle Skynet 6.55).

## Ce que cela fait {#what-it-does}

- Le Device **garde son Port**, rien d'autre n'y est mis.
- Skynet **ne l'allume jamais** : ni un clic sur son Tab, ni un Process, ni un Fermentor Control, ni la voix ou MQTT.
- Sur son Tab il est **grisé**, avec les mots **Future Use**. Un clic dessus dit pourquoi il ne s'allume pas.
- Un **Process** qui arrive à une ligne qui l'allumerait **s'arrête** avec un message simple qui le nomme, comme tout autre arrêt sur
  erreur (vous pouvez faire Resume ou Skip). Il ne saute jamais la ligne de lui-même : une attente de température ou un transfert ne
  tourne jamais sans que rien ne bouge.
- **Start Brew Day** donne **un avertissement** quand un Process utilise un Device Future Use. Le Brew Day démarre quand même.
- Un **Fermentor Control** dont l'élément chauffant est marqué tourne en **Cool only** ; dont le refroidissement est marqué, en
  **Heat only** ; avec les deux marqués il reste **Off**. Décochez la marque et il chauffe et refroidit à nouveau.

## Où le régler {#where-to-set-it}

- Dans les **Properties** du Device : la case **Future Use: No Hardware Yet**, sous son State. Chaque Device de sortie l'a.
- Dans la **Wiring Table** (☰ Menu > Wiring Table) : la colonne **Future Use: No Hardware Yet** liste chaque Port Future Use au même
  endroit. Décochez-la là une fois le matériel câblé, puis **💾 Save**.
- Dans l'**Importer** : la page **Review** a la même case sur chaque sortie. Un élément coché apparaît toujours sur sa
  propre page, où son **Primary Control** indique **Future Use**, et son partenaire sur la même sonde montre le côté sur lequel il
  tourne (Cool only ou Heat only).

Seules les sorties peuvent être marquées : une sonde ou une entrée est lue, jamais allumée.
