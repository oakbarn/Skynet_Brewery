# Étalonnage des sondes {#probe-calibration}

Une sonde de température peut lire un peu trop haut ou un peu trop bas. **☰ Menu > Probe Calibration** compare une sonde à une
température que Skynet connaît, et enregistre une correction sur la sonde. Chaque lecture ensuite est corrigée : sur les Tabs, dans vos
Processes, pour les chauffages et dans la base de données.

## Les façons d'étalonner {#the-ways-to-calibrate}

| Façon | La vraie valeur utilisée | Bonne pour |
|---|---|---|
| **🧊 Ice bath** (bain de glace) | 0 °C (32 °F) | Les fermenteurs, le côté froid, un contrôle rapide |
| **♨ Boiling water** (eau bouillante) | Le point d'ébullition que Skynet calcule maintenant | Le côté chaud : l'eau d'empâtage, l'ébullition |
| **🧊 + ♨ Both (best)** (les deux, le mieux) | Les deux ci-dessus | Toutes les sondes : corrige aussi une sonde juste à un bout et fausse à l'autre |
| **🌡 Certified thermometer** (thermomètre certifié) | Ce que vous lisez sur le thermomètre | La température où vous brassez le plus, comme l'empâtage |

**Bain de glace :** remplissez un verre de glace pilée jusqu'en haut, ajoutez de l'eau froide juste jusqu'au haut de la glace et
remuez. Mettez la sonde au milieu, sans toucher le verre.

**Eau bouillante :** une casserole d'eau à gros bouillons. La sonde dans l'eau, sans toucher la casserole ni un élément chauffant.
Attention : l'eau bouillante et la vapeur brûlent.

**Thermomètre certifié :** la sonde et le thermomètre côte à côte dans la même eau, remuée. De l'eau à la chaleur d'empâtage (environ
65 °C, 150 °F) est le mieux.

## Pourquoi l'eau bouillante n'est pas à 100 °C {#why-boiling-water-is-not-212-f}

L'eau bout plus bas en altitude et quand la pression de l'air est basse. Skynet calcule le point d'ébullition d'après la pression de
l'air à votre aéroport le plus proche, ramenée à l'**altitude** (Elevation) de votre brasserie ([Température d'ébullition](238-boil-temperature)).
Le chiffre de l'aéroport est sa pression ramenée au niveau de la mer, donc Skynet la remonte une fois à votre altitude.

- Tapez l'**altitude de votre brasserie** dans **☰ Menu > Default settings > Boil temperature**. Tant que vous ne le faites pas,
  Skynet utilise celle de l'aéroport, et la fenêtre vous le dit. Chaque 30 m (100 pieds) fait environ 0,1 °C (0,2 °F) de point
  d'ébullition.
- Sans bulletin de l'aéroport, Skynet utilise l'air standard à votre altitude. Cela peut être faux d'environ 0,5 °C. Utilisez alors
  un bain de glace ou un thermomètre certifié.

## Étalonner une sonde {#calibrate-a-probe}

1. **☰ Menu > Probe Calibration** montre chaque sonde de température : ce qu'elle lit maintenant, sa correction et quand elle a été
   étalonnée.
2. Pressez **🌡 Calibrate** à côté de la sonde (Admins). Le Process **Probe_Calibrate** démarre et demande quelle façon.
3. Mettez la sonde et pressez **Done: it is in**. Skynet attend que la lecture reste stable une minute, puis la prend. Si elle ne
   reste pas stable, vous pouvez attendre plus, utiliser la lecture ou arrêter.
4. Pour un thermomètre certifié, tapez ce que le thermomètre lit.
5. La dernière fenêtre montre l'**ancienne et la nouvelle correction**, et ce que la sonde montre avec chacune. Pressez **💾 Save**
   ou **Keep old**.

Pendant ce temps, ce qui chauffe ou refroidit par cette sonde reste Off. Un étalonnage ne démarre pas tant qu'un chauffage ou un
refroidissement qui utilise la sonde est On, ou qu'un autre Process qui l'utilise tourne.

## Une sonde très fausse {#a-probe-far-off}

Si la sonde est fausse de plus de 2,2 °C (4 °F) avant toute correction, ou de plus de 10 % entre ses deux points, une fenêtre rouge dit
qu'elle est sans doute défectueuse, mal placée, mal câblée ou réglée sur le mauvais Probe Type. Une correction cacherait cela.
**Don't save** laisse la sonde comme elle était ; **Save anyway** l'enregistre.

## Remettre {#put-back}

Save garde la correction que la sonde avait avant. **↩ Put back** à côté de la sonde la remet. Pressez-le encore pour remettre la
nouvelle.

## Dans un Process {#in-a-process}

`calibrate_probe` demande la sonde et la façon. `calibrate_probe Mash_Probe, "both"` ne demande ni l'une ni l'autre. Les façons sont
`"ice"`, `"boil"`, `"both"` et `"thermometer"`.

```
calibrate_probe Mash_Probe, "both"
```

La correction est le **Two-point calibration** de la sonde ([Chauffage précis](156-precise-heating)) : ce qu'elle a lu et la vraie
valeur, à un point bas et à un point haut. Un nouveau point garde l'autre que la sonde avait déjà.
