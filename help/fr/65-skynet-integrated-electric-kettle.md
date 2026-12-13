# Bouilloire électrique intégrée Skynet {#skynet-integrated-electric-kettle}

La **Basic electric kettle** (bouilloire électrique de base) est un [Devices intégrés Skynet](64-skynet-integrated-devices) dessiné à partir d'une image Skynet. C'est la base de chaque bouilloire électrique intégrée Skynet : les suivantes y ajoutent des raccords et une vanne comme parties intégrées.

Elle a trois trous :

- **Thermowell** (trou du haut, devant au centre) : sa sonde de température est intégrée.
- **Outlet** (trou du bas, devant en bas au centre) : un IP simple, pour qu'un tuyau ou un raccord puisse s'y joindre.
- **Heating element** (trou sur le côté droit) : sa résistance est intégrée. Elle brille tant qu'elle est On.

La sonde et la résistance sont deux Devices à part, chacun avec son propre Port. Ils ne peuvent jamais être retirés de la bouilloire (dégroupés). La bouilloire elle-même peut quand même être groupée avec d'autres choses.

## En faire une {#making-one}

Elle se fait comme tout autre Device. En **Edit layout**, choisissez **Devices: Skynet > Electric kettle, basic** dans la liste Add et appuyez sur Add. La fenêtre **New Device: electric kettle** demande, dans le même ordre que pour chaque Device (le modèle Blichmann, règle Skynet 18.47) :

1. **Label** (il commence à Kettle), avec **Label Visible** dessous.
2. **Interface** : la carte à laquelle la bouilloire est câblée, avec les **Available Ports** de la résistance à côté.
3. Sous **Heating Element** : sa **Control** (**PID**, **Hysteresis**, **Duty Cycle** ou **PWM**), puis la **Temperature Probe** de son doigt de gant (elle commence sur Choose Probe) avec ses **Available Ports** à côté. Une sonde 1-Wire (DS18B20) a son **1-Wire Index** à cette place. Chaque liste Available Ports montre les Ports libres de cette Interface, les meilleurs en premier.
4. Les réglages de la Control choisie, les petites cases sur une ligne, et **More Settings ⬢** pour Active Low, Enabled at Start et Reversed (cooling).

Appuyez ensuite sur **➕ Add Device**. La bouilloire va sur le 🔨 Build Tab avec ses deux Devices à côté, et ses Properties s'ouvrent. Les Devices reçoivent des noms proposés, par exemple `MB_9_PID_Kettle_Heat` et `MB1w1_1_Kettle_Temp`.

Une résistance en **PID** ou **Hysteresis** tient la température que lit sa propre sonde (son Input est réglé pour vous).

## Ses Properties {#its-properties}

Double-cliquez sur la bouilloire en Edit layout. Ses Properties suivent le modèle (1. Label, Label Visible, 2. Tab, Layer Order, 3. Name, ..., le **Device Type** en dernier). En plus du Type, Flip, Rotate et de la place, **Built-in Devices** (Devices intégrés) a l'Interface, la commande et le Port de la résistance, et le type et le Port de la sonde de température. Changez-les et enregistrez : les deux Devices suivent.

Les deux Devices ne peuvent pas être supprimés seuls. Supprimer la bouilloire les supprime aussi.

La bouilloire est aussi dans **☰ Menu > Vessel Templates** sous le nom **Integrated_Electric_Kettle_Basic**. Une bouilloire mise sur un Tab depuis là n'a pas encore de Devices : ouvrez ses Properties et réglez l'Interface et les Ports.
